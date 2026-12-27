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


## Sampul parallax 3D (baru)

Halaman pembuka kini berupa **adegan ilustrasi berlapis** (gazebo → pohon → gapura → tangga → pengantin → semak → bunga, plus daun berjatuhan) yang ditumpuk pada kedalaman berbeda:

- Bergerak mengikuti **kursor** (desktop), **sentuhan/geser** dan **kemiringan ponsel** (iPhone meminta izin lewat tombol kecil “Aktifkan gerak 3D”). Saat diam, kamera bergerak pelan sendiri.
- Saat **Buka Undangan** ditekan, kamera **maju menembus gapura** lalu masuk ke halaman utama.
- Hero setelah sampul memakai komposisi yang sama (gapura + pengantin + semak + bunga).
- Menghormati `prefers-reduced-motion` dan tombol **Aktifkan semua animasi** di admin.
- Semua lapisan bisa diganti: **Admin → Gambar → Adegan sampul 3D** (PNG/WebP bertransparan). Pengaturan di **Admin → Animasi → Sampul parallax 3D** (aktif/nonaktif, kedalaman, gyro, daun).
- **Editor langsung**: Admin → **Adegan 3D** — klik lalu **seret** lapisan di pratinjau, atur ukuran/kedalaman/parallax/putar/blur/transparansi dengan slider, sembunyikan, gandakan, **tambah lapisan baru**, atau ganti gambarnya. Disimpan di `settings.fx.sceneLayers` & `settings.fx.sceneExtra` (tanpa perubahan skema database).
- File bawaan: `public/images/scene/*.webp` · definisi posisi/kedalaman lapisan: `src/lib/scene.ts` · komponen: `src/components/scene3d.tsx`.

Integrasi Supabase / PostgreSQL **tidak diubah** (`src/server/storage.ts`, `src/db/*`, variabel env sama).

## Pembaruan tata letak & jenis undangan

- **Hero**: kotak foto/ilustrasi pasangan dihapus; judul *The Wedding of Ica & Iwan* kini tepat di tengah layar. Heading besar hari-tanggal di “Simpan Tanggal” juga dihapus.
- **3 jenis undangan**: **Akad saja**, **Akad + Resepsi**, **Resepsi saja** — tersedia di jenis bawaan, tambah tamu, filter, aksi massal, dialog kirim WhatsApp, dan pratinjau admin.
- **Barcode (QR) tiap undangan**: Admin → Tamu & Kirim → *Barcode & link tiap jenis undangan* (3 QR + salin link + unduh PNG siap cetak, link umum `/?ea=…&er=…`), dan tombol **QR** pada tiap tamu untuk link bernama.
- **Dress Code**: unggah gambar *Wanita* (tampil di atas) dan *Pria* (di bawah) di Teks & Section → Dress code; bila terisi, keterangan teks pria/wanita disembunyikan. Rasio mengikuti gambar.
- **Where to Stay**: tab admin baru; section tampil setelah RSVP & sebelum Ucapan. Kumpulan gambar (opsional keterangan & tautan) dengan rasio mengikuti gambar asli; otomatis tersembunyi bila kosong.
- **Galeri & peta**: rasio foto mengikuti gambar asli; thumbnail admin tidak lagi terpotong.
- Perbaikan: link `?ea=&er=` tidak lagi memicu peringatan hidrasi. Dependensi baru: `qrcode` (jalankan `npm install`).

## Edit langsung teks, dekorasi & ilustrasi (baru)

Admin → **Edit Langsung**: klik elemen di pratinjau (sampul maupun seluruh halaman) lalu **seret**, atau **klik-ganda** sebuah teks untuk mengetik langsung. Panah keyboard menggeser 1 px (Shift = 10 px). Slider mengatur geser, ukuran, putar; elemen juga bisa disembunyikan atau di-reset.

- Mode **Teks** memilih tulisan; mode **Dekorasi & ilustrasi** memilih bunga, sulur, stiker, burung, orbit, dan semua gambar. Klik ulang pada titik yang sama memilih lapisan di belakangnya.
- Posisi disimpan **terpisah untuk HP dan layar lebar** (≥768px). Disimpan di `settings.layout` (tanpa perubahan skema database).
- Mesin: `src/components/live-edit.tsx` (memberi kunci stabil `ruang:jenis:urutan`, memakai properti CSS `translate/scale/rotate` agar tidak bentrok dengan animasi). Bila isi asli elemen berubah, edit lamanya otomatis diabaikan agar tidak salah sasaran.
- **Tata letak pratinjau**: tombol **⇄ Tukar** menukar posisi pratinjau & editor; **Normal / Besar / Penuh** mengatur lebar. Mode Tablet/Desktop dirender pada lebar asli lalu diperkecil (tidak lagi terpotong). Pilihan diingat per perangkat; tab *Adegan 3D* dan *Edit Langsung* otomatis memakai ukuran Besar.

## RSVP dan Ucapan dipisah

