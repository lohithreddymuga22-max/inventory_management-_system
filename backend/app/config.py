from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "BUILDFlow AI"
    DATABASE_URL: str = "sqlite:///./buildflow_demo.db"
    JWT_SECRET_KEY: str = "change-this-in-production-buildflow-secret"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    SYNTHETIC_DATA_BANNER: str = "SYNTHETIC DEMONSTRATION DATA — NOT REAL COMPANY TRANSACTIONS"

    class Config:
        env_file = ".env"


settings = Settings()
