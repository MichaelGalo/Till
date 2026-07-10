import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator


class SnapshotCreate(BaseModel):
    as_of_date: str
    data: dict
    net_worth: float

    @field_validator("as_of_date")
    @classmethod
    def validate_month(cls, v: str) -> str:
        import re
        if not re.fullmatch(r"\d{4}-\d{2}", v):
            raise ValueError("as_of_date must be YYYY-MM")
        return v


class SnapshotUpdate(BaseModel):
    data: dict | None = None
    net_worth: float | None = None


class SnapshotRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    as_of_date: str
    data: dict
    net_worth: float
    created_at: datetime
    updated_at: datetime