- **RSVP** (`#rsvp`): hanya nama, kehadiran (hadir / tidak / ragu), dan jumlah tamu (maks. 2). Setelah terkirim ada tombol menuju bagian ucapan.
- **Ucapan & Doa** (`#ucapan`): formulir ucapan sendiri + dinding doa. Ucapan tidak dihitung sebagai kehadiran.
- Keduanya tetap memakai satu penyimpanan `wishes` (tanpa perubahan skema Supabase); tiap entri kini punya penanda `kind` (`rsvp` / `ucapan`). Data lama (tanpa `kind`) tetap dibaca: dihitung sebagai RSVP, dan ucapannya tetap tampil di dinding doa.
- Admin: statistik hanya menghitung RSVP; tab **RSVP & Ucapan** punya filter *Ucapan*; CSV punya kolom `jenis`; section **RSVP** dan **Ucapan & doa** bisa dimatikan sendiri-sendiri di Teks & Section.

## Penyempurnaan lain

- **Perbaikan bug**: hydration mismatch pada ilustrasi bawaan (probe gambar kini dijalankan setelah hidrasi).
- **Keamanan API**: pembatas laju & anti-duplikat RSVP, kolom jebakan bot, id ucapan unik; validasi isi file unggahan (magic bytes) + batas ukuran; pengaturan hanya menerima kunci yang dikenal & daftar dibatasi; header keamanan (nosniff, frame same-origin, referrer, permissions) dan cache gambar statis.
- **Admin**: menu berkelompok, penanda tab aktif, **Ctrl/⌘+S** untuk Simpan & Terbitkan, peringatan bila PIN masih bawaan, layar masuk bertema dengan tombol lihat PIN.

## RSVP "Tidak Hadir" bertahap, urutan section, footer baru

- **RSVP Tidak Hadir**: tombol kirim berubah menjadi *"Beneran nih gak hadir ?"* → dua pilihan: **Yaudah deh hadir** (opsi kehadiran tinggal *Hadir*) atau **Maaf ya gabisa hadir** (RSVP terkirim, lalu pop-up tampil). Teks & gambar pop-up diatur di **Admin → Teks & Section → Pop-up "Maaf ya gabisa hadir"** (rasio gambar mengikuti gambar yang diunggah). Disimpan di `settings.declineTitle/declineText/declineImage`.
- **Urutan section**: **Admin → Teks & Section → Urutan section** — seret gagang ⠿ (mouse/sentuhan) atau pakai ▲ ▼. Disimpan di `settings.sectionOrder`; hero tetap di atas dan penutup tetap di bawah. Menu navigasi atas ikut mengikuti urutan.
- **Footer**: tulisan kecil paling bawah kini bisa diubah di Teks & Section (`texts.footerNote`).

- **Dress code**: gambar (bila diisi) tampil di bagian atas card masing-masing, satu card dengan keterangan teks Pria/Wanita (wanita di atas, pria di bawah).
- **Foto mempelai**: unggah **Foto asli** di Admin → Pasangan & Acara (atau Gambar → Mempelai). Saat foto di undangan ditekan/ditahan, foto berganti ke foto asli; dilepas → kembali. Kosong = tidak ada efek. Disimpan di `settings.bridePhotoReal/groomPhotoReal`.

- **Benang tarik-menarik di kalender**: gambar benang (bawaan `public/images/decor/thread-tug.webp`, bisa diganti/dimatikan di Admin → Gambar → Sampul & foto utama) menggantung di tepi atas kalender dan bergerak bolak-balik. Disimpan di `settings.showCalendarThread/calendarThread`.
- **Posisi benang**: lingkaran merah benang berpatokan pada lingkaran tanggal 16 di gambar kalender (`CALENDAR_PHOTO_CIRCLE` di `src/lib/settings.ts`). Benang bisa disesuaikan di **Admin → Edit Langsung → Dekorasi & ilustrasi** (elemen `benang` di section Hitung Mundur): seret, ubah ukuran, putar — ukuran & putar berporos di pusat lingkaran. Foto kalender kini tampil sesuai rasio aslinya (tidak dipotong).
- **Burung cinta 3 slot**: tiga titik burung cinta (salam pembuka, kotak "Ucapan" kosong, foto penutup) kini punya gambar sendiri-sendiri di **Admin → Gambar → Dekorasi bergerak** (Burung cinta 1/2/3). Slot 2 & 3 yang dikosongkan otomatis mengikuti Burung cinta 1, jadi tampilan lama tidak berubah. Kunci: `settings.assets.birds / birdsWishes / birdsClosing`.
- **Undangan grup**: di Admin → Tamu, tiap undangan bisa **Perorangan** (maks. 2 orang) atau **Grup** dengan kapasitas yang ditentukan pengantin (2–200). Kapasitas dipakai di formulir RSVP (tombol +/− atau ketik angka, dibatasi ke kapasitas), divalidasi ulang di server (`/api/wishes`), tampil sebagai label di daftar tamu & dialog kirim WA, dan bisa disisipkan ke pesan WhatsApp lewat `{kapasitas}` (otomatis ikut untuk grup). Link umum tanpa nama tetap maks. 2.
- **Ilustrasi pelengkap (stiker)**: tanpa border/bingkai/latar — gambar PNG/WebP ditampilkan utuh sesuai rasio aslinya.
- **Where to Stay**: gambar di atas, teks judul section di bawahnya (keterangan tiap gambar tetap di bawah gambarnya).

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
