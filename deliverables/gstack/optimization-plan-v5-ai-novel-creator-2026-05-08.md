# AI Novel Creator 项目优化计划（最终版 v5）

**日期**：2026-05-08
**版本**：v5（最终版，基于用户反馈四次修订）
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

---

## 第一阶段：P0 紧急阻断修复（第 1-7 天）

### 1.0 ⚡ 敏感信息处理（立即执行）

| 步骤 | 操作 | 负责方 | 状态 |
|------|------|--------|------|
| 1 | 轮换所有泄露的 API 密钥 | 安全团队 | ⚡ 紧急 |
| 2 | 从 git 历史中移除敏感文件 | 后端开发 | 待修复 |
| 3 | 检查 backup 目录并清理敏感文件 | 后端开发 | 待修复 |

---

### 1.1 🔴 前端核心缺陷

#### FC-01：NovelEditor 切换章节后不更新内容

**修复方案**：
```typescript
<NovelEditor
  key={chapterId}  // chapterId 变化时完全重渲染
  chapterId={chapterId}
  content={content}
  onContentChange={handleContentChange}
/>
```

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

#### BC-02：限流器内存泄漏 + BH-04：无锁保护

**问题**：内存泄漏 + 并发安全双重问题。

**修复方案**：
```python
import asyncio
from collections import defaultdict
import time

class RateLimitMiddleware:
    def __init__(self, requests_per_minute: int = 120):
        self.window_seconds = 60
        self.max_requests = requests_per_minute
        self._requests: dict[str, list[float]] = defaultdict(list)
        self._lock = asyncio.Lock()  # BH-04: 添加锁保护
    
    async def is_allowed(self, key: str) -> bool:
        async with self._lock:  # 保护临界区
            now = time.time()
            cutoff = now - self.window_seconds
            
            # 清理过期记录
            self._requests[key] = [t for t in self._requests[key] if t > cutoff]
            
            # 检查限流
            if len(self._requests[key]) >= self.max_requests:
                return False
            
            # 记录请求
            self._requests[key].append(now)
            return True
    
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
# 错误
world_setting: dict = {}

# 正确
world_setting: Optional[Dict[str, Any]] = None
# 或
world_setting: Dict[str, Any] = Field(default_factory=dict)
```

---

#### BC-04：异步/同步 Session 混用

**说明**：优先短期方案，长期作为技术债务。

**修复方案**：
```python
# 短期方案（优先采用）：run_in_executor
@router.get("/projects")
async def list_projects(db: Session = Depends(get_db)):
    loop = asyncio.get_event_loop()
    projects = await loop.run_in_executor(None, lambda: db.query(Project).all())
    return projects

# 长期方案：AsyncSession（独立排期）
# 不在本计划范围内
```

---

### 1.3 🔴 安全核心缺陷

#### SA-01：API Key 暴露给前端

**修复方案**：Nginx 代理
```nginx
location /api/ {
    proxy_pass http://backend:8000/;
    proxy_set_header X-Internal-Key $secret_key;
}
```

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

### 2.2 字数统计修复（FH-02）

**问题位置**：
- `frontend/src/pages/Edit/index.tsx:163`
- `frontend/src/pages/Edit/MainEditor.tsx:92`

**问题代码**：
```typescript
content.replace(/<[^>]*>/g, '').replace(/\s/g, '').length  // 正则不可靠
```

**修复方案**：从 TipTap 编辑器实例获取字数
```typescript
// Edit/index.tsx
// 通过 editor.storage.characterCount 获取准确字数
const wordCount = editor?.storage?.characterCount?.characters() ?? 0;

return <span>{wordCount} 字</span>;

// 如果没有 editor 实例，使用 DOMParser
function countCharacters(html: string): number {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.innerText.length;
}
```

**验收标准**：
- [ ] 移除所有 `content.replace(/<[^>]*>/g, '')` 正则
- [ ] 使用 `editor.storage.characterCount` 或 `DOMParser.innerText`

---

### 2.3 后端 HTTP 客户端（BH-01/BH-02）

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

### 2.4 任务管理器修复（BH-05）

**修复方案**：
```python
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

### 2.5 分级限流策略（BH-03）

**修复方案**：
```python
# config.py
rate_limit_per_minute: int = 120
ai_rate_limit_per_minute: int = 10  # AI 生成
export_rate_limit_per_minute: int = 20  # 导出
write_rate_limit_per_minute: int = 60  # 写入

# 中间件（使用 RateLimitMiddleware.is_allowed）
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
    
    key = request.client.host
    if not await rate_limiter.is_allowed(key, limit):
        raise HTTPException(429, "Rate limit exceeded")
