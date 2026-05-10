FROM python:3.12-slim

WORKDIR /app

# 安装系统依赖（含 gosu 用于权限切换）
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    curl \
    gosu \
    && rm -rf /var/lib/apt/lists/*

# 创建数据目录
RUN mkdir -p /app/data

# 复制依赖文件
COPY requirements.txt .

# 安装 Python 依赖（使用国内镜像加速）
RUN pip install --no-cache-dir -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# 复制应用代码
COPY . .

# 复制 entrypoint 脚本
COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

# 健康检查脚本
RUN echo '#!/bin/bash\n\
curl -f http://localhost:8000/health || exit 1' > /app/healthcheck.sh && \
    chmod +x /app/healthcheck.sh

# 创建非 root 用户并赋权
RUN adduser --disabled-password --gecos '' appuser && \
    chown -R appuser:appuser /app

# 以 root 启动 entrypoint，由 entrypoint 修复 volume 权限后切换到 appuser
ENTRYPOINT ["/app/entrypoint.sh"]

# 暴露端口
EXPOSE 8000

# 健康检查
HEALTHCHECK --interval=30s --timeout=30s --start-period=40s --retries=3 \
    CMD /app/healthcheck.sh

# 启动命令 - 使用单worker避免Windows上的问题
# 在生产环境可考虑使用 --workers 4
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--limit-concurrency", "100", "--backlog", "2048"]