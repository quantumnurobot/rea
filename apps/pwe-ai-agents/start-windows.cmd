@echo off
title PWE AI Agents
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Node.js was not found. Install the LTS version from https://nodejs.org/
  echo then double-click this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing the agents' one dependency ^(viem^)...
  call npm install --omit=dev
)
if not exist .env (
  copy .env.example .env >nul
  echo Created .env from .env.example. Open it in Notepad to set your RPC and limits.
)
echo.
echo PWE AI Agents - Base. Starts in DRY-RUN unless you changed DRY_RUN and I_UNDERSTAND_THE_RISK in .env.
echo Press Ctrl+C to stop.
echo.
node src/cli.mjs run
echo.
echo PWE AI Agents stopped. Read the message above, then press any key to close.
pause >nul
