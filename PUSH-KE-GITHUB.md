# 📤 Cara Push Manual dari PC ke GitHub

Panduan singkat untuk mengunggah project ini ke
`https://github.com/aldyisyan/Undangan-ica-dan-iwan` dari komputer Anda sendiri.

---

## Opsi 1 — Pakai Arsip Lengkap (Paling Mudah ✅)

### Langkah 1 — Siapkan folder
Buka terminal / Git Bash di PC Anda:

```bash
# buat folder kerja
mkdir undangan-ica-iwan && cd undangan-ica-iwan
```

### Langkah 2 — Ekstrak arsip
Ekstrak `undangan-v3-clean.tar.gz` ke dalam folder tersebut.
(Windows: klik kanan → Extract All, atau pakai 7-Zip / WinRAR.)

Hasilnya harus seperti ini:
```
undangan-ica-iwan/
├── src/                 ← 36 file source Next.js
├── public/              ← gambar ilustrasi + dekorasi (14 gambar)
├── package.json
├── package-lock.json    ← dipakai Vercel saat install
├── vercel.json          ← perbaikan output directory (.next)
├── next.config.ts
├── tsconfig.json
├── drizzle.config.json
├── postcss.config.mjs
├── eslint.config.mjs
├── .gitignore
├── .env.example
├── DEPLOY-GUIDE.md
└── PUSH-KE-GITHUB.md    ← file ini
```

### Langkah 3 — Inisialisasi Git & Push
```bash
# masuk ke folder
cd undangan-ica-iwan

# inisialisasi repo
git init
git branch -M main
git remote add origin https://github.com/aldyisyan/Undangan-ica-dan-iwan.git

# ambil history lama dulu (opsional, supaya riwayat tetap ada)
git fetch origin
git reset --soft origin/main        # file Anda tetap, history lama dipertahankan

# tambahkan semua file
git add .

# pastikan .env TIDAK ikut (harus kosong hasil perintah ini)
git status --short | grep "\.env$" && echo "⚠️ HATI-HATI: .env ikut!" || echo "✅ .env tidak ikut"

# commit
git commit -m "fix: vercel.json outputDirectory .next + aset gambar + panduan push"

# push (pakai Personal Access Token bila diminta password)
git push -u origin main --force
```

> **Windows:** jalankan lewat *Git Bash* (bukan CMD) agar perintahnya sama.
> **Diminta password?** Jangan pakai password GitHub — pakai
> **Personal Access Token**: https://github.com/settings/tokens → Generate new token (classic)
> → centang scope **repo** → copy token → paste saat diminta password.

### Langkah 4 — Kalau `git push` ditolak karena remote sudah ada commit
```bash
git fetch origin
git reset --soft origin/main
git add .
git commit -m "fix: vercel.json + aset gambar"
git push -u origin main --force
```

---

## Opsi 2 — Pakai Patch (Kalau Repo Sudah Ter-clone di PC)

Kalau Anda **sudah punya clone** repo ini di PC:

```bash
cd Undangan-ica-dan-iwan

# taruh file patch di folder ini, lalu:
git apply --check fix-vercel-dist.patch   # cek dulu (tidak mengubah apa pun)
git apply fix-vercel-dist.patch           # terapkan

git add .
git commit -m "fix: vercel.json outputDirectory .next + aset gambar"
git push
```

---

## ✅ Checklist Sebelum Push

| Item | Cek |
|------|-----|
| `vercel.json` ada | ☐ — inilah perbaikan error `dist` |
| `public/images/` ada (14 gambar) | ☐ |
| `package-lock.json` ada | ☐ |
| `.env` **TIDAK** ikut | ☐ |
| `node_modules/`, `.next/` **TIDAK** ikut | ☐ |
| `git status` tidak menampilkan file aneh | ☐ |

Cek cepat:
```bash
ls vercel.json package-lock.json          # harus ada keduanya
ls public/images/art public/images/decor  # harus ada isinya
git status --short | grep -E "node_modules|\.env$|\.next/" && echo "ADA MASALAH" || echo "AMAN"
```

---

## ⚙️ Setelah Push — Setting di Vercel

1. **Project → Settings → General → Framework Preset → `Next.js`**
   (ini menimpa setting lama yang masih `Vite` / output `dist`)
2. **Settings → Environment Variables** → tambah:
   ```
   DATABASE_URL   = postgresql://…   (WAJIB)
   ```
   Opsional Supabase:
   ```
   SUPABASE_URL     = https://xxxx.supabase.co
   SUPABASE_ANON_KEY= eyJ…
   SUPABASE_BUCKET  = invite
   ```
3. **Deployments → Redeploy** (pilih "Redeploy without build cache" bila perlu)

### Buat tabel database (sekali saja)
```bash
DATABASE_URL="postgres://…" npx drizzle-kit push
```
Ini membuat tabel `wishes`, `guests`, `settings`.

### Buka
- Undangan: `https://YOUR-DOMAIN.vercel.app/`
- Undangan per tamu: `?to=Nama+Tamu` atau `?gid=<id>`
- Admin: `https://YOUR-DOMAIN.vercel.app/admin` → PIN `140626`

---

## 🔧 Troubleshooting

| Masalah | Solusi |
|---------|--------|
| `No Output Directory named "dist"` | Pastikan `vercel.json` ikut ter-push + Framework Preset = Next.js |
| `DATABASE_URL is required` saat runtime | Set env di Vercel lalu redeploy |
| Build gagal `xlsx` | Pastikan tidak ada file Vite lama (`src/pages`, `src/sections`, `vite.config.ts`) |
| `git push` ditolak | `git fetch origin && git reset --soft origin/main` lalu commit & push `--force` |
| Gambar 404 | Pastikan `public/images/` ikut ter-push |
| Tabel belum ada | `npx drizzle-kit push` dengan `DATABASE_URL` benar |

Panduan lengkap (Supabase sync, RLS, kirim WA ke tamu): **`DEPLOY-GUIDE.md`**
