from typing import List, Dict, Any, Optional
import json
import logging
from agents.base_agent import BaseAgent
from core.minimax_client import MinimaxClient
from core.context_manager import ContextManager
from core.memory_manager import MemoryManager


class CharacterInteractionCoordinator(BaseAgent):
    """角色交互协调器"""

    def __init__(
        self,
        minimax_client: MinimaxClient,
        context_manager: ContextManager,
        memory_manager: MemoryManager
    ):
        super().__init__(
            name="InteractionCoordinator",
            description="角色交互协调器",
            minimax_client=minimax_client,
            context_manager=context_manager
        )
        self.memory_manager = memory_manager

    def get_system_prompt(self) -> str:
        return """你是一个专业的角色扮演协调器，擅长根据角色设定生成自然真实的对话。"""

    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        """执行交互任务"""
        characters = task.get("characters", [])
        situation = task.get("situation", "")
        project_id = task.get("project_id", 0)
        max_turns = task.get("max_turns", 5)
        return {
            "status": "success",
            "dialogue_history": await self.orchestrate_dialogue(
                project_id, characters, situation, max_turns
            )
        }

    async def orchestrate_dialogue(
        self,
        project_id: int,
        characters: List[Dict[str, Any]],
        situation: str,
        max_turns: int = 5
    ) -> List[Dict[str, Any]]:
        """协调多个角色的对话"""
        dialogue_history = []
        current_situation = situation

        self.logger.info(f"开始协调 {len(characters)} 个角色的对话")

        for turn in range(max_turns):
            for character in characters:
                dialogue = await self._generate_character_response(
                    project_id,
                    character,
                    current_situation,
                    dialogue_history
                )

                dialogue_history.append({
                    "turn": turn + 1,
                    "character": character.get("name", "未知"),
                    "dialogue": dialogue,
                    "timestamp": self._get_timestamp()
                })

                current_situation = self._update_situation(
                    current_situation,
                    character.get("name", ""),
                    dialogue
                )

                self.memory_manager.add_memory(
                    str(project_id),
                    dialogue,
                    memory_type="dialogue",
                    metadata={
                        "character": character.get("name", ""),
                        "turn": turn + 1,
                        "situation": situation
                    }
                )

            self.logger.info(f"完成第 {turn + 1} 轮对话")

        return dialogue_history

    async def _generate_character_response(
        self,
        project_id: int,
        character: Dict[str, Any],
        situation: str,
        dialogue_history: List[Dict[str, Any]]
    ) -> str:
        """生成单个角色的响应"""
        system_prompt = self._build_character_prompt(character)

        history_context = self._build_history_context(dialogue_history, character)

        user_message = f"""当前情境：{situation}

{history_context}

请作为 {character.get('name', '未知角色')} 回应当前情境。"""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.85,
                max_tokens=1000
            )
            return response.get("content", "")
        except Exception as e:
            self.logger.error(f"生成对话失败: {str(e)}")
            return f"[{character.get('name', '未知')} 沉默了片刻]"

    def _build_character_prompt(self, character: Dict[str, Any]) -> str:
        """构建角色提示词"""
        name = character.get("name", "未知")
        role = character.get("role", "")
        personality = character.get("personality", {})
        traits = personality.get("traits", []) if isinstance(personality, dict) else []
        speech_style = character.get("speech_style", "正常")
        background = character.get("background", "")

        return f"""你正在扮演角色：{name}

角色类型：{role}
性格特点：{', '.join(traits) if traits else '未知'}
说话风格：{speech_style}
背景：{background}

请根据上述设定和给定情境，生成符合角色性格的对话。
保持对话自然、真实，符合角色性格。"""

    def _build_history_context(
        self,
        dialogue_history: List[Dict[str, Any]],
        current_character: Dict[str, Any]
    ) -> str:
        """构建对话历史上下文"""
        if not dialogue_history:
            return "这是对话的开始。"

        recent_history = dialogue_history[-6:]
        history_lines = []

        for entry in recent_history:
            char_name = entry.get("character", "未知")
            dialogue = entry.get("dialogue", "")
            history_lines.append(f"{char_name}：{dialogue}")

        return "对话历史：\n" + "\n".join(history_lines)

    def _update_situation(
        self,
        current_situation: str,
        speaker: str,
        dialogue: str
    ) -> str:
        """更新情境描述"""
        return f"{current_situation} {speaker}说：'{dialogue[:50]}...'"

    def _get_timestamp(self) -> str:
        """获取时间戳"""
        from datetime import datetime
        return datetime.now().isoformat()

    def check_dialogue_consistency(
        self,
        character: Dict[str, Any],
        dialogue: str
    ) -> Dict[str, Any]:
        """检查对话一致性"""
        personality = character.get("personality", {})
        traits = personality.get("traits", []) if isinstance(personality, dict) else []
        speech_style = character.get("speech_style", "")

        inconsistencies = []

        if "沉默寡言" in traits and len(dialogue) > 200:
            inconsistencies.append("角色设定为沉默寡言，但对话过长")

        if "冲动" in traits and "然而" in dialogue and "但是" in dialogue:
            inconsistencies.append("角色设定为冲动，但使用了过多的转折词")

        return {
            "consistent": len(inconsistencies) == 0,
            "inconsistencies": inconsistencies
        }

    async def suggest_plot_development(
        self,
        project_id: int,
        current_situation: str,
        characters: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """建议剧情发展"""
        recent_memories = self.memory_manager.get_recent_memories(str(project_id), hours=24)

        system_prompt = """你是一个剧情策划专家，擅长推动故事发展。

请根据当前情境和角色，提出3个可能的剧情发展方向。
每个方向应该：
1. 推动故事前进
2. 符合角色设定
3. 增加戏剧冲突

请以JSON格式输出。"""

        user_message = f"""当前情境：{current_situation}

角色列表：
{json.dumps(characters, ensure_ascii=False, indent=2)}

最近对话摘要：
{json.dumps([m['content'][:100] for m in recent_memories[-3:]], ensure_ascii=False)}

请提出3个剧情发展方向。"""

        try:
            response = await self.minimax_client.generate(
                prompt=user_message,
                system_prompt=system_prompt,
                temperature=0.7,
                max_tokens=1500
            )

            return {
                "status": "success",
                "suggestions": response.get("content", "[]")
            }
        except Exception as e:
            self.logger.error(f"剧情建议失败: {str(e)}")
            return {
                "status": "error",
                "message": str(e)
            }
