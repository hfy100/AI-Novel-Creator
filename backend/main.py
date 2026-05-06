from fastapi import FastAPI, Request, Depends, HTTPException, Security
from fastapi.security import APIKeyHeader
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from pydantic import ValidationError
from contextlib import asynccontextmanager
from sqlalchemy.orm import Session
import logging
import time
import os
from collections import defaultdict

from sqlalchemy import text
from config import settings
from database.database import init_db, get_db
from api import projects, characters, content, ai_generation, outlines
from api.export import router as export_router


logging.basicConfig(
    level=logging.INFO if getattr(settings, 'debug', False) else logging.WARNING,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

# ============================================================
# API Key 认证
# ============================================================
API_KEY_NAME = "X-API-Key"
api_key_header = APIKeyHeader(name=API_KEY_NAME, auto_error=False)

# 从环境变量读取允许的 API Keys（逗号分隔）
_valid_api_keys_str = os.environ.get("API_KEYS", "")
VALID_API_KEYS = set(k.strip() for k in _valid_api_keys_str.split(",") if k.strip())
API_AUTH_ENABLED = os.environ.get("API_AUTH_ENABLED", "false").lower() == "true"


async def verify_api_key(api_key: str = Security(api_key_header)):
    """验证 API Key（当 API_AUTH_ENABLED=true 时生效）"""
    if not API_AUTH_ENABLED:
        return True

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


# ============================================================
# Lifespan
# ============================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("启动应用...")
    if API_AUTH_ENABLED:
        logging.info(f"API 认证已启用，已配置 {len(VALID_API_KEYS)} 个有效 Key")
    else:
        logging.warning("API 认证未启用 — 所有端点无需认证即可访问")

    init_db()
    logging.info("数据库初始化完成")

    try:
        from database.database import SessionLocal
        from models.persistence import PersistedContext, PersistedMemory, PersistedHistory
        from models.chapter_version import ChapterVersion
        session = SessionLocal()
        try:
            from core.context_manager import ContextManager as CM
            from core.memory_manager import MemoryManager as MM
            from api.content import context_manager, memory_manager
            context_manager.load_from_db(session)
            memory_manager.load_from_db(session)
            context_manager.set_db_session(session)
            memory_manager.set_db_session(session)
            logging.info("Context/Memory loaded from DB and persistence enabled")
        except Exception as e:
            logging.warning(f"Failed to load persisted state: {e}")
    except Exception as e:
        logging.warning(f"DB persistence setup failed: {e}")

    yield
    logging.info("关闭应用...")


app = FastAPI(
    title=settings.app_name,
    description="多Agent协作小说创作平台 API",
    version="0.2.0",
    lifespan=lifespan,
)


# ============================================================
# CORS — 支持生产环境域名
# ============================================================
_cors_origins = ["http://localhost:5173", "http://localhost:3000"]
_extra_origins = os.environ.get("CORS_ORIGINS", "")
if _extra_origins:
    _cors_origins.extend(o.strip() for o in _extra_origins.split(",") if o.strip())

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# Rate Limit — 带导出端点独立限制
# ============================================================
class RateLimitMiddleware:
    def __init__(self, app, max_requests=60, window_seconds=60, export_max=10):
        self.app = app
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.export_max = export_max
        self._requests = defaultdict(list)
        self._export_requests = defaultdict(list)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        client = scope.get("client", ("unknown", 0))[0]
        path = scope.get("path", "")
        now = time.time()

        # 周期性清理过期IP条目，防止内存无限增长
        if not hasattr(self, '_cleanup_counter'):
            self._cleanup_counter = 0
        self._cleanup_counter += 1
        if self._cleanup_counter % 100 == 0:
            self._requests = defaultdict(list, {
                k: v for k, v in self._requests.items() if v
            })
            self._export_requests = defaultdict(list, {
                k: v for k, v in self._export_requests.items() if v
            })

        # 导出端点独立限流
        if path.startswith("/api/v1/export/"):
            self._export_requests[client] = [
                t for t in self._export_requests[client]
                if now - t < self.window_seconds
            ]
            if len(self._export_requests[client]) >= self.export_max:
                response = JSONResponse(
                    status_code=429,
                    content={"detail": "导出请求过于频繁，请稍后再试"}
                )
                await response(scope, receive, send)
                return
            self._export_requests[client].append(now)

        # 通用 API 限流
        elif path.startswith("/api/v1/") and not path.endswith(("/health", "/minimax")):
            self._requests[client] = [
                t for t in self._requests[client]
                if now - t < self.window_seconds
            ]
            if len(self._requests[client]) >= self.max_requests:
                response = JSONResponse(
                    status_code=429,
                    content={"detail": "请求过于频繁，请稍后再试"}
                )
                await response(scope, receive, send)
                return
            self._requests[client].append(now)

        await self.app(scope, receive, send)


app.add_middleware(RateLimitMiddleware, max_requests=60, window_seconds=60, export_max=10)


# ============================================================
# 错误处理 — 脱敏内部错误信息
# ============================================================
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    detail = exc.detail
    if not detail or detail == str(exc.detail) and not isinstance(exc.detail, str):
        status_messages = {
            400: "请求参数错误",
            401: "未授权访问",
            403: "禁止访问",
            404: "请求的资源不存在",
            405: "请求方法不允许",
            429: "请求过于频繁，请稍后再试",
            500: "服务器内部错误",
            502: "上游服务错误",
            503: "服务暂时不可用",
            504: "请求超时，请稍后重试或使用异步接口",
        }
        detail = status_messages.get(exc.status_code, f"请求错误 (HTTP {exc.status_code})")
    elif isinstance(detail, str) and detail in ["Method Not Allowed", "Not Found", "Forbidden", "Unauthorized"]:
        en_to_cn = {
            "Method Not Allowed": "请求方法不允许",
            "Not Found": "请求的资源不存在",
            "Forbidden": "禁止访问",
            "Unauthorized": "未授权访问",
        }
        detail = en_to_cn.get(detail, detail)

    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": detail}
    )


