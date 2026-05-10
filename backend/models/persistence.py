from sqlalchemy import Column, Integer, String, Text, DateTime, JSON
from datetime import datetime
from database.database import Base


class PersistedContext(Base):
    __tablename__ = "persisted_contexts"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), unique=True, nullable=False, index=True)
    world_state = Column(JSON, default=dict)
    character_states = Column(JSON, default=dict)
    story_state = Column(JSON, default=dict)
    extra_data = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PersistedMemory(Base):
    __tablename__ = "persisted_memories"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), nullable=False, index=True)
    content = Column(Text, nullable=False)
    memory_type = Column(String(50), default="general")
    extra_data = Column(JSON, default=dict)
    character_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class PersistedHistory(Base):
    __tablename__ = "persisted_histories"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), nullable=False, index=True)
    content = Column(Text, nullable=False)
    content_type = Column(String(50), default="general")
    extra_data = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)


class TaskResult(Base):
    """任务结果持久化表 - 支持任务状态重启恢复"""
    __tablename__ = "task_results"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String(50), unique=True, nullable=False, index=True)
    task_type = Column(String(50), nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    progress = Column(Integer, default=0)
    result = Column(JSON, default=dict)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
