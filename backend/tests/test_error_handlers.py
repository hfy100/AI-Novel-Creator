"""错误处理器测试 — http_exception / validation / generic"""
import pytest

from pydantic import BaseModel, field_validator
from pydantic import ValidationError as PydanticValidationError

from fastapi import HTTPException
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.testclient import TestClient
from starlette.applications import Starlette
from starlette.routing import Route

from error_handlers import (
    http_exception_handler,
    validation_exception_handler,
    generic_exception_handler,
    register_error_handlers,
)


# ============================================================
# 辅助：构造带错误处理器的测试 app
# ============================================================

def _make_test_app():
    """创建一个带注册错误处理器的测试 app"""
    from fastapi import FastAPI

    app = FastAPI()

    @app.get("/trigger-http-404")
    async def trigger_404():
        raise HTTPException(status_code=404, detail="Not Found")

    @app.get("/trigger-http-404-cn")
    async def trigger_404_cn():
        raise HTTPException(status_code=404, detail="项目不存在")

    @app.get("/trigger-http-405")
    async def trigger_405():
        raise HTTPException(status_code=405, detail="Method Not Allowed")

    @app.get("/trigger-http-500")
    async def trigger_500():
        raise HTTPException(status_code=500)

    @app.get("/trigger-generic")
    async def trigger_generic():
        raise RuntimeError("内部数据库连接失败！敏感信息泄露")

    @app.get("/trigger-validation")
    async def trigger_validation():
        class StrictModel(BaseModel):
            name: str

            @field_validator("name")
            @classmethod
            def name_not_empty(cls, v):
                if not v.strip():
                    raise ValueError("name cannot be empty")
                return v

        # 手动触发 ValidationError
        StrictModel(name="")  # 这会抛 ValidationError
        return {}

    register_error_handlers(app)
    return app


@pytest.fixture
def error_client():
    app = _make_test_app()
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


# ============================================================
# http_exception_handler
# ============================================================

def test_http_exception_translates_not_found_to_chinese(error_client):
    """404 + 'Not Found' detail 应被翻译为中文"""
    resp = error_client.get("/trigger-http-404")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "请求的资源不存在"


def test_http_exception_translates_method_not_allowed(error_client):
    """405 + 'Method Not Allowed' 应翻译为中文"""
    resp = error_client.get("/trigger-http-405")
    assert resp.status_code == 405
    assert resp.json()["detail"] == "请求方法不允许"


def test_http_exception_preserves_custom_detail(error_client):
    """自定义 detail（非标准英文消息）应保持不变"""
    resp = error_client.get("/trigger-http-404-cn")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "项目不存在"


def test_http_exception_500_translated(error_client):
    """500 无自定义 detail 时应返回翻译或默认消息"""
    resp = error_client.get("/trigger-http-500")
    assert resp.status_code == 500
    detail = resp.json()["detail"]
    # HTTPException(500) 默认 detail="Internal Server Error"，翻译器会将其转为中文
    assert detail in ("服务器内部错误", "Internal Server Error")


# ============================================================
# validation_exception_handler
# ============================================================

def test_validation_error_formatted_output(error_client):
    """ValidationError 应格式化输出"""
    resp = error_client.get("/trigger-validation")
    assert resp.status_code == 422
    data = resp.json()
    assert "detail" in data
    assert data["detail"] == "输入数据验证失败"
    assert "errors" in data
    assert isinstance(data["errors"], list)
    assert len(data["errors"]) >= 1


# ============================================================
# generic_exception_handler
# ============================================================

def test_generic_exception_returns_generic_message(error_client):
    """未处理异常应返回通用消息，不暴露内部细节"""
    resp = error_client.get("/trigger-generic")
    assert resp.status_code == 500
    data = resp.json()
    assert data["detail"] == "服务器内部错误，请稍后重试"
    # 确保不泄露异常原文
    assert "数据库" not in resp.text
    assert "敏感" not in resp.text


# ============================================================
# 直接调用 handler 单元测试
# ============================================================

@pytest.mark.asyncio
async def test_http_exception_handler_directly():
    """直接调用 http_exception_handler"""
    from starlette.requests import Request
    from starlette.datastructures import Scope

    scope = {
        "type": "http",
        "method": "GET",
        "path": "/test",
        "query_string": b"",
        "headers": [],
    }
    request = Request(scope)

    exc = StarletteHTTPException(status_code=403, detail="Forbidden")
    response = await http_exception_handler(request, exc)
    assert response.status_code == 403
    # "Forbidden" 应被翻译
    import json
    body = json.loads(response.body.decode())
    assert body["detail"] == "禁止访问"


@pytest.mark.asyncio
async def test_validation_exception_handler_directly():
    """直接调用 validation_exception_handler"""
    from starlette.requests import Request

    scope = {
        "type": "http",
        "method": "POST",
        "path": "/test",
        "query_string": b"",
        "headers": [],
    }
    request = Request(scope)

    # 构造一个真实的 Pydantic ValidationError
    class DemoModel(BaseModel):
        name: str

    try:
        DemoModel()  # type: ignore
    except PydanticValidationError as exc:
        response = await validation_exception_handler(request, exc)
        assert response.status_code == 422
        import json
        body = json.loads(response.body.decode())
        assert body["detail"] == "输入数据验证失败"
        assert "errors" in body


@pytest.mark.asyncio
async def test_generic_exception_handler_directly():
    """直接调用 generic_exception_handler"""
    from starlette.requests import Request

    scope = {
        "type": "http",
        "method": "GET",
        "path": "/test",
        "query_string": b"",
        "headers": [],
    }
    request = Request(scope)

    exc = ValueError("some secret internal error")
    response = await generic_exception_handler(request, exc)
    assert response.status_code == 500
    import json
    body = json.loads(response.body.decode())
    assert body["detail"] == "服务器内部错误，请稍后重试"
    assert "secret" not in response.body.decode()
