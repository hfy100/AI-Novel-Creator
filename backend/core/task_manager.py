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

    def create_task(self, task_type: str) -> TaskInfo:
        task_id = str(uuid.uuid4())[:8]
        task = TaskInfo(task_id, task_type)
        self._tasks[task_id] = task
        return task

    def get_task(self, task_id: str) -> Optional[TaskInfo]:
        return self._tasks.get(task_id)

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


task_manager = TaskManager(max_concurrent=3, task_timeout=300)
