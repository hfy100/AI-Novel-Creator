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
from core.context_manager import ContextManager
from core.memory_manager import MemoryManager
from agents.writer_agent import WriterAgent
from agents.integration_agent import IntegrationAgent

logger = logging.getLogger("content_generation_api")

router = APIRouter()

# ============================================================
# 共享单例 — 使用模块级单例而非模块内重复创建
# ============================================================
from core.minimax_client import get_minimax_client

_minimax_client = get_minimax_client()
_context_manager = ContextManager()
_memory_manager = MemoryManager()

_writer_agent = WriterAgent(minimax_client=_minimax_client, context_manager=_context_manager)
_integration_agent = IntegrationAgent(
    minimax_client=_minimax_client,
    context_manager=_context_manager,
    memory_manager=_memory_manager
)

# 向后兼容别名（其他模块依赖这些名称）
minimax_client = _minimax_client
context_manager = _context_manager
memory_manager = _memory_manager
writer_agent = _writer_agent
integration_agent = _integration_agent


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
# 共享辅助函数（可独立测试）
# ============================================================

def build_characters_data(characters: List[Character]) -> List[Dict[str, Any]]:
    """将数据库 Character 对象列表转换为 Agent 可用的字典列表。"""
    return [
        {
            "name": char.name,
            "role": char.role,
            "personality": char.personality or {},
            "background": char.background or "",
            "speech_style": char.speech_style or ""
        }
        for char in characters
    ]


def build_world_setting(project: Project) -> Dict[str, Any]:
    """从 Project 对象提取世界观的字典形式。"""
    if project.world_setting and isinstance(project.world_setting, dict):
        return project.world_setting
    return {}


def parse_outline_result(outline_result: Dict[str, Any], default_count: int) -> List[Dict[str, Any]]:
    """解析大纲生成结果，失败时返回默认大纲列表。"""
    outline_text = outline_result.get("outline", "{}")
    try:
        outline_data = json.loads(outline_text) if isinstance(outline_text, str) else outline_text
    except (json.JSONDecodeError, TypeError):
        outline_data = {"chapters": []}

    chapters = outline_data.get("chapters", []) if isinstance(outline_data, dict) else []
    if not chapters:
        chapters = _make_default_outlines(default_count)
    return chapters


def _make_default_outlines(count: int) -> List[Dict[str, Any]]:
    """生成默认章节大纲列表。"""
    return [
        {
            "chapter_number": i + 1,
            "title": f"第{i + 1}章",
            "summary": f"第{i + 1}章内容",
            "key_events": []
        }
        for i in range(count)
    ]


def fill_outline_padding(outlines: List[Dict[str, Any]], need_count: int) -> List[Dict[str, Any]]:
    """当已有大纲数量不足目标章节数时，填充默认章节。"""
    if len(outlines) >= need_count:
        return outlines
    for i in range(len(outlines), need_count):
        outlines.append({
            "chapter_number": i + 1,
            "title": f"第{i + 1}章",
            "summary": f"第{i + 1}章内容",
            "key_events": []
        })
    return outlines


def generate_single_chapter(
    chapter_outline: Dict[str, Any],
    project_id: int,
    characters_data: List[Dict[str, Any]],
    world_setting: Dict[str, Any],
    style: str,
    word_count: int,
    previous_content: str = ""
) -> tuple[str, int]:
    """生成单个章节（含字数不足时续写逻辑）。

    Returns:
        (content, word_count): 章节内容和字数
    """
    action = "continue" if previous_content else "write"
    task_body = {
        "action": action,
        "project_id": str(project_id),
        "chapter_outline": chapter_outline if action == "write" else {},
        "previous_content": previous_content[-3000:] if previous_content else "",
        "plot_direction": chapter_outline.get("summary", "继续发展故事情节") if action == "continue" else chapter_outline.get("summary", ""),
        "characters": characters_data,
        "world_setting": world_setting if action == "write" else {},
        "style": style,
        "word_count": word_count
    }

    result = _writer_agent.execute(task_body)

    if result.get("status") == "error":
        logger.warning(f"Chapter generation failed, retrying...")
        result = _writer_agent.execute(task_body)

    content = result.get("content", "")
    chapter_word_count = len(content)

    # 字数严重不足时续写
    if chapter_word_count < word_count * 0.5 and previous_content:
        continue_body = {
            "action": "continue",
            "previous_content": content,
            "plot_direction": chapter_outline.get("summary", "继续发展故事情节"),
            "characters": characters_data,
            "word_count": word_count - chapter_word_count
        }
        continue_result = _writer_agent.execute(continue_body)
        additional = continue_result.get("content", "")
        content = content + "\n\n" + additional
        chapter_word_count = len(content)

    return content, chapter_word_count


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
            chars = db.query(Character).filter(Character.id.in_(request.characters)).all()
            characters_data = build_characters_data(chars)

        world_setting = build_world_setting(project)

        task = {
            "action": "write",
            "project_id": str(request.project_id),
            "chapter_outline": request.chapter_outline,
            "characters": characters_data,
            "world_setting": world_setting,
            "style": request.style,
            "word_count": request.word_count
        }

        result = await _writer_agent.execute(task)

        if result.get("status") == "error":
            raise HTTPException(status_code=500, detail=result.get("message", "生成失败"))

        content = result.get("content", "")

        return {
            "status": "success",
            "content": content,
            "word_count": len(content)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Content generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail="内容生成失败，请稍后重试")


