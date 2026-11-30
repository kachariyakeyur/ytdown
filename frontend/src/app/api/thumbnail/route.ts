import { NextRequest } from "next/server";
import { errorToResponse, InvalidUrlError, UpstreamError } from "@/lib/server/errors";
import { sanitizeFilename } from "@/lib/server/sanitize";

export const runtime = "nodejs";

const ALLOWED_HOSTS = new Set([
  "i.ytimg.com",
  "yt3.ggpht.com",
  "i9.ytimg.com",
  "img.youtube.com",
]);

async function handleThumbnail(request: NextRequest, headOnly: boolean): Promise<Response> {
  const url = request.nextUrl.searchParams.get("url") || "";
  const title = request.nextUrl.searchParams.get("title") || "thumbnail";
  const resolution = request.nextUrl.searchParams.get("resolution") || "";

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new InvalidUrlError("Invalid thumbnail URL.");
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new InvalidUrlError("Thumbnail host not allowed.");
  }

  const cleanName = sanitizeFilename(title, 60);
  const suffix = resolution ? `_${sanitizeFilename(resolution, 30)}` : "_thumbnail";

  let resp = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!resp.ok && (url.includes("/maxresdefault.") || url.includes("/sddefault."))) {
    const fallbackUrl = url.replace(/(maxresdefault|sddefault)/, "hqdefault");
    resp = await fetch(fallbackUrl, { signal: AbortSignal.timeout(10_000) });
  }

  if (!resp.ok) {
    throw new UpstreamError("Failed to fetch thumbnail image.");
  }

  const contentType = resp.headers.get("content-type") || "image/jpeg";
  let ext = "jpg";
  if (contentType.includes("webp") || url.endsWith(".webp")) ext = "webp";
  else if (contentType.includes("png") || url.endsWith(".png")) ext = "png";

  const headers = {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${cleanName}${suffix}.${ext}"`,
    "Cache-Control": "public, max-age=86400",
  };

  if (headOnly) {
    return new Response(null, { status: 200, headers });
  }

  const buf = await resp.arrayBuffer();
  return new Response(buf, { status: 200, headers });
}

export async function GET(request: NextRequest) {
  try {
    return await handleThumbnail(request, false);
  } catch (err) {
    return errorToResponse(err);
  }
}

export async function HEAD(request: NextRequest) {
  try {
    return await handleThumbnail(request, true);
  } catch (err) {
    return errorToResponse(err);
  }
}
