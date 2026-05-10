from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from database.database import get_db, SessionLocal
from database import crud
from models.project import Project
from models.character import Character
from core.minimax_client import get_minimax_client, MinimaxAPIError
# TODO(P1-9): 未来迁移 AI 生成路由从直接调用 minimax_client 改为通过 agent_orchestrator。
#   当前先注册编排器供健康检查等使用，路由逻辑保持不变以确保向后兼容。
#   迁移步骤：逐步将各 _run_*_inner 函数替换为 orchestrator 对应方法。
from core.agent_orchestrator import get_agent_orchestrator
from core.task_manager import task_manager, TaskStatus
from core.prompts import (
    WORLDBUILDING_SYSTEM, WORLDBUILDING_USER,
    CHARACTER_SYSTEM, CHARACTER_USER
)
from api.content import context_manager, memory_manager
import asyncio
import logging
import time
from functools import partial

router = APIRouter()

logger = logging.getLogger("ai_generation_api")

minimax_client = get_minimax_client()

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
    dialogue_history: List[Dict[str, str]] = []
    world_setting: Optional[str] = None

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


class RoleplaySceneRequest(BaseModel):
    project_id: int
    character_ids: List[int]
    scenario: str
    direction: str = ""
    history: List[Dict[str, str]] = []

    model_config = ConfigDict(extra="ignore")


class RoleplaySceneResponse(BaseModel):
    status: str
    scene: str
    characters: List[str]
    model: str


async def _run_worldbuilding(task_id: str, request: WorldbuildingGenerateRequest):
    task = task_manager.get_task(task_id)
    if not task:
        return
    task.status = TaskStatus.RUNNING
    task.started_at = time.time()
    try:
        await asyncio.wait_for(
            _run_worldbuilding_inner(task, request),
            timeout=task_manager._task_timeout
        )
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"任务总超时（{task_manager._task_timeout}秒），请稍后重试"
    except MinimaxAPIError as e:
        task.status = TaskStatus.FAILED
        task.error = f"AI服务暂时不可用: {str(e)}"
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()


