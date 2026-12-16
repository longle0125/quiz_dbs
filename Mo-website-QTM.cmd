@echo off
setlocal
cd /d "%~dp0qtm" || exit /b 1
where py >nul 2>nul
if errorlevel 1 (
  python -X utf8 server.py --open
) else (
  py -3 -X utf8 server.py --open
)
if errorlevel 1 pause
