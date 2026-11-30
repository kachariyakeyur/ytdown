import { NextRequest, NextResponse } from "next/server";
import { errorToResponse } from "@/lib/server/errors";
import { extractVideoInfo } from "@/lib/server/ytdlpService";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = body?.url;
    const info = await extractVideoInfo(url);
    return NextResponse.json(info);
  } catch (err) {
    return errorToResponse(err);
  }
}
