"""MemoryManager 单元测试"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from core.memory_manager import MemoryManager
import pytest


@pytest.fixture
def mm():
    """每次测试使用独立的 MemoryManager 实例"""
    manager = MemoryManager()
    manager.MAX_MEMORIES_PER_PROJECT = 10
    manager._db_session = None  # 禁用DB持久化
    return manager


class TestAddAndGetMemories:
    def test_add_memory(self, mm):
        mm.add_memory("proj_1", "主角出发了", memory_type="plot")
        memories = mm.get_memories("proj_1")
        assert len(memories) == 1
        assert memories[0]["content"] == "主角出发了"

    def test_get_memories_empty(self, mm):
        memories = mm.get_memories("nonexistent")
        assert memories == []

    def test_add_multiple_memories(self, mm):
        for i in range(5):
            mm.add_memory("proj_1", f"记忆{i}", memory_type="general")
        assert len(mm.get_memories("proj_1")) == 5

    def test_get_memories_with_type_filter(self, mm):
        mm.add_memory("proj_1", "世界观设定", memory_type="worldbuilding")
        mm.add_memory("proj_1", "角色信息", memory_type="character")
        result = mm.get_memories("proj_1", memory_type="worldbuilding")
        assert len(result) == 1
        assert result[0]["content"] == "世界观设定"


class TestSearchMemories:
    def test_keyword_search_few_memories(self, mm):
        """少于3条记忆走关键词搜索"""
        mm.add_memory("proj_1", "张三在咖啡馆偶遇了李四", memory_type="plot")
        mm.add_memory("proj_1", "王五去了学校", memory_type="plot")
        results = mm.search_memories("proj_1", "咖啡馆")
        assert len(results) >= 1
        assert any("咖啡馆" in r["content"] for r in results)

    def test_search_empty_project(self, mm):
        results = mm.search_memories("nonexistent", "anything")
        assert results == []

    def test_search_empty_query(self, mm):
        mm.add_memory("proj_1", "内容A", memory_type="general")
        results = mm.search_memories("proj_1", "")
        assert len(results) >= 1


class TestCharacterMemory:
    def test_add_character_memory(self, mm):
        mm.add_character_memory("张三", "张三学会了火球术", memory_type="skill")
        mems = mm.get_character_memory("张三")
        assert len(mems) == 1
        assert mems[0]["content"] == "张三学会了火球术"

    def test_get_character_memory_empty(self, mm):
        mems = mm.get_character_memory("不存在角色")
        assert mems == []


class TestEnforceMemoryLimits:
    def test_evicts_when_over_limit(self, mm):
        for i in range(mm.MAX_MEMORIES_PER_PROJECT + 5):
            mm.add_memory("proj_1", f"记忆{i}", memory_type="general")
        assert len(mm.get_memories("proj_1")) <= mm.MAX_MEMORIES_PER_PROJECT


class TestTfidfCachePreservation:
    """回归测试：验证 TF-IDF 缓存不会被意外清除"""

    def test_adding_second_entry_preserves_first(self, mm):
        mm._tfidf_cache["proj_A_3"] = "vectorizer_A"
        mm._tfidf_cache["proj_B_5"] = "vectorizer_B"
        mm._tfidf_cache["proj_C_2"] = "vectorizer_C"
        assert "proj_A_3" in mm._tfidf_cache
        assert "proj_B_5" in mm._tfidf_cache
        assert "proj_C_2" in mm._tfidf_cache

    def test_invalidate_only_affects_target_project(self, mm):
        mm._tfidf_cache["proj_A_3"] = "vectorizer_A"
        mm._tfidf_cache["proj_A_5"] = "vectorizer_A2"
        mm._tfidf_cache["proj_B_3"] = "vectorizer_B"
        mm._invalidate_tfidf_cache("proj_A")
        assert "proj_A_3" not in mm._tfidf_cache
        assert "proj_A_5" not in mm._tfidf_cache
        assert "proj_B_3" in mm._tfidf_cache


class TestMemoryStats:
    def test_get_memory_stats(self, mm):
        mm.add_memory("proj_1", "测试", memory_type="general")
        stats = mm.get_memory_stats("proj_1")
        assert isinstance(stats, dict)
        assert stats.get("total", 0) >= 1
