@echo off
title Push Undangan Ica ^& Iwan ke GitHub
set REPO_URL=https://github.com/aldyisyan/Undangan-ica-dan-iwan.git
set BRANCH=main

echo ============================================
echo  PUSH UNDANGAN ICA ^& IWAN KE GITHUB
echo ============================================

where git >nul 2>&1
if errorlevel 1 (
  echo [X] git tidak ditemukan.
  echo     Download: https://git-scm.com/download/win
  pause & exit /b 1
)

if not exist ".git" (
  git init
  git branch -M %BRANCH%
)

git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin %REPO_URL%
) else (
  git remote set-url origin %REPO_URL%
)

echo [1] Mengambil history remote...
git fetch origin %BRANCH% --depth=1 2>nul
git reset --soft origin/%BRANCH% 2>nul

echo [2] Memeriksa gambar...
set /a IMG_COUNT=0
for /f %%f in ('dir /s /b "public\images\*" 2^>nul ^| find /c /v ""') do set IMG_COUNT=%%f
if %IMG_COUNT% LSS 14 (
  echo [X] Gambar kurang! Ditemukan: %IMG_COUNT% (harus 14)
  pause & exit /b 1
)
echo     OK: %IMG_COUNT% gambar ditemukan

echo [3] Menyiapkan commit...
git add .

echo [4] File yang akan di-commit:
git status --short

git diff --cached --quiet
if errorlevel 1 (
  git -c user.name="Undangan Ica & Iwan" -c user.email="dev@undangan.local" commit -m "refactor: simple Supabase Storage only (no postgres)"
) else (
  echo     Tidak ada perubahan baru.
)

echo [5] Push ke GitHub...
echo     Jika diminta password: gunakan Personal Access Token
git push -u origin %BRANCH% --force

echo ============================================
echo  SELESAI! Kode sudah di GitHub.
echo ============================================
echo Langkah selanjutnya di Vercel:
echo   1. Framework Preset = Next.js
echo   2. Env Vercel:
echo      NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
echo      NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
echo   3. Redeploy tanpa cache
pause
