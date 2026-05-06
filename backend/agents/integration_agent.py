from typing import Dict, Any, List, Optional
import json
import logging
from agents.base_agent import BaseAgent
from core.minimax_client import MinimaxClient
from core.context_manager import ContextManager
from core.memory_manager import MemoryManager


class IntegrationAgent(BaseAgent):
    """内容整合Agent - 将角色交互信息整合为小说文本"""

    def __init__(
        self,
        minimax_client: MinimaxClient,
        context_manager: ContextManager,
        memory_manager: MemoryManager
    ):
        super().__init__(
            name="IntegrationAgent",
            description="内容整合Agent",
            minimax_client=minimax_client,
            context_manager=context_manager
        )
        self.memory_manager = memory_manager

    def get_system_prompt(self) -> str:
        return """你是一位专业的小说作家，擅长将零散的对话和情节整合成连贯、优美的叙事文本。

你的职责：
1. 将角色对话转化为叙事性文本
2. 保持叙事风格的一致性
3. 确保情节连贯、逻辑清晰
4. 适当添加场景描写和过渡
5. 保持人物性格的一致性

写作风格：
- 叙事自然流畅
- 对话符合人物性格
- 场景描写生动
- 节奏把控精准

请直接输出整合后的小说文本，不需要额外的说明。"""

    def get_required_fields(self) -> list:
        return ["interaction_history", "characters"]

    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        action = task.get("action", "integrate")

        if action == "integrate":
            return await self.integrate_content(task)
        elif action == "continue":
            return await self.continue_writing(task)
        elif action == "expand":
            return await self.expand_content(task)
        elif action == "generate_outline":
            return await self.generate_chapter_outline(
                project_id=task.get("project_id"),
                characters=task.get("characters", []),
                world_setting=task.get("world_setting", {})
            )
        else:
            return {"error": f"Unknown action: {action}"}

    async def integrate_content(
        self,
        task: Dict[str, Any]
    ) -> Dict[str, Any]:
        """整合角色交互为小说文本"""
        interaction_history = task.get("interaction_history", [])
        characters = task.get("characters", [])
        narrative_style = task.get("style", "文学性强的小说风格")
        project_id = task.get("project_id")

        if not interaction_history:
            return {
                "status": "error",
                "message": "没有交互历史可以整合"
            }

        formatted_dialogues = self._format_dialogues(interaction_history, characters)
        character_profiles = self._summarize_characters(characters)

        system_prompt = self.get_system_prompt()

        user_message = f"""请将以下角色对话整合成连贯的小说文本：

角色设定：
{json.dumps(character_profiles, ensure_ascii=False, indent=2)}

对话内容：
{formatted_dialogues}

写作风格要求：{narrative_style}

请将对话转化为叙事性文本，保持情节连贯、人物性格一致。"""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.8,
                max_tokens=3000
            )

            integrated_content = response.get("content", "")

            if project_id:
                self.memory_manager.add_memory(
                    str(project_id),
                    integrated_content,
                    memory_type="integrated_content",
                    metadata={
                        "source": "interaction_history",
                        "word_count": len(integrated_content)
                    }
                )

            return {
                "status": "success",
                "content": integrated_content,
                "word_count": len(integrated_content),
                "source_turns": len(interaction_history)
            }
        except Exception as e:
            self.logger.error(f"内容整合失败: {str(e)}")
            return {
                "status": "error",
                "message": f"内容整合失败: {str(e)}"
            }

    async def continue_writing(
        self,
        task: Dict[str, Any]
    ) -> Dict[str, Any]:
        """续写内容"""
        previous_content = task.get("previous_content", "")
        plot_direction = task.get("plot_direction", "")
        characters = task.get("characters", [])
        word_count = task.get("word_count", 2000)

        system_prompt = self.get_system_prompt()

        user_message = f"""请续写以下小说内容：

前文（最后500字）：
{previous_content[-2000:]}

剧情发展方向：{plot_direction}

出场角色：
{json.dumps(self._summarize_characters(characters), ensure_ascii=False, indent=2)}

续写要求：约{word_count}字

请自然地续写故事："""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.8,
                max_tokens=3000
            )

            return {
                "status": "success",
                "content": response.get("content", ""),
                "word_count": len(response.get("content", ""))
            }
        except Exception as e:
            self.logger.error(f"续写失败: {str(e)}")
            return {
                "status": "error",
                "message": f"续写失败: {str(e)}"
            }

    async def expand_content(
        self,
        task: Dict[str, Any]
    ) -> Dict[str, Any]:
        """扩展内容"""
        brief_content = task.get("brief_content", "")
        expansion_type = task.get("expansion_type", "场景描写")
        target_word_count = task.get("target_word_count", 3000)

        system_prompt = self.get_system_prompt()

        user_message = f"""请扩展以下内容：

原文：
{brief_content}

扩展类型：{expansion_type}
目标字数：约{target_word_count}字

请扩展为更详细的描写："""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.85,
                max_tokens=4000
            )

            return {
                "status": "success",
                "content": response.get("content", ""),
                "word_count": len(response.get("content", ""))
            }
        except Exception as e:
            self.logger.error(f"内容扩展失败: {str(e)}")
            return {
                "status": "error",
                "message": f"内容扩展失败: {str(e)}"
            }

    def _format_dialogues(
        self,
        interaction_history: List[Dict[str, Any]],
        characters: List[Dict[str, Any]]
    ) -> str:
        """格式化对话内容"""
        lines = []
        char_map = {c.get("id") or c.get("name"): c for c in characters}

        for entry in interaction_history:
            turn = entry.get("turn", "?")
            character = entry.get("character", "未知")
            dialogue = entry.get("dialogue", "")
            situation = entry.get("situation", "")

            if situation:
                lines.append(f"【场景{turn}】{situation}")
            lines.append(f"{character}：{dialogue}")
            lines.append("")

        return "\n".join(lines)

    def _summarize_characters(self, characters: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """总结角色关键信息"""
        summaries = []

        for char in characters:
            summary = {
                "name": char.get("name", "未知"),
                "role": char.get("role", ""),
                "personality": char.get("personality", {}).get("traits", []) if isinstance(char.get("personality"), dict) else [],
                "speech_style": char.get("speech_style", "")
            }
            summaries.append(summary)

        return summaries

    async def generate_chapter_outline(
        self,
        project_id: int,
        characters: List[Dict[str, Any]],
        world_setting: Dict[str, Any]
    ) -> Dict[str, Any]:
        """生成章节大纲"""
        system_prompt = """你是一个专业的故事策划专家，擅长设计小说章节大纲。

请根据以下信息，设计一个完整的章节大纲。

输出要求：
- 章节结构清晰
- 情节发展合理
- 有明确的高潮和转折
- 符合角色设定

请以JSON格式输出章节大纲。"""

        user_message = f"""请为以下小说设计章节大纲：

角色设定：
{json.dumps(self._summarize_characters(characters), ensure_ascii=False, indent=2)}

世界观：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

请设计章节大纲，包括：
- 章节数量
- 每章标题
- 每章主要内容
- 情节点

请以JSON格式输出。"""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.7,
                max_tokens=3000
            )

            return {
                "status": "success",
                "outline": response.get("content", "{}")
            }
        except Exception as e:
            self.logger.error(f"大纲生成失败: {str(e)}")
            return {
                "status": "error",
                "message": str(e)
            }
