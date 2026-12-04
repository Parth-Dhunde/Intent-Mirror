"""Application configuration.

IntentMirror stores nothing by default. Every setting here is either an
environment value or an in-memory option; no database connection is created
unless a future persistence module is explicitly added.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ProviderName = Literal["mock", "openai", "anthropic", "google"]


class Settings(BaseSettings):
    """Runtime settings, loaded from environment variables prefixed with INTENTMIRROR_."""

    model_config = SettingsConfigDict(
        env_prefix="INTENTMIRROR_",
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "IntentMirror API"
    app_version: str = "0.1.0"
    environment: Literal["development", "test", "production"] = "development"

    # LLM provider. `mock` is a deterministic heuristic provider that requires no key.
    llm_provider: ProviderName = "mock"
    llm_model: str | None = None
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)
    openai_api_key: str | None = None
    anthropic_api_key: str | None = None
    google_api_key: str | None = None

    # If a configured provider fails, fall back to the local heuristic instead of a 5xx.
    allow_heuristic_fallback: bool = True

    max_context_messages: int = 30
    max_message_characters: int = 5_000
    max_rewrite_attempts: int = 2
    max_simulated_personas: int = 6

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    log_level: str = "INFO"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_mock(self) -> bool:
        return self.llm_provider == "mock"


@lru_cache
def get_settings() -> Settings:
    """Return a cached settings instance. Tests should call `get_settings.cache_clear()`."""
    return Settings()
