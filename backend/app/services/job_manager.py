import asyncio
import logging
import uuid
import time
import subprocess
import shutil
from typing import Dict, Any, Optional
from pathlib import Path
import yt_dlp
from yt_dlp.utils import download_range_func

from app.config import settings
from app.models import JobResponse
from app.utils.sanitize import sanitize_filename, format_bytes
from app.errors import JobNotFoundError, parse_ytdlp_error

logger = logging.getLogger("ytdown.jobs")

def get_media_duration(file_path: Path) -> Optional[float]:
    """Inspect duration of media file via ffprobe."""
    try:
        res = subprocess.run(
            [
                settings.FFPROBE_PATH,
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                str(file_path)
            ],
            capture_output=True,
            text=True,
            check=True,
            timeout=10
        )
        return float(res.stdout.strip())
    except Exception:
        return None

def format_sec_filename(sec: float) -> str:
    """Format seconds into filename-safe time string."""
    s = int(sec)
    m, s = divmod(s, 60)
    h, m = divmod(m, 60)
    if h > 0:
        return f"{h:02d}h{m:02d}m{s:02d}s"
    return f"{m:02d}m{s:02d}s"

class Job:
    def __init__(
        self,
        job_id: str,
        url: str,
        format_id: str,
        job_type: str,
        audio_bitrate: Optional[str] = "320",
        start_time: Optional[float] = None,
        end_time: Optional[float] = None,
    ):
        self.job_id = job_id
        self.url = url
        self.format_id = format_id
        self.job_type = job_type  # "merge_video" | "convert_audio" | "direct" | "trim_video" | "trim_audio"
        self.audio_bitrate = audio_bitrate or "320"
        self.start_time = start_time
        self.end_time = end_time
        
        self.status = "pending"  # "pending" | "downloading" | "processing" | "completed" | "failed"
        self.progress: float = 0.0
        self.stage_label = "Preparing download"
        self.filename: Optional[str] = None
        self.filepath: Optional[Path] = None
        self.file_size: Optional[int] = None
        self.error: Optional[str] = None
        self.created_at = time.time()
        self.updated_at = time.time()
        
    def to_response(self) -> JobResponse:
        download_url = f"/api/download/{self.job_id}" if self.status == "completed" else None
        return JobResponse(
            job_id=self.job_id,
            status=self.status,
            progress=round(self.progress, 1),
            stage_label=self.stage_label,
            download_url=download_url,
            filename=self.filename,
            file_size=self.file_size,
            file_size_formatted=format_bytes(self.file_size) if self.file_size else None,
            error=self.error,
        )

