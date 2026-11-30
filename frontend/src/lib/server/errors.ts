import { NextResponse } from "next/server";

export class AppError extends Error {
  error_code: string;
  status_code: number;
  details?: string | null;

  constructor(
    error_code: string,
    message: string,
    status_code: number = 400,
    details: string | null = null
  ) {
    super(message);
    this.name = "AppError";
    this.error_code = error_code;
    this.status_code = status_code;
    this.details = details;
  }
}

export class InvalidUrlError extends AppError {
  constructor(
    message: string = "Invalid YouTube URL. Please check the link and try again.",
    details: string | null = null
  ) {
    super("invalid_url", message, 400, details);
  }
}

export class PrivateVideoError extends AppError {
  constructor(
    message: string = "This video is private or requires authorization. ytdown cannot access private videos.",
    details: string | null = null
  ) {
    super("private_video", message, 403, details);
  }
}

export class AgeRestrictedError extends AppError {
  constructor(
    message: string = "This video is age-restricted by YouTube. Downloading age-gated content is restricted.",
    details: string | null = null
  ) {
    super("age_restricted", message, 403, details);
  }
}

export class RegionBlockedError extends AppError {
  constructor(
    message: string = "This video is not available in the server's geographic region.",
    details: string | null = null
  ) {
    super("region_blocked", message, 451, details);
  }
}

export class LiveStreamError extends AppError {
  constructor(
    message: string = "Live streams cannot be processed while actively broadcasting. Please try again after the stream has concluded.",
    details: string | null = null
  ) {
    super("live_stream", message, 400, details);
  }
}

export class VideoUnavailableError extends AppError {
  constructor(
    message: string = "This video is no longer available on YouTube (it may have been deleted or removed).",
    details: string | null = null
  ) {
    super("video_unavailable", message, 404, details);
  }
}

export class DurationExceededError extends AppError {
  constructor(
    message: string = "Video exceeds the maximum permitted duration limit (2 hours).",
    details: string | null = null
  ) {
    super("duration_exceeded", message, 413, details);
  }
}

export class JobNotFoundError extends AppError {
  constructor(
    message: string = "Download job not found or has expired.",
    details: string | null = null
  ) {
    super("job_not_found", message, 404, details);
  }
}

export class UpstreamError extends AppError {
  constructor(
    message: string = "Failed to communicate with YouTube upstream. Please retry in a few moments.",
    details: string | null = null
  ) {
    super("upstream_error", message, 502, details);
  }
}

export function parseYtdlpError(errStr: string): AppError {
  const errLower = errStr.toLowerCase();

  if (errLower.includes("private video") || (errLower.includes("sign in") && errLower.includes("private"))) {
    return new PrivateVideoError();
  }
  if (
    errLower.includes("age-restricted") ||
    errLower.includes("confirm your age") ||
    errLower.includes("sign in to confirm your age")
  ) {
    return new AgeRestrictedError();
  }
  if (
    errLower.includes("not available in your country") ||
    errLower.includes("blocked in your region") ||
    errLower.includes("geo")
  ) {
    return new RegionBlockedError();
  }
  if (errLower.includes("is a live") || errLower.includes("live stream")) {
    return new LiveStreamError();
  }
  if (
    errLower.includes("unavailable") ||
    errLower.includes("does not exist") ||
    errLower.includes("removed") ||
    errLower.includes("not found")
  ) {
    return new VideoUnavailableError();
  }
  if (errLower.includes("incomplete youtube id") || errLower.includes("url is invalid")) {
    return new InvalidUrlError();
  }

  return new UpstreamError(undefined, errStr);
}

export function errorToResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error_code: err.error_code,
        message: err.message,
        details: err.details ?? null,
      },
      { status: err.status_code }
    );
  }

  if (err instanceof Error) {
    return NextResponse.json(
      {
        error_code: "validation_error",
        message: err.message,
        details: null,
      },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      error_code: "internal_error",
      message: "An unexpected error occurred.",
      details: null,
    },
    { status: 500 }
  );
}
