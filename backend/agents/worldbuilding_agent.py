from typing import Dict, Any, List, Optional
import json
from .base_agent import BaseAgent


class WorldbuildingAgent(BaseAgent):
    def __init__(self, minimax_client, context_manager):
        super().__init__(
            name="WorldbuildingAgent",
            minimax_client=minimax_client,
            context_manager=context_manager,
            description="世界观构建Agent"
        )
    
    def get_system_prompt(self) -> str:
        return """你是一位世界观构建专家，擅长创造完整、可信、富有魅力的虚构世界。

你的职责：
1. 构建世界的整体框架
2. 设计地理环境和生态系统
3. 创建社会结构和政治体系
4. 制定世界规则和法则
5. 编织历史脉络和文化背景

输出要求：
- 世界设定完整，逻辑自洽
- 细节丰富，增强沉浸感
- 规则清晰，支撑故事发展
- 文化多样，增加世界深度

请以JSON格式输出，包含以下字段：
{
    "world_name": "世界名称",
    "world_type": "世界类型（奇幻/科幻/现实等）",
    "geography": {
        "regions": ["区域1", "区域2"],
        "important_locations": [
            {"name": "地点名", "description": "描述", "significance": "重要性"}
        ]
    },
    "society": {
        "social_structure": "社会结构描述",
        "political_system": "政治体系",
        "economic_system": "经济体系",
        "cultures": ["文化1", "文化2"]
    },
    "rules": {
        "physical_laws": "物理法则",
        "magic_system": "魔法体系（如有）",
        "technology_level": "科技水平",
        "taboos": ["禁忌1", "禁忌2"]
    },
    "history": {
        "timeline": ["历史事件1", "历史事件2"],
        "major_events": ["重大事件1", "重大事件2"],
        "legends": ["传说1", "传说2"]
    },
    "factions": [
        {"name": "势力名", "goals": "目标", "characteristics": "特点"}
    ],
    "creatures": ["生物1", "生物2"],
    "items": ["重要物品1", "重要物品2"]
}"""
    
    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        action = task.get("action", "create")
        
        if action == "create":
            return await self.create_world(task)
        elif action == "expand":
            return await self.expand_world(task)
        elif action == "detail":
            return await self.add_details(task)
        else:
            return {"error": f"Unknown action: {action}"}
    
    async def create_world(self, task: Dict[str, Any]) -> Dict[str, Any]:
        world_concept = task.get("concept", "")
        genre = task.get("genre", "奇幻")
        themes = task.get("themes", [])
        
        user_message = f"""请根据以下概念创建完整的世界观：

世界概念：{world_concept}
作品类型：{genre}
主题元素：{', '.join(themes) if themes else '无特定主题'}

请输出完整的世界观设定JSON。"""
        
        response = await self.generate(user_message, temperature=0.8)
        
        try:
            world_setting = json.loads(response["content"])
        except json.JSONDecodeError:
            world_setting = {"raw_content": response["content"]}
        
        world_name = world_setting.get("world_name", "未命名世界")
        
        await self.context_manager.update_world_state(task.get("project_id", "default"), world_setting)
        
        await self.context_manager.update_context(
            project_id=task.get("project_id", "default"),
            content=json.dumps(world_setting, ensure_ascii=False),
            content_type="world",
            metadata={"world_name": world_name}
        )
        
        return {
            "status": "success",
            "world_setting": world_setting
        }
    
    async def expand_world(self, task: Dict[str, Any]) -> Dict[str, Any]:
        current_world = task.get("current_world", {})
        expand_area = task.get("expand_area", "")
        
        user_message = f"""请扩展以下世界观的特定领域：

当前世界观：
{json.dumps(current_world, ensure_ascii=False, indent=2)}

需要扩展的领域：{expand_area}

请输出扩展后的世界观设定JSON。"""
        
        response = await self.generate(user_message, temperature=0.75)
        
        try:
            expanded_world = json.loads(response["content"])
        except json.JSONDecodeError:
            expanded_world = {"raw_content": response["content"]}
        
        return {
            "status": "success",
            "expanded_world": expanded_world
        }
    
    async def add_details(self, task: Dict[str, Any]) -> Dict[str, Any]:
        world_setting = task.get("world_setting", {})
        detail_type = task.get("detail_type", "")
        context = task.get("context", "")
        
        user_message = f"""请为以下世界观添加详细设定：

世界观：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

详细类型：{detail_type}
上下文：{context}

请输出详细的设定内容。"""
        
        response = await self.generate(user_message, temperature=0.75)
        
        try:
            details = json.loads(response["content"])
        except json.JSONDecodeError:
            details = {"raw_content": response["content"]}
        
        return {
            "status": "success",
            "details": details
        }
    
    async def generate_location_description(
        self,
        location_name: str,
        world_setting: Dict[str, Any],
        detail_level: str = "medium"
    ) -> str:
        user_message = f"""请为以下地点生成详细描述：

地点名称：{location_name}
世界观背景：{json.dumps(world_setting, ensure_ascii=False)}
详细程度：{detail_level}

请生成地点的详细描述，包括外观、氛围、特色等。"""
        
        response = await self.generate(user_message, temperature=0.8)
        
        return response["content"]
    
    async def create_faction(
        self,
        faction_type: str,
        world_setting: Dict[str, Any],
        story_context: str = ""
    ) -> Dict[str, Any]:
        user_message = f"""请在以下世界观中创建一个{faction_type}势力：

世界观：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

故事背景：{story_context}

请输出完整的势力设定JSON，包含：
- 势力名称
- 组织结构
- 核心目标
- 主要成员
- 与其他势力的关系
- 特色和风格"""
        
        response = await self.generate(user_message, temperature=0.8)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"raw_content": response["content"]}
    
    async def check_world_consistency(
        self,
        world_setting: Dict[str, Any],
        event_or_element: str
    ) -> Dict[str, Any]:
        user_message = f"""请检查以下事件/元素是否符合世界观设定：

世界观：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

待检查内容：{event_or_element}

请输出JSON格式的分析结果，包含：
- consistent: true/false
- conflicts: 冲突点（如有）
- suggestions: 修改建议"""
        
        response = await self.generate(user_message, temperature=0.5)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"consistent": True, "raw_content": response["content"]}