async def _run_worldbuilding_inner(task, request: WorldbuildingGenerateRequest):
    """世界观生成内部逻辑"""
    # 使用 asyncio.to_thread 将同步 DB 操作放入线程池，避免阻塞事件循环
    def _db_lookup():
        db = SessionLocal()
        try:
            return crud.project_crud.get(db, Project, request.project_id)
        finally:
            db.close()

    try:
        project = await asyncio.to_thread(_db_lookup)
        if not project:
            task.status = TaskStatus.FAILED
            task.error = "项目不存在"
            return

        await context_manager.create_context(str(request.project_id))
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

        await context_manager.update_world_state(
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
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试"
        raise


async def _run_character_gen(task_id: str, request: CharacterGenerateRequest):
    task = task_manager.get_task(task_id)
    if not task:
        return
    task.status = TaskStatus.RUNNING
    task.started_at = time.time()
    try:
        await asyncio.wait_for(
            _run_character_gen_inner(task, request),
            timeout=task_manager._task_timeout
        )
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"任务总超时（{task_manager._task_timeout}秒），请稍后重试"
    except MinimaxAPIError as e:
        task.status = TaskStatus.FAILED
        task.error = f"AI服务暂时不可用: {str(e)}"
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()


async def _run_character_gen_inner(task, request: CharacterGenerateRequest):
    """角色生成内部逻辑"""
    # 使用 asyncio.to_thread 将同步 DB 操作放入线程池
    def _db_lookup():
        db = SessionLocal()
        try:
            return crud.project_crud.get(db, Project, request.project_id)
        finally:
            db.close()

    try:
        project = await asyncio.to_thread(_db_lookup)
        if not project:
            task.status = TaskStatus.FAILED
            task.error = "项目不存在"
            return

        await context_manager.create_context(str(request.project_id))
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
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试"
        raise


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

        await context_manager.create_context(str(request.project_id))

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

        await context_manager.update_world_state(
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
    asyncio.create_task(task_manager.run_task(_run_worldbuilding(task.task_id, request)))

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

        await context_manager.create_context(str(request.project_id))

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
    asyncio.create_task(task_manager.run_task(_run_character_gen(task.task_id, request)))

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

        project = crud.project_crud.get(db, Project, request.project_id)

        await context_manager.create_context(str(request.project_id))

        # Build world setting context
        world_context = ""
        if request.world_setting:
            world_context = f"\n\n世界观设定：\n{request.world_setting}"
        elif project and project.world_setting:
            ws = project.world_setting
            if isinstance(ws, dict):
                world_context = f"\n\n世界观设定：\n{str(ws)}"
            elif ws:
                world_context = f"\n\n世界观设定：\n{ws}"

        # Build dialogue history context
        history_context = ""
        if request.dialogue_history:
            history_lines = []
            for entry in request.dialogue_history:
                char_name = entry.get("character", "未知")
                dialogue = entry.get("dialogue", "")
                history_lines.append(f"{char_name}：{dialogue}")
            history_context = "\n\n之前的对话记录：\n" + "\n".join(history_lines)
            history_context += "\n\n请根据以上对话历史，生成符合角色性格和剧情连贯性的下一句对话。"

        system_prompt = f"""你正在扮演角色：{character.name}

角色设定：
- 角色类型：{character.role}
- 性格特点：{', '.join(character.personality.get('traits', [])) if character.personality else '未知'}
- 说话风格：{character.speech_style or '正常'}
- 背景：{character.background or '未知'}
{world_context}

请根据上述设定和给定情境，生成符合角色性格的对话。只输出对话内容，不要加角色名前缀或其他说明。"""

        user_message = f"""情境：{request.situation}
{history_context}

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


@router.post("/interact/roleplay-scene", response_model=RoleplaySceneResponse)
async def generate_roleplay_scene(
    request: RoleplaySceneRequest,
    db: Session = Depends(get_db)
):
    """生成多角色演绎场景"""
    try:
        project = crud.project_crud.get(db, Project, request.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="项目不存在")

        # Fetch all selected characters
        characters = []
        for cid in request.character_ids:
            char = crud.character_crud.get(db, Character, cid)
            if not char or char.project_id != request.project_id:
                raise HTTPException(status_code=404, detail=f"角色ID {cid} 不存在")
            characters.append(char)

        if len(characters) < 2:
            raise HTTPException(status_code=400, detail="演绎模式至少需要选择2个角色")

        await context_manager.create_context(str(request.project_id))

        # Build character profiles
        char_profiles = []
        char_names = []
        for char in characters:
            traits = ', '.join(char.personality.get('traits', [])) if char.personality else '未知'
            profile = f"- {char.name}（{char.role}）：性格特点[{traits}]，说话风格[{char.speech_style or '正常'}]，背景[{char.background or '未知'}]"
            char_profiles.append(profile)
            char_names.append(char.name)

        # Build world context
        world_context = ""
        if project.world_setting:
            ws = project.world_setting
            if isinstance(ws, dict):
                world_context = f"\n\n世界观设定：\n{str(ws)}"
            elif ws:
                world_context = f"\n\n世界观设定：\n{ws}"

        # Build history context
        history_context = ""
        if request.history:
            history_lines = []
            for entry in request.history:
                history_lines.append(entry.get("content", ""))
            history_context = "\n\n之前的场景记录：\n" + "\n---\n".join(history_lines)

        # Build direction
        direction_context = ""
        if request.direction:
            direction_context = f"\n\n导演指示：{request.direction}"

        system_prompt = f"""你是一位专业的小说编剧，擅长创作多角色对话场景。

参与角色：
{chr(10).join(char_profiles)}
{world_context}

请根据给定的场景和指示，创作一段生动的多角色对话场景。要求：
1. 每个角色的对话要符合其性格特点和说话风格
2. 包含适当的舞台指示（用括号标注动作、表情、情绪）
3. 对话要自然流畅，推动情节发展
4. 在场景结尾给出简短的情节发展建议"""

        user_message = f"""场景设定：{request.scenario}
{history_context}
{direction_context}

请创作这段多角色对话场景。"""

        try:
            response = await asyncio.wait_for(
                minimax_client.generate_with_retry(
                    prompt=user_message,
                    system_prompt=system_prompt,
                    temperature=0.85,
                    max_tokens=3000,
                    max_retries=AI_MAX_RETRIES
                ),
                timeout=AI_TIMEOUT
            )
        except asyncio.TimeoutError:
            raise HTTPException(status_code=504, detail=f"AI生成超时（{AI_TIMEOUT}秒），请稍后重试")
        except MinimaxAPIError as e:
            raise HTTPException(status_code=503, detail=f"AI服务暂时不可用: {str(e)}")

        scene_content = response.get("content", "")

        if not scene_content:
            raise HTTPException(status_code=502, detail="AI生成内容为空")

        memory_manager.add_memory(
            str(request.project_id),
            scene_content,
            memory_type="roleplay_scene",
            metadata={
                "character_ids": request.character_ids,
                "character_names": char_names,
                "scenario": request.scenario
            }
        )

        return {
            "status": "success",
            "scene": scene_content,
            "characters": char_names,
            "model": response.get("model", "unknown")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Roleplay scene generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"演绎场景生成失败: {str(e)}")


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


@router.get("/health")
async def check_health():
    """通用健康检查（轻量化，不调用 AI API）"""
    api_configured = minimax_client.api_key is not None

    db_ok = False
    try:
        def _check_db():
            from database.database import SessionLocal
            session = SessionLocal()
            try:
                from sqlalchemy import text
                session.execute(text("SELECT 1"))
                return True
            finally:
                session.close()
        db_ok = await asyncio.to_thread(_check_db)
    except Exception:
        pass

    healthy = db_ok
    return {
        "status": "healthy" if healthy else "unhealthy",
        "api_configured": api_configured,
        "database": db_ok,
    }


@router.get("/health/minimax")
async def check_minimax_health():
    """检查 Minimax API 配置状态（轻量化，不调用 AI API）"""
    api_configured = minimax_client.api_key is not None

    db_ok = False
    try:
        def _check_db():
            from database.database import SessionLocal
            session = SessionLocal()
            try:
                from sqlalchemy import text
                session.execute(text("SELECT 1"))
                return True
            finally:
                session.close()
        db_ok = await asyncio.to_thread(_check_db)
    except Exception:
        pass

    healthy = api_configured and db_ok
    return {
        "status": "healthy" if healthy else "unhealthy",
        "api_configured": api_configured,
        "database": db_ok,
    }
