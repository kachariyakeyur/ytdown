export function sanitizeFilename(name: string, maxLength: number = 100): string {
  if (!name) return "ytdown_media";

  const normalized = name.normalize("NFKD");
  let cleaned = normalized
    .replace(/[\\/*?:"<>|]/g, "")
    .replace(/[\x00-\x1f\x7f-\x9f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) cleaned = "ytdown_media";
  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trimEnd();
  }
  return cleaned;
}

export function formatBytes(size: number | null | undefined): string {
  if (size == null || size <= 0) return "Unknown";

  const units = ["B", "KB", "MB", "GB", "TB"];
  let unitIndex = 0;
  let val = Number(size);

  while (val >= 1024 && unitIndex < units.length - 1) {
    val /= 1024;
    unitIndex++;
  }

  if (unitIndex === 0) return `${Math.trunc(val)} B`;
  return `${val.toFixed(1)} ${units[unitIndex]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || seconds < 0) return "0:00";

  const totalSeconds = Math.trunc(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function formatViews(views: number | null | undefined): string {
  if (views == null) return "0 views";
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B views`;
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`;
  return `${views} views`;
}
