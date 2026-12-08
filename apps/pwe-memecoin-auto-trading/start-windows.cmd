@echo off
title PWE Memecoin Auto Trading
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js was not found. Install the LTS version from https://nodejs.org/
  echo then double-click this file again.
  pause
  exit /b 1
)
echo PWE Memecoin Auto Trading - live Solana prices from DexScreener (paper trading only)
echo Stalk tab reads PWE Stalk at http://127.0.0.1:8788 - start it with apps\pwe-stalk\start-windows.cmd
echo.
echo Keep this window open while you use the platform. Your browser opens in a few seconds.
start "" cmd /c "timeout /t 5 /nobreak >nul & start http://127.0.0.1:8787"
node src/cli.mjs web --live --stalk on
echo.
echo PWE Memecoin Auto Trading has stopped. Read the message above, then press any key to close.
pause >nul
