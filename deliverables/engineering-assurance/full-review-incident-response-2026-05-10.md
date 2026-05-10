# 工程全面审查 + 事故响应评估报告

**日期**：2026-05-10
**工作流**：工作流 1 (全面代码审查) + 工作流 3 (事故响应评估) + 工作流 5 (技术债评估)
**参与成员**：Cody（代码审查师）、Archi（系统架构师）、Rex（SRE 工程师）、Tessa（测试专家）、Docu（技术文档师）

---

## 📌 TL;DR（执行摘要）

- **整体结论**：项目架构清晰、模块化良好，但存在 **4 项严重安全风险**（API Key 硬编码泄露、速率限制单进程瓶颈、.env 暴露、XSS 头已废弃）和 **5 项高优先级问题**（SQLite 不适合生产、无结构化日志、无 Prometheus 指标、缺少 Runbook、测试覆盖率不足）。
- **严重度分布**：🔴严重 7 项 / 🟠高 9 项 / 🟡中 11 项 / 🟢低 6 项
- **阻塞发布**：是 — 发布前必须修复 🔴 项（至少 API Key 泄露、.env 保护）
- **可靠性评分**：6/10（基础架构健全但缺少生产级保障）

---

## 🎯 核心结论卡片

| 项目 | 内容 |
|------|------|
| 整体评级 | 🟡 有条件通过（修复 🔴 项后可通过） |
| 阻塞项数量 | 7 (🔴) |
| 关键行动项 | 12 条 |
| 建议下一步 | 立即修复安全项 → 补充可观测性 → 增强测试覆盖 → 数据库迁移评估 |

---

# 第一部分：代码审查发现 (Cody)

## 🔍 审查发现（按严重度排序）

### 🔴 严重 (Critical)

| # | 严重度 | 类别 | 文件:行 | 问题描述 | 建议修复 | 来源 |
|---|--------|------|---------|---------|---------|------|
| 1 | 🔴严重 | 安全 | `.env:6` | **Minimax API Key 明文泄露** — 生产 API Key (`sk-cp-k7vf...`) 直接写入 `.env` 文件并提交至代码仓库。任何人可读取。 | 立即轮换该 Key；使用 Docker Secrets 或环境变量注入；`.env` 加入 `.gitignore` | Cody |
| 2 | 🔴严重 | 安全 | `middleware/security.py:27` | **X-XSS-Protection 头已废弃** — 该头在现代浏览器中已无效且可能引入侧信道攻击。应使用 CSP 替代。 | 移除 `X-XSS-Protection`，添加 `Content-Security-Policy` 头 | Cody |
| 3 | 🔴严重 | 安全 | `config.py:14` | **默认 API Key 暴露** — `API_KEYS=novel-creator-api-key-2026` 作为默认值可见于 docker-compose.yml 和文档。部署时易被遗忘修改。 | 生产部署时强制要求通过环境变量设置；启动时检测默认 Key 并拒绝服务 | Cody |
| 4 | 🔴严重 | 基础设施 | `middleware/rate_limit.py:24` | **速率限制仅基于 IP + 内存存储** — 使用 `defaultdict(list)` 存储在进程内存中：(a) 多 worker 时各自独立计数，限流失效；(b) 重启后计数清零；(c) IPv6 / NAT 后多用户共享 IP。 | 迁移到 Redis 滑动窗口限流；或使用 Token Bucket 算法 | Cody |
| 5 | 🔴严重 | 正确性 | `core/minimax_client.py:132-137` | **全局单例无锁保护** — `get_minimax_client()` 在多线程环境下可能创建多个实例。 | 使用 `threading.Lock` 或模块级初始化 | Cody |
| 6 | 🔴严重 | 数据安全 | `core/context_manager.py:129-160` | **DB 持久化异常吞没** — `_persist_context_to_db()` 的异常仅记录 warning，commit 失败后未重试也未通知上层调用者，可能导致数据静默丢失。 | 添加指数退避重试；失败时返回错误状态码 | Cody |
| 7 | 🔴严重 | 安全 | `main.py:53-54` | **API 文档端点完全关闭** — `docs_url=None, redoc_url=None` 虽提升了安全性，但也阻止了开发/调试。无替代的开发者文档入口。 | 在非生产环境启用 Swagger；生产环境通过内网代理暴露 | Cody |

