import httpx
from typing import Any, Dict, Optional
import logging
from config import settings
from core.llm_provider import LLMProvider


class MinimaxAPIError(Exception):
    """Minimax API 错误"""
    pass


class MinimaxClient(LLMProvider):
    """Minimax API 客户端"""

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        model: Optional[str] = None,
        timeout: int = 300
    ):
        self.api_key = api_key or settings.minimax_api_key
        self.base_url = base_url or settings.minimax_api_base
        self.model = model or settings.minimax_model
        self.timeout = timeout
        self._client = None
        self.logger = logging.getLogger("minimax_client")

        if not self.api_key:
            self.logger.warning("Minimax API key 未设置")

    async def _get_client(self):
        if self._client is None:
            self._client = httpx.AsyncClient(
                timeout=self.timeout,
                limits=httpx.Limits(
                    max_connections=100,
                    max_keepalive_connections=20,
                    keepalive_expiry=60
                )
            )
        return self._client

    async def close(self):
        if self._client:
            await self._client.aclose()
            self._client = None

    async def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2000,
        stream: bool = False
    ) -> Dict[str, Any]:
        """生成文本"""
        if not self.api_key:
            return {
                "content": "API key 未配置",
                "error": "API key not configured"
            }

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }

        try:
            client = await self._get_client()
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            )

            if response.status_code != 200:
                error_detail = response.json()
                self.logger.error(f"Minimax API 错误: {error_detail}")
                return {
                    "content": "",
                    "error": error_detail.get("error", {}).get("message", str(error_detail))
                }

            result = response.json()

            return {
                "content": result.get("choices", [{}])[0].get("message", {}).get("content", ""),
                "model": self.model,
                "usage": result.get("usage", {})
            }

        except httpx.TimeoutException:
            self.logger.error("Minimax API 请求超时")
            raise MinimaxAPIError("请求超时")
        except httpx.HTTPStatusError as e:
            self.logger.error(f"Minimax API HTTP 错误: {e.response.status_code}")
            raise MinimaxAPIError(f"HTTP 错误: {e.response.status_code}")
        except Exception as e:
            self.logger.error(f"Minimax API 错误: {str(e)}")
            raise MinimaxAPIError(f"API 错误: {str(e)}")

    async def generate_with_retry(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        max_retries: int = 3,
        **kwargs
    ) -> Dict[str, Any]:
        """带重试的生成"""
        for attempt in range(max_retries):
            try:
                return await self.generate(prompt, system_prompt, **kwargs)
            except MinimaxAPIError as e:
                if attempt == max_retries - 1:
                    raise
                self.logger.warning(f"生成失败，重试 {attempt + 1}/{max_retries}: {str(e)}")

    async def health_check(self) -> bool:
        """健康检查"""
        try:
            result = await self.generate("Hello", max_tokens=10)
            return "error" not in result or result.get("error") is None
        except Exception:
            return False

    def set_api_key(self, api_key: str) -> None:
        """设置 API key"""
        self.api_key = api_key

    def set_model(self, model: str) -> None:
        """设置模型"""
        self.model = model


# 全局单例
_minimax_client: Optional[MinimaxClient] = None


def get_minimax_client() -> MinimaxClient:
    """获取 Minimax 客户端单例"""
    global _minimax_client
    if _minimax_client is None:
        _minimax_client = MinimaxClient()
    return _minimax_client
