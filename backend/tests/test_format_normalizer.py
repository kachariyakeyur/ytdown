import pytest
from app.services.format_normalizer import normalize_formats, is_hdr_format

def test_hdr_detection():
    fmt_hdr = {"dynamic_range": "HDR10", "format_note": "1080p60 HDR"}
    assert is_hdr_format(fmt_hdr) is True

    fmt_sdr = {"dynamic_range": "SDR", "format_note": "1080p60"}
    assert is_hdr_format(fmt_sdr) is False

def test_format_normalization():
    raw_formats = [
        # DASH Video 4K
        {
            "format_id": "313",
            "vcodec": "vp9",
            "acodec": "none",
            "ext": "webm",
            "height": 2160,
            "width": 3840,
            "fps": 60,
            "filesize": 400_000_000,
        },
        # DASH Video 1080p
        {
            "format_id": "137",
            "vcodec": "avc1.640028",
            "acodec": "none",
            "ext": "mp4",
            "height": 1080,
            "width": 1920,
            "fps": 30,
            "filesize": 80_000_000,
        },
        # Pre-muxed 720p
        {
            "format_id": "22",
            "vcodec": "avc1.64001F",
            "acodec": "mp4a.40.2",
            "ext": "mp4",
            "height": 720,
            "width": 1280,
            "fps": 30,
            "filesize": 45_000_000,
        },
        # Audio 128k m4a
        {
            "format_id": "140",
            "vcodec": "none",
            "acodec": "mp4a.40.2",
            "ext": "m4a",
            "abr": 128,
            "filesize": 5_000_000,
        },
        # Storyboard to ignore
        {
            "format_id": "sb0",
            "vcodec": "none",
            "acodec": "none",
            "ext": "mhtml",
            "format_note": "storyboard",
        }
    ]

    video_with_audio, video_only, audio_only = normalize_formats(raw_formats, duration=300)

    # Check video_with_audio
    assert len(video_with_audio) >= 3  # 4K merged, 1080p merged, 720p direct
    resolutions = [v.height for v in video_with_audio]
    assert 2160 in resolutions
    assert 1080 in resolutions
    assert 720 in resolutions

    # 1080p should be recommended
    rec_items = [v for v in video_with_audio if v.is_recommended]
    assert len(rec_items) == 1
    assert rec_items[0].height == 1080

    # Direct 720p should be marked fastest
    fastest_items = [v for v in video_with_audio if v.is_fastest]
    assert len(fastest_items) == 1
    assert fastest_items[0].height == 720

    # Video only should contain pure video streams
    assert any(vo.height == 2160 for vo in video_only)
    assert any(vo.height == 1080 for vo in video_only)

    # Audio only should contain native m4a + MP3 converted formats
    mp3_formats = [a for a in audio_only if a.ext == "mp3"]
    assert len(mp3_formats) == 3  # 320k, 192k, 128k

def test_thumbnails_exact_5_types():
    from app.services.format_normalizer import parse_thumbnails

    raw_thumbs = [
        {"url": "https://i.ytimg.com/vi/jNQXAC9IVRw/default.jpg", "width": 120, "height": 90},
        {"url": "https://i.ytimg.com/vi_webp/jNQXAC9IVRw/maxresdefault.webp", "width": 1920, "height": 1080},
    ]

    thumbs = parse_thumbnails(raw_thumbs, video_id="jNQXAC9IVRw")
    assert len(thumbs) == 5

    expected = [
        ("HD Image (1280x720)", 1280, 720, "https://i.ytimg.com/vi/jNQXAC9IVRw/maxresdefault.jpg"),
        ("SD Image (640x480)", 640, 480, "https://i.ytimg.com/vi/jNQXAC9IVRw/sddefault.jpg"),
        ("Normal Image (480x360)", 480, 360, "https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg"),
        ("Normal Image (320x180)", 320, 180, "https://i.ytimg.com/vi/jNQXAC9IVRw/mqdefault.jpg"),
        ("Normal Image (120x90)", 120, 90, "https://i.ytimg.com/vi/jNQXAC9IVRw/default.jpg"),
    ]

    for item, (exp_res, exp_w, exp_h, exp_url) in zip(thumbs, expected):
        assert item.resolution == exp_res
        assert item.width == exp_w
        assert item.height == exp_h
        assert item.url == exp_url

