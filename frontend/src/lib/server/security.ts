import net from "net";

const ALLOWED_DOMAINS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function validateAndParseYoutubeUrl(rawUrl: string): {
  canonicalUrl: string;
  videoId: string;
  isShort: boolean;
} {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new Error("URL cannot be empty.");
  }

  let cleanUrl = rawUrl.trim();
  if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
    cleanUrl = "https://" + cleanUrl;
  }

  let parsed: URL;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    throw new Error("Malformed URL. Please check and try again.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS URLs are permitted.");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostname) {
    throw new Error("Invalid URL: missing domain.");
  }

  if (net.isIP(hostname) !== 0) {
    throw new Error("IP addresses are not permitted.");
  }

  if (!ALLOWED_DOMAINS.has(hostname)) {
    throw new Error(
      `Unsupported domain '${hostname}'. ytdown only supports YouTube and YouTube Shorts.`
    );
  }

  if (parsed.searchParams.has("list") || parsed.pathname.includes("/playlist")) {
    throw new Error(
      "Playlists are not supported in ytdown v1. Please paste a link to a single video or Short."
    );
  }

  let videoId: string | null = null;
  let isShort = false;

  if (hostname.includes("youtu.be")) {
    const pathParts = parsed.pathname.replace(/^\/+|\/+$/g, "").split("/");
    if (pathParts[0]) {
      videoId = pathParts[0];
    }
  } else if (parsed.pathname.includes("/shorts/")) {
    const pathParts = parsed.pathname.split("/shorts/");
    if (pathParts.length > 1) {
      videoId = pathParts[1].split("/")[0].split("?")[0] || null;
      isShort = true;
    }
  } else if (parsed.pathname.includes("watch") || parsed.pathname === "/watch") {
    videoId = parsed.searchParams.get("v");
  } else if (parsed.pathname.startsWith("/v/") || parsed.pathname.startsWith("/embed/")) {
    const parts = parsed.pathname.replace(/^\/+|\/+$/g, "").split("/");
    videoId = parts.length > 1 ? parts[1] : null;
  }

  if (!videoId || !YOUTUBE_VIDEO_ID_REGEX.test(videoId)) {
    throw new Error(
      "Could not identify a valid YouTube video ID from this link. Make sure the link points to a video or Short."
    );
  }

  const canonicalUrl = isShort
    ? `https://www.youtube.com/shorts/${videoId}`
    : `https://www.youtube.com/watch?v=${videoId}`;

  return { canonicalUrl, videoId, isShort };
}
