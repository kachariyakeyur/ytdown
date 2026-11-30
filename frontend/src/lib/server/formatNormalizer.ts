import { FormatItem, SubtitleItem, ThumbnailItem } from "../types";
import { formatBytes } from "./sanitize";

type RawFormat = Record<string, any>;

export function getResolutionLabel(height?: number | null): string {
  if (!height) return "Unknown";
  if (height >= 4320) return "8K (4320p)";
  if (height >= 2160) return "4K (2160p)";
  if (height >= 1440) return "2K (1440p)";
  if (height >= 1080) return "1080p Full HD";
  if (height >= 720) return "720p HD";
  if (height >= 480) return "480p";
  if (height >= 360) return "360p";
  if (height >= 240) return "240p";
  if (height >= 144) return "144p";
  return `${height}p`;
}

export function isHdrFormat(fmt: RawFormat): boolean {
  const dynamicRange = String(fmt.dynamic_range ?? "").toUpperCase();
  const formatNote = String(fmt.format_note ?? "").toUpperCase();
  const colorTransfer = String(fmt.color_transfer ?? "").toUpperCase();

  return ["HDR", "HLG", "PQ", "SMPTE2084"].some(
    (kw) => dynamicRange.includes(kw) || formatNote.includes(kw) || colorTransfer.includes(kw)
  );
}

