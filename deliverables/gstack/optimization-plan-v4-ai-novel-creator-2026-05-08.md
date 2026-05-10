# AI Novel Creator 项目优化计划（最终版 v4）

**日期**：2026-05-08
**版本**：v4（最终版，基于用户反馈三次修订）
**目标**：解决所有 CRITICAL/HIGH 问题，达到生产环境上线标准

---

## 执行摘要

| 指标 | 当前状态 | 目标状态 |
|------|----------|----------|
| 上线判定 | 🔴 BLOCKED | 🟢 GO |
| CRITICAL 问题 | **9** | 0 |
| HIGH 问题 | **26** | 0 |
| 预计工期 | - | **28 个工作日** |
| 预计上线日 | - | 2026-06-15 |

> **问题分级说明**：Critical/High 分级严格以原始检查报告为准，不做调整。Medium/Low 数量众多，上线后迭代处理。

---

## 问题总览

### 按严重度分类

| 严重度 | 数量 | 处理策略 |
|--------|------|----------|
| 🔴 Critical | **9** | 必须在第一阶段修复 |
| 🟠 High | **26** | 必须在第二阶段修复 |
| 🟡 Medium | **50** | 上线后迭代处理 |
| 🟢 Low | **36** | 优化阶段处理 |

### Critical 问题清单

| ID | 严重度 | 模块 | 问题 | 状态 |
|----|--------|------|------|------|
| FC-01 | 🔴 | 前端 | NovelEditor 章节切换不更新 | 待修复 |
| FC-02 | 🔴 | 前端 | SSE 取消调用 onComplete | 待修复 |
| BC-01 | 🔴 | 后端 | 临时文件泄漏 | 待修复 |
| BC-02 | 🔴 | 后端 | 限流器内存泄漏 | 待修复 |
| BC-03 | 🔴 | 后端 | SQLAlchemy 可变默认值 | 待修复 |
| BC-04 | 🔴 | 后端 | 异步/同步 Session 混用 | 待修复 |
| SA-01 | 🔴 | 安全 | 前端 API Key 暴露 | 待修复 |
| SA-02 | 🔴 | 安全 | 后端 .env 密钥泄露 | ⚡ 紧急 |
| SA-03 | 🔴 | 安全 | backup 目录敏感文件 | 待修复 |

---

## 第一阶段：P0 紧急阻断修复（第 1-7 天）

### 1.0 ⚡ 敏感信息处理（立即执行）

| 步骤 | 操作 | 负责方 | 状态 |
|------|------|--------|------|
| 1 | 轮换所有泄露的 API 密钥（MiniMax 等） | 安全团队 | ⚡ 紧急 |
| 2 | 从 git 历史中移除敏感文件 | 后端开发 | 待修复 |
| 3 | 检查 backup 目录并清理敏感文件 | 后端开发 | 待修复 |
| 4 | 确保 .gitignore 覆盖敏感路径 | 后端开发 | 待修复 |

---

### 1.1 🔴 前端核心缺陷

#### FC-01：NovelEditor 切换章节后不更新内容

**问题**：切换章节后，编辑器内容未更新。

**修复方案**：
```typescript
// 方案 A：key 属性强制重渲染（推荐）
<NovelEditor
  key={chapterId}  // chapterId 变化时完全重渲染
  chapterId={chapterId}
  content={content}
  onContentChange={handleContentChange}
/>

// 方案 B：useEffect 监听（如果需要保留编辑器状态）
useEffect(() => {
  if (editor && chapterId !== currentChapterId) {
    setCurrentChapterId(chapterId);
    // 更新编辑器内容
    editor.commands.setContent(content || '');
  }
}, [chapterId, content]);
```

**验收标准**：
- [ ] 切换章节后内容立即更新
- [ ] 编辑一个章节不影响其他章节

---

#### FC-02：SSE 取消后调用 onComplete

**修复方案**：
```typescript
class SSEClient {
  private aborted = false;

  cancel() {
    this.aborted = true;
    controller.abort(); // AbortError 不触发 onComplete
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

#### BC-03：SQLAlchemy 可变默认值

**修复方案**：
```python
# 错误（可变默认值）
world_setting: dict = {}

