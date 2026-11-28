@echo off
title Push Undangan Ica ^& Iwan ke GitHub
echo.
echo ============================================
echo  PUSH UNDANGAN ICA ^& IWAN KE GITHUB
echo ============================================
echo.

set REPO_URL=https://github.com/aldyisyan/Undangan-ica-dan-iwan.git
set BRANCH=main

:: cek git
where git >nul 2>&1
if errorlevel 1 (
  echo [X] git tidak ditemukan.
  echo     Download: https://git-scm.com/download/win
  pause & exit /b 1
)

:: init jika belum
if not exist ".git" (
  git init
  git branch -M main
)

:: set remote
git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin %REPO_URL%
  echo [+] Remote ditambahkan
) else (
  git remote set-url origin %REPO_URL%
)

:: fetch history remote
echo.
echo [1] Mengambil history remote...
git fetch origin %BRANCH% --depth=1 2>nul
git reset --soft origin/%BRANCH% 2>nul

:: cek jumlah gambar
echo.
echo [2] Memeriksa gambar...
set /a IMG_COUNT=0
for /f %%f in ('dir /s /b "public\images\*" 2^>nul ^| find /c /v ""') do set IMG_COUNT=%%f
if %IMG_COUNT% LSS 14 (
  echo [X] Gambar kurang! Ditemukan: %IMG_COUNT% ^(harus 14^)
  echo     Pastikan public\images\art\ dan public\images\decor\ ada.
  pause & exit /b 1
)
echo     OK: %IMG_COUNT% gambar ditemukan

:: stage semua
echo.
echo [3] Menyiapkan commit...
git add .

echo.
echo [4] File yang akan dikirim:
git status --short

:: commit
echo.
git diff --cached --quiet
if errorlevel 1 (
  git -c user.name="Undangan Ica & Iwan" -c user.email="dev@undangan.local" ^
      commit -m "fix: gambar public/images + config path statis"
) else (
  echo     Tidak ada perubahan baru.
)

:: push
echo.
echo [5] Mendorong ke GitHub...
echo     Jika diminta password: gunakan Personal Access Token
echo     github.com/settings/tokens -^> New token (classic) -^> centang repo
echo.
git push -u origin %BRANCH% --force

echo.
echo ============================================
echo  SELESAI! Kode sudah di GitHub.
echo ============================================
echo.
echo Langkah selanjutnya di Vercel:
echo   1. Settings -^> General -^> Framework Preset = Next.js
echo   2. Environment Variables: DATABASE_URL = postgresql://...
echo   3. Deployments -^> Redeploy (without build cache)
echo.
pause
