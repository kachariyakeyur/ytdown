#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "Checking yt-dlp version..."
if [ -d "$BACKEND_DIR/venv" ]; then
    "$BACKEND_DIR/venv/bin/pip" install --upgrade yt-dlp
    echo "yt-dlp updated successfully in virtual environment!"
    "$BACKEND_DIR/venv/bin/yt-dlp" --version
else
    pip install --upgrade yt-dlp
    echo "yt-dlp updated successfully!"
    yt-dlp --version
fi
