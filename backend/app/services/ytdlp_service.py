import asyncio
import logging
import shutil
from typing import Dict, Any
from cachetools import TTLCache
import yt_dlp

from app.config import settings
from app.models import VideoInfoResponse
from app.utils.security import validate_and_parse_youtube_url
from app.utils.sanitize import format_duration, format_views
from app.errors import DurationExceededError, parse_ytdlp_error
from app.services.format_normalizer import normalize_formats, parse_subtitles, parse_thumbnails

logger = logging.getLogger("ytdown.ytdlp")

# In-memory TTL Cache (Max 500 items, TTL 600s / 10 minutes)
info_cache: TTLCache[str, VideoInfoResponse] = TTLCache(maxsize=500, ttl=settings.INFO_CACHE_TTL_SECONDS)

def _fetch_info_sync(url: str) -> Dict[str, Any]:
    """Execute synchronous yt-dlp metadata extraction with strict options."""
    ydl_opts: Dict[str, Any] = {
        "extract_flat": False,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "socket_timeout": 15,
        "skip_download": True,
        "ffmpeg_location": settings.FFMPEG_PATH,
        "extractor_args": {
            "youtube": {
                "player_client": ["tv", "web_creator", "mweb", "android"]
            }
        },
    }
    if shutil.which("node"):
        ydl_opts["js_runtimes"] = {"node": {}}
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        return ydl.extract_info(url, download=False)

async def extract_video_info(raw_url: str) -> VideoInfoResponse:
    """
    Validates the YouTube URL, inspects cache, extracts metadata with yt-dlp,
    normalizes formats, and returns a rich VideoInfoResponse.
    """
    canonical_url, video_id, is_short = validate_and_parse_youtube_url(raw_url)
    
    # Check cache first
    cached = info_cache.get(video_id)
    if cached:
        logger.info(f"Cache hit for video {video_id}")
        return cached

    # Run yt-dlp in thread pool
    loop = asyncio.get_running_loop()
    try:
        raw_info = await loop.run_in_executor(None, _fetch_info_sync, canonical_url)
    except Exception as e:
        logger.error(f"yt-dlp extract_info failed for {canonical_url}: {e}")
        raise parse_ytdlp_error(str(e))

    duration = raw_info.get("duration") or 0
    if duration > settings.MAX_DURATION_SECONDS:
        raise DurationExceededError(
            f"Video duration is {format_duration(duration)}, which exceeds our {format_duration(settings.MAX_DURATION_SECONDS)} processing limit."
        )

    # Normalize formats
    raw_formats = raw_info.get("formats") or []
    video_with_audio, video_only, audio_only = normalize_formats(raw_formats, duration)
    
    # Combine all normalized formats
    all_formats = video_with_audio + audio_only + video_only

    # Subtitles and Thumbnails
    subtitles = parse_subtitles(raw_info.get("subtitles") or {})
    thumbnails = parse_thumbnails(raw_info.get("thumbnails") or [], video_id=video_id)

    # Prefer highest quality thumbnail for main display
    best_thumb = raw_info.get("thumbnail") or (thumbnails[0].url if thumbnails else "")

    response = VideoInfoResponse(
        id=video_id,
        url=canonical_url,
        title=raw_info.get("title") or "Untitled Media",
        thumbnail=best_thumb,
        channel=raw_info.get("uploader") or raw_info.get("channel") or "Unknown Channel",
        channel_url=raw_info.get("channel_url") or raw_info.get("uploader_url"),
        duration=duration,
        duration_formatted=format_duration(duration),
        view_count=raw_info.get("view_count"),
        view_count_formatted=format_views(raw_info.get("view_count")),
        upload_date=raw_info.get("upload_date"),
        is_short=is_short,
        formats=all_formats,
        subtitles=subtitles,
        thumbnails=thumbnails,
    )

    # Cache response
    info_cache[video_id] = response
    return response