class JobManager:
    def __init__(self):
        self.jobs: Dict[str, Job] = {}
        self.semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_JOBS)
        
    def create_job(
        self,
        url: str,
        format_id: str,
        job_type: str,
        audio_bitrate: Optional[str] = "320",
        start_time: Optional[float] = None,
        end_time: Optional[float] = None,
    ) -> Job:
        job_id = str(uuid.uuid4())
        job = Job(
            job_id=job_id,
            url=url,
            format_id=format_id,
            job_type=job_type,
            audio_bitrate=audio_bitrate,
            start_time=start_time,
            end_time=end_time,
        )
        self.jobs[job_id] = job
        # Schedule execution in background
        asyncio.create_task(self._run_job(job))
        return job

    def get_job(self, job_id: str) -> Job:
        job = self.jobs.get(job_id)
        if not job:
            raise JobNotFoundError()
        return job

    async def _run_job(self, job: Job):
        async with self.semaphore:
            job.status = "downloading"
            job.stage_label = "Connecting to media stream"
            job.updated_at = time.time()
            
            # Run in thread pool to prevent blocking async event loop
            loop = asyncio.get_running_loop()
            try:
                await loop.run_in_executor(None, self._execute_download, job)
            except Exception as e:
                logger.exception(f"Job {job.job_id} encountered an error: {e}")
                job.status = "failed"
                job.stage_label = "Failed"
                job.error = str(e)
                job.updated_at = time.time()

    def _execute_download(self, job: Job):
        # Progress hook for yt-dlp
        def progress_hook(d: Dict[str, Any]):
            status = d.get("status")
            if status == "downloading":
                total_bytes = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
                downloaded_bytes = d.get("downloaded_bytes") or 0
                if total_bytes > 0:
                    pct = (downloaded_bytes / total_bytes) * 75.0  # Allocate 0-75% for downloading
                    job.progress = min(max(pct, 5.0), 75.0)
                speed = d.get("speed")
                speed_str = f" @ {format_bytes(speed)}/s" if speed else ""
                clip_tag = " clip" if job.start_time is not None else ""
                job.stage_label = f"Downloading{clip_tag} stream ({int(job.progress)}%){speed_str}"
                job.updated_at = time.time()
            elif status == "finished":
                job.progress = 80.0
                job.stage_label = "Processing & muxing media..."
                job.status = "processing"
                job.updated_at = time.time()

        output_tmpl = str(settings.DOWNLOAD_DIR / f"{job.job_id}_%(title).100s.%(ext)s")
        
        ydl_opts: Dict[str, Any] = {
            "outtmpl": output_tmpl,
            "progress_hooks": [progress_hook],
            "ffmpeg_location": settings.FFMPEG_PATH,
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
            "restrictfilenames": False,
            "extractor_args": {
                "youtube": {
                    "player_client": ["tv", "web_creator", "mweb", "android"]
                }
            },
        }

        # Enable Node for JS challenge solving if present
        if shutil.which("node"):
            ydl_opts["js_runtimes"] = {"node": {}}

        # Check if range trimming is requested
        is_trim = (
            job.start_time is not None
            and job.end_time is not None
            and job.end_time > job.start_time
        )
        if is_trim:
            ydl_opts["download_ranges"] = download_range_func(None, [(job.start_time, job.end_time)])
            ydl_opts["force_keyframes_at_cuts"] = True

        # Configure format selection and postprocessing based on job_type
        if job.job_type in ("merge_video", "trim_video"):
            raw_v_id = job.format_id.replace("merge-", "").replace("direct-", "").replace("trim-", "")
            if raw_v_id and raw_v_id not in ("best", "default"):
                ydl_opts["format"] = f"{raw_v_id}+bestaudio/best"
            else:
                ydl_opts["format"] = "bestvideo+bestaudio/best"
            ydl_opts["merge_output_format"] = "mp4"
            ydl_opts["postprocessors"] = [{
                "key": "FFmpegVideoRemuxer",
                "preferedformat": "mp4",
            }]
        elif job.job_type in ("convert_audio", "trim_audio"):
            # Audio conversion to MP3
            bitrate = job.audio_bitrate or "320"
            ydl_opts["format"] = "bestaudio/best"
            ydl_opts["postprocessors"] = [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": bitrate,
                }
            ]
        elif job.job_type == "direct":
            raw_f_id = job.format_id.replace("direct-", "").replace("vonly-", "").replace("audio-", "")
            ydl_opts["format"] = raw_f_id
        else:
            ydl_opts["format"] = "best"

        try:
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(job.url, download=True)
                title = info.get("title", "ytdown_media")
                sanitized_title = sanitize_filename(title)
                
                # Determine expected extension
                if job.job_type in ("convert_audio", "trim_audio"):
                    ext = "mp3"
                elif job.job_type in ("merge_video", "trim_video"):
                    ext = "mp4"
                else:
                    ext = info.get("ext", "mp4")
                    
                # Locate downloaded file in download directory matching job_id
                target_file: Optional[Path] = None
                for candidate in settings.DOWNLOAD_DIR.glob(f"{job.job_id}_*"):
                    if candidate.is_file():
                        target_file = candidate
                        break
                        
                if not target_file or not target_file.exists():
                    raise RuntimeError("Download completed but output file could not be found.")

                # If trimming was requested, verify if an additional precision cut with ffmpeg is required
                if is_trim:
                    requested_duration = job.end_time - job.start_time
                    actual_duration = get_media_duration(target_file)
                    
                    # If actual duration is significantly longer than requested (e.g. keyframe offset > 2s)
                    if actual_duration is not None and actual_duration > (requested_duration + 2.0):
                        job.stage_label = "Fine-tuning precision clip timestamps..."
                        job.updated_at = time.time()
                        
                        trimmed_file = settings.DOWNLOAD_DIR / f"{job.job_id}_trimmed.{ext}"
                        # Try fast stream-copy cut first
                        cut_cmd = [
                            settings.FFMPEG_PATH, "-y",
                            "-ss", str(job.start_time),
                            "-to", str(job.end_time),
                            "-i", str(target_file),
                            "-c", "copy",
                            str(trimmed_file)
                        ]
                        res = subprocess.run(cut_cmd, capture_output=True)
                        if res.returncode != 0 or not trimmed_file.exists():
                            # Fallback re-encode cut
                            if ext == "mp3":
                                fallback_cmd = [
                                    settings.FFMPEG_PATH, "-y",
                                    "-ss", str(job.start_time),
                                    "-to", str(job.end_time),
                                    "-i", str(target_file),
                                    "-b:a", f"{job.audio_bitrate or '320'}k",
                                    str(trimmed_file)
                                ]
                            else:
                                fallback_cmd = [
                                    settings.FFMPEG_PATH, "-y",
                                    "-ss", str(job.start_time),
                                    "-to", str(job.end_time),
                                    "-i", str(target_file),
                                    "-c:v", "libx264", "-c:a", "aac",
                                    "-preset", "veryfast",
                                    str(trimmed_file)
                                ]
                            subprocess.run(fallback_cmd, capture_output=True, check=True)
                        
                        target_file.unlink(missing_ok=True)
                        target_file = trimmed_file

                if is_trim:
                    start_label = format_sec_filename(job.start_time)
                    end_label = format_sec_filename(job.end_time)
                    final_filename = f"{sanitized_title}_clip_{start_label}_to_{end_label}.{ext}"
                else:
                    final_filename = f"{sanitized_title}.{ext}"
                    
                final_path = settings.DOWNLOAD_DIR / f"{job.job_id}_{final_filename}"
                
                if target_file != final_path:
                    target_file.rename(final_path)
                    
                job.filepath = final_path
                job.filename = final_filename
                job.file_size = final_path.stat().st_size
                job.progress = 100.0
                job.stage_label = "Complete! Ready to save"
                job.status = "completed"
                job.updated_at = time.time()
                logger.info(f"Job {job.job_id} successfully completed: {final_filename} ({job.file_size} bytes)")
        except Exception as e:
            err = parse_ytdlp_error(str(e))
            job.status = "failed"
            job.stage_label = "Failed"
            job.error = err.message
            job.updated_at = time.time()
            raise

job_manager = JobManager()
