# AI Novel Creator 优化产品需求文档（PRD）

> **版本**: v1.0  
> **作者**: 许清楚（Xu）· 产品经理  
> **日期**: 2026-05-06  
> **当前评分**: 57/100  
> **目标评分**: 75+/100  

---

## 1. 产品目标

### 1.1 总体愿景

将 AI Novel Creator 从一个功能可用但质量欠佳的 MVP 产品，优化为一个具备**生产级稳定性**、**完善用户体验**和**可持续演进能力**的多 Agent 协作小说创作平台。

### 1.2 评分提升路线图

| 阶段 | 目标评分 | 核心聚焦 | 预期周期 |
|------|----------|----------|----------|
| 第一阶段 | 65 分 | P0 问题修复：测试覆盖、大纲入口、配置简化 | Sprint 1 |
| 第二阶段 | 70 分 | P1 问题修复：内存管理、代码拆分、文档补全 | Sprint 2 |
| 第三阶段 | 75+ 分 | P2 问题修复：异步重构、前端组件化、类型强化 | Sprint 3 |

### 1.3 核心原则

1. **稳定性优先** — 先补齐测试覆盖，再进行功能重构
2. **渐进式优化** — 每个迭代可独立交付，不中断现有功能
3. **用户可感知** — 优先解决用户能直接感受到的问题（大纲缺失、配置复杂）
4. **技术债务控制** — 每个新需求附带必要的测试和文档

---

## 2. 用户故事

### P0 级别 — 紧急

#### US-001: 测试回归保护
> **作为** 开发者，**我希望** 核心功能有充分的自动化测试覆盖（后端 50%+），**以便** 在迭代过程中能及时发现回归问题，避免破坏已有功能。

**验收标准**：
- 后端测试覆盖率从 15% 提升至 50% 以上
- 所有 API 端点（projects、characters、content、ai_generation、export）有基础功能测试
- Agent 模块（writer、editor、character、worldbuilding、integration）有单元测试
- core 模块（context_manager、memory_manager、minimax_client）有单元测试
- CI 中可运行完整测试套件
- 关键路径（创建项目 → 创建角色 → 生成大纲 → 生成内容）有集成测试

#### US-002: 大纲功能前端入口
> **作为** 小说创作者，**我希望** 在前端界面中能查看、编辑和管理小说大纲，**以便** 在生成全文前确认和调整章节规划。

**验收标准**：
- 项目详情页新增"大纲"Tab 或入口
- 可查看 AI 生成的大纲结构（章节列表、每章概要）
- 可手动编辑大纲中的章节标题和概要
- 可新增/删除/重排大纲中的章节
- 大纲修改后可保存到后端
- 大纲生成有加载状态和错误提示
- 大纲数据使用结构化类型（非 `Record<string, any>`）

#### US-003: API Key 配置简化
> **作为** 用户，**我希望** 只需一步即可完成 AI 服务的 API Key 配置，**以便** 快速开始使用平台而不用查阅复杂文档。

**验收标准**：
- 首次启动时引导用户配置 API Key
- 或在设置页面提供明确的 API Key 配置入口
- 配置完成后提供连通性验证
- 错误提示明确（Key 缺失、Key 无效、网络问题）

### P1 级别 — 高优先级

#### US-004: 内存使用安全
> **作为** 系统运维者，**我希望** 内存存储有合理的上限和淘汰策略，**以便** 系统在长时间运行后不会因 OOM 而崩溃。

**验收标准**：
- MemoryManager 实现 LRU 淘汰策略
- 可配置最大存储条目数
- 超出上限时自动淘汰最久未使用的记忆
- 持久化到数据库，内存仅保留活跃数据

#### US-005: TF-IDF 增量更新
> **作为** 开发者，**我希望** TF-IDF 索引在新增记忆时进行增量计算而非全量重建，**以便** 系统在记忆量大时保持响应速度。

**验收标准**：
- 新增记忆时仅更新相关词频，不触发全量重算
- 现有 TF-IDF 功能不受影响
- 可通过基准测试验证性能提升

#### US-006: content.py 代码拆分
> **作为** 开发者，**我希望** content.py（886行）按职责拆分为多个模块，**以便** 代码更易理解、测试和维护。

