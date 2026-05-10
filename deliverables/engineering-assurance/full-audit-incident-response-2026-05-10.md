# AI Novel Creator — 全面工程审查 & 事故响应综合报告

**日期**：2026-05-10
**工作流**：综合审查（代码审查 + 架构评估 + 事故响应 + 测试评估 + 文档审计）
**参与成员**：Cody（代码审查师）、Archi（系统架构师）、Rex（SRE 工程师）、Tessa（测试专家）、Docu（技术文档师）
**审查范围**：全栈（~200 源文件 + 18 文档文件 + Docker Infra）

---

## 📌 TL;DR（执行摘要）

- **部署决策**：🔴 **NO-GO / 禁止生产上线**，最低需 1-2 周修复后方可进入生产
- **严重度分布**：🔴严重 9 项 / 🟠高 16 项 / 🟡中 16 项 / 🟢低 8 项 — 合计 49 项发现
- **SEV-1 事故**：2 个 `.env` 文件暴露真实 Minimax API Key（`sk-cp-k7vf...`），需立即轮换
- **阻塞生产**：5 项阻塞（凭据泄露、Prometheus 未挂载、Build Args 密钥、无 /metrics、无 HTTPS）
- **综合评分**：架构 7/10 · 测试 4.9/10 · 文档 3.5/10 — 预警早期项目，基础骨架良好但质量保障薄弱

---

## 🎯 核心结论卡片

| 项目 | 内容 |
|------|------|
| 部署决策 | 🔴 **NO-GO** — 5 项阻塞问题需在部署前解决 |
| 阻塞项数量 | 5 (SEV-1 凭据泄露 + 4 项 SEV-2) |
| 关键行动项 | 14 条 P0 行动 |
| 综合健康度 | 🟡 早期项目 — 架构意识良好，质量保障不足 |
| 建议下一步 | 立即轮换 API Key → 修复监控缺口 → 补强测试 → 统一文档 |

---

## 🔍 第一部分：事故响应（SEV-1 凭据泄露）

> **来源**：Rex（SRE 工程师）

### 事故时间线（模拟）

| 时间 | 事件 |
|------|------|
| T+0min | 发现 `backend/.env` 含真实 Minimax API Key |
| T+5min | 确认为有效活跃凭据 |
| T+10min | 验证 `.gitignore` 排除 `.env`（未入 git 历史 ✅） |
| T+15min | 发现第二个 `.env`（项目根）同样含密钥 |
| T+20min | **SEV-1 声明**：凭据暴露于磁盘 |
| T+30min | 爆炸半径评估完成 |
| T+120min | 全面审计报告交付 |

### SEV 评级

| 评级 | 说明 |
|------|------|
| **SEV-1 (Critical)** | 真实活跃 API Key 在 2 个 `.env` 文件中明文存储 |
| 风险 | 计费滥用、无限 LLM 生成、后端 API 未授权访问 |
| 爆炸半径 | 若被同步到云备份（OneDrive/Dropbox），可全球扩散 |
| 根因 (5 Whys) | 缺乏自动密钥扫描 → 缺乏环境分离密钥 → 缺乏安全审查门禁 |

### 立即行动

1. ⚡ **轮换 Minimax API Key**（在 Minimax 控制台操作）
2. ⚡ **删除所有 `.env` 中的真实密钥**，用占位符替代
3. ⚡ **安装 git-secrets/gitleaks pre-commit hook**
4. ⚡ **检查云备份同步目录**是否包含此项目

---

## 🔍 第二部分：代码审查发现（按严重度排序）

> **来源**：Cody（代码审查师）— 审查 46 个文件

### 🔴 Critical（6 项）

| # | 类别 | 文件:行 | 问题描述 | 建议修复 |
|---|------|---------|---------|---------|
| CR-01 | 安全 | `backend/.env` + `/.env` | 真实 Minimax API Key 明文存储于磁盘 | 轮换密钥，使用 Docker Secrets/Vault |
| CR-02 | 正确性 | `middleware/rate_limit.py:24` | 内存 defaultdict 限流 — 多 worker 下失效 | 迁移至 Redis 限流 |
| CR-03 | 性能 | `config.py:19` | SQLite 生产使用无 WAL 模式，写并发瓶颈 | 启用 WAL + 中期迁移 PostgreSQL |
| CR-04 | 安全 | `docker-compose.yml:105` | Grafana 默认密码 `changeme` | 强制设置强密码 |
| CR-05 | 正确性 | `docker-compose.yml:92` | Prometheus 配置未挂载 → 监控不可用 | 添加 volume mount |
| CR-06 | 正确性 | `agents/writer_agent.py:115` | `update_context()` 缺少 `await` → 上下文更新丢失 | 添加 `await` |

