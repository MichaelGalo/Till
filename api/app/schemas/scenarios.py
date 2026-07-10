import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator


class ScenarioUpsert(BaseModel):
    name: str = "default"
    payload: dict
    schema_version: int = 1

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("name must not be empty")
        return v.strip()


class ScenarioUpdate(BaseModel):
    payload: dict | None = None
    schema_version: int | None = None


class ScenarioRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    tool_slug: str
    name: str
    payload: dict
    schema_version: int
    created_at: datetime
    updated_at: datetime
