from typing import Any, Dict, List, Tuple
from app.models import FormatItem, SubtitleItem, ThumbnailItem
from app.utils.sanitize import format_bytes

# Resolution naming helper
def get_resolution_label(height: int | None, width: int | None) -> str:
    if not height:
        return "Unknown"
    if height >= 4320:
        return "8K (4320p)"
    if height >= 2160:
        return "4K (2160p)"
    if height >= 1440:
        return "2K (1440p)"
    if height >= 1080:
        return "1080p Full HD"
    if height >= 720:
        return "720p HD"
    if height >= 480:
        return "480p"
    if height >= 360:
        return "360p"
    if height >= 240:
        return "240p"
    if height >= 144:
        return "144p"
    return f"{height}p"

def is_hdr_format(fmt: Dict[str, Any]) -> bool:
    """Checks if the format metadata indicates High Dynamic Range."""
    dynamic_range = str(fmt.get("dynamic_range", "")).upper()
    format_note = str(fmt.get("format_note", "")).upper()
    color_transfer = str(fmt.get("color_transfer", "")).upper()
    
    return any(
        kw in dynamic_range or kw in format_note or kw in color_transfer
        for kw in ["HDR", "HLG", "PQ", "SMPTE2084"]
    )

def normalize_formats(
    raw_formats: List[Dict[str, Any]],
    duration: int
) -> Tuple[List[FormatItem], List[FormatItem], List[FormatItem]]:
    """
    Normalizes and splits formats into:
    1. video_with_audio (merged DASH + pre-muxed)
    2. video_only
    3. audio_only (native + MP3 conversions)
    """
    video_with_audio: List[FormatItem] = []
    video_only: List[FormatItem] = []
    audio_only: List[FormatItem] = []
    
    # 1. Separate valid video-only, audio-only, and combined formats
    usable_videos: List[Dict[str, Any]] = []
    usable_audios: List[Dict[str, Any]] = []
    combined_formats: List[Dict[str, Any]] = []
    
    for f in raw_formats:
        vcodec = f.get("vcodec") or "none"
        acodec = f.get("acodec") or "none"
        ext = f.get("ext", "")
        
        # Skip unusable formats, storyboards, mhtml, and live manifests
        if ext in ("mhtml", "none", "unknown"):
            continue
        if "storyboard" in str(f.get("format_note", "")).lower():
            continue
        if vcodec == "none" and acodec == "none":
            continue
            
        has_v = vcodec != "none"
        has_a = acodec != "none"
        
        if has_v and has_a:
            combined_formats.append(f)
        elif has_v:
            # Must have positive height
            if f.get("height") and f.get("height") > 0:
                usable_videos.append(f)
        elif has_a:
            usable_audios.append(f)
            
    # Find best audio stream for DASH merging (highest abr or filesize)
    best_audio = None
    if usable_audios:
        usable_audios.sort(
            key=lambda x: (
                x.get("abr") or 0,
                x.get("filesize") or x.get("filesize_approx") or 0
            ),
            reverse=True
        )
        best_audio = usable_audios[0]
        
    best_audio_size = (
        (best_audio.get("filesize") or best_audio.get("filesize_approx") or 0)
        if best_audio else 0
    )

    # 2. Process Video (with audio)
    # Deduplicate video streams by (height, fps, hdr, ext)
    seen_heights: set[int] = set()
    
    # Sort usable videos by height DESC, fps DESC, bitrate DESC
    usable_videos.sort(
        key=lambda x: (
            x.get("height") or 0,
            x.get("fps") or 0,
            x.get("tbr") or x.get("vbr") or 0
        ),
        reverse=True
    )
    
    for v in usable_videos:
        h = v.get("height")
        if not h:
            continue
            
        fps = v.get("fps") or 30
        hdr = is_hdr_format(v)
        vcodec = v.get("vcodec", "")
        key = h
        
        # Keep best video format for this height
        if key not in seen_heights:
            seen_heights.add(key)
            
            v_size = v.get("filesize") or v.get("filesize_approx") or 0
            if not v_size and v.get("tbr") and duration > 0:
                v_size = int((v.get("tbr") * 1024 / 8) * duration)
                
            total_size = (v_size + best_audio_size) if (v_size and best_audio_size) else None
            
            video_with_audio.append(
                FormatItem(
                    format_id=f"merge-{v['format_id']}",
                    raw_format_id=str(v["format_id"]),
                    type="video_with_audio",
                    ext="mp4",
                    resolution=get_resolution_label(h, v.get("width")),
                    height=h,
                    width=v.get("width"),
                    fps=fps,
                    vcodec=vcodec.split(".")[0] if vcodec else None,
                    acodec="aac (merged)",
                    filesize_approx=total_size,
                    filesize_formatted=format_bytes(total_size),
                    has_audio=True,
                    has_video=True,
                    hdr=hdr,
                    requires_processing=True
                )
            )
            
    # Include pre-muxed combined streams (e.g. 720p or 360p direct streams)
    for c in combined_formats:
        h = c.get("height") or 0
        fps = c.get("fps") or 30
        size = c.get("filesize") or c.get("filesize_approx")
        ext = c.get("ext", "mp4")
        
        video_with_audio.append(
            FormatItem(
                format_id=f"direct-{c['format_id']}",
                raw_format_id=str(c["format_id"]),
                type="video_with_audio",
                ext=ext,
                resolution=f"{get_resolution_label(h, c.get('width'))} (Direct)",
                height=h,
                width=c.get("width"),
                fps=fps,
                vcodec=c.get("vcodec", "").split(".")[0] if c.get("vcodec") else None,
                acodec=c.get("acodec", "").split(".")[0] if c.get("acodec") else None,
                filesize_approx=size,
                filesize_formatted=format_bytes(size),
                has_audio=True,
                has_video=True,
                hdr=is_hdr_format(c),
                is_fastest=True,
                requires_processing=False
            )
        )
        
    # Sort video_with_audio high to low by height
    video_with_audio.sort(key=lambda x: (x.height or 0, x.fps or 0), reverse=True)
    
    # Tag Recommended (1080p MP4 or highest available <= 1080p)
    rec_found = False
    for item in video_with_audio:
        if (item.height or 0) <= 1080 and not rec_found:
            item.is_recommended = True
            rec_found = True
            break
    if not rec_found and video_with_audio:
        video_with_audio[0].is_recommended = True

    # 3. Process Video Only
    for v in usable_videos:
        h = v.get("height") or 0
        v_size = v.get("filesize") or v.get("filesize_approx")
        if not v_size and v.get("vbr") and duration > 0:
            v_size = int((v.get("vbr") * 1024 / 8) * duration)
            
        video_only.append(
            FormatItem(
                format_id=f"vonly-{v['format_id']}",
                raw_format_id=str(v["format_id"]),
                type="video_only",
                ext=v.get("ext", "mp4"),
                resolution=get_resolution_label(h, v.get("width")),
                height=h,
                width=v.get("width"),
                fps=v.get("fps") or 30,
                vcodec=v.get("vcodec", "").split(".")[0] if v.get("vcodec") else None,
                acodec=None,
                filesize_approx=v_size,
                filesize_formatted=format_bytes(v_size),
                has_audio=False,
                has_video=True,
                hdr=is_hdr_format(v),
                requires_processing=False
            )
        )
        
    # Deduplicate video_only by (height, fps, ext)
    unique_video_only: List[FormatItem] = []
    seen_vo = set()
    for item in video_only:
        vo_key = (item.height, item.fps, item.ext)
        if vo_key not in seen_vo:
            seen_vo.add(vo_key)
            unique_video_only.append(item)
    unique_video_only.sort(key=lambda x: (x.height or 0, x.fps or 0), reverse=True)

    # 4. Process Audio Only
    # Native streams (m4a, webm/opus)
    seen_audio_ext = set()
    for a in usable_audios:
        ext = a.get("ext", "m4a")
        abr = a.get("abr") or 128
        key = (ext, int(abr // 32))  # group roughly
        if key not in seen_audio_ext:
            seen_audio_ext.add(key)
            a_size = a.get("filesize") or a.get("filesize_approx")
            if not a_size and duration > 0:
                a_size = int((abr * 1000 / 8) * duration)
                
            audio_only.append(
                FormatItem(
                    format_id=f"audio-{a['format_id']}",
                    raw_format_id=str(a["format_id"]),
                    type="audio_only",
                    ext=ext,
                    resolution=f"{int(abr)} kbps ({ext.upper()})",
                    height=None,
                    width=None,
                    fps=None,
                    vcodec=None,
                    acodec=a.get("acodec", "").split(".")[0] if a.get("acodec") else ext,
                    filesize_approx=a_size,
                    filesize_formatted=format_bytes(a_size),
                    has_audio=True,
                    has_video=False,
                    abr=float(abr),
                    requires_processing=False
                )
            )

    # Add MP3 conversions at 320k, 192k, 128k
    mp3_bitrates = [
        ("320", "320 kbps (Ultra High Quality)", True),
        ("192", "192 kbps (Standard)", False),
        ("128", "128 kbps (Compact)", False),
    ]
    for br, label, is_rec in mp3_bitrates:
        approx_bytes = int((int(br) * 1000 / 8) * duration) if duration > 0 else None
        audio_only.append(
            FormatItem(
                format_id=f"mp3-{br}k",
                raw_format_id=str(best_audio["format_id"]) if best_audio else None,
                type="audio_convert",
                ext="mp3",
                resolution=label,
                height=None,
                width=None,
                fps=None,
                vcodec=None,
                acodec=f"mp3 @ {br}kbps",
                filesize_approx=approx_bytes,
                filesize_formatted=format_bytes(approx_bytes),
                has_audio=True,
                has_video=False,
                abr=float(br),
                is_recommended=is_rec,
                requires_processing=True
            )
        )

    return video_with_audio, unique_video_only, audio_only

def parse_subtitles(raw_subtitles: Dict[str, Any]) -> List[SubtitleItem]:
    """Parse available subtitle tracks into clean list."""
    subtitles: List[SubtitleItem] = []
    if not raw_subtitles:
        return subtitles
        
    for lang, tracks in raw_subtitles.items():
        if not tracks or not isinstance(tracks, list):
            continue
        track = tracks[0]
        subtitles.append(
            SubtitleItem(
                lang=lang,
                name=track.get("name") or lang,
                ext=track.get("ext", "vtt"),
                url=track.get("url", "")
            )
        )
    return subtitles

def parse_thumbnails(raw_thumbnails: List[Dict[str, Any]], video_id: str = "") -> List[ThumbnailItem]:
    """
    Return exclusively the 5 standard YouTube thumbnail resolutions:
    1. HD Image (1280x720)
    2. SD Image (640x480)
    3. Normal Image (480x360)
    4. Normal Image (320x180)
    5. Normal Image (120x90)
    """
    # If video_id not passed directly, try to extract from raw thumbnail URLs
    if not video_id and raw_thumbnails:
        for t in raw_thumbnails:
            url = t.get("url", "")
            if "/vi/" in url:
                parts = url.split("/vi/")[1].split("/")
                if parts and len(parts[0]) == 11:
                    video_id = parts[0]
                    break

    vid = video_id or "dQw4w9WgXcQ"

    return [
        ThumbnailItem(
            url=f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg",
            width=1280,
            height=720,
            resolution="HD Image (1280x720)"
        ),
        ThumbnailItem(
            url=f"https://i.ytimg.com/vi/{vid}/sddefault.jpg",
            width=640,
            height=480,
            resolution="SD Image (640x480)"
        ),
        ThumbnailItem(
            url=f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
            width=480,
            height=360,
            resolution="Normal Image (480x360)"
        ),
        ThumbnailItem(
            url=f"https://i.ytimg.com/vi/{vid}/mqdefault.jpg",
            width=320,
            height=180,
            resolution="Normal Image (320x180)"
        ),
        ThumbnailItem(
            url=f"https://i.ytimg.com/vi/{vid}/default.jpg",
            width=120,
            height=90,
            resolution="Normal Image (120x90)"
        ),
    ]

