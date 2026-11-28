@echo off
title Decode Gambar Undangan
echo ============================================
echo  DECODE 14 GAMBAR DARI gambar-base64.txt
echo ============================================
echo.

if not exist gambar-base64.txt (
  echo [X] File gambar-base64.txt tidak ditemukan!
  echo     Taruh file .bat ini di folder yang sama dengan gambar-base64.txt
  pause
  exit /b 1
)

if not exist "public\images\art" mkdir "public\images\art"
if not exist "public\images\decor" mkdir "public\images\decor"

setlocal enabledelayedexpansion
set /a n=0

for /f "usebackq tokens=1,* delims=@" %%a in ("gambar-base64.txt") do (
  echo %%a | findstr /b "@@" >nul && (
    rem baris berformat @@path@@base64 - diabaikan di metode ini
  )
)

rem --- metode powershell (andal untuk base64 besar) ---
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$f='gambar-base64.txt'; if(!(Test-Path $f)){Write-Host '[X] gambar-base64.txt tidak ada'; exit 1};" ^
  "$n=0; New-Item -ItemType Directory -Force -Path 'public\images\art','public\images\decor' | Out-Null;" ^
  "Get-Content $f | ForEach-Object { $_ } | Where-Object { $_ -like '@@@*' } | ForEach-Object {" ^
  "  $i = $_.IndexOf('@@',3);" ^
  "  if($i -gt 0){" ^
  "    $rel = $_.Substring(3, $i-3);" ^
  "    $b64 = $_.Substring($i+2);" ^
  "    $dest = Join-Path 'public\images' $rel;" ^
  "    $dir = Split-Path $dest -Parent; if(!(Test-Path $dir)){New-Item -ItemType Directory -Force -Path $dir | Out-Null};" ^
  "    try { [IO.File]::WriteAllBytes($dest, [Convert]::FromBase64String($b64)); $n++ } catch { Write-Host \"  gagal: $rel\" }" ^
  "  }" ^
  "};" ^
  "Write-Host '';" ^
  "Write-Host '============================================';" ^
  "Write-Host \" SELESAI - $n gambar dibuat di public\images\\\";" ^
  "Write-Host '============================================';"

echo.
echo Sekarang jalankan:
echo    git add .
echo    git commit -m "tambah 14 gambar"
echo    git push
echo.
pause
