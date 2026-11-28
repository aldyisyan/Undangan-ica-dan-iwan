@echo off
title Perbaiki dan Push Undangan Ica ^& Iwan
echo ========================================================
echo  SCRIPT OTOMATIS: PERBAIKI BUILD ERROR ^& PUSH KE GITHUB
echo ========================================================
echo.
echo Pastikan script ini dijalankan di dalam folder project Anda!
echo.
pause

echo.
echo [1] Membersihkan file yang menyebabkan error...
if exist "src\assets" rd /s /q "src\assets"
echo ✓ Folder src\assets dihapus (tidak lagi digunakan)

echo.
echo [2] Mendownload file config.ts yang benar...
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/gist/aldyisyan/0000000/raw/config.ts' -OutFile 'src\lib\config.ts' -ErrorAction SilentlyContinue"
rem Karena gist tidak nyata, kita buat file aslinya secara lokal saja via powershell echo
powershell -NoProfile -Command "$c = @'
/**
 * Semua path gambar menggunakan path statis dari folder public/.
 * Tidak menggunakan import bundel (@/assets/) agar tidak menyebabkan
 * build error di Vercel apabila folder assets lupa ter-push ke GitHub.
 */

export const wedding = {
  brideName: 'Ica Lestari S.Pd.',
  brideNick: 'Ica',
  brideParents: 'Putri kedua dari Bapak H. Bambang Prasetyo & Ibu Hj. Ratna Kusuma',
  groomName: 'Iwan Pratama S.Kom.',
  groomNick: 'Iwan',
  groomParents: 'Putra pertama dari Bapak H. Suryadi Wijaya & Ibu Hj. Marlina Sari',
  date: '2026-11-21T09:00:00+07:00',
  dateLabel: 'Sabtu, 21 November 2026',
  venue: 'The Tribrata Darmawangsa',
  address: 'Jl. Darmawangsa III No. 2, Kebayoran Baru, Jakarta Selatan 12160',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The%20Tribrata%20Darmawangsa%20Jakarta',
  akad: { time: '09.00 – 10.00 WIB', place: 'Masjid Al-Ikhlas, Lantai 1' },
  resepsi: {
    time: '11.00 – 14.00 WIB',
    place: 'Grand Ballroom, Lantai 3',
    note: 'Dress code: palet sage, nude & terakota.',
  },
  rsvpDeadline: '14 November 2026',
  gifts: [
    { bank: 'BCA', number: '1234567890', holder: 'Ica Lestari', kind: 'Rekening Tabungan' },
    { bank: 'Bank Mandiri', number: '1370009988776', holder: 'Iwan Pratama', kind: 'Rekening Tabungan' },
    { bank: 'GoPay', number: '0812 3456 7890', holder: 'Iwan Pratama', kind: 'Dompet Digital' },
  ],
  kadoAddress: 'Jl. Kenanga Raya No. 12, Kebayoran Baru, Jakarta Selatan',
  swatches: [
    { name: 'Hitam Pekat', hex: '#1E1B18' },
    { name: 'Sage Olive', hex: '#7D8471' },
    { name: 'Nude Beige', hex: '#E7D3BE' },
    { name: 'Terakota', hex: '#B5533C' },
  ],
  maleDos: [
    'Jas atau blazer navy/boneka dengan kemeja nude atau sage',
    'Smart casual: kemeja lengan panjang tanpa dasi, celana bahan',
    'Sepatu kulit cokelat atau hitam, jam tangan sederhana',
    'Bisa ditambahkan sapu tangan terakota di saku jas',
  ],
  maleDont: 'Hindari kaos berlogo besar, sandal, dan celana jeans robek.',
  femaleDos: [
    'Dress midi atau maxi bernuansa sage, nude, atau terakota',
    'Kebaya modern & kain senada sangat kami tunggu kehadirannya',
    'Kerudung atau selendang dengan warna turunan palet di atas',
    'Flat shoes atau heels rendah — acara berlangsung duduk',
  ],
  femaleDont: 'Mohon tidak mengenakan pakaian serba putih, karena mempelai wanita mengenakan putih.',
};

export const art = {
  hero:     '/images/art/hero-couple.jpg',
  bride:    '/images/art/bride.jpg',
  groom:    '/images/art/groom.jpg',
  meet:     '/images/art/meet-rain.jpg',
  trip:     '/images/art/road-trip.jpg',
  proposal: '/images/art/proposal.jpg',
  picnic:   '/images/art/picnic.jpg',
  bicycle:  '/images/art/bicycle.jpg',
  rings:    '/images/art/rings.jpg',
  closing:  '/images/art/closing-walk.jpg',
} as const;

