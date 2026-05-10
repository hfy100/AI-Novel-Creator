import asyncio
import uuid
import time
from typing import Dict, Any, Optional
from enum import Enum
import logging

logger = logging.getLogger("task_manager")


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class TaskInfo:
    def __init__(self, task_id: str, task_type: str):
        self.task_id = task_id
        self.task_type = task_type
        self.status = TaskStatus.PENDING
        self.progress: float = 0.0
        self.result: Optional[Dict[str, Any]] = None
        self.error: Optional[str] = None
        self.created_at: float = time.time()
        self.started_at: Optional[float] = None
        self.completed_at: Optional[float] = None

    @property
    def elapsed(self) -> float:
        if self.completed_at and self.started_at:
            return self.completed_at - self.started_at
        if self.started_at:
            return time.time() - self.started_at
        return 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "task_id": self.task_id,
            "task_type": self.task_type,
            "status": self.status,
            "progress": self.progress,
            "result": self.result,
            "error": self.error,
            "elapsed_seconds": round(self.elapsed, 1),
            "created_at": self.created_at
        }


class TaskManager:
    def __init__(self, max_concurrent: int = 3, task_timeout: int = 300):
        self._tasks: Dict[str, TaskInfo] = {}
        self._max_concurrent = max_concurrent
        self._task_timeout = task_timeout
        self._semaphore = asyncio.Semaphore(max_concurrent)
        self._db_session = None

    def set_db_session(self, session):
        """设置数据库会话用于持久化"""
        self._db_session = session

    def _persist_task(self, task: TaskInfo):
        """持久化任务状态到数据库"""
        if not self._db_session:
            return
        try:
            from models.persistence import TaskResult
            existing = self._db_session.query(TaskResult).filter(
                TaskResult.task_id == task.task_id
            ).first()

            if existing:
                existing.status = task.status.value if hasattr(task.status, 'value') else str(task.status)
                existing.progress = int(task.progress * 100)
                existing.result = task.result
                existing.error = task.error
                existing.started_at = task.started_at
                existing.completed_at = task.completed_at
            else:
                record = TaskResult(
                    task_id=task.task_id,
                    task_type=task.task_type,
                    status=task.status.value if hasattr(task.status, 'value') else str(task.status),
                    progress=int(task.progress * 100),
                    result=task.result,
                    error=task.error,
                    started_at=task.started_at,
                    completed_at=task.completed_at
                )
                self._db_session.add(record)
            self._db_session.commit()
        except Exception as e:
            logger.warning(f"Failed to persist task: {e}")
            try:
                self._db_session.rollback()
            except Exception:
                pass

    def create_task(self, task_type: str) -> TaskInfo:
        task_id = str(uuid.uuid4())[:8]
        task = TaskInfo(task_id, task_type)
        self._tasks[task_id] = task
        self._persist_task(task)  # 持久化新任务
        return task

    def get_task(self, task_id: str) -> Optional[TaskInfo]:
        return self._tasks.get(task_id)

    def update_task_status(self, task_id: str, status: TaskStatus, **kwargs):
        """更新任务状态并持久化"""
        task = self._tasks.get(task_id)
        if task:
            task.status = status
            for key, value in kwargs.items():
                setattr(task, key, value)
            self._persist_task(task)

    def cleanup_old_tasks(self, max_age: int = 3600):
        now = time.time()
        expired = [
            tid for tid, t in self._tasks.items()
            if now - t.created_at > max_age and t.status in (TaskStatus.COMPLETED, TaskStatus.FAILED)
        ]
        for tid in expired:
            del self._tasks[tid]

    @property
    def active_count(self) -> int:
        return sum(1 for t in self._tasks.values() if t.status == TaskStatus.RUNNING)

    def get_all_tasks(self) -> list:
        return [t.to_dict() for t in self._tasks.values()]

    def restore_from_db(self, session):
        """从数据库恢复未完成的任务状态"""
        try:
            from models.persistence import TaskResult
            pending_tasks = session.query(TaskResult).filter(
                TaskResult.status.in_(["pending", "running"])
            ).all()

            for record in pending_tasks:
                if record.task_id not in self._tasks:
                    task = TaskInfo(record.task_id, record.task_type)
                    task.status = TaskStatus(record.status)
                    task.progress = record.progress / 100 if record.progress else 0
                    task.result = record.result
                    task.error = record.error
                    task.started_at = record.started_at.timestamp() if record.started_at else None
                    task.created_at = record.created_at.timestamp()
                    self._tasks[record.task_id] = task

            logger.info(f"Restored {len(pending_tasks)} tasks from database")
        except Exception as e:
            logger.warning(f"Failed to restore tasks from DB: {e}")

    async def run_task(self, coro):
        """在信号量保护下执行异步任务（限制最大并发数）"""
        async with self._semaphore:
            return await coro


task_manager = TaskManager(max_concurrent=3, task_timeout=300)
