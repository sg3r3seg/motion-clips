@echo off
setlocal
cd /d "%~dp0"
if not exist .git goto nogit
(
  git pull --ff-only && call npm install --no-fund --no-audit && echo Updated. || echo [!!] Update failed - see the messages above.
  pause
  exit /b
)
:nogit
echo This folder is not a git clone. Download the new version and run install.bat.
pause
exit /b 1