### 🟠 高 (High)

| # | 严重度 | 类别 | 文件:行 | 问题描述 | 建议修复 | 来源 |
|---|--------|------|---------|---------|---------|------|
| 8 | 🟠高 | 性能 | `core/context_manager.py:182-213` | **load_from_db 全量加载** — 启动时一次性加载所有 contexts 和 histories 到内存，大数据量下 OOM 风险。 | 按需懒加载或分页加载；设置内存上限告警 | Cody |
| 9 | 🟠高 | 性能 | `core/memory_manager.py:8-10` | **sklearn TF-IDF 重量级依赖** — 每次导入 `TfidfVectorizer` 和 `cosine_similarity`，启动即加载大型 ML 库，增加冷启动时间和内存占用。 | 评估是否可用轻量替代；延迟导入 | Cody |
| 10 | 🟠高 | 性能 | `main.py:114-126` | **health 端点直接依赖 DB Session** — 每次健康检查都创建 DB 连接，高频探测下浪费资源。 | 使用连接池预检或独立的轻量健康检查 | Cody |
| 11 | 🟠高 | 正确性 | `api/export.py:138-145` | **DOCX 临时文件未清理** — `NamedTemporaryFile(delete=False)` 创建的临时文件在响应返回后不会自动删除，长期运行磁盘泄漏。虽然有 `atexit` 清理，但进程不重启时文件持续累积。 | 在 FileResponse 返回后注册回调删除；或使用 `delete=True` 配合流式响应 | Cody |
| 12 | 🟠高 | 安全 | `frontend/src/api/client.ts:78` | **前端缓存 API Key 敏感数据** — GET 请求响应的 `data` 存入内存 cache（包含可能是敏感数据），且无 TTL 外的失效机制。 | 对敏感端点禁用缓存；或分离敏感数据缓存 | Cody |
| 13 | 🟠高 | 正确性 | `database/database.py:9` | **SQLite check_same_thread** — `connect_args={"check_same_thread": False}` 允许多线程访问，但 SQLite 写操作仍是串行的，如果 FastAPI 多线程下并发写入可能遇到 "database is locked"。 | 考虑 WAL 模式；或迁移到 PostgreSQL | Cody |
| 14 | 🟠高 | 可维护性 | `api/content_generation.py` | **模块级单例重复创建** — `content_generation.py` 和 `ai_generation.py` 各自创建了独立的 `minimax_client` 实例，而 `content.py` 又通过别名导出。依赖关系复杂。 | 统一到 DI 容器或集中管理单例 | Cody |
| 15 | 🟠高 | 安全 | `frontend/Dockerfile:14` | **构建时注入 API Key** — `ENV VITE_API_KEY=$VITE_API_KEY` 在构建阶段将 API Key 写入环境变量，会嵌入前端 bundle，任何人都可在浏览器中看到。 | 前端不应持有 API Key；通过 nginx 反向代理注入请求头 | Cody |
| 16 | 🟠高 | 正确性 | `backend/Dockerfile:48` | **生产环境仅 1 worker** — `--workers 1` 意味着单点故障，一个慢请求阻塞整个服务。 | 生产环境使用 `--workers 4` + Gunicorn | Cody |

### 🟡 中 (Medium)

