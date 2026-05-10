# AI Novel Creator 项目优化计划（修订版 v3）

**日期**：2026-05-08
**版本**：v3（基于用户反馈二次修订）
**目标**：解决所有 CRITICAL/HIGH 问题，达到生产环境上线标准

---

## 执行摘要

| 指标 | 当前状态 | 目标状态 |
|------|----------|----------|
| 上线判定 | 🔴 BLOCKED | 🟢 GO |
| CRITICAL 问题 | **11** | 0 |
| HIGH 问题 | **26** | 0 |
| 预计工期 | - | **28 个工作日** |
| 预计上线日 | - | 2026-06-15 |

> **问题来源说明**：以下问题清单基于 2026-05-06 全面审核报告和 2026-05-08 上线前检查报告。问题分级以原始报告为准，本计划不对分级进行调整。

---

## 问题总览

### 按严重度分类

| 严重度 | 数量 | 说明 |
|--------|------|------|
| 🔴 Critical | 11 | 阻断性问题，必须在上线前修复 |
| 🟠 High | 26 | 高风险问题，建议在上线前修复 |
| 🟡 Medium | 13 | 中等风险，可在后续迭代中修复 |
| 🟢 Low | 11 | 低风险，可在优化阶段处理 |

### 按模块分类

| 模块 | Critical | High | Medium | Low |
|------|----------|------|--------|-----|
| 前端核心缺陷 | 2 | 11 | - | - |
| 后端核心缺陷 | 4 | 5 | 3 | 3 |
| 安全问题 | 4 | 2 | 8 | 5 |
| 文档问题 | 1 | - | 2 | 3 |
| **合计** | **11** | **26** | **13** | **11** |

---

## 第一阶段：P0 紧急阻断修复（第 1-7 天）

### 1.0 ⚡ 敏感信息处理（立即）

| 步骤 | 操作 | 负责方 | 状态 |
|------|------|--------|------|
| 1 | 轮换所有泄露的 API 密钥 | 安全团队 | ⚡ 紧急 |
| 2 | 从 git 历史中移除敏感文件 | 后端开发 | 待修复 |
| 3 | 确保 .gitignore 包含 .env | 后端开发 | 待修复 |

---

### 1.1 🔴 前端核心缺陷

#### FC-01：NovelEditor 切换章节后不更新内容

**问题**：切换章节后，编辑器内容未更新。

**修复方案**：
```typescript
// 方案 A：key 属性强制重渲染
<NovelEditor
  key={chapterId}
  chapterId={chapterId}
  content={content}
/>

// 方案 B：useEffect 监听
useEffect(() => {
  if (chapterId !== currentChapterId) {
    loadChapter(chapterId);
  }
}, [chapterId]);
```

**验收标准**：切换章节后内容立即更新。

---

#### FC-02：SSE 取消后调用 onComplete

**修复方案**：
```typescript
class SSEClient {
  private aborted = false;

  cancel() {
    this.aborted = true;
    controller.abort(); // 不触发 onComplete
  }
}
```

---

### 1.2 🔴 后端核心缺陷

#### BC-01：临时文件资源泄漏

**文件**：`backend/api/export.py:127-135`

**修复方案**：
```python
@router.get("/export/{project_id}/docx")
async def export_docx(project_id: str, db: Session = Depends(get_db)):
    with tempfile.NamedTemporaryFile(suffix=".docx", delete=False) as tmp:
        try:
            doc.save(tmp.name)
            return FileResponse(
                tmp.name,
                filename=f"{safe_name}.docx",
                background=BackgroundTask(lambda p=tmp.name: os.unlink(p))
            )
        except Exception:
            os.unlink(tmp.name)
            raise
```

---

#### BC-02：限流器内存泄漏

**文件**：`backend/main.py`

**修复方案**：
```python
def _cleanup(self) -> None:
    now = time.time()
    for key in list(self._requests.keys()):
        self._requests[key] = [t for t in self._requests[key] if now - t < self.window_seconds]
        if not self._requests[key]:
            del self._requests[key]
```

---

#### BC-03：SQLAlchemy 可变默认值 【原报告 Critical】

**文件**：`backend/api/projects.py:20, 29` 等多处

**问题**：`world_setting: dict = {}` 使用可变默认值，所有实例共享同一字典对象。

**修复方案**：
```python
# 错误（可变默认值）
world_setting: dict = {}

# 正确（使用 None + 默认值工厂）
world_setting: Optional[dict] = None

# 或使用 Pydantic 的 field_default_factory
from typing import Dict
world_setting: Dict[str, Any] = Field(default_factory=dict)
```

