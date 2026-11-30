import fs from "fs";
import os from "os";
import path from "path";

function resolveBinary(envVar: string | undefined, binaryName: string): string {
  if (envVar && fs.existsSync(/*turbopackIgnore: true*/ envVar)) {
    return envVar;
  }

  const candidates = [
    path.join("/usr", "local", "bin", binaryName),
    path.join("/usr", "bin", binaryName),
    path.join(os.homedir(), ".local", "bin", binaryName),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      return candidate;
    }
  }

  return binaryName;
}

export const settings = {
  PROJECT_NAME: "ytdown Backend",
  VERSION: "1.0.0",
  MAX_DURATION_SECONDS: parseInt(process.env.MAX_DURATION_SECONDS || "7200", 10),
  MAX_CONCURRENT_JOBS: parseInt(process.env.MAX_CONCURRENT_JOBS || "5", 10),
  INFO_CACHE_TTL_MS: parseInt(process.env.INFO_CACHE_TTL_SECONDS || "600", 10) * 1000,
  TEMP_FILE_TTL_MS: parseInt(process.env.TEMP_FILE_TTL_SECONDS || "900", 10) * 1000,
  DOWNLOAD_DIR: path.join(os.tmpdir(), "ytdown-downloads"),
  YTDLP_PATH: resolveBinary(process.env.YTDLP_PATH, "yt-dlp"),
  FFMPEG_PATH: resolveBinary(process.env.FFMPEG_PATH, "ffmpeg"),
  FFPROBE_PATH: resolveBinary(process.env.FFPROBE_PATH, "ffprobe"),
};

if (!fs.existsSync(/*turbopackIgnore: true*/ settings.DOWNLOAD_DIR)) {
  fs.mkdirSync(settings.DOWNLOAD_DIR, { recursive: true });
}
