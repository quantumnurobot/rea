#!/bin/sh
# Starts PWE Terminal on this computer only (http://localhost:5173) and opens
# it. Mac: double-click this file (the first time, right-click it and choose
# Open). Linux: run it. Close the window or press Ctrl+C to stop.
cd "$(dirname "$0")" || exit 1
PORT=5173
URL="http://localhost:$PORT/"
echo "PWE Terminal is starting at $URL (keep this window open; Ctrl+C stops it)"
( sleep 2
  if command -v open >/dev/null 2>&1; then open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
  fi ) &
if command -v node >/dev/null 2>&1; then exec node serve.mjs "$PORT"
elif command -v python3 >/dev/null 2>&1; then exec python3 -m http.server "$PORT" --bind 127.0.0.1
else echo "Install Node.js or Python 3 first, then run this again."; read -r _
fi
