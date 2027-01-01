@echo off
title JUDI Parfums - Secure HTTPS Mobile PWA Launcher
cd /d "%~dp0"
echo ============================================================
echo   Starting JUDI Parfums (Production Server + HTTPS Tunnel)
echo   Wait a few seconds for the https://*.lhr.life link below
echo   Open that HTTPS link on your phone to install the app!
echo ============================================================
echo.
start "JUDI Server" cmd /k "cd /d "%~dp0" && npm run start"
timeout /t 4 /nobreak >nul
ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o ServerAliveInterval=30 -R 80:localhost:4000 nokey@localhost.run
pause
