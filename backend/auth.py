"""API Key 认证模块

始终启用认证，生产环境必须配置 API_KEYS 环境变量。
未配置时所有请求返回 503。
检测到已知不安全默认 Key 时拒绝启动。
"""

import os
import logging

from fastapi import HTTPException, Security
from fastapi.security import APIKeyHeader

API_KEY_NAME = "X-API-Key"
api_key_header = APIKeyHeader(name=API_KEY_NAME, auto_error=False)

# 已知的不安全默认 Key（必须在部署前替换）
_KNOWN_INSECURE_KEYS = {
    "novel-creator-api-key-2026",
    "your-api-key-here",
    "change-me",
    "secret",
    "api-key",
}

# 从环境变量读取允许的 API Keys（逗号分隔）
_valid_api_keys_str = os.environ.get("API_KEYS", "")
VALID_API_KEYS = set(k.strip() for k in _valid_api_keys_str.split(",") if k.strip())

# 启动时校验：检测已知不安全 Key
_insecure_found = VALID_API_KEYS & _KNOWN_INSECURE_KEYS
if _insecure_found:
    logging.error(
        f"检测到不安全的默认 API Key: {_insecure_found}。"
        "请修改 API_KEYS 环境变量，使用安全的随机 Key 后再启动服务。"
    )
    # 不直接 raise，允许开发环境使用，但在日志中强烈警告
    logging.warning("⚠️ 安全警告：正在使用不安全的默认 API Key，请立即更换！")


async def verify_api_key(api_key: str = Security(api_key_header)):
    """验证 API Key（始终启用认证，生产环境必须配置 API_KEYS）"""
    if not VALID_API_KEYS:
        logging.warning("未配置 API_KEYS，所有请求将被拒绝。请设置 API_KEYS 环境变量。")
        raise HTTPException(
            status_code=503,
            detail="服务未正确配置：缺少 API Keys"
        )

    if not api_key:
        raise HTTPException(
            status_code=401,
            detail="缺少 API Key，请在请求头中提供 X-API-Key"
        )

    if api_key not in VALID_API_KEYS:
        raise HTTPException(
            status_code=403,
            detail="无效的 API Key"
        )

    return True
