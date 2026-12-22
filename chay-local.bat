@echo off
chcp 65001 >nul
title Thao Luan Nhom Online - Local Server
cd /d "%~dp0"

echo ==================================================
echo   KHOI DONG UNG DUNG THAO LUAN NHOM (LOCAL)
echo ==================================================
echo.

if not exist "node_modules" (
    echo [1/2] Dang cai dat thu vien lan dau...
    call npm install
    if errorlevel 1 (
        echo Loi khi cai dat thu vien! Vui long kiem tra lai Node.js va ket noi mang.
        pause
        exit /b 1
    )
)

echo Dang khoi dong may chu local va mo trinh duyet...
echo - Neu muon test 2 vai tro: mo 1 tab "Nhom lam bai" va 1 tab "Giang vien" (PIN: 1234).
echo - Nhan Ctrl + C trong cua so nay de tat server khi xong.
echo.

call npm run dev -- --host --open
pause
