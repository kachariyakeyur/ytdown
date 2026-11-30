import { execFile, spawn } from "child_process";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import { JobResponse } from "../types";
import { settings } from "./config";
import { JobNotFoundError, parseYtdlpError } from "./errors";
import { formatBytes, sanitizeFilename } from "./sanitize";

const execFileAsync = promisify(execFile);

export interface JobRecord {
  jobId: string;
  url: string;
  formatId: string;
  jobType: string;
  audioBitrate: string;
  startTime?: number;
  endTime?: number;
  status: "pending" | "downloading" | "processing" | "completed" | "failed";
  progress: number;
  stageLabel: string;
  filename?: string;
  filepath?: string;
  fileSize?: number;
  error?: string;
  createdAt: number;
  updatedAt: number;
}

function toJobResponse(job: JobRecord): JobResponse {
  return {
    job_id: job.jobId,
    status: job.status,
    progress: Math.round(job.progress * 10) / 10,
    stage_label: job.stageLabel,
    download_url: job.status === "completed" ? `/api/download/${job.jobId}` : undefined,
    filename: job.filename,
    file_size: job.fileSize,
    file_size_formatted: job.fileSize ? formatBytes(job.fileSize) : undefined,
    error: job.error,
  };
}

function formatSecFilename(sec: number): string {
  const total = Math.trunc(sec);
  const s = total % 60;
  const totalMinutes = Math.floor(total / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);
  if (h > 0) {
    return `${String(h).padStart(2, "0")}h${String(m).padStart(2, "0")}m${String(s).padStart(2, "0")}s`;
  }
  return `${String(m).padStart(2, "0")}m${String(s).padStart(2, "0")}s`;
}

async function getMediaDuration(filePath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync(
      settings.FFPROBE_PATH,
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { timeout: 10_000 }
    );
    const val = parseFloat(stdout.trim());
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

class Semaphore {
  private max: number;
  private current: number = 0;
  private queue: Array<() => void> = [];

  constructor(max: number) {
    this.max = max;
  }

  async acquire(): Promise<void> {
    if (this.current < this.max) {
      this.current++;
      return;
    }
    return new Promise((resolve) => {
      this.queue.push(() => {
        this.current++;
        resolve();
      });
    });
  }

  release(): void {
    this.current = Math.max(0, this.current - 1);
    const next = this.queue.shift();
    if (next) next();
  }
}

const globalForJobs = globalThis as unknown as {
  __ytdownJobs?: Map<string, JobRecord>;
  __ytdownSemaphore?: Semaphore;
  __ytdownCleanerStarted?: boolean;
};

const jobsMap = (globalForJobs.__ytdownJobs ??= new Map<string, JobRecord>());
const semaphore = (globalForJobs.__ytdownSemaphore ??= new Semaphore(settings.MAX_CONCURRENT_JOBS));

if (!globalForJobs.__ytdownCleanerStarted) {
  globalForJobs.__ytdownCleanerStarted = true;
  const timer = setInterval(() => {
    try {
      if (!fs.existsSync(settings.DOWNLOAD_DIR)) return;
      const now = Date.now();
      for (const entry of fs.readdirSync(settings.DOWNLOAD_DIR)) {
        const fullPath = path.join(settings.DOWNLOAD_DIR, entry);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isFile() && now - stat.mtimeMs > settings.TEMP_FILE_TTL_MS) {
            fs.unlinkSync(fullPath);
          }
        } catch {
          // ignore individual file errors
        }
      }
      for (const [id, job] of jobsMap.entries()) {
        if (now - job.updatedAt > settings.TEMP_FILE_TTL_MS * 2) {
          jobsMap.delete(id);
        }
      }
    } catch {
      // ignore cleanup errors
    }
  }, 60_000);
  timer.unref();
}