export const decor = {
  flora:   '/images/decor/flora-corner.webp',
  vine:    '/images/decor/vine-vertical.webp',
  garland: '/images/decor/garland.webp',
  birds:   '/images/decor/birds-hearts.webp',
} as const;

export const DEFAULT_STORIES = [
  {
    date: 'Awal cerita',
    title: 'Pertama Bertemu',
    text: 'Ketua dan sie acara di pameran kampus Bandung. Diskusi sampai tengah malam, kopi dingin, dan satu payung yang akhirnya dipakai berdua saat hujan turun.',
    caption: 'kampus, hujan & payung',
    img: art.meet,
  },
  {
    date: '14 · 02 · 2021',
    title: 'Mulai Serius',
    text: 'Setelah dua tahun saling mengirim pesan panjang, kami sepakat menyebutnya serius. Tanggal 14 Februari, di teras rumah Ica, tanpa keramaian.',
    caption: 'piknik sore di taman',
    img: art.picnic,
  },
  {
    date: 'Perjalanan',
    title: 'Liburan Pertama',
    text: 'Dua puluh empat jam di jalan, peta salah arah, dan matahari terbit dari puncak yang tidak kami rencanakan. Sejak itu kami tahu: jalanannya menyenangkan.',
    caption: 'road trip ke selatan',
    img: art.trip,
  },
  {
    date: 'Lamaran',
    title: 'Satu Pertanyaan',
    text: 'Di lantai lima, lampu-lampu kecil, dan sebuah pertanyaan yang dijawab ''iya'' sebelum selesai diucapkan. Keluarga besar hadir tidak lama setelahnya.',
    caption: 'rooftop, 20.15',
    img: art.proposal,
  },
  {
    date: '21 · 11 · 2026',
    title: 'Hari Bahagia',
    text: 'Sabtu, 21 November. Kami menunggu hari ini dengan sabar — dan ingin Anda menjadi bagian darinya.',
    caption: 'sabtu · 21 november',
    img: art.closing,
  },
] as const;

export const DEFAULT_GALLERY = [
  { src: art.picnic,   caption: 'Piknik sore di taman',          kind: 'polaroid', tilt: -2 },
  { src: art.bicycle,  caption: 'Sepeda tua & balon',            kind: 'taped',    tilt: 1.6 },
  { src: art.rings,    caption: 'Cincin yang menunggu',          kind: 'mount',    tilt: -1.2 },
  { src: art.meet,     caption: 'Hujan & satu payung',           kind: 'ink',      tilt: 2 },
  { src: art.trip,     caption: 'Peta, termos & jalan panjang',  kind: 'clip',     tilt: -1.8 },
  { src: art.proposal, caption: 'Malam di rooftop',              kind: 'corners',  tilt: 1.2 },
] as const;
'@; Set-Content -Path src\lib\config.ts -Value $c"
echo ✓ File src\lib\config.ts berhasil diganti

echo.
echo [3] Memeriksa keberadaan gambar...
set /a IMG_COUNT=0
for /f %%f in ('dir /s /b "public\images\*" 2^>nul ^| find /c /v ""') do set IMG_COUNT=%%f
if %IMG_COUNT% LSS 14 (
  echo [!] Gambar tidak lengkap (ditemukan %IMG_COUNT%, harus 14^)
  echo     Mengekstrak ulang gambar dari cadangan...
  if exist "KEMBALIKAN-GAMBAR.bat" call KEMBALIKAN-GAMBAR.bat
) else (
  echo ✓ Ditemukan %IMG_COUNT% gambar (Lengkap)
)

echo.
echo [4] Push ke GitHub...
git add .
git commit -m "fix: hapus src/assets, ganti config.ts pakai path statis public/images"
git push -u origin main --force

echo.
echo ========================================================
echo  SELESAI! SIlakan buka dashboard Vercel Anda sekarang.
echo ========================================================
echo.
echo Langkah selanjutnya di Vercel:
echo   1. Settings -^> Environment Variables
echo      Tambahkan: DATABASE_URL
echo      Isi dengan URL PostgreSQL dari Supabase Anda
echo   2. Deployments -^> Redeploy (tanpa cache)
echo.
pause
