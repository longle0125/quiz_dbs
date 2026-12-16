@echo off
setlocal
cd /d "%~dp0qtm" || exit /b 1
where py >nul 2>nul
if errorlevel 1 (
  python -X utf8 server.py --stop
) else (
  py -3 -X utf8 server.py --stop
)
if errorlevel 1 pause
