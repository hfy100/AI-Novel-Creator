# AI Novel Creator — 修复计划（PRD）

**版本**：v1.0  
**日期**：2026-05-10  
**基础**：[全面工程审查报告](./full-audit-incident-response-2026-05-10.md)（49 项发现）  
**决策**：当前 NO-GO，修复完毕重新评估后准生产

---

## 📌 执行摘要

### 当前状态

| 维度 | 评分 | 状态 |
|------|------|------|
| 🚨 部署决策 | — | **NO-GO** — 5 项阻塞 |
| 📐 架构健康度 | 7.0/10 | 骨架良好，3 项结构性瓶颈 |
| 🧪 测试覆盖 | 4.9/10 | 中间件零测试，前端 3/10 |
| 📋 文档质量 | 3.5/10 | API 文档严重过时 |
| 🔴 严重问题 | 9 项 | 含 1 个 SEV-1 凭据泄露 |
| 🟠 高优先级 | 16 项 | 横跨安全/性能/正确性 |

### 修复路线图概览

```
阶段 0 (0-1天)    阶段 1 (1-2周)     阶段 2 (2-4周)      阶段 3 (1-2月)
█████            ██████████         ████████████████    ████████████████
凭据轮换         5 项阻塞修复       P0/P1 关键改善       P2 结构化改善
     ↓                ↓                  ↓                   ↓
  安全底线         生产准入           质量补强            技术演进
```

### 总资源估算

| 阶段 | 时间 | 人力 | 关键技能 |
|------|------|------|---------|
| 阶段 0 | 0-1 天 | 1 人 | DevOps / 安全 |
| 阶段 1 | 1-2 周 | 2-3 人 | DevOps + Backend + 安全 |
| 阶段 2 | 2-4 周 | 3-4 人 | 全栈 + 测试 + 文档 |
| 阶段 3 | 1-2 月 | 2-3 人 | Backend + DevOps |
| **合计** | **5-10 周** | **~45-60 人天** | — |

### Go/No-Go 重新评估节点

| 检查点 | 何时评估 | 谁评估 |
|--------|---------|--------|
| 阶段 1 完成 | 2 周后 | SRE + Tech Lead |
| 阶段 2 完成 | 4 周后 | 全体工程团队 |
| 生产部署 | 阶段 3 可选 | SRE + PM + Tech Lead |

---

## 阶段 0：立即修复（0-1 天）— 安全底线

> **目标**：消除 SEV-1 凭据泄露风险，建立防护机制  
> **人力**：1 人（Backend + DevOps）  
> **阻塞**：无 — 所有依赖就绪

### 检查清单

#### ✅ 步骤 1：轮换 Minimax API Key（30 分钟）

