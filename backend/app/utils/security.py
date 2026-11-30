import re
import ipaddress
from urllib.parse import urlparse, parse_qs
from typing import Tuple

# Allowed domains
ALLOWED_DOMAINS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtu.be",
    "www.youtu.be",
}

# Regex to match YouTube video ID: 11 alphanumeric characters, dashes, and underscores
YOUTUBE_VIDEO_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{11}$")

def is_ip_address(hostname: str) -> bool:
    """Check if the hostname is an IP address to prevent SSRF."""
    try:
        ip = ipaddress.ip_address(hostname)
        return True
    except ValueError:
        return False

def validate_and_parse_youtube_url(raw_url: str) -> Tuple[str, str, bool]:
    """
    Validates the YouTube URL against security rules and domain allowlists.
    Returns: (canonical_url, video_id, is_short)
    Raises: ValueError with user-friendly error message if invalid.
    """
    if not raw_url or not isinstance(raw_url, str):
        raise ValueError("URL cannot be empty.")
    
    clean_url = raw_url.strip()
    
    # Prepend https:// if user pasted without protocol
    if not clean_url.startswith("http://") and not clean_url.startswith("https://"):
        clean_url = "https://" + clean_url
        
    try:
        parsed = urlparse(clean_url)
    except Exception:
        raise ValueError("Malformed URL. Please check and try again.")
        
    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are permitted.")
        
    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise ValueError("Invalid URL: missing domain.")
        
    if is_ip_address(hostname):
        raise ValueError("IP addresses are not permitted.")
        
    # Check domain allowlist
    if hostname not in ALLOWED_DOMAINS:
        raise ValueError(
            f"Unsupported domain '{hostname}'. ytdown only supports YouTube and YouTube Shorts."
        )
        
    # Check for playlists
    query_params = parse_qs(parsed.query)
    if "list" in query_params or "/playlist" in parsed.path:
        raise ValueError(
            "Playlists are not supported in ytdown v1. Please paste a link to a single video or Short."
        )
        
    video_id: str | None = None
    is_short = False
    
    if "youtu.be" in hostname:
        # youtu.be/<id>
        path_parts = parsed.path.strip("/").split("/")
        if path_parts and path_parts[0]:
            video_id = path_parts[0]
    elif "/shorts/" in parsed.path:
        # youtube.com/shorts/<id>
        path_parts = parsed.path.split("/shorts/")
        if len(path_parts) > 1:
            video_id = path_parts[1].split("/")[0].split("?")[0]
            is_short = True
    elif "watch" in parsed.path or parsed.path == "/watch":
        # youtube.com/watch?v=<id>
        video_id = query_params.get("v", [None])[0]
    elif parsed.path.startswith("/v/") or parsed.path.startswith("/embed/"):
        video_id = parsed.path.strip("/").split("/")[1] if len(parsed.path.strip("/").split("/")) > 1 else None

    if not video_id or not YOUTUBE_VIDEO_ID_REGEX.match(video_id):
        raise ValueError(
            "Could not identify a valid YouTube video ID from this link. Make sure the link points to a video or Short."
        )
        
    # Build clean canonical URL
    if is_short:
        canonical_url = f"https://www.youtube.com/shorts/{video_id}"
    else:
        canonical_url = f"https://www.youtube.com/watch?v={video_id}"
        
    return canonical_url, video_id, is_short
