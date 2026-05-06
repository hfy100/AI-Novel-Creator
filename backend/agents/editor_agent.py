from typing import Dict, Any, List, Optional
import json
import re
from .base_agent import BaseAgent


class EditorAgent(BaseAgent):
    def __init__(self, minimax_client, context_manager):
        super().__init__(
            name="EditorAgent",
            minimax_client=minimax_client,
            context_manager=context_manager,
            description="内容编辑Agent"
        )
    
    def get_system_prompt(self) -> str:
        return """你是一位专业的小说编辑，擅长发现和改进文本中的问题，提升作品质量。

你的职责：
1. 检查情节逻辑和连贯性
2. 审核人物行为的一致性
3. 优化文字表达和文笔
4. 把控故事节奏和张力
5. 纠正语法和用词错误

编辑原则：
- 保持作者原有风格
- 尊重故事的核心创意
- 提供建设性的修改建议
- 注重细节但不拘泥于细节

输出格式：
请以JSON格式输出编辑意见，包含：
{
    "overall_assessment": "总体评价",
    "issues": [
        {
            "type": "问题类型",
            "location": "位置描述",
            "description": "问题描述",
            "suggestion": "修改建议"
        }
    ],
    "strengths": ["优点1", "优点2"],
    "improvements": ["改进建议1", "改进建议2"],
    "revised_content": "修改后的内容（如适用）"
}"""
    
    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        action = task.get("action", "review")
        
        if action == "review":
            return await self.review_content(task)
        elif action == "polish":
            return await self.polish_content(task)
        elif action == "check_consistency":
            return await self.check_consistency(task)
        else:
            return {"error": f"Unknown action: {action}"}
    
    async def review_content(self, task: Dict[str, Any]) -> Dict[str, Any]:
        content = task.get("content", "")
        review_aspects = task.get("review_aspects", ["all"])
        context = task.get("context", {})
        
        aspects_text = "、".join(review_aspects) if "all" not in review_aspects else "所有方面"
        
        user_message = f"""请从以下方面审查内容：{aspects_text}

内容：
{content}

上下文：
{json.dumps(context, ensure_ascii=False, indent=2)}

请提供详细的审查意见。"""
        
        response = await self.generate(user_message, temperature=0.6)
        
        try:
            review_result = json.loads(response["content"])
        except json.JSONDecodeError:
            review_result = {"raw_content": response["content"]}
        
        return {
            "status": "success",
            "review_result": review_result
        }
    
    async def polish_content(self, task: Dict[str, Any]) -> Dict[str, Any]:
        content = task.get("content", "")
        polish_focus = task.get("polish_focus", "文笔优化")
        style_requirements = task.get("style_requirements", "")
        
        user_message = f"""请润色以下内容：

原文：
{content}

润色重点：{polish_focus}
风格要求：{style_requirements}

请输出润色后的内容，并说明主要修改点。"""
        
        response = await self.generate(user_message, temperature=0.7)
        
        try:
            polish_result = json.loads(response["content"])
        except json.JSONDecodeError:
            polish_result = {
                "revised_content": response["content"],
                "changes": ["进行了整体润色"]
            }
        
        return {
            "status": "success",
            "polish_result": polish_result
        }
    
    async def check_consistency(self, task: Dict[str, Any]) -> Dict[str, Any]:
        content = task.get("content", "")
        character_profiles = task.get("character_profiles", {})
        world_setting = task.get("world_setting", {})
        previous_content = task.get("previous_content", "")
        
        user_message = f"""请检查以下内容的一致性：

待检查内容：
{content}

角色设定：
{json.dumps(character_profiles, ensure_ascii=False, indent=2)}

世界观设定：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

前文内容（摘要）：
{previous_content[:500] if previous_content else '无'}

请检查并指出任何不一致的地方。"""
        
        response = await self.generate(user_message, temperature=0.5)
        
        try:
            consistency_check = json.loads(response["content"])
        except json.JSONDecodeError:
            consistency_check = {"raw_content": response["content"]}
        
        return {
            "status": "success",
            "consistency_check": consistency_check
        }
    
    async def suggest_improvements(
        self,
        content: str,
        improvement_type: str = "all"
    ) -> Dict[str, Any]:
        user_message = f"""请为以下内容提供改进建议：

内容：
{content}

改进类型：{improvement_type}

请提供具体的改进建议。"""
        
        response = await self.generate(user_message, temperature=0.7)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"suggestions": response["content"]}
    
    async def check_pacing(self, content: str) -> Dict[str, Any]:
        user_message = f"""请分析以下内容的节奏：

内容：
{content}

请分析故事节奏，指出：
1. 节奏是否合适
2. 哪些部分过快或过慢
3. 如何调整节奏
4. 张力分布是否合理"""
        
        response = await self.generate(user_message, temperature=0.6)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"analysis": response["content"]}
    
    async def check_dialogue(
        self,
        content: str,
        characters: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        user_message = f"""请检查以下内容中的对话：

内容：
{content}

角色信息：
{json.dumps(characters, ensure_ascii=False, indent=2)}

请检查：
1. 对话是否符合人物性格
2. 对话是否自然流畅
3. 对话是否推动了情节
4. 是否存在不必要的对话"""
        
        response = await self.generate(user_message, temperature=0.6)
        
        try:
            return json.loads(response["content"])
        except json.JSONDecodeError:
            return {"dialogue_review": response["content"]}
    
    async def remove_ai_traces(self, content: str) -> str:
        ai_patterns = [
            r'然而，',
            r'但是，',
            r'因此，',
            r'总之，',
            r'综上所述',
            r'值得注意的是',
            r'不可否认的是',
            r'换句话说',
            r'从某种意义上说'
        ]
        
        user_message = f"""请去除以下内容中的AI写作痕迹，使其更像人类作家的作品：

内容：
{content}

要求：
1. 避免过于规整的句式
2. 减少刻板的过渡词
3. 增加语言的变化性和随机性
4. 保持内容的完整性

请输出修改后的内容："""
        
        response = await self.generate(user_message, temperature=0.75)
        
        return response["content"]
    
    async def enhance_description(
        self,
        content: str,
        enhancement_type: str = "细节"
    ) -> str:
        user_message = f"""请增强以下内容的描写：

原文：
{content}

增强类型：{enhancement_type}

请添加更多细节和感官描写，使内容更加生动。"""
        
        response = await self.generate(user_message, temperature=0.8)
        
        return response["content"]
