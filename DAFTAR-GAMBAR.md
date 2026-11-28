# 🖼️ Daftar Gambar — WAJIB Ada di Project

Project ini butuh **14 gambar** di folder `public/images/`.
Tanpa ini, situs tampil **tanpa ilustrasi & tanpa dekorasi animasi**.

---

## ✅ Cek cepat — apakah gambar sudah ada?

Jalankan di folder project:

```bash
find public/images -type f | wc -l
```

- **Hasil `14`** → ✅ aman, lanjut push
- **Hasil `0` atau kurang dari 14** → ❌ jalankan script `KEMBALIKAN-GAMBAR.bat`
  (Windows) atau `bash kembalikan-gambar.sh` (Mac/Linux/Git Bash)

Cek juga sebelum commit:
```bash
git diff --cached --name-only | grep -c "public/images"
# harus: 14
```

---

## 📁 Struktur yang benar

```
public/
└── images/
    ├── art/                        ← 10 ilustrasi pasangan (risograph)
    │   ├── hero-couple.jpg        117 KB   sampul & hero
    │   ├── bride.jpg               96 KB   potret mempelai wanita
    │   ├── groom.jpg               84 KB   potret mempelai pria
    │   ├── meet-rain.jpg          269 KB   cerita: kampus & payung
    │   ├── road-trip.jpg          256 KB   cerita: liburan pertama
    │   ├── proposal.jpg           239 KB   cerita: lamaran rooftop
    │   ├── picnic.jpg             270 KB   cerita & galeri
    │   ├── bicycle.jpg            259 KB   galeri: sepeda & balon
    │   ├── rings.jpg              200 KB   galeri: cincin
    │   └── closing-walk.jpg       163 KB   penutup: berjalan bersama
    │
    └── decor/                      ← 4 dekorasi animasi (latar transparan)
        ├── garland.webp           188 KB   pembatas antar section
        ├── vine-vertical.webp      90 KB   sulur pinggir layar
        ├── birds-hearts.webp      173 KB   sepasang burung cinta
        └── flora-corner.webp      287 KB   karangan sudut yang "mekar"
```

**Total: 2,7 MB · 14 file**

---

## 🔧 Kalau folder `public/images` hilang

Tiga cara, pilih yang paling mudah:

### Cara 1 — Klik dua kali (Windows) ⭐ paling mudah
1. Buka folder project di File Explorer
2. **Klik dua kali `KEMBALIKAN-GAMBAR.bat`**
3. Muncul `SELESAI - 14 gambar di public\images\` → selesai

### Cara 2 — Terminal (Mac / Linux / Git Bash)
```bash
bash kembalikan-gambar.sh
```

### Cara 3 — Manual
Ekstrak `gambar-undangan.zip` (yang Anda download) sehingga isinya menjadi:
```
project/public/images/art/…  dan  project/public/images/decor/…
```

---

## 📤 Setelah gambar kembali

```bash
git add .
git diff --cached --name-only | grep -c "public/images"   # harus 14
git commit -m "tambah 14 gambar public/images"
git push
```

---

## 🎨 Tentang file `decor/`

Empat file `decor/*.webp` punya **latar transparan** (bukan JPG) — jangan dikonversi
ke JPG atau tambahkan latar putih, karena digunakan dengan efek menempel ke kertas.
Jangan juga di-rename, karena nama filenya dipanggil langsung di kode
(`src/lib/config.ts`).
