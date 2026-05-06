from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import List, Dict, Any
import json
import logging
import asyncio
import time

from database.database import get_db
from database import crud
from models.chapter import Chapter
from models.project import Project
from models.character import Character
from core.minimax_client import MinimaxClient
from core.context_manager import ContextManager
from core.memory_manager import MemoryManager
from agents.writer_agent import WriterAgent
from agents.integration_agent import IntegrationAgent

logger = logging.getLogger("content_generation_api")

router = APIRouter()

# Shared singletons — also re-exported for other modules
minimax_client = MinimaxClient()
context_manager = ContextManager()
memory_manager = MemoryManager()

writer_agent = WriterAgent(
    minimax_client=minimax_client,
    context_manager=context_manager
)

integration_agent = IntegrationAgent(
    minimax_client=minimax_client,
    context_manager=context_manager,
    memory_manager=memory_manager
)


# ============================================================
# Pydantic Schemas
# ============================================================

class ContentGenerateRequest(BaseModel):
    project_id: int
    chapter_outline: dict = {}
    characters: List[int] = []
    style: str = "文学性强的小说风格"
    word_count: int = 3000

    model_config = ConfigDict(extra="ignore")


class ContentGenerateResponse(BaseModel):
    status: str
    content: str
    word_count: int


class NovelGenerateRequest(BaseModel):
    project_id: int
    target_word_count: int = 10000
    chapters_count: int = 5
    style: str = "文学性强的小说风格"

    model_config = ConfigDict(extra="ignore")


class NovelGenerateResponse(BaseModel):
    status: str
    project_id: int
    total_word_count: int
    chapters: List[Dict[str, Any]]
    message: str


class TaskResponse(BaseModel):
    """异步任务响应"""
    task_id: str
    status: str
    message: str


# ============================================================
# Endpoints
# ============================================================

@router.post("/content/generate", response_model=ContentGenerateResponse)
async def generate_content(
    request: ContentGenerateRequest,
    db: Session = Depends(get_db)
):
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        characters_data = []
        if request.characters:
            for char_id in request.characters:
                char = db.query(Character).filter(Character.id == char_id).first()
                if char:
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

        task = {
            "action": "write",
            "project_id": str(request.project_id),
            "chapter_outline": request.chapter_outline,
            "characters": characters_data,
            "world_setting": world_setting,
            "style": request.style,
            "word_count": request.word_count
        }

        result = await writer_agent.execute(task)

        if result.get("status") == "error":
            raise HTTPException(status_code=500, detail=result.get("message", "生成失败"))

        content = result.get("content", "")
        word_count = len(content)

        return {
            "status": "success",
            "content": content,
            "word_count": word_count
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Content generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"内容生成失败: {str(e)}")


