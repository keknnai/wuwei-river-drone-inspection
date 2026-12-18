@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   武威市无人机河道自动巡检系统 - 本地演示
echo   浏览器访问: http://127.0.0.1:4173/
echo   关闭“武威巡检服务”窗口即可停止本地服务
echo ============================================================
where python >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Python。请安装 Python 3，或手动运行:
  echo        python -m http.server 4173 --bind 127.0.0.1
  pause
  exit /b 1
)
start "武威巡检服务" cmd /k "python -m http.server 4173 --bind 127.0.0.1"
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:4173/"