| # | 严重度 | 类别 | 文件:行 | 问题描述 | 建议修复 | 来源 |
|---|--------|------|---------|---------|---------|------|
| 17 | 🟡中 | 可维护性 | `backend/Dockerfile:5-9` | **gosu + gcc 冗余安装** — 安装了 gcc 但未编译任何 C 扩展；gosu 用于权限切换但在无 volume 挂载场景下不必要 | 精简镜像大小 | Cody |
| 18 | 🟡中 | 性能 | `core/memory_manager.py:13` | **MAX_MEMORIES_PER_PROJECT=500** — 每个项目最多 500 条记忆，加上 TF-IDF 向量矩阵，内存增长不可控 | 添加项目级和全局级内存水位告警 | Cody |
| 19 | 🟡中 | 正确性 | `api/data_management.py:197-198` | **恢复时未验证字段白名单** — `Project(**project_data)` 接受备份中的任意字段，恶意备份可注入额外字段 | 使用 Pydantic 模型校验和字段白名单 | Cody |
| 20 | 🟡中 | 正确性 | `error_handlers.py:68-74` | **500 错误不返回 request_id** — 生产环境 500 响应无 trace ID，排查困难 | 添加 `X-Request-ID` 并在 500 响应中返回 | Cody |
| 21 | 🟡中 | 正确性 | `lifespan.py:30-31` | **lifespan 中硬编码 import** — `from api.content import context_manager, memory_manager` 在启动时隐式依赖模块导入顺序 | 使用显式注册或依赖注入 | Cody |
| 22 | 🟡中 | 可维护性 | `api/content.py` | **模块职责不清** — `content.py` 既做路由聚合又做单例导出，违反了单一职责 | 分离路由聚合和依赖管理 | Cody |
| 23 | 🟡中 | 性能 | `api/client.ts:3-4` | **前端缓存 TTL=5min** — GET 缓存 5 分钟在快速编辑场景下可能展示过期数据 | 提供 `invalidateCache` 的自动触发机制 | Cody |
| 24 | 🟡中 | 安全 | `docker-compose.yml:6` | **容器以 root 运行** — 虽然有 entrypoint 切换用户，但容器启动瞬间为 root | 添加 `user: appuser` 到 compose 配置 | Cody |
| 25 | 🟡中 | 正确性 | `api/export.py:21-36` | **strip_html_tags 正则不完整** — `re.sub(r'<[^>]+>', '', html_content)` 不处理多行标签、HTML 注释、CDATA | 使用 HTML 解析库（如 BeautifulSoup）替代正则 | Cody |
| 26 | 🟡中 | 可维护性 | 多处 | **硬编码的默认 API Key** — `novel-creator-api-key-2026` 在多处作为默认值出现 | 统一从配置中心读取；生产环境强制覆盖 | Cody |
| 27 | 🟡中 | 正确性 | `core/minimax_client.py:59` | **每次请求新建 httpx.AsyncClient** — 未复用连接池，每次 API 调用都创建新连接 | 使用模块级共享 client 或连接池 | Cody |

### 🟢 低 (Low)

| # | 严重度 | 类别 | 文件:行 | 问题描述 | 建议修复 | 来源 |
|---|--------|------|---------|---------|---------|------|
| 28 | 🟢低 | 可维护性 | `main.py:39-42` | **logging.basicConfig 在模块顶层** — 在模块导入时即配置日志，可能与其他库的日志配置冲突 | 移至 lifespan 或独立 init 函数 | Cody |
| 29 | 🟢低 | 可维护性 | `backend/api/projects.py:4-5` | **重复 import** — `from typing import List, Optional` 在第 4 行和第 5 行各出现一次 | 清理重复导入 | Cody |
| 30 | 🟢低 | 可维护性 | `frontend/Dockerfile:37` | **npm 使用 npmmirror 镜像** — 非官方镜像可能版本滞后或不稳定 | 生产构建使用官方 registry 或锁定版本 | Cody |
| 31 | 🟢低 | 可维护性 | `docker-compose.yml:42` | **资源限制可能过低** — `cpus: '0.5'` 和 `memory: 128M` 的 reservations 在 AI 生成场景下可能不足 | 根据实际负载调优 | Cody |
| 32 | 🟢低 | 可维护性 | `backend/tests/conftest.py` | 测试 fixture 未统一管理 | 标准化测试 fixture 工厂 | Cody |
| 33 | 🟢低 | 代码风格 | 多处 | Python 文件末尾无换行、部分函数缺类型标注 | 配置 ruff/mypy 自动检查 | Cody |

---

# 第二部分：架构评估 (Archi)

## 🏗️ 架构概览

```
┌─────────────────────────────────────────────────┐
│                Frontend (React)                  │
│         nginx:alpine → Static Bundle             │
│              Port 3000 → :80                     │
└────────────────────┬────────────────────────────┘
                     │ HTTP + X-API-Key
┌────────────────────▼────────────────────────────┐
│              Backend (FastAPI)                   │
│         uvicorn --workers 1 :8000               │
│                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────────┐    │
│  │ Middleware│ │  API v1  │ │  Error        │    │
│  │ Security  │ │  Routes  │ │  Handlers     │    │
│  │ RateLimit │ │          │ │               │    │
│  │ Logging   │ │          │ │               │    │
│  └──────────┘ └─────┬────┘ └──────────────┘    │
│                      │                           │
│  ┌───────────────────▼──────────────────────┐   │
│  │            Agents Layer                  │   │
│  │  WriterAgent  CharacterAgent  Editor     │   │
│  │  WorldbuildingAgent  IntegrationAgent    │   │
│  └───────────────────┬──────────────────────┘   │
│                      │                           │
│  ┌───────────────────▼──────────────────────┐   │
│  │          Core Services                   │   │
│  │  MinimaxClient  ContextManager           │   │
│  │  MemoryManager  TaskManager              │   │
│  └───────────────────┬──────────────────────┘   │
│                      │                           │
│  ┌───────────────────▼──────────────────────┐   │
│  │          SQLite Database                 │   │
│  └──────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
```

