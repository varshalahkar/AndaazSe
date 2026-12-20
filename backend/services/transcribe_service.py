import json
import uuid
from config.settings import get_settings


def start_transcription(s3_key: str, language: str = "en") -> dict:
    """Transcription is disabled (free plan / SCP blocked)."""
    return {
        "jobName": None,
        "status": "DISABLED",
        "error": "Transcription is temporarily unavailable. Please type ingredients instead.",
    }


def get_transcription_status(job_name: str) -> dict:
    """Transcription is disabled."""
    return {
        "jobName": job_name,
        "status": "DISABLED",
        "transcript": "",
        "error": "Transcription is temporarily unavailable.",
    }