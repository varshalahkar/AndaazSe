from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.s3_service import create_presigned_upload_url

router = APIRouter(prefix="/api", tags=["media"])


class UploadUrlRequest(BaseModel):
    filename: str
    contentType: str
    folder: str = "uploads"


@router.post("/upload-url")
def upload_url(req: UploadUrlRequest):
    try:
        return create_presigned_upload_url(req.filename, req.contentType, req.folder)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc