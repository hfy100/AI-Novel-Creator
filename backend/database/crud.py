from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from models.project import Project
from models.character import Character, Dialogue
from models.chapter import Chapter
from models.outline import Outline
from models.timeline import TimelineEvent


class CRUDBase:
    """基础CRUD类"""

    @staticmethod
    def create(db: Session, model, obj_in: dict):
        """创建对象"""
        db_obj = model(**obj_in)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    @staticmethod
    def get(db: Session, model, obj_id: int):
        """获取对象"""
        return db.query(model).filter(model.id == obj_id).first()

    @staticmethod
    def get_all(db: Session, model, skip: int = 0, limit: int = 100):
        """获取所有对象"""
        return db.query(model).offset(skip).limit(limit).all()

    @staticmethod
    def update(db: Session, model, obj_id: int, obj_in: dict):
        """更新对象"""
        db_obj = db.query(model).filter(model.id == obj_id).first()
        if not db_obj:
            return None
        for key, value in obj_in.items():
            setattr(db_obj, key, value)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    @staticmethod
    def delete(db: Session, model, obj_id: int):
        """删除对象"""
        db_obj = db.query(model).filter(model.id == obj_id).first()
        if db_obj:
            db.delete(db_obj)
            db.commit()
            return True
        return False


class CRUDProject(CRUDBase):
    """项目CRUD"""

    @staticmethod
    def get_by_name(db: Session, name: str) -> Optional[Project]:
        return db.query(Project).filter(Project.name == name).first()

    @staticmethod
    def get_multi_by_status(
        db: Session, status: str, skip: int = 0, limit: int = 100
    ) -> List[Project]:
        return db.query(Project).filter(Project.status == status).offset(skip).limit(limit).all()


class CRUDCharacter(CRUDBase):
    """角色CRUD"""

    @staticmethod
    def get_by_project(db: Session, project_id: int, skip: int = 0, limit: int = 100) -> List[Character]:
        return db.query(Character).filter(Character.project_id == project_id).offset(skip).limit(limit).all()

    @staticmethod
    def count_by_project(db: Session, project_id: int) -> int:
        return db.query(Character).filter(Character.project_id == project_id).count()

    @staticmethod
    def get_by_name(db: Session, project_id: int, name: str) -> Optional[Character]:
        return (
            db.query(Character)
            .filter(Character.project_id == project_id, Character.name == name)
            .first()
        )


class CRUDChapter(CRUDBase):
    """章节CRUD"""

    @staticmethod
    def get_by_project(db: Session, project_id: int, skip: int = 0, limit: int = 100) -> List[Chapter]:
        return (
            db.query(Chapter)
            .filter(Chapter.project_id == project_id)
            .order_by(Chapter.order)
            .offset(skip)
            .limit(limit)
            .all()
        )

    @staticmethod
    def count_by_project(db: Session, project_id: int) -> int:
        return db.query(Chapter).filter(Chapter.project_id == project_id).count()

    @staticmethod
    def get_next_order(db: Session, project_id: int) -> int:
        last_chapter = (
            db.query(Chapter)
            .filter(Chapter.project_id == project_id)
            .order_by(Chapter.order.desc())
            .first()
        )
        return (last_chapter.order + 1) if last_chapter else 1


class CRUDOutline(CRUDBase):
    """大纲CRUD"""

    @staticmethod
    def get_by_project(db: Session, project_id: int) -> List[Outline]:
        return (
            db.query(Outline)
            .filter(Outline.project_id == project_id)
            .order_by(Outline.order)
            .all()
        )

    @staticmethod
    def get_next_order(db: Session, project_id: int) -> int:
        last_outline = (
            db.query(Outline)
            .filter(Outline.project_id == project_id)
            .order_by(Outline.order.desc())
            .first()
        )
        return (last_outline.order + 1) if last_outline else 1


class CRUDTimelineEvent(CRUDBase):
    """时间线事件CRUD"""

    @staticmethod
    def get_by_project(db: Session, project_id: int) -> List[TimelineEvent]:
        return (
            db.query(TimelineEvent)
            .filter(TimelineEvent.project_id == project_id)
            .order_by(TimelineEvent.order)
            .all()
        )

    @staticmethod
    def get_next_order(db: Session, project_id: int) -> int:
        last_event = (
            db.query(TimelineEvent)
            .filter(TimelineEvent.project_id == project_id)
            .order_by(TimelineEvent.order.desc())
            .first()
        )
        return (last_event.order + 1) if last_event else 1


project_crud = CRUDProject()
character_crud = CRUDCharacter()
chapter_crud = CRUDChapter()
outline_crud = CRUDOutline()
timeline_crud = CRUDTimelineEvent()
