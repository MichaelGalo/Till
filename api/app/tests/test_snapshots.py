"""Integration tests for /api/net-worth/snapshots.

Requires a live PostgreSQL database (see conftest.py).
Run: TEST_DATABASE_URL=postgresql+asyncpg://... pytest
"""
import pytest
from httpx import AsyncClient

HEADERS = {"X-API-Key": "dev-key"}

SNAPSHOT_PAYLOAD = {
    "as_of_date": "2026-07",
    "data": {
        "items": {
            "sinkingFunds": [{"id": "sf1", "name": "Emergency Fund", "amount": 10000}],
            "investments": [],
            "taxAdvantaged": [],
            "personalAssets": [],
        },
        "homeValue": 0,
        "homeMortgage": 0,
    },
    "net_worth": 10000.0,
}


@pytest.mark.asyncio
async def test_upsert_creates_snapshot(client: AsyncClient):
    resp = await client.post("/api/net-worth/snapshots", json=SNAPSHOT_PAYLOAD, headers=HEADERS)
    assert resp.status_code == 201
    body = resp.json()
    assert body["as_of_date"] == "2026-07"
    assert float(body["net_worth"]) == 10000.0
    assert "id" in body


@pytest.mark.asyncio
async def test_upsert_same_date_updates(client: AsyncClient):
    await client.post("/api/net-worth/snapshots", json=SNAPSHOT_PAYLOAD, headers=HEADERS)
    updated = {**SNAPSHOT_PAYLOAD, "net_worth": 20000.0}
    resp = await client.post("/api/net-worth/snapshots", json=updated, headers=HEADERS)
    assert resp.status_code == 201
    assert float(resp.json()["net_worth"]) == 20000.0

    # Only one row exists for this date
    list_resp = await client.get("/api/net-worth/snapshots", headers=HEADERS)
    rows = [r for r in list_resp.json() if r["as_of_date"] == "2026-07"]
    assert len(rows) == 1


@pytest.mark.asyncio
async def test_list_ordered_desc(client: AsyncClient):
    for month in ["2026-05", "2026-06", "2026-07"]:
        await client.post(
            "/api/net-worth/snapshots",
            json={**SNAPSHOT_PAYLOAD, "as_of_date": month},
            headers=HEADERS,
        )
    resp = await client.get("/api/net-worth/snapshots", headers=HEADERS)
    assert resp.status_code == 200
    dates = [r["as_of_date"] for r in resp.json()]
    assert dates == sorted(dates, reverse=True)


@pytest.mark.asyncio
async def test_get_latest(client: AsyncClient):
    for month in ["2026-05", "2026-07"]:
        await client.post(
            "/api/net-worth/snapshots",
            json={**SNAPSHOT_PAYLOAD, "as_of_date": month},
            headers=HEADERS,
        )
    resp = await client.get("/api/net-worth/snapshots/latest", headers=HEADERS)
    assert resp.status_code == 200
    assert resp.json()["as_of_date"] == "2026-07"


@pytest.mark.asyncio
async def test_get_by_id(client: AsyncClient):
    create_resp = await client.post(
        "/api/net-worth/snapshots", json=SNAPSHOT_PAYLOAD, headers=HEADERS
    )
    snap_id = create_resp.json()["id"]
    resp = await client.get(f"/api/net-worth/snapshots/{snap_id}", headers=HEADERS)
    assert resp.status_code == 200
    assert resp.json()["id"] == snap_id


@pytest.mark.asyncio
async def test_get_by_id_not_found(client: AsyncClient):
    resp = await client.get(
        "/api/net-worth/snapshots/00000000-0000-0000-0000-000000000999", headers=HEADERS
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_put_updates_net_worth(client: AsyncClient):
    create_resp = await client.post(
        "/api/net-worth/snapshots", json=SNAPSHOT_PAYLOAD, headers=HEADERS
    )
    snap_id = create_resp.json()["id"]
    resp = await client.put(
        f"/api/net-worth/snapshots/{snap_id}",
        json={"net_worth": 99999.0},
        headers=HEADERS,
    )
    assert resp.status_code == 200
    assert float(resp.json()["net_worth"]) == 99999.0


@pytest.mark.asyncio
async def test_delete_removes_snapshot(client: AsyncClient):
    create_resp = await client.post(
        "/api/net-worth/snapshots", json=SNAPSHOT_PAYLOAD, headers=HEADERS
    )
    snap_id = create_resp.json()["id"]
    del_resp = await client.delete(f"/api/net-worth/snapshots/{snap_id}", headers=HEADERS)
    assert del_resp.status_code == 204

    get_resp = await client.get(f"/api/net-worth/snapshots/{snap_id}", headers=HEADERS)
    assert get_resp.status_code == 404


@pytest.mark.asyncio
async def test_invalid_api_key_rejected(client: AsyncClient):
    resp = await client.post(
        "/api/net-worth/snapshots",
        json=SNAPSHOT_PAYLOAD,
        headers={"X-API-Key": "wrong-key"},
    )
    assert resp.status_code == 401