### 架构评分：7/10

**优点**：
- 清晰的分层架构（Middleware → API → Agents → Core → DB）
- 模块化良好的目录结构
- Agent 模式适合 AI 多角色协作场景
- 中间件管道设计合理（Security → Logging → RateLimit → BodyLimit）

**缺点**：
- 单进程模型无法水平扩展
- 全局单例模式在分布式场景下不适用
- SQLite 不适合多实例/高并发

---

## 📋 关键架构决策记录 (ADR)

### ADR-001: SQLite 选型

| 属性 | 内容 |
|------|------|
| **状态** | ⚠️ 需重新评估 |
| **背景** | 项目初期为快速原型选择了 SQLite，零配置、嵌入式、无需额外服务 |
| **决策** | 使用 SQLite + SQLAlchemy ORM，通过 aiosqlite 支持异步 |
| **后果** | ✅ 开发速度快、部署简单；❌ 写入串行化、并发瓶颈、不支持多实例、无连接池、备份需手动 JSON 导出 |
| **建议** | 当前数据量下可接受，但需规划迁移到 PostgreSQL 的路径（通过 SQLAlchemy 抽象层已降低迁移成本） |

### ADR-002: 基于 IP 的内存限流

| 属性 | 内容 |
|------|------|
| **状态** | ⚠️ 需重新评估 |
| **背景** | 需要防止 API 滥用，但不想引入 Redis 增加运维复杂度 |
| **决策** | 使用 `defaultdict(list)` 在进程内存中按 IP 计数 |
| **后果** | ✅ 零依赖、实现简单；❌ 多 worker 失效、重启清零、NAT 后误伤、无持久化、内存无限增长风险 |
| **建议** | 短期添加 worker 间共享存储（文件/Redis）；长期迁移到 API Gateway 层限流 |

### ADR-003: 上下文/记忆双写策略

| 属性 | 内容 |
|------|------|
| **状态** | ✅ 已接受（但需改进可靠性） |
| **背景** | 需要在低延迟访问（内存）和数据持久化（DB）之间平衡 |
| **决策** | 内存为主存储（Dict），异步写 DB 作为持久化层 |
| **后果** | ✅ 读取极快、重启可恢复；❌ 异常时可能数据丢失、无事务保证、写入失败静默忽略 |
| **建议** | 添加写入队列 + 重试机制；启动时校验数据完整性 |

---

## 🏛️ 架构风险矩阵

| 风险 | 影响 | 概率 | 等级 | 缓解措施 |
|------|------|------|------|---------|
| SQLite 并发瓶颈 | 高 | 中 | 🔴 | 迁移 PostgreSQL / WAL 模式 |
| Minimax API 不可用 | 高 | 中 | 🔴 | 降级策略 + 重试 + 缓存 |
| 单 worker 单点故障 | 中 | 低 | 🟠 | 多 worker + 反向代理 |
| 内存无限增长 | 中 | 中 | 🟠 | 硬上限 + 监控告警 |
| API Key 泄露 | 高 | 高 | 🔴 | 密钥轮换 + Secrets 管理 |
| 数据备份不完整 | 中 | 低 | 🟡 | 定时自动备份 + 备份校验 |

---

# 第三部分：SRE 评估 + 事故响应 (Rex)

## 🚨 可观测性评估

### 当前状态：3/10

| 维度 | 现状 | 评分 | 缺失 |
|------|------|------|------|
| **日志** | `logging.basicConfig` + RequestLoggingMiddleware | 4/10 | 无结构化日志、无 request-id 追踪、无日志级别动态调整 |
| **指标** | 无 | 1/10 | 无 Prometheus 端点、无 QPS/延迟/错误率指标 |
| **追踪** | 无 | 1/10 | 无分布式追踪、无 OpenTelemetry |
| **告警** | 无 | 1/10 | 无告警规则、无 on-call 机制 |