function runYtdlpDownload(job: JobRecord, args: string[]): Promise<{ title: string; ext: string }> {
  return new Promise((resolve, reject) => {
    const proc = spawn(settings.YTDLP_PATH, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderrBuf = "";
    let lastTitle = "ytdown_media";
    let lastExt = "mp4";

    const handleLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      if (trimmed.startsWith("__YTDOWN_META__:")) {
        try {
          const meta = JSON.parse(trimmed.slice("__YTDOWN_META__:".length));
          if (meta.title) lastTitle = meta.title;
          if (meta.ext) lastExt = meta.ext;
        } catch {
          // ignore parse error
        }
        return;
      }

      const pctMatch = trimmed.match(/\[download\]\s+(\d+(?:\.\d+)?)%(?:.*?at\s+(\S+))?/);
      if (pctMatch) {
        const rawPct = parseFloat(pctMatch[1]);
        const scaledPct = Math.min(Math.max((rawPct / 100) * 75, 5), 75);
        job.progress = scaledPct;
        const speedStr = pctMatch[2] ? ` @ ${pctMatch[2]}` : "";
        const clipTag = job.startTime != null ? " clip" : "";
        job.stageLabel = `Downloading${clipTag} stream (${Math.trunc(job.progress)}%)${speedStr}`;
        job.updatedAt = Date.now();
        return;
      }

      if (
        trimmed.includes("[Merger]") ||
        trimmed.includes("[ExtractAudio]") ||
        trimmed.includes("[VideoRemuxer]")
      ) {
        job.progress = 80;
        job.status = "processing";
        job.stageLabel = "Processing & muxing media...";
        job.updatedAt = Date.now();
      }
    };

    let stdoutRemainder = "";
    proc.stdout.on("data", (chunk: Buffer) => {
      const text = stdoutRemainder + chunk.toString("utf8");
      const lines = text.split(/\r?\n|\r/);
      stdoutRemainder = lines.pop() ?? "";
      for (const line of lines) handleLine(line);
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      stderrBuf += chunk.toString("utf8");
    });

    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (stdoutRemainder) handleLine(stdoutRemainder);
      if (code === 0) {
        resolve({ title: lastTitle, ext: lastExt });
      } else {
        reject(new Error(stderrBuf.trim() || `yt-dlp exited with code ${code}`));
      }
    });
  });
}