| # | 操作 | 工具/方法 | 负责人 |
|---|------|----------|--------|
| 1.1 | 登录 [Minimax 控制台](https://platform.minimaxi.com) | 浏览器 | DevOps |
| 1.2 | 进入「API Keys」管理页面 | — | DevOps |
| 1.3 | 创建新 API Key，记录在安全位置 | 密码管理器 | DevOps |
| 1.4 | 删除旧 API Key `sk-cp-k7vf5K6qiWEWtXvZ8csklmlkkfO6yhCBXUwlFdu0SSoGMlTg...` | 控制台 | DevOps |
| 1.5 | 验证新 Key 可用：`curl -H "Authorization: Bearer <NEW_KEY>" https://api.minimaxi.com/v1/chat/completions` | curl | DevOps |

#### ✅ 步骤 2：清理磁盘上的凭据（15 分钟）

| # | 操作 | 文件 | 负责人 |
|---|------|------|--------|
| 2.1 | 删除 `backend/.env` 中 `MINIMAX_API_KEY=` 行 | backend/.env | DevOps |
| 2.2 | 删除 `/.env` 中 `MINIMAX_API_KEY=` 行 | .env | DevOps |
| 2.3 | 替换为 `MINIMAX_API_KEY=your_api_key_here` | 两个文件 | DevOps |
| 2.4 | 删除 `API_KEYS=novel-creator-api-key-2026`，改为 `API_KEYS=change-me-in-production` | 两个文件 | DevOps |
| 2.5 | 删除 Grafana 密码回退 `changeme` → 改为不带默认值 | docker-compose.yml | DevOps |
| 2.6 | 运行 `git diff` 确认 `.env` 未入暂存区 | git | DevOps |

#### ✅ 步骤 3：安装防护机制（30 分钟）

| # | 操作 | 命令 | 负责人 |
|---|------|------|--------|
| 3.1 | 安装 gitleaks | `winget install gitleaks` 或 `go install github.com/gitleaks/gitleaks/v8@latest` | DevOps |
| 3.2 | 添加 pre-commit hook | 创建 `.gitleaks.toml`，注册到 `.git/hooks/pre-commit` | DevOps |
| 3.3 | 扫描 git 历史 | `gitleaks detect --source . --verbose` | DevOps |
| 3.4 | 确认零发现 | 预期结果：No leaks found | DevOps |
| 3.5 | 检查云同步 | 确认 OneDrive/Dropbox/Google Drive 未同步此项目目录 | DevOps |

#### ✅ 步骤 4：验证（15 分钟）

| # | 验证项 | 预期结果 | 负责人 |
|---|--------|---------|--------|
| 4.1 | `grep -r "sk-cp-" . --include="*.env"` | 无结果 | DevOps |
| 4.2 | `grep -r "novel-creator-api-key-2026" .` | 仅在 `.env.example` 和测试文件中 | DevOps |
| 4.3 | 应用重启后 API 认证正常 | 401（无 Key）/ 200（正确 Key） | DevOps |
| 4.4 | AI 生成功能正常 | 成功调用 Minimax API | Backend |

**阶段 0 完成标准**：所有 4 组检查清单 100% 通过

---

## 阶段 1：阻塞项修复（1-2 周）— 生产准入

> **目标**：修复 5 项阻塞 + 3 个 Agent Bug + 基础设施关键修复  
> **人力**：2-3 人（Backend ×2 / DevOps ×1）  
> **前置**：阶段 0 完成

---

### 🔴 阻塞项 1：Prometheus 配置挂载 + /metrics 端点

| 属性 | 内容 |
|------|------|
| **审计引用** | CR-05, Rex B-2, Rex B-4, Archi P2-5 |
| **严重度** | SEV-2（监控完全不可用） |
| **预计工时** | 0.5-1 天 |
| **负责人** | DevOps |
| **依赖** | 无 |

**操作步骤**：

1. **修复 docker-compose.yml Prometheus 配置挂载**：
   ```yaml
   # prometheus 服务 volumes 部分添加：
   volumes:
     - prometheus_data:/prometheus
     - ./backend/prometheus.yml:/etc/prometheus/prometheus.yml:ro  # ← 新增
   ```

2. **添加 /metrics 端点** (`backend/main.py`)：
   ```python
   from prometheus_client import generate_latest, REGISTRY
   
   @app.get("/metrics")
   async def metrics():
       return Response(generate_latest(), media_type="text/plain")
   ```
   安装 `pip install prometheus-client`

3. **验证**：
   - `curl http://localhost:8000/metrics` 返回 Prometheus 格式数据
   - Prometheus Targets 页面：backend scrape 状态 UP

---

### 🔴 阻塞项 2：移除 Docker Build Args 中的密钥

| 属性 | 内容 |
|------|------|
| **审计引用** | Rex B-3, Cody HI-08 |
| **严重度** | SEV-2（`docker history` 可提取密钥） |
| **预计工时** | 0.5 天 |
| **负责人** | DevOps |
| **依赖** | 无 |

**操作步骤**：

1. **修改 docker-compose.yml 移除 build arg 并改为运行时注入**：
   ```yaml
   # 删除 frontend build args:
   #   args:
   #     - VITE_API_KEY=${API_KEYS:-...}
   
   # 改为 runtime env:
   environment:
     - API_PROXY_KEY=${API_KEYS}
   ```

2. **修改 frontend/Dockerfile 移除 ARG 声明**：
   ```dockerfile
   # 删除: ARG VITE_API_KEY
   # 删除: ENV VITE_API_KEY=$VITE_API_KEY
   ```

3. **更新 frontend constants/config.ts**：
   ```typescript
   // 统一：生产环境始终通过 nginx proxy 注入
   export const API_KEY = ''; // 永远为空，由 nginx 层注入
   ```

4. **验证**：
   - `docker build` 后 `docker history <image>` 无 Key 踪迹
   - 前端仍能正常调用后端 API

---

### 🔴 阻塞项 3：部署 HTTPS 反向代理

| 属性 | 内容 |
|------|------|
| **审计引用** | Rex B-5 |
| **严重度** | SEV-2（全 HTTP 明文，敏感数据传输风险） |
| **预计工时** | 1-2 天 |
| **负责人** | DevOps |
| **依赖** | 阻塞项 2（密钥管理必须先解决） |

**操作步骤**：

1. **方案选择**：推荐 nginx 作为反向代理（已存在于前端容器）或添加独立 traefik
2. **添加 nginx HTTPS 配置**：修改 `frontend/nginx.conf`，添加 SSL 配置
3. **TLS 证书**：
   - 开发/测试：自签名证书
   - 生产：Let's Encrypt (certbot) 或云服务商托管证书
4. **强制 HTTPS 重定向**：HTTP → HTTPS 301
5. **HSTS header**：`Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

### 🔴 阻塞项 4+5+6：3 个 Agent Bug 修复

| # | Bug | 审计引用 | 预计工时 | 负责人 |
|---|-----|---------|---------|--------|
| B-1 | WriterAgent `update_context()` 缺 `await` | Cody ME-06/CR-06 | 0.5 天 | Backend |
| B-2 | CharacterAgent 缺 `project_id` 参数 | Cody ME-07 | 0.5 天 | Backend |
| B-3 | WorldbuildingAgent 用 `world_name` 替代 `project_id` | Cody ME-08 | 0.5 天 | Backend |

**操作步骤**：

**Bug B-1** (`backend/agents/writer_agent.py:115`)：
```python
# 修复前:
self.context_manager.update_context(...)
# 修复后:
await self.context_manager.update_context(...)
```

**Bug B-2** (`backend/agents/character_agent.py:88-90`)：
```python
# 修复前:
self.context_manager.update_character_state(character_name=..., state_update=...)
# 修复后:
self.context_manager.update_character_state(
    project_id=task.get("project_id", "default"),
    character_name=...,
    state_update=...
)
```

**Bug B-3** (`backend/agents/worldbuilding_agent.py:99`)：
```python
# 修复前:
self.context_manager.update_world_state(world_name, world_setting)
# 修复后:
self.context_manager.update_world_state(
    task.get("project_id", "default"),
    world_setting
)
```

**验证**：每个 Bug 修复后运行对应的 test_agents.py 测试套件

---

### 🟠 关键修复：ContextManager 竞态 + HTTPX 连接池

| 属性 | 内容 |
|------|------|
| **审计引用** | Cody HI-02, Archi P0-2, Cody HI-06 |
| **严重度** | High（并发下数据损坏） |
| **预计工时** | 1-1.5 天 |
| **负责人** | Backend |
| **依赖** | 无 |

**操作步骤**：

1. **ContextManager 添加 asyncio.Lock** (`backend/core/context_manager.py`)：
   ```python
   class ContextManager:
       def __init__(self):
           self._lock = asyncio.Lock()
           # ... existing init ...
       
       async def update_context(self, ...):
           async with self._lock:
               # existing update logic
   ```

2. **MinimaxClient 复用 HTTPX 连接池** (`backend/core/minimax_client.py`)：
   ```python
   class MinimaxClient:
       def __init__(self, ...):
           # 创建持久客户端
           self._client = httpx.AsyncClient(timeout=self.timeout)
       
       async def generate(self, ...):
           # 复用 self._client 而非每次新建
           response = await self._client.post(...)
       
       async def close(self):
           await self._client.aclose()
   ```

3. **CRUD update 添加乐观锁** (`backend/database/crud.py:34-42`)：
   ```python
   def update(self, db, model, id, data):
       obj = db.query(model).filter(
           model.id == id,
           model.updated_at == data.get("_expected_updated_at", obj.updated_at)
       ).first()
       # 409 if not found (concurrent modification)
   ```

---

### 阶段 1 完成标准

| # | 检查项 | 验证方式 |
|---|--------|---------|
| ✅ | Prometheus 配置正确挂载 | `docker compose up` 后 Prometheus Targets 页面 backend 状态 UP |
| ✅ | `/metrics` 端点返回数据 | `curl /metrics` 返回非空 Prometheus 格式 |
| ✅ | Docker Build Args 不含密钥 | `docker history` 零密钥发现 |
| ✅ | HTTPS 反向代理正常工作 | `curl -k https://localhost` 返回 200 |
| ✅ | WriterAgent await 修复 | `test_agents.py::TestWriterAgent` 全通过 |
| ✅ | CharacterAgent project_id 修复 | `test_agents.py::TestCharacterAgent` 全通过 |
| ✅ | WorldbuildingAgent project_id 修复 | `test_agents.py::TestWorldBuildingAgent` 全通过 |
| ✅ | ContextManager 锁 | 并发测试通过 |
| ✅ | HTTPX 连接池复用 | 性能测试：连接数不随调用增长 |

---

## 阶段 2：关键改善（2-4 周）— 质量补强

> **目标**：测试覆盖回升、文档重写、安全加固  
> **人力**：3-4 人（Backend ×2 / Frontend ×1 / 文档 ×1）  
> **前置**：阶段 1 完成

---

### 任务域 A：Backend 测试补强（~6 人天）

| # | 任务 | 预计工时 | 负责人 | 优先级 |
|---|------|---------|--------|--------|
| A1 | `auth.py` 单元测试（无效 key/多 key/空 key/特殊字符） | 0.5 天 | Backend | 🔴 |
| A2 | `rate_limit.py` 测试（60 req/min 通用 + 10 req/min 导出） | 1 天 | Backend | 🔴 |
| A3 | `security.py` 安全头测试 | 0.5 天 | Backend | 🔴 |
| A4 | `MinimaxClient` 集成测试（超时/重试/错误码/余额不足） | 1.5 天 | Backend | 🟠 |
| A5 | `data_management.py` 备份恢复测试 | 1 天 | Backend | 🟠 |
| A6 | `content_edit.py` 润色/扩写/改写结束点测试 | 1 天 | Backend | 🟠 |
| A7 | `error_handlers.py` 异常处理器测试 | 0.5 天 | Backend | 🟡 |
| A8 | `timeline.py` API 测试 | 1 天 | Backend | 🟡 |

### 任务域 B：Frontend 测试补强（~6 人天）

| # | 任务 | 预计工时 | 负责人 | 优先级 |
|---|------|---------|--------|--------|
| B1 | 核心 hooks 测试：useProject / useChapter / useCharacter | 1.5 天 | Frontend | 🔴 |
| B2 | useAutoSave / useVersionHistory 测试 | 1 天 | Frontend | 🔴 |
| B3 | editorStore / projectStore 测试 | 1 天 | Frontend | 🟠 |
| B4 | 页面 smoke tests（Home / Project / Edit） | 1.5 天 | Frontend | 🟠 |
| B5 | 扩展 MSW handlers 覆盖所有 API 端点 | 1 天 | Frontend | 🟠 |
| B6 | 修复 hooks.test.ts "伪测试"（import 真实模块） | 0.5 天 | Frontend | 🟡 |

### 任务域 C：文档补强（~5 人天）

| # | 任务 | 预计工时 | 负责人 | 优先级 |
|---|------|---------|--------|--------|
| C1 | 统一 API 文档（合并 2 份，按实际代码重写，补 22+ 端点） | 2 天 | 文档 | 🔴 |
| C2 | 创建事故响应 Runbook（P0-P4 级别 + 分步手册） | 1 天 | 文档 | 🔴 |
| C3 | 创建开发者入职包（CONTRIBUTING + ARCHITECTURE + TESTING + CHANGELOG） | 1.5 天 | 文档 | 🟠 |
| C4 | 清理文档债务（归档历史报告、合并重复文档） | 0.5 天 | 文档 | 🟠 |

### 任务域 D：安全加固（~5 人天）

| # | 任务 | 预计工时 | 负责人 | 优先级 |
|---|------|---------|--------|--------|
| D1 | Prompt 注入防护（清洗/脱敏用户输入特殊标记） | 1 天 | Backend | 🟠 |
| D2 | 统一 HTTPException 脱敏（内部错误不暴露细节） | 1 天 | Backend | 🟠 |
| D3 | /data/restore 添加请求体大小限制 | 0.5 天 | Backend | 🟡 |
| D4 | CSP 域名修正（`api.minimaxi.chat` → `api.minimaxi.com`） | 0.5 天 | Frontend | 🟡 |
| D5 | 非生产环境恢复 Swagger UI (`/docs`) | 0.5 天 | Backend | 🟢 |
| D6 | 添加 `.env` 到 `.dockerignore` | 0.5 天 | DevOps | 🟡 |
| D7 | 前端 API 响应添加 Zod 运行时校验 | 1 天 | Frontend | 🟡 |

### 任务域 E：基础设施（~5 人天）

| # | 任务 | 预计工时 | 负责人 | 优先级 |
|---|------|---------|--------|--------|
| E1 | Grafana 强密码 + Dashboard JSON 预置 | 1 天 | DevOps | 🟠 |
| E2 | 安装 Alertmanager + 配置告警规则 + Slack 通知 | 1 天 | DevOps | 🟠 |
| E3 | 添加 pytest-cov 覆盖率阈值（≥60%）+ CI workflow | 1.5 天 | DevOps | 🟠 |
| E4 | 应用层结构化 JSON 日志 | 1 天 | Backend | 🟠 |
| E5 | 任务清理器自动调度（lifespan 定期调用 cleanup_old_tasks） | 0.5 天 | Backend | 🟡 |

### 阶段 2 完成标准

| # | 检查项 | 标准 |
|---|--------|------|
| ✅ | Backend 测试覆盖 | ≥60%（从当前 5/10 → 6+/10） |
| ✅ | Frontend 测试覆盖 | hooks + stores + 核心页面有测试 |
| ✅ | API 文档准确性 | 与代码 100% 匹配 |
| ✅ | Runbook 可用性 | 含 P0-P4 故障处理流程 |
| ✅ | CI/CD 就绪 | `git push` 触发 lint + test |
| ✅ | 安全防护 | Prompt 注入 + HTTPException 脱敏 + CSP 修正 |

---

## 阶段 3：结构化改善（1-2 月）— 技术演进

> **目标**：架构升级、技术债清理  
> **人力**：2-3 人（Backend ×2 + DevOps ×1）  
> **前置**：阶段 2 完成（可并行）

---

### 任务域 F：数据库迁移（~10 人天）

| # | 任务 | 预计工时 | 负责人 |
|---|------|---------|--------|
| F1 | 短期：SQLite WAL 模式启用 + 写锁优化 | 1 天 | Backend |
| F2 | 创建 PostgreSQL 数据库 schema（Alembic 迁移脚本） | 3 天 | Backend |
| F3 | 数据迁移脚本（SQLite → PostgreSQL，含验证） | 3 天 | Backend |
| F4 | docker-compose 添加 PostgreSQL 服务 | 1 天 | DevOps |
| F5 | 双写灰度方案（并行运行 SQLite+PG，逐步切换） | 2 天 | Backend |

### 任务域 G：架构演进（~6 人天）

| # | 任务 | 预计工时 | 负责人 |
|---|------|---------|--------|
| G1 | 引入 Agent 编排器 WorkflowOrchestrator（DAG 任务流） | 3 天 | Backend |
| G2 | CRUD 层迁移至 SQLAlchemy 2.0 async 风格 | 2 天 | Backend |
| G3 | 导入优化（sklearn 懒加载、去重 prompt、魔数集中化） | 1 天 | Backend |

### 任务域 H：可靠性增强（~6 人天）

| # | 任务 | 预计工时 | 负责人 |
|---|------|---------|--------|
| H1 | Redis 共享限流（替代内存 defaultdict） | 2 天 | Backend + DevOps |
| H2 | Minimax API 断路器 + 降级策略（Circuit Breaker pattern） | 2 天 | Backend |
| H3 | 自动化数据库备份 + 异地存储 + 恢复测试 | 1.5 天 | DevOps |
| H4 | 标准化错误响应格式（`{error: {code, message}}`） | 0.5 天 | Backend |

### 阶段 3 完成标准

| # | 检查项 | 标准 |
|---|--------|------|
| ✅ | PostgreSQL 迁移 | 100% 数据验证通过 |
| ✅ | Agent 编排器 | DAG 工作流可定义并执行 |
| ✅ | 限流 | Redis 后端，多 worker 共享 |
| ✅ | 断路器 | Minimax 故障时返回降级响应而非 500 |
| ✅ | 备份 | 每日自动备份 + 恢复测试通过 |

---

## 资源规划

### 各阶段人力需求

| 阶段 | 时间 | 角色 | 人数 | 总人天 |
|------|------|------|------|--------|
| 阶段 0 | 0-1 天 | DevOps/安全 | 1 | ~1 |
| 阶段 1 | 1-2 周 | Backend ×2, DevOps ×1 | 3 | ~15-21 |
| 阶段 2 | 2-4 周 | Backend ×2, Frontend ×1, 文档 ×1 | 4 | ~26-30 |
| 阶段 3 | 1-2 月 | Backend ×2, DevOps ×1 | 3 | ~22 |
| **合计** | **5-10 周** | — | — | **~64-74 人天** |

### 技能矩阵

| 技能 | 阶段 0 | 阶段 1 | 阶段 2 | 阶段 3 |
|------|--------|--------|--------|--------|
| Docker | ✅ | ✅ | | ✅ |
| FastAPI / Python | | ✅ | ✅ | ✅ |
| React / TypeScript | | | ✅ | |
| 安全审计 | ✅ | | | |
| 测试编写 | | | ✅ | |
| 技术文档 | | | ✅ | |
| PostgreSQL | | | | ✅ |
| Redis | | | | ✅ |
| Prometheus / Grafana | | ✅ | ✅ | |

---

## 风险矩阵

| # | 风险 | 可能性 | 影响 | 缓解策略 |
|---|------|--------|------|---------|
| R1 | Minimax 不支持多 API Key → 无法按环境分离 | 中 | 高 | 提前联系 Minimax 确认；备用：预算告警 + 使用监控 |
| R2 | HTTPS 证书配置错误 → 部署阻塞 | 中 | 高 | 使用 certbot auto 模式；先自签名测试 |
| R3 | PostgreSQL 迁移出现数据不一致 | 中 | 高 | 迁移后逐表校验行数+checksum；保留 SQLite 备份 |
| R4 | 测试补强引入 flaky tests | 中 | 中 | 添加 retry 机制；CI 中标记 flaky |
| R5 | 阶段 2 工期膨胀 → 上线延期 | 高 | 中 | 按优先级执行（P0 → P1 → P2），允许部分 P2 延期至阶段 3 |
| R6 | 团队人员不足 → 无法并行 | 中 | 中 | 可按顺序执行：先完成阶段 0-1，阶段 2-3 可延后 |
| R7 | 修复引入新 Bug | 中 | 中 | 每个修复必须有对应测试；CI 自动回归 |

---

## Go/No-Go 生产部署检查清单

### 阶段 1 完成后评估

| # | 检查项 | 状态 | 阻塞？ |
|---|--------|------|--------|
| 1 | `.env` 中无真实 API Key | ⬜ | 🔴 阻塞 |
| 2 | git-secrets/gitleaks pre-commit hook 生效 | ⬜ | 🔴 阻塞 |
| 3 | Prometheus 配置挂载 + /metrics 端点正常 | ⬜ | 🔴 阻塞 |
| 4 | Docker Build Args 不含密钥 | ⬜ | 🔴 阻塞 |
| 5 | HTTPS 反向代理已部署 | ⬜ | 🔴 阻塞 |
| 6 | WriterAgent/CharacterAgent/WorldbuildingAgent Bug 已修复 | ⬜ | 🔴 阻塞 |
| 7 | ContextManager 异步锁已添加 | ⬜ | 🟠 建议 |
| 8 | HTTPX 连接池复用已实现 | ⬜ | 🟠 建议 |
| 9 | CRUD 乐观锁已添加 | ⬜ | 🟠 建议 |

**阶段 1 评估结论**：⬜ 待评估 → 若全部 🔴 项通过，可进入有限生产（内测/灰度）

---

### 阶段 2 完成后评估

| # | 检查项 | 状态 | 阻塞？ |
|---|--------|------|--------|
| 10 | Backend 测试覆盖率 ≥60% | ⬜ | 🟠 建议 |
| 11 | 前端核心 hooks/store 有测试 | ⬜ | 🟠 建议 |
| 12 | API 文档与代码一致 | ⬜ | 🟡 |
| 13 | 事故响应 Runbook 已就绪 | ⬜ | 🟠 建议 |
| 14 | CI/CD（lint + test）已配置 | ⬜ | 🟠 建议 |
| 15 | Prompt 注入防护已实现 | ⬜ | 🟠 建议 |
| 16 | Grafana 强密码 + Dashboard | ⬜ | 🟡 |
| 17 | Alertmanager 告警已配置 | ⬜ | 🟠 建议 |

**阶段 2 评估结论**：⬜ 待评估 → 若全部 🟠 项通过，可正式生产部署

---

### 阶段 3 完成后评估（可选）

| # | 检查项 | 状态 |
|---|--------|------|
| 18 | PostgreSQL 已替代 SQLite | ⬜ |
| 19 | Agent 编排器已上线 | ⬜ |
| 20 | Redis 共享限流已生效 | ⬜ |
| 21 | 自动化备份 + 恢复测试通过 | ⬜ |
| 22 | 负载测试通过（预期并发 50+） | ⬜ |

---

## 附录：各阶段每日任务拆解

### 阶段 1 — 第 1 周

| 日 | 任务 | 负责人 |
|----|------|--------|
| Day 1 | 阶段 0 完成（凭据轮换 + gitleaks） | DevOps |
| Day 1-2 | Prometheus 配置挂载 + /metrics 端点 | DevOps |
| Day 2-3 | Docker Build Args 密钥移除 | DevOps |
| Day 3-5 | 3 个 Agent Bug 修复 + 测试验证 | Backend |
| Day 4-6 | HTTPS 反向代理部署 | DevOps |
| Day 5-7 | ContextManager 锁 + HTTPX 连接池 + CRUD 乐观锁 | Backend |

### 阶段 1 — 第 2 周

| 日 | 任务 | 负责人 |
|----|------|--------|
| Day 8-10 | 缓冲 + 集成测试 | 全队 |
| Day 10-14 | 阶段 1 Go/No-Go 评估 | SRE + Tech Lead |

### 阶段 2 — 第 3-4 周

| 日 | 任务域 | 负责人 |
|----|--------|--------|
| Week 3 | 任务域 A（Backend 测试） + 任务域 C（文档） | Backend + 文档 |
| Week 4 | 任务域 B（Frontend 测试） + 任务域 D（安全加固） | Frontend + Backend |
| Week 4 | 任务域 E（基础设施） | DevOps |

### 阶段 2 — 第 5-6 周

| 日 | 任务 | 负责人 |
|----|------|--------|
| Week 5 | 缓冲 + 集成验证 | 全队 |
| Week 6 | 阶段 2 Go/No-Go 评估 | SRE + PM + Tech Lead |

---

> **下一步**：确认资源分配，启动阶段 0 — 立即轮换 Minimax API Key。