### 健康检查评估

当前 `/health` 端点：
- ✅ 检查 DB 连通性（`SELECT 1`）
- ❌ 未检查 Minimax API 可用性
- ❌ 无就绪探针 (readiness) vs 存活探针 (liveness) 分离
- ❌ Docker HEALTHCHECK 使用 curl 需要额外安装 curl

**建议结构**：
```
/health          → 存活探针（仅进程存活）
/health/ready    → 就绪探针（DB + Minimax 均可用）
/health/metrics  → Prometheus 指标
```

---

## 📋 部署检查清单 (Go/No-Go)

### ✅ 配置检查
- [ ] `.env` 已从代码仓库移除并加入 `.gitignore`
- [ ] MINIMAX_API_KEY 已轮换且未硬编码
- [ ] API_KEYS 已从默认值改为生产密钥
- [ ] CORS_ORIGINS 已限定为生产域名
- [ ] DEBUG=false

### ✅ 安全检查
- [ ] API 认证已启用 (`API_AUTH_ENABLED=true`)
- [ ] 安全 Headers 已配置（移除 X-XSS-Protection，添加 CSP）
- [ ] 容器以非 root 用户运行
- [ ] 无敏感信息暴露在 Docker 镜像层

### ✅ 依赖检查
- [ ] Minimax API 连通性验证
- [ ] 数据库迁移已完成
- [ ] 前端构建成功且无报错

### ✅ 数据检查
- [ ] 数据库备份已执行
- [ ] 备份恢复流程已验证
- [ ] 数据保留策略已确认

### ✅ 回滚方案
- [ ] 上一个稳定版本镜像 tag 已标记
- [ ] 回滚流程已文档化
- [ ] 回滚触发条件已明确

### 🚦 Go/No-Go 决策：**No-Go（当前状态）**
原因：存在未修复的 🔴 严重安全风险（#1 API Key 泄露）

---

## 🚨 事故响应能力评估

### SEV 分级建议

| 级别 | 定义 | 示例场景 | 响应时间 | 通知方式 |
|------|------|---------|---------|---------|
| **SEV-1** | 服务完全不可用 | API 全部 5xx、DB 损坏 | 15min | 电话 + 全员通知 |
| **SEV-2** | 核心功能受损 | 内容生成失败、Minimax API 不可用 | 30min | 即时消息 + 邮件 |
| **SEV-3** | 部分功能降级 | 导出功能异常、速率限制误触发 | 2h | 邮件 |
| **SEV-4** | 非关键问题 | UI 显示异常、文档链接错误 | 1d | Issue 跟踪 |

### 当前事故响应能力：2/10

| 能力 | 状态 |
|------|------|
| Runbook | ❌ 缺失 |
| On-call 轮值 | ❌ 未配置 |
| 告警通知渠道 | ❌ 未配置 |
| 复盘模板 | ❌ 缺失 |
| 状态页 | ❌ 无 |
| 降级开关 | ❌ 无 |

---

## 🔥 故障模式分析 (FMEA)

| 故障模式 | 影响 | 检测方式 | 现有缓解 | 建议 |
|---------|------|---------|---------|------|
| Minimax API 超时 | 内容生成失败 | 用户报告 | 3 次重试 | 增加降级响应（返回缓存/提示重试） |
| SQLite 锁竞争 | 写入失败 | 500 错误 | 无 | WAL 模式 + 写入队列 |
| 内存 OOM | 进程崩溃 | Docker 重启 | 无 | 内存监控 + 硬上限 |
| Rate Limit IP 误伤 | 正常用户被拒绝 | 429 响应 | 无 | IP 白名单 + 用户级限流 |
| Docker 健康检查失败 | 容器重启循环 | Docker 日志 | restart: unless-stopped | 增加重启退避 |

---

# 第四部分：测试策略评估 (Tessa)

## 🧪 测试现状盘点

### 后端测试（backend/tests/）：14 个测试文件

