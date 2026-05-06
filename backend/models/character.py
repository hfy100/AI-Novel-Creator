from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from database.database import Base


class Character(Base):
    """角色模型"""
    __tablename__ = "characters"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String(100), nullable=False)
    role = Column(String(50))
    basic_info = Column(JSON, default={})
    personality = Column(JSON, default={})
    background = Column(Text)
    motivation = Column(Text)
    goals = Column(JSON, default=[])
    speech_style = Column(Text)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)

    project = relationship("Project", back_populates="characters")
    dialogues = relationship("Dialogue", back_populates="character", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Character(id={self.id}, name={self.name})>"


class Dialogue(Base):
    """对话记录模型"""
    __tablename__ = "dialogues"

    id = Column(Integer, primary_key=True, index=True)
    character_id = Column(Integer, ForeignKey("characters.id"), nullable=False)
    content = Column(Text, nullable=False)
    situation = Column(Text)
    meta = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.now)

    character = relationship("Character", back_populates="dialogues")

    def __repr__(self):
        return f"<Dialogue(id={self.id}, character_id={self.character_id})>"
