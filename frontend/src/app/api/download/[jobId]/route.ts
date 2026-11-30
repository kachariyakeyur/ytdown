import fs from "fs";
import { NextRequest } from "next/server";
import { Readable } from "stream";
import { errorToResponse, JobNotFoundError } from "@/lib/server/errors";
import { getJobRecord } from "@/lib/server/jobManager";

export const runtime = "nodejs";

function getMediaType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (ext === "mp4") return "video/mp4";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "webm") return "video/webm";
  if (ext === "m4a") return "audio/mp4";
  return "application/octet-stream";
}

async function handleDownload(
  jobId: string,
  headOnly: boolean
): Promise<Response> {
  const job = getJobRecord(jobId);
  if (job.status !== "completed" || !job.filepath || !fs.existsSync(job.filepath)) {
    throw new JobNotFoundError("File not ready or expired.");
  }

  const stat = fs.statSync(job.filepath);
  const filename = job.filename || "download.mp4";
  const headers = {
    "Content-Type": getMediaType(filename),
    "Content-Length": String(stat.size),
    "Content-Disposition": `attachment; filename="${filename.replace(/"/g, "")}"`,
    "Accept-Ranges": "bytes",
  };

  if (headOnly) {
    return new Response(null, { status: 200, headers });
  }

  const nodeStream = fs.createReadStream(job.filepath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;
  return new Response(webStream, { status: 200, headers });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;
    return await handleDownload(jobId, false);
  } catch (err) {
    return errorToResponse(err);
  }
}

export async function HEAD(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;
    return await handleDownload(jobId, true);
  } catch (err) {
    return errorToResponse(err);
  }
}
