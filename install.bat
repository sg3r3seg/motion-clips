@echo off
setlocal
set "SRC=%~dp0"
if "%SRC:~-1%"=="\" set "SRC=%SRC:~0,-1%"
set "TARGET=%USERPROFILE%\.claude\skills\motion-clips"
echo === Motion Clips installer ===
echo.

where node >nul 2>nul || goto nonode
for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v
where git >nul 2>nul && echo [OK] Git || echo [--] Git not found - needed only for update.bat
where python >nul 2>nul && echo [OK] Python || echo [--] Python not found - optional
where claude >nul 2>nul && echo [OK] Claude Code || echo [--] Claude Code not found - the motion-clips command still works

where ffmpeg >nul 2>nul && goto ffok
echo [!!] FFmpeg is missing.
set "A="
set /p "A=Install FFmpeg now with winget? [y/N] "
if /i not "%A%"=="y" goto noffmpeg
winget install -e --id Gyan.FFmpeg
echo.
echo Close this window, open a new one and run install.bat again.
pause
exit /b 0
:ffok
echo [OK] FFmpeg
echo.

if /i "%SRC%"=="%TARGET%" goto deps
if not exist "%TARGET%" goto copy
echo A previous installation exists: %TARGET%
set "A="
set /p "A=Overwrite its files? [y/N] "
if /i not "%A%"=="y" goto cancelled
:copy
robocopy "%SRC%" "%TARGET%" /E /XD node_modules output /NFL /NDL /NJH /NJS >nul
if errorlevel 8 goto failed
echo [OK] Copied to %TARGET%

:deps
cd /d "%TARGET%" || goto failed
if not exist output mkdir output
call npm install --no-fund --no-audit || goto failed
call npx playwright install chromium || echo [!!] Chromium download failed - Chrome or Edge will be used if installed
call npm link || echo [!!] Could not add the global "motion-clips" command
call node scripts\cli.js doctor || goto failed
echo.
echo Done. In Claude Code type:  /motion-clips
echo In a terminal type:         motion-clips list
pause
exit /b 0

:nonode
echo [!!] Node.js 18 or newer is required: https://nodejs.org
pause
exit /b 1
:noffmpeg
echo [!!] FFmpeg is required. Install it and run install.bat again.
pause
exit /b 1
:cancelled
echo Cancelled. Nothing was changed.
pause
exit /b 0
:failed
echo [!!] Installation failed - see the messages above.
pause
exit /b 1