@router.post("/content/generate-novel", response_model=NovelGenerateResponse)
async def generate_novel(
    request: NovelGenerateRequest,
    db: Session = Depends(get_db)
):
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        context_manager.create_context(str(request.project_id))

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

        words_per_chapter = request.target_word_count // request.chapters_count

        outline_result = await integration_agent.generate_chapter_outline(
            project_id=request.project_id,
            characters=characters_data,
            world_setting=world_setting
        )

        outline_text = outline_result.get("outline", "{}")

        try:
            if isinstance(outline_text, str):
                outline_data = json.loads(outline_text)
            else:
                outline_data = outline_text
        except json.JSONDecodeError:
            outline_data = {"chapters": []}

        chapter_outlines = outline_data.get("chapters", [])
        if not chapter_outlines:
            chapter_outlines = []
            for i in range(request.chapters_count):
                chapter_outlines.append({
                    "chapter_number": i + 1,
                    "title": f"第{i + 1}章",
                    "summary": f"第{i + 1}章内容",
                    "key_events": []
                })

        if len(chapter_outlines) < request.chapters_count:
            for i in range(len(chapter_outlines), request.chapters_count):
                chapter_outlines.append({
                    "chapter_number": i + 1,
                    "title": f"第{i + 1}章",
                    "summary": f"第{i + 1}章内容",
                    "key_events": []
                })

        generated_chapters = []
        total_word_count = 0
        previous_content = ""

        for i, chapter_outline in enumerate(chapter_outlines[:request.chapters_count]):
            logger.info(f"Generating chapter {i + 1}/{request.chapters_count}...")

            chapter_task = {
                "action": "write",
                "project_id": str(request.project_id),
                "chapter_outline": chapter_outline,
                "characters": characters_data,
                "world_setting": world_setting,
                "style": request.style,
                "word_count": words_per_chapter
            }

            try:
                result = await writer_agent.execute(chapter_task)

                if result.get("status") == "error":
                    logger.warning(f"Chapter {i + 1} generation failed, retrying...")
                    result = await writer_agent.execute(chapter_task)

                content = result.get("content", "")
                chapter_word_count = len(content)

                if chapter_word_count < words_per_chapter * 0.5:
                    logger.info(f"Chapter {i + 1} too short ({chapter_word_count} chars), continuing writing...")
                    continue_task = {
                        "action": "continue",
                        "previous_content": content,
                        "plot_direction": chapter_outline.get("summary", "继续发展故事情节"),
                        "characters": characters_data,
                        "word_count": words_per_chapter - chapter_word_count
                    }
                    continue_result = await writer_agent.execute(continue_task)
                    additional_content = continue_result.get("content", "")
                    content = content + "\n\n" + additional_content
                    chapter_word_count = len(content)

                chapter_title = chapter_outline.get("title", f"第{i + 1}章")

                next_order = crud.chapter_crud.get_next_order(db, request.project_id)
                chapter_data = {
                    "title": chapter_title,
                    "summary": chapter_outline.get("summary", ""),
                    "outline": chapter_outline,
                    "order": next_order,
                    "project_id": request.project_id,
                    "content": content,
                    "word_count": chapter_word_count,
                    "status": "completed"
                }

                db_chapter = crud.chapter_crud.create(db, Chapter, chapter_data)

                generated_chapters.append({
                    "chapter_id": db_chapter.id,
                    "title": chapter_title,
                    "word_count": chapter_word_count,
                    "order": next_order
                })

                total_word_count += chapter_word_count
                previous_content = content

                logger.info(f"Chapter {i + 1} generated: {chapter_word_count} chars, total: {total_word_count}")

            except Exception as e:
                logger.error(f"Chapter {i + 1} generation error: {str(e)}")
                generated_chapters.append({
                    "chapter_id": None,
                    "title": chapter_outline.get("title", f"第{i + 1}章"),
                    "word_count": 0,
                    "error": str(e)
                })

        if total_word_count < request.target_word_count:
            remaining_words = request.target_word_count - total_word_count
            extra_chapters_needed = (remaining_words // words_per_chapter) + 1

            for i in range(extra_chapters_needed):
                logger.info(f"Generating extra chapter {i + 1} to reach target word count...")

                extra_outline = {
                    "chapter_number": len(chapter_outlines) + i + 1,
                    "title": f"第{len(chapter_outlines) + i + 1}章",
                    "summary": "故事继续发展，推向高潮与结局",
                    "key_events": ["情节推进", "高潮发展", "结局铺垫"]
                }

                extra_task = {
                    "action": "continue",
                    "previous_content": previous_content[-3000:],
                    "plot_direction": "继续推进故事发展，深化人物关系，推动情节走向高潮与结局",
                    "characters": characters_data,
                    "word_count": words_per_chapter
                }

                try:
                    result = await writer_agent.execute(extra_task)
                    content = result.get("content", "")
                    chapter_word_count = len(content)

                    next_order = crud.chapter_crud.get_next_order(db, request.project_id)
                    chapter_data = {
                        "title": extra_outline["title"],
                        "summary": extra_outline["summary"],
                        "outline": extra_outline,
                        "order": next_order,
                        "project_id": request.project_id,
                        "content": content,
                        "word_count": chapter_word_count,
                        "status": "completed"
                    }

                    db_chapter = crud.chapter_crud.create(db, Chapter, chapter_data)

                    generated_chapters.append({
                        "chapter_id": db_chapter.id,
                        "title": extra_outline["title"],
                        "word_count": chapter_word_count,
                        "order": next_order
                    })

                    total_word_count += chapter_word_count
                    previous_content = content

                    if total_word_count >= request.target_word_count:
                        break

                except Exception as e:
                    logger.error(f"Extra chapter generation error: {str(e)}")

        project_update_data = {"status": "completed"}
        crud.project_crud.update(db, Project, request.project_id, project_update_data)

        return {
            "status": "success",
            "project_id": request.project_id,
            "total_word_count": total_word_count,
            "chapters": generated_chapters,
            "message": f"小说生成完成，共{len(generated_chapters)}章，总字数{total_word_count}"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Novel generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"小说生成失败: {str(e)}")


@router.post("/content/generate-novel-async", response_model=TaskResponse)
async def generate_novel_async(
    request: NovelGenerateRequest,
    db: Session = Depends(get_db)
):
    """异步生成小说 — 返回 task_id 用于轮询进度"""
    from core.task_manager import task_manager

    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    if task_manager.active_count >= task_manager._max_concurrent:
        raise HTTPException(status_code=429, detail="当前生成任务过多，请稍后重试")

    task = task_manager.create_task("novel")
    asyncio.create_task(_run_novel_generation(task.task_id, request))

    return {
        "task_id": task.task_id,
        "status": "pending",
        "message": f"小说生成任务已创建，请通过 /api/v1/tasks/{task.task_id} 查询进度"
    }


async def _run_novel_generation(task_id: str, request: NovelGenerateRequest):
    """后台执行小说生成"""
    from core.task_manager import task_manager, TaskStatus
    from database.database import SessionLocal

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
            task.progress = 0.05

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

            words_per_chapter = request.target_word_count // request.chapters_count

            outline_result = await integration_agent.generate_chapter_outline(
                project_id=request.project_id,
                characters=characters_data,
                world_setting=world_setting
            )

            task.progress = 0.1
            outline_text = outline_result.get("outline", "{}")

            try:
                outline_data = json.loads(outline_text) if isinstance(outline_text, str) else outline_text
            except json.JSONDecodeError:
                outline_data = {"chapters": []}

            chapter_outlines = outline_data.get("chapters", [])
            if not chapter_outlines:
                for i in range(request.chapters_count):
                    chapter_outlines.append({
                        "chapter_number": i + 1,
                        "title": f"第{i + 1}章",
                        "summary": f"第{i + 1}章内容",
                        "key_events": []
                    })

            generated_chapters = []
            total_word_count = 0
            previous_content = ""

            total_steps = request.chapters_count
            for i, chapter_outline in enumerate(chapter_outlines[:request.chapters_count]):
                logger.info(f"Generating chapter {i + 1}/{request.chapters_count}...")

                chapter_task = {
                    "action": "write",
                    "project_id": str(request.project_id),
                    "chapter_outline": chapter_outline,
                    "characters": characters_data,
                    "world_setting": world_setting,
                    "style": request.style,
                    "word_count": words_per_chapter
                }

                try:
                    result = await writer_agent.execute(chapter_task)

                    if result.get("status") == "error":
                        logger.warning(f"Chapter {i + 1} generation failed, retrying...")
                        result = await writer_agent.execute(chapter_task)

                    content = result.get("content", "")
                    chapter_word_count = len(content)

                    if chapter_word_count < words_per_chapter * 0.5:
                        continue_task = {
                            "action": "continue",
                            "previous_content": content,
                            "plot_direction": chapter_outline.get("summary", "继续发展故事情节"),
                            "characters": characters_data,
                            "word_count": words_per_chapter - chapter_word_count
                        }
                        continue_result = await writer_agent.execute(continue_task)
                        content = content + "\n\n" + continue_result.get("content", "")
                        chapter_word_count = len(content)

                    chapter_title = chapter_outline.get("title", f"第{i + 1}章")
                    next_order = crud.chapter_crud.get_next_order(db, request.project_id)
                    chapter_data = {
                        "title": chapter_title,
                        "summary": chapter_outline.get("summary", ""),
                        "outline": chapter_outline,
                        "order": next_order,
                        "project_id": request.project_id,
                        "content": content,
                        "word_count": chapter_word_count,
                        "status": "completed"
                    }

                    db_chapter = crud.chapter_crud.create(db, Chapter, chapter_data)
                    generated_chapters.append({
                        "chapter_id": db_chapter.id,
                        "title": chapter_title,
                        "word_count": chapter_word_count,
                        "order": next_order
                    })

                    total_word_count += chapter_word_count
                    previous_content = content
                    task.progress = 0.1 + (0.85 * (i + 1) / total_steps)

                except Exception as e:
                    logger.error(f"Chapter {i + 1} generation error: {str(e)}")
                    generated_chapters.append({
                        "chapter_id": None,
                        "title": chapter_outline.get("title", f"第{i + 1}章"),
                        "word_count": 0,
                        "error": str(e)
                    })

            crud.project_crud.update(db, Project, request.project_id, {"status": "completed"})
            task.result = {
                "status": "success",
                "project_id": request.project_id,
                "total_word_count": total_word_count,
                "chapters": generated_chapters,
                "message": f"小说生成完成，共{len(generated_chapters)}章，总字数{total_word_count}"
            }
            task.status = TaskStatus.COMPLETED
            task.progress = 1.0
        finally:
            db.close()
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"小说生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()
