import os
import shutil
from pathlib import Path
from pydantic import BaseModel

class Settings(BaseModel):
    PROJECT_NAME: str = "ytdown Backend"
    VERSION: str = "1.0.0"
    
    # Origins allowed for CORS
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]
    
    # Video constraints
    MAX_DURATION_SECONDS: int = int(os.getenv("MAX_DURATION_SECONDS", "7200"))  # 2 hours
    MAX_CONCURRENT_JOBS: int = int(os.getenv("MAX_CONCURRENT_JOBS", "5"))
    
    # Cache and TTL
    INFO_CACHE_TTL_SECONDS: int = int(os.getenv("INFO_CACHE_TTL_SECONDS", "600"))  # 10 minutes
    TEMP_FILE_TTL_SECONDS: int = int(os.getenv("TEMP_FILE_TTL_SECONDS", "900"))  # 15 minutes
    
    # Rate limiting
    RATE_LIMIT_DEFAULT: str = os.getenv("RATE_LIMIT_DEFAULT", "60/minute")
    RATE_LIMIT_INFO: str = os.getenv("RATE_LIMIT_INFO", "30/minute")
    RATE_LIMIT_DOWNLOAD: str = os.getenv("RATE_LIMIT_DOWNLOAD", "20/minute")
    
    # Directories
    BASE_DIR: Path = Path(__file__).resolve().parent.parent
    DOWNLOAD_DIR: Path = BASE_DIR / "downloads"
    
    # Executable paths
    FFMPEG_PATH: str = os.getenv(
        "FFMPEG_PATH",
        shutil.which("ffmpeg")
        or str(Path.home() / ".local/bin/ffmpeg")
        or "/usr/bin/ffmpeg"
    )
    FFPROBE_PATH: str = os.getenv(
        "FFPROBE_PATH",
        shutil.which("ffprobe")
        or str(Path.home() / ".local/bin/ffprobe")
        or "/usr/bin/ffprobe"
    )

settings = Settings()
settings.DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
