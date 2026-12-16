@echo off
setlocal
cd /d "%~dp0qtm" || exit /b 1
echo The open source apps are already installed. This command rebuilds them.
echo Requires Git, npm, Node 20 or newer, and Python 3.10 or newer.
where py >nul 2>nul
if errorlevel 1 (
  python -X utf8 integrations.py
) else (
  py -3 -X utf8 integrations.py
)
pause
