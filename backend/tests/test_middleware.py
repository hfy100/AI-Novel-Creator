"""中间件测试 — SecurityHeaders / RequestLogging / RateLimit / BodySizeLimit"""
import pytest
import asyncio
import logging

from middleware.security import SecurityHeadersMiddleware
from middleware.logging import RequestLoggingMiddleware
from middleware.rate_limit import RateLimitMiddleware
from middleware.body_limit import RequestBodySizeLimitMiddleware


# ============================================================
# SecurityHeadersMiddleware
# ============================================================

def test_security_headers_on_all_responses(client):
    """验证所有响应包含安全 headers"""
    resp = client.get("/health")
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "DENY"
    assert resp.headers.get("x-xss-protection") == "1; mode=block"
    assert "strict-transport-security" in resp.headers
    assert "max-age=31536000" in resp.headers["strict-transport-security"]


def test_security_headers_on_api_routes(client, sample_project):
    """API 路由响应也包含安全 headers"""
    resp = client.get("/api/v1/projects")
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "DENY"


# ============================================================
# RequestLoggingMiddleware
# ============================================================

def test_request_logging_records_request(client, caplog):
    """验证请求被记录到日志"""
    with caplog.at_level(logging.INFO, logger="request"):
        client.get("/health")

    request_logs = [
        r for r in caplog.records
        if r.name == "request" and "GET" in r.message
    ]
    assert len(request_logs) >= 1
    log_msg = request_logs[0].message
    assert "/health" in log_msg
    assert "200" in log_msg


def test_request_logging_includes_status_code(client, caplog):
    """验证日志中包含状态码"""
    with caplog.at_level(logging.INFO, logger="request"):
        client.get("/api/v1/projects/99999")

    request_logs = [
        r for r in caplog.records
        if r.name == "request" and "99999" in r.message
    ]
    assert len(request_logs) >= 1
    # 404 应出现在日志中
    assert "404" in request_logs[0].message


# ============================================================
# RateLimitMiddleware — 直接实例化测试
# ============================================================

def _make_scope(path="/api/v1/test", method="GET", client_ip="127.0.0.1"):
    """构造 ASGI scope"""
    return {
        "type": "http",
        "method": method,
        "path": path,
        "headers": [],
        "client": (client_ip, 12345),
        "query_string": b"",
    }


async def _run_middleware(middleware, scope):
    """执行中间件并捕获响应状态码"""
    status_code = None

    async def receive():
        return {"type": "http.request", "body": b""}

    async def send(message):
        nonlocal status_code
        if message.get("type") == "http.response.start":
            status_code = message.get("status", 200)

    await middleware(scope, receive, send)
    return status_code


def test_rate_limit_normal_request_passes():
    """正常请求应通过"""
    async def inner_app(scope, receive, send):
        # 模拟正常 app 响应
        await send({
            "type": "http.response.start",
            "status": 200,
            "headers": [],
        })
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RateLimitMiddleware(inner_app, max_requests=5, window_seconds=60)
    scope = _make_scope()

    status = asyncio.get_event_loop().run_until_complete(_run_middleware(middleware, scope))
    assert status == 200


def test_rate_limit_exceed_returns_429():
    """超限请求应返回 429"""
    async def noop_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RateLimitMiddleware(noop_app, max_requests=3, window_seconds=60)
    scope = _make_scope()

    loop = asyncio.new_event_loop()
    try:
        # 前 3 次应通过
        for _ in range(3):
            status = loop.run_until_complete(_run_middleware(middleware, scope))
            assert status == 200

        # 第 4 次应被限流
        status = loop.run_until_complete(_run_middleware(middleware, scope))
        assert status == 429
    finally:
        loop.close()


def test_rate_limit_429_includes_retry_after():
    """429 响应应包含 Retry-After header"""
    collected_messages = []

    async def noop_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RateLimitMiddleware(noop_app, max_requests=1, window_seconds=60)

    retry_after = None

    async def run():
        nonlocal retry_after

        async def receive():
            return {"type": "http.request", "body": b""}

        async def send_collector(message):
            collected_messages.append(message)
            if message.get("type") == "http.response.start":
                for h_name, h_val in message.get("headers", []):
                    if h_name == b"retry-after":
                        nonlocal retry_after
                        retry_after = h_val.decode()

        # 消耗配额
        scope1 = _make_scope()
        await middleware(scope1, receive, send_collector)

        # 第二次应被限流 — 429 响应由 RateLimitMiddleware 自行 send
        scope2 = _make_scope()
        await middleware(scope2, receive, send_collector)

        assert retry_after is not None, "429 响应缺少 Retry-After header"
        assert int(retry_after) > 0

    loop = asyncio.new_event_loop()
    try:
        loop.run_until_complete(run())
    finally:
        loop.close()

    assert retry_after is not None
    assert int(retry_after) >= 1


def test_rate_limit_export_endpoint_independent():
    """导出端点有独立限流"""
    async def noop_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    # export_max=1, 通用 max_requests=5
    middleware = RateLimitMiddleware(noop_app, max_requests=5, window_seconds=60, export_max=1)

    loop = asyncio.new_event_loop()
    try:
        # 消耗导出配额
        export_scope = _make_scope(path="/api/v1/export/novel")
        status = loop.run_until_complete(_run_middleware(middleware, export_scope))
        assert status == 200

        # 第二次导出请求应被限流
        status = loop.run_until_complete(_run_middleware(middleware, export_scope))
        assert status == 429

        # 通用 API 请求应仍然通过（独立限流）
        normal_scope = _make_scope(path="/api/v1/projects")
        status = loop.run_until_complete(_run_middleware(middleware, normal_scope))
        assert status == 200
    finally:
        loop.close()


# ============================================================
# RequestBodySizeLimitMiddleware — 直接实例化测试
# ============================================================

def test_body_limit_normal_request_passes():
    """正常请求体应通过"""
    async def inner_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RequestBodySizeLimitMiddleware(inner_app, max_size=1024)
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/v1/test",
        "headers": [(b"content-length", b"512")],
        "client": ("127.0.0.1", 12345),
        "query_string": b"",
    }

    loop = asyncio.new_event_loop()
    try:
        status = loop.run_until_complete(_run_middleware(middleware, scope))
    finally:
        loop.close()

    assert status == 200


def test_body_limit_oversized_returns_413():
    """超大请求体应返回 413"""
    async def noop_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RequestBodySizeLimitMiddleware(noop_app, max_size=1024)
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/v1/test",
        "headers": [(b"content-length", b"2048")],
        "client": ("127.0.0.1", 12345),
        "query_string": b"",
    }

    loop = asyncio.new_event_loop()
    try:
        status = loop.run_until_complete(_run_middleware(middleware, scope))
    finally:
        loop.close()

    assert status == 413


def test_body_limit_skips_get_requests():
    """GET 请求应跳过大小检查"""
    async def inner_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"OK"})

    middleware = RequestBodySizeLimitMiddleware(inner_app, max_size=100)
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/api/v1/test",
        "headers": [(b"content-length", b"999999")],
        "client": ("127.0.0.1", 12345),
        "query_string": b"",
    }

    loop = asyncio.new_event_loop()
    try:
        status = loop.run_until_complete(_run_middleware(middleware, scope))
    finally:
        loop.close()

    assert status == 200
