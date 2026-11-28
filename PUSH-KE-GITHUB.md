# 📤 Cara Push Manual dari PC ke GitHub

Panduan untuk mengunggah project ke
`https://github.com/aldyisyan/Undangan-ica-dan-iwan` dari komputer Anda sendiri.

> ⚠️ **Baca dulu:** masalah umum adalah **gambar `public/images/` tidak ikut ter-push**.
> Karena itu **wajib** menjalankan **Langkah 3 (Verifikasi)** sebelum push.

---

## 📦 File yang harus Anda download

Buka preview undangan, lalu download **dua-duanya**:

| File | Isi | Kapan dipakai |
|------|-----|---------------|
| **`undangan-v4.zip`** (5,3 MB) | Project **LENGKAP**: source + gambar + **cadangan gambar** + script | **Utama** — pakai ini |
| **`gambar-undangan.zip`** (2,6 MB) | **HANYA 14 gambar** `public/images/` | Cadangan tambahan |

Di dalam `undangan-v4.zip` sudah ada **dua salinan gambar**:
- `public/images/…` → lokasi asli (dipakai situs)
- `GAMBAR/…` → cadangan flat, di root

Bila `public/images` kosong setelah ekstrak → **klik dua kali `KEMBALIKAN-GAMBAR.bat`** (Windows) atau `bash kembalikan-gambar.sh` → 14 gambar otomatis dikembalikan.

Detail daftar gambar: **`DAFTAR-GAMBAR.md`**

> Jangan pakai `fix-vite-build.patch` / `fix-vercel-dist.patch` — patch binary
> sering gagal menyalin gambar. **Gunakan ZIP.**

---

## Langkah 1 — Ekstrak (Windows)

1. Klik kanan `undangan-ica-iwan-v3.zip` → **Extract All…** → **Extract**
2. Masuk ke folder hasil ekstrak:

```
undangan-ica-iwan-v3\
├── src\                 ← 36 file source Next.js
├── public\images\art\   ← 10 ilustrasi   ✅ WAJIB ADA
├── public\images\decor\ ← 4 dekorasi     ✅ WAJIB ADA
├── package.json
├── package-lock.json    ← dipakai Vercel saat install
├── vercel.json          ← perbaikan error "dist"
├── next.config.ts · tsconfig.json · drizzle.config.json
├── postcss.config.mjs · eslint.config.mjs
├── .gitignore · .env.example
├── DEPLOY-GUIDE.md
└── PUSH-KE-GITHUB.md    ← file ini
```

**macOS/Linux:**
```bash
unzip undangan-ica-iwan-v3.zip -d undangan-ica-iwan && cd undangan-ica-iwan
```

> **Bila `public\images` kosong/hilang:** ekstrak juga `gambar-undangan.zip`
> ke dalam folder project sehingga menjadi `public\images\…`

---

## Langkah 2 — Init Git & Push

Buka **Git Bash** (Windows) atau Terminal:

```bash
cd path/ke/undangan-ica-iwan-v3

git init
git branch -M main
git remote add origin https://github.com/aldyisyan/Undangan-ica-dan-iwan.git

# ambil history lama (opsional, supaya riwayat tetap ada)
git fetch origin
git reset --soft origin/main

git add .
```

---

## Langkah 3 — VERIFIKASI (wajib sebelum commit)

Jalankan perintah berikut dan **pastikan semua ✅**:

```bash
# 1. gambar harus 14 file
echo "JUMLAH GAMBAR: $(find public/images -type f | wc -l)"
#    → diharapkan: JUMLAH GAMBAR: 14

# 2. file wajib ada
for f in vercel.json package-lock.json .env.example PUSH-KE-GITHUB.md; do
  [ -f "$f" ] && echo "OK  $f" || echo "HILANG  $f"
done

# 3. gambar harus masuk staging git (ini yang paling sering gagal!)
echo "GAMBAR DI GIT: $(git diff --cached --name-only | grep -c 'public/images')"
#    → diharapkan: GAMBAR DI GIT: 14

# 4. pastikan .env & node_modules TIDAK ikut
git status --short | grep -E "\.env$|node_modules|\.next/" && echo "ADA MASALAH" || echo "AMAN"
```

**Harus muncul:**
```
JUMLAH GAMBAR: 14
OK  vercel.json
OK  package-lock.json
OK  .env.example
OK  PUSH-KE-GITHUB.md
GAMBAR DI GIT: 14
AMAN
```

> ❌ **Jika `GAMBAR DI GIT` kurang dari 14** → jangan commit.
> Ekstrak ulang `gambar-undangan.zip`, lalu ulangi `git add .`

---

## Langkah 4 — Commit & Push

```bash
git commit -m "fix: vercel.json output .next + 14 gambar public/images + package-lock"
git push -u origin main --force
```

> **Diminta password?** Jangan pakai password GitHub. Pakai
> **Personal Access Token**: https://github.com/settings/tokens →
> *Generate new token (classic)* → centang scope **repo** → copy → paste.

### Verifikasi di GitHub (setelah push)
Buka repo → pastikan folder ini ada dan berisi gambar:
```
public/images/art/     (10 file .jpg)
public/images/decor/   (4 file .webp)
```

---

## ⚙️ Setelah Push — Setting di Vercel

1. **Settings → General → Framework Preset → `Next.js`**
   (menimpa setting lama yang masih `Vite` / output `dist`)
2. **Settings → Environment Variables**:
   ```
   DATABASE_URL   = postgresql://…        (WAJIB)
   ```
   Opsional Supabase:
   ```
   SUPABASE_URL      = https://xxxx.supabase.co
   SUPABASE_ANON_KEY = eyJ…
   SUPABASE_BUCKET   = invite
   ```
3. **Deployments → Redeploy** (pilih *Redeploy without build cache* bila perlu)

### Buat tabel database (sekali saja)
```bash
DATABASE_URL="postgres://…" npx drizzle-kit push
```

### Buka
- Undangan: `https://YOUR-DOMAIN.vercel.app/`
- Per tamu: `?to=Nama+Tamu` atau `?gid=<id>`
- Admin: `/admin` → PIN `140626`

---

## 🔧 Troubleshooting

| Masalah | Solusi |
|---------|--------|
| **Gambar tidak ikut ter-push** | Jalankan **Langkah 3** — cek `GAMBAR DI GIT: 14`. Bila kurang, ekstrak `gambar-undangan.zip` lalu `git add .` lagi |
| Gambar 404 di situs | `public/images/` belum ada di GitHub → ulangi push |
| `No Output Directory named "dist"` | Pastikan `vercel.json` ikut ter-push + Framework Preset = Next.js |
| `DATABASE_URL is required` | Set env di Vercel lalu redeploy |
| Build gagal `xlsx` | Pastikan tidak ada file Vite lama (`src/pages`, `vite.config.ts`) |
| `git push` ditolak | `git fetch origin && git reset --soft origin/main` lalu commit & `push --force` |

Panduan lengkap (Supabase sync, RLS, kirim WA): **`DEPLOY-GUIDE.md`**
