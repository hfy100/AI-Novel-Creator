# AI Novel Creator 前端全面重构 — 系统架构设计文档

> **文档版本**: v1.0  
> **架构师**: 高见远（Gao）  
> **日期**: 2026-05-06  
> **状态**: 待评审  

---

## 目录

1. [重构范围与策略](#1-重构范围与策略)
2. [新前端文件结构](#2-新前端文件结构)
3. [组件架构设计](#3-组件架构设计)
4. [页面重构方案](#4-页面重构方案)
5. [后端修改清单](#5-后端修改清单)
6. [有序任务列表](#6-有序任务列表)
7. [依赖包清单](#7-依赖包清单)
8. [共享知识（跨文件约定）](#8-共享知识跨文件约定)

---

## 1. 重构范围与策略

### 1.1 渐进式迁移策略

从 Ant Design 迁移到 shadcn/ui + Tailwind CSS 采用**页面级替换**策略，而非组件级渐进替换。原因：

- Ant Design 的 CSS 和 shadcn/ui 的 Tailwind 会产生样式冲突
- 混合使用两套组件库会导致打包体积膨胀（antd ~800KB + shadcn 按需）
- 组件 API 设计范式不同（antd 受控 vs Radix 无头），混合增加心智负担

**迁移顺序**（由简到难、由独立到核心）：

```
阶段 1（基础层）  →  阶段 2（简单页面）  →  阶段 3（复杂页面）  →  阶段 4（核心页面）
  ├─ Tailwind 配置     ├─ Settings 页面        ├─ Collect 页面         ├─ Edit 三栏 IDE 页面
  ├─ shadcn/ui 初始化  ├─ Home 页面            ├─ Characters 页面      └─ Interact 页面
  ├─ 主题系统          └─ Outline 页面         └─ Project 页面
  ├─ API 层重写
  ├─ Store 层重写
  └─ 类型系统重组
```

### 1.2 优先重构的功能（按影响力排序）

| 优先级 | 页面/功能 | 理由 |
|--------|----------|------|
| P0 | API 层 + 类型系统 + Store | 所有页面依赖的基础设施，死代码修复 |
| P0 | Edit 页面 → 三栏 IDE | 产品核心体验，当前 605 行巨型组件 |
| P1 | Outline 大纲管理（新增） | 已决策独立 Outline 模型，后端需配合 |
| P1 | Home 项目列表 | 用户入口，需接入新 Store |
| P2 | Collect 需求收集 | 修复 role 值 bug，接入世界观流式生成 |
| P2 | Characters 角色管理 | 修复 role 值 bug，卡片式重设计 |
| P2 | Interact 角色交互 | 接入异步任务系统 |
| P3 | Project 项目详情 | 重组为 Dashboard 风格 |
| P3 | Settings 设置（新增） | 主题切换、自动保存间隔等用户偏好 |

### 1.3 后端需要配合的修改

| 修改项 | 原因 | 优先级 |
|--------|------|--------|
| 新增 Outline 独立模型 + API | 决策 Q-004：大纲与 Chapter 分离 | P0 |
| 健康检查轻量化 | 决策 Q-005：不调用 AI API | P0 |
| content.py 拆分 | 887 行巨型文件，拆为 4 个子模块 | P1 |
| API 响应类型统一化 | AI 端点返回 `ApiResponse<T>` 过于宽松 | P1 |
| 角色生成 prompt 统一 | sync/async 使用不同模板 | P2 |
| 角色列表添加分页 | 与项目列表保持一致 | P3 |

---

## 2. 新前端文件结构

### 2.1 完整目录树

```
frontend/
├── public/
│   └── favicon.svg                    # 新 Logo（书籍 + AI 图标）
├── src/
│   ├── main.tsx                        # 入口文件
│   ├── App.tsx                         # 根组件（路由 + Provider）
│   ├── index.css                       # Tailwind 指令 + CSS 变量主题
│   │
│   ├── components/                     # 所有可复用组件
│   │   ├── ui/                         # shadcn/ui 基础组件（CLI 生成）
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── select.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── tag.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── progress.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── command.tsx             # 斜杠命令面板（cmdk）
│   │   │   ├── popover.tsx
│   │   │   ├── sheet.tsx               # 侧边抽屉
│   │   │   ├── switch.tsx
│   │   │   └── slider.tsx
│   │   │
│   │   ├── layout/                     # 布局组件
│   │   │   ├── AppShell.tsx            # 全局壳：标题栏 + 侧导航 + 状态栏
│   │   │   ├── TitleBar.tsx            # 自定义标题栏（项目名 + 状态指示 + 操作按钮）
│   │   │   ├── Sidebar.tsx             # 左侧导航面板（项目导航树）
│   │   │   ├── StatusBar.tsx           # 底部状态栏（字数统计 + AI 状态 + 自动保存）
│   │   │   ├── Breadcrumb.tsx          # 面包屑导航
│   │   │   └── PageContainer.tsx       # 页面容器（统一 padding/loading/error）
│   │   │
│   │   ├── editor/                     # 编辑器相关组件
│   │   │   ├── NovelEditor.tsx         # Tiptap 编辑器主组件
│   │   │   ├── EditorToolbar.tsx       # 编辑器工具栏（格式 + AI 操作）
│   │   │   ├── ChapterSidebar.tsx      # 左侧章节导航面板
│   │   │   ├── AiPanel.tsx             # 右侧 AI 助手面板
│   │   │   ├── AiActionCard.tsx        # AI 操作卡片（润色/续写/扩展等）
│   │   │   ├── QualityPanel.tsx        # 质量分析面板
│   │   │   ├── VersionPanel.tsx        # 版本历史面板
│   │   │   ├── SlashCommand.tsx        # 斜杠命令扩展（Tiptap Extension）
│   │   │   ├── FloatingToolbar.tsx     # 选中文本浮窗工具栏
│   │   │   ├── GhostText.tsx           # AI 续写灰色预测文本
│   │   │   └── extensions/             # Tiptap 自定义扩展
│   │   │       ├── ghost-text.ts       # 预测文本扩展
│   │   │       ├── source-highlight.ts # AI 来源高亮扩展
│   │   │       └── slash-command.ts    # 斜杠命令扩展
│   │   │
│   │   ├── outline/                    # 大纲相关组件
│   │   │   ├── OutlineTree.tsx         # 大纲树形结构展示
│   │   │   ├── OutlineNode.tsx         # 单个大纲节点（可编辑）
│   │   │   └── OutlineEditor.tsx       # 大纲编辑器（添加/删除/拖拽排序）
│   │   │
│   │   ├── project/                    # 项目相关组件
│   │   │   ├── ProjectCard.tsx         # 项目卡片（首页列表项）
│   │   │   ├── ProjectForm.tsx         # 项目创建/编辑表单
│   │   │   ├── ProjectStats.tsx        # 项目统计卡片
│   │   │   └── WorkflowSteps.tsx       # 创作流程步骤指引
│   │   │
│   │   ├── character/                  # 角色相关组件
│   │   │   ├── CharacterCard.tsx       # 角色卡片
│   │   │   ├── CharacterForm.tsx       # 角色创建/编辑表单
│   │   │   ├── CharacterDetail.tsx     # 角色详情展示
│   │   │   └── CharacterAvatar.tsx     # 角色头像（基于名称哈希颜色）
│   │   │
│   │   ├── interact/                   # 交互相关组件
│   │   │   ├── DialogueBubble.tsx      # 对话气泡
│   │   │   ├── DialogueHistory.tsx     # 对话历史列表
│   │   │   └── SituationInput.tsx      # 情境设置面板
│   │   │
│   │   └── shared/                     # 通用共享组件
│   │       ├── ConfirmDialog.tsx       # 确认对话框（替代重复的 Modal.confirm）
│   │       ├── LoadingOverlay.tsx      # 加载覆盖层
│   │       ├── EmptyState.tsx          # 空状态占位
│   │       ├── ErrorBoundary.tsx       # 错误边界
│   │       ├── StatusBadge.tsx         # 状态标签（统一状态/颜色映射）
│   │       ├── GenreBadge.tsx          # 类型标签
│   │       ├── RoleBadge.tsx           # 角色类型标签
│   │       ├── BackButton.tsx          # 返回按钮（统一返回逻辑）
│   │       └── AiGeneratingIndicator.tsx # AI 生成中指示器
│   │
│   ├── hooks/                          # 自定义 Hooks
│   │   ├── useProject.ts              # 项目 CRUD + 列表
│   │   ├── useChapter.ts             # 章节 CRUD + 自动保存
│   │   ├── useCharacter.ts           # 角色 CRUD + AI 生成
│   │   ├── useOutline.ts             # 大纲 CRUD + AI 生成
│   │   ├── useAsyncTask.ts           # 异步任务轮询（统一封装）
│   │   ├── useAutoSave.ts            # 自动保存 hook（AUTOSAVE_DELAY）
│   │   ├── useQualityAnalysis.ts     # 质量分析
│   │   ├── useAiEdit.ts              # AI 编辑操作（润色/续写/扩展/一致性检查）
│   │   ├── useVersionHistory.ts      # 版本历史管理
│   │   ├── useHealthCheck.ts         # 健康检查（轻量级）
│   │   ├── useDebounce.ts            # 防抖
│   │   └── useConfirm.ts             # 确认对话框 hook
│   │
│   ├── stores/                         # Zustand Store（重新设计）
│   │   ├── uiStore.ts                 # UI 状态（主题、侧边栏、面板布局）
│   │   ├── projectStore.ts            # 项目列表 + 当前项目缓存
│   │   └── editorStore.ts             # 编辑器状态（当前章节、选中内容、AI 面板状态）
│   │
│   ├── api/                            # API 调用层（重新设计）
│   │   ├── client.ts                  # 基础 HTTP 客户端（fetch 封装 + 拦截器）
│   │   ├── projects.ts                # 项目 API
│   │   ├── chapters.ts                # 章节 API
│   │   ├── characters.ts              # 角色 API
│   │   ├── outlines.ts                # 大纲 API（新增）
│   │   ├── content.ts                 # 内容生成 API
│   │   ├── interact.ts                # 角色交互 API
│   │   ├── export.ts                  # 导出 API
│   │   ├── health.ts                  # 健康检查 API
│   │   └── tasks.ts                   # 异步任务 API
│   │
│   ├── types/                          # TypeScript 类型定义（重新组织）
│   │   ├── project.ts                 # Project, ProjectCreate, ProjectUpdate
│   │   ├── character.ts              # Character, CharacterCreate, CharacterUpdate
│   │   ├── chapter.ts                # Chapter, ChapterCreate, ChapterUpdate
│   │   ├── outline.ts                # Outline, OutlineCreate, OutlineUpdate（新增）
│   │   ├── version.ts                # ChapterVersion, VersionListItem, VersionListResponse
│   │   ├── quality.ts                # QualityMetrics
│   │   ├── task.ts                   # AsyncTask, TaskResponse
│   │   ├── api.ts                    # ApiResponse<T>, PaginatedResponse<T>, ApiError
│   │   ├── health.ts                 # HealthResponse
│   │   ├── enums.ts                  # StatusEnum, GenreEnum, RoleEnum, ChapterStatusEnum
│   │   └── index.ts                  # 统一导出
│   │
│   ├── constants/                      # 常量定义
│   │   ├── index.ts                   # 统一导出
│   │   ├── genres.ts                  # 类型映射 GENRE_MAP
│   │   ├── roles.ts                   # 角色映射 ROLE_MAP, ROLE_OPTIONS
│   │   ├── status.ts                  # 状态映射 STATUS_MAP
│   │   └── config.ts                  # AUTOSAVE_DELAY, TASK_POLL_INTERVAL 等
│   │
│   ├── pages/                          # 页面组件（路由级）
│   │   ├── Home.tsx                   # 首页：项目列表 + 新建
│   │   ├── Project.tsx               # 项目详情 Dashboard
│   │   ├── Collect.tsx               # 需求收集（世界观 + 基础设定）
│   │   ├── Characters.tsx            # 角色管理
│   │   ├── Interact.tsx              # 角色交互
│   │   ├── Edit.tsx                  # 编辑器（三栏 IDE 布局）
│   │   ├── Outline.tsx               # 大纲管理（新增）
│   │   └── Settings.tsx              # 设置（新增）
│   │
│   ├── lib/                            # 工具库
│   │   ├── utils.ts                   # cn() 等 Tailwind 工具函数（shadcn 依赖）
│   │   ├── format.ts                  # 日期/数字格式化
│   │   └── storage.ts                 # localStorage 封装
│   │
│   └── styles/                         # 样式文件
│       └── theme.css                  # CSS 变量主题（暗色/亮色）
│
├── components.json                     # shadcn/ui 配置文件
├── tailwind.config.ts                  # Tailwind 配置
├── tsconfig.json
├── vite.config.ts
└── package.json
```

### 2.2 关键文件职责说明

#### `components/ui/` — shadcn/ui 基础组件

通过 `npx shadcn@latest add <component>` CLI 生成，不手动编辑。所有组件基于 Radix UI 原语 + Tailwind 样式，完全可定制。

#### `components/layout/` — 布局组件

| 组件 | 职责 |
|------|------|
| `AppShell` | 顶层布局壳，编排 TitleBar + Sidebar + Content + StatusBar |
| `TitleBar` | 替代 Ant Design Header，显示项目名、AI 状态指示器、新建/导出按钮 |
| `Sidebar` | 左侧可折叠导航面板，显示项目结构和页面导航 |
| `StatusBar` | 底部固定状态栏，显示字数统计、自动保存状态、AI 服务状态 |
| `Breadcrumb` | 改进版面包屑，支持项目上下文 |
| `PageContainer` | 统一页面容器，处理 loading/error/empty 状态 |

#### `components/editor/` — 编辑器组件

| 组件 | 职责 |
|------|------|
| `NovelEditor` | Tiptap 编辑器封装，管理编辑器实例和扩展 |
| `EditorToolbar` | 编辑器顶部工具栏：格式化（加粗/斜体/标题）+ AI 操作按钮 |
| `ChapterSidebar` | 左侧章节列表面板（可折叠、可排序） |
| `AiPanel` | 右侧 AI 助手面板（AI 操作、质量分析、版本历史 Tab 切换） |
| `AiActionCard` | 单个 AI 操作卡片（润色/续写/扩展/一致性检查） |
| `QualityPanel` | 质量分析结果展示 |
| `VersionPanel` | 版本历史列表 + 恢复操作 |
| `SlashCommand` | 斜杠命令面板（/polish、/continue、/expand 等） |
| `FloatingToolbar` | 选中文本后的浮窗工具栏 |
| `GhostText` | AI 续写预测文本（灰色、可接受/拒绝） |

#### `components/shared/` — 通用组件

| 组件 | 职责 | 解决的问题 |
|------|------|-----------|
| `ConfirmDialog` | 通用确认弹窗 | 替代分散在 5 个页面的 `Modal.confirm` 重复代码 |
| `StatusBadge` | 状态标签 | 替代重复的 `STATUS_MAP[status]` 查找 + Tag 渲染 |
| `GenreBadge` | 类型标签 | 替代重复的 `GENRE_MAP[genre]` 查找 |
| `RoleBadge` | 角色类型标签 | 替代重复的 `ROLE_MAP[role]` 查找 |
| `BackButton` | 返回按钮 | 替代重复的 `ArrowLeftOutlined + navigate` 代码 |
| `AiGeneratingIndicator` | AI 生成中指示器 | 统一 AI loading 状态展示 |

### 2.3 Hooks 清单

| Hook | 职责 | 替代的现有模式 |
|------|------|---------------|
| `useProject(id?)` | 项目 CRUD 操作 + 缓存失效 | 各页面中的 `projectAPI.get/create/update/delete` 直接调用 |
| `useChapter(projectId)` | 章节 CRUD + 自动保存 | Edit.tsx 中 605 行章节管理逻辑 |
| `useCharacter(projectId)` | 角色 CRUD + AI 生成 | Characters.tsx + Collect.tsx 中的角色操作 |
| `useOutline(projectId)` | 大纲 CRUD + AI 生成（新增） | 无（新功能） |
| `useAsyncTask(taskId)` | 异步任务创建 + 轮询 + 自动清理 | 后端已有 async 端点但前端未使用 |
| `useAutoSave(content, chapterId)` | 定时自动保存（5s 防抖） | 常量 `AUTOSAVE_DELAY` 已定义但未使用 |
| `useQualityAnalysis(content)` | 触发质量分析 + 缓存结果 | Edit.tsx 中内联的质量分析逻辑 |
| `useAiEdit(projectId)` | AI 编辑操作（4 种 action） | Edit.tsx 中 `callAiEdit` 函数 |
| `useVersionHistory(chapterId)` | 版本列表 + 恢复操作 | Edit.tsx 中版本管理逻辑 |
| `useHealthCheck()` | 轻量健康检查 + 定时刷新 | App.tsx 中 AppHeader 的健康检查 |
| `useDebounce(value, delay)` | 防抖值 | 多处搜索输入需要 |
| `useConfirm()` | 确认弹窗 hook | 替代 `Modal.confirm` 直接调用 |

### 2.4 Zustand Store 重组方案

**现状问题**：
- `useProjectStore` 定义了完整的 CRUD 操作但**零使用**
- `useUIStore` 定义了 theme 和 sidebar 但**零使用**
- 所有页面直接调用 API + 本地 useState

**新方案**：按职责拆分为 3 个 Store

#### `uiStore.ts`

```typescript
interface UIStore {
  // 主题
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // 侧边栏
  sidebarCollapsed: boolean;
  sidebarWidth: number;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;

  // AI 面板（编辑器右侧）
  aiPanelOpen: boolean;
  aiPanelTab: 'actions' | 'quality' | 'versions';
  aiPanelWidth: number;
  toggleAiPanel: () => void;
  setAiPanelTab: (tab: UIStore['aiPanelTab']) => void;
  setAiPanelWidth: (width: number) => void;

  // 设置
  autosaveDelay: number;
  setAutosaveDelay: (ms: number) => void;
}
// 使用 persist 中间件持久化到 localStorage
```

#### `projectStore.ts`

```typescript
interface ProjectStore {
  // 项目列表缓存
  projects: Project[];
  projectsLoaded: boolean;
  setProjects: (projects: Project[]) => void;
  addProject: (project: Project) => void;
  updateProject: (id: number, updates: Partial<Project>) => void;
  removeProject: (id: number) => void;

  // 当前项目
  currentProject: Project | null;
  setCurrentProject: (project: Project | null) => void;

  // 角色缓存（按项目 ID 分组）
  charactersByProject: Record<number, Character[]>;
  setCharacters: (projectId: number, characters: Character[]) => void;
  addCharacter: (projectId: number, character: Character) => void;
  removeCharacter: (projectId: number, characterId: number) => void;
  updateCharacter: (projectId: number, characterId: number, updates: Partial<Character>) => void;

  // 章节缓存（按项目 ID 分组）
  chaptersByProject: Record<number, Chapter[]>;
  setChapters: (projectId: number, chapters: Chapter[]) => void;

  // 大纲缓存（按项目 ID 分组）
  outlinesByProject: Record<number, Outline[]>;
  setOutlines: (projectId: number, outlines: Outline[]) => void;
}
// 不使用 persist — 数据来自 API，避免缓存不一致
```

#### `editorStore.ts`

```typescript
interface EditorStore {
  // 当前编辑的章节
  currentChapterId: number | null;
  setCurrentChapterId: (id: number | null) => void;

  // 编辑器内容状态
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (has: boolean) => void;

  // AI 续写幽灵文本
  ghostText: string | null;
  setGhostText: (text: string | null) => void;

  // 当前 AI 操作状态
  aiActionLoading: string | null; // 'polish' | 'continue' | 'expand' | 'check_consistency' | null
  setAiActionLoading: (action: string | null) => void;
}
```

### 2.5 类型定义重组

**现状问题**：所有类型挤在一个 216 行的 `types/index.ts` 文件中，缺乏枚举约束。

**新方案**：按领域拆分 + 引入枚举

#### `types/enums.ts`（新增）

```typescript
export enum ProjectStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DRAFT = 'draft',
  PAUSED = 'paused',
}

export enum Genre {
  FANTASY = 'fantasy',
  SCIFI = 'scifi',
  ROMANCE = 'romance',
  MYSTERY = 'mystery',
  ADVENTURE = 'adventure',
  HISTORICAL = 'historical',
  URBAN = 'urban',
  WUXIA = 'wuxia',
  XIANXIA = 'xianxia',
  HORROR = 'horror',
}

export enum CharacterRole {
  PROTAGONIST = 'protagonist',
  SUPPORTING = 'supporting',
  ANTAGONIST = 'antagonist',
  MENTOR = 'mentor',
  ALLY = 'ally',
}

export enum ChapterStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  REVIEW = 'review',
}

export enum AiEditAction {
  POLISH = 'polish',
  CHECK_CONSISTENCY = 'check_consistency',
  EXPAND = 'expand',
  CONTINUE = 'continue',
}

export enum TaskStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
}
```

#### `types/api.ts`（重新设计）

```typescript
// 强类型 API 响应 — 替代现有的宽松 ApiResponse<T>
export interface ApiResponse<T = unknown> {
  status: 'success' | 'error';
  message?: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface ApiError {
  status: number;
  statusText: string;
  detail: string;
  errors?: Array<{ field: string; message: string }>;
}
```

#### `types/outline.ts`（新增）

```typescript
export interface Outline {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  order: number;
  chapter_id: number | null; // 关联的章节（大纲转化为章节后填充）
  status: 'pending' | 'writing' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface OutlineCreate {
  project_id: number;
  title: string;
  description?: string;
  order?: number;
}

export interface OutlineUpdate {
  title?: string;
  description?: string;
  order?: number;
  chapter_id?: number;
  status?: Outline['status'];
}

export interface OutlineGenerateRequest {
  project_id: number;
  target_word_count?: number;
  chapters_count?: number;
  style?: string;
}
```

---

## 3. 组件架构设计

### 3.1 组件层级关系图

```mermaid
graph TD
    App[App.tsx] --> ErrorBoundary
    App --> AppShell
    AppShell --> TitleBar
    AppShell --> Sidebar
    AppShell --> PageContent[页面内容区]
    AppShell --> StatusBar

    PageContent --> Home[Home 页面]
    PageContent --> Project[Project 页面]
    PageContent --> Collect[Collect 页面]
    PageContent --> Characters[Characters 页面]
    PageContent --> Interact[Interact 页面]
    PageContent --> Edit[Edit 页面]
    PageContent --> Outline[Outline 页面]
    PageContent --> Settings[Settings 页面]

    Home --> ProjectCard
    Home --> ProjectForm
    ProjectCard --> StatusBadge
    ProjectCard --> GenreBadge

    Project --> ProjectStats
    Project --> WorkflowSteps
    Project --> ChapterList[ChapterSidebar]

    Edit --> EditorLayout[三栏布局]
    EditorLayout --> ChapterSidebar
    EditorLayout --> NovelEditor
    EditorLayout --> AiPanel

    NovelEditor --> EditorToolbar
    NovelEditor --> FloatingToolbar
    NovelEditor --> GhostText
    NovelEditor --> SlashCommand
    NovelEditor --> SourceHighlight[source-highlight 扩展]

    AiPanel --> AiActionCard
    AiPanel --> QualityPanel
    AiPanel --> VersionPanel

    Characters --> CharacterCard
    Characters --> CharacterForm
    Characters --> CharacterDetail
    CharacterCard --> CharacterAvatar
    CharacterCard --> RoleBadge

    Interact --> SituationInput
    Interact --> DialogueHistory
    DialogueHistory --> DialogueBubble
    DialogueBubble --> CharacterAvatar

    Outline --> OutlineTree
    OutlineTree --> OutlineNode
    OutlineNode --> OutlineEditor
```

### 3.2 数据流架构图

```mermaid
flowchart TB
    subgraph 页面层["页面层 (Pages)"]
        direction TB
        Home["Home"]
        Edit["Edit"]
        Characters["Characters"]
        Collect["Collect"]
    end

    subgraph Hook层["Hook 层 (Custom Hooks)"]
        direction TB
        useProject["useProject()"]
        useChapter["useChapter()"]
        useCharacter["useCharacter()"]
        useAutoSave["useAutoSave()"]
        useAiEdit["useAiEdit()"]
        useAsyncTask["useAsyncTask()"]
    end

    subgraph Store层["Store 层 (Zustand)"]
        direction TB
        uiStore["uiStore<br/>主题/面板/布局"]
        projectStore["projectStore<br/>项目/角色/章节缓存"]
        editorStore["editorStore<br/>编辑器状态"]
    end

    subgraph API层["API 层 (api/*)"]
        direction TB
        client["api/client.ts<br/>HTTP 客户端 + 缓存"]
        projects["api/projects.ts"]
        chapters["api/chapters.ts"]
        characters["api/characters.ts"]
        outlines["api/outlines.ts"]
        content["api/content.ts"]
    end

    subgraph 后端["后端 API (FastAPI)"]
        direction TB
        BE["/api/v1/*"]
    end

    页面层 -->|"调用" | Hook层
    Hook层 -->|"读写" | Store层
    Hook层 -->|"调用" | API层
    API层 -->|"HTTP 请求" | 后端
    Store层 -->|"状态订阅" | 页面层

    style 页面层 fill:#e8f4fd
    style Hook层 fill:#fff3cd
    style Store层 fill:#d4edda
    style API层 fill:#f8d7da
    style 后端 fill:#e2e3e5
```

### 3.3 核心组件接口设计

#### `NovelEditor` — Tiptap 编辑器主组件

```typescript
interface NovelEditorProps {
  // 编辑器内容（受控模式）
  content: string;
  onContentChange: (content: string) => void;

  // 选区事件
  onSelectionChange?: (selection: { from: number; to: number; text: string } | null) => void;

  // AI 续写幽灵文本
  ghostText?: string | null;
  onGhostTextAccept?: () => void;
  onGhostTextReject?: () => void;

  // AI 操作回调
  onAiAction?: (action: AiEditAction, selectionText: string) => void;

  // 章节标题
  chapterTitle?: string;

  // 是否只读（预览模式）
  readOnly?: boolean;

  // 自动保存配置
  autoSaveDelay?: number; // 默认 AUTOSAVE_DELAY = 5000ms
}
```

#### `ChapterSidebar` — 章节导航面板

```typescript
interface ChapterSidebarProps {
  projectId: number;
  chapters: Chapter[];
  selectedChapterId: number | null;
  onSelectChapter: (chapter: Chapter) => void;
  onCreateChapter: () => void;
  onDeleteChapter: (chapterId: number) => void;
  onReorderChapters: (chapters: Chapter[]) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  width?: number;
  onResize?: (width: number) => void;
}
```

#### `AiPanel` — AI 助手面板

```typescript
interface AiPanelProps {
  projectId: number;
  chapterId: number | null;
  content: string;

  // 面板状态
  open: boolean;
  activeTab: 'actions' | 'quality' | 'versions';
  onTabChange: (tab: AiPanelProps['activeTab']) => void;
  onClose: () => void;
  width?: number;
  onResize?: (width: number) => void;
}
```

#### `ProjectCard` — 项目卡片

```typescript
interface ProjectCardProps {
  project: Project;
  onClick: (project: Project) => void;
  onDelete: (projectId: number) => void;
  // 卡片封面颜色由项目 genre 自动映射
}
```

#### `OutlineTree` — 大纲树

```typescript
interface OutlineTreeProps {
  outlines: Outline[];
  selectedId: number | null;
  onSelect: (outline: Outline) => void;
  onReorder: (outlines: Outline[]) => void;
  onCreate: () => void;
  onDelete: (id: number) => void;
  onConvertToChapter: (id: number) => void; // 大纲转化为章节
}
```

#### `CharacterForm` — 角色表单

```typescript
interface CharacterFormProps {
  character?: Character | null; // null = 创建模式
  projectId: number;
  onSubmit: (data: CharacterCreate | CharacterUpdate) => Promise<void>;
  onCancel: () => void;
  onAiGenerate?: (context: string) => Promise<Partial<CharacterCreate>>;
}
```

---

## 4. 页面重构方案

### 4.1 Home 页面（项目列表）

**现状问题**：
- 搜索和筛选全部本地，无 URL 参数持久化
- 删除后需手动 `loadProjects()` 重新拉取
- 卡片样式硬编码渐变色

**重构设计**：

```
┌─────────────────────────────────────────────────────────┐
│ [TitleBar]  📖 AI Novel Creator    [AI●] [+ 新建项目]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  我的项目                                [+ 新建项目]    │
│                                                         │
│  [🔍 搜索项目...]  [类型▾]  [状态▾]   12/15 个项目     │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │ 🎨 封面   │  │ 🎨 封面   │  │ 🎨 封面   │  │ 🎨 封面 │  │
│  │          │  │          │  │          │  │        │  │
│  │ 项目名称  │  │ 项目名称  │  │ 项目名称  │  │ 项目名称│  │
│  │ 奇幻·冒险 │  │ 科幻·成长 │  │ 言情·复仇 │  │ 武侠·正 │  │
│  │ 🟢 进行中 │  │ 🔵 已完成 │  │ 🟠 草稿  │  │ 🟢 进行│  │
│  │          │  │          │  │          │  │        │  │
│  │   [🗑]   │  │   [🗑]   │  │   [🗑]   │  │  [🗑]  │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ [StatusBar]  总计 15 个项目  │  AI 服务正常  │  v0.2.0   │
└─────────────────────────────────────────────────────────┘
```

**关键改进**：
- 通过 `useProject()` hook 统一管理项目列表和缓存
- 新建项目后通过 `projectStore.addProject()` 直接更新列表（无需重新请求）
- URL 参数同步搜索/筛选状态（`?q=xxx&genre=fantasy&status=active`）
- 卡片封面颜色基于 `genre` 自动映射（奇幻=紫色、科幻=蓝色、武侠=红色等）

### 4.2 Project 页面（项目 Dashboard）

**现状问题**：
- 信息密度低，项目信息 + 章节列表 + 创作流程占据大量空间但有用信息少
- "一键生成小说"直接调用同步端点，长时间阻塞
- 创作流程和顶栏按钮功能重复

**重构设计**：

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]   │  项目名称 · 奇幻 · 冒险     [🟢 进行中]   │
│             │                                           │
│ 📋 总览     │  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│ 📝 需求收集  │  │1.2万│ │  8  │ │  5  │ │  3  │        │
│ 🧑 角色     │  │ 总字数│ │ 章节 │ │ 角色 │ │ 大纲 │        │
│ 🗺 大纲     │  └─────┘ └─────┘ └─────┘ └─────┘        │
│ 💬 交互     │                                           │
│ ✏️ 编辑     │  ┌──────────────┐ ┌──────────────────┐   │
│ ⚙️ 设置     │  │ 章节列表      │ │ 创作进度          │   │
│             │  │              │ │                  │   │
│             │  │ 第1章 开端    │ │ ✅ 需求收集       │   │
│             │  │ 第2章 发展    │ │ ✅ 角色设定       │   │
│             │  │ 第3章 高潮    │ │ 🔲 大纲生成       │   │
│             │  │ + 添加章节    │ │ 🔲 内容编辑       │   │
│             │  │              │ │                  │   │
│             │  │              │ │ [生成大纲] [一键生成] │   │
│             │  └──────────────┘ └──────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

**关键改进**：
- 左侧 Sidebar 显示当前项目的页面导航（替代顶栏按钮）
- "一键生成"调用 `generate_novel_async` 端点 + `useAsyncTask()` 轮询进度
- 统计卡片使用 shadcn Card + Stat 组件
- 创作进度可视化（基于已完成的步骤）

### 4.3 Collect 页面（需求收集）

**现状问题**：
- `role: '主角'` 应为 `'protagonist'`（Characters.tsx 同样存在此 bug）
- 世界观 AI 生成结果是原始字符串，没有结构化展示
- 表单用 Ant Design Form，迁移到 shadcn 需重写

**重构设计**：

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]    │  需求收集                              │
│              │                                         │
│              │  ┌─────────────────┬─────────────────┐  │
│              │  │ 基础信息         │ 世界观设定       │  │
│              │  │                 │                 │  │
│              │  │ 项目名称: [   ] │ [AI 扩展 ✨]     │  │
│              │  │ 类型: [奇幻 ▾]  │                 │  │
│              │  │ 主题: [冒险   ] │ ┌─────────────┐ │  │
│              │  │ 故事概念:       │ │ 时代背景     │ │  │
│              │  │ [            ] │ │ 地理环境     │ │  │
│              │  │ 故事背景:       │ │ 社会结构     │ │  │
│              │  │ [            ] │ │ 魔法体系     │ │  │
│              │  │                 │ │ 种族设定     │ │  │
│              │  │                 │ └─────────────┘ │  │
│              │  │                 │                 │  │
│              │  │                 │ [AI 生成角色 ✨] │  │
│              │  └─────────────────┴─────────────────┘  │
│              │                                         │
│              │  [保存设定]  [取消]                       │
│              └─────────────────────────────────────────┘
```

**关键改进**：
- 修复 role 值 bug：`CharacterRole.PROTAGONIST` 替代硬编码中文
- 世界观 AI 生成结果做结构化展示（卡片/折叠面板），而非原始 JSON 字符串
- AI 生成调用异步端点 + `useAsyncTask()` 跟踪进度

### 4.4 Characters 页面（角色管理）

**现状问题**：
- 同样的 `role: '主角'` bug
- 角色创建/编辑表单在 Modal 中，字段有限
- `getAvatarColor` 函数在 Characters.tsx 和 Interact.tsx 中重复定义

**重构设计**：

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]    │  角色管理                    [AI 生成 ✨] │
│              │                                         │
│              │  ┌─ 新建角色 ──────────────────────────┐ │
│              │  │ 名称: [         ]                   │ │
│              │  │ 类型: [主角 ▾]                       │ │
│              │  │ 背景: [                      ]       │ │
│              │  │ 动机: [         ]                   │ │
│              │  │ 语风: [         ]                   │ │
│              │  │            [创建角色]                │ │
│              │  └────────────────────────────────────┘ │
│              │                                         │
│              │  ┌──────┐ ┌──────┐ ┌──────┐            │
│              │  │ 🧑   │ │ 🧑   │ │ 🧑   │            │
│              │  │ 林远  │ │ 陈霜  │ │ 暗影  │            │
│              │  │ 主角  │ │ 盟友  │ │ 反派  │            │
│              │  │ 冒险者 │ │ 冷静  │ │ 神秘  │            │
│              │  │ [✏][🗑]│ │ [✏][🗑]│ │ [✏][🗑]│            │
│              │  └──────┘ └──────┘ └──────┘            │
└─────────────────────────────────────────────────────────┘
```

**关键改进**：
- 修复 role 值 bug
- 抽取 `CharacterAvatar` 组件，消除重复代码
- 角色卡片展示更多信息（basic_info、personality 的关键字段）
- AI 生成角色时传入 `CharacterRole.PROTAGONIST` 而非中文标签

### 4.5 Interact 页面（角色交互）

**重构设计**：

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]    │  角色交互                              │
│              │                                         │
│              │  ┌─ 角色选择 ─────┐ ┌─ 对话历史 ──────┐  │
│              │  │ [多选下拉]     │ │                 │  │
│              │  │               │ │ 🧑 林远          │  │
│              │  │ 已选：         │ │ "我们必须前进，  │  │
│              │  │ 🧑 林远        │ │  尽管前方未知"   │  │
│              │  │ 🧑 陈霜        │ │                 │  │
│              │  │               │ │ 🧑 陈霜          │  │
│              │  ├─ 情境设置 ─────┤ │ "冷静，我已侦查  │  │
│              │  │ [            ]│ │  过前方路况"     │  │
│              │  │              │ │                 │  │
│              │  │ [生成对话 ➤]  │ │                 │  │
│              │  │              │ │ [复制] [保存为章节]│  │
│              │  └──────────────┘ └─────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

**关键改进**：
- 对话气泡组件 `DialogueBubble` 替代 Ant Design List
- 角色头像使用共享 `CharacterAvatar` 组件
- AI 生成对话接入异步任务系统

### 4.6 Edit 页面（三栏 IDE 布局）— 核心重构

**现状问题**（最严重的页面）：
- 605 行巨型组件，13 个 state 变量
- 使用原始 `<textarea>` 作为编辑器，无格式化支持
- AI 操作仅替换全部内容，无法针对选中文本
- 无自动保存（`AUTOSAVE_DELAY` 常量已定义但未使用）
- 右侧面板固定 6 列宽度，不可调
- 版本历史在 Modal 中展示，交互不便

**重构设计 — 三栏 IDE 布局**：

```
┌────────┬──────────────────────────────────┬──────────────┐
│ 章节导航│          Tiptap 编辑器            │  AI 助手面板  │
│ 240px  │           flex: 1                │    360px     │
│ (可折叠) │                                │  (可折叠)     │
│        │                                  │              │
│ [☰ ≡]  │  [B] [I] [H1][H2] [✨AI▾]      │ [操作|质量|版本]│
│        │  ───────────────────────────     │              │
│ 📄 第1章 │                                │ ── AI 操作 ──│
│   开端  │  第一章  开端                     │ [✨ 润色文笔] │
│ 📄 第2章 │                                │ [🔍 一致性]  │
│   发展  │    晨光穿透薄雾，照亮了           │ [📝 扩展]    │
│ 📄 第3章 │  古老石碑上的符文。林远          │ [➡️ AI续写]  │
│   高潮  │  站在遗迹入口，感受着            │              │
│        │  空气中残留的魔力波动。           │ ── 质量分析 ─│
│ [+新章节]│                                │ 评分: 78/100 │
│        │     "你确定要打开它吗？"          │ TTR: 0.65   │
│        │  陈霜的声音从身后传来。    👻灰字  │ 对话: 32%    │
│        │  ──────────────────────          │              │
│        │                                  │ ── 版本历史 ─│
│        │                                  │ V3 (当前)    │
│        │                                  │ V2 5分钟前   │
│        │                                  │ V1 1小时前   │
├────────┴──────────────────────────────────┴──────────────┤
│ [StatusBar]  第2章 · 发展 | 2,450 字 | 自动保存: 已保存 │
└──────────────────────────────────────────────────────────┘
```

**三栏布局实现方案**：

```typescript
// Edit.tsx 核心结构
const Edit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { sidebarCollapsed, aiPanelOpen } = useUIStore();

  return (
    <div className="flex h-[calc(100vh-48px)]"> {/* 减去 TitleBar 高度 */}
      {/* 左侧：章节导航 */}
      <ResizablePanel
        defaultWidth={240}
        minWidth={180}
        maxWidth={400}
        collapsed={sidebarCollapsed}
      >
        <ChapterSidebar projectId={Number(id)} ... />
      </ResizablePanel>

      {/* 中央：编辑器 */}
      <div className="flex-1 flex flex-col min-w-0">
        <EditorToolbar ... />
        <div className="flex-1 overflow-auto">
          <NovelEditor content={content} onContentChange={handleChange} ... />
        </div>
      </div>

      {/* 右侧：AI 面板 */}
      {aiPanelOpen && (
        <ResizablePanel
          defaultWidth={360}
          minWidth={280}
          maxWidth={600}
        >
          <AiPanel projectId={Number(id)} ... />
        </ResizablePanel>
      )}
    </div>
  );
};
```

**自动保存实现**：

```typescript
// useAutoSave.ts
function useAutoSave(
  content: string,
  chapterId: number | null,
  options?: { delay?: number }
) {
  const delay = options?.delay ?? AUTOSAVE_DELAY;
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    if (!chapterId || !content) return;

    const timer = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        await chapterAPI.update(chapterId, { content });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [content, chapterId, delay]);

  return { saveStatus };
}
```

**斜杠命令系统**：

```
用户输入 "/" 触发命令面板：
  /polish    → 润色选中/全部文本
  /continue  → AI 续写（显示灰色预测文本）
  /expand    → 扩展选中段落
  /check     → 一致性检查
  /outline   → 为当前章节生成大纲
  /character → 插入角色对话
```

**AI 文本来源高亮**：

使用 Tiptap 自定义扩展 `source-highlight`，为不同来源的文本添加背景色：
- 紫色背景：AI 生成文本
- 绿色背景：用户编辑过的文本
- 蓝色背景：用户手动输入的文本
- 金色背景：初始提示文本

可通过右上角图例开关控制高亮显示/隐藏。

### 4.7 Outline 页面（大纲管理 — 新增）

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]    │  大纲管理              [AI 生成大纲 ✨]   │
│              │                                         │
│              │  ┌─ 大纲树 ────────────────────────────┐ │
│              │  │                                      │ │
│              │  │  1. 第一章：开端                [✏][→] │ │
│              │  │     主角在魔法学院入口的初次冒险       │ │
│              │  │     状态: ✅ 已转章节                 │ │
│              │  │                                      │ │
│              │  │  2. 第二章：发展                [✏][→] │ │
│              │  │     林远发现古老的魔法遗迹             │ │
│              │  │     状态: 🔄 写作中                   │ │
│              │  │                                      │ │
│              │  │  3. 第三章：高潮                [✏][→] │ │
│              │  │     与暗影的最终对决                  │ │
│              │  │     状态: ⏳ 待写作                   │ │
│              │  │                                      │ │
│              │  │  [+ 添加大纲节点]                      │ │
│              │  └──────────────────────────────────────┘ │
│              │                                         │
│              │  [保存大纲]  [一键生成全部章节]             │
│              └─────────────────────────────────────────┘
```

**功能要点**：
- 树形结构展示大纲，支持拖拽排序
- 每个大纲节点可展开编辑标题和描述
- 大纲 → 章节转化功能（`[→]` 按钮）
- AI 批量生成大纲：根据项目世界观和角色设定，一次性生成多章大纲
- 大纲状态跟踪：待写作 → 写作中 → 已完成

### 4.8 Settings 页面（设置 — 新增）

```
┌─────────────────────────────────────────────────────────┐
│ [Sidebar]    │  设置                                   │
│              │                                         │
│              │  ┌─ 外观 ──────────────────────────────┐ │
│              │  │ 主题    [☀️ 亮色 | 🌙 暗色]          │ │
│              │  │ 编辑器字体大小  [16px ────●──── 24px] │ │
│              │  └──────────────────────────────────────┘ │
│              │                                         │
│              │  ┌─ 编辑器 ────────────────────────────┐ │
│              │  │ 自动保存间隔  [5秒 ▾]               │ │
│              │  │ AI 来源高亮  [开关]                  │ │
│              │  │ 幽灵文本    [开关]                   │ │
│              │  └──────────────────────────────────────┘ │
│              │                                         │
│              │  ┌─ 关于 ──────────────────────────────┐ │
│              │  │ AI Novel Creator v0.2.0              │ │
│              │  │ 多 Agent 协作小说创作平台             │ │
│              │  └──────────────────────────────────────┘ │
│              └─────────────────────────────────────────┘
```

---

## 5. 后端修改清单

### 5.1 新增 Outline 独立模型 + API

**新增文件**：`backend/models/outline.py`

```python
class Outline(Base):
    __tablename__ = "outlines"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    order = Column(Integer, default=0)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    status = Column(String(20), default="pending")  # pending/writing/completed
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
```

**新增 API 文件**：`backend/api/outlines.py`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/v1/projects/{id}/outlines` | GET | 获取项目大纲列表 |
| `/api/v1/outlines/{id}` | GET | 获取单个大纲 |
| `/api/v1/outlines` | POST | 创建大纲 |
| `/api/v1/outlines/{id}` | PUT | 更新大纲 |
| `/api/v1/outlines/{id}` | DELETE | 删除大纲 |
| `/api/v1/outlines/{id}/convert` | POST | 大纲转化为章节 |
| `/api/v1/outlines/reorder` | PUT | 批量更新大纲排序 |
| `/api/v1/content/generate-outline` | POST | AI 生成大纲（迁移自 content.py） |

**需要修改**：
- `backend/models/chapter.py`：`outline` 字段保留为向后兼容，但标记为 deprecated
- `backend/database/database.py`：新表注册
- `backend/main.py`：路由注册

### 5.2 健康检查轻量化

**修改文件**：`backend/api/ai_generation.py`（或 `health` 端点所在位置）

```python
# 修改前：调用 AI API（消耗额度）
@app.get("/api/v1/health/minimax")
async def health_minimax():
    result = await minimax_client.health_check()  # 调用 AI API

# 修改后：仅检查配置和数据库
@app.get("/api/v1/health")
async def health_check():
    checks = {
        "api_configured": bool(settings.minimax_api_key),
        "database": False,
    }
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        checks["database"] = True
    except:
        pass
    finally:
        db.close()

    all_healthy = all(checks.values())
    return {
        "status": "healthy" if all_healthy else "unhealthy",
        **checks,
    }
```

### 5.3 API 响应类型统一化

**修改文件**：`backend/api/content.py`

当前问题：AI 端点返回 `{ status: "success", content: "..." }` 无 Pydantic 模型。

```python
# 新增 Pydantic 响应模型
class ContentGenerateResponse(BaseModel):
    status: str
    content: str
    word_count: int = 0

class OutlineGenerateResponse(BaseModel):
    status: str
    outlines: List[dict]  # 或使用 Outline 模型
    message: str

class AiEditResponse(BaseModel):
    status: str
    content: str
    action: str
    original_word_count: int
    new_word_count: int

class QualityAnalysisResponse(BaseModel):
    status: str
    metrics: QualityMetricsResult

class WorldbuildingResponse(BaseModel):
    status: str
    world_setting: dict  # 结构化世界观
```

### 5.4 content.py 拆分方案

当前 887 行的 `content.py` 拆分为：

| 新文件 | 职责 | 从 content.py 迁移的端点 |
|--------|------|------------------------|
| `api/content/generate.py` | 内容生成 | `generate`, `generate-novel`, `generate-novel-async` |
| `api/content/edit.py` | AI 编辑 | `ai-edit` |
| `api/content/quality.py` | 质量分析 | `quality` |
| `api/outlines.py` | 大纲管理 | `generate-outline` + 新 CRUD 端点 |
| `api/worldbuilding.py` | 世界观生成 | 保持现有 `ai_generation.py` 中的端点 |

拆分后通过 `api/content/__init__.py` 统一导出 router。

### 5.5 新增 API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/v1/health` | GET | 轻量级健康检查（替代 `/health/minimax`） |
| `/api/v1/projects/{id}/outlines` | GET | 大纲列表 |
| `/api/v1/outlines` | POST | 创建大纲 |
| `/api/v1/outlines/{id}` | PUT/DELETE | 更新/删除大纲 |
| `/api/v1/outlines/{id}/convert` | POST | 大纲转章节 |
| `/api/v1/outlines/reorder` | PUT | 批量排序 |

### 5.6 其他后端修复

| 修复项 | 文件 | 说明 |
|--------|------|------|
| 角色生成 prompt 统一 | `agents/character_agent.py` | sync/async 使用同一模板 |
| `other_character_ids` 使用 | `agents/interaction_coordinator.py` | 当前接受参数但未使用 |
| `Dialogue` 表端点 | `api/characters.py` 或新增 | 孤立表，添加 CRUD 或删除 |
| `ExportRequest` 清理 | `api/export.py` | 死代码，删除 |
| 章节列表分页 | `api/chapters.py` | 添加 skip/limit 参数 |
| 角色列表分页 | `api/characters.py` | 添加 skip/limit 参数 |

---

## 6. 有序任务列表

### 阶段 0：基础设施（后端）

| 编号 | 描述 | 依赖 | 涉及文件 | 工作量 |
|------|------|------|---------|--------|
| BE-01 | 健康检查轻量化：移除 AI API 调用，仅检查 DB + 配置 | 无 | `api/ai_generation.py`, `main.py` | 0.5d |
| BE-02 | 新增 Outline 模型 + 数据库迁移 | 无 | `models/outline.py`, `database/database.py` | 1d |
| BE-03 | 新增 Outline CRUD API | BE-02 | `api/outlines.py`, `main.py` | 1.5d |
| BE-04 | 大纲转章节 API + AI 大纲生成迁移 | BE-03 | `api/outlines.py`, `api/content.py` | 1d |
| BE-05 | API 响应类型统一化（新增 Pydantic 响应模型） | 无 | `api/content.py` | 1d |
| BE-06 | content.py 拆分为 4 个子模块 | BE-05 | `api/content/*.py` | 1d |
| BE-07 | 角色生成 prompt 统一 | 无 | `agents/character_agent.py` | 0.5d |
| BE-08 | 章节和角色列表添加分页支持 | 无 | `api/chapters.py`, `api/characters.py` | 0.5d |

### 阶段 1：前端基础设施

| 编号 | 描述 | 依赖 | 涉及文件 | 工作量 |
|------|------|------|---------|--------|
| FE-01 | 安装 Tailwind CSS + 配置主题系统 | 无 | `tailwind.config.ts`, `src/index.css`, `src/styles/theme.css` | 0.5d |
| FE-02 | 初始化 shadcn/ui + 安装基础组件 | FE-01 | `components.json`, `components/ui/*` | 0.5d |
| FE-03 | 类型系统重组（拆分类型文件 + 新增枚举） | 无 | `types/*.ts` | 0.5d |
| FE-04 | 常量文件拆分重组 | FE-03 | `constants/*.ts` | 0.5d |
| FE-05 | API 层重写（按领域拆分 + 强类型响应） | FE-03 | `api/*.ts` | 1d |
| FE-06 | Zustand Store 重写（3 个 Store） | FE-03 | `stores/*.ts` | 1d |
| FE-07 | 布局组件开发（AppShell/TitleBar/Sidebar/StatusBar） | FE-02, FE-06 | `components/layout/*` | 2d |
| FE-08 | 共享组件开发（StatusBadge/ConfirmDialog/BackButton 等） | FE-02, FE-03 | `components/shared/*` | 1.5d |
| FE-09 | 自定义 Hooks 开发（useProject/useChapter/useAutoSave 等） | FE-05, FE-06 | `hooks/*.ts` | 2d |
| FE-10 | 安装 Tiptap + 配置基础编辑器 | FE-01 | `package.json`, `components/editor/NovelEditor.tsx` | 1d |

### 阶段 2：简单页面（可并行）

| 编号 | 描述 | 依赖 | 涉及文件 | 工作量 |
|------|------|------|---------|--------|
| FE-11 | Settings 页面（主题切换 + 编辑器偏好 + 自动保存设置） | FE-07, FE-08 | `pages/Settings.tsx` | 1d |
| FE-12 | Home 页面重构（项目列表 + 搜索 + 筛选 + 新建） | FE-07, FE-08, FE-09 | `pages/Home.tsx`, `components/project/*` | 2d |
| FE-13 | Outline 页面（大纲树 + AI 生成 + 转章节） | BE-03, FE-07, FE-08, FE-09 | `pages/Outline.tsx`, `components/outline/*` | 2.5d |

**可并行**：FE-11、FE-12、FE-13 之间无依赖

### 阶段 3：复杂页面（部分可并行）

| 编号 | 描述 | 依赖 | 涉及文件 | 工作量 |
|------|------|------|---------|--------|
| FE-14 | Collect 页面重构（修复 role bug + 世界观结构化展示） | FE-07, FE-08, FE-09 | `pages/Collect.tsx` | 1.5d |
| FE-15 | Characters 页面重构（修复 role bug + 共享组件） | FE-07, FE-08, FE-09 | `pages/Characters.tsx`, `components/character/*` | 2d |
| FE-16 | Interact 页面重构（共享组件 + 异步任务） | FE-07, FE-08, FE-09 | `pages/Interact.tsx`, `components/interact/*` | 1.5d |

**可并行**：FE-14、FE-15、FE-16 之间无依赖

### 阶段 4：核心页面 + 集成

| 编号 | 描述 | 依赖 | 涉及文件 | 工作量 |
|------|------|------|---------|--------|
| FE-17 | Project Dashboard 重构（左侧导航 + 进度 + 异步生成） | FE-07, FE-08, FE-09 | `pages/Project.tsx` | 2d |
| FE-18 | Edit 页面 — 三栏布局壳（可折叠面板 + 面板调宽） | FE-07, FE-10 | `pages/Edit.tsx` | 1d |
| FE-19 | Edit 页面 — ChapterSidebar + NovelEditor + 自动保存 | FE-18, FE-09 | `components/editor/ChapterSidebar.tsx`, `NovelEditor.tsx` | 2d |
| FE-20 | Edit 页面 — AiPanel（AI 操作 + 质量 + 版本） | FE-18, FE-09 | `components/editor/AiPanel.tsx`, `AiActionCard.tsx`, `QualityPanel.tsx`, `VersionPanel.tsx` | 2d |
| FE-21 | Edit 页面 — 浮窗工具栏 + 斜杠命令 | FE-19 | `components/editor/FloatingToolbar.tsx`, `SlashCommand.tsx` | 1.5d |
| FE-22 | Edit 页面 — Ghost Text（AI 续写预测） | FE-19 | `components/editor/GhostText.tsx`, `extensions/ghost-text.ts` | 1.5d |
| FE-23 | Edit 页面 — AI 来源高亮扩展 | FE-19 | `extensions/source-highlight.ts` | 1d |
| FE-24 | 移除 Ant Design 依赖 + 清理 | FE-12~23 全部完成 | `package.json`, 删除旧代码 | 0.5d |

### 任务依赖关系图

```mermaid
graph TD
    subgraph 后端["后端任务"]
        BE-01 --> BE-03
        BE-02 --> BE-03
        BE-03 --> BE-04
        BE-05 --> BE-06
    end

    subgraph 前端基础["前端基础设施"]
        FE-01 --> FE-02
        FE-02 --> FE-07
        FE-03 --> FE-05
        FE-03 --> FE-06
        FE-03 --> FE-04
        FE-05 --> FE-09
        FE-06 --> FE-07
        FE-06 --> FE-09
        FE-02 --> FE-08
        FE-03 --> FE-08
        FE-01 --> FE-10
    end

    subgraph 页面开发["页面开发"]
        FE-07 --> FE-11
        FE-08 --> FE-11
        FE-07 --> FE-12
        FE-08 --> FE-12
        FE-09 --> FE-12
        FE-07 --> FE-13
        FE-08 --> FE-13
        FE-09 --> FE-13
        FE-07 --> FE-14
        FE-08 --> FE-14
        FE-09 --> FE-14
        FE-07 --> FE-15
        FE-08 --> FE-15
        FE-09 --> FE-15
        FE-07 --> FE-16
        FE-08 --> FE-16
        FE-09 --> FE-16
        FE-07 --> FE-17
        FE-08 --> FE-17
        FE-09 --> FE-17
        FE-07 --> FE-18
        FE-10 --> FE-18
        FE-18 --> FE-19
        FE-09 --> FE-19
        FE-18 --> FE-20
        FE-09 --> FE-20
        FE-19 --> FE-21
        FE-19 --> FE-22
        FE-19 --> FE-23
    end

    BE-03 -.->|"API 就绪"| FE-13

    style 后端 fill:#f8d7da
    style 前端基础 fill:#fff3cd
    style 页面开发 fill:#d4edda
```

### 并行化建议

```
时间线 (天)  1    2    3    4    5    6    7    8    9   10   11   12
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
后端工程师   [BE-01/02/05/07/08][BE-03/04][  BE-06  ]

前端工程师A  [FE-01~04][FE-05/06][FE-07/08][FE-09/10]
前端工程师B           [等待基础 ][FE-11 ][FE-12    ][FE-14][FE-17]
前端工程师C                    [等待基础         ][FE-13  ][FE-15][FE-16]

                                                    ↓ Edit 页面（核心）↓
前端工程师A                                          [FE-18][FE-19][FE-20][FE-21/22/23][FE-24]
```

---

## 7. 依赖包清单

### 7.1 新增 npm 包

| 包名 | 用途 | 大小（gzip） | 是否必须 |
|------|------|-------------|---------|
| `tailwindcss` | 原子化 CSS 框架 | ~30KB | 是 |
| `@tailwindcss/typography` | Tailwind 排版插件（编辑器预览） | ~5KB | 是 |
| `tailwindcss-animate` | Tailwind 动画工具类 | ~2KB | 是 |
| `class-variance-authority` | shadcn/ui 组件变体管理 | ~2KB | 是 |
| `clsx` | 条件 className 合并 | ~0.5KB | 是 |
| `tailwind-merge` | Tailwind class 冲突解决 | ~5KB | 是 |
| `@radix-ui/react-*` | 无头 UI 原语（shadcn 依赖） | 按需 | 是 |
| `lucide-react` | 图标库（替代 @ant-design/icons） | 按需 ~2KB/图标 | 是 |
| `@tiptap/react` | Tiptap 编辑器 React 绑定 | ~15KB | 是 |
| `@tiptap/starter-kit` | Tiptap 基础扩展集 | ~20KB | 是 |
| `@tiptap/pm` | Tiptap ProseMirror 核心 | ~30KB | 是 |
| `@tiptap/extension-placeholder` | 占位符扩展 | ~2KB | 是 |
| `@tiptap/extension-highlight` | 高亮扩展 | ~3KB | 是 |
| `@tiptap/extension-character-count` | 字符统计扩展 | ~1KB | 是 |
| `cmdk` | 命令面板（斜杠命令） | ~8KB | 是 |
| `framer-motion` | 动画库（面板折叠/展开过渡） | ~30KB | 推荐 |
| `react-resizable-panels` | 可调宽面板（三栏布局） | ~8KB | 是 |
| `sonner` | Toast 通知（替代 antd message） | ~5KB | 是 |

### 7.2 移除的 npm 包

| 包名 | 原因 |
|------|------|
| `antd` | 替换为 shadcn/ui + Radix UI |
| `@ant-design/icons` | 替换为 lucide-react |

### 7.3 新增 Python 包

| 包名 | 用途 | 是否必须 |
|------|------|---------|
| `alembic` | 数据库迁移管理（新增 Outline 表） | 是 |

---

## 8. 共享知识（跨文件约定）

### 8.1 命名规范

| 类别 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `ProjectCard.tsx` |
| Hook 文件 | camelCase，use 前缀 | `useAutoSave.ts` |
| Store 文件 | camelCase + Store 后缀 | `projectStore.ts` |
| API 文件 | camelCase（领域名） | `projects.ts` |
| 类型文件 | camelCase（领域名） | `character.ts` |
| 常量文件 | camelCase | `genres.ts` |
| CSS 类名 | Tailwind 原子类，不使用自定义类名 | `className="flex items-center gap-2"` |
| 组件导出 | 默认导出（页面），命名导出（组件） | `export default Home` / `export function Button()` |
| 枚举值 | UPPER_SNAKE_CASE | `CharacterRole.PROTAGONIST` |
| API 路径 | kebab-case | `/api/v1/generate-outline` |
| 环境变量 | UPPER_SNAKE_CASE，VITE_ 前缀 | `VITE_API_BASE_URL` |

### 8.2 样式约定

#### 主题系统（CSS 变量）

```css
/* styles/theme.css */
:root {
  /* 4 层背景色系统 */
  --bg-base: #ffffff;          /* 最底层背景 */
  --bg-surface: #f8f9fa;       /* 卡片/面板背景 */
  --bg-elevated: #ffffff;      /* 弹窗/浮层背景 */
  --bg-input: #ffffff;         /* 输入框背景 */

  /* 文本颜色 */
  --text-primary: #1a1a2e;
  --text-secondary: #6b7280;
  --text-muted: #9ca3af;

  /* AI 来源色 */
  --ai-generated: #8b5cf6;     /* 紫色 — AI 生成 */
  --ai-edited: #22c55e;        /* 绿色 — 用户编辑 */
  --ai-input: #3b82f6;         /* 蓝色 — 用户输入 */
  --ai-prompt: #f59e0b;        /* 金色 — 初始提示 */

  /* 语义色 */
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-error: #ef4444;
  --color-info: #3b82f6;

  /* 边框 */
  --border-default: #e5e7eb;
  --border-focus: #3b82f6;
}

.dark {
  --bg-base: #0f0f1a;
  --bg-surface: #1a1a2e;
  --bg-elevated: #242442;
  --bg-input: #1a1a2e;
  --text-primary: #e5e7eb;
  --text-secondary: #9ca3af;
  --text-muted: #6b7280;
  --border-default: #2d2d4a;
  --border-focus: #6366f1;
}
```

#### Tailwind 使用规范

```typescript
// ✅ 推荐：使用语义化 CSS 变量
<div className="bg-[var(--bg-surface)] text-[var(--text-primary)]" />

// ❌ 避免：硬编码颜色值
<div className="bg-gray-100 text-gray-900" />

// ✅ 推荐：使用 cn() 合并条件类名
import { cn } from '@/lib/utils';
<div className={cn('flex items-center gap-2', isActive && 'bg-[var(--ai-generated)]')} />

// ❌ 避免：模板字符串拼接
<div className={`flex items-center gap-2 ${isActive ? 'bg-purple-500' : ''}`} />
```

### 8.3 API 调用模式

```typescript
// 统一通过 Hook 调用 API，不在页面中直接调用
// ✅ 推荐
function EditPage() {
  const { chapter, updateChapter } = useChapter(projectId, chapterId);
  // ...
}

// ❌ 避免
function EditPage() {
  const [chapter, setChapter] = useState(null);
  useEffect(() => {
    chapterAPI.get(id).then(setChapter); // 直接 API 调用
  }, [id]);
}
```

#### 错误处理模式

```typescript
// 所有 Hook 内部统一错误处理
export function useProject(id: number) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectAPI.get(id);
      return data;
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        // 根据状态码做不同处理
        if (err.status === 404) toast.error('项目不存在');
        else if (err.status === 500) toast.error('服务器错误，请稍后重试');
        else toast.error(err.message);
      } else {
        setError('网络错误');
        toast.error('网络连接失败');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  return { error, loading, loadProject };
}
```

#### 缓存失效模式

```typescript
// 使用 projectStore 统一管理缓存
// 创建后自动更新列表（无需重新请求）
const createProject = async (data: ProjectCreate) => {
  const project = await projectAPI.create(data);
  projectStore.addProject(project); // 直接添加到缓存
  return project;
};

// 更新后自动同步缓存
const updateProject = async (id: number, data: ProjectUpdate) => {
  const updated = await projectAPI.update(id, data);
  projectStore.updateProject(id, updated);
  return updated;
};
```

### 8.4 组件文档规范

每个组件文件顶部使用 JSDoc 注释：

```typescript
/**
 * NovelEditor — 基于 Tiptap 的小说内容编辑器
 *
 * @example
 * ```tsx
 * <NovelEditor
 *   content={chapterContent}
 *   onContentChange={handleChange}
 *   ghostText={aiPrediction}
 *   onGhostTextAccept={acceptPrediction}
 * />
 * ```
 *
 * @props
 * - content: 编辑器初始内容（HTML 字符串）
 * - onContentChange: 内容变更回调
 * - ghostText: AI 续写预测文本
 */
```

### 8.5 文件导入路径约定

```typescript
// 使用 @ 别名指向 src/
import { Button } from '@/components/ui/button';
import { useProject } from '@/hooks/useProject';
import { useUIStore } from '@/stores/uiStore';
import { projectAPI } from '@/api/projects';
import type { Project } from '@/types';
import { GENRE_MAP } from '@/constants';
import { cn } from '@/lib/utils';
```

### 8.6 Git 提交规范

```
<type>(<scope>): <description>

type:
  feat     — 新功能
  fix      — Bug 修复
  refactor — 重构（不改功能）
  style    — 样式调整
  chore    — 构建/工具变更

scope:
  editor   — 编辑器相关
  outline  — 大纲功能
  api      — API 层
  store    — 状态管理
  ui       — UI 组件
  backend  — 后端修改

示例:
  feat(editor): 实现三栏 IDE 布局和面板调宽
  fix(characters): 修复角色类型 role 值传递 bug
  refactor(api): 拆分 content.py 为 4 个子模块
```

---

## 附录 A：技术选型决策记录

| 决策 ID | 决策 | 备选方案 | 选择理由 |
|---------|------|---------|---------|
| TD-01 | shadcn/ui + Radix UI | Ant Design, MUI, Chakra UI | 无头组件 + Tailwind 完全可控，不引入运行时 CSS-in-JS |
| TD-02 | Tiptap | Slate.js, ProseMirror, Lexical | ProseMirror 封装层，生态丰富，React 绑定成熟 |
| TD-03 | Tailwind CSS | CSS Modules, styled-components | 原子化 CSS 零运行时，与 shadcn/ui 深度集成 |
| TD-04 | Lucide React | heroicons, react-icons | tree-shakable，图标风格现代统一 |
| TD-05 | Zustand | Jotai, Redux Toolkit | 已在用，轻量，无需迁移状态管理范式 |
| TD-06 | Framer Motion | react-spring, CSS transitions | 声明式 API，面板展开/折叠动画流畅 |
| TD-07 | cmdk | 自建命令面板 | shadcn/ui 官方推荐，支持键盘导航 + 模糊搜索 |
| TD-08 | sonner | react-hot-toast, react-toastify | shadcn/ui 生态，API 简洁 |
| TD-09 | react-resizable-panels | 自建 + CSS resize | 无依赖、支持持久化面板宽度 |

## 附录 B：关键数据流示意

### 自动保存数据流

```mermaid
sequenceDiagram
    participant User as 用户
    participant Editor as NovelEditor
    participant Hook as useAutoSave
    participant API as chapterAPI
    participant Store as editorStore
    participant StatusBar as StatusBar

    User->>Editor: 编辑内容
    Editor->>Hook: onContentChange(content)
    Hook->>Hook: 防抖 5 秒
    Hook->>Store: setHasUnsavedChanges(true)
    Store->>StatusBar: 显示 "未保存"

    Note over Hook: 5 秒后触发
    Hook->>API: chapterAPI.update(id, { content })
    Hook->>Store: setHasUnsavedChanges(false)
    Store->>StatusBar: 显示 "已保存"
```

### AI 续写数据流

```mermaid
sequenceDiagram
    participant User as 用户
    participant Editor as NovelEditor
    participant Ext as GhostText 扩展
    participant Hook as useAiEdit
    participant API as contentAPI
    participant Store as editorStore

    User->>Editor: 在末尾暂停 1 秒
    Editor->>Hook: 触发 AI 续写请求
    Hook->>Store: setAiActionLoading('continue')
    Hook->>API: contentAPI.aiEdit({ action: 'continue', content })
    API-->>Hook: 返回续写文本
    Hook->>Store: setGhostText(prediction)
    Store->>Ext: 显示灰色预测文本

    alt 用户按 Tab 键
        User->>Editor: 按 Tab
        Editor->>Hook: onGhostTextAccept()
        Hook->>Editor: 将 ghostText 插入内容
        Hook->>Store: setGhostText(null)
    else 用户按 Esc 键
        User->>Editor: 按 Esc
        Editor->>Hook: onGhostTextReject()
        Hook->>Store: setGhostText(null)
    end
```

---

> **文档结束**  
> 此文档为 AI Novel Creator 前端全面重构的完整架构设计。所有任务均可按任务列表逐项实施，阶段 0/1 为前置依赖，阶段 2/3 的页面任务可并行开发。
