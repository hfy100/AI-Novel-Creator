# Docker 部署问题排查与解决方案

## 问题诊断

### 错误信息
```
ERROR: failed to build: failed to solve: python:3.11-slim: failed to resolve source metadata for docker.io/library/python:3.11-slim: failed to do request: Head "https://registry-1.docker.io/v2/library/python/manifests/3.11-slim": dialing registry-1.docker.io:443 container via direct connection because Docker Desktop has no HTTPS proxy: connecting to registry-1.docker.io:443: dial tcp 128.242.240.244:443: connectex: A connection attempt failed because the connected party did not properly respond after a period of time, or established connection failed because connected host has failed to respond.
```

### 根本原因
**Docker Hub 访问受限** - 在中国大陆地区，直接访问 Docker Hub 会遇到网络连接问题。

### 解决方案

#### 方案一：配置 Docker 镜像加速器（推荐）

**步骤 1：配置镜像加速器**

在 Docker Desktop 设置中添加以下镜像源：

1. 打开 **Docker Desktop**
2. 进入 **Settings** → **Docker Engine**
3. 添加以下配置：

```json
{
  "registry-mirrors": [
    "https://docker.mirrors.ustc.edu.cn",
    "https://hub-mirror.c.163.com",
    "https://mirror.baidubce.com"
  ]
}
```

4. 点击 **Apply & Restart**

**步骤 2：验证配置**

重启 Docker Desktop 后，运行以下命令验证：

```bash
docker info | grep -A 10 "Registry Mirrors"
```

---

#### 方案二：使用阿里云容器镜像服务（企业推荐）

1. 登录阿里云容器镜像服务
2. 创建命名空间
3. 配置镜像加速器获取专属地址
4. 在 Docker Desktop 中配置

---

#### 方案三：手动导入镜像

如果网络问题持续，可以手动下载镜像后导入：

```bash
# 在有网络的机器上下载镜像
docker save -o python-3.11-slim.tar python:3.11-slim
docker save -o node-20-alpine.tar node:20-alpine
docker save -o nginx-alpine.tar nginx:alpine

# 传输到目标机器后加载
docker load -i python-3.11-slim.tar
docker load -i node-20-alpine.tar
docker load -i nginx-alpine.tar
```

---

## 已完成的工作

### 1. Dockerfile 配置
- ✅ `backend/Dockerfile` - 后端 Python 应用
- ✅ `frontend/Dockerfile` - 前端 React + Nginx
- ✅ `nginx.conf` - Nginx 反向代理配置

### 2. Docker Compose 配置
- ✅ `docker-compose.yml` - 完整的服务编排
- ✅ 网络配置
- ✅ 数据卷配置
- ✅ 健康检查配置

### 3. 环境配置
- ✅ `.env` - 包含 API Key
- ✅ `.env.example` - 环境变量模板
- ✅ `daemon.json` - Docker 镜像加速器配置

### 4. 部署脚本
- ✅ `deploy.bat` - Windows 部署脚本
- ✅ `deploy.sh` - Linux/macOS 部署脚本
- ✅ `SETUP_DOCKER_MIRROR.bat` - Docker 镜像加速器配置脚本

### 5. 文档
- ✅ `DOCKER_README.md` - 详细部署指南
- ✅ `DEPLOYMENT.md` - 完整部署文档

---

## 手动部署步骤（解决网络问题后）

### 1. 重启 Docker Desktop
确保 Docker Desktop 使用新的镜像加速器配置。

### 2. 拉取基础镜像
```bash
docker pull python:3.11-slim
docker pull node:20-alpine
docker pull nginx:alpine
```

### 3. 构建并启动
```bash
cd c:\Users\Aaaaaaa\Documents\trae_projects\ai-novel-creator

# 构建镜像
docker-compose build --no-cache

# 启动服务
docker-compose up -d

# 查看状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 验证服务
```bash
# 后端健康检查
curl http://localhost:8000/health

# 前端健康检查
curl http://localhost:3000
```

---

## 快速验证命令

### 检查 Docker 配置
```bash
docker version
docker-compose version
docker info
```

### 检查容器状态
```bash
docker ps -a
docker images
docker volume ls
docker network ls
```

### 查看日志
```bash
# 所有服务
docker-compose logs

# 指定服务
docker-compose logs backend
docker-compose logs frontend

# 实时跟踪
docker-compose logs -f
```

---

## 预期结果

部署成功后：

| 服务 | 地址 | 状态 |
|------|------|------|
| 前端 | http://localhost:3000 | ✅ 运行中 |
| 后端 API | http://localhost:8000 | ✅ 运行中 |
| API 文档 | http://localhost:8000/docs | ✅ 可访问 |

---

## 故障排除

### 问题：容器启动失败
```bash
# 查看详细日志
docker-compose logs backend
docker-compose logs frontend

# 检查端口占用
netstat -ano | findstr "8000"
netstat -ano | findstr "3000"
```

### 问题：数据库连接失败
```bash
# 检查数据卷
docker volume inspect ai-novel-creator_backend_data

# 重新创建数据卷
docker-compose down -v
docker-compose up -d
```

### 问题：网络连接
```bash
# 检查网络
docker network inspect ai-novel-creator_novel-network

# 测试连通性
docker exec -it novel-creator-backend ping frontend
docker exec -it novel-creator-frontend ping backend
```
