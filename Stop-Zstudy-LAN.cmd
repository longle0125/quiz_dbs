@echo off
setlocal
cd /d "%~dp0app" || (pause & exit /b 1)
where py >nul 2>nul
if errorlevel 1 (
  python -B -X utf8 lan.py --stop
) else (
  py -3.12 -V >nul 2>nul
  if errorlevel 1 (
    py -3 -B -X utf8 lan.py --stop
  ) else (
    py -3.12 -B -X utf8 lan.py --stop
  )
)
if errorlevel 1 (pause & exit /b 1)
