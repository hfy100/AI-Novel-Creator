"""请求日志中间件

记录每个 HTTP 请求的客户端 IP、方法、路径、状态码和响应时间。
"""

import time
import logging


class RequestLoggingMiddleware:
    """记录每个 HTTP 请求的方法、路径、状态码和响应时间"""

    def __init__(self, app):
        self.app = app
        self.logger = logging.getLogger("request")

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET")
        path = scope.get("path", "")
        client = scope.get("client", ("unknown", 0))[0]
        start_time = time.time()

        status_code = None

        async def send_with_logging(message):
            nonlocal status_code
            if message.get("type") == "http.response.start":
                status_code = message.get("status", 200)
            await send(message)

        try:
            await self.app(scope, receive, send_with_logging)
        finally:
            duration_ms = (time.time() - start_time) * 1000
            self.logger.info(
                "%s %s %s %d %.1fms",
                client, method, path, status_code or 0, duration_ms,
            )
