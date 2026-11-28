#!/usr/bin/env bash
set -e

REPO_URL="https://github.com/aldyisyan/Undangan-ica-dan-iwan.git"
BRANCH="main"

echo "============================================"
echo " PUSH UNDANGAN ICA & IWAN KE GITHUB"
echo "============================================"

if ! command -v git &>/dev/null; then
  echo "[X] git tidak ditemukan. Install dulu: https://git-scm.com"
  exit 1
fi

if [ ! -d .git ]; then
  git init
  git branch -M "$BRANCH"
fi

if ! git remote get-url origin &>/dev/null; then
  git remote add origin "$REPO_URL"
else
  git remote set-url origin "$REPO_URL"
fi

echo "[1] Mengambil history remote..."
git fetch origin "$BRANCH" --depth=1 2>/dev/null || true
git reset --soft origin/"$BRANCH" 2>/dev/null || true

echo "[2] Memeriksa gambar..."
IMG_COUNT=$(find public/images -type f 2>/dev/null | wc -l | tr -d ' ')
if [ "$IMG_COUNT" -lt 14 ]; then
  echo "[X] Gambar kurang! Ditemukan: $IMG_COUNT (harus 14)"
  echo "    Pastikan public/images/art/ dan public/images/decor/ lengkap."
  exit 1
fi
echo "    OK: $IMG_COUNT gambar ditemukan"

echo "[3] Menyiapkan commit..."
git add .

BAD=$(git status --short | grep -E "\.env$|node_modules/|\.next/" | wc -l | tr -d ' ')
if [ "$BAD" -gt 0 ]; then
  echo "[X] File berbahaya terdeteksi (.env / node_modules / .next):"
  git status --short | grep -E "\.env$|node_modules/|\.next/"
  exit 1
fi

echo "[4] File yang akan di-commit:"
git status --short | awk '{print "    "$0}'

MSG="refactor: simple Supabase Storage only (no postgres)"
git -c user.name="Undangan Ica & Iwan" -c user.email="dev@undangan.local" diff --cached --quiet 2>/dev/null && echo "    (Tidak ada perubahan baru)" || git -c user.name="Undangan Ica & Iwan" -c user.email="dev@undangan.local" commit -m "$MSG"

echo "[5] Push ke GitHub..."
echo "    Jika diminta password: gunakan Personal Access Token"
git push -u origin "$BRANCH" --force

echo "============================================"
echo " SELESAI! Kode sudah di GitHub."
echo "============================================"
echo "Langkah selanjutnya di Vercel:"
echo "  1. Framework Preset = Next.js"
echo "  2. Env Vercel:"
echo "       NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co"
echo "       NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ..."
echo "  3. Redeploy tanpa cache"
