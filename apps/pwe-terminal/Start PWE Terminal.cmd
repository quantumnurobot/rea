@echo off
rem Starts PWE Terminal on this PC only (http://localhost:5173) and opens it.
rem Double-click this file. Close this window to stop the terminal.
rem It uses Node.js or Python if one is installed, otherwise Windows PowerShell,
rem which every Windows PC has. Nothing is installed and nothing is sent anywhere.
cd /d "%~dp0"
set PORT=5173
title PWE Terminal on this PC - close this window to stop it
echo.
echo   PWE Terminal is starting at http://localhost:%PORT%/
echo   Keep this window open while you use it. Close it to stop.
echo.
start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Sleep -Seconds 2; try { Start-Process chrome 'http://localhost:%PORT%/' -ErrorAction Stop } catch { Start-Process 'http://localhost:%PORT%/' }"
where node >nul 2>nul
if %errorlevel%==0 (
  node serve.mjs %PORT%
  goto done
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server %PORT% --bind 127.0.0.1
  goto done
)
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server %PORT% --bind 127.0.0.1
  goto done
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\local-server.ps1" -Port %PORT%
:done
echo.
echo   PWE Terminal stopped. If it stopped right away, port %PORT% may be in use:
echo   close the other window running it and double-click this file again.
pause
