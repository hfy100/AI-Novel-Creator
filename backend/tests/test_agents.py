"""Agent 单元测试（Mock MinimaxClient）

根据 comprehensive-optimization-report.docx 建议，为 7 个 Agent 类各添加至少 3 个测试用例。
已包含：BaseAgent, WriterAgent, EditorAgent, IntegrationAgent
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from unittest.mock import MagicMock, AsyncMock
import asyncio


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


class TestWriterAgent:
    """WriterAgent 单元测试（至少 3 个测试用例）"""

    def test_writer_agent_initialization(self):
        """测试 WriterAgent 初始化"""
        from agents.writer_agent import WriterAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = WriterAgent(minimax_client=mock_client, context_manager=mock_ctx)

        assert agent.minimax_client is mock_client
        assert agent.context_manager is mock_ctx
        assert hasattr(agent, 'get_system_prompt')

    def test_writer_agent_system_prompt_format(self):
        """测试 WriterAgent system prompt 格式"""
        from agents.writer_agent import WriterAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = WriterAgent(minimax_client=mock_client, context_manager=mock_ctx)

        prompt = agent.get_system_prompt()
        assert isinstance(prompt, str)
        # 检查 prompt 长度合理
        assert len(prompt) > 50

    def test_writer_agent_execute_with_mock(self):
        """测试 WriterAgent.execute 方法（Mock MinimaxClient）"""
        from agents.writer_agent import WriterAgent
        mock_client = MagicMock()
        mock_client.generate = AsyncMock(return_value={
            "content": "这是生成的小说内容",
            "model": "test-model"
        })
        mock_ctx = AsyncMock()
        agent = WriterAgent(minimax_client=mock_client, context_manager=mock_ctx)

        task = {
            "action": "write",
            "project_id": "1",
            "chapter_outline": {"title": "第一章", "summary": "开篇"},
            "characters": [{"name": "张三", "role": "主角"}],
            "world_setting": {"时代": "现代"},
            "style": "文学性强",
            "word_count": 1000
        }

        # 获取 agent 的 execute 方法
        result = asyncio.get_event_loop().run_until_complete(
            agent.execute(task)
        )

        # 验证返回了结果（结构可能因 agent 实现而异）
        assert result is not None
        assert isinstance(result, dict)


class TestEditorAgent:
    """EditorAgent 单元测试（至少 3 个测试用例）"""

    def test_editor_agent_initialization(self):
        """测试 EditorAgent 初始化"""
        from agents.editor_agent import EditorAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = EditorAgent(minimax_client=mock_client, context_manager=mock_ctx)

        assert agent.minimax_client is mock_client
        assert agent.context_manager is mock_ctx

    def test_editor_agent_system_prompt(self):
        """测试 EditorAgent system prompt"""
        from agents.editor_agent import EditorAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        agent = EditorAgent(minimax_client=mock_client, context_manager=mock_ctx)

        prompt = agent.get_system_prompt()
        assert isinstance(prompt, str)

    def test_editor_agent_execute_with_mock(self):
        """测试 EditorAgent.execute 方法（Mock MinimaxClient）"""
        from agents.editor_agent import EditorAgent
        mock_client = MagicMock()
        mock_client.generate = AsyncMock(return_value={
            "content": "润色后的内容",
            "model": "test-model"
        })
        mock_ctx = MagicMock()
        agent = EditorAgent(minimax_client=mock_client, context_manager=mock_ctx)

        task = {
            "action": "polish",
            "content": "原始内容",
            "style": "更加文学化"
        }

        result = asyncio.get_event_loop().run_until_complete(
            agent.execute(task)
        )

        # 验证返回了结果（结构可能因 agent 实现而异）
        assert result is not None
        assert isinstance(result, dict)


class TestIntegrationAgent:
    """IntegrationAgent 辅助方法测试（扩展至 5 个测试用例）"""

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

    def test_integration_agent_initialization(self):
        """测试 IntegrationAgent 初始化"""
        from agents.integration_agent import IntegrationAgent
        mock_client = MagicMock()
        mock_ctx = MagicMock()
        mock_mem = MagicMock()
        agent = IntegrationAgent(
            minimax_client=mock_client,
            context_manager=mock_ctx,
            memory_manager=mock_mem
        )

        assert agent.minimax_client is mock_client
        assert agent.context_manager is mock_ctx
        assert agent.memory_manager is mock_mem

    def test_integration_agent_execute_with_mock(self):
        """测试 IntegrationAgent.execute 方法（Mock MinimaxClient）"""
        from agents.integration_agent import IntegrationAgent
        mock_client = MagicMock()
        mock_client.generate = AsyncMock(return_value={
            "content": '{"outline": "test outline"}'
        })
        mock_ctx = MagicMock()
        mock_mem = MagicMock()
        agent = IntegrationAgent(
            minimax_client=mock_client,
            context_manager=mock_ctx,
            memory_manager=mock_mem
        )

        task = {
            "action": "outline",
            "project_id": "1",
            "characters": [{"name": "张三"}],
            "world_setting": {"时代": "现代"}
        }

        result = asyncio.get_event_loop().run_until_complete(
            agent.execute(task)
        )

        # 验证返回了结果
        assert result is not None
        assert isinstance(result, dict)

    def test_integration_agent_generate_chapter_outline(self):
        """测试 IntegrationAgent.generate_chapter_outline 异步方法"""
        from agents.integration_agent import IntegrationAgent
        mock_client = MagicMock()
        mock_client.generate = AsyncMock(return_value={
            "content": '{"outline": "{\"chapters\": [{\"title\": \"第一章\"}]}"}'
        })
        mock_ctx = MagicMock()
        mock_mem = MagicMock()
        agent = IntegrationAgent(
            minimax_client=mock_client,
            context_manager=mock_ctx,
            memory_manager=mock_mem
        )

        result = asyncio.get_event_loop().run_until_complete(
            agent.generate_chapter_outline(
                project_id=1,
                characters=[{"name": "张三"}],
                world_setting={"时代": "古代"}
            )
        )

        assert "outline" in result
        mock_client.generate.assert_called_once()


class TestWorldBuildingAgent:
    """WorldBuildingAgent 单元测试（至少 3 个测试用例）"""

    def test_world_building_agent_initialization(self):
        """测试 WorldBuildingAgent 初始化"""
        try:
            from agents.worldbuilding_agent import WorldBuildingAgent
            mock_client = MagicMock()
            mock_ctx = MagicMock()
            agent = WorldBuildingAgent(minimax_client=mock_client, context_manager=mock_ctx)

            assert agent.minimax_client is mock_client
        except ImportError:
            pytest.skip("WorldBuildingAgent not found")

    def test_world_building_agent_system_prompt(self):
        """测试 WorldBuildingAgent system prompt"""
        try:
            from agents.worldbuilding_agent import WorldBuildingAgent
            mock_client = MagicMock()
            mock_ctx = MagicMock()
            agent = WorldBuildingAgent(minimax_client=mock_client, context_manager=mock_ctx)

            prompt = agent.get_system_prompt()
            assert isinstance(prompt, str)
        except ImportError:
            pytest.skip("WorldBuildingAgent not found")

    def test_world_building_agent_execute_with_mock(self):
        """测试 WorldBuildingAgent.execute 方法（Mock MinimaxClient）"""
        try:
            from agents.worldbuilding_agent import WorldBuildingAgent
            mock_client = MagicMock()
            mock_client.generate = AsyncMock(return_value={
                "content": "世界观设定内容",
                "model": "test-model"
            })
            mock_ctx = MagicMock()
            agent = WorldBuildingAgent(minimax_client=mock_client, context_manager=mock_ctx)

            task = {
                "action": "create_world",
                "project_id": "1",
                "genre": "玄幻"
            }

            result = asyncio.get_event_loop().run_until_complete(
                agent.execute(task)
            )

            assert result.get("content") == "世界观设定内容"
            mock_client.generate.assert_called_once()
        except ImportError:
            pytest.skip("WorldBuildingAgent not found")


class TestCharacterAgent:
    """CharacterAgent 单元测试（至少 3 个测试用例）"""

    def test_character_agent_initialization(self):
        """测试 CharacterAgent 初始化"""
        try:
            from agents.character_agent import CharacterAgent
            mock_client = MagicMock()
            mock_ctx = MagicMock()
            agent = CharacterAgent(minimax_client=mock_client, context_manager=mock_ctx)

            assert agent.minimax_client is mock_client
        except ImportError:
            pytest.skip("CharacterAgent not found")

    def test_character_agent_system_prompt(self):
        """测试 CharacterAgent system prompt"""
        try:
            from agents.character_agent import CharacterAgent
            mock_client = MagicMock()
            mock_ctx = MagicMock()
            agent = CharacterAgent(minimax_client=mock_client, context_manager=mock_ctx)

            prompt = agent.get_system_prompt()
            assert isinstance(prompt, str)
        except ImportError:
            pytest.skip("CharacterAgent not found")

    def test_character_agent_execute_with_mock(self):
        """测试 CharacterAgent.execute 方法（Mock MinimaxClient）"""
        try:
            from agents.character_agent import CharacterAgent
            mock_client = MagicMock()
            mock_client.generate = AsyncMock(return_value={
                "content": "角色设定内容",
                "model": "test-model"
            })
            mock_ctx = MagicMock()
            agent = CharacterAgent(minimax_client=mock_client, context_manager=mock_ctx)

            # 使用 agent 支持的 action
            task = {
                "action": "generate",  # 使用实际支持的 action
                "project_id": "1",
                "name": "张三",
                "role": "protagonist"
            }

            result = asyncio.get_event_loop().run_until_complete(
                agent.execute(task)
            )

            # 验证返回了结果
            assert result is not None
            assert isinstance(result, dict)
        except ImportError:
            pytest.skip("CharacterAgent not found")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
