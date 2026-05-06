from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from database.database import get_db, SessionLocal
from database import crud
from models.project import Project
from models.character import Character
from core.minimax_client import MinimaxClient, MinimaxAPIError
from core.task_manager import task_manager, TaskStatus
from core.prompts import (
    WORLDBUILDING_SYSTEM, WORLDBUILDING_USER,
    CHARACTER_SYSTEM, CHARACTER_USER
)
from api.content import context_manager, memory_manager
import asyncio
import logging
import time

router = APIRouter()

logger = logging.getLogger("ai_generation_api")

minimax_client = MinimaxClient()

AI_TIMEOUT = 180
AI_MAX_RETRIES = 3


class WorldbuildingGenerateRequest(BaseModel):
    project_id: int
    concept: str = "默认世界概念"
    genre: str = "fantasy"
    themes: List[str] = []

    model_config = ConfigDict(extra="ignore")


class CharacterGenerateRequest(BaseModel):
    project_id: int
    role: str = "主角"
    story_context: str = ""
    genre: str = "fantasy"

    model_config = ConfigDict(extra="ignore")


class CharacterDialogueRequest(BaseModel):
    project_id: int
    character_id: int
    situation: str
    other_character_ids: List[int] = []

    model_config = ConfigDict(extra="ignore")


class TaskResponse(BaseModel):
    task_id: str
    status: str
    message: str


# ============================================================
# Response Models
# ============================================================

class WorldbuildingResponse(BaseModel):
    status: str
    world_setting: str
    model: str


class CharacterGenerateResponse(BaseModel):
    status: str
    character_profile: str
    model: str


class DialogueResponse(BaseModel):
    status: str
    dialogue: str
    character_name: str
    model: str


async def _run_worldbuilding(task_id: str, request: WorldbuildingGenerateRequest):
    task = task_manager.get_task(task_id)
    if not task:
        return
    task.status = TaskStatus.RUNNING
    task.started_at = time.time()
    try:
        db = SessionLocal()
        try:
            project = crud.project_crud.get(db, Project, request.project_id)
            if not project:
                task.status = TaskStatus.FAILED
                task.error = "项目不存在"
                return

            context_manager.create_context(str(request.project_id))
            task.progress = 0.2

            system_prompt = WORLDBUILDING_SYSTEM

            themes_str = ', '.join(request.themes) if request.themes else '无特定主题'
            user_message = WORLDBUILDING_USER.format(
                concept=request.concept,
                genre=request.genre,
                themes=themes_str
            )

            task.progress = 0.4

            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.8,
                    max_tokens=3000,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )

            task.progress = 0.8

            if "error" in response and not response.get("content"):
                task.status = TaskStatus.FAILED
                task.error = f"AI生成错误: {response.get('error', '未知错误')}"
                return

            world_setting = response.get("content", "{}")

            context_manager.update_world_state(
                str(request.project_id),
                {"raw": world_setting, "concept": request.concept}
            )

            task.result = {
                "status": "success",
                "world_setting": world_setting,
                "model": response.get("model", "unknown")
            }
            task.status = TaskStatus.COMPLETED
            task.progress = 1.0
        finally:
            db.close()
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试"
    except MinimaxAPIError as e:
        task.status = TaskStatus.FAILED
        task.error = f"AI服务暂时不可用: {str(e)}"
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()


async def _run_character_gen(task_id: str, request: CharacterGenerateRequest):
    task = task_manager.get_task(task_id)
    if not task:
        return
    task.status = TaskStatus.RUNNING
    task.started_at = time.time()
    try:
        db = SessionLocal()
        try:
            project = crud.project_crud.get(db, Project, request.project_id)
            if not project:
                task.status = TaskStatus.FAILED
                task.error = "项目不存在"
                return

            context_manager.create_context(str(request.project_id))
            task.progress = 0.3

            system_prompt = CHARACTER_SYSTEM

            user_message = CHARACTER_USER.format(
                role=request.role,
                story_context=request.story_context,
                genre=request.genre
            )

            task.progress = 0.5

            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.8,
                    max_tokens=2500,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )

            task.progress = 0.9

            if "error" in response and not response.get("content"):
                task.status = TaskStatus.FAILED
                task.error = f"AI生成错误: {response.get('error', '未知错误')}"
                return

            character_profile = response.get("content", "{}")

            task.result = {
                "status": "success",
                "character_profile": character_profile,
                "model": response.get("model", "unknown")
            }
            task.status = TaskStatus.COMPLETED
            task.progress = 1.0
        finally:
            db.close()
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试"
    except MinimaxAPIError as e:
        task.status = TaskStatus.FAILED
        task.error = f"AI服务暂时不可用: {str(e)}"
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()


