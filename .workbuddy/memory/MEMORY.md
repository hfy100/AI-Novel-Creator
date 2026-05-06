# 项目长期记忆

## 项目概况
- 名称：多Agent协作小说创作平台 (Multi-Agent Novel Creator)
- 当前版本：v1.1.0
- 技术栈：
  - 后端：FastAPI + SQLAlchemy 2 + SQLite + Minimax API
  - 前端：shadcn/ui + Tailwind CSS + Tiptap + React 18 + TypeScript + Zustand + Vite 4
- 代码量：后端 ~4,500 行 Python（49文件）| 前端 ~6,000 行 TS/TSX（95文件）

## 关键架构决策（2026-05-06 优化后）
- **content.py 拆分**：887行 → 28行聚合 + 4子模块（chapters/225l, content_generation/550l, content_edit/131l, content_quality/26l）
- **前端 UI 迁移**：Ant Design → shadcn/ui + Tailwind CSS（暗色优先）
- **Edit 页面重构**：605行巨型组件 → 163行主容器 + 7个子组件（三栏 IDE 布局 + Tiptap）
- **前端组件化**：components/ 空目录 → 52个新文件（19 UI + 9共享 + 6布局 + 12 Hooks + 1编辑器）
- **Outline 独立模型**：大纲与 Chapter 分离，新增 7 个 API 端点
- **健康检查轻量化**：不再调用 AI API，仅检查数据库和配置
- **Zustand Store 激活**：3个 Store 全部被页面使用（之前全为死代码）
- **角色 role 值修复**：前端使用英文 key（"protagonist"）与后端对齐

## API 端点（45个）
- 项目管理 5、角色管理 6、章节管理 8、大纲管理 7、内容生成 5、AI辅助 8、导出 3、健康检查 2、内容编辑 1
- 路由：projects, characters, chapters, outlines, content, ai_generation, export

## 已知问题（2026-05-06 v2 审计）

### 🔴 Critical（阻断性）
- 16 个测试持续失败 2 个月零改善（conftest.py 存在重复代码：两套 db/client fixtures 定义）
- Docker 部署不可用：容器未运行，novel_creator.db 为 0 字节空文件，前端镜像缺失
- Git 仓库未初始化

### 🟠 High
- conftest.py L1-108 和 L109-168 重复定义 fixtures
- 章节版本测试全红（4/4 test_chapter_versions 失败）
- 导出端点 Unicode 编码错误（UnicodeEncodeError）
- AI 生成端点项目不存在时返回 500 而非 404（2 个测试）
- Agent 测试方法签名不匹配（2 个测试）

### 🟡 Medium
- Vite 4.4.5 停止维护，Windows 下构建脚本失败
- 旧 Edit.tsx（574行）与 Edit/ 目录并存
- 同步 DB 在 async handler 中阻塞事件循环
- 异步任务结果内存存储，进程重启丢失
- 前端 2 个 chunk 超 500KB
- Rate Limiter 仅单进程有效
- Docker 后端镜像 904MB（过大）
- Pydantic V2 Config 废弃警告
- SQLAlchemy declarative_base() 废弃警告

### 🟢 Low
- React 18 待升级 19
- 前端无 i18n
- Prometheus/Grafana 配置未启用
- CHANGELOG/CONTRIBUTING/LICENSE 缺失

## 用户偏好
- 技术文档使用中文
- 代码注释和 docstring 使用中文
