from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from database.database import Base


class Outline(Base):
    __tablename__ = "outlines"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    order = Column(Integer, default=0)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    status = Column(String(20), default="pending")
    estimated_word_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # 使用 back_populates 与 Project.outlines 配合
    project = relationship("Project", back_populates="outlines")

    def __repr__(self):
        return f"<Outline(id={self.id}, title={self.title})>"
