import asyncio
import logging
import time
from pathlib import Path
from app.config import settings

logger = logging.getLogger("ytdown.cleaner")

async def cleanup_expired_files_loop():
    """
    Background worker that runs every 60 seconds, inspecting the downloads directory
    and removing any media file that has exceeded TEMP_FILE_TTL_SECONDS (15 minutes).
    """
    logger.info(f"Cleaner service started. Monitoring {settings.DOWNLOAD_DIR} with TTL {settings.TEMP_FILE_TTL_SECONDS}s")
    while True:
        try:
            now = time.time()
            if settings.DOWNLOAD_DIR.exists():
                for item in settings.DOWNLOAD_DIR.iterdir():
                    if item.is_file():
                        # Check file modification time
                        age = now - item.stat().st_mtime
                        if age > settings.TEMP_FILE_TTL_SECONDS:
                            try:
                                item.unlink()
                                logger.info(f"Cleaned up expired file: {item.name} (age: {int(age)}s)")
                            except Exception as e:
                                logger.warning(f"Could not delete expired file {item.name}: {e}")
        except Exception as e:
            logger.error(f"Error during cleanup loop: {e}")
            
        await asyncio.sleep(60)
