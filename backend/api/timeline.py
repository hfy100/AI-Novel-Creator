from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime
import logging

from database.database import get_db
from database import crud
from models.timeline import TimelineEvent
from models.project import Project


router = APIRouter()

logger = logging.getLogger("timeline_api")


# ============================================================
# Pydantic Schemas
# ============================================================

class TimelineEventCreate(BaseModel):
    project_id: int
    title: str = Field(max_length=200)
    description: Optional[str] = None
    time_period: Optional[str] = None
    event_type: str = "plot"
    related_characters: List[str] = []
    order: Optional[int] = None

    model_config = ConfigDict(extra="ignore")


class TimelineEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    time_period: Optional[str] = None
    event_type: Optional[str] = None
    related_characters: Optional[List[str]] = None
    order: Optional[int] = None

    model_config = ConfigDict(extra="ignore")


class TimelineEventResponse(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str] = None
    time_period: Optional[str] = None
    event_type: str
    related_characters: List[str] = []
    order: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ReorderItem(BaseModel):
    id: int
    order: int


class ReorderRequest(BaseModel):
    items: List[ReorderItem]


# ============================================================
# CRUD Endpoints
# ============================================================

@router.get("/projects/{project_id}/timeline-events", response_model=List[TimelineEventResponse])
async def list_timeline_events(project_id: int, db: Session = Depends(get_db)):
    """获取项目的时间线事件列表"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return crud.timeline_crud.get_by_project(db, project_id)


@router.post("/projects/{project_id}/timeline-events", response_model=TimelineEventResponse, status_code=status.HTTP_201_CREATED)
async def create_timeline_event(
    project_id: int,
    event: TimelineEventCreate,
    db: Session = Depends(get_db)
):
    """创建时间线事件"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    event_data = event.model_dump()
    event_data["project_id"] = project_id
    if event_data.get("order") is None:
        event_data["order"] = crud.timeline_crud.get_next_order(db, project_id)

    return crud.timeline_crud.create(db, TimelineEvent, event_data)


@router.get("/timeline-events/{event_id}", response_model=TimelineEventResponse)
async def get_timeline_event(event_id: int, db: Session = Depends(get_db)):
    """获取单个时间线事件"""
    event = crud.timeline_crud.get(db, TimelineEvent, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="时间线事件不存在")
    return event


@router.put("/timeline-events/{event_id}", response_model=TimelineEventResponse)
async def update_timeline_event(
    event_id: int,
    event: TimelineEventUpdate,
    db: Session = Depends(get_db)
):
    """更新时间线事件"""
    db_event = crud.timeline_crud.get(db, TimelineEvent, event_id)
    if not db_event:
        raise HTTPException(status_code=404, detail="时间线事件不存在")

    update_data = event.model_dump(exclude_unset=True)
    return crud.timeline_crud.update(db, TimelineEvent, event_id, update_data)


@router.delete("/timeline-events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_timeline_event(event_id: int, db: Session = Depends(get_db)):
    """删除时间线事件"""
    success = crud.timeline_crud.delete(db, TimelineEvent, event_id)
    if not success:
        raise HTTPException(status_code=404, detail="时间线事件不存在")
    return None


@router.put("/projects/{project_id}/timeline-events/reorder")
async def reorder_timeline_events(
    project_id: int,
    request: ReorderRequest,
    db: Session = Depends(get_db)
):
    """批量更新时间线事件排序"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        with db.begin_nested():
            for item in request.items:
                db_event = crud.timeline_crud.get(db, TimelineEvent, item.id)
                if db_event and db_event.project_id == project_id:
                    crud.timeline_crud.update(db, TimelineEvent, item.id, {"order": item.order})
        db.commit()
        return {"status": "success", "message": f"已更新 {len(request.items)} 个时间线事件的排序"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"排序更新失败: {str(e)}")
