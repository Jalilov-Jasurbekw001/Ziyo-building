@echo off
cd /d "%~dp0"
if not exist .env.local (
  echo Supabase sozlamalari uchun avval .env.local faylini yarating.
  echo README.md faylidan 1-6 bosqichlarni bajaring.
  pause
  exit /b 1
)
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 22.12 yoki yangi versiyasini ornating.
  pause
  exit /b 1
)
if not exist node_modules (
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
call npm run dev:cloud
pause
