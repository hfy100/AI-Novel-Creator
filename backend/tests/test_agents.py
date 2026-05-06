"""Agent 单元测试（Mock MinimaxClient）"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from unittest.mock import MagicMock


class TestBaseAgent:
    """BaseAgent 基础功能测试"""

    def test_writer_agent_has_system_prompt(self):
        from agents.writer_agent import WriterAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = WriterAgent(minimax_client=mock_client, context_manager=mock_ctx)
        assert hasattr(agent, 'get_system_prompt')
        prompt = agent.get_system_prompt()
        assert isinstance(prompt, str)
        assert len(prompt) > 0

    def test_editor_agent_has_system_prompt(self):
        from agents.editor_agent import EditorAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = EditorAgent(minimax_client=mock_client, context_manager=mock_ctx)
        assert hasattr(agent, 'get_system_prompt')
        prompt = agent.get_system_prompt()
        assert isinstance(prompt, str)


class TestIntegrationAgent:
    """IntegrationAgent 辅助方法测试"""

    def test_summarize_characters(self):
        from agents.integration_agent import IntegrationAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        mock_mem = MagicMock()
        agent = IntegrationAgent(
            minimax_client=mock_client,
            context_manager=mock_ctx,
            memory_manager=mock_mem
        )
        chars = [
            {"name": "张三", "role": "protagonist", "personality": {"traits": ["勇敢"]}},
            {"name": "李四", "role": "antagonist", "personality": {"traits": ["阴险"]}}
        ]
        result = agent._summarize_characters(chars)
        # _summarize_characters 返回 List[Dict]，检查每个角色的 name 字段
        assert isinstance(result, list)
        names = [c["name"] for c in result]
        assert "张三" in names
        assert "李四" in names

    def test_format_dialogues(self):
        from agents.integration_agent import IntegrationAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        mock_mem = MagicMock()
        agent = IntegrationAgent(
            minimax_client=mock_client,
            context_manager=mock_ctx,
            memory_manager=mock_mem
        )
        dialogues = [
            {"turn": 1, "character": "张三", "dialogue": "你好！"},
            {"turn": 2, "character": "李四", "dialogue": "很高兴认识你。"}
        ]
        characters = [
            {"name": "张三", "role": "protagonist"},
            {"name": "李四", "role": "antagonist"}
        ]
        result = agent._format_dialogues(dialogues, characters)
        assert "张三" in result
        assert "你好" in result