### 🟠 High（9 项）

| # | 类别 | 文件:行 | 问题描述 | 建议修复 |
|---|------|---------|---------|---------|
| HI-01 | 性能 | `core/minimax_client.py:59` | 每次生成新建 `httpx.AsyncClient` — 连接池浪费 | 复用单例 AsyncClient |
| HI-02 | 正确性 | `core/context_manager.py:49` | 共享字典无异步锁 → 并发竞态 | 添加 `asyncio.Lock` |
| HI-03 | 正确性 | `database/crud.py:34` | CRUD 更新无乐观锁 → 并发覆写 | 添加 `updated_at` 版本检查 |
| HI-04 | 安全 | `api/content_edit.py` | 用户输入直传 AI prompt — 注入风险 | 清洗/脱敏用户内容 |
| HI-05 | 正确性 | `core/task_manager.py:119` | `cleanup_old_tasks()` 永不被自动调用 | lifespan 中加定期清理 |
| HI-06 | 正确性 | `core/minimax_client.py` + `lifespan.py` | `close()` 方法不存在 — 关闭逻辑无效 | 实现 `close()` + 统一实例引用 |
| HI-07 | 正确性 | `api/export.py:138` | 临时 docx 文件请求后永不删除 | BackgroundTasks 清理 |
| HI-08 | 安全 | `frontend/constants/config.ts:5` | Dev 模式 API Key 可被 Vite 打包暴露 | 使用 Vite proxy 替代 |
| HI-09 | 正确性 | `frontend/api/client.ts:3` | GET 缓存 mutation 后不失效 | 在 hooks 中自动 invalidate |

### 🟡 Medium（11 项）

| # | 类别 | 发现 |
|---|------|------|
| ME-01 | 可维护性 | content_edit.py 与 prompts.py 中 prompt 定义重复 |
| ME-02 | 可维护性 | main.py 与 ai_generation.py 健康检查代码重复 |
| ME-03 | 可维护性 | 多处魔数（timeout=180/300000 等）散布代码 |
| ME-04 | 安全 | HTTPException 泄露内部错误细节 |
| ME-05 | 性能 | sklearn 模块级导入 → 启动慢 + 内存高 |
| ME-06 | 正确性 | WriterAgent 上下文更新缺少 await |
| ME-07 | 正确性 | CharacterAgent 缺少 project_id 参数 |
| ME-08 | 正确性 | WorldbuildingAgent 用世界名替代 project_id |
| ME-09 | 安全 | /data/restore 无请求体大小限制（chunked 绕过） |
| ME-10 | 正确性 | 前端 API 响应无运行时类型校验 |
| ME-11 | 正确性 | Edit 页面 handleContentChange 未设置 hasUnsavedChanges |

### 🟢 Low（4 项）

| # | 类别 | 发现 |
|---|------|------|
| LO-01 | 可维护性 | ProjectBase schema 定义但未使用 |
| LO-02 | 性能 | CSS 动画缺少 GPU 加速优化 |
| LO-03 | 可维护性 | 多个 Agent 方法缺少 docstring |
| LO-04 | 可维护性 | config.ts DEV 注释令人困惑 |

---

## 🔍 第三部分：架构评估

> **来源**：Archi（系统架构师）— 综合评分 **7/10**

### 架构优势（9 项）

1. ✅ 模块化重构干净（main.py 拆分 auth/lifespan/middleware/error_handlers）
2. ✅ 安全纵深防御（SecurityHeaders → RateLimit → BodyLimit → API Key 全覆盖）
3. ✅ Docker 部署含生产意识（healthcheck/limits/logging/volume 持久化）
4. ✅ 双引擎数据库（sync SQA + async aiosqlite）实用折中
5. ✅ Agent 抽象模式适合当前规模
6. ✅ Context/Memory/Task 三重 DB 持久化
7. ✅ 前端 React.lazy 代码分割 + ErrorBoundary + Suspense
8. ✅ 全路由统一依赖注入认证
9. ✅ 降级策略（MinimaxClient 空 key 返回占位、TF-IDF → Keyword 双重搜索）