export function normalizeFormats(
  rawFormats: RawFormat[],
  duration: number
): [FormatItem[], FormatItem[], FormatItem[]] {
  const videoWithAudio: FormatItem[] = [];
  const videoOnly: FormatItem[] = [];
  const audioOnly: FormatItem[] = [];

  const usableVideos: RawFormat[] = [];
  const usableAudios: RawFormat[] = [];
  const combinedFormats: RawFormat[] = [];

  for (const f of rawFormats) {
    const vcodec = f.vcodec || "none";
    const acodec = f.acodec || "none";
    const ext = f.ext || "";

    if (ext === "mhtml" || ext === "none" || ext === "unknown") continue;
    if (String(f.format_note ?? "").toLowerCase().includes("storyboard")) continue;
    if (vcodec === "none" && acodec === "none") continue;

    const hasV = vcodec !== "none";
    const hasA = acodec !== "none";

    if (hasV && hasA) {
      combinedFormats.push(f);
    } else if (hasV) {
      if (f.height && f.height > 0) {
        usableVideos.push(f);
      }
    } else if (hasA) {
      usableAudios.push(f);
    }
  }

  let bestAudio: RawFormat | null = null;
  if (usableAudios.length > 0) {
    usableAudios.sort((a, b) => {
      const abrDiff = (b.abr || 0) - (a.abr || 0);
      if (abrDiff !== 0) return abrDiff;
      return (b.filesize || b.filesize_approx || 0) - (a.filesize || a.filesize_approx || 0);
    });
    bestAudio = usableAudios[0];
  }

  const bestAudioSize = bestAudio ? bestAudio.filesize || bestAudio.filesize_approx || 0 : 0;

  const seenHeights = new Set<number>();
  usableVideos.sort((a, b) => {
    const hDiff = (b.height || 0) - (a.height || 0);
    if (hDiff !== 0) return hDiff;
    const fpsDiff = (b.fps || 0) - (a.fps || 0);
    if (fpsDiff !== 0) return fpsDiff;
    return (b.tbr || b.vbr || 0) - (a.tbr || a.vbr || 0);
  });

  for (const v of usableVideos) {
    const h: number | undefined = v.height;
    if (!h) continue;

    const fps = v.fps || 30;
    const hdr = isHdrFormat(v);
    const vcodec: string = v.vcodec || "";

    if (!seenHeights.has(h)) {
      seenHeights.add(h);

      let vSize = v.filesize || v.filesize_approx || 0;
      if (!vSize && v.tbr && duration > 0) {
        vSize = Math.trunc(((v.tbr * 1024) / 8) * duration);
      }

      const totalSize = vSize && bestAudioSize ? vSize + bestAudioSize : undefined;

      videoWithAudio.push({
        format_id: `merge-${v.format_id}`,
        raw_format_id: String(v.format_id),
        type: "video_with_audio",
        ext: "mp4",
        resolution: getResolutionLabel(h),
        height: h,
        width: v.width ?? undefined,
        fps,
        vcodec: vcodec ? vcodec.split(".")[0] : undefined,
        acodec: "aac (merged)",
        filesize_approx: totalSize,
        filesize_formatted: formatBytes(totalSize),
        has_audio: true,
        has_video: true,
        hdr,
        is_recommended: false,
        is_fastest: false,
        requires_processing: true,
      });
    }
  }

  for (const c of combinedFormats) {
    const h = c.height || 0;
    const fps = c.fps || 30;
    const size = c.filesize || c.filesize_approx || undefined;
    const ext = c.ext || "mp4";

    videoWithAudio.push({
      format_id: `direct-${c.format_id}`,
      raw_format_id: String(c.format_id),
      type: "video_with_audio",
      ext,
      resolution: `${getResolutionLabel(h)} (Direct)`,
      height: h,
      width: c.width ?? undefined,
      fps,
      vcodec: c.vcodec ? String(c.vcodec).split(".")[0] : undefined,
      acodec: c.acodec ? String(c.acodec).split(".")[0] : undefined,
      filesize_approx: size,
      filesize_formatted: formatBytes(size),
      has_audio: true,
      has_video: true,
      hdr: isHdrFormat(c),
      is_recommended: false,
      is_fastest: true,
      requires_processing: false,
    });
  }

  videoWithAudio.sort((a, b) => {
    const hDiff = (b.height || 0) - (a.height || 0);
    if (hDiff !== 0) return hDiff;
    return (b.fps || 0) - (a.fps || 0);
  });

  let recFound = false;
  for (const item of videoWithAudio) {
    if ((item.height || 0) <= 1080) {
      item.is_recommended = true;
      recFound = true;
      break;
    }
  }
  if (!recFound && videoWithAudio.length > 0) {
    videoWithAudio[0].is_recommended = true;
  }

  for (const v of usableVideos) {
    const h = v.height || 0;
    let vSize = v.filesize || v.filesize_approx || undefined;
    if (!vSize && v.vbr && duration > 0) {
      vSize = Math.trunc(((v.vbr * 1024) / 8) * duration);
    }

    videoOnly.push({
      format_id: `vonly-${v.format_id}`,
      raw_format_id: String(v.format_id),
      type: "video_only",
      ext: v.ext || "mp4",
      resolution: getResolutionLabel(h),
      height: h,
      width: v.width ?? undefined,
      fps: v.fps || 30,
      vcodec: v.vcodec ? String(v.vcodec).split(".")[0] : undefined,
      acodec: undefined,
      filesize_approx: vSize,
      filesize_formatted: formatBytes(vSize),
      has_audio: false,
      has_video: true,
      hdr: isHdrFormat(v),
      is_recommended: false,
      is_fastest: false,
      requires_processing: false,
    });
  }

  const uniqueVideoOnly: FormatItem[] = [];
  const seenVo = new Set<string>();
  for (const item of videoOnly) {
    const voKey = `${item.height}-${item.fps}-${item.ext}`;
    if (!seenVo.has(voKey)) {
      seenVo.add(voKey);
      uniqueVideoOnly.push(item);
    }
  }
  uniqueVideoOnly.sort((a, b) => {
    const hDiff = (b.height || 0) - (a.height || 0);
    if (hDiff !== 0) return hDiff;
    return (b.fps || 0) - (a.fps || 0);
  });

  const seenAudioExt = new Set<string>();
  for (const a of usableAudios) {
    const ext = a.ext || "m4a";
    const abr = a.abr || 128;
    const key = `${ext}-${Math.floor(abr / 32)}`;
    if (!seenAudioExt.has(key)) {
      seenAudioExt.add(key);
      let aSize = a.filesize || a.filesize_approx || undefined;
      if (!aSize && duration > 0) {
        aSize = Math.trunc(((abr * 1000) / 8) * duration);
      }

      audioOnly.push({
        format_id: `audio-${a.format_id}`,
        raw_format_id: String(a.format_id),
        type: "audio_only",
        ext,
        resolution: `${Math.trunc(abr)} kbps (${String(ext).toUpperCase()})`,
        height: undefined,
        width: undefined,
        fps: undefined,
        vcodec: undefined,
        acodec: a.acodec ? String(a.acodec).split(".")[0] : ext,
        filesize_approx: aSize,
        filesize_formatted: formatBytes(aSize),
        has_audio: true,
        has_video: false,
        hdr: false,
        abr: Number(abr),
        is_recommended: false,
        is_fastest: false,
        requires_processing: false,
      });
    }
  }

  const mp3Bitrates: Array<[string, string, boolean]> = [
    ["320", "320 kbps (Ultra High Quality)", true],
    ["192", "192 kbps (Standard)", false],
    ["128", "128 kbps (Compact)", false],
  ];

  for (const [br, label, isRec] of mp3Bitrates) {
    const approxBytes = duration > 0 ? Math.trunc(((parseInt(br, 10) * 1000) / 8) * duration) : undefined;
    audioOnly.push({
      format_id: `mp3-${br}k`,
      raw_format_id: bestAudio ? String(bestAudio.format_id) : undefined,
      type: "audio_convert",
      ext: "mp3",
      resolution: label,
      height: undefined,
      width: undefined,
      fps: undefined,
      vcodec: undefined,
      acodec: `mp3 @ ${br}kbps`,
      filesize_approx: approxBytes,
      filesize_formatted: formatBytes(approxBytes),
      has_audio: true,
      has_video: false,
      hdr: false,
      abr: parseFloat(br),
      is_recommended: isRec,
      is_fastest: false,
      requires_processing: true,
    });
  }

  return [videoWithAudio, uniqueVideoOnly, audioOnly];
}

