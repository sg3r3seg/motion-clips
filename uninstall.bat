@echo off
setlocal
set "TARGET=%USERPROFILE%\.claude\skills\motion-clips"
set "KEEP=%USERPROFILE%\motion-clips-output-%RANDOM%"
if not exist "%TARGET%" goto none
echo This removes: %TARGET%
echo Videos in its output folder are moved to: %KEEP%
set "A="
set /p "A=Continue? [y/N] "
if /i not "%A%"=="y" goto cancelled
cd /d "%USERPROFILE%"
if exist "%TARGET%\output" move "%TARGET%\output" "%KEEP%" >nul || goto failed
call npm uninstall -g motion-clips >nul 2>nul
(rmdir /s /q "%TARGET%" & echo Removed. & pause & exit /b 0)
:none
echo Motion Clips is not installed.
pause
exit /b 0
:cancelled
echo Cancelled. Nothing was changed.
pause
exit /b 0
:failed
echo [!!] Could not move the output folder. Nothing was removed.
pause
exit /b 1
