import { NextRequest, NextResponse } from "next/server";
import { errorToResponse } from "@/lib/server/errors";
import { createJob } from "@/lib/server/jobManager";
import { validateAndParseYoutubeUrl } from "@/lib/server/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = body?.url;
    validateAndParseYoutubeUrl(url);

    const job = createJob({
      url,
      formatId: body?.format_id || "best",
      jobType: body?.type || "merge_video",
      audioBitrate: body?.audio_bitrate || "320",
      startTime: typeof body?.start_time === "number" ? body.start_time : undefined,
      endTime: typeof body?.end_time === "number" ? body.end_time : undefined,
    });

    return NextResponse.json(job);
  } catch (err) {
    return errorToResponse(err);
  }
}
