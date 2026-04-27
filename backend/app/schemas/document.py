from uuid import UUID
from datetime import datetime
from pydantic import BaseModel
from app.models.document import DocumentType


class DocumentOut(BaseModel):
    id: UUID
    document_type: DocumentType
    filename: str
    file_size: int
    mime_type: str
    version: int
    created_at: datetime

    model_config = {"from_attributes": True}
