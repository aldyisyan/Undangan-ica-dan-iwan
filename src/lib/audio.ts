"use client";

/**
 * Mesin audio undangan.
 *
 *  • Musik latar : file upload (<audio>) atau musik bawaan (WebAudio) bila belum ada file.
 *  • Voice note  : saat DIPUTAR → musik latar otomatis berhenti (fade out);
 *                  saat SELESAI / DIJEDA / ERROR → musik latar langsung main lagi (fade in)
 *                  — hanya jika sebelumnya memang diinginkan menyala oleh tamu.
 *
 * Semua keputusan lewat satu rumus:  harusMain = diinginkan && !voiceAktif && !tabTersembunyi
 */
import { useSyncExternalStore } from "react";

export interface AudioSnap {
  /** tamu menginginkan musik menyala */
  wanted: boolean;
  /** musik benar-benar sedang bunyi */
  playing: boolean;
  /** voice note sedang diputar (musik di-duck) */
  voice: boolean;
}

interface Cfg {
  src: string;
  volume: number;
  loop: boolean;
}

/* ───────── musik bawaan (arpeggio lembut) ───────── */
const CHORDS = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];
const PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];
const STEP = 0.46;

class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private next = 0;
  private step = 0;

  private note(freq: number, t: number, dur: number, vol: number) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private schedule = () => {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.next < ctx.currentTime + 0.5) {
      const s = this.step;
      const chord = CHORDS[Math.floor(s / 8) % CHORDS.length];
      const i = s % 8;
      if (i === 0) this.note(chord[0] / 2, this.next, 3.2, 0.1);
      this.note(chord[PATTERN[i]] * (i === 3 || i === 7 ? 2 : 1), this.next, 1.1, i % 2 === 0 ? 0.07 : 0.05);
      this.next += STEP;
      this.step += 1;
    }
  };

  private ramp(v: number, sec: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(v, t + sec);
  }

  async start(vol: number) {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error("WebAudio tidak didukung");
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.next = this.ctx.currentTime + 0.1;
    this.ramp(vol * 0.8, 1.2);
    if (this.timer) window.clearInterval(this.timer);
    this.schedule();
    this.timer = window.setInterval(this.schedule, 200);
  }

  stop() {
    this.ramp(0, 0.45);
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  setVolume(v: number) {
    this.ramp(v * 0.8, 0.2);
  }
}

/* ───────── bus ───────── */
class Bus {
  private el: HTMLAudioElement | null = null;
  /** sumber yang sudah dipasang di <audio> — dibandingkan sebagai string (el.src bernilai URL absolut) */
  private loadedSrc = "";
  private synth = new Synth();
  private cfg: Cfg = { src: "", volume: 0.6, loop: true };
  private wanted = false;
  private voice = false;
  private hidden = false;
  private playing = false;
  private chain: Promise<void> = Promise.resolve();
  private fade: number | null = null;
  private snap: AudioSnap = { wanted: false, playing: false, voice: false };
  private subs = new Set<() => void>();

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => this.setHidden(document.hidden));
    }
  }

  subscribe = (cb: () => void) => {
    this.subs.add(cb);
    return () => this.subs.delete(cb);
  };
  getSnap = () => this.snap;

  private emit() {
    this.snap = { wanted: this.wanted, playing: this.playing, voice: this.voice };
    this.subs.forEach((f) => f());
  }

  private queue() {
    this.chain = this.chain.then(() => this.apply()).catch(() => undefined);
  }

  private async apply() {
    const should = this.wanted && !this.voice && !this.hidden;
    if (should && !this.playing) {
      const ok = await this.play();
      if (!ok) this.wanted = false;
      this.playing = ok;
    } else if (!should && this.playing) {
      await this.pause();
      this.playing = false;
    }
    this.emit();
  }

  private fadeTo(el: HTMLAudioElement, target: number, ms: number): Promise<void> {
    if (this.fade) window.clearInterval(this.fade);
    return new Promise((resolve) => {
      const from = el.volume;
      const t0 = performance.now();
      this.fade = window.setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
        if (k >= 1) {
          if (this.fade) window.clearInterval(this.fade);
          this.fade = null;
          resolve();
        }
      }, 40);
    });
  }

  private async play(): Promise<boolean> {
    try {
      if (this.cfg.src) {
        if (!this.el) {
          this.el = new Audio();
          this.el.preload = "auto";
          // lagu selesai (loop mati) → tombol musik kembali ke keadaan mati, tidak "menyala" semu
          this.el.addEventListener("ended", () => {
            if (this.cfg.loop) return;
            this.wanted = false;
            this.playing = false;
            this.emit();
          });
        }
        // hanya ganti src bila benar-benar berbeda → musik lanjut dari posisi terakhir setelah voice note
        if (this.loadedSrc !== this.cfg.src) {
          this.el.src = this.cfg.src;
          this.loadedSrc = this.cfg.src;
        }
        this.el.loop = this.cfg.loop;
        this.el.volume = 0;
        await this.el.play();
        void this.fadeTo(this.el, this.cfg.volume, 900);
      } else {
        await this.synth.start(this.cfg.volume);
      }
      return true;
    } catch {
      return false;
    }
  }

  private async pause() {
    if (this.cfg.src && this.el) {
      await this.fadeTo(this.el, 0, 380);
      this.el.pause();
    } else {
      this.synth.stop();
    }
  }

  /** Pasang sumber/volume/loop dari settings. */
  configure(c: Partial<Cfg>) {
    const srcChanged = c.src !== undefined && c.src !== this.cfg.src;
    this.cfg = { ...this.cfg, ...c };
    if (this.el) this.el.loop = this.cfg.loop;
    if (srcChanged) {
      if (this.fade) window.clearInterval(this.fade);
      if (this.el) {
        this.el.pause();
        this.el.removeAttribute("src");
        this.el.load();
      }
      this.loadedSrc = "";
      this.synth.stop();
      if (this.playing) {
        this.playing = false;
        this.queue();
      }
    } else if (this.playing) {
      if (this.cfg.src && this.el) this.el.volume = this.cfg.volume;
      else this.synth.setVolume(this.cfg.volume);
    }
  }

  start() {
    this.wanted = true;
    this.hidden = typeof document !== "undefined" ? document.hidden : false;
    this.emit();
    this.queue();
    return this.chain;
  }
  stop() {
    this.wanted = false;
    this.emit();
    this.queue();
  }
  toggle() {
    return this.wanted ? this.stop() : this.start();
  }

  /** Dipanggil pemutar voice note. true = voice mulai bunyi, false = berhenti/selesai. */
  setVoice(active: boolean) {
    if (this.voice === active) return;
    this.voice = active;
    this.emit();
    this.queue();
  }

  private setHidden(h: boolean) {
    if (this.hidden === h) return;
    this.hidden = h;
    this.queue();
  }

  /** Matikan total (mis. keluar dari halaman). */
  shutdown() {
    this.wanted = false;
    this.voice = false;
    this.queue();
  }
}

let bus: Bus | null = null;
export function getBus(): Bus {
  if (!bus) bus = new Bus();
  return bus;
}

const SERVER_SNAP: AudioSnap = { wanted: false, playing: false, voice: false };

export function useBgm() {
  const b = getBus();
  const snap = useSyncExternalStore(b.subscribe, b.getSnap, () => SERVER_SNAP);
  return {
    ...snap,
    start: () => b.start(),
    stop: () => b.stop(),
    toggle: () => b.toggle(),
  };
}
