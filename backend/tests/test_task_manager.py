"""TaskManager 持久化测试"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from core.task_manager import TaskManager, TaskStatus


class TestTaskManagerPersistence:
    """TaskManager 持久化功能测试"""

    def test_create_task(self):
        """测试创建任务"""
        tm = TaskManager(max_concurrent=2)
        task = tm.create_task("novel")

        assert task.task_id is not None
        assert task.task_type == "novel"
        assert task.status == TaskStatus.PENDING
        assert task.task_id in tm._tasks

    def test_get_task(self):
        """测试获取任务"""
        tm = TaskManager()
        task = tm.create_task("test")
        retrieved = tm.get_task(task.task_id)

        assert retrieved is not None
        assert retrieved.task_id == task.task_id

    def test_get_nonexistent_task(self):
        """测试获取不存在的任务"""
        tm = TaskManager()
        result = tm.get_task("nonexistent_id")
        assert result is None

    def test_cleanup_old_tasks(self):
        """测试清理过期任务"""
        import time
        tm = TaskManager()
        task = tm.create_task("test")

        # 手动修改创建时间和状态使其过期
        task.created_at = time.time() - 4000
        task.status = TaskStatus.COMPLETED

        tm.cleanup_old_tasks(max_age=3600)
        assert task.task_id not in tm._tasks

    def test_active_count(self):
        """测试活跃任务计数"""
        tm = TaskManager(max_concurrent=3)
        tm.create_task("task1")
        tm.create_task("task2")

        assert tm.active_count == 0

    def test_get_all_tasks(self):
        """测试获取所有任务"""
        tm = TaskManager()
        tm.create_task("novel")
        tm.create_task("character")

        tasks = tm.get_all_tasks()
        assert len(tasks) == 2
        task_types = [task["task_type"] for task in tasks]
        assert "novel" in task_types
        assert "character" in task_types

    def test_task_info_to_dict(self):
        """测试任务信息序列化"""
        tm = TaskManager()
        task = tm.create_task("test")

        task_dict = task.to_dict()
        assert "task_id" in task_dict
        assert "task_type" in task_dict
        assert "status" in task_dict
        assert "progress" in task_dict
        assert "created_at" in task_dict

    def test_task_elapsed_time(self):
        """测试任务耗时计算"""
        import time
        tm = TaskManager()
        task = tm.create_task("test")

        # 模拟任务运行
        task.started_at = time.time() - 10
        task.completed_at = time.time()

        assert task.elapsed >= 9.9  # 允许小误差

    def test_update_task_status(self):
        """测试更新任务状态（无DB场景）"""
        tm = TaskManager()
        task = tm.create_task("test")

        tm.update_task_status(task.task_id, TaskStatus.RUNNING, progress=0.5)

        assert tm._tasks[task.task_id].status == TaskStatus.RUNNING
        assert tm._tasks[task.task_id].progress == 0.5

    def test_task_timeout_config(self):
        """测试任务超时配置"""
        tm = TaskManager(task_timeout=600)
        assert tm._task_timeout == 600

    def test_max_concurrent_config(self):
        """测试最大并发配置"""
        tm = TaskManager(max_concurrent=5)
        assert tm._max_concurrent == 5


if __name__ == "__main__":
    pytest.main([__file__, "-v"])