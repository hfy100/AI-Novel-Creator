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
from api.content_generation import minimax_client

logger = logging.getLogger("content_edit_api")

router = APIRouter()


class AiEditRequest(BaseModel):
    action: str
    content: str
    project_id: int
    style: str = "文学性强的小说风格"
    character_name: Optional[str] = None
    custom_instruction: Optional[str] = None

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

        elif request.action == "generate_dialogue":
            characters = db.query(Character).filter(
                Character.project_id == request.project_id
            ).all()
            characters_data = []
            for char in characters:
                characters_data.append(f"- {char.name}({char.role}): 说话风格[{char.speech_style or '正常'}], 性格[{', '.join(char.personality.get('traits', [])) if char.personality else '未知'}]")

            system_prompt = """你是一位专业的小说家，擅长创作角色对话。
请根据上下文和角色设定，生成一段自然流畅的角色对话。
要求：
- 对话要符合每个角色的性格和说话风格
- 包含适当的动作描写和表情描写
- 对话要推动情节发展
直接输出对话内容，不要加任何前缀说明。"""
            user_message = f"上下文内容：\n{request.content}\n\n角色信息：\n{chr(10).join(characters_data) if characters_data else '无'}\n\n请根据上下文生成一段角色对话。"

        elif request.action == "style_check":
            system_prompt = """你是一位专业的文学编辑，擅长检查写作风格一致性。
请检查以下内容的写作风格，包括：
- 文笔风格是否统一（文学性/口语化/古风等）
- 叙事视角是否一致
- 描写密度是否均匀
- 用词习惯是否统一
请输出检查结果和修改建议，格式如下：
【风格分析】总体风格描述
【发现的问题】
1. 问题描述 - 修改建议
2. ...
【修改后的内容】完整修改后的内容"""
            user_message = f"请检查以下内容的写作风格一致性：\n\n{request.content}"

        elif request.action == "plot_suggest":
            characters = db.query(Character).filter(
                Character.project_id == request.project_id
            ).all()
            characters_data = []
            for char in characters:
                characters_data.append(f"- {char.name}({char.role}): {char.background or '未知背景'}")

            system_prompt = """你是一位经验丰富的小说策划师，擅长构思情节发展。
请根据已有内容，提供3-5个情节发展方向的建议。
每个建议包括：
1. 方向名称
2. 简要描述（50-100字）
3. 可能带来的冲突或转折
请以清晰的列表格式输出。"""
            user_message = f"已有内容：\n{request.content[-1500:]}\n\n角色信息：\n{chr(10).join(characters_data) if characters_data else '无'}\n\n请提供情节发展建议。"

        elif request.action == "character_voice":
            char_name = request.character_name or "主角"
            characters = db.query(Character).filter(
                Character.project_id == request.project_id
            ).all()
            char_info = ""
            for char in characters:
                if char.name == char_name:
                    traits = ', '.join(char.personality.get('traits', [])) if char.personality else '未知'
                    char_info = f"角色名：{char.name}\n角色类型：{char.role}\n性格特点：{traits}\n说话风格：{char.speech_style or '正常'}\n背景：{char.background or '未知'}"
                    break

            if not char_info:
                char_info = f"角色名：{char_name}（未找到详细设定，请根据名字推断风格）"

            system_prompt = f"""你是一位专业的小说家，擅长模仿不同角色的语气和风格。
请以指定角色的语气和风格，改写以下内容。
{char_info}

要求：
- 完全模仿该角色的说话方式和思维模式
- 保持该角色的性格特点
- 如果是第一人称，使用角色的内心独白风格
直接输出改写后的内容，不要加任何前缀说明。"""
            user_message = f"请以{char_name}的语气改写以下内容：\n\n{request.content}"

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
        raise HTTPException(status_code=500, detail="AI编辑失败，请稍后重试")
