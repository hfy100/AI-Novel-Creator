"""请求体大小限制中间件

拒绝请求体超过限制的请求（默认 10MB），
防止大文件上传耗尽服务器资源。
"""

import os
import logging

from fastapi.responses import JSONResponse

MAX_REQUEST_BODY_SIZE = int(os.environ.get("MAX_REQUEST_BODY_SIZE", str(10 * 1024 * 1024)))


class RequestBodySizeLimitMiddleware:
    """拒绝请求体超过限制的请求，防止大文件上传耗尽服务器资源"""

    def __init__(self, app, max_size: int = MAX_REQUEST_BODY_SIZE):
        self.app = app
        self.max_size = max_size
        self.logger = logging.getLogger("body_size_limit")

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET")
        # GET/DELETE/HEAD/OPTIONS 通常不携带请求体，跳过检查
        if method in ("GET", "DELETE", "HEAD", "OPTIONS"):
            await self.app(scope, receive, send)
            return

        content_length = 0
        for header_name, header_value in scope.get("headers", []):
            if header_name == b"content-length":
                try:
                    content_length = int(header_value)
                except (ValueError, TypeError):
                    pass
                break

        if content_length > self.max_size:
            self.logger.warning(
                "请求体过大: %s %s content-length=%d (限制=%d)",
                method, scope.get("path", ""), content_length, self.max_size,
            )
            response = JSONResponse(
                status_code=413,
                content={"detail": f"请求体过大，最大允许 {self.max_size // (1024 * 1024)}MB"}
            )
            await response(scope, receive, send)
            return

        await self.app(scope, receive, send)
