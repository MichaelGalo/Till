import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models.scenarios import ToolScenario
from app.schemas.scenarios import ScenarioRead, ScenarioUpdate, ScenarioUpsert

router = APIRouter(prefix="/api/tools", tags=["scenarios"])

VALID_SLUGS = frozenset(["coast-fire", "debt-payoff", "budget", "net-worth", "monthly-buckets"])


def _assert_valid_slug(slug: str) -> None:
    if slug not in VALID_SLUGS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown tool slug")


@router.get("/{tool_slug}/scenarios", response_model=list[ScenarioRead])
async def list_scenarios(
    tool_slug: str,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ToolScenario]:
    _assert_valid_slug(tool_slug)
    result = await db.execute(
        select(ToolScenario)
        .where(
            ToolScenario.user_id == uuid.UUID(user_id),
            ToolScenario.tool_slug == tool_slug,
        )
        .order_by(ToolScenario.name)
    )
    return list(result.scalars().all())


@router.post("/{tool_slug}/scenarios", response_model=ScenarioRead, status_code=status.HTTP_201_CREATED)
async def upsert_scenario(
    tool_slug: str,
    body: ScenarioUpsert,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ToolScenario:
    _assert_valid_slug(tool_slug)
    uid = uuid.UUID(user_id)
    existing = await db.scalar(
        select(ToolScenario).where(
            ToolScenario.user_id == uid,
            ToolScenario.tool_slug == tool_slug,
            ToolScenario.name == body.name,
        )
    )
    if existing:
        existing.payload = body.payload
        existing.schema_version = body.schema_version
        existing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(existing)
        return existing

    scenario = ToolScenario(
        id=uuid.uuid4(),
        user_id=uid,
        tool_slug=tool_slug,
        name=body.name,
        payload=body.payload,
        schema_version=body.schema_version,
    )
    db.add(scenario)
    await db.commit()
    await db.refresh(scenario)
    return scenario


@router.get("/{tool_slug}/scenarios/{name}", response_model=ScenarioRead)
async def get_scenario(
    tool_slug: str,
    name: str,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ToolScenario:
    _assert_valid_slug(tool_slug)
    scenario = await db.scalar(
        select(ToolScenario).where(
            ToolScenario.user_id == uuid.UUID(user_id),
            ToolScenario.tool_slug == tool_slug,
            ToolScenario.name == name,
        )
    )
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return scenario


@router.put("/{tool_slug}/scenarios/{name}", response_model=ScenarioRead)
async def update_scenario(
    tool_slug: str,
    name: str,
    body: ScenarioUpdate,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ToolScenario:
    _assert_valid_slug(tool_slug)
    scenario = await db.scalar(
        select(ToolScenario).where(
            ToolScenario.user_id == uuid.UUID(user_id),
            ToolScenario.tool_slug == tool_slug,
            ToolScenario.name == name,
        )
    )
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    if body.payload is not None:
        scenario.payload = body.payload
    if body.schema_version is not None:
        scenario.schema_version = body.schema_version
    scenario.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(scenario)
    return scenario


@router.delete("/{tool_slug}/scenarios/{name}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_scenario(
    tool_slug: str,
    name: str,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    _assert_valid_slug(tool_slug)
    scenario = await db.scalar(
        select(ToolScenario).where(
            ToolScenario.user_id == uuid.UUID(user_id),
            ToolScenario.tool_slug == tool_slug,
            ToolScenario.name == name,
        )
    )
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    await db.delete(scenario)
    await db.commit()