```

---

## 第三阶段：Medium 问题修复（第 17-22 天）

### 3.1 Medium 问题处理策略

| 类别 | 数量 | 处理 |
|------|------|------|
| 已在修复过程中处理 | 8 | 本阶段确认 |
| 短期可修复 | 5 | 本阶段安排 |
| 上线后迭代 | 37 | 放入 Product Backlog |

### 3.2 确认的问题状态

| 问题 | 状态 |
|------|------|
| MR-03: Vite 版本过旧 | ✅ 已升级到 8.0.11，无需修复 |
| MR-04: chunk >500KB | ✅ 实测 343.6KB，无需修复 |
| MR-09: 前端 chunk 大小 | ✅ 已确认无问题，无需修复 |

---

## 第四阶段：测试与验证（第 23-28 天）

### 4.1 测试覆盖增强

| 模块 | 覆盖率目标 |
|------|-----------|
| 临时文件清理 | 100% |
| 限流器（内存+并发） | 100% |
| 任务管理器 | 100% |
| 可变默认值 | 100% |
| 字数统计 | 100% |

---

## 里程碑

```
Day 1     ──── ⚡ SA-02: API Key 轮换
Day 2-3   ──── BC-01~BC-02+BH-04: 限流器修复（含锁保护）
Day 4-5   ──── BC-03: 可变默认值修复
Day 6-7   ──── BC-04: 异步/同步 Session（短期方案）
Day 8-9   ──── FC-01~FC-02: 前端编辑器修复
Day 10-11  ──── SA-01: 认证架构（nginx 代理）
Day 12-13  ──── FH-01~FH-07: useEffect 依赖修复
Day 14     ──── FH-02: 字数统计修复 ⭐ 新增
Day 15-16  ──── BH-01~BH-03, BH-05~BH-08: 后端 High 问题
Day 17-20  ──── Medium 短期可修复项
Day 21-22  ──── Medium 确认 + 安全配置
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

## 问题追踪表（最终版 v5）

### Critical 问题（9 个）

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

### High 问题（26 个 - 逐项列表）

| ID | 模块 | 问题 | 状态 |
|----|------|------|------|
| FH-01 | 前端 | Home 页面 useEffect 依赖缺失 | 待修复 |
| FH-02 | 前端 | 字数统计使用不可靠正则 | 待修复 ⭐ |
| FH-03 | 前端 | 双重数据源状态不一致 | 待修复 |
| FH-04 | 前端 | Projects 页面 useEffect 依赖缺失 | 待修复 |
| FH-05 | 前端 | Project Detail 页面 useEffect 依赖缺失 | 待修复 |
| FH-06 | 前端 | Edit 页面 useEffect 依赖缺失 | 待修复 |
| FH-07 | 前端 | Character 页面 useEffect 依赖缺失 | 待修复 |
| FH-08 | 前端 | Outline 页面 useEffect 依赖缺失 | 待修复 |
| FH-09 | 前端 | Settings 页面 useEffect 依赖缺失 | 待修复 |
| FH-10 | 前端 | API 客户端 body/data 双重序列化 | 待修复 |
| FH-11 | 前端 | ErrorBoundary 无错误上报 | 待修复 |
| BH-01 | 后端 | HTTP 客户端重复实例化 | 待修复 |
| BH-02 | 后端 | 连接池未复用 | 待修复 |
| BH-03 | 后端 | 长生命周期 Session | 待修复 |
| BH-04 | 后端 | Rate Limiter 无锁保护 | 待修复 ⭐ |
| BH-05 | 后端 | 任务管理器竞态条件 | 待修复 |
| BH-06 | 后端 | 删除项目孤儿记录 | 待修复 |
| BH-07 | 前端 | 错误信息泄露 | 待修复 |
| BH-08 | 后端 | 任务无重连机制 | 待修复 |
| SH-01 | 安全 | Docker root 运行 | 待修复 |
| SH-02 | 安全 | 后端未配置 TLS | 待修复 |
| SH-03 | 安全 | 缺乏审计日志 | 待修复 |
| SH-04 | 安全 | SSRF 防护缺失 | 待修复 |
| QH-01 | QA | 速率限制测试不稳定 | 待修复 |
| QH-02 | QA | 错误信息不够友好 | 待修复 |
| QH-03 | QA | 测试环境限流干扰 | 待修复 |

---

## 成功标准

上线前必须满足：

- [ ] 0 个 CRITICAL 问题（已修复 **0/9**）
- [ ] 0 个 HIGH 问题（已修复 **0/26**）
- [ ] 所有单元测试通过（85+）
- [ ] 前端测试通过（44+）
- [ ] 字数统计无正则方案
- [ ] 限流器有锁保护
- [ ] 安全评审通过
- [ ] Docker 部署验证通过

---

## 与 v4 对比

| 修订点 | v4 | v5 |
|--------|-----|-----|
| FH-02 字数统计 | "确认无问题" | ✅ **实际修复方案** |
| High 追踪表 | 按模块分组 | ✅ **26 行逐项列表** |
| MR-09 | "见 3.3" | ✅ **标注无需修复** |
| BH-04 锁保护 | 分散在多处 | ✅ **统一方案 + 代码示例** |

---

> 本计划（v5）为最终版本。