**验收标准**：
- 按功能域拆分为独立模块（建议：chapters.py、outline.py、novel_generation.py、ai_edit.py、quality.py）
- 每个模块不超过 300 行
- API 路由保持向后兼容（URL 不变）
- 现有测试全部通过

#### US-007: 变更日志
> **作为** 项目协作者，**我希望** 有 CHANGELOG.md 记录每次版本变更，**以便** 了解版本演进历史。

**验收标准**：
- 创建 CHANGELOG.md，遵循 Keep a Changelog 格式
- 记录已有版本的变更
- 约定后续 PR 合并时更新 CHANGELOG

#### US-008: CORS 配置扩展
> **作为** 部署人员，**我希望** CORS 配置可通过环境变量自定义，**以便** 支持不同部署环境的跨域需求。

**验收标准**：
- CORS 允许域名列表通过环境变量配置
- 默认仍支持 localhost 开发
- 生产环境可配置为指定域名

### P2 级别 — 中优先级

#### US-009: 长任务异步化
> **作为** 小说创作者，**我希望** 生成全文等长任务异步执行，**以便** 不会因超时而导致生成失败。

**验收标准**：
- generate_novel 接口改为异步任务模式（当前已有 generate_novel_async，需确认同步版本是否仍被依赖）
- 前端轮询任务状态，展示进度条
- 任务失败时有明确错误信息

#### US-010: 数据库并发方案
> **作为** 部署人员，**我希望** 了解 SQLite 在生产环境下的局限及迁移方案，**以便** 根据实际负载做决策。

**验收标准**：
- 文档中说明 SQLite 并发限制及适用场景
- 提供迁移到 PostgreSQL 的可选方案和配置方式
- database.py 支持 SQLAlchemy 多引擎切换

#### US-011: 前端测试基础设施
> **作为** 前端开发者，**我希望** 前端项目有完整的测试基础设施（Vitest + React Testing Library），**以便** 能编写和运行组件及页面级测试。

**验收标准**：
- 配置 Vitest 和 React Testing Library
- 编写至少 3 个示例测试用例覆盖核心组件
- `npm test` 命令可正常运行
- CI 中可运行前端测试

#### US-012: 前端组件化重构
> **作为** 前端开发者，**我希望** 公共 UI 逻辑提取为可复用组件，**以便** 减少页面级代码重复并提高可维护性。

**验收标准**：
- components/ 目录下新增可复用组件（至少：LoadingSpinner、ErrorBoundary、ConfirmDialog、StatusBadge）
- Edit.tsx（605行）拆分为子组件，每个子组件不超过 200 行
- 页面引用新组件，功能不变

#### US-013: 大纲类型结构化
> **作为** 开发者，**我希望** 大纲（outline）字段使用明确的 TypeScript 接口而非 `Record<string, any>`，**以便** 获得类型安全和 IDE 自动补全。

**验收标准**：
- 定义 `ChapterOutline` 接口，包含 scenes、plot_points、characters_involved 等字段
- 后端 Pydantic 模型同步更新
- 前后端类型对齐

---

## 3. 需求池

### P0 — 紧急（Sprint 1）

| 编号 | 需求 | 关联用户故事 | 工作量估算 | 负责角色 |
|------|------|-------------|-----------|---------|
| REQ-001 | 后端测试覆盖率提升至 50%+ | US-001 | L | 后端工程师 |
| REQ-002 | 大纲功能前端 UI | US-002 | XL | 前端工程师 |
| REQ-003 | API Key 配置简化 | US-003 | M | 前端/后端 |

### P1 — 高优先级（Sprint 2）

| 编号 | 需求 | 关联用户故事 | 工作量估算 | 负责角色 |
|------|------|-------------|-----------|---------|
| REQ-004 | MemoryManager LRU 淘汰策略 | US-004 | M | 后端工程师 |
| REQ-005 | TF-IDF 增量更新 | US-005 | M | 后端工程师 |
| REQ-006 | content.py 拆分 | US-006 | L | 后端工程师 |
| REQ-007 | CHANGELOG.md 创建 | US-007 | S | 全员 |
| REQ-008 | CORS 配置扩展 | US-008 | S | 后端工程师 |

### P2 — 中优先级（Sprint 3）

