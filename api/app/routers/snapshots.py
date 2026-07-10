import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.deps import get_current_user
from app.models.net_worth import NetWorthSnapshot
from app.schemas.net_worth import SnapshotCreate, SnapshotRead, SnapshotUpdate

router = APIRouter(prefix="/api/net-worth/snapshots", tags=["net-worth"])


@router.get("", response_model=list[SnapshotRead])
async def list_snapshots(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[NetWorthSnapshot]:
    result = await db.execute(
        select(NetWorthSnapshot)
        .where(NetWorthSnapshot.user_id == uuid.UUID(user_id))
        .order_by(NetWorthSnapshot.as_of_date.desc())
    )
    return list(result.scalars().all())


@router.post("", response_model=SnapshotRead, status_code=status.HTTP_201_CREATED)
async def upsert_snapshot(
    body: SnapshotCreate,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NetWorthSnapshot:
    uid = uuid.UUID(user_id)
    existing = await db.scalar(
        select(NetWorthSnapshot).where(
            NetWorthSnapshot.user_id == uid,
            NetWorthSnapshot.as_of_date == body.as_of_date,
        )
    )
    if existing:
        existing.data = body.data
        existing.net_worth = body.net_worth
        existing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(existing)
        return existing

    snapshot = NetWorthSnapshot(
        id=uuid.uuid4(),
        user_id=uid,
        as_of_date=body.as_of_date,
        data=body.data,
        net_worth=body.net_worth,
    )
    db.add(snapshot)
    await db.commit()
    await db.refresh(snapshot)
    return snapshot


@router.get("/latest", response_model=SnapshotRead | None)
async def get_latest(
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NetWorthSnapshot | None:
    return await db.scalar(
        select(NetWorthSnapshot)
        .where(NetWorthSnapshot.user_id == uuid.UUID(user_id))
        .order_by(NetWorthSnapshot.as_of_date.desc())
        .limit(1)
    )


@router.get("/{snapshot_id}", response_model=SnapshotRead)
async def get_snapshot(
    snapshot_id: uuid.UUID,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NetWorthSnapshot:
    snap = await db.scalar(
        select(NetWorthSnapshot).where(
            NetWorthSnapshot.id == snapshot_id,
            NetWorthSnapshot.user_id == uuid.UUID(user_id),
        )
    )
    if not snap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found")
    return snap


@router.put("/{snapshot_id}", response_model=SnapshotRead)
async def update_snapshot(
    snapshot_id: uuid.UUID,
    body: SnapshotUpdate,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NetWorthSnapshot:
    snap = await db.scalar(
        select(NetWorthSnapshot).where(
            NetWorthSnapshot.id == snapshot_id,
            NetWorthSnapshot.user_id == uuid.UUID(user_id),
        )
    )
    if not snap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found")
    if body.data is not None:
        snap.data = body.data
    if body.net_worth is not None:
        snap.net_worth = body.net_worth
    snap.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(snap)
    return snap


@router.delete("/{snapshot_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_snapshot(
    snapshot_id: uuid.UUID,
    user_id: str = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    snap = await db.scalar(
        select(NetWorthSnapshot).where(
            NetWorthSnapshot.id == snapshot_id,
            NetWorthSnapshot.user_id == uuid.UUID(user_id),
        )
    )
    if not snap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Snapshot not found")
    await db.delete(snap)
    await db.commit()
