import { NextRequest, NextResponse } from "next/server";
import { errorToResponse } from "@/lib/server/errors";
import { getJobStatus } from "@/lib/server/jobManager";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;
    const job = getJobStatus(jobId);
    return NextResponse.json(job);
  } catch (err) {
    return errorToResponse(err);
  }
}
