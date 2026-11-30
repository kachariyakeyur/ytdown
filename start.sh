#!/usr/bin/env bash

# ytdown One-Command Runner
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$HOME/.local/bin:$PATH"

echo "=========================================================="
echo "  🚀 Starting ytdown (Backend + Frontend)"
echo "=========================================================="

# Check ffmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "⚠️  Warning: ffmpeg not found in PATH."
fi

# Ensure python venv exists
if [ ! -d "$ROOT_DIR/backend/venv" ]; then
    echo "📦 Creating backend virtual environment..."
    python3 -m venv "$ROOT_DIR/backend/venv"
    "$ROOT_DIR/backend/venv/bin/pip" install -r "$ROOT_DIR/backend/requirements.txt"
fi

# Start Backend in background
echo "⚡ Starting FastAPI Backend on http://localhost:8000..."
cd "$ROOT_DIR/backend"
"$ROOT_DIR/backend/venv/bin/python" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!

# Function to cleanly stop backend on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down services..."
    kill "$BACKEND_PID" 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Start Frontend in foreground
echo "✨ Starting Next.js Frontend on http://localhost:3000..."
cd "$ROOT_DIR/frontend"
npm run dev

# Wait for background processes
wait
