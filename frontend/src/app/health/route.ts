import fs from "fs";
import { NextResponse } from "next/server";
import { settings } from "@/lib/server/config";

export const runtime = "nodejs";

export async function GET() {
  const ffmpegAvailable = fs.existsSync(settings.FFMPEG_PATH);
  const ytdlpAvailable = fs.existsSync(settings.YTDLP_PATH);

  return NextResponse.json({
    status: "ok",
    service: settings.PROJECT_NAME,
    version: settings.VERSION,
    ffmpeg_available: ffmpegAvailable,
    ffmpeg_path: settings.FFMPEG_PATH,
    ytdlp_available: ytdlpAvailable,
    ytdlp_path: settings.YTDLP_PATH,
  });
}