@router.post("/worldbuilding/generate", response_model=WorldbuildingResponse)
async def generate_worldbuilding(
    request: WorldbuildingGenerateRequest,
    db: Session = Depends(get_db)
):
    """生成世界观设定（同步模式，兼容旧接口）"""
    try:
        project = crud.project_crud.get(db, Project, request.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在")

        context_manager.create_context(str(request.project_id))

        system_prompt = WORLDBUILDING_SYSTEM
        themes_str = ', '.join(request.themes) if request.themes else '无特定主题'
        user_message = WORLDBUILDING_USER.format(
            concept=request.concept, genre=request.genre, themes=themes_str
        )

        try:
            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.8,
                    max_tokens=3000,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )
        except asyncio.TimeoutError:
            raise HTTPException(status_code=504, detail=f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试或使用异步接口")
        except MinimaxAPIError as e:
            raise HTTPException(status_code=503, detail=f"AI服务暂时不可用: {str(e)}")

        if "error" in response and not response.get("content"):
            raise HTTPException(status_code=502, detail=f"AI生成错误: {response.get('error', '未知错误')}")

        world_setting = response.get("content", "{}")

        context_manager.update_world_state(
            str(request.project_id),
            {"raw": world_setting, "concept": request.concept}
        )

        return {
            "status": "success",
            "world_setting": world_setting,
            "model": response.get("model", "unknown")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Worldbuilding generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"世界观生成失败: {str(e)}")


@router.post("/worldbuilding/generate-async", response_model=TaskResponse)
async def generate_worldbuilding_async(
    request: WorldbuildingGenerateRequest,
    db: Session = Depends(get_db)
):
    """异步生成世界观设定"""
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    if task_manager.active_count >= task_manager._max_concurrent:
        raise HTTPException(status_code=429, detail="当前生成任务过多，请稍后重试")

    task = task_manager.create_task("worldbuilding")
    asyncio.create_task(_run_worldbuilding(task.task_id, request))

    return {
        "task_id": task.task_id,
        "status": "pending",
        "message": "世界观生成任务已创建，请通过 /api/v1/tasks/{task_id} 查询进度"
    }


@router.post("/characters/generate", response_model=CharacterGenerateResponse)
async def generate_character(
    request: CharacterGenerateRequest,
    db: Session = Depends(get_db)
):
    """生成角色设定（同步模式）"""
    try:
        project = crud.project_crud.get(db, Project, request.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在")

        context_manager.create_context(str(request.project_id))

        system_prompt = CHARACTER_SYSTEM
        user_message = CHARACTER_USER.format(
            role=request.role,
            story_context=request.story_context,
            genre=request.genre
        )

        try:
            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.8,
                    max_tokens=2500,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )
        except asyncio.TimeoutError:
            raise HTTPException(status_code=504, detail=f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试")
        except MinimaxAPIError as e:
            raise HTTPException(status_code=503, detail=f"AI服务暂时不可用: {str(e)}")

        if "error" in response and not response.get("content"):
            raise HTTPException(status_code=502, detail=f"AI生成错误: {response.get('error', '未知错误')}")

        character_profile = response.get("content", "{}")

        return {
            "status": "success",
            "character_profile": character_profile,
            "model": response.get("model", "unknown")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Character generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"角色生成失败: {str(e)}")


@router.post("/characters/generate-async", response_model=TaskResponse)
async def generate_character_async(
    request: CharacterGenerateRequest,
    db: Session = Depends(get_db)
):
    """异步生成角色设定"""
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    if task_manager.active_count >= task_manager._max_concurrent:
        raise HTTPException(status_code=429, detail="当前生成任务过多，请稍后重试")

    task = task_manager.create_task("character")
    asyncio.create_task(_run_character_gen(task.task_id, request))

    return {
        "task_id": task.task_id,
        "status": "pending",
        "message": "角色生成任务已创建，请通过 /api/v1/tasks/{task_id} 查询进度"
    }


@router.post("/interact/character-dialogue", response_model=DialogueResponse)
async def generate_character_dialogue(
    request: CharacterDialogueRequest,
    db: Session = Depends(get_db)
):
    """生成角色对话"""
    try:
        character = crud.character_crud.get(db, Character, request.character_id)
        if not character or character.project_id != request.project_id:
            raise HTTPException(status_code=404, detail="角色不存在")

        context_manager.create_context(str(request.project_id))

        system_prompt = f"""你正在扮演角色：{character.name}

角色设定：
- 角色类型：{character.role}
- 性格特点：{', '.join(character.personality.get('traits', [])) if character.personality else '未知'}
- 说话风格：{character.speech_style or '正常'}
- 背景：{character.background or '未知'}

请根据上述设定和给定情境，生成符合角色性格的对话。"""

        user_message = f"""情境：{request.situation}

请生成符合角色性格的对话内容。"""

        try:
            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.85,
                    max_tokens=1500,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )
        except asyncio.TimeoutError:
            raise HTTPException(status_code=504, detail=f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试")
        except MinimaxAPIError as e:
            raise HTTPException(status_code=503, detail=f"AI服务暂时不可用: {str(e)}")

        dialogue_content = response.get("content", "")

        memory_manager.add_memory(
            str(request.project_id),
            dialogue_content,
            memory_type="character_dialogue",
            metadata={
                "character_id": request.character_id,
                "character_name": character.name,
                "situation": request.situation
            }
        )

        return {
            "status": "success",
            "dialogue": dialogue_content,
            "character_name": character.name,
            "model": response.get("model", "unknown")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Dialogue generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"对话生成失败: {str(e)}")


@router.get("/tasks/{task_id}")
async def get_task_status(task_id: str):
    """查询异步任务状态"""
    task = task_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    return task.to_dict()


@router.get("/tasks")
async def list_tasks():
    """列出所有任务"""
    task_manager.cleanup_old_tasks()
    return {"tasks": task_manager.get_all_tasks()}


@router.get("/health/minimax")
async def check_minimax_health():
    """检查 Minimax API 配置状态（轻量化，不调用 AI API）"""
    api_configured = minimax_client.api_key is not None

    db_ok = False
    try:
        from database.database import SessionLocal
        session = SessionLocal()
        try:
            from sqlalchemy import text
            session.execute(text("SELECT 1"))
            db_ok = True
        finally:
            session.close()
    except Exception:
        pass

    healthy = api_configured and db_ok
    return {
        "status": "healthy" if healthy else "unhealthy",
        "api_configured": api_configured,
        "database": db_ok,
    }
