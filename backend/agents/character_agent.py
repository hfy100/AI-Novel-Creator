from typing import Dict, Any, List, Optional
import json
from .base_agent import BaseAgent


class CharacterAgent(BaseAgent):
    def __init__(self, minimax_client, context_manager):
        super().__init__(
            name="CharacterAgent",
            minimax_client=minimax_client,
            context_manager=context_manager,
            description="角色设定Agent"
        )
    
    def get_system_prompt(self) -> str:
        return """你是一位专业的人物设定师，擅长创造立体丰满、性格鲜明的角色形象。

你的职责：
1. 根据故事需求设计角色
2. 构建完整的角色档案
3. 设计角色成长弧线
4. 规划角色关系网络
5. 确保角色行为一致性

输出要求：
- 人物性格立体，避免脸谱化
- 背景故事合理，支撑人物动机
- 人物关系清晰，推动情节发展
- 成长轨迹自然，符合人物逻辑

请以JSON格式输出，包含以下字段：
{
    "name": "角色姓名",
    "basic_info": {
        "age": "年龄",
        "gender": "性别",
        "appearance": "外貌描述"
    },
    "personality": {
        "traits": ["性格特点1", "性格特点2"],
        "strengths": ["优点1", "优点2"],
        "weaknesses": ["缺点1", "缺点2"]
    },
    "background": "背景故事",
    "motivation": "核心动机",
    "goals": ["目标1", "目标2"],
    "arc": "人物成长弧线",
    "relationships": [
        {"character": "其他角色", "relationship": "关系类型", "description": "关系描述"}
    ],
    "key_behaviors": ["典型行为1", "典型行为2"],
    "speech_style": "说话风格"
}"""
    
    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        action = task.get("action", "create")
        
        if action == "create":
            return await self.create_character(task)
        elif action == "develop":
            return await self.develop_character(task)
        elif action == "relate":
            return await self.build_relationships(task)
        else:
            return {"error": f"Unknown action: {action}"}
    
    async def create_character(self, task: Dict[str, Any]) -> Dict[str, Any]:
        character_role = task.get("role", "主角")
        story_context = task.get("story_context", "")
        genre = task.get("genre", "通用")
        
        user_message = f"""请创建一个{character_role}角色：

故事背景：{story_context}
作品类型：{genre}

请输出完整的角色设定JSON。"""
        
        response = await self.generate(user_message, temperature=0.8)
        
        try:
            character_profile = json.loads(response["content"])
        except json.JSONDecodeError:
            character_profile = {"raw_content": response["content"]}
        
        character_name = character_profile.get("name", "未命名角色")
        
        await self.context_manager.update_character_state(
            project_id=task.get("project_id", "default"),
            character_name=character_name,
            state_update=character_profile
        )
        
        await self.context_manager.update_context(
            project_id=task.get("project_id", "default"),
            content=json.dumps(character_profile, ensure_ascii=False),
            content_type="character",
            metadata={"character_name": character_name, "role": character_role}
        )
        
        return {
            "status": "success",
            "character_profile": character_profile
        }
    
    async def develop_character(self, task: Dict[str, Any]) -> Dict[str, Any]:
        character_name = task.get("character_name", "")
        development_direction = task.get("development_direction", "")
        current_state = task.get("current_state", {})
        
        user_message = f"""请发展以下角色的设定：

角色姓名：{character_name}
当前状态：{json.dumps(current_state, ensure_ascii=False)}
发展方向：{development_direction}

请输出发展后的角色设定JSON。"""
        
        response = await self.generate(user_message, temperature=0.75)
        
        try:
            developed_character = json.loads(response["content"])
        except json.JSONDecodeError:
            developed_character = {"raw_content": response["content"]}
        
        await self.context_manager.update_character_state(
            project_id=task.get("project_id", "default"),
            character_name=character_name,
            state_update=developed_character
        )
        
        return {
            "status": "success",
            "developed_character": developed_character
        }
    
    async def build_relationships(self, task: Dict[str, Any]) -> Dict[str, Any]:
        characters = task.get("characters", [])
        story_context = task.get("story_context", "")
        
        user_message = f"""请为以下角色构建关系网络：

角色列表：
{json.dumps(characters, ensure_ascii=False, indent=2)}

故事背景：{story_context}

请输出角色关系网络JSON，包含每对角色之间的关系描述。"""
        
        response = await self.generate(user_message, temperature=0.75)
        
        try:
            relationships = json.loads(response["content"])
        except json.JSONDecodeError:
            relationships = {"raw_content": response["content"]}
        
        return {
            "status": "success",
            "relationships": relationships
        }
    
    async def generate_character_dialogue(
        self,
        character_profile: Dict[str, Any],
        situation: str,
        other_characters: List[Dict[str, Any]] = None
    ) -> str:
        user_message = f"""请为以下角色在特定情境下生成对话：

角色设定：
{json.dumps(character_profile, ensure_ascii=False, indent=2)}

情境：{situation}

其他在场角色：
{json.dumps(other_characters, ensure_ascii=False, indent=2) if other_characters else '无'}

请生成符合角色性格的对话内容。"""
        
        response = await self.generate(user_message, temperature=0.85)
        
        return response["content"]
    
    async def check_character_consistency(
        self,
        character_name: str,
        action_or_dialogue: str
    ) -> Dict[str, Any]:
        character_memories = await self.context_manager.memory_manager.get_character_memory(
            character_name
        )
        
        if not character_memories:
            return {"consistent": True, "message": "无历史记录，默认一致"}
        
        user_message = f"""请检查以下角色的行为/对话是否符合其设定：

角色姓名：{character_name}
历史记录：{json.dumps([m["content"] for m in character_memories[-3:]], ensure_ascii=False)}
待检查内容：{action_or_dialogue}

请输出JSON格式的分析结果，包含：
- consistent: true/false
- reason: 原因说明
- suggestions: 改进建议（如不一致）"""
        
        response = await self.generate(user_message, temperature=0.5)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"consistent": True, "raw_content": response["content"]}
