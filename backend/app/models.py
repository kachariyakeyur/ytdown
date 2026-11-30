from typing import Optional, List
from pydantic import BaseModel, Field

class InfoRequest(BaseModel):
    url: str = Field(..., description="YouTube video or Shorts URL")

class FormatItem(BaseModel):
    format_id: str
    raw_format_id: Optional[str] = None
    type: str  # "video_with_audio" | "video_only" | "audio_only" | "audio_convert"
    ext: str
    resolution: str
    height: Optional[int] = None
    width: Optional[int] = None
    fps: Optional[int] = None
    vcodec: Optional[str] = None
    acodec: Optional[str] = None
    filesize_approx: Optional[int] = None
    filesize_formatted: str = "Unknown"
    has_audio: bool = False
    has_video: bool = False
    hdr: bool = False
    abr: Optional[float] = None
    is_recommended: bool = False
    is_fastest: bool = False
    requires_processing: bool = False

class SubtitleItem(BaseModel):
    lang: str
    name: str
    ext: str = "vtt"
    url: str

class ThumbnailItem(BaseModel):
    url: str
    width: Optional[int] = None
    height: Optional[int] = None
    resolution: Optional[str] = None

class VideoInfoResponse(BaseModel):
    id: str
    url: str
    title: str
    thumbnail: str
    channel: str
    channel_url: Optional[str] = None
    duration: int
    duration_formatted: str
    view_count: Optional[int] = None
    view_count_formatted: str
    upload_date: Optional[str] = None
    is_short: bool = False
    formats: List[FormatItem] = []
    subtitles: List[SubtitleItem] = []
    thumbnails: List[ThumbnailItem] = []

class JobCreateRequest(BaseModel):
    url: str
    format_id: str
    type: str = "merge_video"  # "merge_video" | "convert_audio" | "direct" | "trim_video" | "trim_audio"
    audio_bitrate: Optional[str] = "320"  # "128" | "192" | "320" for mp3 conversion
    start_time: Optional[float] = None  # in seconds
    end_time: Optional[float] = None  # in seconds

class JobResponse(BaseModel):
    job_id: str
    status: str  # "pending" | "downloading" | "processing" | "completed" | "failed"
    progress: float = 0.0
    stage_label: str = "Initiating"
    download_url: Optional[str] = None
    filename: Optional[str] = None
    file_size: Optional[int] = None
    file_size_formatted: Optional[str] = None
    error: Optional[str] = None

class ErrorResponse(BaseModel):
    error_code: str
    message: str
    details: Optional[str] = None
