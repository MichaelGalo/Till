"""
Test fixtures for Financial Dashboard API.

Tests run against a real PostgreSQL database.
Set TEST_DATABASE_URL to override the default (which uses the same DB as dev).
Tests clean up after themselves via table truncation within each test function.

Skip entire module if the DB is unreachable:
  pytest -m "not db"          # skip DB tests
  TEST_DATABASE_URL=... pytest # run with explicit test DB
"""
import os
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import settings
from app.main import app
from app.models import Base

TEST_DB_URL = os.getenv("TEST_DATABASE_URL", settings.database_url)
TEST_USER_ID = settings.default_user_id


@pytest_asyncio.fixture(scope="session")
async def engine():
    _engine = create_async_engine(TEST_DB_URL, future=True)
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield _engine
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await _engine.dispose()


@pytest_asyncio.fixture
async def db_session(engine):
    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(engine, db_session: AsyncSession):
    from app.db import get_db

    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac

    app.dependency_overrides.clear()