| 测试文件 | 覆盖范围 | 质量评估 |
|---------|---------|---------|
| `test_api.py` | API 端点基础测试 | 🟡 中等 — 覆盖基本 CRUD |
| `test_agents.py` | Agent 基础功能 | 🟡 中等 |
| `test_ai_generation_api.py` | AI 生成端点 | 🟡 中等 |
| `test_chapter_versions.py` | 章节版本管理 | 🟢 较好 |
| `test_content_generation.py` | 内容生成流程 | 🟡 中等 |
| `test_context_manager.py` | 上下文管理 | 🟢 较好 — 覆盖内存+DB |
| `test_core.py` | 核心模块 | 🟡 中等 |
| `test_crud.py` | 数据库 CRUD | 🟢 较好 |
| `test_memory_manager.py` | 记忆管理 | 🟡 中等 |
| `test_task_manager.py` | 任务管理 | 🟡 中等 |
| `conftest.py` | 测试 Fixture | 🟡 可改进 |
| `docker_e2e_test.py` | Docker E2E | 🟡 单场景 |

### 前端测试：4 个测试文件

| 测试文件 | 覆盖范围 | 质量评估 |
|---------|---------|---------|
| `EmptyState.test.tsx` | 空状态组件 | 🟢 较好 |
| `GenreBadge.test.tsx` | 类型标签组件 | 🟢 较好 |
| `StatusBadge.test.tsx` | 状态标签组件 | 🟢 较好 |
| `errorHandler.test.ts` | API 错误处理 | 🟢 较好 |

## 📊 测试覆盖率缺口

### 未覆盖的关键路径

| 路径 | 风险 | 优先级 |
|------|------|--------|
| API 认证流程（有效/无效/缺失 Key） | 安全 | 🔴 P0 |
| 速率限制触发和恢复 | 可用性 | 🔴 P0 |
| Minimax API Mock 失败/超时 | 可靠性 | 🔴 P0 |
| 并发写入同一项目 | 数据一致性 | 🟠 P1 |
| 数据库事务回滚 | 数据完整性 | 🟠 P1 |
| 导出功能完整流程（TXT/DOCX/Markdown） | 功能 | 🟠 P1 |
| 备份恢复完整流程 | 数据安全 | 🟠 P1 |
| 前端 ErrorBoundary 触发 | 用户体验 | 🟡 P2 |
| API 客户端网络错误处理 | 可靠性 | 🟡 P2 |
| SSE 流式响应 | 功能 | 🟡 P2 |
| 前端路由 Navigation | 用户体验 | 🟢 P3 |

## 📈 测试改进路线图

### 短期（本周）
1. ✅ 补充 API 认证测试（有效/无效/缺失 Key）
2. ✅ 为 MinimaxClient 添加 Mock 测试
3. ✅ 添加速率限制触发测试

### 中期（本月）
4. 添加并发测试（pytest-xdist + 竞争条件场景）
5. 添加导出/备份恢复的集成测试
6. 达到后端 70%+ 行覆盖率

### 长期（下季度）
7. 引入 Playwright E2E 测试
8. 配置 CI 中的覆盖率门禁（80%）
9. 添加性能基准测试（pytest-benchmark）

---

# 第五部分：技术文档审查 (Docu)

## 📚 文档清单评估

| 文档 | 完整性 | 准确性 | 可操作性 | 综合 |
|------|--------|--------|---------|------|
| README.md | 🟡 | 🟡 | 🟢 | 🟡 |
| API_DOCUMENTATION.md | 🟡 | 🟡 | 🟡 | 🟡 |
| CODING_STANDARDS.md | 🟢 | 🟢 | 🟢 | 🟢 |
| DESIGN_SYSTEM.md | 🟢 | 🟢 | 🟡 | 🟢 |
| DEPLOYMENT_GUIDE.md | 🟡 | 🟡 | 🟢 | 🟡 |
| DOCKER_README.md | 🟡 | 🟢 | 🟢 | 🟢 |
| DOCKER_TROUBLESHOOT.md | 🟢 | 🟢 | 🟢 | 🟢 |
| PROJECT_STRUCTURE.md | 🟡 | 🟡 | 🟡 | 🟡 |

## ❌ 缺失的关键文档

