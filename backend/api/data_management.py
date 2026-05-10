"""
数据管理API - 项目备份与恢复
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
import json
import io
from database.database import get_db
from models.project import Project
from models.character import Character
from models.chapter import Chapter
from models.outline import Outline
from models.timeline import TimelineEvent
import logging

logger = logging.getLogger("data_management")
router = APIRouter(prefix="/data", tags=["数据管理"])


class BackupMetadata(BaseModel):
    """备份元数据"""
    version: str = "1.0"
    created_at: str
    project_name: str
    project_id: int
    item_counts: Dict[str, int]


class BackupData(BaseModel):
    """备份数据结构"""
    metadata: BackupMetadata
    project: Dict[str, Any]
    characters: List[Dict[str, Any]]
    chapters: List[Dict[str, Any]]
    outlines: List[Dict[str, Any]]
    timeline_events: List[Dict[str, Any]]


def model_to_dict(model) -> Dict[str, Any]:
    """将SQLAlchemy模型转换为字典"""
    if model is None:
        return {}
    result = {}
    for column in model.__table__.columns:
        value = getattr(model, column.name)
        if isinstance(value, datetime):
            value = value.isoformat()
        result[column.name] = value
    return result


@router.get("/backup/all")
async def backup_all_projects(db: Session = Depends(get_db)):
    """
    导出所有项目备份
    
    将所有项目数据导出为一个JSON文件
    """
    projects = db.query(Project).all()
    
    all_backups = []
    for project in projects:
        project_id = project.id
        characters = db.query(Character).filter(Character.project_id == project_id).all()
        chapters = db.query(Chapter).filter(Chapter.project_id == project_id).order_by(Chapter.order).all()
        outlines = db.query(Outline).filter(Outline.project_id == project_id).order_by(Outline.order).all()
        timeline_events = db.query(TimelineEvent).filter(TimelineEvent.project_id == project_id).order_by(TimelineEvent.order).all()
        
        backup = {
            "metadata": {
                "version": "1.0",
                "created_at": datetime.now().isoformat(),
                "project_name": project.name,
                "project_id": project_id,
                "item_counts": {
                    "characters": len(characters),
                    "chapters": len(chapters),
                    "outlines": len(outlines),
                    "timeline_events": len(timeline_events)
                }
            },
            "project": model_to_dict(project),
            "characters": [model_to_dict(c) for c in characters],
            "chapters": [model_to_dict(c) for c in chapters],
            "outlines": [model_to_dict(o) for o in outlines],
            "timeline_events": [model_to_dict(e) for e in timeline_events]
        }
        all_backups.append(backup)
    
    result = {
        "version": "1.0",
        "exported_at": datetime.now().isoformat(),
        "total_projects": len(projects),
        "projects": all_backups
    }
    
    backup_json = json.dumps(result, indent=2, ensure_ascii=False)
    filename = f"all_projects_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    return StreamingResponse(
        io.BytesIO(backup_json.encode("utf-8")),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.get("/backup/project/{project_id}")
async def backup_project(project_id: int, db: Session = Depends(get_db)):
    """
    导出项目备份
    
    将项目的所有数据（项目信息、角色、章节、大纲、时间线）导出为JSON格式
    """
    # 获取项目
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 获取所有关联数据
    characters = db.query(Character).filter(Character.project_id == project_id).all()
    chapters = db.query(Chapter).filter(Chapter.project_id == project_id).order_by(Chapter.order).all()
    outlines = db.query(Outline).filter(Outline.project_id == project_id).order_by(Outline.order).all()
    timeline_events = db.query(TimelineEvent).filter(TimelineEvent.project_id == project_id).order_by(TimelineEvent.order).all()
    
    # 构建备份数据
    backup = BackupData(
        metadata=BackupMetadata(
            version="1.0",
            created_at=datetime.now().isoformat(),
            project_name=project.name,
            project_id=project_id,
            item_counts={
                "characters": len(characters),
                "chapters": len(chapters),
                "outlines": len(outlines),
                "timeline_events": len(timeline_events)
            }
        ),
        project=model_to_dict(project),
        characters=[model_to_dict(c) for c in characters],
        chapters=[model_to_dict(c) for c in chapters],
        outlines=[model_to_dict(o) for o in outlines],
        timeline_events=[model_to_dict(e) for e in timeline_events]
    )
    
    # 生成JSON
    backup_json = backup.model_dump_json(indent=2)
    
    # 返回文件
    filename = f"{project.name}_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    return StreamingResponse(
        io.BytesIO(backup_json.encode("utf-8")),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.post("/restore")
async def restore_project(
    request: Request,
    db: Session = Depends(get_db)
):
    """
    从备份文件恢复项目
    
    发送JSON备份数据，创建新项目并恢复所有数据
    """
    try:
        # 读取JSON body
        backup_data = await request.json()
        
        # 验证备份格式
        if 'metadata' not in backup_data or 'project' not in backup_data:
            raise HTTPException(status_code=400, detail="无效的备份文件格式")
        
        # 创建新项目（不使用原ID）
        project_data = backup_data['project'].copy()
        # 移除ID，让数据库自动生成新ID
        if 'id' in project_data:
            del project_data['id']
        if 'created_at' in project_data:
            del project_data['created_at']
        if 'updated_at' in project_data:
            del project_data['updated_at']
        
        # 添加恢复标记
        project_data['name'] = f"{project_data.get('name', '恢复的项目')} (恢复)"
        
        new_project = Project(**project_data)
        db.add(new_project)
        db.flush()  # 获取新ID
        
        new_project_id = new_project.id
        
        # 恢复角色
        for char_data in backup_data.get('characters', []):
            char_data = char_data.copy()
            if 'id' in char_data:
                del char_data['id']
            char_data['project_id'] = new_project_id
            if 'created_at' in char_data:
                del char_data['created_at']
            if 'updated_at' in char_data:
                del char_data['updated_at']
            new_char = Character(**char_data)
            db.add(new_char)
        
        # 恢复章节
        for chapter_data in backup_data.get('chapters', []):
            chapter_data = chapter_data.copy()
            if 'id' in chapter_data:
                del chapter_data['id']
            chapter_data['project_id'] = new_project_id
            if 'created_at' in chapter_data:
                del chapter_data['created_at']
            if 'updated_at' in chapter_data:
                del chapter_data['updated_at']
            new_chapter = Chapter(**chapter_data)
            db.add(new_chapter)
        
        # 恢复大纲
        for outline_data in backup_data.get('outlines', []):
            outline_data = outline_data.copy()
            if 'id' in outline_data:
                del outline_data['id']
            outline_data['project_id'] = new_project_id
            if 'created_at' in outline_data:
                del outline_data['created_at']
            if 'updated_at' in outline_data:
                del outline_data['updated_at']
            new_outline = Outline(**outline_data)
            db.add(new_outline)
        
        # 恢复时间线事件
        for event_data in backup_data.get('timeline_events', []):
            event_data = event_data.copy()
            if 'id' in event_data:
                del event_data['id']
            event_data['project_id'] = new_project_id
            if 'created_at' in event_data:
                del event_data['created_at']
            if 'updated_at' in event_data:
                del event_data['updated_at']
            new_event = TimelineEvent(**event_data)
            db.add(new_event)
        
        db.commit()
        
        return {
            "success": True,
            "message": "项目恢复成功",
            "project_id": new_project_id,
            "project_name": new_project.name,
            "restored_items": {
                "characters": len(backup_data.get('characters', [])),
                "chapters": len(backup_data.get('chapters', [])),
                "outlines": len(backup_data.get('outlines', [])),
                "timeline_events": len(backup_data.get('timeline_events', []))
            }
        }
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="无效的JSON文件")
    except Exception as e:
        db.rollback()
        logger.error(f"恢复项目失败: {str(e)}")
        raise HTTPException(status_code=500, detail=f"恢复失败: {str(e)}")