async function executeDownload(job: JobRecord): Promise<void> {
  const outputTmpl = path.join(settings.DOWNLOAD_DIR, `${job.jobId}_%(title).100s.%(ext)s`);
  const args: string[] = [
    "-o",
    outputTmpl,
    "--ffmpeg-location",
    settings.FFMPEG_PATH,
    "--js-runtimes",
    "node",
    "--newline",
    "--progress",
    "--no-warnings",
    "--no-playlist",
    "--print",
    'after_move:__YTDOWN_META__:{"title":%(title)j,"ext":%(ext)j}',
  ];

  const isTrim =
    job.startTime != null && job.endTime != null && job.endTime > job.startTime;

  if (isTrim) {
    args.push("--download-sections", `*${job.startTime}-${job.endTime}`, "--force-keyframes-at-cuts");
  }

  if (job.jobType === "merge_video" || job.jobType === "trim_video") {
    const rawVId = job.formatId.replace(/^(merge-|direct-|trim-)/, "");
    const formatSpec =
      rawVId && rawVId !== "best" && rawVId !== "default"
        ? `${rawVId}+bestaudio/best`
        : "bestvideo+bestaudio/best";
    args.push("-f", formatSpec, "--merge-output-format", "mp4", "--remux-video", "mp4");
  } else if (job.jobType === "convert_audio" || job.jobType === "trim_audio") {
    args.push(
      "-f",
      "bestaudio/best",
      "-x",
      "--audio-format",
      "mp3",
      "--audio-quality",
      `${job.audioBitrate || "320"}K`
    );
  } else if (job.jobType === "direct") {
    const rawFId = job.formatId.replace(/^(direct-|vonly-|audio-)/, "");
    args.push("-f", rawFId);
  } else {
    args.push("-f", "best");
  }

  args.push(job.url);

  try {
    const { title, ext: rawExt } = await runYtdlpDownload(job, args);
    const sanitizedTitle = sanitizeFilename(title);

    let ext = rawExt || "mp4";
    if (job.jobType === "convert_audio" || job.jobType === "trim_audio") {
      ext = "mp3";
    } else if (job.jobType === "merge_video" || job.jobType === "trim_video") {
      ext = "mp4";
    }

    const candidates = fs
      .readdirSync(settings.DOWNLOAD_DIR)
      .filter((name) => name.startsWith(`${job.jobId}_`))
      .map((name) => path.join(settings.DOWNLOAD_DIR, name))
      .filter((p) => fs.statSync(p).isFile());

    let targetFile = candidates[0];
    if (!targetFile || !fs.existsSync(/*turbopackIgnore: true*/ targetFile)) {
      throw new Error("Download completed but output file could not be found.");
    }

    if (isTrim && job.startTime != null && job.endTime != null) {
      const requestedDuration = job.endTime - job.startTime;
      const actualDuration = await getMediaDuration(targetFile);

      // Only trim locally if yt-dlp returned a much longer file (e.g. full-video fallback)
      if (actualDuration !== null && actualDuration > requestedDuration + 2.0) {
        job.status = "processing";
        job.progress = 85;
        job.stageLabel = "Fine-tuning clip timestamps...";
        job.updatedAt = Date.now();

        const trimmedFile = path.join(settings.DOWNLOAD_DIR, `${job.jobId}_trimmed.${ext}`);
        const trimArgs =
          ext === "mp3"
            ? [
                "-y",
                "-ss",
                String(job.startTime),
                "-to",
                String(job.endTime),
                "-i",
                targetFile,
                "-vn",
                "-c:a",
                "libmp3lame",
                "-b:a",
                `${job.audioBitrate || "320"}k`,
                trimmedFile,
              ]
            : [
                "-y",
                "-ss",
                String(job.startTime),
                "-to",
                String(job.endTime),
                "-i",
                targetFile,
                "-c:v",
                "libx264",
                "-c:a",
                "aac",
                "-preset",
                "veryfast",
                "-movflags",
                "+faststart",
                trimmedFile,
              ];

        await execFileAsync(settings.FFMPEG_PATH, trimArgs, { timeout: 300_000 });

        if (!fs.existsSync(/*turbopackIgnore: true*/ trimmedFile)) {
          throw new Error("Trimming failed: output clip was not created.");
        }

        try {
          fs.unlinkSync(targetFile);
        } catch {
          // ignore
        }
        targetFile = trimmedFile;
      }
    }

    const finalFilename =
      isTrim && job.startTime != null && job.endTime != null
        ? `${sanitizedTitle}_clip_${formatSecFilename(job.startTime)}_to_${formatSecFilename(job.endTime)}.${ext}`
        : `${sanitizedTitle}.${ext}`;

    const finalPath = path.join(settings.DOWNLOAD_DIR, `${job.jobId}_${finalFilename}`);
    if (targetFile !== finalPath) {
      fs.renameSync(targetFile, finalPath);
    }

    const stat = fs.statSync(finalPath);
    job.filepath = finalPath;
    job.filename = finalFilename;
    job.fileSize = stat.size;
    job.progress = 100;
    job.stageLabel = "Complete! Ready to save";
    job.status = "completed";
    job.updatedAt = Date.now();
  } catch (err: any) {
    const parsed = parseYtdlpError(err?.message || String(err));
    job.status = "failed";
    job.stageLabel = "Failed";
    job.error = parsed.message;
    job.updatedAt = Date.now();
  }
}

export function createJob(params: {
  url: string;
  formatId: string;
  jobType: string;
  audioBitrate?: string;
  startTime?: number;
  endTime?: number;
}): JobResponse {
  const jobId = crypto.randomUUID();
  const now = Date.now();
  const job: JobRecord = {
    jobId,
    url: params.url,
    formatId: params.formatId,
    jobType: params.jobType,
    audioBitrate: params.audioBitrate || "320",
    startTime: params.startTime,
    endTime: params.endTime,
    status: "pending",
    progress: 0,
    stageLabel: "Preparing download",
    createdAt: now,
    updatedAt: now,
  };
  jobsMap.set(jobId, job);

  (async () => {
    await semaphore.acquire();
    try {
      job.status = "downloading";
      job.stageLabel = "Connecting to media stream";
      job.updatedAt = Date.now();
      await executeDownload(job);
    } finally {
      semaphore.release();
    }
  })();

  return toJobResponse(job);
}

export function getJobRecord(jobId: string): JobRecord {
  const job = jobsMap.get(jobId);
  if (!job) {
    throw new JobNotFoundError();
  }
  return job;
}

export function getJobStatus(jobId: string): JobResponse {
  return toJobResponse(getJobRecord(jobId));
}
