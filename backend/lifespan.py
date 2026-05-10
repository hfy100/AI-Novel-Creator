"""应用生命周期管理

处理启动初始化（DB、ContextManager、MemoryManager 加载）和
优雅关闭（MinimaxClient 连接池清理、TaskManager 定期清理）。
"""

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from auth import VALID_API_KEYS, _KNOWN_INSECURE_KEYS, _insecure_found
from database.database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """FastAPI lifespan：启动初始化 + 优雅关闭"""
    logging.info("启动应用...")
    logging.info(f"API 认证已启用，已配置 {len(VALID_API_KEYS)} 个有效 Key")

    # 安全检查：检测不安全默认 Key
    if _insecure_found:
        logging.warning(
            f"⚠️ 安全警告：检测到不安全的默认 API Key {_insecure_found}，"
            "请在生产环境前务必更换！"
        )

    init_db()
    logging.info("数据库初始化完成")

    # 从 DB 加载持久化状态（使用临时 session，加载完毕立即关闭）
    try:
        from database.database import SessionLocal
        load_session = SessionLocal()
        try:
            from api.content import context_manager, memory_manager
            context_manager.load_from_db(load_session)
            memory_manager.load_from_db(load_session)
            logging.info("Context/Memory loaded from DB and persistence enabled")
        finally:
            load_session.close()
            logging.info("DB load session closed")
    except Exception as e:
        logging.warning(f"Failed to load persisted state: {e}")

    # 启动 TaskManager 定期清理任务
    cleanup_task = None
    try:
        from core.task_manager import task_manager
        async def _periodic_cleanup():
            while True:
                await asyncio.sleep(300)
                try:
                    task_manager.cleanup_old_tasks()
                except Exception as e:
                    logging.warning(f"TaskManager cleanup error: {e}")
        cleanup_task = asyncio.create_task(_periodic_cleanup())
        logging.info("TaskManager periodic cleanup started (every 300s)")
    except Exception as e:
        logging.warning(f"Failed to start TaskManager cleanup: {e}")

    # 预初始化 Agent 编排器（加载 Agents，不调用 AI）
    try:
        from core.agent_orchestrator import get_agent_orchestrator
        get_agent_orchestrator()
        logging.info("AgentOrchestrator initialized")
    except Exception as e:
        logging.warning(f"Failed to initialize AgentOrchestrator: {e}")

    # 启动定时数据库备份任务（每24小时执行一次）
    backup_task = None
    try:
        from pathlib import Path

        BACKUP_DIR = Path("backups")
        BACKUP_DIR.mkdir(exist_ok=True)

        async def _periodic_backup():
            """每日自动备份数据库"""
            import shutil
            from datetime import datetime

            while True:
                await asyncio.sleep(86400)  # 24 hours
                try:
                    db_path = Path("novel_creator.db")
                    if db_path.exists():
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        backup_path = BACKUP_DIR / f"novel_creator_{timestamp}.db"
                        shutil.copy2(db_path, backup_path)

                        # 保留最近 7 个备份
                        backups = sorted(BACKUP_DIR.glob("novel_creator_*.db"))
                        for old_backup in backups[:-7]:
                            old_backup.unlink()

                        logging.info(f"Database backup created: {backup_path}")
                except Exception as e:
                    logging.warning(f"Database backup failed: {e}")

        backup_task = asyncio.create_task(_periodic_backup())
        logging.info("Database periodic backup started (every 24h, keep 7 backups)")
    except Exception as e:
        logging.warning(f"Failed to start periodic backup: {e}")

    yield

    logging.info("关闭应用...")

    # 停止定时数据库备份
    if backup_task:
        backup_task.cancel()
        try:
            await backup_task
        except asyncio.CancelledError:
            pass

    # 停止 TaskManager 定期清理
    if cleanup_task:
        cleanup_task.cancel()
        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass

    # 优雅关闭 MinimaxClient HTTP 连接池
    try:
        from core.minimax_client import get_minimax_client
        await get_minimax_client().close()
        logging.info("MinimaxClient 连接池已关闭")
    except Exception as e:
        logging.warning(f"关闭 MinimaxClient 时出错: {e}")