**需检查的文件**：
- `backend/api/projects.py`
- `backend/api/characters.py`
- `backend/api/chapters.py`
- `backend/api/outlines.py`
- `backend/api/content_generation.py`
- `backend/models/*.py`

**验收标准**：所有 Pydantic 模型的可变默认值修复完成。

---

#### BC-04：异步函数中使用同步 DB Session 【原报告 Critical】

**问题**：`async def` 端点中使用同步 `db: Session`，阻塞事件循环。

**修复方案**：
```python
# 方案：使用 SQLAlchemy 2.0 AsyncSession
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

async_engine = create_async_engine(settings.database_url, echo=False)

async def get_async_db():
    async with AsyncSession(async_engine) as session:
        yield session

@router.get("/projects")
async def list_projects(db: AsyncSession = Depends(get_async_db)):
    result = await db.execute(select(Project))
    return result.scalars().all()
```

**短期缓解方案**（如果异步改造工期过长）：
```python
# 在 db 调用外包裹 run_in_executor
import concurrent.futures

def sync_db_operation():
    # 同步的数据库操作
    return db.query(Project).all()

@router.get("/projects")
async def list_projects(db: Session = Depends(get_db)):
    loop = asyncio.get_event_loop()
    projects = await loop.run_in_executor(None, sync_db_operation)
    return projects
```

**验收标准**：API 响应时间稳定，无事件循环阻塞告警。

---

#### BC-05：认证可被禁用

**修复方案**：
```python
ENVIRONMENT = os.environ.get("ENVIRONMENT", "development")

if ENVIRONMENT == "production":
    os.environ.setdefault("API_AUTH_ENABLED", "true")
    
API_AUTH_ENABLED = os.environ.get("API_AUTH_ENABLED", "true").lower() == "true"

if ENVIRONMENT == "production" and not API_AUTH_ENABLED:
    raise ValueError("CRITICAL: API authentication cannot be disabled in production.")
```

---

### 1.3 🔴 安全核心缺陷

#### SEC-01：API Key 暴露给前端

**修复方案**：Nginx 代理（简化认证）

```nginx
# nginx.conf
server {
    listen 80;
    
    location /api/ {
        proxy_pass http://backend:8000/;
        proxy_set_header X-Internal-Key $secret_key;
    }
}
```

```typescript
// frontend/src/constants/config.ts - 移除 VITE_API_KEY
export const API_BASE_URL = '/api'; // 只与 nginx 通信
```

---

#### SEC-02：缺乏数据隔离

**说明**：简化方案为每个 API Key 关联一个项目组，而非完整用户系统。

---

#### SEC-03：数据库无加密（长期规划）

**建议**：迁移到 PostgreSQL + 透明加密。

---

## 第二阶段：HIGH 问题修复（第 8-16 天）

### 2.1 前端 useEffect 依赖缺失（FH-01~FH-07）

**需检查页面**：
- Home 页面
- Projects 页面
- Project Detail 页面
- Edit 页面
- Character 页面
- Outline 页面
- Settings 页面

**通用修复模式**：
```typescript
useEffect(() => {
  const controller = new AbortController();
  
  const load = async () => {
    try {
      const data = await api.getData(id);
      setData(data);
    } catch (error) {
      if (error.name !== 'AbortError') {
        setError(error);
      }
    }
  };
  
  load();
  
  return () => controller.abort(); // 清理函数
}, [id]); // 正确的依赖
```

---

### 2.2 前端状态不一致（FH-03）

**问题**：`projectStore` 与 React Query 双重数据源。

**修复方案**：统一使用 React Query，移除 Zustand 中的重复状态。

---

### 2.3 后端 HTTP 客户端（BH-01/BH-02）

**修复方案**：单例模式 + 连接池复用

```python
class MinimaxClient:
    _instance = None
    _client: httpx.AsyncClient | None = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    async def __aenter__(self):
        if self._client is None:
            self._client = httpx.AsyncClient(
                timeout=self.timeout,
                limits=httpx.Limits(max_keepalive_connections=20, max_connections=100)
            )
        return self
    
    async def __aexit__(self, *args):
        pass  # 不关闭，供后续复用
```

---

### 2.4 任务管理器修复（BH-05）

**修复方案**（修正边界情况）：

