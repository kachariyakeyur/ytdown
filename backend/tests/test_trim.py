import pytest
from app.models import JobCreateRequest
from app.services.job_manager import format_sec_filename, Job

def test_format_sec_filename():
    assert format_sec_filename(0) == "00m00s"
    assert format_sec_filename(45) == "00m45s"
    assert format_sec_filename(125) == "02m05s"
    assert format_sec_filename(3665) == "01h01m05s"

def test_job_create_request_with_trim():
    req = JobCreateRequest(
        url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        format_id="best",
        type="trim_video",
        start_time=15.0,
        end_time=45.0,
    )
    assert req.type == "trim_video"
    assert req.start_time == 15.0
    assert req.end_time == 45.0

def test_job_instance_with_trim():
    job = Job(
        job_id="test-job-123",
        url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        format_id="best",
        job_type="trim_video",
        start_time=10.0,
        end_time=30.0,
    )
    assert job.start_time == 10.0
    assert job.end_time == 30.0
    assert job.job_type == "trim_video"
    res = job.to_response()
    assert res.job_id == "test-job-123"
