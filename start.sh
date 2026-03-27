#!/bin/bash
set -e

echo "==> CTF UNKNOW - Local Startup"
echo ""

if ! command -v pnpm &> /dev/null; then
  echo "==> pnpm not found. Installing via npm..."
  npm install -g pnpm
fi

echo "==> Installing all dependencies..."
pnpm install

echo "==> Starting services..."
echo ""

export PORT=8080
export NODE_ENV=development

(cd artifacts/api-server && pnpm run dev) &
API_PID=$!

export PORT=3000
export BASE_PATH=/
(cd artifacts/ctf-unknown && pnpm run dev) &
FRONT_PID=$!

trap "kill $API_PID $FRONT_PID 2>/dev/null; exit" INT TERM EXIT

echo ""
echo "====================================="
echo " CTF UNKNOW is running!"
echo "====================================="
echo " Frontend:   http://localhost:3000"
echo " API Server: http://localhost:8080"
echo " Database:   ./database/data.json"
echo "====================================="
echo " Press Ctrl+C to stop."
echo ""

wait