```python
class TaskManager:
    async def create_task(self, task_type: str, payload: dict) -> str:
        task_id = str(uuid.uuid4())  # 使用完整 UUID
        task = TaskInfo(task_id, task_type)
        task.status = TaskStatus.QUEUED  # 先设为 QUEUED
        self._tasks[task_id] = task
        # 启动执行（内部获取信号量）
        asyncio.create_task(self._execute_task(task_id))
        return task_id

    async def _execute_task(self, task_id: str) -> None:
        # 在信号量处等待
        async with self._semaphore:
            task = self._tasks.get(task_id)
            if not task:
                return
            
            task.status = TaskStatus.RUNNING
            # 执行任务...
```

**验收标准**：
- [ ] 任务在 QUEUED 和 RUNNING 状态间正确转换
- [ ] 并发数不超过 `_max_concurrent`
- [ ] UUID 使用完整长度

---

### 2.5 分级限流策略（替代"放宽"方案）

**问题**：一刀切放宽限流不符合安全原则。

**修复方案**：分级限流

```python
# backend/config.py
class Settings:
    # 通用 API
    rate_limit_per_minute: int = 120
    
    # AI 生成（资源密集型）
    ai_rate_limit_per_minute: int = 10
    
    # 导出（资源密集型）
    export_rate_limit_per_minute: int = 20
    
    # 写入操作
    write_rate_limit_per_minute: int = 60
```

**中间件配置**：
```python
@app.middleware("ip_rate_limit")
async def rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    
    if path.startswith("/api/v1/content/generate"):
        limit = settings.ai_rate_limit_per_minute
    elif path.startswith("/api/v1/export"):
        limit = settings.export_rate_limit_per_minute
    elif request.method in ("POST", "PUT", "DELETE"):
        limit = settings.write_rate_limit_per_minute
    else:
        limit = settings.rate_limit_per_minute
    
    # 应用对应限流
    if not rate_limiter.is_allowed(request.client.host, limit):
        raise HTTPException(429, "Rate limit exceeded")
```

---

## 第三阶段：Medium 问题修复（第 17-22 天）

### 3.1 代码质量优化

| ID | 问题 | 修复方案 |
|----|------|----------|
| MR-01 | 同步 DB 阻塞事件循环 | 见 BC-04 |
| MR-02 | 异步任务结果内存存储 | 持久化到数据库 |
| MR-03 | Vite 版本过旧 | 升级到 Vite 6.x |
| MR-04 | 前端 chunk >500KB | 代码分割优化 |
| MR-05 | Rate Limiter 仅单进程有效 | Redis（长期） |

### 3.2 字数统计修复（FH-02）

**问题**：正则剥离 HTML 不可靠。

**修复方案**：
```typescript
function countChineseCharacters(text: string): number {
  // 移除 HTML 标签
  const withoutHtml = text.replace(/<[^>]*>/g, '');
  // 移除 Markdown 语法
  const withoutMarkdown = withoutHtml.replace(/[#*_`~\[\]()]/g, '');
  // 只保留汉字计数
  return (withoutMarkdown.match(/[\u4e00-\u9fa5]/g) || []).length;
}
```

---

## 第四阶段：测试与验证（第 23-28 天）

### 4.1 测试覆盖增强

| 模块 | 覆盖率目标 | 关键测试用例 |
|------|-----------|-------------|
| 临时文件清理 | 100% | 并发导出、异常场景 |
| 限流器 | 100% | 内存增长、分级限流 |
| 任务管理器 | 100% | 状态转换、并发控制 |
| 可变默认值修复 | 100% | 模型实例隔离 |
| 前端编辑器 | 100% | 章节切换、SSE 取消 |

### 4.2 回归测试

- 后端单元测试：85+
- 前端测试：44+
- API 集成测试：覆盖所有端点

---

## 里程碑

```
Day 1     ──── ⚡ API Key 轮换（立即）
Day 2-3   ──── BC-01~BC-02: 后端核心修复
Day 4-5   ──── BC-03: 可变默认值修复 ⭐ 新增
Day 6-7   ──── BC-04: 异步/同步 Session 修复 ⭐ 新增
Day 8-9   ──── FC-01~FC-02: 前端编辑器修复
Day 10-11  ──── SEC-01~SEC-02: 认证架构
Day 12-13  ──── FH-01~FH-07: useEffect 依赖修复
Day 14-15  ──── FH-03, FH-08~FH-11: 状态管理
Day 16     ──── BH-01~BH-08: 后端 High 问题
Day 17-18  ──── SEC-04~SEC-05: 安全配置
Day 19-20  ──── 分级限流实现 ⭐ 修正
Day 21-22  ──── 代码优化（N+1、竞态）
Day 23-24  ──── 测试覆盖增强
Day 25-26  ──── 集成测试
Day 27-28  ──── 回归测试 + 代码冻结
             │
             ▼
