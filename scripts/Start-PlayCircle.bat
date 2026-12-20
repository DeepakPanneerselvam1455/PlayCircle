@echo off
cd /d "%~dp0.."
title PlayCircle Trusted LAN Host
echo Checking Node.js runtime...
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js 20+ is required. Install Node.js and try again.
  pause
  exit /b 1
)
if not exist "apps\lan-server\dist\index.js" (
  echo ERROR: LAN server is not built yet. Run "pnpm build" from the PlayCircle folder first.
  pause
  exit /b 1
)
echo Starting PlayCircle LAN host...
node apps\lan-server\dist\index.js
pause
