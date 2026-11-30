# ytdown — Next-Gen YouTube & Shorts Media Extractor

ytdown is a production-grade, privacy-respecting YouTube media extraction and conversion platform. It delivers full DASH stream multiplexing up to 8K 60fps with HDR color, native YouTube Shorts detection, and lossless audio extraction to 320kbps MP3.

---

## ⚡ Tech Stack

- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Canvas Confetti.
- **Backend**: Python 3.12, FastAPI, Uvicorn, yt-dlp, FFmpeg, SlowAPI (rate limiting), CacheTools (in-memory TTL cache).
- **Architecture**: Monorepo (`/frontend`, `/backend`, Docker Compose).

---

## 🚀 Ubuntu / Linux Setup Instructions

### 1. Prerequisites (Ubuntu 22.04 / 24.04 LTS)

Install system dependencies, Node.js, and FFmpeg:

```bash
# Update package indices
sudo apt update && sudo apt upgrade -y

# Install FFmpeg and build essentials
sudo apt install -y ffmpeg curl wget python3 python3-pip python3-venv

# Verify FFmpeg installation
ffmpeg -version
ffprobe -version

# Install Node.js (v20+ LTS) via NodeSource if not already present
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify Node and npm
node -v
npm -v
```

> **Note for environments without sudo:**
> You can also download the standalone static FFmpeg binary directly to `~/.local/bin`:
> ```bash
> mkdir -p ~/.local/bin
> curl -fsSL -o /tmp/ffmpeg.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
> tar -xf /tmp/ffmpeg.tar.xz -C /tmp
> cp /tmp/ffmpeg-*-amd64-static/ffmpeg /tmp/ffmpeg-*-amd64-static/ffprobe ~/.local/bin/
> export PATH="$HOME/.local/bin:$PATH"
> ```

---

### 2. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create Python virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend unit test suite
pytest tests

# Launch FastAPI development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The backend API will be running at `http://localhost:8000` (interactive documentation available at `http://localhost:8000/docs`).

---

### 3. Frontend Setup

In a new terminal:

```bash
# Navigate to the frontend directory
cd frontend

# Install Node dependencies
npm install

# Run Next.js development server
npm run dev
```

The web application will be accessible at `http://localhost:3000`.

---

## 🐳 Running with Docker Compose

To spin up both services in isolated production containers:

```bash
# Build and run containers in background
docker-compose up --build -d

# View service logs
docker-compose logs -f

# Stop containers
docker-compose down
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`

---

## 🔄 Keeping `yt-dlp` Updated

YouTube changes its internal player APIs and signatures frequently. To keep ytdown working without breakage:

1. **Via CLI script**:
   ```bash
   ./backend/scripts/update_ytdlp.sh
   ```

2. **Via Admin API**:
   ```bash
   curl -X POST http://localhost:8000/api/admin/update-ytdlp
   ```

3. **In Docker**:
   ```bash
   docker-compose exec backend pip install --upgrade yt-dlp
   docker-compose restart backend
   ```

---

## 🛡️ Security & Privacy Architecture

- **SSRF Protection**: Strict hostname allowlist (`youtube.com`, `youtu.be`, `music.youtube.com`, `m.youtube.com`). IP addresses and intranet hostnames are blocked.
- **Zero-Storage Privacy Policy**: Temporary downloaded and muxed media files are automatically scrubbed by a background TTL task after 15 minutes.
- **Subprocess Isolation**: Subprocess execution uses explicit argument lists with no user-supplied shell input.
- **Rate Limiting**: IP-based rate limiting via SlowAPI prevents upstream quota abuse.
- **Caching**: 10-minute in-memory TTL caching prevents redundant metadata requests.

---

## ⚖️ Legal Disclaimer

This utility is provided strictly for personal and educational use. Users may only download content they own or have explicit legal rights to download. ytdown does not host any media files permanently. All trademarks belong to their respective owners.
