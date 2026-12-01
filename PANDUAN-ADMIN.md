# Panduan Admin Undangan

Buka halaman admin: **`/admin`** (Next.js/Vercel) atau **`#/admin`** (versi Vite / satu file HTML).
PIN bawaan `140626` — ganti di *Pasangan & Acara → Keamanan*.

Layar admin terbagi dua: **form di kiri, preview langsung di kanan** (di HP: tombol 👁 Preview).
Setiap perubahan langsung terlihat di preview; baru tampil ke tamu setelah klik **Simpan & Terbitkan**.

## Isi menu

| Menu | Fungsi |
|---|---|
| Ringkasan | Statistik RSVP, link umum, daftar yang belum dilengkapi |
| Pasangan & Acara | Nama, foto, tanggal (hitung mundur & kalender otomatis), jam akad/resepsi, lokasi, **upload gambar peta** |
| Gambar | **Semua** gambar: sampul, mempelai, peta, kalender, penutup, Love Story (teks+foto), galeri (banyak foto, bingkai, urutan), ilustrasi pelengkap, dekorasi transparan |
| Animasi | Paket gerak (Halus/Standar/Meriah/Minimal/Statis), kecepatan, kelopak jatuh, parallax, sentuh-hati, tekstur kertas, tiap dekorasi & gerakan kecil bisa dimatikan |
| Tema & Font | 5 pasangan font serasi tema scrapbook, font per peran, palet warna |
| Musik & Voice Note | Upload/rekam audio, volume, autoplay, uji koordinasi musik ↔ voice note |
| Tamu & Kirim | Daftar tamu, **jenis undangan per tamu**, kirim WhatsApp |
| Teks & Section | Salam/kutipan/penutup, tampil-sembunyi section, dress code, amplop digital |
| Ucapan RSVP | Daftar ucapan, filter, hapus, ekspor CSV |
| Koneksi & Cadangan | Status Supabase, kredensial (mode Vite), unduh/muat cadangan JSON |

## Kirim undangan: Resepsi saja atau Akad sampai Resepsi

1. **Tamu & Kirim** → tambah tamu (atau tempel daftar banyak sekaligus) dan pilih *Diundang ke*.
2. Pada tiap tamu ada pilihan **Akad + Resepsi / Resepsi saja** — bisa diubah kapan saja, atau dipilih beberapa tamu sekaligus.
3. Klik **Kirim WA** → pilih jenis undangan di dialog, pesan WhatsApp (jadwal otomatis menyesuaikan) bisa diedit, lalu *Buka WhatsApp*.

Tamu *Resepsi saja* hanya melihat kartu Resepsi; hitung mundur, tombol kalender (Google/iCal), dan sampul ikut menyesuaikan.
Link tamu: `?to=<nama>&ea=<1|0>&er=<1|0>` (ea = akad, er = resepsi).

## Musik latar & Voice Note

* Musik latar mulai saat tamu menekan **Buka Undangan** (bisa dimatikan dari tombol musik).
* Saat **voice note diputar, musik latar berhenti otomatis (fade)**; saat voice note **selesai atau dijeda, musik lanjut otomatis**.
  Jika tamu sengaja mematikan musik, musik tidak menyala sendiri.
* Tanpa file musik, undangan memakai alunan piano bawaan.

## Dua mode jalan

| | Next.js / Vercel | Vite (satu file HTML) |
|---|---|---|
| Data | `/api/*` → Supabase (env di Vercel) | Langsung ke Supabase dari browser, atau lokal (browser admin) bila belum diisi |
| Batas upload | 4 MB (batas fungsi Vercel) | 8 MB gambar / 15 MB audio |
| Kredensial Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | isi `src/lib/runtime.ts` atau `VITE_SUPABASE_*` |

File khusus Vite (abaikan di deploy Next.js): `index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`, `src/assets/`, `src/lib/runtime.ts`, `src/lib/shell.ts`.

## Catatan

* Folder `public/images/art/*.jpg` tidak ada di repo. Selama belum ada, undangan memakai **ilustrasi bawaan (SVG)** — ganti semuanya dari menu *Gambar*.
* `PUT /api/settings` dan `POST /api/upload` kini wajib PIN admin.
* Disarankan memindahkan PIN keluar dari `settings.json` (saat ini terbaca publik oleh siapa pun yang membuka file itu di bucket).
