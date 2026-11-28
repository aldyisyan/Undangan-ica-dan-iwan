#!/usr/bin/env bash
# Kembalikan gambar ke public/images/ (Mac / Linux / Git Bash)
set -e
cd "$(dirname "$0")"

if [ ! -d GAMBAR ]; then
  echo "[X] Folder GAMBAR tidak ditemukan!"
  echo "    Pastikan script ini ada di folder utama project."
  exit 1
fi

mkdir -p public/images/art public/images/decor

for f in hero-couple.jpg bride.jpg groom.jpg meet-rain.jpg road-trip.jpg \
         proposal.jpg picnic.jpg bicycle.jpg rings.jpg closing-walk.jpg; do
  cp -f "GAMBAR/$f" "public/images/art/$f"
done

for f in garland.webp vine-vertical.webp birds-hearts.webp flora-corner.webp; do
  cp -f "GAMBAR/$f" "public/images/decor/$f"
done

n=$(find public/images -type f | wc -l | tr -d ' ')
echo ""
echo "============================================"
echo " SELESAI - $n gambar di public/images/"
echo "============================================"
echo ""
echo "Sekarang jalankan:"
echo "   git add ."
echo "   git commit -m 'tambah gambar'"
echo "   git push"
