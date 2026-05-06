from sqlalchemy import Column, Integer, String, Text, DateTime, JSON
from datetime import datetime
from database.database import Base


class PersistedContext(Base):
    __tablename__ = "persisted_contexts"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), unique=True, nullable=False, index=True)
    world_state = Column(JSON, default={})
    character_states = Column(JSON, default={})
    story_state = Column(JSON, default={})
    extra_data = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class PersistedMemory(Base):
    __tablename__ = "persisted_memories"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), nullable=False, index=True)
    content = Column(Text, nullable=False)
    memory_type = Column(String(50), default="general")
    extra_data = Column(JSON, default={})
    character_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.now)


class PersistedHistory(Base):
    __tablename__ = "persisted_histories"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(50), nullable=False, index=True)
    content = Column(Text, nullable=False)
    content_type = Column(String(50), default="general")
    extra_data = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.now)
