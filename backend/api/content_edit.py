from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import Optional
import logging
import asyncio

from database.database import get_db
from database import crud
from models.project import Project
from models.character import Character
from core.minimax_client import MinimaxClient
from api.content_generation import minimax_client

logger = logging.getLogger("content_edit_api")

router = APIRouter()


class AiEditRequest(BaseModel):
    action: str
    content: str
    project_id: int
    style: str = "文学性强的小说风格"

    model_config = ConfigDict(extra="ignore")


class AiEditResponse(BaseModel):
    status: str
    content: str
    action: Optional[str] = None
    original_word_count: Optional[int] = None
    new_word_count: Optional[int] = None


@router.post("/content/ai-edit", response_model=AiEditResponse)
async def ai_edit_content(
    request: AiEditRequest,
    db: Session = Depends(get_db)
):
    project = crud.project_crud.get(db, Project, request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    original_word_count = len(request.content)

    try:
        if request.action == "polish":
            system_prompt = """你是一位专业的小说编辑，擅长润色和优化文笔。
请对以下内容进行润色，保持原意不变，提升文笔质量：
- 使语言更加优美流畅
- 增强描写的生动性
- 优化句式结构
- 保持原有的叙事风格和人物性格
直接输出润色后的内容，不要加任何前缀说明。"""
            user_message = f"请润色以下内容：\n\n{request.content}"

        elif request.action == "check_consistency":
            system_prompt = """你是一位专业的小说编辑，擅长检查内容一致性。
请检查以下内容的逻辑一致性，包括：
- 人物性格是否前后一致
- 情节发展是否合理
- 世界观设定是否矛盾
请以JSON格式输出：{"consistent": true/false, "issues": [{"type": "类型", "description": "问题描述", "suggestion": "修改建议"}], "overall": "总体评价"}"""
            user_message = f"请检查以下内容的一致性：\n\n{request.content}"

        elif request.action == "expand":
            system_prompt = """你是一位专业的小说家，擅长扩展和丰富内容。
请在保持原有内容和风格的基础上，扩展以下内容：
- 增加更多细节描写
- 丰富人物心理活动
- 添加环境氛围描写
- 扩展到大约原文字数的1.5-2倍
直接输出扩展后的内容，不要加任何前缀说明。"""
            user_message = f"请扩展以下内容：\n\n{request.content}"

        elif request.action == "continue":
            characters = db.query(Character).filter(
                Character.project_id == request.project_id
            ).all()
            characters_data = []
            for char in characters:
                characters_data.append(f"- {char.name}({char.role}): {char.background or '未知背景'}")

            system_prompt = """你是一位才华横溢的小说家，擅长续写故事。
请根据已有内容续写故事，保持风格和叙事节奏一致。
直接输出续写内容，不要加任何前缀说明。"""
            user_message = f"已有内容（最后部分）：\n{request.content[-2000:]}\n\n角色信息：\n{chr(10).join(characters_data) if characters_data else '无'}\n\n请续写约500-800字的内容。"
        else:
            raise HTTPException(status_code=400, detail=f"不支持的操作: {request.action}")

        response = await asyncio.wait_for(
            minimax_client.generate_with_retry(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.7,
                max_tokens=3000,
                max_retries=3
            ),
            timeout=180
        )

        result_content = response.get("content", "")

        if not result_content:
            raise HTTPException(status_code=502, detail="AI生成内容为空")

        if request.action == "check_consistency":
            return {
                "status": "success",
                "content": result_content,
                "action": "check_consistency",
                "original_word_count": original_word_count,
                "new_word_count": len(result_content),
            }

        return {
            "status": "success",
            "content": result_content,
            "original_word_count": original_word_count,
            "new_word_count": len(result_content),
        }

    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="AI处理超时，请稍后重试")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI edit failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI编辑失败: {str(e)}")
