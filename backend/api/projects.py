from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, field_validator, Field
from typing import List, Optional
from datetime import datetime
from database.database import get_db
from database import crud
from models.project import Project


router = APIRouter()


class ProjectBase(BaseModel):
    name: str
    genre: Optional[str] = None
    theme: Optional[str] = None
    description: Optional[str] = None
    world_setting: dict = {}
    initial_concept: Optional[str] = None


class ProjectCreate(BaseModel):
    name: str = Field(max_length=200, strict=True)
    genre: Optional[str] = Field(default=None, max_length=50)
    theme: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None
    world_setting: dict = {}
    initial_concept: Optional[str] = None

    model_config = ConfigDict(extra="ignore")

    @field_validator('name')
    @classmethod
    def name_must_not_be_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('项目名称不能为空')
        return v.strip()


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    genre: Optional[str] = None
    theme: Optional[str] = None
    description: Optional[str] = None
    world_setting: Optional[dict] = None
    initial_concept: Optional[str] = None
    status: Optional[str] = None

    model_config = ConfigDict(extra="ignore")


class ProjectResponse(ProjectBase):
    id: int
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int


@router.post("/projects", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(project: ProjectCreate, db: Session = Depends(get_db)):
    """创建项目"""
    db_project = crud.project_crud.get_by_name(db, name=project.name)
    if db_project:
        raise HTTPException(status_code=400, detail="项目名称已存在")

    return crud.project_crud.create(db, Project, project.model_dump())


@router.get("/projects", response_model=ProjectListResponse)
async def list_projects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """获取项目列表"""
    projects = crud.project_crud.get_all(db, Project, skip=skip, limit=limit)
    total = db.query(Project).count()
    return {"items": projects, "total": total}


@router.get("/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: int, db: Session = Depends(get_db)):
    """获取项目详情"""
    project = crud.project_crud.get(db, Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: int,
    project: ProjectUpdate,
    db: Session = Depends(get_db)
):
    """更新项目"""
    db_project = crud.project_crud.get(db, Project, project_id)
    if not db_project:
        raise HTTPException(status_code=404, detail="项目不存在")

    update_data = project.model_dump(exclude_unset=True)
    return crud.project_crud.update(db, Project, project_id, update_data)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: int, db: Session = Depends(get_db)):
    """删除项目"""
    success = crud.project_crud.delete(db, Project, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="项目不存在")
    return None
