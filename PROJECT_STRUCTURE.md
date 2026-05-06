# 项目结构文档

## 项目概述

这是多Agent协作小说创作平台的完整项目结构。

## 目录结构

```
ai-novel-creator/
├── backend/                         # 后端服务
│   ├── __init__.py
│   ├── main.py                      # FastAPI 主入口
│   ├── config.py                    # 配置管理
│   ├── requirements.txt             # Python 依赖
│   │
│   ├── agents/                      # Agent 模块
│   │   ├── __init__.py
│   │   ├── base_agent.py            # Agent 基类
│   │   ├── character_agent.py       # 角色Agent
│   │   ├── worldbuilding_agent.py   # 世界观Agent
│   │   ├── writer_agent.py          # 写作Agent
│   │   ├── editor_agent.py          # 编辑Agent
│   │   └── integration_agent.py     # 整合Agent
│   │
│   ├── core/                        # 核心模块
│   │   ├── __init__.py
│   │   ├── context_manager.py       # 上下文管理
│   │   ├── memory_manager.py        # 记忆管理
│   │   └── minimax_client.py        # Minimax API 客户端
│   │
│   ├── models/                      # 数据模型
│   │   ├── __init__.py
│   │   ├── project.py               # Project 模型
│   │   ├── character.py             # Character 模型
│   │   └── chapter.py               # Chapter 模型
│   │
│   ├── api/                         # API 路由
│   │   ├── __init__.py
│   │   ├── projects.py              # 项目管理 API
│   │   ├── characters.py            # 角色管理 API
│   │   └── content.py               # 内容生成 API
│   │
│   ├── database/                    # 数据库相关
│   │   ├── __init__.py
│   │   ├── database.py              # 数据库配置
│   │   └── crud.py                  # CRUD 操作
│   │
│   └── tests/                       # 测试
│       ├── __init__.py
│       ├── test_minimax_client.py
│       └── test_integration.py
│
├── frontend/                        # 前端应用
│   ├── src/
│   │   ├── main.tsx                 # 应用入口
│   │   ├── App.tsx                  # 应用根组件
│   │   │
│   │   ├── components/              # 通用组件
│   │   │   └── Layout/
│   │   │       ├── Header.tsx
│   │   │       ├── Sidebar.tsx
│   │   │       └── index.tsx
│   │   │
│   │   ├── pages/                   # 页面组件
│   │   │   ├── Home.tsx             # 首页
│   │   │   ├── Project.tsx          # 项目详情页
│   │   │   ├── Collect.tsx          # 需求收集页
│   │   │   ├── Characters.tsx       # 角色管理页
│   │   │   ├── Interact.tsx         # 角色交互页
│   │   │   └── Edit.tsx             # 内容编辑页
│   │   │
│   │   ├── stores/                  # 状态管理
│   │   │   └── projectStore.ts      # 项目状态
│   │   │
│   │   └── api/                     # API 客户端
│   │       └── client.ts
│   │
│   ├── package.json                 # Node 依赖
│   ├── vite.config.ts               # Vite 配置
│   ├── tsconfig.json                # TypeScript 配置
│   ├── eslint.config.js             # ESLint 配置
│   ├── prettier.config.js           # Prettier 配置
│   └── index.html
│
├── docs/                            # 文档
│   ├── API.md                       # API 文档
│   ├── DEPLOYMENT.md                # 部署指南
│   └── USER_GUIDE.md                # 用户指南
│
├── .gitignore                       # Git 忽略文件
├── .env.example                     # 环境变量示例
├── .pre-commit-config.yaml          # Pre-commit 配置
├── .black.toml                      # Black 配置
├── .flake8                          # Flake8 配置
├── pyproject.toml                   # Python 项目配置
├── README.md                        # 项目说明
└── CODING_STANDARDS.md              # 开发规范
```

## 模块职责

### 后端模块

| 模块 | 职责 |
|------|------|
| agents/ | Agent 实现，包括角色、世界观、写作、编辑、整合 |
| core/ | 核心功能：上下文管理、记忆管理、Minimax 客户端 |
| models/ | SQLAlchemy 数据模型 |
| api/ | FastAPI 路由定义 |
| database/ | 数据库配置和 CRUD 操作 |

### 前端模块

| 模块 | 职责 |
|------|------|
| components/Layout/ | 布局组件 |
| pages/ | 页面组件 |
| stores/ | Zustand 状态管理 |
| api/ | Axios API 客户端 |

## 数据模型关系

```
Project (项目)
├── Character (角色) [1:N]
└── Chapter (章节) [1:N]
```
