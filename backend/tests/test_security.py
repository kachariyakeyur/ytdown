import pytest
from app.utils.security import validate_and_parse_youtube_url

def test_valid_youtube_watch_urls():
    canonical, vid, is_short = validate_and_parse_youtube_url("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    assert vid == "dQw4w9WgXcQ"
    assert is_short is False
    assert canonical == "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

def test_valid_short_domain():
    canonical, vid, is_short = validate_and_parse_youtube_url("https://youtu.be/dQw4w9WgXcQ")
    assert vid == "dQw4w9WgXcQ"
    assert is_short is False
    assert canonical == "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

def test_valid_youtube_shorts():
    canonical, vid, is_short = validate_and_parse_youtube_url("https://youtube.com/shorts/dQw4w9WgXcQ?feature=share")
    assert vid == "dQw4w9WgXcQ"
    assert is_short is True
    assert canonical == "https://www.youtube.com/shorts/dQw4w9WgXcQ"

def test_mobile_and_music_urls():
    _, vid_m, _ = validate_and_parse_youtube_url("https://m.youtube.com/watch?v=dQw4w9WgXcQ")
    assert vid_m == "dQw4w9WgXcQ"
    
    _, vid_mu, _ = validate_and_parse_youtube_url("https://music.youtube.com/watch?v=dQw4w9WgXcQ")
    assert vid_mu == "dQw4w9WgXcQ"

def test_auto_trim_and_protocol():
    canonical, vid, is_short = validate_and_parse_youtube_url("   youtu.be/dQw4w9WgXcQ   ")
    assert vid == "dQw4w9WgXcQ"

def test_reject_playlist():
    with pytest.raises(ValueError, match="Playlists are not supported"):
        validate_and_parse_youtube_url("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123456789")

    with pytest.raises(ValueError, match="Playlists are not supported"):
        validate_and_parse_youtube_url("https://www.youtube.com/playlist?list=PL123456789")

def test_reject_ssrf_and_invalid_domains():
    with pytest.raises(ValueError, match="Unsupported domain"):
        validate_and_parse_youtube_url("https://vimeo.com/12345678")

    with pytest.raises(ValueError, match="IP addresses are not permitted"):
        validate_and_parse_youtube_url("http://127.0.0.1/video")

    with pytest.raises(ValueError, match="IP addresses are not permitted"):
        validate_and_parse_youtube_url("http://169.254.169.254/latest/meta-data/")

    with pytest.raises(ValueError):
        validate_and_parse_youtube_url("file:///etc/passwd")
