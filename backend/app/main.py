import asyncio
import json
import logging
import os
import shutil
import subprocess
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from urllib.parse import urlparse
import httpx
from fastapi import FastAPI, Request, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse, StreamingResponse, Response
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.models import InfoRequest, VideoInfoResponse, JobCreateRequest, JobResponse
from app.errors import (
    AppError,
    app_error_handler,
    rate_limit_handler,
    generic_value_error_handler,
    JobNotFoundError,
    InvalidUrlError,
)
from app.services.cleaner import cleanup_expired_files_loop
from app.services.ytdlp_service import extract_video_info
from app.services.job_manager import job_manager
from app.utils.security import validate_and_parse_youtube_url
from app.utils.sanitize import sanitize_filename
from app.errors import UpstreamError

# Logging configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ytdown.main")

# Rate limiter setup
limiter = Limiter(key_func=get_remote_address, default_limits=[settings.RATE_LIMIT_DEFAULT])

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Launch cleaner background loop
    cleaner_task = asyncio.create_task(cleanup_expired_files_loop())
    logger.info("ytdown Backend initialized successfully.")
    yield
    # Shutdown
    cleaner_task.cancel()
    try:
        await cleaner_task
    except asyncio.CancelledError:
        pass
    logger.info("ytdown Backend shut down cleanly.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url=None,
)

# Attach rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(ValueError, generic_value_error_handler)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permits local Next.js dev server and proxies
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", tags=["System"])
async def health_check():
    """Service health and environment diagnostics."""
    ffmpeg_exists = bool(shutil.which(settings.FFMPEG_PATH)) or os.path.isfile(settings.FFMPEG_PATH)
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "ffmpeg_available": ffmpeg_exists,
        "ffmpeg_path": settings.FFMPEG_PATH,
    }

@app.post("/api/info", response_model=VideoInfoResponse, tags=["Media"])
@limiter.limit(settings.RATE_LIMIT_INFO)
async def get_video_info(request: Request, body: InfoRequest):
    """
    Validates YouTube URL and extracts comprehensive media metadata and normalized formats.
    """
    return await extract_video_info(body.url)

@app.post("/api/jobs", response_model=JobResponse, tags=["Jobs"])
@limiter.limit(settings.RATE_LIMIT_DOWNLOAD)
async def create_download_job(request: Request, body: JobCreateRequest):
    """
    Creates an asynchronous download/merge/convert job.
    """
    # Quick sanity check on url
    validate_and_parse_youtube_url(body.url)
    
    job = job_manager.create_job(
        url=body.url,
        format_id=body.format_id,
        job_type=body.type,
        audio_bitrate=body.audio_bitrate,
        start_time=body.start_time,
        end_time=body.end_time,
    )
    return job.to_response()

@app.get("/api/jobs/{job_id}", response_model=JobResponse, tags=["Jobs"])
async def get_job_status(job_id: str):
    """
    Returns current status and progress of a background download job.
    """
    job = job_manager.get_job(job_id)
    return job.to_response()

@app.get("/api/jobs/{job_id}/events", tags=["Jobs"])
async def stream_job_events(job_id: str):
    """
    Server-Sent Events (SSE) stream for real-time smooth progress updates.
    """
    job = job_manager.get_job(job_id)

    async def event_generator() -> AsyncGenerator[str, None]:
        while True:
            resp = job.to_response()
            data = resp.model_dump_json()
            yield f"data: {data}\n\n"
            
            if job.status in ("completed", "failed"):
                break
            await asyncio.sleep(0.5)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    )

@app.api_route("/api/download/{job_id}", methods=["GET", "HEAD"], tags=["Downloads"])
async def download_file(job_id: str):
    """
    Serves the finished media file with proper Content-Disposition header.
    """
    job = job_manager.get_job(job_id)
    if job.status != "completed" or not job.filepath or not job.filepath.exists():
        raise JobNotFoundError("File not ready or expired.")

    # Determine media MIME type
    ext = (job.filename or "").split(".")[-1].lower()
    media_type = "application/octet-stream"
    if ext == "mp4":
        media_type = "video/mp4"
    elif ext == "mp3":
        media_type = "audio/mpeg"
    elif ext == "webm":
        media_type = "video/webm"
    elif ext == "m4a":
        media_type = "audio/mp4"

    return FileResponse(
        path=job.filepath,
        filename=job.filename,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{job.filename}"',
            "Accept-Ranges": "bytes",
        }
    )

@app.api_route("/api/thumbnail", methods=["GET", "HEAD"], tags=["Downloads"])
async def download_thumbnail(url: str, title: str = "thumbnail", resolution: str = ""):
    """
    Directly streams and downloads a thumbnail image with Content-Disposition attachment header.
    """
    parsed = urlparse(url)
    allowed_hosts = {"i.ytimg.com", "yt3.ggpht.com", "i9.ytimg.com", "img.youtube.com"}
    if (parsed.hostname or "").lower() not in allowed_hosts:
        raise InvalidUrlError("Thumbnail host not allowed.")

    clean_name = sanitize_filename(title, max_length=60)
    suffix = f"_{sanitize_filename(resolution, max_length=30)}" if resolution else "_thumbnail"
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url)
        # Graceful fallback if maxresdefault or sddefault is not generated by YouTube for older videos
        if resp.status_code != 200 and ("/maxresdefault." in url or "/sddefault." in url):
            fallback_url = re.sub(r'(maxresdefault|sddefault)', 'hqdefault', url)
            resp = await client.get(fallback_url)

        if resp.status_code != 200:
            raise UpstreamError("Failed to fetch thumbnail image.")

        content_type = resp.headers.get("content-type", "image/jpeg")
        ext = "jpg"
        if "webp" in content_type or url.endswith(".webp"):
            ext = "webp"
        elif "png" in content_type or url.endswith(".png"):
            ext = "png"

        return Response(
            content=resp.content,
            media_type=content_type,
            headers={
                "Content-Disposition": f'attachment; filename="{clean_name}{suffix}.{ext}"',
                "Cache-Control": "public, max-age=86400",
            }
        )

@app.post("/api/admin/update-ytdlp", tags=["Admin"])
async def update_ytdlp(background_tasks: BackgroundTasks):
    """
    Utility endpoint to update the yt-dlp package dynamically.
    """
    def _run_pip_upgrade():
        try:
            subprocess.run(["pip", "install", "--upgrade", "yt-dlp"], check=True)
            logger.info("Successfully updated yt-dlp via admin endpoint.")
        except Exception as e:
            logger.error(f"Failed to update yt-dlp: {e}")

    background_tasks.add_task(_run_pip_upgrade)
    return {"status": "ok", "message": "yt-dlp update triggered in background."}
