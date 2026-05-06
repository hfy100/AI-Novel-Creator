"""Content API 路由聚合 — 将子模块路由统一注册。

所有子模块共享同一 prefix="/api/v1"，URL 路径与拆分前完全一致。
"""
from fastapi import APIRouter

# Re-export singletons so other modules that do
#   `from api.content import context_manager, memory_manager, minimax_client, integration_agent`
# still work.
from api.content_generation import (
    minimax_client,
    context_manager,
    memory_manager,
    writer_agent,
    integration_agent,
)  # noqa: F401

from api.chapters import router as chapters_router
from api.content_generation import router as generation_router
from api.content_edit import router as edit_router
from api.content_quality import router as quality_router

router = APIRouter()

router.include_router(chapters_router)
router.include_router(generation_router)
router.include_router(edit_router)
router.include_router(quality_router)
