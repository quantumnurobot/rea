@echo off
title PWE Stalk
cd /d "%~dp0"
where python >nul 2>nul || (
  echo Python was not found. Install Python 3 from https://www.python.org/downloads/
  echo and tick "Add Python to PATH" during setup. Then double-click this file again.
  pause
  exit /b 1
)
echo PWE Stalk - live KOL and whale feed (paper trading only)
echo.
set "KEYDIR=%USERPROFILE%\.pwe"
if "%STALKCHAIN_API_KEY%"=="" if exist "%KEYDIR%\stalkchain.key" set /p STALKCHAIN_API_KEY=<"%KEYDIR%\stalkchain.key"
if "%STALKCHAIN_API_KEY%"=="" set /p STALKCHAIN_API_KEY=Paste your StalkChain key (sc_...) and press Enter, or just press Enter for demo data: 
if not "%STALKCHAIN_API_KEY%"=="" if not exist "%KEYDIR%\stalkchain.key" (
  mkdir "%KEYDIR%" 2>nul
  >"%KEYDIR%\stalkchain.key" echo %STALKCHAIN_API_KEY%
  echo Saved for next time in %KEYDIR%\stalkchain.key ^(delete that file to forget it^).
)
echo.
echo Keep this window open while you use PWE Stalk. Your browser opens in a few seconds.
start "" cmd /c "timeout /t 4 /nobreak >nul & start http://127.0.0.1:8788"
if "%STALKCHAIN_API_KEY%"=="" (
  python -m pwe_stalk
) else (
  python -m pwe_stalk --provider stalkchain --interval 300
)
echo.
echo PWE Stalk has stopped. Read the message above, then press any key to close.
pause >nul
