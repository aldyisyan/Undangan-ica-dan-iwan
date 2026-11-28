#!/usr/bin/env bash
# ============================================================
# push-ke-github.sh
# Script otomatis: sinkron kode terbaru ke GitHub
# Jalankan: bash push-ke-github.sh
# ============================================================
set -e

REPO_URL="https://github.com/aldyisyan/Undangan-ica-dan-iwan.git"
BRANCH="main"

echo ""
echo "============================================"
echo " PUSH UNDANGAN ICA & IWAN KE GITHUB"
echo "============================================"
echo ""

# -- cek git
if ! command -v git &>/dev/null; then
  echo "[X] git tidak ditemukan. Install dulu: https://git-scm.com"
  exit 1
fi

# -- init jika belum
if [ ! -d .git ]; then
  git init
  git branch -M main
fi

# -- pastikan remote
if ! git remote get-url origin &>/dev/null; then
  git remote add origin "$REPO_URL"
  echo "[+] Remote origin ditambahkan"
else
  git remote set-url origin "$REPO_URL"
fi

# -- ambil history remote agar tidak conflict
echo ""
echo "[1] Mengambil history remote..."
git fetch origin "$BRANCH" --depth=1 2>/dev/null || true
git reset --soft origin/"$BRANCH" 2>/dev/null || true

# -- cek gambar WAJIB ada
echo ""
echo "[2] Memeriksa gambar..."
IMG_COUNT=$(find public/images -type f 2>/dev/null | wc -l)
if [ "$IMG_COUNT" -lt 14 ]; then
  echo ""
  echo "[X] Gambar kurang! Ditemukan: $IMG_COUNT (harus 14)"
  echo "    Pastikan folder public/images/art/ dan public/images/decor/ ada dan berisi gambar."
  exit 1
fi
echo "    OK: $IMG_COUNT gambar ditemukan"

# -- stage semua
echo ""
echo "[3] Menyiapkan file untuk commit..."
git add .

# -- cek gambar masuk staging
STAGED_IMG=$(git diff --cached --name-only 2>/dev/null | grep -c "public/images/" 2>/dev/null || echo "0")
echo "    Gambar baru di staging: $STAGED_IMG"

# -- cek file terlarang TIDAK masuk
BAD=$(git status --short | grep -E "\.env$|node_modules/|\.next/" | wc -l)
if [ "$BAD" -gt 0 ]; then
  echo ""
  echo "[X] File berbahaya terdeteksi (.env / node_modules / .next):"
  git status --short | grep -E "\.env$|node_modules/|\.next/"
  echo "    Batalkan dan periksa .gitignore"
  exit 1
fi
echo "    OK: tidak ada file terlarang"

# -- status ringkas
echo ""
echo "[4] File yang akan di-commit:"
git status --short | awk '{print "    "$0}'

# -- commit
echo ""
MSG="fix: gambar public/images + config path statis (tidak pakai @/assets)"
git -c user.name="Undangan Ica & Iwan" \
    -c user.email="dev@undangan.local" \
    diff --cached --quiet 2>/dev/null && \
    echo "    (Tidak ada perubahan baru — repo sudah up-to-date)" || \
    git -c user.name="Undangan Ica & Iwan" \
        -c user.email="dev@undangan.local" \
        commit -m "$MSG"

# -- push
echo ""
echo "[5] Mendorong ke GitHub..."
echo "    (Jika diminta password: gunakan Personal Access Token)"
echo "    URL: https://github.com/settings/tokens → New token (classic) → centang repo"
echo ""
git push -u origin "$BRANCH" --force

echo ""
echo "============================================"
echo " SELESAI! Kode sudah di GitHub."
echo "============================================"
echo ""
echo "Langkah selanjutnya di Vercel:"
echo "  1. Settings → General → Framework Preset = Next.js"
echo "  2. Settings → Environment Variables:"
echo "       DATABASE_URL = postgresql://..."
echo "       (opsional) SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_BUCKET=invite"
echo "  3. Deployments → Redeploy (without build cache)"
echo "  4. Jalankan sekali: DATABASE_URL='...' npx drizzle-kit push"
echo ""
