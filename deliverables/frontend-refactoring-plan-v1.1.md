# AI Novel Creator - 前端全面重构详细计划

> 版本: v1.1 | 日期: 2026-05-07 | 作者: CodeBuddy | 预计总工期: 8-10 周
>
> **用户决策记录**:
> - 重构范围: **全面重构**（M0-M6 全部 7 个模块）
> - React 版本: **保持 React 18.x**，不升级到 19
> - Tailwind CSS: **保持 3.4**，不升级到 4.x
> - React Router: **保持 6.x**，不升级到 7.x
> - SSE 实现: **前后端同步实现**，含后端 FastAPI StreamingResponse 改造

---

## 目录

1. [项目背景与目标分析](#1-项目背景与目标分析)
2. [技术栈选型与升级方案](#2-技术栈选型与升级方案)
3. [模块拆分与重构优先级规划](#3-模块拆分与重构优先级规划)
4. [详细实施步骤](#4-详细实施步骤)
5. [质量保障措施](#5-质量保障措施)
6. [进度安排与里程碑设定](#6-进度安排与里程碑设定)
7. [资源需求评估](#7-资源需求评估)
8. [风险识别与应对策略](#8-风险识别与应对策略)

---

## 1. 项目背景与目标分析

### 1.1 现状痛点

经过对 `frontend/` 目录下 97 个源文件（约 7,173 行 TS/TSX 代码）的深度审计，识别以下核心问题：

| 编号 | 痛点 | 严重度 | 影响范围 | 具体位置 |
|------|------|--------|---------|---------|
| P-01 | **Vite 4.4.5 已停止维护** | Critical | 构建工具链 | `package.json` 第 63 行 |
| P-02 | **Antd 残留** | High | App.tsx 全局布局 | `App.tsx` 第 3-4 行 `import { Layout, Typography, Button, Result, Breadcrumb, Skeleton, Tooltip, Badge } from 'antd'`; `package.json` 第 35 行 `"antd": "^5.7.0"` |
| P-03 | **单 chunk 616KB，无代码分割** | High | 加载性能 | `vite.config.ts` 未配置 `manualChunks`/`splitVendorChunkPlugin` |
| P-04 | **零测试覆盖** | Critical | 质量保障 | 整个 `frontend/` 下无任何 `.test.ts`/`.spec.ts` 文件 |
| P-05 | **API 客户端原始** | Medium | 网络层 | `api/client.ts` 仅 87 行，缺少重试/取消/SSE/统一错误处理 |
| P-06 | **Store 职责过宽** | Medium | 状态管理 | `projectStore.ts` 同时管理 Project/Character/Chapter/Outline 四种实体 |
| P-07 | **路由平铺** | Low | 可维护性 | `App.tsx` 9 个路由无嵌套，无 Layout Route 模式 |
| P-08 | **无全局搜索替换** | Medium | 编辑体验 | `Edit/MainEditor.tsx` 无搜索替换功能 |
| P-09 | **题材标签仅 10 个** | Low | 功能完整性 | `constants/genres.ts` 仅 10 种类型，唐库有 54+ |
| P-10 | **Windows 构建失败** | High | 开发效率 | 已知问题，具体原因待查 |

### 1.2 重构目标

| 目标维度 | 当前状态 | 目标状态 | 衡量指标 |
|---------|---------|---------|---------|
| **构建工具** | Vite 4.4.5 | Vite 6.x | 构建速度提升 30%+ |
| **包体积** | 616KB 单 chunk | < 200KB 初始加载 | Lighthouse Performance > 85 |
| **测试覆盖** | 0% | > 60% | 行覆盖率 |
| **Antd 残留** | 8 个 import | 0 | grep 验证 |
| **深色模式** | 仅 CSS 变量 | 完整功能切换 | 所有页面适配 |
| **编辑体验** | 基础编辑器 | 全功能编辑器 | 搜索替换+拖拽排序+模板 |
| **API 层** | 原始 fetch | 企业级封装 | 重试/取消/SSE/缓存 |
| **类型安全** | 良好 | 严格 | strict mode + 无 any |

### 1.3 成功标准

1. `npm run build` 在 Windows/macOS/Linux 均成功
2. Lighthouse Performance 评分 > 85
3. 首屏加载 < 1.5s (Fast 3G)
4. 测试覆盖率 > 60%（核心 hooks/stores/API > 80%）
5. Antd 相关依赖完全移除（`grep -r "antd\|@ant-design" src/` 返回空）
6. 所有 39 个后端 API 端点均有前端对接
7. 深色模式在所有 9 个路由页面正常工作

---

## 2. 技术栈选型与升级方案

### 2.1 升级清单

| 技术 | 当前版本 | 目标版本 | 升级理由 | 破坏性变更 | 工作量 |
|------|---------|---------|---------|-----------|--------|
| **Vite** | 4.4.5 | 6.x | 停止维护、性能提升、ES 模块改进 | 配置格式微调、插件兼容性 | 1 人天 |
| **React** | 18.2.0 | **保持 18.x** | 当前版本成熟稳定，专注功能重构 | 无 | 0 |
| **Zustand** | 4.4.0 | 5.x | API 更简洁、性能优化 | `create` 用法微调 | 0.5 人天 |
| **Tailwind CSS** | 3.4 | **保持 3.4** | 当前版本稳定，避免配置迁移风险 | 无 | 0 |
| **React Router** | 6.14 | **保持 6.x** | 当前版本满足需求，避免大规模路由模式变更 | 无 | 0 |
| **TipTap** | 3.22.5 | 保持 | 已是最新版 | 无 | 0 |

### 2.2 新增依赖

| 依赖 | 用途 | 大小(gzip) | 替代方案 |
|------|------|-----------|---------|
| `@tanstack/react-query` | 服务端状态管理/缓存/重试 | ~13KB | SWR (更小但功能少) |
| `@dnd-kit/core` + `@dnd-kit/sortable` | 章节拖拽排序 | ~8KB | react-beautiful-dnd (已停止维护) |
| `vitest` | 单元测试框架 | dev | jest |
| `@testing-library/react` | React 组件测试 | dev | enzyme (已过时) |
| `playwright` | E2E 测试 | dev | cypress |
| `msw` | API Mock | dev | 无 |
| `react-markdown` | Markdown 预览 | ~8KB | 自行解析 |

### 2.3 移除依赖

| 依赖 | 移除理由 | 影响文件 |
|------|---------|---------|
| `antd` | 被 shadcn/ui 完全替代 | `App.tsx`、`package.json` |
| `@ant-design/icons` | 被 lucide-react 完全替代 | `App.tsx`、`package.json` |

---

## 3. 模块拆分与重构优先级规划

按依赖关系和影响范围，将重构划分为 7 个模块，按优先级排列：

```
优先级    模块                        依赖关系           工作量
 P0    ┌─────────────────────┐
       │ M0: 构建工具升级      │  无依赖             2 人天
       └──────────┬──────────┘
 P1    ┌──────────▼──────────┐
       │ M1: Antd 清理+路由重构│  M0                4 人天
       └──────────┬──────────┘
 P2    ┌──────────▼──────────┐
       │ M2: API 交互层重设计  │  M0                5 人天
       └──────────┬──────────┘
 P3    ┌──────────▼──────────┐
       │ M3: 状态管理优化      │  M2                3 人天
       └──────────┬──────────┘
 P4    ┌──────────▼──────────┐
       │ M4: UI 组件库增强     │  M0, M1            8 人天
       └──────────┬──────────┘
 P5    ┌──────────▼──────────┐
       │ M5: 页面功能增强      │  M1-M4             10 人天
       └──────────┬──────────┘
 P6    ┌──────────▼──────────┐
       │ M6: 测试体系建设      │  M0-M5             6 人天
       └─────────────────────┘
```

---

## 4. 详细实施步骤

### M0: 构建工具升级（Vite 4 -> 6）— 2 人天

#### 步骤 M0-1: 升级 Vite 及相关插件

**文件**: `frontend/package.json`, `frontend/vite.config.ts`

```bash
# 升级命令
npm install vite@latest @vitejs/plugin-react@latest --save-dev
```

**具体操作**:
1. 更新 `package.json` 中 `vite` 从 `^4.4.5` 到 `^6.x`
2. 更新 `@vitejs/plugin-react` 从 `^4.0.3` 到最新兼容版本
3. 检查 `vite.config.ts` 语法兼容性（Vite 6 配置格式基本向后兼容）
4. 添加代码分割配置：

```typescript
// vite.config.ts 新增配置
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'vendor-react': ['react', 'react-dom', 'react-router-dom'],
        'vendor-ui': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu',
                      '@radix-ui/react-select', '@radix-ui/react-tabs'],
        'vendor-editor': ['@tiptap/react', '@tiptap/starter-kit',
                         '@tiptap/extension-highlight', '@tiptap/extension-placeholder'],
        'vendor-utils': ['zustand', 'clsx', 'tailwind-merge', 'class-variance-authority'],
      },
    },
  },
},
```

#### 步骤 M0-2: 升级 TypeScript/ESLint/Prettier

1. 更新 `typescript` 从 `^5.0.2` 到 `^5.5+`
2. 更新 ESLint 相关插件到兼容版本
3. 确保 `tsconfig.json` 中 `moduleResolution: "bundler"` 在新版 TS 中仍正确

#### 步骤 M0-3: 修复 Windows 构建问题

1. 检查 `vite.config.ts` 中 `path.resolve(__dirname, './src')` 在 Windows 上的兼容性
2. 使用 `import.meta.url` + `fileURLToPath` 替代 `__dirname`：

```typescript
import { fileURLToPath, URL } from 'node:url'
// ...
alias: {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
},
```

3. 确保 `package.json` scripts 使用跨平台命令

#### 交付物与验收标准

- [ ] `npm run build` 在 Windows/macOS/Linux 均成功
- [ ] 构建产物从单 chunk 拆分为 4-5 个 vendor chunk + 页面 chunk
- [ ] 初始加载体积 < 200KB（gzip）
- [ ] `npm run dev` 开发服务器正常启动

---

### M1: Antd 清理 + 路由重构 — 4 人天

#### 步骤 M1-1: App.tsx Antd 依赖清理（1 人天）

**当前问题**: `App.tsx` 第 3-4 行大量使用 antd 组件：
- `Layout, Typography, Button, Result, Breadcrumb, Skeleton, Tooltip, Badge` from `antd`
- `BookOutlined, PlusOutlined, HomeOutlined` from `@ant-design/icons`

**替换映射**:

| Antd 组件 | 替换为 shadcn/ui 或其他 |
|-----------|----------------------|
| `Layout.Header/Content/Footer` | 自定义 `AppShell` 组件（已有 `components/layout/AppShell.tsx`） |
| `Typography.Title` | `<h3 className="text-lg font-semibold">` |
| `antd.Button` | `Button` from `@/components/ui/button` |
| `antd.Result` | 自定义 `ErrorPage` 组件 |
| `antd.Breadcrumb` | 自定义 `Breadcrumb` 组件（已有 `components/layout/Breadcrumb.tsx`） |
| `antd.Skeleton` | `Skeleton` from `@/components/ui/skeleton` |
| `antd.Tooltip` | `Tooltip` from `@/components/ui/tooltip` |
| `antd.Badge` | `Badge` from `@/components/ui/badge` |
| `BookOutlined` | `BookOpen` from `lucide-react` |
| `PlusOutlined` | `Plus` from `lucide-react` |
| `HomeOutlined` | `Home` from `lucide-react` |

**重构后 App.tsx 骨架**:

```tsx
import { BrowserRouter, Routes, Route, useNavigate, Link } from 'react-router-dom';
import { BookOpen, Plus, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/layout/AppShell';
// ... 懒加载路由组件保持不变
```

#### 步骤 M1-2: 移除 Antd 包依赖

1. 从 `package.json` 移除 `"antd": "^5.7.0"` 和 `"@ant-design/icons": "^5.2.6"`
2. 执行 `npm uninstall antd @ant-design/icons`
3. 全局搜索验证: `grep -r "antd\|@ant-design\|ant-design" src/` 返回空
4. `npm run build` 验证成功

#### 步骤 M1-3: 路由系统重构（1.5 人天）

**当前问题**: `App.tsx` 第 159-169 行 9 个路由平铺在 `<Routes>` 中，无嵌套、无 Layout Route。

**目标路由结构**:

```
<BrowserRouter>
  <ErrorBoundary>
    <Routes>
      {/* 全局 Layout */}
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="/settings" element={<Settings />} />

        {/* 项目级嵌套路由 */}
        <Route path="/project/:id" element={<Project />} />
        <Route path="/project/:id/collect" element={<Collect />} />
        <Route path="/project/:id/characters" element={<Characters />} />
        <Route path="/project/:id/interact" element={<Interact />} />
        <Route path="/project/:id/outline" element={<Outline />} />

        {/* 编辑页使用独立三栏布局 */}
        <Route path="/project/:id/edit" element={<EditLayout />}>
          {/* 编辑页无需全局 header/footer */}
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  </ErrorBoundary>
</BrowserRouter>
```

**新建文件**:
- `src/components/layout/AppLayout.tsx` -- 全局布局（Header + Breadcrumb + Content + Footer）
- `src/components/layout/EditLayout.tsx` -- 编辑页专用布局（无 Header/Footer，三栏面板）

**路由懒加载优化**:

```tsx
// 保持 React.lazy 懒加载，但添加 chunk 命名
const Home = lazy(() => import(/* webpackChunkName: "home" */ '@/pages/Home'));
const Edit = lazy(() => import(/* webpackChunkName: "edit" */ '@/pages/Edit/index'));
// ... 或使用 Vite 的 import.meta.glob 动态导入
```

#### 步骤 M1-4: 面包屑导航组件化（0.5 人天）

将 `App.tsx` 第 71-93 行的 `AppBreadcrumb` 内联组件提取为独立组件，使用已有的 `components/layout/Breadcrumb.tsx`。添加 react-router v6 的 `useLocation` + `useMatches` 实现动态面包屑。

#### 交付物与验收标准

- [ ] `grep -r "antd" src/` 返回空
- [ ] `grep -r "@ant-design" src/` 返回空
- [ ] 所有 9 个路由页面正常渲染
- [ ] 面包屑导航正常工作
- [ ] 全局 Header/Footer 使用 shadcn/ui 组件
- [ ] `npm run build` 构建成功，antd 不在产物中

---

### M2: API 交互层重设计 — 6 人天（含前后端 SSE 同步）

#### 步骤 M2-1: API 客户端核心重构（2 人天）

**当前问题**: `api/client.ts` 仅 87 行，功能有限：
- 简单的 Map 缓存（TTL 5分钟）
- 无请求重试
- 无请求取消（虽然有 AbortController 但未暴露）
- 超时 300 秒硬编码
- 无请求/响应拦截器

**重构目标**: `api/client.ts` 扩展为完整的 HTTP 客户端

```typescript
// 新 api/client.ts 核心接口设计
interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  data?: unknown;
  params?: Record<string, string | number>;
  headers?: Record<string, string>;
  timeout?: number;
  signal?: AbortSignal;
  cache?: boolean;           // 是否缓存（默认 GET 缓存）
  cacheTTL?: number;         // 缓存时间
  retry?: number;            // 重试次数（默认 0）
  retryDelay?: number;       // 重试间隔
}

interface ApiResponse<T> {
  data: T;
  status: number;
  headers: Headers;
}
```

**新增功能**:
1. **请求拦截器**: 自动添加 API Key、Content-Type
2. **响应拦截器**: 统一错误处理（401 跳转、422 提示、5xx 重试）
3. **请求取消**: 暴露 `createCancelableRequest` 方法，自动管理 AbortController
4. **指数退避重试**: 对 5xx 和网络错误自动重试（最多 3 次）
5. **缓存策略**: LRU 缓存替代 Map，支持按前缀批量失效

#### 步骤 M2-2: API 模块按领域重构（1 人天）

**当前结构** (每个文件对应一个后端模块):
- `api/client.ts` -- 基础客户端
- `api/projects.ts` -- 项目 CRUD
- `api/characters.ts` -- 角色 CRUD
- `api/chapters.ts` -- 章节 CRUD
- `api/outlines.ts` -- 大纲管理
- `api/content.ts` -- AI 生成 + 质量分析 + 版本
- `api/tasks.ts` -- 异步任务 + 世界观 + 角色生成
- `api/export.ts` -- 导出
- `api/interact.ts` -- 角色交互
- `api/health.ts` -- 健康检查

**问题**: `content.ts` 和 `tasks.ts` 职责混杂。

**调整**:
1. 将 `content.ts` 中的 `versionAPI` 提取为 `api/versions.ts`
2. 将 `tasks.ts` 中的 `worldbuildingAPI` 提取为 `api/worldbuilding.ts`
3. 将 `tasks.ts` 中的 `characterGenAPI` 移入 `api/characters.ts`
4. `tasks.ts` 仅保留 `taskAPI`

#### 步骤 M2-3: SSE（Server-Sent Events）前后端同步实现（2 人天）

> **决策**: 前后端同步实现 SSE，实现 AI 生成的打字机效果。

**后端改造**（需后端配合，0.5 人天）:
1. 在 `content_generation.py` 的 3 个生成端点添加 SSE 响应模式
2. 使用 FastAPI 的 `StreamingResponse` + `text/event-stream`
3. 保留原有 JSON 响应作为降级方案（`?stream=false`）

**前端 SSE 客户端**（1.5 人天）:

**新文件**: `src/api/sse.ts`

```typescript
export interface SSEOptions {
  url: string;
  body: unknown;
  onMessage: (data: string) => void;
  onError?: (error: Error) => void;
  onComplete?: () => void;
  signal?: AbortSignal;
}

export async function connectSSE(options: SSEOptions): Promise<void> {
  // 使用 fetch + ReadableStream 实现 SSE
  // 参考: EventSource API 或原生 fetch streaming
}
```

#### 步骤 M2-4: 统一错误处理机制（1 人天）

**新文件**: `src/api/errorHandler.ts`

```typescript
// 错误类型分级
export type ErrorLevel = 'toast' | 'notification' | 'redirect' | 'silent';

export function handleApiError(error: ApiError): void {
  switch (error.status) {
    case 0:    // 网络错误 -> toast 提示
    case 400:  // 参数错误 -> toast 提示
    case 401:  // 未认证 -> 跳转登录
    case 404:  // 未找到 -> 404 页面
    case 422:  // 验证失败 -> 表单错误提示
    case 429:  // 限流 -> toast 提示
    case 500:  // 服务器错误 -> notification
    default:   // 未知 -> notification
  }
}
```

**全局错误边界**: 将 `App.tsx` 第 26-60 行的 `ErrorBoundary` 类组件增强，集成错误上报。

#### 交付物与验收标准

- [ ] API 客户端支持重试、取消、缓存、超时配置
- [ ] SSE 连接可用于 AI 流式生成
- [ ] 所有 API 模块按领域清晰分离
- [ ] 错误分级处理，用户可见友好的错误提示
- [ ] 与后端 39 个 API 端点全部对接验证

---

### M3: 状态管理优化 — 3 人天

#### 步骤 M3-1: Store 拆分（1.5 人天）

**当前问题**: `projectStore.ts` (142 行) 同时管理 Project/Character/Chapter/Outline 四种实体。

**拆分方案**:

| 新 Store | 职责 | 来源 | 预计行数 |
|---------|------|------|---------|
| `projectStore.ts` | 仅项目管理 | 保留现有 Project 部分 | ~40 行 |
| `characterStore.ts` | 角色管理 | 从 projectStore 提取 | ~30 行 |
| `chapterStore.ts` | 章节管理 | 从 projectStore 提取 | ~30 行 |
| `outlineStore.ts` | 大纲管理 | 从 projectStore 提取 | ~30 行 |
| `editorStore.ts` | 编辑器状态 | 保持不变 | 32 行 |
| `uiStore.ts` | UI 偏好 | 保持不变 | 34 行 |

**注意**: 考虑引入 `@tanstack/react-query` 管理服务端状态（API 数据），Zustand 仅管理纯客户端状态。这将大幅减少 Store 中的 loading/error/data 样板代码。

**使用 react-query 后的 hooks 模式**:

```typescript
// hooks/useProject.ts 重构示例
export function useProject(id: number) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projectAPI.get(id),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: projectAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
```

#### 步骤 M3-2: Hooks 重构（1.5 人天）

将现有的 14 个 hooks 从"手动 useState + try/catch"模式迁移到 react-query 模式。

**当前 hooks 列表** (`src/hooks/`):

| Hook | 行数 | 重构策略 |
|------|------|---------|
| `useProject.ts` | 104 | 使用 `useQuery` + `useMutation` |
| `useChapter.ts` | 110 | 使用 `useQuery` + `useMutation` |
| `useCharacter.ts` | 114 | 使用 `useQuery` + `useMutation` |
| `useOutline.ts` | 131 | 使用 `useQuery` + `useMutation` |
| `useAiEdit.ts` | 37 | 使用 `useMutation` |
| `useAsyncTask.ts` | 73 | 使用 `useQuery` + polling |
| `useAutoSave.ts` | 37 | 保持不变（纯客户端逻辑） |
| `useConfirm.ts` | -- | 保持不变 |
| `useDebounce.ts` | -- | 保持不变 |
| `useHealthCheck.ts` | -- | 使用 `useQuery` + refetchInterval |
| `useQualityAnalysis.ts` | -- | 使用 `useMutation` |
| `useVersionHistory.ts` | -- | 使用 `useQuery` |

**新建文件**:
- `src/lib/queryClient.ts` -- react-query 配置和 QueryClientProvider
- `src/hooks/queryKeys.ts` -- 集中管理 query key 工厂

```typescript
// queryKeys.ts
export const queryKeys = {
  projects: {
    all: ['projects'] as const,
    list: (filters?: Filters) => [...queryKeys.projects.all, filters] as const,
    detail: (id: number) => [...queryKeys.projects.all, id] as const,
  },
  chapters: {
    byProject: (projectId: number) => ['chapters', projectId] as const,
    detail: (id: number) => ['chapters', 'detail', id] as const,
  },
  // ...
};
```

#### 交付物与验收标准

- [ ] `projectStore` 不再包含 Character/Chapter/Outline 相关逻辑
- [ ] 所有数据获取 hooks 使用 react-query
- [ ] 缓存失效策略正确（写操作后自动刷新相关查询）
- [ ] `loading`/`error` 状态由 react-query 统一管理
- [ ] 编辑器状态（当前章节、未保存修改）仍由 Zustand 管理

---

### M4: UI 组件库增强 — 8 人天

#### 步骤 M4-1: 完善 shadcn/ui 组件库（2 人天）

**当前已有 19 个 shadcn/ui 组件**（`components/ui/` 下）:
badge, button, card, dialog, dropdown-menu, input, label, popover, progress, scroll-area, select, separator, sheet, skeleton, slider, switch, tabs, textarea, tooltip

**需新增的组件**:

| 新组件 | 用途 | 使用页面 |
|--------|------|---------|
| `Command` (cmdk) | 全局搜索命令面板 | 全局（已有 cmdk 依赖） |
| `Table` | 项目列表表格视图 | Home |
| `Avatar` | 角色头像 | Characters, Interact |
| `Accordion` | 大纲折叠面板 | Outline |
| `ContextMenu` | 右键菜单 | ChapterSidebar |
| `AlertDialog` | 危险操作确认 | 全局删除操作 |
| `Form` | 表单验证 | Collect, Characters |
| `Toast/Sonner` | 消息通知 | 全局（已有 sonner 依赖但未使用） |
| `Collapsible` | 可折叠区域 | Settings |
| `Resizable` | 面板调整大小 | 已通过 react-resizable-panels 实现 |

#### 步骤 M4-2: 业务组件开发（3 人天）

**当前 shared 组件** (`components/shared/`):
- `EmptyState.tsx` -- 空状态
- `StatusBadge.tsx` -- 状态徽章
- `GenreBadge.tsx` -- 类型徽章
- `RoleBadge.tsx` -- 角色徽章
- `BackButton.tsx` -- 返回按钮
- `ConfirmDialog.tsx` -- 确认对话框
- `AiGeneratingIndicator.tsx` -- AI 生成指示器
- `LoadingOverlay.tsx` -- 加载覆盖层
- `ErrorBoundary.tsx` -- 错误边界

**需新增的业务组件**:

| 组件 | 功能 | 参考唐库设计 | 工作量 |
|------|------|------------|--------|
| `SearchReplace.tsx` | 全局搜索替换面板 | 唐库: 全局搜索替换(含AI替换) | 1 人天 |
| `ModelSelector.tsx` | AI 模型选择器 | 唐库: 20+ AI模型选择 | 0.5 人天 |
| `GenreSelector.tsx` | 54+ 题材标签选择器 | 唐库: 54+ 题材标签 | 0.5 人天 |
| `TemplateGallery.tsx` | 创作模板选择 | 唐库: 模板系统 | 1 人天 |
| `DraggableChapterList.tsx` | 章节拖拽排序 | 唐库: 章节拖拽排序 | 0.5 人天 |
| `BatchEditPanel.tsx` | 批量编辑面板 | 唐库: 13种批量编辑模式 | 1 人天（框架） |
| `ProgressiveLoading.tsx` | 渐进式加载 | 骨架屏+虚拟列表 | 0.5 人天 |

#### 步骤 M4-3: 深色模式完善（1 人天）

**当前状态**:
- `theme.css` 已定义 `.dark` CSS 变量（60-106 行）
- `tailwind.config.ts` 已配置 `darkMode: 'class'`
- `uiStore.ts` 有 `toggleTheme` 方法
- `AppShell.tsx` 有 `useEffect` 切换 `dark` class
- **但**: App.tsx 使用 antd 的 Header 不支持 dark mode

**待完善**:
1. 清理 antd 后，所有组件使用 Tailwind CSS 变量，天然支持 dark mode
2. 为所有 9 个页面验证 dark mode 适配
3. 编辑器 `NovelEditor.tsx` 需添加 `dark:prose-invert` （第 50 行已有）
4. 添加系统主题偏好检测:

```typescript
// uiStore.ts 增强
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
theme: prefersDark ? 'dark' : 'light',
```

#### 步骤 M4-4: 响应式布局优化（1 人天）

**当前问题**: 大部分页面只有简单的 `grid-cols-1 md:grid-cols-2 lg:grid-cols-4`，缺少完整的响应式策略。

**参照设计系统断点**:
- Mobile < 640px: 单列、侧边栏抽屉、按钮全宽
- Tablet 640-1024px: 双列、侧边栏可收缩
- Desktop 1024-1440px: 标准三栏
- Large Desktop > 1440px: 最大宽度 1280px 居中

**重点页面调整**:
1. **Home**: 卡片网格响应式（已基本实现）
2. **Edit**: 三栏在小屏幕下改为 Tab 切换
3. **Characters**: 列表/详情在移动端改为全屏切换
4. **Interact**: 对话区在移动端全屏

#### 步骤 M4-5: 全局搜索命令面板（1 人天）

利用已有的 `cmdk` 依赖，实现全局搜索命令面板（Ctrl+K）。

**功能**:
- 搜索项目
- 快捷导航（跳转到各页面）
- 执行常用操作（新建项目、切换主题）
- 参考唐库的全局搜索功能

#### 交付物与验收标准

- [ ] 新增 10+ shadcn/ui 基础组件
- [ ] 新增 5+ 业务组件
- [ ] 深色模式在所有页面正常工作
- [ ] 响应式布局在 4 个断点正常
- [ ] 全局搜索命令面板可用 (Ctrl+K)

---

### M5: 页面功能增强 — 10 人天

#### 步骤 M5-1: 编辑器页面增强（3 人天）

**文件范围**: `pages/Edit/` 下全部 6 个文件

**增强项**:

1. **搜索替换** (1 人天)
   - 新建 `pages/Edit/SearchReplace.tsx`
   - 集成 TipTap 的 `searchAndReplace` 扩展
   - 支持正则搜索、区分大小写
   - AI 替换（选中段落后调用 AI 重写）

2. **章节拖拽排序** (0.5 人天)
   - 改造 `ChapterSidebar.tsx` 第 84-158 行的章节列表
   - 使用 `@dnd-kit/sortable` 替换当前静态列表
   - 拖拽后调用 `chapterAPI.reorder`（需后端支持或使用 PUT 批量更新 order）

3. **编辑器增强** (1 人天)
   - 改造 `NovelEditor.tsx`
   - 添加 TipTap 扩展: Table、Image、TaskList、Typography
   - 添加字数统计面板（段落/字/字符/预估阅读时间）
   - 专注模式（隐藏侧边栏，编辑区居中放大）

4. **版本历史对比** (0.5 人天)
   - 改造 `VersionHistoryTab.tsx`
   - 添加 diff 视图（当前内容 vs 历史版本）
   - 支持部分还原（选择性地还原某些段落）

#### 步骤 M5-2: 项目创建流程增强（2 人天）

1. **题材标签扩展** (0.5 人天)
   - 改造 `constants/genres.ts`，从 10 种扩展到 54+
   - 新建 `GenreSelector.tsx`，支持标签分组、搜索
   - 参考唐库: 玄幻、武侠、都市、历史、军事、游戏、体育、科幻、悬疑、灵异...

2. **创作模板系统** (1 人天)
   - 新建 `pages/Templates.tsx` 或在 Home 中集成
   - 预设模板：短篇故事、长篇连载、系列小说、同人创作
   - 每个模板预填 genre/theme/initial_concept

3. **模型选择器** (0.5 人天)
   - 在 Settings 页面和 AI 面板中添加模型选择
   - 虽然当前后端仅支持 MiniMax，但前端预留多模型接口

#### 步骤 M5-3: 项目管理页增强（1.5 人天）

1. **项目页仪表盘** (1 人天)
   - 改造 `Project.tsx`
   - 添加写作统计图表（日字数、累计字数曲线）
   - 完善创作流程步骤（当前第 113-121 行的 `stepStatus` 逻辑）
   - 添加项目导出按钮组（已有 `exportAPI`）

2. **项目设置/编辑** (0.5 人天)
   - 在项目页添加项目编辑功能（当前无法编辑项目名称/描述）
   - 使用 Dialog 或跳转到 Collect 页面

#### 步骤 M5-4: 大纲管理增强（1 人天）

改造 `Outline.tsx`（399 行）:
1. 添加大纲拖拽排序（替代当前的上移/下移按钮）
2. 添加大纲转章节的批量操作
3. AI 大纲生成的进度反馈优化
4. 大纲树形视图（折叠/展开）

#### 步骤 M5-5: 角色交互增强（1.5 人天）

改造 `Interact.tsx`（341 行）:
1. 多轮对话支持（当前仅单轮生成）
2. 对话上下文保持
3. 角色选择优化（支持搜索、分类过滤）
4. 对话导出增强（Markdown/PDF 格式）

#### 步骤 M5-6: Settings 页面增强（1 人天）

改造 `Settings.tsx`（272 行）:
1. **模型选择器** -- 选择不同的 AI 模型
2. **快捷键自定义** -- 自定义编辑器快捷键
3. **导入/导出设置** -- 备份和恢复用户偏好
4. **API Key 配置** -- 在前端配置 API Key（当前仅有环境变量方式）
5. **关于页面** -- 版本信息、技术栈

#### 交付物与验收标准

- [ ] 编辑器支持搜索替换、拖拽排序、版本对比
- [ ] 题材标签 > 50 种
- [ ] 所有页面功能完整、无占位符
- [ ] 与后端 39 个 API 全部对接
- [ ] 深色模式在每个页面正常工作

---

### M6: 测试体系建设 — 6 人天

#### 步骤 M6-1: 测试基础设施搭建（1 人天）

**安装依赖**:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom
npm install -D @testing-library/user-event jsdom
npm install -D msw # API Mock
npm install -D @playwright/test # E2E
```

**配置文件**:

1. `vitest.config.ts` -- Vitest 配置
2. `src/test/setup.ts` -- 测试全局设置（jsdom、@testing-library/jest-dom）
3. `src/test/mocks/server.ts` -- MSW mock 服务端
4. `src/test/utils.tsx` -- 自定义 render 函数（包含 providers）

#### 步骤 M6-2: 单元测试（2 人天）

**测试优先级与覆盖目标**:

| 测试目标 | 文件 | 测试重点 | 预计用例数 |
|---------|------|---------|-----------|
| API 客户端 | `api/client.ts` | 请求/响应、错误处理、缓存、重试 | 15 |
| API 模块 | `api/*.ts` | 各端点调用正确性 | 每个 5-8 |
| Stores | `stores/*.ts` | 状态变更逻辑 | 每个 8-12 |
| Hooks | `hooks/*.ts` | 数据获取、状态管理 | 每个 5-8 |
| 工具函数 | `lib/utils.ts` | cn() 等工具 | 3 |
| Constants | `constants/*.ts` | 数据完整性 | 2 |

**核心 Hooks 测试示例** (`hooks/useProject.test.ts`):

```typescript
import { renderHook, waitFor } from '@testing-library/react';
import { useProject } from './useProject';
import { server } from '@/test/mocks/server';
import { http, HttpResponse } from 'msw';

describe('useProject', () => {
  it('fetches project list', async () => {
    server.use(
      http.get('/api/v1/projects', () =>
        HttpResponse.json({ items: [{ id: 1, name: 'Test' }], total: 1 })
      )
    );
    const { result } = renderHook(() => useProject());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });
});
```

#### 步骤 M6-3: 组件测试（1.5 人天）

**测试优先级**:

| 组件 | 测试重点 | 用例数 |
|------|---------|--------|
| `EmptyState` | 渲染 message/description/action | 3 |
| `StatusBadge` | 不同 status 渲染正确标签 | 5 |
| `GenreBadge` | 不同 genre 渲染正确标签 | 5 |
| `ConfirmDialog` | 打开/关闭/确认/取消 | 4 |
| `NovelEditor` | 渲染编辑器、内容变更回调 | 3 |
| `ChapterSidebar` | 章节列表、选择、重命名 | 6 |
| `EditorToolbar` | 工具栏按钮、格式切换 | 5 |
| `PageContainer` | loading/error/empty/normal | 4 |

#### 步骤 M6-4: E2E 测试框架搭建（1 人天）

使用 Playwright 编写关键用户流程 E2E 测试:

```typescript
// e2e/project.spec.ts
import { test, expect } from '@playwright/test';

test('创建项目并导航到编辑页', async ({ page }) => {
  await page.goto('/');
  await page.click('text=新建项目');
  await page.fill('[placeholder="输入小说名称..."]', '测试小说');
  await page.click('text=创建');
  await expect(page).toHaveURL(/\/project\/\d+/);

  await page.click('text=开始写作');
  await expect(page).toHaveURL(/\/project\/\d+\/edit/);
});
```

**E2E 测试场景**:
1. 项目创建 -> 需求收集 -> 角色管理 -> 大纲 -> 编辑 -> 导出
2. 编辑器基本操作（输入、保存、格式化）
3. AI 工具使用（润色、续写）
4. 深色模式切换
5. 响应式布局验证

#### 步骤 M6-5: CI 测试集成（0.5 人天）

1. 在 `package.json` 添加测试脚本:
```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:e2e": "playwright test"
  }
}
```

2. 配置 GitHub Actions CI（如果使用 CI）

#### 交付物与验收标准

- [ ] 单元测试 > 80 个用例
- [ ] 核心模块覆盖率 > 80%（stores/hooks/api）
- [ ] 组件测试 > 35 个用例
- [ ] E2E 测试覆盖 5+ 关键流程
- [ ] `npm run test` 全部通过
- [ ] `npm run test:coverage` 生成覆盖率报告

---

## 5. 质量保障措施

### 5.1 代码质量门禁

| 检查项 | 工具 | 标准 |
|--------|------|------|
| TypeScript 严格模式 | `tsc --noEmit` | 0 errors |
| ESLint | `eslint .` | 0 warnings |
| 单元测试 | `vitest run` | 全部通过 |
| 覆盖率 | `vitest --coverage` | > 60% |
| 构建检查 | `npm run build` | 成功 |
| 包体积 | `vite-plugin-visualizer` | 初始 < 200KB |

### 5.2 代码审查清单

- [ ] 无 `any` 类型使用
- [ ] 无 console.log 残留
- [ ] 所有 API 调用有错误处理
- [ ] 所有组件支持 dark mode
- [ ] 所有交互有 loading/error 状态
- [ ] 所有文本为中文（i18n 前暂硬编码）
- [ ] 组件 Props 有 TypeScript 类型定义

### 5.3 性能监控

| 指标 | 目标值 | 测量工具 |
|------|--------|---------|
| First Contentful Paint | < 1.2s | Lighthouse |
| Largest Contentful Paint | < 2.0s | Lighthouse |
| Total Blocking Time | < 200ms | Lighthouse |
| Cumulative Layout Shift | < 0.1 | Lighthouse |
| 初始 JS Bundle Size | < 200KB gzip | vite-plugin-visualizer |

---

## 6. 进度安排与里程碑设定

### 6.1 整体时间线（8-10 周）

```
Week 1-2  ┃ M0: 构建工具升级 + M1: Antd 清理/路由重构
Week 3-4  ┃ M2: API 交互层重设计(含SSE) + M3: 状态管理优化
Week 5-7  ┃ M4: UI 组件库增强 + M5: 页面功能增强
Week 8-9  ┃ M6: 测试体系建设 + Bug 修复
Week 10   ┃ 整体验收 + 文档更新
```

### 6.2 详细里程碑

| 里程碑 | 预计完成 | 交付物 | 工作量 |
|--------|---------|--------|--------|
| **MS-1: 构建升级完成** | Week 1 | Vite 6 + 代码分割 + Windows 修复 | 2 人天 |
| **MS-2: Antd 完全移除** | Week 2 | 0 antd import + 新路由结构 | 4 人天 |
| **MS-3: API 层重构** | Week 3 | 新客户端 + SSE前后端同步 + 错误处理 | 6 人天 |
| **MS-4: 状态管理优化** | Week 4 | react-query + Store 拆分 | 3 人天 |
| **MS-5: 组件库增强** | Week 5-6 | 10+ 新组件 + 深色模式 + 响应式 | 8 人天 |
| **MS-6: 页面功能增强** | Week 7-8 | 搜索替换/拖拽/模板/54+ 题材 | 10 人天 |
| **MS-7: 测试体系** | Week 9 | 80+ 单元测试 + 5 E2E | 6 人天 |
| **MS-8: 最终验收** | Week 10 | 全量回归 + 文档 | 3 人天 |

### 6.3 增量重构原则

- 每个 Module 完成后必须保证 `npm run build` 成功
- 每个 Module 完成后所有现有功能正常（无回归）
- 优先完成 M0-M2（基础设施），再做 M4-M5（UI/功能）
- 测试 M6 与功能开发 M5 可并行进行

---

## 7. 资源需求评估

### 7.1 人力需求

| 角色 | 人数 | 职责 | 参与阶段 |
|------|------|------|---------|
| 前端开发（高级） | 1 | 架构设计、核心模块重构、代码审查 | M0-M6 全程 |
| 前端开发（中级） | 1 | 组件开发、页面实现、测试编写 | M4-M6 |
| UI/UX 设计 | 0.5 | 设计评审、交互规范确认 | M4 |
| 后端开发（配合） | 0.2 | API 兼容性确认、SSE 端点支持 | M2, M5 |

### 7.2 技术资源

| 资源 | 用途 | 成本 |
|------|------|------|
| GitHub Actions CI | 自动构建和测试 | 免费 |
| Playwright 浏览器 | E2E 测试 | 免费 |
| Lighthouse CI | 性能监控 | 免费 |

### 7.3 工作量汇总

| 模块 | 工作量(人天) | 占比 |
|------|-------------|------|
| M0: 构建工具升级 | 2 | 5.4% |
| M1: Antd 清理+路由 | 4 | 10.8% |
| M2: API 交互层 | 6 | 15.8% |
| M3: 状态管理 | 3 | 8.1% |
| M4: UI 组件库 | 8 | 21.6% |
| M5: 页面功能 | 10 | 27.0% |
| M6: 测试体系 | 6 | 16.2% |
| **总计** | **38** (约 7.6 人周) | 100% |

**1 人全职**: 约 8-10 周（含缓冲）
**2 人并行**: 约 5-6 周

---

## 8. 风险识别与应对策略

### 8.1 高风险项

| 风险ID | 风险描述 | 概率 | 影响 | 应对策略 |
|--------|---------|------|------|---------|
| R-01 | **Vite 6 升级导致插件不兼容** | 中 | 高 | 先在分支测试；保留 Vite 5 作为降级方案；Vite 6 RC 已稳定 |
| R-02 | **Antd 移除后布局样式异常** | 高 | 中 | 逐页面替换验证；保留 antd 样式文件直到全部页面迁移完成 |
| R-03 | **react-query 迁移引入新 Bug** | 中 | 中 | 增量迁移（先迁移读取 hooks，再迁移写入）；对比迁移前后 API 调用 |
| R-04 | **SSE 前后端同步实现复杂度** | 中 | 中 | 前后端同步开发，保留 JSON 轮询作为降级方案；后端 StreamingResponse 实现简单 |
| R-05 | **拖拽排序后端不支持 order 更新** | 低 | 低 | 使用批量 PUT 接口更新 order 字段；如后端不支持则前端乐观更新 |

### 8.2 中风险项

| 风险ID | 风险描述 | 概率 | 影响 | 应对策略 |
|--------|---------|------|------|---------|
| R-06 | **TipTap 扩展冲突** | 中 | 中 | 逐一添加扩展并测试；查看 TipTap 3.x 兼容性文档 |
| R-07 | **测试编写耗时超预期** | 高 | 低 | 优先核心 hooks/stores 测试；组件测试可用 AI 辅助生成 |
| R-08 | **深色模式遗漏** | 中 | 低 | 使用 CSS 变量系统（已有），减少硬编码颜色；使用 Storybook 可视化验证 |
| R-09 | **包体积增大** | 中 | 中 | 使用 bundle analyzer 监控；tree-shaking 优化；考虑按需加载 |

### 8.3 降级方案

| 模块 | 降级方案 | 触发条件 |
|------|---------|---------|
| M0 Vite 升级 | 降级到 Vite 5.x | Vite 6 在 Windows 上有问题 |
| M2 SSE | 降级到轮询方案 | 后端 SSE 端点不可用 |
| M3 react-query | 保持 Zustand + 手动 loading/error | 迁移工作量过大 |
| M4 cmdk | 使用 shadcn Command 组件 | cmdk 版本兼容问题 |
| M5 拖拽排序 | 保留上移/下移按钮 | @dnd-kit 与 react-resizable-panels 冲突 |

---

## 附录

### A. 关键文件路径索引

```
frontend/
├── package.json                          # 依赖管理
├── vite.config.ts                        # 构建配置
├── tailwind.config.ts                    # Tailwind 配置
├── tsconfig.json                         # TS 配置
├── index.html                            # HTML 入口
└── src/
    ├── main.tsx                          # React 入口
    ├── App.tsx                           # 根组件 (antd 重灾区)
    ├── index.css                         # 全局样式
    ├── styles/theme.css                  # CSS 变量 (含 dark mode)
    ├── api/
    │   ├── client.ts                     # HTTP 客户端 (需重构)
    │   ├── projects.ts                   # 项目 API
    │   ├── characters.ts                 # 角色 API
    │   ├── chapters.ts                   # 章节 API
    │   ├── outlines.ts                   # 大纲 API
    │   ├── content.ts                    # AI 内容 + 版本 API (需拆分)
    │   ├── tasks.ts                      # 异步任务 + 世界观 + 角色生成 (需拆分)
    │   ├── export.ts                     # 导出 API
    │   ├── interact.ts                   # 角色交互 API
    │   └── health.ts                     # 健康检查 API
    ├── stores/
    │   ├── projectStore.ts               # 项目状态 (需拆分)
    │   ├── editorStore.ts                # 编辑器状态
    │   └── uiStore.ts                    # UI 偏好
    ├── hooks/
    │   ├── useProject.ts                 # 项目 hook (需 react-query 重构)
    │   ├── useChapter.ts                 # 章节 hook
    │   ├── useCharacter.ts              # 角色 hook
    │   ├── useOutline.ts                # 大纲 hook
    │   ├── useAiEdit.ts                 # AI 编辑 hook
    │   ├── useAsyncTask.ts              # 异步任务 hook
    │   ├── useAutoSave.ts               # 自动保存 hook
    │   ├── useConfirm.ts                # 确认对话框 hook
    │   ├── useDebounce.ts               # 防抖 hook
    │   ├── useHealthCheck.ts            # 健康检查 hook
    │   ├── useQualityAnalysis.ts        # 质量分析 hook
    │   └── useVersionHistory.ts         # 版本历史 hook
    ├── components/
    │   ├── ui/                           # shadcn/ui 基础组件 (19个)
    │   ├── editor/
    │   │   └── NovelEditor.tsx           # TipTap 编辑器
    │   ├── layout/
    │   │   ├── AppShell.tsx              # 应用外壳
    │   │   ├── Breadcrumb.tsx            # 面包屑
    │   │   ├── PageContainer.tsx         # 页面容器
    │   │   ├── Sidebar.tsx               # 侧边栏
    │   │   ├── StatusBar.tsx             # 状态栏
    │   │   └── TitleBar.tsx              # 标题栏
    │   └── shared/                       # 共享业务组件 (9个)
    ├── pages/
    │   ├── Home.tsx                      # 首页 (307行)
    │   ├── Project.tsx                   # 项目页 (330行)
    │   ├── Collect.tsx                   # 需求收集 (383行)
    │   ├── Characters.tsx               # 角色管理 (438行)
    │   ├── Interact.tsx                  # 角色交互 (341行)
    │   ├── Outline.tsx                   # 大纲管理 (399行)
    │   ├── Settings.tsx                  # 设置 (272行)
    │   └── Edit/
    │       ├── index.tsx                 # 编辑页入口 (162行)
    │       ├── MainEditor.tsx            # 主编辑器 (101行)
    │       ├── ChapterSidebar.tsx        # 章节侧边栏 (176行)
    │       ├── AiAssistantPanel.tsx      # AI 助手面板
    │       ├── AiToolsTab.tsx            # AI 工具标签页 (150行)
    │       ├── EditorToolbar.tsx         # 编辑器工具栏 (176行)
    │       └── VersionHistoryTab.tsx     # 版本历史标签页
    ├── types/                            # TypeScript 类型定义
    ├── constants/                        # 常量配置
    └── lib/
        └── utils.ts                      # cn() 等工具函数
```

### B. 后端 API 对接状态

| API 模块 | 端点数 | 前端对接状态 | 重构后状态 |
|---------|--------|------------|-----------|
| 项目 CRUD | 5 | 完成 | react-query 重构 |
| 角色 CRUD | 5 | 完成 | react-query 重构 |
| 章节 CRUD | 5 | 完成 | react-query 重构 |
| 大纲 CRUD | 5 | 完成 | react-query 重构 |
| AI 内容生成 | 3 | 完成 | 添加 SSE |
| AI 编辑 | 1 | 完成 | 保持 |
| 质量分析 | 1 | 完成 | 保持 |
| 版本历史 | 3 | 完成 | 添加 diff |
| 世界观生成 | 2 | 完成 | 保持 |
| 角色生成 | 2 | 完成 | 保持 |
| 角色对话 | 1 | 完成 | 增强多轮 |
| 异步任务 | 2 | 完成 | react-query polling |
| 导出 | 3 | 完成 | 保持 |
| 健康检查 | 2 | 完成 | 保持 |
| **总计** | **~39** | | |

---

> **文档结束** -- 本计划基于 2026-05-07 代码库现状分析编写，实施过程中应根据实际情况灵活调整。
