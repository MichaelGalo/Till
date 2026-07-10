from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers.scenarios import router as scenarios_router
from app.routers.snapshots import router as snapshots_router


def create_app() -> FastAPI:
    app = FastAPI(title="Financial Dashboard API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/healthz", tags=["health"])
    async def health() -> dict:
        return {"status": "ok"}

    app.include_router(snapshots_router)
    app.include_router(scenarios_router)

    return app


app = create_app()
