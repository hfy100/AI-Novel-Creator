from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime
from database.database import get_db
from database import crud
from models.character import Character
from models.project import Project


router = APIRouter()


class CharacterBase(BaseModel):
    name: str
    role: Optional[str] = None
    basic_info: dict = {}
    personality: dict = {}
    background: Optional[str] = None
    motivation: Optional[str] = None
    speech_style: Optional[str] = None


class CharacterCreate(BaseModel):
    name: str = Field(max_length=100)
    role: Optional[str] = Field(default=None, max_length=50)
    basic_info: dict = {}
    personality: dict = {}
    background: Optional[str] = None
    motivation: Optional[str] = None
    speech_style: Optional[str] = None

    model_config = ConfigDict(extra="ignore")


class CharacterUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    basic_info: Optional[dict] = None
    personality: Optional[dict] = None
    background: Optional[str] = None
    motivation: Optional[str] = None
    speech_style: Optional[str] = None

    model_config = ConfigDict(extra="ignore")


class CharacterResponse(CharacterBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


@router.post("/projects/{project_id}/characters", response_model=CharacterResponse, status_code=status.HTTP_201_CREATED)
async def create_character(
    project_id: int,
    character: CharacterCreate,
    db: Session = Depends(get_db)
):
    """创建角色"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    character_data = character.model_dump()
    character_data["project_id"] = project_id
    return crud.character_crud.create(db, Character, character_data)


@router.get("/projects/{project_id}/characters")
async def list_characters(
    project_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db)
):
    """获取角色列表（分页）"""
    items = crud.character_crud.get_by_project(db, project_id, skip=skip, limit=limit)
    total = crud.character_crud.count_by_project(db, project_id)
    return {"items": items, "total": total}


@router.get("/projects/{project_id}/characters/{character_id}", response_model=CharacterResponse)
async def get_character(
    project_id: int,
    character_id: int,
    db: Session = Depends(get_db)
):
    """获取角色详情"""
    character = crud.character_crud.get(db, Character, character_id)
    if not character or character.project_id != project_id:
        raise HTTPException(status_code=404, detail="角色不存在")
    return character


@router.put("/projects/{project_id}/characters/{character_id}", response_model=CharacterResponse)
async def update_character(
    project_id: int,
    character_id: int,
    character: CharacterUpdate,
    db: Session = Depends(get_db)
):
    """更新角色"""
    db_character = crud.character_crud.get(db, Character, character_id)
    if not db_character or db_character.project_id != project_id:
        raise HTTPException(status_code=404, detail="角色不存在")

    update_data = character.model_dump(exclude_unset=True)
    return crud.character_crud.update(db, Character, character_id, update_data)


@router.delete("/projects/{project_id}/characters/{character_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_character(
    project_id: int,
    character_id: int,
    db: Session = Depends(get_db)
):
    """删除角色"""
    db_character = crud.character_crud.get(db, Character, character_id)
    if not db_character or db_character.project_id != project_id:
        raise HTTPException(status_code=404, detail="角色不存在")

    crud.character_crud.delete(db, Character, character_id)
    return None