export function parseSubtitles(rawSubtitles: Record<string, any>): SubtitleItem[] {
  const subtitles: SubtitleItem[] = [];
  if (!rawSubtitles) return subtitles;

  for (const [lang, tracks] of Object.entries(rawSubtitles)) {
    if (!Array.isArray(tracks) || tracks.length === 0) continue;
    const track = tracks[0];
    subtitles.push({
      lang,
      name: track?.name || lang,
      ext: track?.ext || "vtt",
      url: track?.url || "",
    });
  }
  return subtitles;
}

export function parseThumbnails(rawThumbnails: any[], videoId: string = ""): ThumbnailItem[] {
  let vid = videoId;
  if (!vid && Array.isArray(rawThumbnails)) {
    for (const t of rawThumbnails) {
      const url: string = t?.url || "";
      if (url.includes("/vi/")) {
        const parts = url.split("/vi/")[1]?.split("/");
        if (parts && parts[0] && parts[0].length === 11) {
          vid = parts[0];
          break;
        }
      }
    }
  }

  vid = vid || "dQw4w9WgXcQ";

  return [
    {
      url: `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`,
      width: 1280,
      height: 720,
      resolution: "HD Image (1280x720)",
    },
    {
      url: `https://i.ytimg.com/vi/${vid}/sddefault.jpg`,
      width: 640,
      height: 480,
      resolution: "SD Image (640x480)",
    },
    {
      url: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      width: 480,
      height: 360,
      resolution: "Normal Image (480x360)",
    },
    {
      url: `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`,
      width: 320,
      height: 180,
      resolution: "Normal Image (320x180)",
    },
    {
      url: `https://i.ytimg.com/vi/${vid}/default.jpg`,
      width: 120,
      height: 90,
      resolution: "Normal Image (120x90)",
    },
  ];
}