### 架构债务

#### P0 — 生产部署前

| 债务 | 影响 | 建议 |
|------|------|------|
| SQLite 不适合多实例 | 数据损坏、锁冲突 | 迁移 PostgreSQL + Alembic |
| HTTPX 连接池未复用 | 性能差、资源浪费 | 持久 AsyncClient |
| 同步 generate_novel 超长阻塞 | HTTP 超时 | 强制异步版本 |
| 内存-DB 一致性无保障 | 数据丢失 | WAL + 变更队列 + 批量写入 |

#### P1 — 扩展前

| 债务 | 影响 | 建议 |
|------|------|------|
| 缺少 Agent 编排器 | 工作流难扩展 | WorkflowOrchestrator + DAG |
| CRUD 层仅同步 | 异步路径代码重复 | SQA 2.0 async 风格 |
| 错误响应格式不统一 | 客户端处理困难 | 标准化 error schema |
| 测试覆盖不足 | 重构风险高 | pytest + httpx AsyncClient |

#### P2 — 改进性

| 债务 | 影响 | 建议 |
|------|------|------|
| models/__init__.py 空壳 | 导入不直观 | 显式导出 |
| Agent 生命周期依赖模块导入耦合 | 隐式依赖 | FastAPI DI 管理 |
| CharacterInteractionCoordinator project_id 类型混用 | 潜在 bug | 统一 str + 类型守卫 |
| TF-IDF 缓存 string prefix 匹配 | 不精确 | LRU/TTL cache |
| Prometheus 无 scrape 配置 | 监控不可用 | 挂载配置文件 |

---

## 🔍 第四部分：部署就绪检查（Go/No-Go）

> **来源**：Rex（SRE 工程师）— **决策：NO-GO**

### 阻塞项（必须在生产部署前解决）

| # | 阻塞项 | 严重度 | 修复方案 |
|---|--------|--------|---------|
| B-1 | 凭据泄露（2 个 `.env` 文件含真实 API Key） | SEV-1 | 立即轮换密钥，删除明文，安装 pre-commit 扫描 |
| B-2 | Prometheus 配置未挂载 → 监控不可用 | SEV-2 | 添加 volume mount |
| B-3 | API Key 烘焙在 Docker Build Args → 可通过 `docker history` 提取 | SEV-2 | 运行时注入，不使用 build args |
| B-4 | 后端无 `/metrics` 端点 → Prometheus scrape 空白 | SEV-2 | 添加 prometheus_client + `/metrics` |
| B-5 | 无 HTTPS / 反向代理 | SEV-2 | 添加 nginx/traefik TLS 终止 |

### 高优先级（应在生产前解决）

| # | 行动项 |
|---|--------|
| H-1 | SQLite → PostgreSQL 迁移 |
| H-2 | Redis 共享限流（多 worker） |
| H-3 | Grafana 密码 + Dashboard 预置 |
| H-4 | Minimax API 断路器 + 可配置超时 |
| H-5 | 自动化数据库备份 + 异地存储 |
| H-6 | Alertmanager 告警规则 |
| H-7 | 结构化 JSON 日志 |

### 单点故障分析

| SPOF | 风险 |
|------|------|
| 单容器 1 worker | Backend 崩溃 = 全部 API 停止 |
| SQLite 单文件 | 文件损坏 = 全量数据丢失 |
| 单主机部署 | 主机故障 = 完全宕机 |

---

## 🔍 第五部分：测试评估

> **来源**：Tessa（测试专家）— 综合评分 **4.9/10**

### 覆盖概览

| 维度 | 评分 | 关键缺口 |
|------|------|---------|
| Backend 单元测试 | 5/10 | 中间件全部未测试 |
| Backend 集成测试 | 6/10 | API 端点 + Docker E2E 较好 |
| Frontend 测试 | 3/10 | 页面/hooks/stores 几乎空白 |
| E2E 测试 | 7/10 | Docker 多阶段设计优秀 |
| 安全测试 | 2/10 | 无 rate_limit/security_headers 测试 |
| **加权总分** | **4.9/10** | — |

