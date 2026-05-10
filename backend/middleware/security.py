"""安全响应 Headers 中间件

为所有 HTTP 响应添加标准安全 Headers：
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security: max-age=31536000; includeSubDomains
"""


class SecurityHeadersMiddleware:
    """为所有响应添加标准安全 Headers"""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message):
            if message.get("type") == "http.response.start":
                headers = list(message.get("headers", []))
                headers.append((b"x-content-type-options", b"nosniff"))
                headers.append((b"x-frame-options", b"DENY"))
                headers.append((b"x-xss-protection", b"1; mode=block"))
                headers.append((b"strict-transport-security", b"max-age=31536000; includeSubDomains"))
                # 对 API 响应添加 Content-Disposition 防止浏览器内联渲染
                path = scope.get("path", "")
                if path.startswith("/api/"):
                    headers.append((b"content-disposition", b"inline"))
                message["headers"] = headers
            await send(message)

        await self.app(scope, receive, send_with_headers)
