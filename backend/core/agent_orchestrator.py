"""Agent 编排器

统一管理 Agent 调用路径，提供高级别的 AI 生成功能。
API 层通过编排器调用 Agent，而非直接调用 minimax_client。
"""
import logging
from typing import Any, Dict, Optional

from core.minimax_client import get_minimax_client
from agents.worldbuilding_agent import WorldbuildingAgent
from agents.character_agent import CharacterAgent
from agents.writer_agent import WriterAgent
from agents.editor_agent import EditorAgent

logger = logging.getLogger("agent_orchestrator")


class AgentOrchestrator:
    """Agent 编排器 — 统一管理 AI 生成任务的分发和执行"""

    def __init__(self):
        self.client = get_minimax_client()
        # context_manager 是在 api.content 中初始化的全局单例
        from api.content import context_manager
        self.context_manager = context_manager
        self.worldbuilding_agent = WorldbuildingAgent(self.client, self.context_manager)
        self.character_agent = CharacterAgent(self.client, self.context_manager)
        self.writer_agent = WriterAgent(self.client, self.context_manager)
        self.editor_agent = EditorAgent(self.client, self.context_manager)

    async def generate_worldbuilding(
        self,
        project_id: str,
        genre: str,
        concept: str = "",
        themes: list = None,
        user_requirements: str = "",
        **kwargs
    ) -> Dict[str, Any]:
        """通过 WorldbuildingAgent 生成世界观设定"""
        task = {
            "project_id": project_id,
            "action": "create",
            "genre": genre,
            "concept": concept or user_requirements,
            "themes": themes or [],
            **kwargs,
        }
        try:
            result = await self.worldbuilding_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Worldbuilding generation failed: {e}")
            return await self._fallback_generate("worldbuilding", task)

    async def expand_worldbuilding(
        self,
        project_id: str,
        current_world: dict,
        expand_area: str = "",
        **kwargs
    ) -> Dict[str, Any]:
        """通过 WorldbuildingAgent 扩展世界观"""
        task = {
            "project_id": project_id,
            "action": "expand",
            "current_world": current_world,
            "expand_area": expand_area,
            **kwargs,
        }
        try:
            result = await self.worldbuilding_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Worldbuilding expansion failed: {e}")
            return await self._fallback_generate("worldbuilding_expand", task)

    async def generate_character(
        self,
        project_id: str,
        role: str = "主角",
        story_context: str = "",
        genre: str = "通用",
        user_requirements: str = "",
        **kwargs
    ) -> Dict[str, Any]:
        """通过 CharacterAgent 生成角色"""
        task = {
            "project_id": project_id,
            "action": "create",
            "role": role,
            "story_context": story_context or user_requirements,
            "genre": genre,
            **kwargs,
        }
        try:
            result = await self.character_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Character generation failed: {e}")
            return await self._fallback_generate("character", task)

    async def develop_character(
        self,
        project_id: str,
        character_name: str,
        development_direction: str = "",
        current_state: dict = None,
        **kwargs
    ) -> Dict[str, Any]:
        """通过 CharacterAgent 发展角色"""
        task = {
            "project_id": project_id,
            "action": "develop",
            "character_name": character_name,
            "development_direction": development_direction,
            "current_state": current_state or {},
            **kwargs,
        }
        try:
            result = await self.character_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Character development failed: {e}")
            return await self._fallback_generate("character_develop", task)

    async def generate_content(
        self,
        project_id: str,
        chapter_outline: dict = None,
        characters: list = None,
        world_setting: dict = None,
        style: str = "文学性强的小说风格",
        word_count: int = 3000,
        **kwargs
    ) -> Dict[str, Any]:
        """通过 WriterAgent 生成内容"""
        task = {
            "project_id": project_id,
            "action": "write",
            "chapter_outline": chapter_outline or {},
            "characters": characters or [],
            "world_setting": world_setting or {},
            "style": style,
            "word_count": word_count,
            **kwargs,
        }
        try:
            result = await self.writer_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Content generation failed: {e}")
            return await self._fallback_generate("content", task)

    async def continue_writing(
        self,
        project_id: str,
        previous_content: str,
        plot_direction: str = "",
        characters: list = None,
        word_count: int = 2000,
        **kwargs
    ) -> Dict[str, Any]:
        """通过 WriterAgent 续写"""
        task = {
            "project_id": project_id,
            "action": "continue",
            "previous_content": previous_content,
            "plot_direction": plot_direction,
            "characters": characters or [],
            "word_count": word_count,
            **kwargs,
        }
        try:
            result = await self.writer_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Continue writing failed: {e}")
            return await self._fallback_generate("continue", task)

    async def edit_content(
        self,
        project_id: str,
        content: str,
        action: str = "polish",
        **kwargs
    ) -> Dict[str, Any]:
        """通过 EditorAgent 编辑内容

        action: "review" | "polish" | "check_consistency"
        """
        task = {
            "project_id": project_id,
            "action": action,
            "content": content,
            **kwargs,
        }
        try:
            result = await self.editor_agent.execute(task)
            return result
        except Exception as e:
            logger.error(f"Content editing failed: {e}")
            return await self._fallback_generate("edit", task)

    async def _fallback_generate(self, task_type: str, task: Dict) -> Dict[str, Any]:
        """当 Agent 执行失败时的降级方案：直接调用 minimax_client"""
        logger.warning(f"Using fallback for {task_type} generation")
        prompt = str(task)
        result = await self.client.generate(prompt)
        return result

    async def close(self):
        """关闭所有资源"""
        await self.client.close()


# 全局单例
_agent_orchestrator: Optional[AgentOrchestrator] = None


def get_agent_orchestrator() -> AgentOrchestrator:
    """获取 Agent 编排器单例"""
    global _agent_orchestrator
    if _agent_orchestrator is None:
        _agent_orchestrator = AgentOrchestrator()
    return _agent_orchestrator
