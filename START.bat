@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 22 yoki yangi versiyasini ornating.
  pause
  exit /b 1
)
npm run start
pause