# 正确（None + 默认值工厂）
from typing import Optional, Dict, Any
world_setting: Optional[Dict[str, Any]] = None

# 或使用 Pydantic
world_setting: Dict[str, Any] = Field(default_factory=dict)
```

**需检查文件**：
- `backend/api/projects.py`
- `backend/api/characters.py`
- `backend/api/chapters.py`
- `backend/api/outlines.py`
- `backend/models/*.py`

---

#### BC-04：异步/同步 Session 混用

**说明**：这是架构级改动，工期较长。

**修复方案**：
```python
# 短期方案（优先采用）：run_in_executor
@router.get("/projects")
async def list_projects(db: Session = Depends(get_db)):
    loop = asyncio.get_event_loop()
    projects = await loop.run_in_executor(
        None, 
        lambda: db.query(Project).all()
    )
    return projects

# 长期方案（独立跟进）：AsyncSession
# 需要迁移 engine、Session 工厂、所有 CRUD 操作
# 建议作为技术债务单独排期
```

**验收标准**：
- [ ] 短期：API 响应时间稳定，无事件循环阻塞
- [ ] 长期：全量 AsyncSession 迁移（作为 Phase 2 技术债务）

---

### 1.3 🔴 安全核心缺陷

#### SA-01：API Key 暴露给前端

**修复方案**：Nginx 代理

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
export const API_BASE_URL = '/api';
```

---

#### SA-02：.env 密钥泄露

**修复方案**：
- 轮换所有密钥
- 使用 Docker secrets 或环境变量注入
- 确保 .gitignore 覆盖

---

## 第二阶段：HIGH 问题修复（第 8-16 天）

### 2.1 前端 useEffect 依赖缺失（FH-01~FH-07）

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
  
  return () => controller.abort();
}, [id]);
```

---

### 2.2 后端 HTTP 客户端（BH-01/BH-02）

**修复方案**：单例 + 连接池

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
                limits=httpx.Limits(max_keepalive_connections=20)
            )
        return self
    
    async def __aexit__(self, *args):
        pass  # 不关闭，供后续复用
```

---

### 2.3 任务管理器修复（BH-05）

**修复方案**：
```python
class TaskManager:
    async def create_task(self, task_type: str, payload: dict) -> str:
        task_id = str(uuid.uuid4())
        task = TaskInfo(task_id, task_type)
        task.status = TaskStatus.QUEUED  # 先设为 QUEUED
        self._tasks[task_id] = task
        asyncio.create_task(self._execute_task(task_id))
        return task_id

    async def _execute_task(self, task_id: str) -> None:
        async with self._semaphore:  # 在信号量处等待
            task = self._tasks.get(task_id)
            if not task:
                return
            task.status = TaskStatus.RUNNING
            # 执行...
```

---

### 2.4 分级限流策略

**修复方案**：
```python
# config.py
rate_limit_per_minute: int = 120
ai_rate_limit_per_minute: int = 10  # AI 生成（资源密集）
export_rate_limit_per_minute: int = 20  # 导出（资源密集）
write_rate_limit_per_minute: int = 60  # 写入操作

# 中间件
@app.middleware("rate_limit")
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
    
    # 应用限流...
```

---

## 第三阶段：Medium 问题修复（第 17-22 天）

### 3.1 Medium 问题处理策略

> 注：Medium/Low 问题共 86 个，全部在上线前处理不现实。按以下策略分配：

| 类别 | 数量 | 处理 |
|------|------|------|
| 已在 v3/v4 修复 | 8 | 本阶段确认 |
| 短期可修复 | 5 | 本阶段安排 |
| 上线后迭代 | 73 | 放入 Product Backlog |

### 3.2 短期可修复的 Medium 问题

| ID | 问题 | 修复方案 |
|----|------|----------|
| MR-01 | 同步 DB 阻塞 | 见 BC-04 短期方案 |
| MR-05 | Rate Limiter 无锁 | `asyncio.Lock` 保护 |
| MR-06 | DOCX 临时文件清理 | 见 BC-01 |
| MR-07 | 旧 Edit.tsx 未删除 | 直接删除 |
| MR-09 | 前端 chunk 大小 | 见 3.3 |

### 3.3 确认的问题状态

| v3 声称 | 实际状态 | 处理 |
|---------|---------|------|
| MR-03: Vite 版本过旧 | **已升级到 8.0.11** | ✅ 移除 |
| MR-04: chunk >500KB | **实测 343.6KB** | ✅ 移除 |

---

## 第四阶段：测试与验证（第 23-28 天）

### 4.1 测试覆盖增强

| 模块 | 覆盖率目标 | 关键测试用例 |
|------|-----------|-------------|
| 临时文件清理 | 100% | 并发导出、异常场景 |
| 限流器 | 100% | 内存增长、分级限流 |
| 任务管理器 | 100% | 状态转换、并发控制 |
| 可变默认值 | 100% | 模型实例隔离 |

### 4.2 回归测试

- 后端单元测试：85+
- 前端测试：44+
- API 集成测试：覆盖所有端点

---

## 里程碑

```
Day 1     ──── ⚡ SA-02: API Key 轮换
Day 2-3   ──── BC-01~BC-02: 后端核心修复
Day 4-5   ──── BC-03: 可变默认值修复
Day 6-7   ──── BC-04: 异步/同步 Session（短期方案）
Day 8-9   ──── FC-01~FC-02: 前端编辑器修复
Day 10-11  ──── SA-01: 认证架构（nginx 代理）
Day 12-13  ──── FH-01~FH-07: useEffect 依赖修复
Day 14-15  ──── BH-01~BH-08: 后端 High 问题
Day 16     ──── 分级限流实现 + MR 修复
Day 17-20  ──── Medium 短期可修复项
Day 21-22  ──── Medium 确认 + BH-04 无锁修复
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

## 问题追踪表（最终版）

### Critical 问题

| ID | 问题 | 状态 |
|----|------|------|
| FC-01 | NovelEditor 章节切换不更新 | 待修复 |
| FC-02 | SSE 取消调用 onComplete | 待修复 |
| BC-01 | 临时文件泄漏 | 待修复 |
| BC-02 | 限流器内存泄漏 | 待修复 |
| BC-03 | SQLAlchemy 可变默认值 | 待修复 |
| BC-04 | 异步/同步 Session 混用 | 待修复 |
| SA-01 | 前端 API Key 暴露 | 待修复 |
| SA-02 | .env 密钥泄露 | ⚡ 紧急 |
| SA-03 | backup 目录敏感文件 | 待修复 |

### High 问题（26 个）

| 模块 | 问题 |
|------|------|
| 前端（11） | FH-01~FH-07 useEffect、FH-08~FH-11 API 客户端 |
| 后端（8） | BH-01~BH-08 HTTP 客户端、Session、限流、N+1 |
| 安全（4） | Docker root、TLS、审计日志、SSRF |
| QA（3） | 速率限制、错误信息、测试隔离 |

---

## 成功标准

上线前必须满足：

- [ ] 0 个 CRITICAL 问题（已修复 **0/9**）
- [ ] 0 个 HIGH 问题（已修复 **0/26**）
- [ ] 所有单元测试通过（85+）
- [ ] 前端测试通过（44+）
- [ ] 安全评审通过
- [ ] Docker 部署验证通过

**Medium/Low 处理策略**：86 个 Medium/Low 问题中，8 个已在修复过程中处理，其余 78 个放入 Product Backlog，上线后迭代处理。

---

## 与 v3 对比

| 修订点 | v3 | v4 |
|--------|-----|-----|
| 事实错误 | ❌ MR-03/MR-04 仍列 | ✅ 已移除 |
| FH-02 字数统计 | ❌ 正则方案 | ✅ 确认已用 TipTap，无问题 |
| BC-04 方案 | 两种方案并列 | ✅ 明确优先短期 |
| Critical 数量 | 11（不准确） | 9（与报告一致） |
| 成功标准 | "已修复 10/11" | "已修复 0/9" |
| Medium/Low | 未明确策略 | ✅ 上线后迭代 |

---

> 本计划（v4）为最终版本，基于用户反馈三次修订。
