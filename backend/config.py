from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    """应用配置管理"""
    app_name: str = "Multi-Agent Novel Creator"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000

    # Minimax API 配置
    minimax_api_key: Optional[str] = None
    minimax_api_base: str = "https://api.minimaxi.com/v1"
    minimax_model: str = "MiniMax-M2.7"
    minimax_timeout: int = 120

    # 日志配置
    log_level: str = "INFO"

    # 数据库配置
    database_url: str = "sqlite:///./novel_creator.db"

    # 前端配置
    vite_api_base_url: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore"
    )


settings = Settings()
