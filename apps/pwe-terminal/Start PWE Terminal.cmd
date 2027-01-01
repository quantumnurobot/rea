@echo off
rem Starts PWE Terminal on this PC only (http://localhost:5173) and opens it.
rem Double-click this file. Each time, it first gets the newest version of the
rem terminal from GitHub, keeps it in one folder on this PC
rem (%LOCALAPPDATA%\PWE Terminal\app), closes any older copy that is still
rem running, then starts it. If GitHub can't be reached it starts the last copy.
rem Nothing is installed. Close the window to stop the terminal.
rem This file can be copied anywhere, for example to the Desktop.
setlocal
title PWE Terminal - close this window to stop it
set "PWE_UP=%LOCALAPPDATA%\PWE Terminal\app\tools\update-and-start.ps1"
if not exist "%PWE_UP%" set "PWE_UP=%~dp0tools\update-and-start.ps1"
set "PWE_RUN=%TEMP%\pwe-update-and-start.ps1"
if exist "%PWE_UP%" (
  copy /y "%PWE_UP%" "%PWE_RUN%" >nul
) else (
  echo   Getting the PWE Terminal start script from GitHub...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor 3072; Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/quantumnurobot/rea/claude/project-thread-8hxqkz/apps/pwe-terminal/tools/update-and-start.ps1' -OutFile $env:PWE_RUN"
)
if not exist "%PWE_RUN%" (
  echo   Couldn't get the start script. Check the internet connection and try again.
  pause
  exit /b 1
)
rem Run from the temp folder so the terminal's folder can be replaced while
rem this runs. Everything after this point is on one line on purpose, so this
rem file can be replaced too.
cd /d "%TEMP%" & powershell -NoProfile -ExecutionPolicy Bypass -File "%PWE_RUN%" -Port 5173 -SourceDir "%~dp0." & exit /b
