"""错误处理模块

统一捕获并格式化 HTTP 异常、验证错误和未处理异常。
生产环境下脱敏内部错误细节。
"""

import logging

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from pydantic import ValidationError


async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """HTTP 异常处理 — 脱敏内部错误，翻译标准英文消息为中文"""
    detail = exc.detail
    if not detail or detail == str(exc.detail) and not isinstance(exc.detail, str):
        status_messages = {
            400: "请求参数错误",
            401: "未授权访问",
            403: "禁止访问",
            404: "请求的资源不存在",
            405: "请求方法不允许",
            429: "请求过于频繁，请稍后再试",
            500: "服务器内部错误",
            502: "上游服务错误",
            503: "服务暂时不可用",
            504: "请求超时，请稍后重试或使用异步接口",
        }
        detail = status_messages.get(exc.status_code, f"请求错误 (HTTP {exc.status_code})")
    elif isinstance(detail, str) and detail in {"Method Not Allowed", "Not Found", "Forbidden", "Unauthorized"}:
        en_to_cn = {
            "Method Not Allowed": "请求方法不允许",
            "Not Found": "请求的资源不存在",
            "Forbidden": "禁止访问",
            "Unauthorized": "未授权访问",
        }
        detail = en_to_cn.get(detail, detail)

    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": detail}
    )


async def validation_exception_handler(request: Request, exc: ValidationError):
    """Pydantic 验证错误处理"""
    errors = []
    for err in exc.errors():
        field = ".".join(str(loc) for loc in err.get("loc", []))
        msg = err.get("msg", "验证错误")
        if "string_too_long" in err.get("type", ""):
            max_len = err.get("ctx", {}).get("max_length", "?")
            msg = f"字段 {field} 超过最大长度限制({max_len}字符)"
        elif "string_type" in err.get("type", ""):
            msg = f"字段 {field} 必须为文本类型"
        elif "missing" in err.get("type", ""):
            msg = f"缺少必填字段: {field}"
        errors.append({"field": field, "message": msg})

    return JSONResponse(
        status_code=422,
        content={"detail": "输入数据验证失败", "errors": errors}
    )


async def generic_exception_handler(request: Request, exc: Exception):
    """未处理异常 — 生产环境不暴露内部错误细节"""
    logging.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "服务器内部错误，请稍后重试"}
    )


def register_error_handlers(app):
    """向 FastAPI 应用注册所有错误处理器"""
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(ValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)
