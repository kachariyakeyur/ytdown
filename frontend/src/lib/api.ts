import { VideoInfo, JobResponse, ApiError } from "./types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export class YTDownError extends Error {
  code: string;
  details?: string;

  constructor(message: string, code: string = "unknown_error", details?: string) {
    super(message);
    this.name = "YTDownError";
    this.code = code;
    this.details = details;
  }
}

// Backward compatibility alias
export const GrabTubeError = YTDownError;
export type GrabTubeError = YTDownError;

export async function fetchVideoInfo(url: string): Promise<VideoInfo> {
  try {
    const res = await fetch(apiUrl("/api/info"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url }),
    });

    const data = await res.json();

    if (!res.ok) {
      const err = data as ApiError;
      throw new YTDownError(
        err.message || "Failed to extract video information.",
        err.error_code || "api_error",
        err.details
      );
    }

    return data as VideoInfo;
  } catch (err: unknown) {
    if (err instanceof YTDownError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : "Network error. Please try again.";
    throw new YTDownError(message, "network_error");
  }
}

export async function createDownloadJob(
  url: string,
  formatId: string,
  type: string,
  audioBitrate: string = "320",
  startTime?: number,
  endTime?: number
): Promise<JobResponse> {
  try {
    const bodyPayload: Record<string, any> = {
      url,
      format_id: formatId,
      type,
      audio_bitrate: audioBitrate,
    };
    if (typeof startTime === "number" && !isNaN(startTime)) {
      bodyPayload.start_time = startTime;
    }
    if (typeof endTime === "number" && !isNaN(endTime)) {
      bodyPayload.end_time = endTime;
    }

    const res = await fetch(apiUrl("/api/jobs"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
    });

    const data = await res.json();

    if (!res.ok) {
      const err = data as ApiError;
      throw new YTDownError(
        err.message || "Failed to initiate download job.",
        err.error_code || "job_create_error",
        err.details
      );
    }

    return data as JobResponse;
  } catch (err: unknown) {
    if (err instanceof YTDownError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : "Failed to start download job.";
    throw new YTDownError(message, "network_error");
  }
}

export async function pollJobStatus(
  jobId: string,
  onProgress: (job: JobResponse) => void,
  intervalMs: number = 750
): Promise<JobResponse> {
  return new Promise((resolve, reject) => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/jobs/${jobId}`));
        if (!res.ok) {
          clearInterval(timer);
          reject(new YTDownError("Failed to fetch job progress.", "job_poll_error"));
          return;
        }

        const job: JobResponse = await res.json();
        onProgress(job);

        if (job.status === "completed") {
          clearInterval(timer);
          resolve(job);
        } else if (job.status === "failed") {
          clearInterval(timer);
          reject(new YTDownError(job.error || "Processing failed.", "job_failed"));
        }
      } catch (err) {
        clearInterval(timer);
        reject(err);
      }
    }, intervalMs);
  });
}