@router.post("/content/generate-novel", response_model=NovelGenerateResponse)
async def generate_novel(
    request: NovelGenerateRequest,
    db: Session = Depends(get_db)
):
    """同步版小说生成（直接等待结果）。"""
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        await _context_manager.create_context(str(request.project_id))

        # 数据准备
        characters = db.query(Character).filter(
            Character.project_id == request.project_id
        ).all()
        characters_data = build_characters_data(characters)
        world_setting = build_world_setting(project)
        words_per_chapter = request.target_word_count // request.chapters_count

        # 大纲生成
        outline_result = await _integration_agent.generate_chapter_outline(
            project_id=request.project_id,
            characters=characters_data,
            world_setting=world_setting
        )
        chapter_outlines = parse_outline_result(outline_result, request.chapters_count)
        chapter_outlines = fill_outline_padding(chapter_outlines, request.chapters_count)

        # 章节循环生成
        generated_chapters = []
        total_word_count = 0
        previous_content = ""

        for i, chapter_outline in enumerate(chapter_outlines[:request.chapters_count]):
            logger.info(f"Generating chapter {i + 1}/{request.chapters_count}...")

            try:
                content, chapter_word_count = generate_single_chapter(
                    chapter_outline,
                    request.project_id,
                    characters_data,
                    world_setting,
                    request.style,
                    words_per_chapter,
                    previous_content
                )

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

        # 填充字数缺口
        if total_word_count < request.target_word_count:
            remaining = request.target_word_count - total_word_count
            extra_needed = (remaining // words_per_chapter) + 1

            for i in range(extra_needed):
                logger.info(f"Generating extra chapter {i + 1} to reach target word count...")

                extra_outline = {
                    "chapter_number": len(chapter_outlines) + i + 1,
                    "title": f"第{len(chapter_outlines) + i + 1}章",
                    "summary": "故事继续发展，推向高潮与结局",
                    "key_events": ["情节推进", "高潮发展", "结局铺垫"]
                }

                try:
                    content, chapter_word_count = generate_single_chapter(
                        extra_outline,
                        request.project_id,
                        characters_data,
                        world_setting,
                        request.style,
                        words_per_chapter,
                        previous_content
                    )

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

        crud.project_crud.update(db, Project, request.project_id, {"status": "completed"})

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
        raise HTTPException(status_code=500, detail="小说生成失败，请稍后重试")


@router.post("/content/generate-novel-async", response_model=TaskResponse)
async def generate_novel_async(
    request: NovelGenerateRequest,
    db: Session = Depends(get_db)
):
    """异步小说生成 — 返回 task_id 用于轮询进度。"""
    from core.task_manager import task_manager

    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    if task_manager.active_count >= task_manager._max_concurrent:
        raise HTTPException(status_code=429, detail="当前生成任务过多，请稍后重试")

    task = task_manager.create_task("novel")
    asyncio.create_task(task_manager.run_task(_run_novel_generation(task.task_id, request)))

    return {
        "task_id": task.task_id,
        "status": "pending",
        "message": f"小说生成任务已创建，请通过 /api/v1/tasks/{task.task_id} 查询进度"
    }


# ============================================================
# 异步后台任务
# ============================================================

async def _run_novel_generation(task_id: str, request: NovelGenerateRequest):
    """后台执行小说生成（带整体超时保护）。"""
    from core.task_manager import task_manager, TaskStatus
    from database.database import SessionLocal

    task = task_manager.get_task(task_id)
    if not task:
        return
    task.status = TaskStatus.RUNNING
    task.started_at = time.time()

    try:
        await asyncio.wait_for(
            _run_novel_generation_inner(task, request),
            timeout=task_manager._task_timeout
        )
    except asyncio.TimeoutError:
        task.status = TaskStatus.FAILED
        task.error = f"任务总超时（{task_manager._task_timeout}秒），请稍后重试"
    except Exception as e:
        task.status = TaskStatus.FAILED
        task.error = f"小说生成失败: {str(e)}"
    finally:
        task.completed_at = time.time()


async def _run_novel_generation_inner(task, request: NovelGenerateRequest):
    """小说生成异步内部逻辑 — 复用 generate_novel 的纯函数。"""
    from core.task_manager import TaskStatus
    from database.database import SessionLocal

    db = SessionLocal()
    try:
        project = await asyncio.to_thread(crud.project_crud.get, db, Project, request.project_id)
        if not project:
            task.status = TaskStatus.FAILED
            task.error = "项目不存在"
            return

        await _context_manager.create_context(str(request.project_id))
        task.progress = 0.05

        characters = await asyncio.to_thread(
            lambda: db.query(Character).filter(
                Character.project_id == request.project_id
            ).all()
        )
        characters_data = build_characters_data(characters)
        world_setting = build_world_setting(project)
        words_per_chapter = request.target_word_count // request.chapters_count

        outline_result = await _integration_agent.generate_chapter_outline(
            project_id=request.project_id,
            characters=characters_data,
            world_setting=world_setting
        )
        task.progress = 0.1

        chapter_outlines = parse_outline_result(outline_result, request.chapters_count)
        chapter_outlines = fill_outline_padding(chapter_outlines, request.chapters_count)

        generated_chapters = []
        total_word_count = 0
        previous_content = ""
        total_steps = request.chapters_count

        for i, chapter_outline in enumerate(chapter_outlines[:request.chapters_count]):
            logger.info(f"Generating chapter {i + 1}/{request.chapters_count}...")

            try:
                content, chapter_word_count = generate_single_chapter(
                    chapter_outline,
                    request.project_id,
                    characters_data,
                    world_setting,
                    request.style,
                    words_per_chapter,
                    previous_content
                )

                chapter_title = chapter_outline.get("title", f"第{i + 1}章")
                next_order = await asyncio.to_thread(crud.chapter_crud.get_next_order, db, request.project_id)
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

                db_chapter = await asyncio.to_thread(crud.chapter_crud.create, db, Chapter, chapter_data)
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

        await asyncio.to_thread(crud.project_crud.update, db, Project, request.project_id, {"status": "completed"})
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
