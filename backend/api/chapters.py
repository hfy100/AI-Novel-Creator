from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Dict, Any
import logging

from database.database import get_db
from database import crud
from models.chapter import Chapter
from models.chapter_version import ChapterVersion
from models.project import Project

logger = logging.getLogger("chapters_api")

router = APIRouter()


# ============================================================
# Pydantic Schemas
# ============================================================

class ChapterBase(BaseModel):
    title: str
    summary: Optional[str] = None
    outline: Optional[Dict[str, Any]] = None  # BC-03: 修复可变默认值


class ChapterCreate(BaseModel):
    project_id: int
    title: str = Field(max_length=200)
    summary: Optional[str] = None
    outline: Optional[Dict[str, Any]] = None  # BC-03: 修复可变默认值


class ChapterUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    outline: Optional[dict] = None
    content: Optional[str] = None
    word_count: Optional[int] = None
    status: Optional[str] = None

    model_config = ConfigDict(extra="ignore")


class ChapterResponse(ChapterBase):
    id: int
    project_id: int
    content: Optional[str] = None
    order: int
    word_count: int
    status: str

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# Endpoints
# ============================================================

@router.post("/chapters", response_model=ChapterResponse, status_code=status.HTTP_201_CREATED)
async def create_chapter(chapter: ChapterCreate, db: Session = Depends(get_db)):
    project = crud.project_crud.get(db, Project, chapter.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    next_order = crud.chapter_crud.get_next_order(db, chapter.project_id)
    chapter_data = chapter.model_dump()
    chapter_data["order"] = next_order

    return crud.chapter_crud.create(db, Chapter, chapter_data)


@router.get("/projects/{project_id}/chapters")
async def list_chapters(
    project_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    items = crud.chapter_crud.get_by_project(db, project_id, skip=skip, limit=limit)
    total = crud.chapter_crud.count_by_project(db, project_id)
    return {"items": items, "total": total}


@router.get("/chapters/{chapter_id}", response_model=ChapterResponse)
async def get_chapter(chapter_id: int, db: Session = Depends(get_db)):
    chapter = crud.chapter_crud.get(db, Chapter, chapter_id)
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")
    return chapter


@router.put("/chapters/{chapter_id}", response_model=ChapterResponse)
async def update_chapter(
    chapter_id: int,
    chapter: ChapterUpdate,
    db: Session = Depends(get_db)
):
    db_chapter = crud.chapter_crud.get(db, Chapter, chapter_id)
    if not db_chapter:
        raise HTTPException(status_code=404, detail="章节不存在")

    update_data = chapter.model_dump(exclude_unset=True)
    if "content" in update_data and update_data["content"] is not None:
        update_data["word_count"] = len(update_data["content"])

    # 无论旧内容是否存在，只要内容发生改变就创建快照
    if "content" in update_data and update_data["content"] is not None:
        latest_version = db.query(ChapterVersion).filter(
            ChapterVersion.chapter_id == chapter_id
        ).order_by(ChapterVersion.version_number.desc()).first()
        next_version = (latest_version.version_number + 1) if latest_version else 1
        version = ChapterVersion(
            chapter_id=chapter_id,
            version_number=next_version,
            title=db_chapter.title,
            content=db_chapter.content or "",
            word_count=db_chapter.word_count or 0
        )
        db.add(version)

    return crud.chapter_crud.update(db, Chapter, chapter_id, update_data)


@router.delete("/chapters/{chapter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_chapter(chapter_id: int, db: Session = Depends(get_db)):
    success = crud.chapter_crud.delete(db, Chapter, chapter_id)
    if not success:
        raise HTTPException(status_code=404, detail="章节不存在")
    return None


# ============================================================
# Version Management
# ============================================================

@router.get("/chapters/{chapter_id}/versions")
async def get_chapter_versions(chapter_id: int, db: Session = Depends(get_db)):
    chapter = crud.chapter_crud.get(db, Chapter, chapter_id)
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")
    versions = db.query(ChapterVersion).filter(
        ChapterVersion.chapter_id == chapter_id
    ).order_by(ChapterVersion.version_number.desc()).all()
    return {
        "chapter_id": chapter_id,
        "current_title": chapter.title,
        "current_word_count": chapter.word_count,
        "versions": [
            {
                "id": v.id,
                "version_number": v.version_number,
                "title": v.title,
                "word_count": v.word_count,
                "created_at": v.created_at.isoformat() if v.created_at else None
            }
            for v in versions
        ],
        "total_versions": len(versions)
    }


@router.get("/chapters/{chapter_id}/versions/{version_id}")
async def get_chapter_version(
    chapter_id: int,
    version_id: int,
    db: Session = Depends(get_db)
):
    version = db.query(ChapterVersion).filter(
        ChapterVersion.chapter_id == chapter_id,
        ChapterVersion.id == version_id
    ).first()
    if not version:
        raise HTTPException(status_code=404, detail="版本不存在")
    return {
        "id": version.id,
        "chapter_id": version.chapter_id,
        "version_number": version.version_number,
        "title": version.title,
        "content": version.content,
        "word_count": version.word_count,
        "created_at": version.created_at.isoformat() if version.created_at else None
    }


@router.post("/chapters/{chapter_id}/restore/{version_id}")
async def restore_chapter_version(
    chapter_id: int,
    version_id: int,
    db: Session = Depends(get_db)
):
    chapter = crud.chapter_crud.get(db, Chapter, chapter_id)
    if not chapter:
        raise HTTPException(status_code=404, detail="章节不存在")
    version = db.query(ChapterVersion).filter(
        ChapterVersion.chapter_id == chapter_id,
        ChapterVersion.id == version_id
    ).first()
    if not version:
        raise HTTPException(status_code=404, detail="版本不存在")

    if chapter.content:
        latest_v = db.query(ChapterVersion).filter(
            ChapterVersion.chapter_id == chapter_id
        ).order_by(ChapterVersion.version_number.desc()).first()
        next_v = (latest_v.version_number + 1) if latest_v else 1
        backup = ChapterVersion(
            chapter_id=chapter_id,
            version_number=next_v,
            title=chapter.title,
            content=chapter.content,
            word_count=chapter.word_count or 0
        )
        db.add(backup)

    update_data = {
        "title": version.title,
        "content": version.content,
        "word_count": version.word_count
    }
    updated = crud.chapter_crud.update(db, Chapter, chapter_id, update_data)
    return {"status": "success", "message": f"已恢复到版本 {version.version_number}", "chapter": {
        "id": updated.id, "title": updated.title, "word_count": updated.word_count
    }}
