from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/financial_dashboard"
    frontend_origin: str = "http://localhost:3000"
    api_key: str = "dev-key"
    default_user_id: str = "00000000-0000-0000-0000-000000000001"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
