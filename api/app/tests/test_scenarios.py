"""Integration tests for /api/tools/{slug}/scenarios."""
import pytest
from httpx import AsyncClient

HEADERS = {"X-API-Key": "dev-key"}

CF_PAYLOAD = {
    "currentAge": 30,
    "currentPortfolio": 50000,
    "monthlyContrib": 1000,
    "nominalRate": 7,
    "inflationRate": 3,
    "swr": 4,
    "goalMode": "expenses",
    "annualExpenses": 60000,
    "retirementTarget": 1500000,
    "retAge1": 55,
    "retAge2": 60,
    "retAge3": 65,
}


@pytest.mark.asyncio
async def test_upsert_creates_scenario(client: AsyncClient):
    resp = await client.post(
        "/api/tools/coast-fire/scenarios",
        json={"name": "default", "payload": CF_PAYLOAD},
        headers=HEADERS,
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["name"] == "default"
    assert body["tool_slug"] == "coast-fire"
    assert body["payload"]["currentAge"] == 30


@pytest.mark.asyncio
async def test_upsert_same_name_updates(client: AsyncClient):
    await client.post(
        "/api/tools/coast-fire/scenarios",
        json={"name": "default", "payload": CF_PAYLOAD},
        headers=HEADERS,
    )
    updated = {**CF_PAYLOAD, "currentPortfolio": 99999}
    resp = await client.post(
        "/api/tools/coast-fire/scenarios",
        json={"name": "default", "payload": updated},
        headers=HEADERS,
    )
    assert resp.status_code == 201
    assert resp.json()["payload"]["currentPortfolio"] == 99999

    list_resp = await client.get("/api/tools/coast-fire/scenarios", headers=HEADERS)
    rows = [r for r in list_resp.json() if r["name"] == "default"]
    assert len(rows) == 1


@pytest.mark.asyncio
async def test_get_by_name(client: AsyncClient):
    await client.post(
        "/api/tools/coast-fire/scenarios",
        json={"name": "default", "payload": CF_PAYLOAD},
        headers=HEADERS,
    )
    resp = await client.get("/api/tools/coast-fire/scenarios/default", headers=HEADERS)
    assert resp.status_code == 200
    assert resp.json()["payload"]["swr"] == 4


@pytest.mark.asyncio
async def test_get_not_found(client: AsyncClient):
    resp = await client.get("/api/tools/coast-fire/scenarios/nonexistent", headers=HEADERS)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_invalid_slug(client: AsyncClient):
    resp = await client.get("/api/tools/made-up-tool/scenarios", headers=HEADERS)
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_put_updates_payload(client: AsyncClient):
    await client.post(
        "/api/tools/budget/scenarios",
        json={"name": "default", "payload": {"annualGross": 100000}},
        headers=HEADERS,
    )
    resp = await client.put(
        "/api/tools/budget/scenarios/default",
        json={"payload": {"annualGross": 120000}},
        headers=HEADERS,
    )
    assert resp.status_code == 200
    assert resp.json()["payload"]["annualGross"] == 120000


@pytest.mark.asyncio
async def test_delete_removes_scenario(client: AsyncClient):
    await client.post(
        "/api/tools/debt-payoff/scenarios",
        json={"name": "default", "payload": {"debts": []}},
        headers=HEADERS,
    )
    del_resp = await client.delete("/api/tools/debt-payoff/scenarios/default", headers=HEADERS)
    assert del_resp.status_code == 204
    get_resp = await client.get("/api/tools/debt-payoff/scenarios/default", headers=HEADERS)
    assert get_resp.status_code == 404


@pytest.mark.asyncio
async def test_multiple_tools_isolated(client: AsyncClient):
    for slug in ["coast-fire", "budget", "debt-payoff"]:
        await client.post(
            f"/api/tools/{slug}/scenarios",
            json={"name": "default", "payload": {"slug": slug}},
            headers=HEADERS,
        )
    cf = await client.get("/api/tools/coast-fire/scenarios/default", headers=HEADERS)
    assert cf.json()["payload"]["slug"] == "coast-fire"
    bg = await client.get("/api/tools/budget/scenarios/default", headers=HEADERS)
    assert bg.json()["payload"]["slug"] == "budget"