| 编号 | 需求 | 关联用户故事 | 工作量估算 | 负责角色 |
|------|------|-------------|-----------|---------|
| REQ-009 | generate_novel 异步化确认 | US-009 | M | 后端/前端 |
| REQ-010 | 数据库迁移方案 | US-010 | M | 后端工程师 |
| REQ-011 | 前端测试基础设施 | US-011 | L | 前端工程师 |
| REQ-012 | 前端组件化重构 | US-012 | L | 前端工程师 |
| REQ-013 | 大纲类型结构化 | US-013 | M | 前端/后端 |

**工作量说明**：S = 小（<1天），M = 中（1-3天），L = 大（3-5天），XL = 超大（5+天）

---

## 4. 技术约束

### 4.1 架构约束

| 约束项 | 说明 |
|--------|------|
| 后端框架 | FastAPI，Python 3.10+ |
| 前端框架 | React 18 + TypeScript + Ant Design |
| 状态管理 | Zustand（已引入，需充分利用） |
| 数据库 | SQLAlchemy ORM，当前 SQLite |
| AI 服务 | Minimax API（MiniMax-M2.7 模型） |
| 部署方式 | Docker Compose |

### 4.2 向后兼容要求

- **API URL 不变**：所有现有 API 路径保持不变，content.py 拆分仅影响内部实现
- **数据模型兼容**：新增字段必须可选（Optional），不破坏现有数据
- **前端路由不变**：现有页面路由保持一致

### 4.3 代码质量要求

- Python 代码遵循现有 Black + Flake8 规范
- TypeScript 严格模式，ESLint 无新增 warning
- 每个新增/修改的 API 端点必须有对应的测试用例
- 每个 PR 必须通过 CI（测试 + Lint）

### 4.4 content.py 拆分方案

```
backend/api/
├── content.py              → 保留为聚合路由（router汇总），仅做 re-export
├── chapters.py             → 章节CRUD：create/list/get/update/delete
├── outline.py              → 大纲生成：generate_chapter_outline
├── novel_generation.py     → 全文生成：generate_novel, generate_novel_async
├── ai_edit.py              → AI编辑：ai_edit_content
└── quality.py              → 质量分析：analyze_quality, 版本管理相关
```

### 4.5 前端组件拆分方案

**Edit.tsx（605行）拆分目标**：

```
frontend/src/
├── components/
│   ├── LoadingSpinner.tsx
│   ├── ErrorBoundary.tsx
│   ├── ConfirmDialog.tsx
│   └── StatusBadge.tsx
├── pages/Edit/
│   ├── index.tsx           → 主页面容器，路由入口
│   ├── ChapterEditor.tsx   → 章节内容编辑器
│   ├── ChapterList.tsx     → 章节列表侧边栏
│   └── VersionPanel.tsx    → 版本历史面板
```

### 4.6 大纲类型定义

```typescript
// 前端 - types/outline.ts
interface ChapterOutline {
  title: string;
  summary: string;
  scenes: OutlineScene[];
  plot_points: string[];
  characters_involved: number[];  // character IDs
  estimated_word_count: number;
}

interface OutlineScene {
  description: string;
  location: string;
  mood: string;
}

interface NovelOutline {
  project_id: number;
  chapters: ChapterOutline[];
  total_estimated_words: number;
  generated_at: string;
}
```

```python
# 后端 - schemas/outline.py
class OutlineScene(BaseModel):
    description: str
    location: str = ""
    mood: str = ""

class ChapterOutline(BaseModel):
    title: str
    summary: str = ""
    scenes: List[OutlineScene] = []
    plot_points: List[str] = []
    characters_involved: List[int] = []
    estimated_word_count: int = 0

class NovelOutline(BaseModel):
    project_id: int
    chapters: List[ChapterOutline]
    total_estimated_words: int = 0
```

---

## 5. 成功指标

### 5.1 量化指标

| 指标 | 当前值 | Sprint 1 目标 | 最终目标 |
|------|--------|-------------|---------|
| 后端测试覆盖率 | ~15% | 40% | 50%+ |
| 前端测试文件数 | 0 | 3+ | 10+ |
| content.py 行数 | 886 | ≤300（主文件） | ≤300 |
| Edit.tsx 行数 | 605 | ≤400 | ≤200（主文件） |
| 综合评分 | 57/100 | 65 | 75+ |
| P0 问题数 | 3 | 0 | 0 |
| P1 问题数 | 5 | ≤3 | 0 |

### 5.2 质量门禁

