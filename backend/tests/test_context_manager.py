"""ContextManager 单元测试（已修复 async 方法）"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.context_manager import ContextManager
import pytest
import asyncio


@pytest.fixture
def cm():
    """每次测试使用独立的 ContextManager 实例"""
    manager = ContextManager()
    manager.MAX_CONTEXTS = 5  # 测试用小上限
    manager.MAX_HISTORY_PER_PROJECT = 10
    return manager


class TestCreateContext:
    @pytest.mark.asyncio
    async def test_create_new_context(self, cm):
        await cm.create_context("proj_1")
        assert "proj_1" in cm.contexts
        ctx = cm.contexts["proj_1"]
        assert ctx["project_id"] == "proj_1"
        assert "created_at" in ctx
        assert ctx["world_state"] == {}

    @pytest.mark.asyncio
    async def test_create_duplicate_context_no_overwrite(self, cm):
        await cm.create_context("proj_1")
        original_time = cm.contexts["proj_1"]["created_at"]
        await cm.create_context("proj_1")  # 不应覆盖
        assert cm.contexts["proj_1"]["created_at"] == original_time


class TestUpdateContext:
    @pytest.mark.asyncio
    async def test_update_adds_history(self, cm):
        await cm.create_context("proj_1")
        await cm.update_context("proj_1", "hello world", "test")
        assert len(cm.histories["proj_1"]) == 1
        assert cm.histories["proj_1"][0]["content"] == "hello world"

    @pytest.mark.asyncio
    async def test_update_creates_context_if_missing(self, cm):
        await cm.update_context("proj_1", "auto created", "test")
        assert "proj_1" in cm.contexts

    @pytest.mark.asyncio
    async def test_update_touches_updated_at(self, cm):
        await cm.create_context("proj_1")
        old_time = cm.contexts["proj_1"]["updated_at"]
        await asyncio.sleep(0.01)  # 等待一小段时间确保 updated_at 会变化
        await cm.update_context("proj_1", "new content", "test")
        assert cm.contexts["proj_1"]["updated_at"] >= old_time


class TestGetContext:
    @pytest.mark.asyncio
    async def test_get_existing(self, cm):
        await cm.create_context("proj_1")
        ctx = cm.get_context("proj_1")
        assert ctx is not None
        assert ctx["project_id"] == "proj_1"

    def test_get_missing_returns_none(self, cm):
        assert cm.get_context("nonexistent") is None


class TestGetHistory:
    @pytest.mark.asyncio
    async def test_get_history_with_type_filter(self, cm):
        await cm.create_context("proj_1")
        await cm.update_context("proj_1", "world_update", "worldbuilding")
        await cm.update_context("proj_1", "char_update", "character")
        await cm.update_context("proj_1", "world_update2", "worldbuilding")
        result = cm.get_history("proj_1", content_type="worldbuilding")
        assert len(result) == 2

    @pytest.mark.asyncio
    async def test_get_history_limit(self, cm):
        await cm.create_context("proj_1")
        for i in range(20):
            await cm.update_context("proj_1", f"content_{i}", "test")
        result = cm.get_history("proj_1", limit=5)
        assert len(result) == 5


class TestWorldAndCharacterState:
    @pytest.mark.asyncio
    async def test_update_world_state(self, cm):
        await cm.create_context("proj_1")
        await cm.update_world_state("proj_1", {"era": "现代都市"})
        assert cm.contexts["proj_1"]["world_state"]["era"] == "现代都市"

    @pytest.mark.asyncio
    async def test_update_character_state(self, cm):
        await cm.create_context("proj_1")
        await cm.update_character_state("proj_1", "张三", {"age": 25})
        state = cm.get_character_state("proj_1", "张三")
        assert state["age"] == 25

    @pytest.mark.asyncio
    async def test_update_story_state(self, cm):
        await cm.create_context("proj_1")
        await cm.update_story_state("proj_1", {"current_arc": "初出茅庐"})
        assert cm.contexts["proj_1"]["story_state"]["current_arc"] == "初出茅庐"


class TestEnforceLimits:
    @pytest.mark.asyncio
    async def test_evicts_oldest_when_over_limit(self, cm):
        """超过上限时触发淘汰（_enforce_limits在update_context时调用）"""
        for i in range(cm.MAX_CONTEXTS + 3):
            await cm.create_context(f"proj_{i}")
            await cm.update_context(f"proj_{i}", f"content_{i}", "test")  # 触发enforce_limits
        assert len(cm.contexts) <= cm.MAX_CONTEXTS

    @pytest.mark.asyncio
    async def test_trim_history(self, cm):
        await cm.create_context("proj_1")
        for i in range(cm.MAX_HISTORY_PER_PROJECT + 5):
            await cm.update_context("proj_1", f"content_{i}", "test")
        assert len(cm.histories["proj_1"]) <= cm.MAX_HISTORY_PER_PROJECT


class TestClearContext:
    @pytest.mark.asyncio
    async def test_clear_removes_context_and_history(self, cm):
        await cm.create_context("proj_1")
        await cm.update_context("proj_1", "some content", "test")
        await cm.clear_context("proj_1")
        assert "proj_1" not in cm.contexts
        assert "proj_1" not in cm.histories
