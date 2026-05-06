from abc import ABC, abstractmethod
from typing import Any, Dict, Optional
import logging
from core.minimax_client import MinimaxClient
from core.context_manager import ContextManager


class BaseAgent(ABC):
    """所有Agent的基类"""

    def __init__(
        self,
        name: str,
        minimax_client: MinimaxClient,
        context_manager: ContextManager,
        description: str = "",
        model: str = "MiniMax-M2.7",
        temperature: float = 0.7,
        max_tokens: int = 2000
    ):
        self.name = name
        self.description = description
        self.model = model
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.minimax_client = minimax_client
        self.context_manager = context_manager
        self.logger = logging.getLogger(f"agent.{name}")

    @abstractmethod
    async def execute(self, task: Dict[str, Any]) -> Dict[str, Any]:
        """执行任务"""
        pass

    @abstractmethod
    def get_system_prompt(self) -> str:
        """获取系统提示词"""
        pass

    async def generate(
        self,
        user_message: str,
        system_prompt: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None
    ) -> Dict[str, Any]:
        """生成响应"""
        if system_prompt is None:
            system_prompt = self.get_system_prompt()
        
        actual_temperature = temperature if temperature is not None else self.temperature
        actual_max_tokens = max_tokens if max_tokens is not None else self.max_tokens
        
        return await self.minimax_client.generate(
            prompt=user_message,
            system_prompt=system_prompt,
            temperature=actual_temperature,
            max_tokens=actual_max_tokens
        )

    def validate_task(self, task: Dict[str, Any]) -> bool:
        """验证任务参数"""
        required_fields = self.get_required_fields()
        return all(field in task for field in required_fields)

    def get_required_fields(self) -> list:
        """获取必需的任务字段"""
        return []

    def log(self, level: str, message: str, **kwargs):
        """日志记录"""
        getattr(self.logger, level)(f"[{self.name}] {message}", **kwargs)

    def __repr__(self) -> str:
        return f"<{self.__class__.__name__}(name={self.name})>"
