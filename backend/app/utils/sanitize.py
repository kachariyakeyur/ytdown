import re
import unicodedata

def sanitize_filename(name: str, max_length: int = 100) -> str:
    """
    Sanitize a filename by removing or replacing invalid filesystem characters,
    stripping control characters, and truncating safely.
    """
    if not name:
        return "ytdown_media"
        
    # Normalize unicode characters
    normalized = unicodedata.normalize("NFKD", name)
    # Remove characters that are problematic across Windows/Linux/macOS
    cleaned = re.sub(r'[\\/*?:"<>|]', "", normalized)
    # Remove control characters and non-printable characters
    cleaned = re.sub(r'[\x00-\x1f\x7f-\x9f]', "", cleaned)
    # Normalize consecutive spaces to single space
    cleaned = re.sub(r'\s+', " ", cleaned).strip()
    
    if not cleaned:
        cleaned = "ytdown_media"
        
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length].rstrip()
        
    return cleaned

def format_bytes(size: float | int | None) -> str:
    """Format byte size into human readable string (KB, MB, GB)."""
    if size is None or size <= 0:
        return "Unknown"
        
    units = ["B", "KB", "MB", "GB", "TB"]
    unit_index = 0
    val = float(size)
    
    while val >= 1024.0 and unit_index < len(units) - 1:
        val /= 1024.0
        unit_index += 1
        
    if unit_index == 0:
        return f"{int(val)} B"
    return f"{val:.1f} {units[unit_index]}"

def format_duration(seconds: float | int | None) -> str:
    """Format seconds into HH:MM:SS or MM:SS."""
    if seconds is None or seconds < 0:
        return "0:00"
        
    total_seconds = int(seconds)
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    secs = total_seconds % 60
    
    if hours > 0:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes}:{secs:02d}"

def format_views(views: int | None) -> str:
    """Format view counts into clean representations like 1.2M, 450K."""
    if views is None:
        return "0 views"
    if views >= 1_000_000_000:
        return f"{views / 1_000_000_000:.1f}B views"
    if views >= 1_000_000:
        return f"{views / 1_000_000:.1f}M views"
    if views >= 1_000:
        return f"{views / 1_000:.1f}K views"
    return f"{views} views"