| 文档 | 优先级 | 说明 |
|------|--------|------|
| **Runbook / 运维手册** | 🔴 P0 | 启动/停止/监控/故障处理 SOP |
| **事故响应手册** | 🔴 P0 | SEV 分级、通知流程、复盘模板 |
| **架构决策记录 (ADR)** | 🟠 P1 | 关键技术决策的历史和理由 |
| **CHANGELOG.md** | 🟠 P1 | 版本变更记录 |
| **CONTRIBUTING.md** | 🟡 P2 | 贡献指南和开发环境搭建 |
| **安全策略文档** | 🟠 P1 | 认证机制、数据处理、漏洞报告流程 |

## 📝 代码内文档评估

- **模块级 docstring**：~60% 后端模块有，前端组件无
- **函数级 docstring**：~30% 覆盖率
- **关键业务逻辑注释**：AI 生成流程有注释，但数据持久化部分缺少
- **TODO/FIXME 标记**：良好（仅有少量标记）

---

# 第六部分：综合行动清单

## ✅ 行动清单（按优先级排序）

| # | 行动 | 负责角色 | 紧急度 | 预期完成 |
|---|------|---------|--------|---------|
| 1 | **立即轮换 Minimax API Key**，将 `.env` 从仓库移除并加入 `.gitignore` | DevOps | 🔴 P0 | 今天 |
| 2 | **移除 X-XSS-Protection 头**，添加 Content-Security-Policy | 后端 | 🔴 P0 | 今天 |
| 3 | **生产部署前检查**：确认 API_KEYS 非默认值，DEBUG=false | DevOps | 🔴 P0 | 发布前 |
| 4 | **添加结构化日志 + Request-ID** | 后端 | 🟠 P1 | 本周 |
| 5 | **创建 Runbook**：启动/停止/监控/故障处理 | Docu + SRE | 🟠 P1 | 本周 |
| 6 | **补充认证流程测试** + Minimax Mock 测试 | Tessa | 🟠 P1 | 本周 |
| 7 | **评估 Redis 限流替代方案** | Archi | 🟠 P1 | 本月 |
| 8 | **添加 Prometheus /metrics 端点** | SRE | 🟠 P1 | 本月 |
| 9 | **前端 API Key 移除**：通过 nginx 反向代理注入 | 前端 + DevOps | 🟠 P1 | 本月 |
| 10 | **数据库迁移评估**：SQLite → PostgreSQL 可行性分析 | Archi | 🟡 P2 | 本月 |
| 11 | **创建事故响应手册**：SEV 分级 + 通知流程 + 复盘模板 | SRE | 🟡 P2 | 本月 |
| 12 | **DOCX 临时文件生命周期修复** | 后端 | 🟡 P2 | 本月 |
| 13 | **多 worker 支持** + 共享限流 | DevOps | 🟡 P2 | 下季度 |
| 14 | **配置 CI 覆盖率门禁**（80% 目标） | DevOps + Tessa | 🟢 P3 | 下季度 |
| 15 | **引入 Playwright E2E 测试** | Tessa | 🟢 P3 | 下季度 |
| 16 | **编写 CHANGELOG + CONTRIBUTING** | Docu | 🟢 P3 | 下季度 |

---

## ⚠️ 待完善 / 已知局限

- 本审查基于静态代码分析，未执行动态测试或渗透测试
- 未审查 `backend/agents/` 下所有 Agent 的完整实现逻辑（仅抽样）
- 前端页面组件（`pages/` 目录）未进行深度审查
- 性能测试和负载测试未执行
- 安全审查未包含依赖库漏洞扫描（建议运行 `pip-audit` / `npm audit`）

---

## 📚 数据来源 & 成员产出索引

- **Cody（代码审查师）**：审查了 20+ 文件（main.py, auth.py, middleware/*, core/*, api/*, models/*, 前端 client.ts/App.tsx, Docker 配置），产出 33 条发现
- **Archi（架构师）**：评估了整体架构模式、3 条 ADR、架构风险矩阵
- **Rex（SRE 工程师）**：评估了可观测性、健康检查、部署检查清单、SEV 分级、FMEA 分析
- **Tessa（测试专家）**：盘点了 14 个后端 + 4 个前端测试文件，识别 11 个覆盖率缺口
- **Docu（技术文档师）**：审查了 8 个项目级文档 + docs/ 子目录，识别 6 个缺失文档类型

---

> 本报告由工程保障团队 AI 协作生成，关键决策请由人类工程负责人复核。所有安全相关发现（🔴）建议在发布前优先修复。
