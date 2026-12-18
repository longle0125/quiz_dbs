@echo off
setlocal
cd /d "%~dp0on-thi" || (pause & exit /b 1)
where py >nul 2>nul
if errorlevel 1 (
  python -B -X utf8 server.py --open
) else (
  py -3 -B -X utf8 server.py --open
)
if errorlevel 1 pause