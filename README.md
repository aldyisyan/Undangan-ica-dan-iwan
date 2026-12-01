# Undangan Pernikahan Ica & Iwan

Undangan digital (Next.js App Router + Tailwind v4) dengan **halaman admin interaktif** di `/admin`.

## Deploy ke Vercel

1. Push repo ini ke GitHub → **Import** di Vercel (framework terdeteksi otomatis: Next.js).
2. Isi **Environment Variables** (pilih salah satu penyimpanan):

| Opsi | Variabel | Catatan |
|---|---|---|
| **A. Supabase Storage** (rekomendasi, tanpa database) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_BUCKET` (default `invite`) | Bucket harus **Public** + 4 policy di bawah |
| **B. PostgreSQL** (Neon / Vercel Postgres) | `DATABASE_URL` | Tabel `kv_store` & `media_files` dibuat otomatis |

Opsional: `AUTH_SECRET` (rahasia tambahan untuk hash PIN — **sangat disarankan** untuk opsi A), `ADMIN_PIN` (PIN awal, bawaan `140626`), `NEXT_PUBLIC_SITE_URL`.
Tanpa variabel penyimpanan, undangan tetap tampil dengan data bawaan, tetapi perubahan admin tidak bisa disimpan.

### Policy Supabase (SQL Editor)

```sql
CREATE POLICY "allow_read"   ON storage.objects FOR SELECT TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_insert" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'invite');
CREATE POLICY "allow_update" ON storage.objects FOR UPDATE TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_delete" ON storage.objects FOR DELETE TO anon USING (bucket_id = 'invite');
```

Cek status koneksi di `/api/health` atau **Admin → Koneksi & Cadangan**.

## Yang diperbaiki agar aman di-push ke Vercel

- `package.json` kini Next.js penuh (sebelumnya Vite-only → build Vercel gagal). Dependensi `clsx` & `tailwind-merge` ditambahkan.
- File sisa Vite (`index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`, `runtime.ts`, `shell.ts`, `local-media.ts`) dibuang; `tsconfig` tidak lagi memeriksa file yang bukan bagian Next.
- Gambar `public/images/art/*.jpg` (hilang dari repo) dipulihkan; `public/download/*.patch` (90 rb baris) dibuang.
- **PIN admin tidak lagi bocor**: sebelumnya `adminPin` ikut terkirim ke semua pengunjung lewat `/api/settings` dan tersimpan di bucket publik. Kini PIN diverifikasi di server (`/api/auth`), disimpan sebagai hash scrypt, dan percobaan salah dibatasi (429).
- Upload audio > 4 MB (batas fungsi Vercel ≈ 4,5 MB) dikirim langsung dari browser ke Supabase (maks. 20 MB).
- `/api/media` mendukung HTTP Range agar musik & voice note bisa diputar/di-seek di Safari/iOS.
- Musik latar kini **lanjut dari posisi terakhir** setelah voice note selesai (sebelumnya mulai dari awal).
- Pratinjau link WhatsApp (OG image/judul/deskripsi) bisa diatur dari admin.

## Panduan Admin (`/admin`, PIN awal `140626`)

Form di kiri, **preview langsung** di kanan. Perubahan baru terbit ke tamu setelah **Simpan & Terbitkan**.

| Menu | Fungsi |
|---|---|
| Ringkasan | Statistik RSVP, link umum, daftar yang belum dilengkapi |
| Pasangan & Acara | Nama, tanggal, jam akad/resepsi, lokasi, ganti PIN |
| Gambar | **Semua gambar** bisa diganti: sampul, mempelai, **peta lokasi** (juga ada di kartu Galeri), Love Story, galeri (banyak foto, bingkai, urutan), ilustrasi, dekorasi |
| Animasi | Paket gerak, kecepatan, kelopak jatuh, parallax, tiap dekorasi/gerakan bisa dimatikan |
| Tema & Font | 5 pasangan font serasi tema scrapbook, font per peran, palet warna |
| Musik & Voice Note | Ganti musik latar (upload), rekam/upload voice note, volume, autoplay |
| Tamu & Kirim | Daftar tamu, **jenis undangan per tamu: Akad + Resepsi / Resepsi saja**, kirim WhatsApp |
| Teks & Section | Salam, kutipan, penutup, tampil/sembunyi section, amplop digital, pratinjau link |
| Ucapan RSVP | Daftar ucapan, filter, hapus |
| Koneksi & Cadangan | Status penyimpanan, unduh/muat cadangan JSON |

Link tamu kini pendek: `?g=<kode8>` — nama, jenis undangan (Akad + Resepsi / Resepsi saja), dan RSVP ditarik dari database setiap kali dibuka, jadi perubahan admin langsung terlihat tanpa mengganti link.
Link lama `?gid=<id>&to=<nama>&ea=<1|0>&er=<1|0>` tetap didukung. Bila kode belum ada, kode dibuat otomatis saat daftar tamu dimuat (tombol ↻ Muat ulang).

Ketika tamu mengirim RSVP lewat link, database menandai `respondedAt` pada kartu tamu — tampil di admin tanpa muat ulang (diperbarui tiap 20 detik).
Saat voice note diputar, musik latar berhenti (fade) dan lanjut otomatis setelah selesai/dijeda.

## Pengembangan lokal

```bash
npm install
cp .env.example .env   # isi salah satu opsi penyimpanan
npm run dev
```
