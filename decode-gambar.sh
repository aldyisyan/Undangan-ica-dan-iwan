#!/usr/bin/env bash
# Decode 14 gambar dari gambar-base64.txt (Mac / Linux / Git Bash)
set -e
cd "$(dirname "$0")"

SRC="${1:-gambar-base64.txt}"

if [ ! -f "$SRC" ]; then
  echo "[X] $SRC tidak ditemukan!"
  echo "    Taruh script ini di folder yang sama dengan file teksnya."
  exit 1
fi

mkdir -p public/images/art public/images/decor
n=0
while IFS= read -r line; do
  case "$line" in
    '@@'*) ;;
    *) continue ;;
  esac
  rest="${line#\#\#}"
  # format: @@ART/nama.jpg@@<base64>
  rest="${line#\@\@}"
  rel="${rest%%\@\@*}"
  b64="${rest#*\@\@}"
  rel=$(printf '%s' "$rel" | tr '[:upper:]' '[:lower:]')
  if [ -z "$rel" ] || [ -z "$b64" ]; then continue; fi
  dest="public/images/$rel"
  mkdir -p "$(dirname "$dest")"
  printf '%s' "$b64" | base64 -d > "$dest" 2>/dev/null || \
  printf '%s' "$b64" | base64 --decode > "$dest" 2>/dev/null || continue
  n=$((n+1))
done < "$SRC"

echo ""
echo "============================================"
echo " SELESAI - $n gambar dibuat di public/images/"
echo "============================================"
echo ""
echo "Sekarang jalankan:"
echo "   git add ."
echo "   git commit -m 'tambah 14 gambar'"
echo "   git push"
