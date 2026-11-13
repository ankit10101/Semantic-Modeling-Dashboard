#!/usr/bin/env bash
set -eu

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if [[ -x "backend/.venv/bin/python" ]]; then
  BACKEND_PYTHON="backend/.venv/bin/python"
elif [[ -x "backend/.venv/Scripts/python.exe" ]]; then
  BACKEND_PYTHON="backend/.venv/Scripts/python.exe"
elif command -v python3 >/dev/null 2>&1; then
  BACKEND_PYTHON="python3"
elif command -v python >/dev/null 2>&1; then
  BACKEND_PYTHON="python"
else
  echo "Python was not found. Install Python or create backend/.venv." >&2
  exit 1
fi

cleanup() {
  if kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" 2>/dev/null || true
  fi
}

"$BACKEND_PYTHON" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "Waiting for the backend at http://127.0.0.1:8000..."
backend_ready=false
for _ in {1..30}; do
  if curl --fail --silent http://127.0.0.1:8000/health >/dev/null; then
    backend_ready=true
    break
  fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    wait "$BACKEND_PID" || true
    echo "Backend stopped before becoming ready." >&2
    exit 1
  fi
  sleep 1
done

if [[ "$backend_ready" != true ]]; then
  echo "Backend did not become ready within 30 seconds." >&2
  exit 1
fi

echo "Backend is ready. Starting the frontend..."
npm run dev
