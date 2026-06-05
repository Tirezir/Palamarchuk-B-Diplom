from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://shooting_user:changeme@localhost:5432/shooting"
    SECRET_KEY: str = "change-this-to-a-random-secret-key-32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