@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    errors = []
    for err in exc.errors():
        field = ".".join(str(loc) for loc in err.get("loc", []))
        msg = err.get("msg", "验证错误")
        if "string_too_long" in err.get("type", ""):
            max_len = err.get("ctx", {}).get("max_length", "?")
            msg = f"字段 {field} 超过最大长度限制({max_len}字符)"
        elif "string_type" in err.get("type", ""):
            msg = f"字段 {field} 必须为文本类型"
        elif "missing" in err.get("type", ""):
            msg = f"缺少必填字段: {field}"
        errors.append({"field": field, "message": msg})

    return JSONResponse(
        status_code=422,
        content={"detail": "输入数据验证失败", "errors": errors}
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    """捕获未处理异常 — 生产环境不暴露内部错误细节"""
    logging.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "服务器内部错误，请稍后重试"}
    )


# ============================================================
# 路由注册
# ============================================================
app.include_router(projects.router, prefix="/api/v1", tags=["项目管理"],
                   dependencies=[Depends(verify_api_key)])
app.include_router(characters.router, prefix="/api/v1", tags=["角色管理"],
                   dependencies=[Depends(verify_api_key)])
app.include_router(content.router, prefix="/api/v1", tags=["内容生成"],
                   dependencies=[Depends(verify_api_key)])
app.include_router(ai_generation.router, prefix="/api/v1", tags=["AI辅助生成"],
                   dependencies=[Depends(verify_api_key)])
app.include_router(export_router, prefix="/api/v1", tags=["导出"],
                   dependencies=[Depends(verify_api_key)])
app.include_router(outlines.router, prefix="/api/v1", tags=["大纲管理"],
                   dependencies=[Depends(verify_api_key)])


@app.get("/")
async def root():
    return {
        "message": "多Agent协作小说创作平台 API",
        "version": "0.2.0",
        "docs": "/docs",
        "auth_enabled": API_AUTH_ENABLED
    }


@app.get("/health")
async def health(db: Session = Depends(get_db)):
    # Lightweight health check — no AI API calls, just DB + config
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        pass

    api_configured = bool(os.environ.get("MINIMAX_API_KEY", ""))

    healthy = db_ok
    return JSONResponse(
        status_code=200 if healthy else 503,
        content={
            "status": "healthy" if healthy else "unhealthy",
            "api_configured": api_configured,
            "database": db_ok,
        },
    )
