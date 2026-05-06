"""ContextManager 单元测试"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.context_manager import ContextManager
import pytest


@pytest.fixture
def cm():
    """每次测试使用独立的 ContextManager 实例"""
    manager = ContextManager()
    manager.MAX_CONTEXTS = 5  # 测试用小上限
    manager.MAX_HISTORY_PER_PROJECT = 10
    return manager


class TestCreateContext:
    def test_create_new_context(self, cm):
        cm.create_context("proj_1")
        assert "proj_1" in cm.contexts
        ctx = cm.contexts["proj_1"]
        assert ctx["project_id"] == "proj_1"
        assert "created_at" in ctx
        assert ctx["world_state"] == {}

    def test_create_duplicate_context_no_overwrite(self, cm):
        cm.create_context("proj_1")
        original_time = cm.contexts["proj_1"]["created_at"]
        cm.create_context("proj_1")  # 不应覆盖
        assert cm.contexts["proj_1"]["created_at"] == original_time


class TestUpdateContext:
    def test_update_adds_history(self, cm):
        cm.create_context("proj_1")
        cm.update_context("proj_1", "hello world", "test")
        assert len(cm.histories["proj_1"]) == 1
        assert cm.histories["proj_1"][0]["content"] == "hello world"

    def test_update_creates_context_if_missing(self, cm):
        cm.update_context("proj_1", "auto created", "test")
        assert "proj_1" in cm.contexts

    def test_update_touches_updated_at(self, cm):
        cm.create_context("proj_1")
        old_time = cm.contexts["proj_1"]["updated_at"]
        cm.update_context("proj_1", "new content", "test")
        assert cm.contexts["proj_1"]["updated_at"] >= old_time


class TestGetContext:
    def test_get_existing(self, cm):
        cm.create_context("proj_1")
        ctx = cm.get_context("proj_1")
        assert ctx is not None
        assert ctx["project_id"] == "proj_1"

    def test_get_missing_returns_none(self, cm):
        assert cm.get_context("nonexistent") is None


class TestGetHistory:
    def test_get_history_with_type_filter(self, cm):
        cm.create_context("proj_1")
        cm.update_context("proj_1", "world_update", "worldbuilding")
        cm.update_context("proj_1", "char_update", "character")
        cm.update_context("proj_1", "world_update2", "worldbuilding")
        result = cm.get_history("proj_1", content_type="worldbuilding")
        assert len(result) == 2

    def test_get_history_limit(self, cm):
        cm.create_context("proj_1")
        for i in range(20):
            cm.update_context("proj_1", f"content_{i}", "test")
        result = cm.get_history("proj_1", limit=5)
        assert len(result) == 5


class TestWorldAndCharacterState:
    def test_update_world_state(self, cm):
        cm.create_context("proj_1")
        cm.update_world_state("proj_1", {"era": "现代都市"})
        assert cm.contexts["proj_1"]["world_state"]["era"] == "现代都市"

    def test_update_character_state(self, cm):
        cm.create_context("proj_1")
        cm.update_character_state("proj_1", "张三", {"age": 25})
        state = cm.get_character_state("proj_1", "张三")
        assert state["age"] == 25

    def test_update_story_state(self, cm):
        cm.create_context("proj_1")
        cm.update_story_state("proj_1", {"current_arc": "初出茅庐"})
        assert cm.contexts["proj_1"]["story_state"]["current_arc"] == "初出茅庐"


class TestEnforceLimits:
    def test_evicts_oldest_when_over_limit(self, cm):
        """超过上限时触发淘汰（_enforce_limits在update_context时调用）"""
        for i in range(cm.MAX_CONTEXTS + 3):
            cm.create_context(f"proj_{i}")
            cm.update_context(f"proj_{i}", f"content_{i}", "test")  # 触发enforce_limits
        assert len(cm.contexts) <= cm.MAX_CONTEXTS

    def test_trim_history(self, cm):
        cm.create_context("proj_1")
        for i in range(cm.MAX_HISTORY_PER_PROJECT + 5):
            cm.update_context("proj_1", f"content_{i}", "test")
        assert len(cm.histories["proj_1"]) <= cm.MAX_HISTORY_PER_PROJECT


class TestClearContext:
    def test_clear_removes_context_and_history(self, cm):
        cm.create_context("proj_1")
        cm.update_context("proj_1", "some content", "test")
        cm.clear_context("proj_1")
        assert "proj_1" not in cm.contexts
        assert "proj_1" not in cm.histories