每个 Sprint 结束时，以下条件必须满足才能标记为完成：

- [ ] 所有现有测试通过
- [ ] 新增代码有对应测试
- [ ] 无 ESLint/Flake8 新增 warning
- [ ] API 文档已更新（如有接口变更）
- [ ] CHANGELOG.md 已更新
- [ ] Docker 构建通过

---

## 6. 待确认问题

| 编号 | 问题 | 影响 | 建议方案 |
|------|------|------|---------|
| Q-001 | generate_novel_async 已存在但前端是否使用？同步版本 generate_novel 是否还需要保留？ | 决定 US-009 的实现范围 | 审计前端调用链，移除同步版本 |
| Q-002 | Minimax API 是否是唯一的 AI 后端？未来是否需要支持 OpenAI 等其他模型？ | 影响 AI 客户端的抽象层设计 | 当前仅支持 Minimax，但客户端应保留切换接口 |
| Q-003 | 生产环境部署规模预期？单机还是多实例？ | 决定 SQLite → PostgreSQL 的紧迫程度及 Rate Limiter 方案 | 先按单机优化，数据库迁移作为备选方案文档化 |
| Q-004 | 大纲生成后的存储方式：是直接创建 Chapter 记录，还是独立的 Outline 模型？ | 影响大纲管理功能的数据库设计 | 建议创建独立 Outline 模型，确认后可生成章节 |
| Q-005 | 健康检查接口是否应改为不调用 AI API 的轻量模式？ | 当前健康检查消耗 API 额度 | 改为仅检查数据库连接和配置状态的轻量模式 |
| Q-006 | AUTOSAVE_DELAY 常量已定义但未使用，是否需要实现自动保存功能？ | 影响前端编辑体验 | 建议在 Edit.tsx 拆分时实现自动保存 |
| Q-007 | 前端 components 目录当前为空（Layout 组件在 PROJECT_STRUCTURE.md 中标注但实际未创建），Layout 是否需要重构？ | 影响前端组件化策略 | 审计实际 Layout 情况，如存在则迁移到 components |
| Q-008 | Rate Limiter 基于 `collections.defaultdict` 实现仅单进程有效，是否需要引入 Redis？ | 决定限流方案的复杂度 | 单机场景用内存即可，多实例时再引入 Redis |

---

## 附录 A：当前项目文件结构概览

```
backend/
├── main.py                  # FastAPI 入口（含 CORS、API Key、Lifespan）
├── config.py                # pydantic-settings 配置
├── agents/                  # 6个 Agent 模块
├── api/                     # 4个路由模块 + export
│   ├── content.py           # ⚠️ 886行，需拆分
│   ├── projects.py
│   ├── characters.py
│   ├── ai_generation.py
│   └── export.py
├── core/                    # 核心模块
│   ├── context_manager.py
│   ├── memory_manager.py    # ⚠️ 无 LRU
│   ├── minimax_client.py
│   ├── quality_metrics.py
│   └── task_manager.py
├── models/                  # 数据模型
├── database/
└── tests/                   # 测试（覆盖率 ~15%）

frontend/
├── src/
│   ├── pages/               # 6个页面
│   │   ├── Edit.tsx         # ⚠️ 605行，需拆分
│   │   └── ...
│   ├── components/          # ⚠️ 空目录
│   ├── stores/              # Zustand store（已有）
│   ├── types/               # TypeScript 类型定义
│   ├── constants/           # 常量（含未使用的 AUTOSAVE_DELAY）
│   ├── hooks/               # 自定义 hooks
│   └── api/                 # API 客户端
```

## 附录 B：需求依赖关系

```
REQ-002 (大纲前端UI)
  ├── 依赖 REQ-013 (大纲类型结构化) — 建议先完成类型定义
  └── 关联 US-006 (content.py拆分) — outline.py 独立后更易对接

REQ-012 (前端组件化重构)
  ├── 与 REQ-002 可并行但建议先做
  └── 依赖 REQ-011 (前端测试基础设施)

REQ-001 (后端测试)
  └── 应在 REQ-006 (content.py拆分) 之前完成，确保拆分不引入回归

REQ-004 (LRU淘汰)
  └── 与 REQ-005 (TF-IDF增量) 可并行

REQ-009 (异步化)
  └── 依赖 Q-001 确认
```
