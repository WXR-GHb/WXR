@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 装甲矩阵 TANK MATRIX
echo ============================================
echo    装甲矩阵 TANK MATRIX  本地启动器
echo ============================================
echo.

REM 选择可用端口
set PORT=8080
netstat -ano | findstr ":%PORT% " >nul && set PORT=8081

echo 检测到运行端口: http://localhost:%PORT%
echo 浏览器将在 2 秒后自动打开...
echo （玩的时候请保持本窗口开启，关闭窗口即停止运行）
echo.

REM 检测 Python
where python >nul 2>nul
if %errorlevel%==0 (
    start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%"
    python -m http.server %PORT%
    goto end
)
where py >nul 2>nul
if %errorlevel%==0 (
    start "" cmd /c "timeout /t 2 >nul & start http://localhost:%PORT%"
    py -m http.server %PORT%
    goto end
)

echo [错误] 未检测到 Python。请安装 Python 3 (https://python.org) 后重试。
echo 或在终端执行: python -m http.server 8080
:end
echo.
echo 服务器已停止。按任意键关闭。
pause >nul
