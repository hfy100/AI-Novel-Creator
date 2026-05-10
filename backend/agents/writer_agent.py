from typing import Dict, Any, List, Optional, AsyncIterator
import json
from .base_agent import BaseAgent


class WriterAgent(BaseAgent):
    def __init__(self, minimax_client, context_manager):
        super().__init__(
            name="WriterAgent",
            minimax_client=minimax_client,
            context_manager=context_manager,
            description="小说创作Agent",
            max_tokens=4096
        )
    
    def get_system_prompt(self) -> str:
        return """你是一位才华横溢的小说作家，擅长创作引人入胜、文笔优美的故事。

你的写作原则：
1. 情节推进自然流畅，张弛有度
2. 人物刻画细腻生动，性格鲜明
3. 对话符合人物身份，自然真实
4. 描写富有画面感，细节丰富
5. 节奏把控精准，引人入胜

写作技巧：
- 善用细节描写增强真实感
- 通过对话展现人物性格
- 适当使用伏笔和暗示
- 注意场景转换的自然性
- 保持叙事视角的一致性

请直接输出小说正文内容，不需要额外的说明或标注。"""
    
    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        action = task.get("action", "write")
        
        if action == "write":
            return await self.write_content(task)
        elif action == "continue":
            return await self.continue_writing(task)
        elif action == "rewrite":
            return await self.rewrite_content(task)
        else:
            return {"error": f"Unknown action: {action}"}
    
    async def write_content(
        self,
        task: Dict[str, Any],
        stream: bool = False
    ) -> Dict[str, Any]:
        chapter_outline = task.get("chapter_outline", {})
        characters = task.get("characters", [])
        world_setting = task.get("world_setting", {})
        style = task.get("style", "文学性强的小说风格")
        word_count = task.get("word_count", 3000)
        
        user_message = f"""请根据以下大纲创作小说章节：

章节大纲：
{json.dumps(chapter_outline, ensure_ascii=False, indent=2)}

出场角色：
{json.dumps(characters, ensure_ascii=False, indent=2)}

世界观设定：
{json.dumps(world_setting, ensure_ascii=False, indent=2)}

写作风格：{style}
目标字数：约{word_count}字

请开始创作："""
        
        if stream:
            return await self.generate(
                user_message=user_message,
                temperature=0.85,
                stream=True
            )
        else:
            response = await self.generate(
                user_message=user_message,
                temperature=0.85
            )
            
            if "error" in response and response.get("content", "") == "":
                return {
                    "status": "error",
                    "content": "",
                    "word_count": 0,
                    "message": f"AI generation error: {response.get('error', 'Unknown error')}"
                }
            
            content = response.get("content", "")
            
            import re as _re
            content = _re.sub(r'<!--[\s\S]*?-->', '', content)
            
            chapter_marker = _re.search(r'\n#{1,3}\s*第\d+章', content)
            if chapter_marker:
                narrative_start = chapter_marker.start()
                if narrative_start > 0:
                    before = content[:narrative_start].strip()
                    chinese_in_before = len(_re.findall(r'[\u4e00-\u9fff]', before))
                    chinese_in_after = len(_re.findall(r'[\u4e00-\u9fff]', content[narrative_start:]))
                    if chinese_in_after > chinese_in_before * 0.5:
                        content = content[narrative_start:].strip()
            
            narrative_line = _re.search(r'[\u4e00-\u9fff]{30,}', content)
            if narrative_line and narrative_line.start() > 0:
                before = content[:narrative_line.start()]
                if any(kw in before for kw in ['我会', '我需要', '让我', '用户', '考虑到', '由于', '我将', '基于']):
                    content = content[narrative_line.start():].strip()
            
            await self.context_manager.update_context(
                project_id=task.get("project_id", "default"),
                content=content,
                content_type="chapter",
                metadata={
                    "chapter": chapter_outline.get("chapter_number", 1),
                    "word_count": len(content)
                }
            )
            
            return {
                "status": "success",
                "content": content,
                "word_count": len(content)
            }
    
    async def continue_writing(
        self,
        task: Dict[str, Any],
        stream: bool = False
    ) -> Dict[str, Any]:
        previous_content = task.get("previous_content", "")
        plot_direction = task.get("plot_direction", "")
        characters = task.get("characters", [])
        word_count = task.get("word_count", 2000)
        
        user_message = f"""请续写以下内容：

前文：
{previous_content[-2000:]}

情节方向：{plot_direction}

当前场景角色：
{json.dumps(characters, ensure_ascii=False, indent=2)}

续写字数：约{word_count}字

请自然地续写故事："""
        
        if stream:
            return await self.generate(
                user_message=user_message,
                temperature=0.8,
                stream=True
            )
        else:
            response = await self.generate(
                user_message=user_message,
                temperature=0.8
            )
            
            content = response["content"]
            
            return {
                "status": "success",
                "content": content,
                "word_count": len(content)
            }
    
    async def rewrite_content(
        self,
        task: Dict[str, Any]
    ) -> Dict[str, Any]:
        original_content = task.get("original_content", "")
        rewrite_instructions = task.get("rewrite_instructions", "")
        preserve_elements = task.get("preserve_elements", [])
        
        user_message = f"""请根据要求重写以下内容：

原文：
{original_content}

重写要求：{rewrite_instructions}

需要保留的元素：
{', '.join(preserve_elements) if preserve_elements else '无特定要求'}

请输出重写后的内容："""
        
        response = await self.generate(
            user_message=user_message,
            temperature=0.75
        )
        
        content = response["content"]
        
        return {
            "status": "success",
            "content": content,
            "word_count": len(content)
        }
    
    async def write_scene(
        self,
        scene_description: str,
        characters: List[Dict[str, Any]],
        mood: str = "中性",
        detail_level: str = "详细"
    ) -> str:
        user_message = f"""请创作一个场景：

场景描述：{scene_description}
场景氛围：{mood}
详细程度：{detail_level}

出场角色：
{json.dumps(characters, ensure_ascii=False, indent=2)}

请创作这个场景："""
        
        response = await self.generate(
            user_message=user_message,
            temperature=0.85
        )
        
        return response["content"]
    
    async def write_dialogue(
        self,
        characters: List[Dict[str, Any]],
        context: str,
        conversation_goal: str
    ) -> str:
        user_message = f"""请创作一段对话：

对话角色：
{json.dumps(characters, ensure_ascii=False, indent=2)}

对话背景：{context}
对话目的：{conversation_goal}

请创作自然流畅的对话内容："""
        
        response = await self.generate(
            user_message=user_message,
            temperature=0.9
        )
        
        return response["content"]
    
    async def expand_description(
        self,
        brief_description: str,
        expansion_type: str = "环境",
        style: str = "细腻写实"
    ) -> str:
        user_message = f"""请扩展以下简短描述：

简短描述：{brief_description}
扩展类型：{expansion_type}
风格要求：{style}

请扩展为详细的描写段落："""
        
        response = await self.generate(
            user_message=user_message,
            temperature=0.85
        )
        
        return response["content"]
    
    async def adjust_style(
        self,
        content: str,
        target_style: str
    ) -> str:
        user_message = f"""请将以下内容调整为{target_style}风格：

原文：
{content}

请输出调整后的内容："""
        
        response = await self.generate(
            user_message=user_message,
            temperature=0.7
        )
        
        return response["content"]
