from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.s3_service import create_presigned_upload_url
from services.transcribe_service import get_transcription_status, start_transcription

router = APIRouter(prefix="/api", tags=["media"])


class UploadUrlRequest(BaseModel):
    filename: str
    contentType: str
    folder: str = "uploads"


class TranscribeRequest(BaseModel):
    s3Key: str
    language: str = "en"


@router.post("/upload-url")
def upload_url(req: UploadUrlRequest):
    try:
        return create_presigned_upload_url(req.filename, req.contentType, req.folder)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/transcribe")
def begin_transcribe(req: TranscribeRequest):
    try:
        return start_transcription(req.s3Key, req.language)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/transcribe/{job_name}")
def poll_transcribe(job_name: str):
    try:
        return get_transcription_status(job_name)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
