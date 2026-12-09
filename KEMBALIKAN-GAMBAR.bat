@echo off
title Kembalikan Gambar Undangan
echo ============================================
echo  KEMBALIKAN GAMBAR KE public\images\
echo ============================================
echo.

if not exist GAMBAR (
  echo [X] Folder GAMBAR tidak ditemukan!
  echo     Pastikan file .bat ini ada di folder utama project.
  pause
  exit /b 1
)

if not exist "public\images\art" mkdir "public\images\art"
if not exist "public\images\decor" mkdir "public\images\decor"

copy /Y "GAMBAR\hero-couple.jpg"     "public\images\art\hero-couple.jpg"     >nul
copy /Y "GAMBAR\bride.jpg"           "public\images\art\bride.jpg"           >nul
copy /Y "GAMBAR\groom.jpg"           "public\images\art\groom.jpg"           >nul
copy /Y "GAMBAR\meet-rain.jpg"       "public\images\art\meet-rain.jpg"       >nul
copy /Y "GAMBAR\road-trip.jpg"       "public\images\art\road-trip.jpg"       >nul
copy /Y "GAMBAR\proposal.jpg"        "public\images\art\proposal.jpg"        >nul
copy /Y "GAMBAR\picnic.jpg"          "public\images\art\picnic.jpg"          >nul
copy /Y "GAMBAR\bicycle.jpg"         "public\images\art\bicycle.jpg"         >nul
copy /Y "GAMBAR\rings.jpg"           "public\images\art\rings.jpg"           >nul
copy /Y "GAMBAR\closing-walk.jpg"    "public\images\art\closing-walk.jpg"    >nul
copy /Y "GAMBAR\garland.webp"        "public\images\decor\garland.webp"      >nul
copy /Y "GAMBAR\vine-vertical.webp"  "public\images\decor\vine-vertical.webp" >nul
copy /Y "GAMBAR\birds-hearts.webp"   "public\images\decor\birds-hearts.webp" >nul
copy /Y "GAMBAR\flora-corner.webp"   "public\images\decor\flora-corner.webp" >nul

set /a n=0
for %%f in (public\images\art\* public\images\decor\*) do set /a n+=1

echo.
echo ============================================
echo  SELESAI - %n% gambar di public\images\
echo ============================================
echo.
echo Sekarang jalankan:
echo    git add .
echo    git commit -m "tambah gambar"
echo    git push
echo.
pause
