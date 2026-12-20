import uuid
import boto3
from botocore.config import Config
from config.settings import get_settings


def _s3_client():
    settings = get_settings()
    return boto3.client(
        "s3",
        region_name=settings.aws_region,
        config=Config(signature_version="s3v4"),
    )


def create_presigned_upload_url(filename: str, content_type: str, folder: str = "uploads") -> dict:
    """Generate a short-lived S3 presigned PUT URL for direct browser uploads."""
    settings = get_settings()
    safe_name = filename.replace(" ", "_")
    key = f"{folder}/{uuid.uuid4().hex}-{safe_name}"
    client = _s3_client()
    upload_url = client.generate_presigned_url(
        ClientMethod="put_object",
        Params={
            "Bucket": settings.s3_bucket,
            "Key": key,
            "ContentType": content_type,
        },
        ExpiresIn=300,
    )
    return {
        "uploadUrl": upload_url,
        "s3Key": key,
        "bucket": settings.s3_bucket,
        "s3Uri": f"s3://{settings.s3_bucket}/{key}",
    }


def get_object_bytes(s3_key: str) -> bytes:
    """Download object bytes from S3 for multimodal Bedrock inspection."""
    settings = get_settings()
    client = _s3_client()
    resp = client.get_object(Bucket=settings.s3_bucket, Key=s3_key)
    return resp["Body"].read()
