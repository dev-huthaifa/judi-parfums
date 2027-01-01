@echo off
title Deploy JUDI Parfums Live to Permanent HTTPS (GitHub Pages)
cd /d "%~dp0"
echo ============================================================
echo   Building and deploying JUDI Parfums to permanent HTTPS...
echo   Live URL: https://dev-huthaifa.github.io/judi-parfums/
echo ============================================================
set VITE_BASE=/judi-parfums/
call npm run build
if errorlevel 1 (
  echo Build failed!
  pause
  exit /b 1
)
copy /Y dist\index.html dist\404.html >nul
if not exist dist\admin mkdir dist\admin
copy /Y dist\index.html dist\admin\index.html >nul
type nul > dist\.nojekyll
if exist .gh-pages-tmp rmdir /S /Q .gh-pages-tmp
xcopy /E /I /Q /Y dist .gh-pages-tmp >nul
cd .gh-pages-tmp
git init -b gh-pages
git add -A
git commit -m "deploy: update live JUDI Parfums site"
git remote add origin https://github.com/dev-huthaifa/judi-parfums.git
git push -f origin gh-pages
cd ..
rmdir /S /Q .gh-pages-tmp
set VITE_BASE=/
call npm run build >nul
echo.
echo ============================================================
echo   DEPLOYED SUCCESSFULLY!
echo   https://dev-huthaifa.github.io/judi-parfums/
echo ============================================================
pause
