# Docker 部署指南

## 前置要求

- Docker
- Docker Compose

## 快速启动

### 1. 配置环境变量

复制 `.env.example` 为 `.env` 并填入你的 Minimax API Key：

```bash
cp .env.example .env
# 编辑 .env 文件，填入 MINIMAX_API_KEY
```

### 2. 构建并启动

```bash
docker-compose up -d --build
```

### 3. 访问应用

- **前端**: http://localhost:3000
- **后端 API**: http://localhost:8000
- **API 文档**: http://localhost:8000/docs

## 常用命令

### 查看日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看指定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 停止服务

```bash
docker-compose down
```

### 重启服务

```bash
docker-compose restart
```

### 重新构建

```bash
docker-compose build --no-cache
docker-compose up -d
```

### 进入容器

```bash
# 后端容器
docker exec -it novel-creator-backend /bin/bash

# 前端容器
docker exec -it novel-creator-frontend /bin/sh
```

## 数据管理

### 备份数据库

数据存储在 Docker 卷中。可以通过以下方式备份：

```bash
# 找到卷名
docker volume ls

# 备份数据
docker run --rm -v ai-novel-creator_backend_data:/data -v $(pwd):/backup alpine tar czf /backup/backup-$(date +%Y%m%d).tar.gz -C /data .
```

### 恢复数据库

```bash
docker run --rm -v ai-novel-creator_backend_data:/data -v $(pwd):/backup alpine tar xzf /backup/backup-20240101.tar.gz -C /data
```

## 生产部署建议

1. 使用 HTTPS (配置 Nginx SSL)
2. 配置日志轮转
3. 设置监控和告警
4. 使用反向代理 (如 Nginx)
5. 配置防火墙规则
6. 定期备份数据

## 故障排除

### 容器无法启动

```bash
# 检查容器状态
docker-compose ps

# 查看日志
docker-compose logs backend
```

### 网络连接问题

```bash
# 检查网络
docker network ls

# 进入容器测试网络
docker exec -it novel-creator-frontend ping backend
```

### 端口冲突

修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "8001:8000"  # 修改为其他端口
  - "3001:80"
```
