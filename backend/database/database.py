import logging
import time
import random
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
from config import settings

logger = logging.getLogger("database")


def _set_sqlite_pragmas(dbapi_connection, connection_record):
    """SQLite 连接创建时设置 PRAGMA（WAL 模式 + busy_timeout）"""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA busy_timeout=5000")
    cursor.execute("PRAGMA synchronous=NORMAL")
    cursor.close()


sync_engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if "sqlite" in settings.database_url else {},
    echo=settings.debug,
    pool_size=5,
    pool_recycle=3600,
    pool_pre_ping=True,
)

# 为 SQLite 引擎注册 PRAGMA 事件监听
if "sqlite" in settings.database_url:
    event.listen(sync_engine, "connect", _set_sqlite_pragmas)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """获取同步数据库会话"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """初始化数据库表结构。

    生产环境建议使用 Alembic 管理迁移：
        alembic upgrade head
    此处保留 create_all 作为开发/测试环境的 fallback。
    """
    import models.project
    import models.character
    import models.chapter
    import models.chapter_version
    import models.persistence
    import models.outline
    import models.timeline
    Base.metadata.create_all(bind=sync_engine)


def db_write_with_retry(db: Session, write_func, max_retries: int = 3, base_delay: float = 0.1):
    """带指数退避的数据库写重试辅助函数。

    Args:
        db: SQLAlchemy Session
        write_func: 执行写操作的 callable，接收 db session 作为参数
        max_retries: 最大重试次数（默认 3）
        base_delay: 基础延迟秒数（默认 0.1）

    Returns:
        write_func 的返回值

    Raises:
        最后一次重试的异常
    """
    last_exception = None
    for attempt in range(max_retries):
        try:
            result = write_func(db)
            db.commit()
            return result
        except Exception as e:
            db.rollback()
            last_exception = e
            if "database is locked" in str(e).lower() or "locked" in str(e).lower():
                delay = base_delay * (2 ** attempt) + random.uniform(0, 0.05)
                logger.warning(f"Database locked, retrying in {delay:.3f}s (attempt {attempt + 1}/{max_retries})")
                time.sleep(delay)
            else:
                raise
    raise last_exception
