#!/bin/bash
# 部署脚本

set -e

echo "=========================================="
echo "  多Agent协作小说创作平台 - 部署脚本"
echo "=========================================="

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 项目根目录
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

# 检查 Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}错误: Docker 未安装${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}错误: Docker Compose 未安装${NC}"
    exit 1
fi

# 检查环境变量
if [ ! -f .env ]; then
    echo -e "${YELLOW}警告: .env 文件不存在，正在创建...${NC}"
    cp .env.example .env
    echo -e "${YELLOW}请编辑 .env 文件并填入你的 API Key${NC}"
    exit 1
fi

# 加载环境变量
export $(grep -v '^#' .env | xargs)

if [ -z "$MINIMAX_API_KEY" ]; then
    echo -e "${RED}错误: MINIMAX_API_KEY 未设置${NC}"
    exit 1
fi

echo -e "${GREEN}✓ 环境检查通过${NC}"

# 停止现有容器
echo "停止现有容器..."
docker-compose down

# 构建并启动
echo "构建并启动服务..."
docker-compose up -d --build

echo -e "${GREEN}✓ 部署完成！${NC}"
echo ""
echo "服务访问地址:"
echo "  前端: http://localhost:3000"
echo "  后端: http://localhost:8000"
echo "  API 文档: http://localhost:8000/docs"
echo ""
echo "查看日志: docker-compose logs -f"
echo "停止服务: docker-compose down"
