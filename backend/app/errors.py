from fastapi import Request, status
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from pydantic import BaseModel

class AppError(Exception):
    def __init__(self, error_code: str, message: str, status_code: int = status.HTTP_400_BAD_REQUEST, details: str | None = None):
        self.error_code = error_code
        self.message = message
        self.status_code = status_code
        self.details = details
        super().__init__(message)

class InvalidUrlError(AppError):
    def __init__(self, message: str = "Invalid YouTube URL. Please check the link and try again.", details: str | None = None):
        super().__init__("invalid_url", message, status.HTTP_400_BAD_REQUEST, details)

class PlaylistNotSupportedError(AppError):
    def __init__(self, message: str = "Playlists are not supported in ytdown v1. Please paste a link to a single video or Short.", details: str | None = None):
        super().__init__("playlist_not_supported", message, status.HTTP_400_BAD_REQUEST, details)

class PrivateVideoError(AppError):
    def __init__(self, message: str = "This video is private or requires authorization. ytdown cannot access private videos.", details: str | None = None):
        super().__init__("private_video", message, status.HTTP_403_FORBIDDEN, details)

class AgeRestrictedError(AppError):
    def __init__(self, message: str = "This video is age-restricted by YouTube. Downloading age-gated content is restricted.", details: str | None = None):
        super().__init__("age_restricted", message, status.HTTP_403_FORBIDDEN, details)

class RegionBlockedError(AppError):
    def __init__(self, message: str = "This video is not available in the server's geographic region.", details: str | None = None):
        super().__init__("region_blocked", message, status.HTTP_451_UNAVAILABLE_FOR_LEGAL_REASONS, details)

class LiveStreamError(AppError):
    def __init__(self, message: str = "Live streams cannot be processed while actively broadcasting. Please try again after the stream has concluded.", details: str | None = None):
        super().__init__("live_stream", message, status.HTTP_400_BAD_REQUEST, details)

class VideoUnavailableError(AppError):
    def __init__(self, message: str = "This video is no longer available on YouTube (it may have been deleted or removed).", details: str | None = None):
        super().__init__("video_unavailable", message, status.HTTP_404_NOT_FOUND, details)

class DurationExceededError(AppError):
    def __init__(self, message: str = "Video exceeds the maximum permitted duration limit (2 hours).", details: str | None = None):
        super().__init__("duration_exceeded", message, status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, details)

class JobNotFoundError(AppError):
    def __init__(self, message: str = "Download job not found or has expired.", details: str | None = None):
        super().__init__("job_not_found", message, status.HTTP_404_NOT_FOUND, details)

class UpstreamError(AppError):
    def __init__(self, message: str = "Failed to communicate with YouTube upstream. Please retry in a few moments.", details: str | None = None):
        super().__init__("upstream_error", message, status.HTTP_502_BAD_GATEWAY, details)

def parse_ytdlp_error(err_str: str) -> AppError:
    """Classifies a raw yt-dlp error string into a structured AppError."""
    err_lower = err_str.lower()
    
    if "private video" in err_lower or ("sign in" in err_lower and "private" in err_lower):
        return PrivateVideoError()
    if "age-restricted" in err_lower or "confirm your age" in err_lower or "sign in to confirm your age" in err_lower:
        return AgeRestrictedError()
    if "not available in your country" in err_lower or "blocked in your region" in err_lower or "geo" in err_lower:
        return RegionBlockedError()
    if "is a live" in err_lower or "live stream" in err_lower:
        return LiveStreamError()
    if "unavailable" in err_lower or "does not exist" in err_lower or "removed" in err_lower or "not found" in err_lower:
        return VideoUnavailableError()
    if "incomplete youtube id" in err_lower or "url is invalid" in err_lower:
        return InvalidUrlError()
        
    return UpstreamError(details=err_str)

async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error_code": exc.error_code,
            "message": exc.message,
            "details": exc.details
        }
    )

async def rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "error_code": "rate_limited",
            "message": "Too many requests. Please slow down and try again in a few seconds.",
            "details": str(exc.detail)
        }
    )

async def generic_value_error_handler(request: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "error_code": "validation_error",
            "message": str(exc),
            "details": None
        }
    )
