import os
from functools import lru_cache
from pydantic import BaseModel


class Settings(BaseModel):
    """Application settings loaded from environment variables."""

    aws_region: str = os.getenv("APP_AWS_REGION", os.getenv("AWS_REGION", "ap-southeast-2"))
    s3_bucket: str = os.getenv("S3_BUCKET", "andaazse-media-267987439101-ap-southeast-2")
    dynamodb_table: str = os.getenv("DYNAMODB_TABLE", "AndaazSeRecipes")
    bedrock_model_id: str = os.getenv("BEDROCK_MODEL_ID", "apac.amazon.nova-lite-v1:0")


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
