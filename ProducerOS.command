#!/bin/zsh

set -u

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=3000
URL="http://localhost:${PORT}"

cd "$PROJECT_DIR" || exit 1

echo "ProducerOS"
echo "-----------"
echo "Project: $PROJECT_DIR"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is not installed or is not on your PATH."
  read -r "?Press Return to close..."
  exit 1
fi

if [[ ! -f .env.local ]]; then
  echo "Missing .env.local. Create it from .env.example and add your Google OAuth values."
  read -r "?Press Return to close..."
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "Installing dependencies..."
  npm install || {
    echo "Dependency installation failed."
    read -r "?Press Return to close..."
    exit 1
  }
fi

# Reuse the port only when it belongs to this project. Never kill an unrelated app.
LISTENING_PID="$(lsof -tiTCP:${PORT} -sTCP:LISTEN 2>/dev/null | head -n 1)"
if [[ -n "$LISTENING_PID" ]]; then
  LISTENING_COMMAND="$(ps -p "$LISTENING_PID" -o command= 2>/dev/null)"
  LISTENING_CWD="$(lsof -a -p "$LISTENING_PID" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
  if [[ "$LISTENING_CWD" == "$PROJECT_DIR" ]] || [[ "$LISTENING_COMMAND" == *"$PROJECT_DIR"* ]]; then
    echo "Stopping the existing ProducerOS server (PID $LISTENING_PID)..."
    kill "$LISTENING_PID" 2>/dev/null || true
    sleep 1
    if kill -0 "$LISTENING_PID" 2>/dev/null; then
      kill -9 "$LISTENING_PID" 2>/dev/null || true
    fi
  else
    echo "Port ${PORT} is being used by another application."
    echo "$LISTENING_COMMAND"
    read -r "?Press Return to close..."
    exit 1
  fi
fi

echo "Starting ProducerOS at $URL"
npm run dev -- --hostname 127.0.0.1 --port "$PORT" &
SERVER_PID=$!

trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT INT TERM

for i in {1..30}; do
  if curl --max-time 1 -fsS "$URL" >/dev/null 2>&1; then
    echo "ProducerOS is ready. Opening $URL"
    open "$URL"
    echo ""
    echo "Leave this window open while you use the app."
    wait "$SERVER_PID"
    exit 0
  fi
  sleep 1
done

echo "ProducerOS did not become ready within 30 seconds."
echo "Check the server output above for details."
wait "$SERVER_PID"
