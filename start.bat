@echo off
title EduBot — AI O'qituvchi
color 0A
cd /d "%~dp0"

echo.
echo  =============================================
echo    EduBot AI O'qituvchi ishga tushmoqda...
echo  =============================================

REM ---------- 0. Band portlarni tozalash ----------
echo.
echo  [0/3] 3000 va 8080 portlar tozalanmoqda...
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":3000 " 2^>nul') do (
    taskkill /f /pid %%p >nul 2>&1
)
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":8080 " 2^>nul') do (
    taskkill /f /pid %%p >nul 2>&1
)
echo  [OK] Portlar bo'sh.

REM ---------- 1. PostgreSQL va Redis ----------
echo.
echo  [1/3] PostgreSQL va Redis ishga tushirilmoqda...
docker compose up -d db redis 2>nul
if errorlevel 1 (
    docker start edubot_db edubot_redis >nul 2>&1
    if errorlevel 1 (
        echo  [XATO] Docker ishga tushmadi. Docker Desktop yoqilganmi?
        pause
        exit /b 1
    )
)
echo  [OK] PostgreSQL :5434 va Redis :6379 tayyor.

REM ---------- 2. Backend (fonda, shu oynada) ----------
echo.
echo  [2/3] Backend ishga tushirilmoqda (port 8080)...
start /b python -X utf8 run.py
timeout /t 3 /nobreak >nul
echo  [OK] Backend ishga tushdi.

REM ---------- 3. Frontend ----------
echo.
echo  [3/3] Frontend ishga tushirilmoqda (port 3000)...
cd frontend
if not exist "node_modules" (
    echo  node_modules topilmadi, npm install boshlanmoqda...
    npm install
    if errorlevel 1 (
        echo  [XATO] npm install muvaffaqiyatsiz.
        pause
        exit /b 1
    )
)

timeout /t 2 /nobreak >nul
start "" http://localhost:3000

echo.
echo  =============================================
echo   App       :  http://localhost:3000
echo   API Docs  :  http://localhost:3000/docs
echo   Health    :  http://localhost:3000/health
echo  =============================================
echo   To'xtatish: Ctrl+C
echo  =============================================
echo.

npm run dev
