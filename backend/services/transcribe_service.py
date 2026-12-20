import json
import urllib.request
import uuid
import boto3
from config.settings import get_settings


def _transcribe_client():
    settings = get_settings()
    return boto3.client("transcribe", region_name=settings.aws_region)


def _guess_media_format(s3_key: str) -> str:
    ext = s3_key.rsplit(".", 1)[-1].lower() if "." in s3_key else "webm"
    supported = {"mp3", "mp4", "wav", "flac", "ogg", "amr", "webm", "m4a"}
    return ext if ext in supported else "webm"


def start_transcription(s3_key: str, language: str = "en") -> dict:
    """Start an Amazon Transcribe job for an audio/video file in S3."""
    settings = get_settings()
    client = _transcribe_client()
    job_name = f"andaazse-{uuid.uuid4().hex[:16]}"
    s3_uri = f"s3://{settings.s3_bucket}/{s3_key}"
    lang_code = "hi-IN" if language == "hi" else "en-IN"

    client.start_transcription_job(
        TranscriptionJobName=job_name,
        Media={"MediaFileUri": s3_uri},
        MediaFormat=_guess_media_format(s3_key),
        LanguageCode=lang_code,
    )
    return {"jobName": job_name, "status": "IN_PROGRESS", "languageCode": lang_code}


def get_transcription_status(job_name: str) -> dict:
    """Fetch Amazon Transcribe job status and transcript text when completed."""
    client = _transcribe_client()
    resp = client.get_transcription_job(TranscriptionJobName=job_name)
    job = resp["TranscriptionJob"]
    status = job["TranscriptionJobStatus"]

    result = {"jobName": job_name, "status": status, "transcript": ""}
    if status == "COMPLETED":
        transcript_uri = job["Transcript"]["TranscriptFileUri"]
        with urllib.request.urlopen(transcript_uri, timeout=10) as r:
            data = json.loads(r.read().decode("utf-8"))
        transcripts = data.get("results", {}).get("transcripts", [])
        result["transcript"] = transcripts[0].get("transcript", "") if transcripts else ""
    elif status == "FAILED":
        result["failureReason"] = job.get("FailureReason", "Transcription failed")
    return result
