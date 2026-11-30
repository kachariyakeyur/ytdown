import { execFile } from "child_process";
import { promisify } from "util";
import { VideoInfo } from "../types";
import { settings } from "./config";
import { DurationExceededError, parseYtdlpError } from "./errors";
import { normalizeFormats, parseSubtitles, parseThumbnails } from "./formatNormalizer";
import { formatDuration, formatViews } from "./sanitize";
import { validateAndParseYoutubeUrl } from "./security";

const execFileAsync = promisify(execFile);

interface CacheEntry {
  data: VideoInfo;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __ytdownInfoCache?: Map<string, CacheEntry>;
};

const infoCache = (globalForCache.__ytdownInfoCache ??= new Map<string, CacheEntry>());

export async function extractVideoInfo(rawUrl: string): Promise<VideoInfo> {
  const { canonicalUrl, videoId, isShort } = validateAndParseYoutubeUrl(rawUrl);

  const cached = infoCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  if (cached) {
    infoCache.delete(videoId);
  }

  let rawInfo: Record<string, any>;
  try {
    const { stdout } = await execFileAsync(
      settings.YTDLP_PATH,
      [
        "-J",
        "--no-playlist",
        "--no-warnings",
        "--skip-download",
        "--socket-timeout",
        "15",
        "--js-runtimes",
        "node",
        "--ffmpeg-location",
        settings.FFMPEG_PATH,
        canonicalUrl,
      ],
      { maxBuffer: 50 * 1024 * 1024, timeout: 60_000 }
    );
    rawInfo = JSON.parse(stdout);
  } catch (err: any) {
    const errText = err?.stderr || err?.message || String(err);
    throw parseYtdlpError(errText);
  }

  const duration = Math.trunc(rawInfo.duration || 0);
  if (duration > settings.MAX_DURATION_SECONDS) {
    throw new DurationExceededError(
      `Video duration is ${formatDuration(duration)}, which exceeds our ${formatDuration(settings.MAX_DURATION_SECONDS)} processing limit.`
    );
  }

  const rawFormats = Array.isArray(rawInfo.formats) ? rawInfo.formats : [];
  const [videoWithAudio, videoOnly, audioOnly] = normalizeFormats(rawFormats, duration);
  const allFormats = [...videoWithAudio, ...audioOnly, ...videoOnly];

  const subtitles = parseSubtitles(rawInfo.subtitles || {});
  const thumbnails = parseThumbnails(rawInfo.thumbnails || [], videoId);
  const bestThumb = rawInfo.thumbnail || (thumbnails[0]?.url ?? "");

  const response: VideoInfo = {
    id: videoId,
    url: canonicalUrl,
    title: rawInfo.title || "Untitled Media",
    thumbnail: bestThumb,
    channel: rawInfo.uploader || rawInfo.channel || "Unknown Channel",
    channel_url: rawInfo.channel_url || rawInfo.uploader_url || undefined,
    duration,
    duration_formatted: formatDuration(duration),
    view_count: rawInfo.view_count ?? undefined,
    view_count_formatted: formatViews(rawInfo.view_count),
    upload_date: rawInfo.upload_date ?? undefined,
    is_short: isShort,
    formats: allFormats,
    subtitles,
    thumbnails,
  };

  if (infoCache.size >= 500) {
    const oldestKey = infoCache.keys().next().value;
    if (oldestKey) infoCache.delete(oldestKey);
  }
  infoCache.set(videoId, {
    data: response,
    expiresAt: Date.now() + settings.INFO_CACHE_TTL_MS,
  });

  return response;
}
