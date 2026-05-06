# 多Agent协作小说创作平台

## 项目概述

基于AI多Agent协作的小说创作平台，支持：
- 需求收集与基础材料生成
- 多角色Agent交互系统
- 信息整合与内容生成
- 迭代优化功能

## 技术栈

- **后端**: Python 3.9+, FastAPI, SQLite
- **前端**: React 18+, TypeScript, Vite
- **UI组件**: Ant Design
- **AI引擎**: MiniMax Coding Plan API
- **状态管理**: Zustand
- **HTTP客户端**: Axios (前端), httpx (后端)

## 快速开始

### 方式一：Docker 部署（推荐）

```bash
# 1. 克隆项目
git clone <repo-url>
cd ai-novel-creator

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，填入 MINIMAX_API_KEY

# 3. 启动服务
# Linux/Mac
./scripts/deploy.sh
# Windows
scripts\deploy.bat
```

### 方式二：本地开发

#### 前置要求

- Python 3.9+
- Node.js 18+
- Git
- MiniMax API 密钥

#### 后端设置

```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

#### 前端设置

```bash
cd frontend
npm install
npm run dev
```

### 环境变量配置

在 `backend/.env` 文件中配置：

```env
# .env
MINIMAX_API_KEY=your_api_key_here
MINIMAX_API_BASE=https://api.minimaxi.com/v1
MINIMAX_MODEL=MiniMax-M2.7
DATABASE_URL=sqlite:///./novel_creator.db
```

## 功能特性

### 核心功能

1. **项目管理** - 创建、编辑、删除小说项目
2. **需求收集** - 填写小说设定、世界观、角色设定
3. **AI辅助** - AI 辅助生成世界观和角色
4. **角色交互** - 多角色对话生成
5. **内容创作** - AI 内容生成和编辑
6. **内容导出** - 导出为多种格式

### 多Agent系统

- **Worldbuilding Agent**: 世界观构建 Agent
- **Character Agent**: 角色 Agent
- **Writer Agent**: 写作 Agent
- **Editor Agent**: 编辑 Agent
- **Integration Agent**: 整合 Agent

## 项目结构

```
ai-novel-creator/
├── backend/
│   ├── agents/              # AI Agent 实现
│   ├── api/                  # API 路由
│   ├── core/                # 核心模块
│   ├── models/              # 数据模型
│   ├── database/            # 数据库相关
│   └── tests/             # 测试
├── frontend/
│   ├── src/
│   │   ├── pages/          # 页面组件
│   │   ├── stores/         # 状态管理
│   │   └── api/           # API 客户端
├── docs/                   # 文档
├── scripts/                # 脚本
├── README.md
├── USER_GUIDE.md
├── DEPLOYMENT.md
└── API_DOCUMENTATION.md
```

## 开发指南

### 分支策略

- `main`: 生产环境代码
- `develop`: 开发环境代码
- `feature/*`: 功能开发分支
- `fix/*`: Bug修复分支

### 提交规范

使用 Conventional Commits:

```
<type>(<scope>): <subject>

类型：feat, fix, docs, style, refactor, test, chore
示例：feat(backend): 添加 Minimax API 客户端
```

## 文档

- [用户指南](./USER_GUIDE.md) - 详细的用户使用指南
- [部署指南](./DEPLOYMENT.md) - 部署说明
- [API文档](./API_DOCUMENTATION.md) - API 接口文档
- [编码规范](./CODING_STANDARDS.md) - 开发规范

## 项目阶段

- ✅ Phase 0: 准备与基础设施
- ✅ Phase 1: 核心架构与基础功能
- ✅ Phase 2: 功能开发
- ✅ Phase 3: 集成测试与优化

## 服务访问

启动后访问：
- 前端: http://localhost:5173 (开发) / http://localhost:3000 (生产
- 后端: http://localhost:8000
- API 文档: http://localhost:8000/docs

## 测试

```bash
# 后端测试
cd backend
pytest tests/

# 测试覆盖率
pytest --cov=. tests/
```

## 常见问题

查看 [USER_GUIDE.md](./USER_GUIDE.md) 中的常见问题部分。

## 贡献

欢迎提交 Issue 和 Pull Request！

## License

MIT

