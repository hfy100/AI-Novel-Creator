"""测试基础设施配置 — conftest.py

提供共享 fixtures：
- db: 内存 SQLite 数据库会话（每次测试重置）
- client: FastAPI TestClient（带数据库注入）
- sample_project / sample_character / sample_chapter: 测试数据

数据库注入策略：
  同时使用 dependency_overrides 和模块级 monkey-patch，
  确保所有数据库访问（Depends 和直接 SessionLocal()）都指向测试 DB。
"""
import sys
import os

# 确保唯一的 backend 路径
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

# 启用测试模式：API_KEYS 为测试 Key
os.environ["API_KEYS"] = "test-api-key"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from contextlib import asynccontextmanager

# 先导入所有模型，确保它们注册到 Base.metadata
from database.database import Base, get_db, SessionLocal as _OriginalSessionLocal
from models.project import Project
from models.character import Character, Dialogue
from models.chapter import Chapter
from models.chapter_version import ChapterVersion
from models.outline import Outline
from models.persistence import PersistedContext, PersistedMemory, PersistedHistory


# ============================================================
# 内存测试数据库（单一 engine 实例）
# ============================================================
TEST_DATABASE_URL = "sqlite:///:memory:"

_test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool  # SQLite 内存数据库必须用 StaticPool，否则每个连接看到不同的数据库
)
_TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_test_engine)


@pytest.fixture(scope="function")
def db():
    """每个测试函数独立的数据库会话"""
    import database.database as db_mod

    # 在测试 engine 上创建所有表
    Base.metadata.create_all(bind=_test_engine)

    session = _TestSessionLocal()

    # 同时 monkey-patch SessionLocal，确保直接 SessionLocal() 调用也用测试 DB
    _original_sl = db_mod.SessionLocal
    db_mod.SessionLocal = _TestSessionLocal

    try:
        yield session
    finally:
        db_mod.SessionLocal = _original_sl
        session.close()
        Base.metadata.drop_all(bind=_test_engine)


@pytest.fixture(scope="function")
def client(db):
    """FastAPI 测试客户端（注入测试数据库）

    策略：dependency_overrides + SessionLocal monkey-patch 双保险，
    确保无论端点内部如何获取 session，都使用测试 DB。
    """
    import database.database as db_mod
    from main import app

    def override_get_db():
        try:
            yield db
        finally:
            pass

    # 禁用 lifespan（避免 init_db 等副作用）
    @asynccontextmanager
    async def noop_lifespan(app):
        yield

    app.router.lifespan_context = noop_lifespan
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app, headers={"X-API-Key": "test-api-key"}) as c:
            yield c
    finally:
        app.dependency_overrides.clear()


# ============================================================
# 测试数据工厂
# ============================================================
@pytest.fixture
def sample_project(db):
    """创建示例项目"""
    project = Project(
        name="测试小说",
        genre="fantasy",
        theme="冒险",
        description="一部测试用的奇幻小说",
        status="draft"
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@pytest.fixture
def sample_character(db, sample_project):
    """创建示例角色"""
    character = Character(
        project_id=sample_project.id,
        name="张三",
        role="protagonist",
        basic_info={"age": 25, "gender": "男"},
        personality={"traits": ["勇敢", "善良"]},
        background="来自小村庄的冒险者",
        motivation="寻找失落的宝藏",
        speech_style="直率豪爽"
    )
    db.add(character)
    db.commit()
    db.refresh(character)
    return character


@pytest.fixture
def sample_chapter(db, sample_project):
    """创建示例章节"""
    chapter = Chapter(
        project_id=sample_project.id,
        title="第一章 初出茅庐",
        content="张三站在村口，望着远方的山脉...",
        summary="主角出发冒险",
        order=1,
        word_count=100,
        status="draft"
    )
    db.add(chapter)
    db.commit()
    db.refresh(chapter)
    return chapter
