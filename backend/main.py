"""多Agent协作小说创作平台 — FastAPI 主应用入口

模块化架构（2026-05-10 重构）：
- auth.py          — API Key 认证
- lifespan.py      — 应用生命周期
- middleware/       — Security / Logging / RateLimit / BodySizeLimit
- error_handlers.py — 统一错误处理
- api/             — 业务路由
"""

import os
import logging

from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import text

from config import settings
from database.database import get_db
from auth import verify_api_key
from lifespan import lifespan
from middleware import (
    SecurityHeadersMiddleware,
    RequestLoggingMiddleware,
    RateLimitMiddleware,
    RequestBodySizeLimitMiddleware,
)
from error_handlers import register_error_handlers

# ---- 业务路由 ----
from api import projects, characters, content, ai_generation, outlines, timeline
from api.export import router as export_router
from api.data_management import router as data_management_router


# ---- 日志 ----
# 日志级别：优先使用 LOG_LEVEL 配置；debug=True 且无显式配置时降为 DEBUG
_log_level_str = getattr(settings, 'log_level', 'INFO').upper()
if getattr(settings, 'debug', False) and not hasattr(settings, 'log_level'):
    _log_level_str = 'DEBUG'
logging.basicConfig(
    level=getattr(logging, _log_level_str, logging.INFO),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)


# ============================================================
# App 创建
# ============================================================
app = FastAPI(
    title=settings.app_name,
    description="多Agent协作小说创作平台 API",
    version="0.2.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
)


# ============================================================
# CORS
# ============================================================
_cors_origins = ["http://localhost:5173", "http://localhost:3000"]
_extra_origins = os.environ.get("CORS_ORIGINS", "")
if _extra_origins:
    _cors_origins.extend(o.strip() for o in _extra_origins.split(",") if o.strip())

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
)


# ============================================================
# 中间件注册（按优先级顺序）
# ============================================================
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(RateLimitMiddleware, max_requests=60, window_seconds=60, export_max=10)
app.add_middleware(RequestBodySizeLimitMiddleware)

# 错误处理器
register_error_handlers(app)


# ============================================================
# 路由注册
# ============================================================
_deps = [Depends(verify_api_key)]

app.include_router(projects.router,           prefix="/api/v1", tags=["项目管理"],     dependencies=_deps)
app.include_router(characters.router,         prefix="/api/v1", tags=["角色管理"],     dependencies=_deps)
app.include_router(content.router,            prefix="/api/v1", tags=["内容生成"],     dependencies=_deps)
app.include_router(ai_generation.router,      prefix="/api/v1", tags=["AI辅助生成"],   dependencies=_deps)
app.include_router(export_router,             prefix="/api/v1", tags=["导出"],         dependencies=_deps)
app.include_router(outlines.router,           prefix="/api/v1", tags=["大纲管理"],     dependencies=_deps)
app.include_router(timeline.router,           prefix="/api/v1", tags=["时间线管理"],   dependencies=_deps)
app.include_router(data_management_router,    prefix="/api/v1", tags=["数据管理"],     dependencies=_deps)


# ============================================================
# 基础端点
# ============================================================
@app.get("/")
async def root():
    return {
        "message": "多Agent协作小说创作平台 API",
        "version": "0.2.0",
    }


@app.get("/health")
async def health(db: Session = Depends(get_db)):
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        pass

    healthy = db_ok
    return JSONResponse(
        status_code=200 if healthy else 503,
        content={"status": "healthy" if healthy else "unhealthy"},
    )


@app.get("/metrics")
async def metrics():
    """Prometheus metrics 端点"""
    from prometheus_client import generate_latest, REGISTRY
    return Response(generate_latest(REGISTRY), media_type="text/plain")
