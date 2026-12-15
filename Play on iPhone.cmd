@echo off
setlocal
title Wilderness Gnomes 3D - Play on iPhone
cd /d "%~dp0"
if not exist node_modules\qrcode-terminal\package.json (
  call npm install --no-audit --no-fund
  if errorlevel 1 goto failed
)
node scripts\phone.mjs
if not errorlevel 1 exit /b 0
:failed
echo Could not start the game. Check the message above.
pause
exit /b 1
