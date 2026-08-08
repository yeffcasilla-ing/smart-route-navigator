import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Santo Domingo GPS Navigation System API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "DEVELOPMENT")
    
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev_secret_key_change_in_production_32bytes_min")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # DB URL: SQLite by default for zero-cost dev, PostgreSQL for production
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./dev_navigation.db")
    
    GOOGLE_MAPS_API_KEY: str = os.getenv("GOOGLE_MAPS_API_KEY", "")
    
    # Santo Domingo default bounds/center
    SD_LATITUDE: float = 18.4861
    SD_LONGITUDE: float = -69.9312

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
