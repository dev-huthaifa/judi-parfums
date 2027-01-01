@echo off
title JUDI Parfums Storefront & Admin Server
cd /d "%~dp0"
echo ====================================================
echo   Starting JUDI Parfums (Storefront + Admin API)...
echo   PC Local   : http://localhost:5173
echo   Phone/LAN  : See the "Network:" link below
echo   Admin Panel: http://localhost:5173/admin
echo ====================================================
echo.
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:5173"
npm run dev
pause
