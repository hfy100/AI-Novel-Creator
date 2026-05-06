"""核心模块单元测试"""
import pytest
from core.quality_metrics import QualityMetrics
from core.task_manager import TaskManager, TaskStatus


class TestQualityMetrics:
    """质量分析测试"""

    def test_analyze_valid_text(self):
        result = QualityMetrics.analyze("张三站在村口，望着远方的山脉。他深吸一口气，踏上了旅程。")
        assert "quality_score" in result
        assert "char_count" in result
        assert result["char_count"] > 0

    def test_analyze_empty_text(self):
        result = QualityMetrics.analyze("")
        assert "error" in result

    def test_analyze_whitespace_only(self):
        result = QualityMetrics.analyze("   \n\n   ")
        assert "error" in result

    def test_rating_levels(self):
        long_text = "这是一段很长的测试文本。" * 100
        result = QualityMetrics.analyze(long_text)
        assert result["rating"] in ["优秀", "良好", "一般", "待改进"]

    def test_dialogue_detection(self):
        text = '他说：「你好啊！」她回答：「好久不见！」'
        result = QualityMetrics.analyze(text)
        assert result["dialogue_count"] >= 1


class TestTaskManager:
    """任务管理器测试"""

    def test_create_task(self):
        tm = TaskManager()
        task = tm.create_task("test")
        assert task.task_type == "test"
        assert task.status == TaskStatus.PENDING

    def test_get_task(self):
        tm = TaskManager()
        task = tm.create_task("test")
        found = tm.get_task(task.task_id)
        assert found is not None
        assert found.task_id == task.task_id

    def test_get_nonexistent_task(self):
        tm = TaskManager()
        assert tm.get_task("nonexistent") is None

    def test_active_count(self):
        tm = TaskManager()
        task = tm.create_task("test")
        task.status = TaskStatus.RUNNING
        assert tm.active_count == 1

    def test_cleanup_old_tasks(self):
        tm = TaskManager()
        task = tm.create_task("test")
        task.status = TaskStatus.COMPLETED
        task.created_at = 0  # 设置为很久以前
        tm.cleanup_old_tasks(max_age=1)
        assert tm.get_task(task.task_id) is None

    def test_task_to_dict(self):
        tm = TaskManager()
        task = tm.create_task("test")
        d = task.to_dict()
        assert "task_id" in d
        assert "status" in d
        assert "progress" in d
