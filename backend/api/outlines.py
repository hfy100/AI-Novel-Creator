from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
import logging

from database.database import get_db
from database import crud
from models.outline import Outline
from models.project import Project
from models.chapter import Chapter


router = APIRouter()


# ============================================================
# Pydantic Schemas
# ============================================================

class OutlineCreate(BaseModel):
    project_id: int
    title: str = Field(max_length=200)
    description: Optional[str] = None
    order: Optional[int] = None
    estimated_word_count: Optional[int] = 0

    model_config = ConfigDict(extra="ignore")


class OutlineUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    order: Optional[int] = None
    status: Optional[str] = None
    estimated_word_count: Optional[int] = None

    model_config = ConfigDict(extra="ignore")


class OutlineResponse(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str] = None
    order: int
    chapter_id: Optional[int] = None
    status: str
    estimated_word_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# CRUD Endpoints
# ============================================================

@router.get("/projects/{project_id}/outlines", response_model=List[OutlineResponse])
async def list_outlines(project_id: int, db: Session = Depends(get_db)):
    """获取项目大纲列表（按 order 排序）"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return crud.outline_crud.get_by_project(db, project_id)


@router.post("/outlines", response_model=OutlineResponse, status_code=status.HTTP_201_CREATED)
async def create_outline(outline: OutlineCreate, db: Session = Depends(get_db)):
    """创建大纲"""
    project = crud.project_crud.get(db, Project, outline.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    outline_data = outline.model_dump()
    if outline_data.get("order") is None:
        outline_data["order"] = crud.outline_crud.get_next_order(db, outline.project_id)

    return crud.outline_crud.create(db, Outline, outline_data)


@router.get("/outlines/{outline_id}", response_model=OutlineResponse)
async def get_outline(outline_id: int, db: Session = Depends(get_db)):
    """获取单个大纲"""
    outline = crud.outline_crud.get(db, Outline, outline_id)
    if not outline:
        raise HTTPException(status_code=404, detail="大纲不存在")
    return outline


@router.put("/outlines/{outline_id}", response_model=OutlineResponse)
async def update_outline(
    outline_id: int,
    outline: OutlineUpdate,
    db: Session = Depends(get_db)
):
    """更新大纲"""
    db_outline = crud.outline_crud.get(db, Outline, outline_id)
    if not db_outline:
        raise HTTPException(status_code=404, detail="大纲不存在")

    update_data = outline.model_dump(exclude_unset=True)
    return crud.outline_crud.update(db, Outline, outline_id, update_data)


@router.delete("/outlines/{outline_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_outline(outline_id: int, db: Session = Depends(get_db)):
    """删除大纲"""
    success = crud.outline_crud.delete(db, Outline, outline_id)
    if not success:
        raise HTTPException(status_code=404, detail="大纲不存在")
    return None


# ============================================================
# Convert & Reorder
# ============================================================

class ReorderItem(BaseModel):
    id: int
    order: int


class ReorderRequest(BaseModel):
    items: List[ReorderItem]


@router.post("/outlines/{outline_id}/convert")
async def convert_outline_to_chapter(
    outline_id: int,
    db: Session = Depends(get_db)
):
    """将大纲转化为章节"""
    db_outline = crud.outline_crud.get(db, Outline, outline_id)
    if not db_outline:
        raise HTTPException(status_code=404, detail="大纲不存在")

    if db_outline.status == "converted" and db_outline.chapter_id:
        raise HTTPException(status_code=400, detail="该大纲已转化为章节")

    next_order = crud.chapter_crud.get_next_order(db, db_outline.project_id)
    chapter_data = {
        "project_id": db_outline.project_id,
        "title": db_outline.title,
        "summary": db_outline.description or "",
        "outline": {},
        "order": next_order,
        "status": "draft",
    }
    db_chapter = crud.chapter_crud.create(db, Chapter, chapter_data)

    crud.outline_crud.update(db, Outline, outline_id, {
        "chapter_id": db_chapter.id,
        "status": "converted",
    })

    return {
        "status": "success",
        "chapter_id": db_chapter.id,
        "message": f"大纲已转化为章节 (ID: {db_chapter.id})",
    }


@router.put("/outlines/reorder")
async def reorder_outlines(
    request: ReorderRequest,
    db: Session = Depends(get_db)
):
    """批量更新大纲排序"""
    try:
        with db.begin_nested():
            for item in request.items:
                db_outline = crud.outline_crud.get(db, Outline, item.id)
                if db_outline:
                    crud.outline_crud.update(db, Outline, item.id, {"order": item.order})
        db.commit()
        return {"status": "success", "message": f"已更新 {len(request.items)} 个大纲的排序"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"大纲排序更新失败: {str(e)}")


# ============================================================
# Generate Outline (migrated from content.py)
# ============================================================

logger = logging.getLogger("outlines_api")


class NovelGenerateRequest(BaseModel):
    project_id: int
    target_word_count: int = 10000
    chapters_count: int = 5
    style: str = "文学性强的小说风格"

    model_config = ConfigDict(extra="ignore")


@router.post("/content/generate-outline")
async def generate_chapter_outline(
    request: NovelGenerateRequest,
    db: Session = Depends(get_db)
):
    """生成章节大纲（迁移自 content.py，URL 路径保持不变）"""
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        from models.character import Character
        from api.content import integration_agent

        characters = db.query(Character).filter(
            Character.project_id == request.project_id
        ).all()

        characters_data = []
        for char in characters:
            characters_data.append({
                "name": char.name,
                "role": char.role,
                "personality": char.personality or {},
                "background": char.background or "",
                "speech_style": char.speech_style or ""
            })

        world_setting = {}
        if project.world_setting:
            world_setting = project.world_setting if isinstance(project.world_setting, dict) else {}

        outline_result = await integration_agent.generate_chapter_outline(
            project_id=request.project_id,
            characters=characters_data,
            world_setting=world_setting
        )

        if outline_result.get("status") == "error":
            raise HTTPException(status_code=500, detail=outline_result.get("message", "大纲生成失败"))

        return {
            "status": "success",
            "outline": outline_result.get("outline", "{}"),
            "project_id": request.project_id,
            "chapters_count": request.chapters_count
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Outline generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"大纲生成失败: {str(e)}")
