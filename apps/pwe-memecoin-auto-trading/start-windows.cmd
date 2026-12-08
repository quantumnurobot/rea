@echo off
title PWE Memecoin Auto Trading
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js was not found. Install the LTS version from https://nodejs.org/
  echo then double-click this file again.
  pause
  exit /b 1
)
set "KEYDIR=%USERPROFILE%\.pwe"
if "%ALPHAVANTAGE_KEY%"=="" if exist "%KEYDIR%\alphavantage.key" set /p ALPHAVANTAGE_KEY=<"%KEYDIR%\alphavantage.key"
if "%ALPHAVANTAGE_KEY%"=="" (
  echo Live forex and indices for PAKWONE Code use a free Alpha Vantage key: https://www.alphavantage.co/support/#api-key
  set /p ALPHAVANTAGE_KEY=Paste your Alpha Vantage key and press Enter, or just press Enter to skip: 
)
if not "%ALPHAVANTAGE_KEY%"=="" if not exist "%KEYDIR%\alphavantage.key" (
  mkdir "%KEYDIR%" 2>nul
  >"%KEYDIR%\alphavantage.key" echo %ALPHAVANTAGE_KEY%
  echo Saved for next time in %KEYDIR%\alphavantage.key ^(delete that file to forget it^).
)
echo.
echo PWE Memecoin Auto Trading - live Solana prices (paper trading only)
echo Stalk, Research and Hermes deep checks read PWE Stalk at http://127.0.0.1:8788 - start it first.
echo.
echo Keep this window open while you use the platform. Your browser opens in a few seconds.
start "" cmd /c "timeout /t 5 /nobreak >nul & start http://127.0.0.1:8787"
node src/cli.mjs web --live --stalk on
echo.
echo PWE Memecoin Auto Trading has stopped. Read the message above, then press any key to close.
pause >nul
