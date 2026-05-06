# 部署指南

## 方式一：Docker 部署（推荐）

### 1. 构建镜像

```bash
# 后端
cd backend
docker build -t novel-creator-backend .

# 前端
cd frontend
docker build -t novel-creator-frontend .
```

### 2. 使用 Docker Compose

```bash
docker-compose up -d
```

### 3. 访问应用

- 前端: http://localhost:3000
- 后端: http://localhost:8000
- API 文档: http://localhost:8000/docs

---

## 方式二：手动部署

### 后端部署

```bash
cd backend

# 1. 安装依赖
pip install -r requirements.txt

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的配置

# 3. 启动服务
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 使用 systemd 服务（Linux）

创建 `/etc/systemd/system/novel-creator.service`:

```ini
[Unit]
Description=Novel Creator Backend
After=network.target

[Service]
Type=notify
User=www-data
WorkingDirectory=/path/to/backend
Environment="PATH=/path/to/venv/bin"
ExecStart=/path/to/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
Restart=always

[Install]
WantedBy=multi-user.target
```

启动服务:
```bash
sudo systemctl daemon-reload
sudo systemctl enable novel-creator
sudo systemctl start novel-creator
```

### 前端部署

```bash
cd frontend

# 1. 安装依赖
npm install

# 2. 构建生产版本
npm run build

# 3. 使用 nginx 或其他 Web 服务器托管 dist 目录
```

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # WebSocket 支持（如需要）
    location /ws/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

## 环境变量配置

### 后端环境变量

| 变量名 | 说明 | 默认值 | 必填 |
|--------|------|--------|------|
| MINIMAX_API_KEY | Minimax API Key | - | 是 |
| MINIMAX_API_BASE | API 基础 URL | https://api.minimaxi.com/v1 | 否 |
| MINIMAX_MODEL | 使用的模型 | MiniMax-M2.7 | 否 |
| DATABASE_URL | 数据库连接字符串 | sqlite:///./novel_creator.db | 否 |
| APP_NAME | 应用名称 | Multi-Agent Novel Creator | 否 |
| DEBUG | 调试模式 | true | 否 |
| HOST | 监听地址 | 0.0.0.0 | 否 |
| PORT | 监听端口 | 8000 | 否 |

### 前端环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| VITE_API_BASE_URL | API 地址 | http://localhost:8000 |

---

## 安全建议

1. **不要将 .env 文件提交到 Git**
2. **使用 HTTPS** 在生产环境中
3. **配置防火墙** 限制访问
4. **定期备份数据库**
5. **更新依赖** 修复安全漏洞

---

## 监控和日志

### 后端日志

```bash
# 查看服务状态
sudo systemctl status novel-creator

# 查看日志
sudo journalctl -u novel-creator -f
```

### 性能监控

建议使用:
- Prometheus + Grafana 进行指标监控
- Sentry 进行错误追踪
- ELK Stack 进行日志聚合

---

## 备份策略

### 数据库备份

```bash
# SQLite 备份
cp novel_creator.db novel_creator.db.backup.$(date +%Y%m%d)

# 定期备份脚本
#!/bin/bash
BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR
cp /path/to/novel_creator.db $BACKUP_DIR/novel_creator_$DATE.db
# 保留最近 30 天的备份
find $BACKUP_DIR -name "novel_creator_*.db" -mtime +30 -delete
```

---

## 故障排查

### 常见问题

1. **API 调用失败**
   - 检查 API Key 是否正确
   - 检查网络连接
   - 查看后端日志

2. **数据库错误**
   - 检查数据库文件权限
   - 确保有写权限

3. **前端无法连接后端**
   - 检查 CORS 配置
   - 检查 API 地址是否正确
   - 检查防火墙设置

### 获取帮助

查看项目文档或提交 Issue。
