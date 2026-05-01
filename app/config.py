from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    database_url: str = "postgresql+asyncpg://edubot:edubot_secret@localhost:5432/edubot"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # LLM
    openai_api_key: str = ""
    google_api_key: str = ""
    llm_provider: str = "gemini"
    llm_model: str = "gemini-2.0-flash"
    llm_fallback_provider: str = "openai"
    llm_fallback_model: str = "gpt-4o-mini"

    # Embedding
    embedding_provider: str = "gemini"
    embedding_model: str = "models/text-embedding-004"

    # Limits
    default_daily_token_limit: int = 50_000

    # App
    app_env: str = "development"
    secret_key: str = "change-me-in-production"


settings = Settings()