### 关键缺失

**🔴 Critical（6 项）**：
- auth.py 单元测试（仅 E2E 覆盖）
- rate_limit.py 测试（安全关键模块零测试）
- MinimaxClient 集成测试（超时/重试/错误场景）
- data_management.py 测试（备份恢复零覆盖）
- 前端核心 hooks（useProject/useChapter/useCharacter/useAutoSave）
- 前端页面组件（10 个页面全部无测试）

**🟡 High（7 项）**：
- content_edit.py / timeline.py / 中间件模块测试
- 前端 stores（editorStore/projectStore）
- 前端 API 客户端（10/11 模块无测试）
- 部分测试为"伪测试"（hooks.test.ts 测试内联函数而非真实模块）

### 补强预估：~15 人天

---

## 🔍 第六部分：文档审计

> **来源**：Docu（技术文档师）— 综合评分 **3.5/10**

### 文档质量矩阵

| 维度 | 评分 | 主要问题 |
|------|------|---------|
| 完整性 | 5/10 | 缺 Runbook/ADR/CHANGELOG/CONTRIBUTING/测试指南/安全策略 |
| 准确性 | 2/10 | **两份 API 文档互相矛盾且均与代码不匹配**，22+ 端点未文档化 |
| 入职体验 | 6/10 | README 基础可用但缺架构图/测试说明/完整环境变量 |
| Runbook 可用性 | 2/10 | 仅 Docker 故障排查，无应用/API/DB 层故障手册 |
| API 文档 | 2/10 | 两份矛盾文档，Swagger 被禁用，端点缺失严重 |
| 内联文档 | 2/10 | 函数文档仅中文短语，无参数/返回值/异常说明 |
| **加权总分** | **3.5/10** | — |

### Top 5 文档改进

| # | 行动 | 优先级 |
|---|------|--------|
| 1 | 统一并重写 API 文档（合并 2 份，按实际代码重写，补 22+ 端点） | 🔴 P0 |
| 2 | 创建事故响应 Runbook（P0-P4 级别 + 故障分步手册） | 🔴 P0 |
| 3 | 改善内联代码文档（Google 风格 docstring + 参数/返回值/异常） | 🟠 P1 |
| 4 | 创建开发者入职包（CONTRIBUTING + ARCHITECTURE + TESTING + CHANGELOG） | 🟠 P1 |
| 5 | 清理文档债务（合并重复文档、归档历史报告、移动位置不当文件） | 🟠 P1 |

---

## ✅ 综合行动清单（按优先级排序，去重合并）

### SEV-1 / Blocking（立即执行）

| # | 行动 | 负责角色 | 紧急度 | 来源 |
|---|------|---------|--------|------|
| 1 | **轮换 Minimax API Key**，从所有 `.env` 中删除真实密钥 | 开发者 | ⚡ 立即 | Rex CR-01 |
| 2 | 安装 git-secrets/gitleaks pre-commit hook | 开发者 | ⚡ 立即 | Rex |
| 3 | 添加 `prometheus.yml` volume mount 到 docker-compose | DevOps | P0 | Rex/Archi CR-05 |
| 4 | 添加 `/metrics` 端点（prometheus_client） | Backend | P0 | Rex B-4 |
| 5 | 移除 Docker Build Args 中的 API_KEYS，改为运行时注入 | DevOps | P0 | Rex B-3 |
| 6 | 部署 HTTPS 反向代理（nginx/traefik + TLS） | DevOps | P0 | Rex B-5 |

### P0 — 生产部署前（1-2 周）

| # | 行动 | 负责角色 | 来源 |
|---|------|---------|------|
| 7 | 修复 WriterAgent `update_context()` 缺少 `await` 的 bug | Backend | Cody ME-06 |
| 8 | 修复 CharacterAgent 缺少 `project_id` 参数 | Backend | Cody ME-07 |
| 9 | 修复 WorldbuildingAgent 用 `world_name` 替代 `project_id` | Backend | Cody ME-08 |
| 10 | 为 ContextManager 添加 `asyncio.Lock` 防竞态 | Backend | Cody HI-02 |
| 11 | CRUD update 添加乐观锁（`updated_at` 版本检查） | Backend | Cody HI-03 |
| 12 | 添加 `MinimaxClient.close()` 方法 + 复用 HTTPX 连接池 | Backend | Archi P0-2 |
| 13 | 为 auth.py + rate_limit.py + security.py 添加单元测试 | Backend | Tessa P0 |
| 14 | 统一并重写 API 文档（合并 2 份，补 22+ 端点） | Docu | Docu P0 |

