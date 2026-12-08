@echo off
rem Bam dup file nay de mo web Chun Studio (chay web server nho tren may, roi mo trinh duyet).
rem Mo thang web\index.html bang file:/// se bi ket o man hinh loading vi trinh duyet chan.
rem Dong cua so den nay = tat web server.
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:5174/"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\serve.ps1 5174 web
pause
