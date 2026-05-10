"""速率限制中间件

基于 IP 的内存限流器，支持：
- 通用 API 限流（默认 60 req/min）
- 导出端点独立限流（默认 10 req/min）
- 周期性清理过期 IP 条目
- asyncio.Lock 保护原子操作
- 429 响应附带 Retry-After header
"""

import asyncio
import time
from collections import defaultdict

from fastapi.responses import JSONResponse


class RateLimitMiddleware:
    """基于 IP 的请求速率限制"""

    def __init__(self, app, max_requests=60, window_seconds=60, export_max=10):
        self.app = app
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.export_max = export_max
        self._requests = defaultdict(list)
        self._export_requests = defaultdict(list)
        self._lock = asyncio.Lock()
        self._cleanup_counter = 0

    async def _check_and_record(self, key: str, store: dict, limit: int, now: float) -> bool:
        """原子操作：在同一锁内完成清理 + 检查 + 记录。

        必须在 self._lock 保护下调用。
        """
        timestamps = store[key]
        # 清理过期记录
        valid = [t for t in timestamps if now - t < self.window_seconds]
        timestamps.clear()
        timestamps.extend(valid)

        if len(timestamps) >= limit:
            return False

        timestamps.append(now)
        return True

    async def _cleanup_stale_keys(self):
        """清理没有任何活跃记录的 IP 条目，防止内存泄漏。

        必须在 self._lock 保护下调用。
        """
        self._requests = defaultdict(list, {
            k: v for k, v in self._requests.items() if v
        })
        self._export_requests = defaultdict(list, {
            k: v for k, v in self._export_requests.items() if v
        })

    def _get_retry_after(self, store: dict, key: str, now: float) -> int:
        """计算 Retry-After 秒数（窗口内最早请求的过期时间）"""
        timestamps = store.get(key, [])
        if not timestamps:
            return self.window_seconds
        oldest = min(timestamps)
        remaining = self.window_seconds - (now - oldest)
        return max(1, int(remaining) + 1)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        client = scope.get("client", ("unknown", 0))[0]
        path = scope.get("path", "")
        now = time.time()

        # 导出端点独立限流
        if path.startswith("/api/v1/export/"):
            async with self._lock:
                # 周期性清理在锁内执行，保证原子性
                self._cleanup_counter += 1
                if self._cleanup_counter % 100 == 0:
                    await self._cleanup_stale_keys()
                allowed = await self._check_and_record(
                    client, self._export_requests, self.export_max, now
                )
                retry_after = self._get_retry_after(self._export_requests, client, now) if not allowed else 0

            if not allowed:
                response = JSONResponse(
                    status_code=429,
                    content={"detail": "导出请求过于频繁，请稍后再试"}
                )
                # 手动注入 Retry-After header
                original_send = send
                async def send_with_retry_after(message):
                    if message["type"] == "http.response.start":
                        headers = list(message.get("headers", []))
                        headers.append((b"retry-after", str(retry_after).encode()))
                        message["headers"] = headers
                    await original_send(message)
                await response(scope, receive, send_with_retry_after)
                return

        # 通用 API 限流
        elif path.startswith("/api/v1/") and not path.endswith(("/health", "/minimax")):
            async with self._lock:
                # 周期性清理在锁内执行，保证原子性
                self._cleanup_counter += 1
                if self._cleanup_counter % 100 == 0:
                    await self._cleanup_stale_keys()
                allowed = await self._check_and_record(
                    client, self._requests, self.max_requests, now
                )
                retry_after = self._get_retry_after(self._requests, client, now) if not allowed else 0

            if not allowed:
                response = JSONResponse(
                    status_code=429,
                    content={"detail": "请求过于频繁，请稍后再试"}
                )
                original_send = send
                async def send_with_retry_after(message):
                    if message["type"] == "http.response.start":
                        headers = list(message.get("headers", []))
                        headers.append((b"retry-after", str(retry_after).encode()))
                        message["headers"] = headers
                    await original_send(message)
                await response(scope, receive, send_with_retry_after)
                return

        await self.app(scope, receive, send)
