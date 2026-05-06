#!/bin/bash
# Linux/macOS 部署脚本

echo "========================================"
echo "  多Agent小说创作平台 - Docker部署"
echo "========================================"
echo ""

cd "$(dirname "$0")"

# 检查环境变量
if [ ! -f ".env" ]; then
    echo "[警告] .env 文件不存在，正在从 .env.example 创建..."
    cp ".env.example" ".env"
    echo ""
    echo "[提示] 请编辑 .env 文件并填入您的 Minimax API Key"
    echo ""
    exit 1
fi

# 停止现有服务
echo "[信息] 停止现有服务..."
docker-compose down

# 构建并启动
echo "[信息] 构建并启动服务..."
docker-compose up -d --build

echo ""
echo "[成功] 部署完成！"
echo ""
echo "服务访问地址："
echo "  前端：http://localhost:3000"
echo "  后端：http://localhost:8000"
echo "  API文档：http://localhost:8000/docs"
echo ""
echo "查看日志："
echo "  docker-compose logs -f"
echo ""
echo "停止服务："
echo "  docker-compose down"
echo ""