### P1 — 扩展前（2-4 周）

| # | 行动 | 负责角色 | 来源 |
|---|------|---------|------|
| 15 | 制定 SQLite → PostgreSQL 迁移计划 + Alembic 迁移 | Backend/DevOps | Archi P0-1 |
| 16 | 迁移 Redis 共享限流（替代内存 defaultdict） | Backend | Rex H-2 |
| 17 | Grafana 强密码 + Dashboard JSON 预置 | DevOps | Rex H-3 |
| 18 | Minimax API 调用断路器 + 超时配置 | Backend | Rex H-4 |
| 19 | 自动化数据库备份 + 异地存储 + 恢复测试 | DevOps | Rex H-5 |
| 20 | Alertmanager 告警规则 + 通知渠道（Slack/Email） | DevOps | Rex H-6 |
| 21 | 结构化 JSON 日志（应用层） | Backend | Rex H-7 |
| 22 | 前端核心 hooks 测试（useProject/useChapter/useCharacter） | Frontend | Tessa P0 |
| 23 | 前端 page smoke tests（至少验证渲染） | Frontend | Tessa P1 |
| 24 | 创建事故响应 Runbook + 开发者入职包 | Docu | Docu P0/P1 |

### P2 — 改进性（1-2 月）

| # | 行动 | 负责角色 | 来源 |
|---|------|---------|------|
| 25 | 引入 Agent 编排器 WorkflowOrchestrator | Backend | Archi P1-5 |
| 26 | CRUD 层迁移至 SQLAlchemy 2.0 async 风格 | Backend | Archi P1-6 |
| 27 | 标准化错误响应格式 + 统一 HTTPException 脱敏 | Backend | Cody ME-02/04 |
| 28 | 添加 pytest-cov + CI workflow (.github/workflows/test.yml) | DevOps | Tessa |
| 29 | 清理文档债务（归档历史报告、合并重复文档） | Docu | Docu P1-5 |
| 30 | 为所有公共函数添加 Google 风格 docstring | Backend | Docu/P1-3 |

---

## ⚠️ 待完善 / 已知局限

- **未执行实际渗透测试** — 仅静态分析，未模拟攻击场景（如 prompt injection 实战验证）
- **未执行负载测试** — 未确认 SQLite 并发写入的实际吞吐上限
- **未验证 Minimax API 服务条款** — 密钥轮换前需确认账户策略
- **CSP 域名不匹配** — 前端 `security-headers.conf` 允许 `api.minimaxi.chat` 但实际调用 `api.minimaxi.com`（主理人补充发现）
- **前端测试"伪测试"** — `hooks.test.ts` 测试内联函数而非真实模块导入
- **Swagger 被禁用** — `docs_url=None, redoc_url=None`，非生产环境可考虑恢复

---

## 📚 数据来源 & 成员产出索引

| 成员 | 角色 | 产出类型 | 主要发现数 |
|------|------|---------|-----------|
| Cody（代码审查师） | Code Reviewer | 全栈代码审查报告 | 27 项（6C/9H/11M/4L） |
| Archi（系统架构师） | System Architect | 架构评估 + ADR | 评分 7/10，P0-P2 债务 13 项 |
| Rex（SRE 工程师） | SRE Engineer | 事故响应 + 部署检查 | SEV-1，NO-GO，5 阻塞 + 16 非阻塞 |
| Tessa（测试专家） | Testing Expert | 测试覆盖 + 策略评估 | 评分 4.9/10，~15 人天补强 |
| Docu（技术文档师） | Technical Writer | 文档质量审计 | 评分 3.5/10，5 项优先改进 |
| Zhen（工程督导） | Engineering Director | 汇编 + CSP/nginx 补充发现 | 主理人综合报告 |

---

> 本报告由工程保障团队 AI 协作生成，基于对 ~200 源文件和 ~18 文档文件的静态分析。关键决策（密钥轮换、部署推进）请由人类工程负责人复核并执行。