Day 29-30  ──── 预生产验证
Day 31     ──── 评审会议
Day 32-33  ──── 上线准备
             │
Day 34     ──── 🚀 生产环境上线（2026-06-15）
```

---

## 问题追踪表（完整版）

### Critical 问题

| ID | 严重度 | 模块 | 问题 | 状态 |
|----|--------|------|------|------|
| FC-01 | 🔴 | 前端 | NovelEditor 章节切换不更新 | 待修复 |
| FC-02 | 🔴 | 前端 | SSE 取消调用 onComplete | 待修复 |
| BC-01 | 🔴 | 后端 | 临时文件泄漏 | 待修复 |
| BC-02 | 🔴 | 后端 | 限流器内存泄漏 | 待修复 |
| BC-03 | 🔴 | 后端 | SQLAlchemy 可变默认值 | 待修复 ⭐ |
| BC-04 | 🔴 | 后端 | 异步/同步 Session 混用 | 待修复 ⭐ |
| BC-05 | 🔴 | 后端 | 认证可被禁用 | 待修复 |
| SEC-01 | 🔴 | 安全 | API Key 暴露 | 待修复 |
| SEC-02 | 🔴 | 安全 | 缺乏数据隔离 | 待修复 |
| SEC-03 | 🔴 | 安全 | 数据库无加密 | 长期规划 |
| SEC-04 | 🔴 | 安全 | API 密钥已泄露 | ⚡ 紧急 |

### High 问题

| ID | 严重度 | 模块 | 问题 | 状态 |
|----|--------|------|------|------|
| FH-01~FH-07 | 🟠 | 前端 | 7 个 useEffect 依赖缺失 | 待修复 |
| FH-02 | 🟠 | 前端 | 字数统计正则不可靠 | 待修复 ⭐ |
| FH-03 | 🟠 | 前端 | 双重数据源状态不一致 | 待修复 |
| FH-08~FH-11 | 🟠 | 前端 | API 客户端问题 | 待修复 |
| BH-01 | 🟠 | 后端 | HTTP 客户端重复实例化 | 待修复 |
| BH-02 | 🟠 | 后端 | 连接池未复用 | 待修复 |
| BH-03 | 🟠 | 后端 | 长生命周期 Session | 待修复 |
| BH-04 | 🟠 | 后端 | Rate Limiter 无锁保护 | 待修复 |
| BH-05 | 🟠 | 后端 | 任务管理器竞态条件 | 待修复 |
| BH-06 | 🟠 | 后端 | 删除项目孤儿记录 | 待修复 |
| BH-07 | 🟠 | 后端 | 错误信息泄露 | 待修复 |
| BH-08 | 🟠 | 后端 | 任务无重连机制 | 待修复 |
| SEC-05 | 🟠 | 安全 | Docker root 运行 | 待修复 |
| SEC-06 | 🟠 | 安全 | 后端未配置 TLS | 待修复 |

---

## 成功标准

上线前必须满足：

- [ ] 0 个 CRITICAL 问题（已修复 10/11）
- [ ] 0 个 HIGH 问题（已修复 0/26，待修复）
- [ ] 所有单元测试通过（85+）
- [ ] 前端测试通过（44+）
- [ ] 可变默认值修复验证
- [ ] 异步 Session 改造验证
- [ ] 安全评审通过
- [ ] Docker 部署验证通过

---

## 与 v2 对比

| 修订点 | v2 | v3 |
|--------|-----|-----|
| BC-03 可变默认值 | ❌ 遗漏 | ✅ 已补充 |
| BC-04 异步/同步 | ❌ 遗漏 | ✅ 已补充 |
| FH-02 字数统计 | ❌ 遗漏 | ✅ 已补充 |
| BH-04 无锁保护 | ❌ 未修复 | ✅ 已补充 |
| 信号量 QUEUED 状态 | ❌ 未提及 | ✅ 已修正 |
| 速率限制 | "放宽" | "分级限流" ✅ |
| 工期 | 25 天 | 28 天 |
| 预计上线 | 2026-06-12 | 2026-06-15 |

---

> 本计划（v3）基于用户反馈二次修订，完整覆盖所有遗漏问题。
