# Frontend Comprehensive Refactoring Plan

## 1. Current State Assessment

### 1.1 Architecture Overview

| Metric | Value |
|--------|-------|
| Total source files | 12 |
| Total lines of code | ~2,081 |
| Page components | 6 (Home, Project, Collect, Edit, Interact, Characters) |
| Shared utilities | 0 |
| Shared types | 0 |
| Custom hooks | 0 |
| API client | 1 (unused - pages use raw `fetch`) |
| State store | 1 (unused - pages use local `useState`) |

### 1.2 Critical Issues Identified

| # | Issue | Severity | Files Affected |
|---|-------|----------|----------------|
| 1 | **Interact.tsx calls non-existent endpoint** `POST /api/v1/content/integrate` | P0-Critical | Interact.tsx |
| 2 | **Collect.tsx doesn't load existing project data** on mount | P0-Critical | Collect.tsx |
| 3 | **API client (client.ts) is dead code** - all pages bypass it with raw `fetch()` | P1-High | All pages |
| 4 | **Zustand store (projectStore.ts) is dead code** - no page imports it | P1-High | All pages |
| 5 | **Edit.tsx is 487 lines monolith** with 12 useState variables | P1-High | Edit.tsx |
| 6 | **Status/genre label maps duplicated** across Home.tsx, Project.tsx | P2-Medium | Home.tsx, Project.tsx |
| 7 | **TypeScript interfaces duplicated** - `Project`, `Character` re-declared in multiple files | P2-Medium | Home.tsx, Project.tsx, Characters.tsx, projectStore.ts |
| 8 | **No code splitting** - all pages loaded eagerly via static imports | P2-Medium | App.tsx |
| 9 | **No responsive design** - fixed widths, no mobile breakpoints | P2-Medium | All pages |
| 10 | **Novel generation is synchronous** - 5-15min blocking call with no progress | P2-Medium | Project.tsx |
| 11 | **No error boundaries** - any render crash kills the entire app | P2-Medium | App.tsx |
| 12 | **Collect.tsx form fields don't match backend `ProjectUpdate` model** | P1-High | Collect.tsx |
| 13 | **No auto-save** in editor - user must manually click save | P2-Medium | Edit.tsx |
| 14 | **No loading skeletons** - blank screens during data fetch | P3-Low | All pages |

### 1.3 Backend API Coverage Gap

The backend exposes **36 endpoints**, but the frontend only uses **18**. Key unused endpoints:

| Unused Endpoint | Purpose | Frontend Gap |
|-----------------|---------|--------------|
| `POST /worldbuilding/generate-async` | Async world generation with progress | Still using sync endpoint |
| `POST /characters/generate-async` | Async character generation with progress | Still using sync endpoint |
| `GET /tasks/{task_id}` | Poll async task progress | No polling UI |
| `GET /tasks` | List all tasks | No task dashboard |
| `POST /content/generate-outline` | Generate chapter outline | No outline UI |
| `GET /health/minimax` | AI service health | No health indicator |
| `GET /projects/{id}` | Get single project | Project.tsx loads full list |
| `GET /characters/{id}` | Get single character | Characters.tsx loads full list |
| `DELETE /chapters/{id}` | Delete chapter | No delete button in Edit.tsx |

### 1.4 Competitor UI Design Patterns to Incorporate

| Pattern | Source Competitor | Current Gap | Implementation |
|---------|------------------|-------------|----------------|
| **Step-by-step wizard** for novel creation | Sudowrite Story Bible, NovelForge workflow | Collect.tsx is a flat form | Restructure as multi-step wizard |
| **Real-time progress with percentage** for AI tasks | Morpheus, webnovel-writer dashboard | Project.tsx shows spinner only | Implement async task polling with progress bar |
| **Dashboard with stats cards** | webnovel-writer, novel-forge Streamlit | Project.tsx has basic stats | Enrich with charts and visual indicators |
| **Card-based knowledge management** | NovelForge card system | Characters.tsx is a flat list | Restructure as visual character cards |
| **Inline AI suggestions** | Sudowrite, NovelAI | Edit.tsx AI tools are modal/sidebar | Add inline suggestion capability |
| **Keyboard shortcuts** | Standard editor pattern | None exist | Add editor keyboard shortcuts |
| **Breadcrumb navigation** | Standard web app pattern | Only Header title exists | Add breadcrumb for page context |
| **Dark/light theme toggle** | Morpheus, most modern apps | No theme support | Add theme switching |

---

## 2. Refactoring Plan

### Phase 1: Foundation & Critical Fixes (P0)

#### Step 1.1: Create shared type definitions

**New file:** `frontend/src/types/index.ts`

Extract all shared TypeScript interfaces into a single types file:

```typescript
// From backend ProjectResponse/ProjectCreate/ProjectUpdate
export interface Project { id: number; name: string; genre: string | null; theme: string | null; description: string | null; world_setting: Record<string, any>; initial_concept: string | null; status: string; created_at: string; updated_at: string; }
export interface ProjectCreate { name: string; genre?: string; theme?: string; description?: string; world_setting?: Record<string, any>; initial_concept?: string; }
export interface ProjectUpdate { name?: string; genre?: string; theme?: string; description?: string; world_setting?: Record<string, any>; initial_concept?: string; status?: string; }

// From backend CharacterResponse/CharacterCreate/CharacterUpdate
export interface Character { id: number; project_id: number; name: string; role: string | null; basic_info: Record<string, any>; personality: Record<string, any>; background: string | null; motivation: string | null; speech_style: string | null; created_at: string; updated_at: string; }
export interface CharacterCreate { name: string; role?: string; basic_info?: Record<string, any>; personality?: Record<string, any>; background?: string; motivation?: string; speech_style?: string; }
export interface CharacterUpdate extends Partial<CharacterCreate> {}

// From backend ChapterResponse/ChapterCreate/ChapterUpdate
export interface Chapter { id: number; project_id: number; title: string; summary: string | null; outline: Record<string, any>; content: string | null; order: number; word_count: number; status: string; }
export interface ChapterCreate { project_id: number; title: string; summary?: string; outline?: Record<string, any>; }
export interface ChapterUpdate { title?: string; summary?: string; outline?: Record<string, any>; content?: string; word_count?: number; status?: string; }

// Version history
export interface ChapterVersion { id: number; chapter_id: number; version_number: number; title: string; content: string; word_count: number; created_at: string | null; }
export interface VersionListResponse { chapter_id: number; current_title: string; current_word_count: number; versions: Array<{ id: number; version_number: number; title: string; word_count: number; created_at: string | null; }>; total_versions: number; }

// Quality metrics
export interface QualityMetrics { quality_score: number; rating: string; ttr: number; avg_sentence_length: number; dialogue_ratio: number; paragraph_count: number; issues: string[]; }

// Async task
export interface AsyncTask { task_id: string; type: string; status: 'pending' | 'running' | 'completed' | 'failed'; progress: number; result: Record<string, any> | null; error: string | null; created_at: number; started_at: number | null; completed_at: number | null; }

// API response wrappers
export interface ApiResponse<T> { status: string; [key: string]: any; }
export interface PaginatedResponse<T> { items: T[]; total: number; }
```

#### Step 1.2: Create shared constants

**New file:** `frontend/src/constants/index.ts`

Extract duplicated status/genre maps and add new constants:

```typescript
export const STATUS_MAP: Record<string, { color: string; text: string }> = { active: { color: 'green', text: '进行中' }, completed: { color: 'blue', text: '已完成' }, draft: { color: 'orange', text: '草稿' }, paused: { color: 'default', text: '已暂停' }, };

export const GENRE_MAP: Record<string, string> = { fantasy: '奇幻', scifi: '科幻', romance: '言情', mystery: '悬疑', adventure: '冒险', historical: '历史', urban: '都市', wuxia: '武侠', xianxia: '仙侠', horror: '恐怖', };

export const GENRE_OPTIONS = Object.entries(GENRE_MAP).map(([value, label]) => ({ value, label }));

export const ROLE_OPTIONS = [ { value: 'protagonist', label: '主角', color: 'blue' }, { value: 'supporting', label: '配角', color: 'green' }, { value: 'antagonist', label: '反派', color: 'red' }, { value: 'mentor', label: '导师', color: 'purple' }, { value: 'ally', label: '盟友', color: 'cyan' }, ];

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
```

#### Step 1.3: Rewrite API client with typed functions

**Rewrite:** `frontend/src/api/client.ts`

Replace the current unused Axios client with a typed fetch-based client that matches all 36 backend endpoints:

- `api<T>(path, options)` - base fetch wrapper with error handling, timeout, and typed response
- `projectAPI` - CRUD matching endpoints 1-5
- `characterAPI` - CRUD matching endpoints 6-10
- `chapterAPI` - CRUD matching endpoints 11-15
- `contentAPI` - generate, generate-outline, generate-novel, ai-edit, quality (endpoints 16-19, 23)
- `versionAPI` - list, get, restore (endpoints 20-22)
- `worldbuildingAPI` - generate sync/async (endpoints 24-25)
- `characterGenAPI` - generate sync/async (endpoint 26-27)
- `interactAPI` - character-dialogue (endpoint 28)
- `taskAPI` - get, list (endpoints 29-30)
- `exportAPI` - txt, docx, markdown (endpoints 32-34)
- `healthAPI` - minimax health (endpoint 31)

Every function uses the shared types from `types/index.ts` for request/response typing.

#### Step 1.4: Fix Interact.tsx broken endpoint

**Edit:** `frontend/src/pages/Interact.tsx`

- Remove the call to non-existent `POST /api/v1/content/integrate`
- Replace with a client-side integration flow: take dialogue text and allow user to copy it or save it as a chapter via `POST /api/v1/chapters`
- Add a "Save as Chapter" button that creates a new chapter with the dialogue content

#### Step 1.5: Fix Collect.tsx data loading and field alignment

**Edit:** `frontend/src/pages/Collect.tsx`

- Add `useEffect` to load existing project data via `GET /api/v1/projects/{id}` on mount
- Populate form fields with `form.setFieldsValue()` using the loaded data
- Align form field names with backend `ProjectUpdate` model:
  - Keep: `genre`, `theme`, `description`, `world_setting` (as `initial_concept` maps to story concept)
  - Map `storyConcept` → `initial_concept`
  - Map `storyContext` → `description` (or add proper field)
  - Map `coreConflict` → `theme` (or add proper field)
- Ensure the save button sends a properly typed `ProjectUpdate` payload

#### Step 1.6: Add error boundary

**Edit:** `frontend/src/App.tsx`

- Add a React Error Boundary wrapper around the Router
- Display a user-friendly error page with a "Reload" button on crash
- Use Ant Design `Result` component for the error display

---

### Phase 2: Component Architecture & State Management (P1)

#### Step 2.1: Decompose Edit.tsx into sub-components

**New directory:** `frontend/src/components/editor/`

Split the 487-line Edit.tsx into focused sub-components:

| Component | File | Responsibility |
|-----------|------|----------------|
| `EditorHeader` | `EditorHeader.tsx` | Chapter selector dropdown, save/create buttons, word count display |
| `EditorToolbar` | `EditorToolbar.tsx` | Edit/preview toggle, AI tools dropdown, export dropdown |
| `EditorContent` | `EditorContent.tsx` | TextArea editor + preview renderer |
| `VersionHistory` | `VersionHistory.tsx` | Version list modal, version detail, restore button |
| `QualityPanel` | `QualityPanel.tsx` | Quality score circle chart, metrics list, issues |
| `EditorSidebar` | `EditorSidebar.tsx` | Statistics panel (word count, chapter count, version count) |

The main `Edit.tsx` becomes a layout orchestrator (~80-100 lines) that composes these sub-components and manages shared state via props.

#### Step 2.2: Decompose other monolithic pages

**New directory:** `frontend/src/components/`

| Component | File | Extracted From | Purpose |
|-----------|------|----------------|---------|
| `ProjectCard` | `ProjectCard.tsx` | Home.tsx | Project card with status, genre, actions |
| `StatsDashboard` | `StatsDashboard.tsx` | Project.tsx | Statistics cards (word count, chapters, status) |
| `ChapterList` | `ChapterList.tsx` | Project.tsx | Sortable chapter list with word counts |
| `WorkflowSteps` | `WorkflowSteps.tsx` | Project.tsx | Step-by-step workflow navigation |
| `CharacterCard` | `CharacterCard.tsx` | Characters.tsx | Visual character card with avatar, role, traits |
| `CharacterForm` | `CharacterForm.tsx` | Characters.tsx | Character create/edit form |
| `DialogueHistory` | `DialogueHistory.tsx` | Interact.tsx | Dialogue message list with character avatars |
| `TaskProgress` | `TaskProgress.tsx` | New | Reusable async task progress bar with polling |
| `Breadcrumb` | `Breadcrumb.tsx` | New | App-wide breadcrumb navigation |
| `AppHeader` | `AppHeader.tsx` | App.tsx | Header with breadcrumb, theme toggle, health indicator |

#### Step 2.3: Activate Zustand store with proper architecture

**Rewrite:** `frontend/src/stores/projectStore.ts`

Restructure the store to actually serve as the data layer:

```
stores/
  projectStore.ts    - Project list, current project, CRUD operations
  editorStore.ts     - Editor state: current chapter, content, dirty flag, versions
  uiStore.ts         - UI state: theme, sidebar collapsed, active modals
```

Key principles:
- Each store calls the typed API client functions
- Stores handle loading/error states internally
- Pages use store hooks instead of local `useState` for shared data
- Project list loaded once and cached in store
- Editor state persisted to localStorage for recovery

#### Step 2.4: Create custom hooks

**New directory:** `frontend/src/hooks/`

| Hook | File | Purpose |
|------|------|---------|
| `usePollingTask` | `usePollingTask.ts` | Poll `GET /tasks/{id}` at interval until completed/failed, return progress |
| `useAutoSave` | `useAutoSave.ts` | Debounced auto-save for editor content (5s idle → save) |
| `useProjects` | `useProjects.ts` | Load and cache project list from store |
| `useChapters` | `useChapters.ts` | Load chapter list for a project |
| `useCharacters` | `useCharacters.ts` | Load character list for a project |
| `useAsyncTask` | `useAsyncTask.ts` | Submit async task, get task_id, start polling, return result |

---

### Phase 3: Async Task System & UX Enhancement (P1)

#### Step 3.1: Implement async task polling for AI generation

**New file:** `frontend/src/hooks/usePollingTask.ts`

```
Hook behavior:
1. Accept task_id (or null)
2. When task_id is set, poll GET /tasks/{task_id} every 2 seconds
3. Return: { status, progress, result, error, isPolling }
4. Stop polling when status is 'completed' or 'failed'
5. Clean up interval on unmount
```

#### Step 3.2: Create TaskProgress component

**New file:** `frontend/src/components/TaskProgress.tsx`

- Ant Design `Progress` bar showing percentage
- Status text: "排队中..." / "生成中 (45%)..." / "已完成" / "失败"
- Cancel button (optional)
- Uses `usePollingTask` hook

#### Step 3.3: Convert Project.tsx novel generation to async

**Edit:** `frontend/src/pages/Project.tsx`

- Replace synchronous `POST /content/generate-novel` flow
- New flow: click "一键生成" → call `POST /content/generate-novel` (still sync on backend, wrap in UI feedback) OR switch to a two-step: generate-outline first (async), then generate chapters sequentially
- Show TaskProgress during generation
- Disable page navigation during generation
- Show success notification with chapter stats on completion

#### Step 3.4: Convert Collect.tsx AI generation to async

**Edit:** `frontend/src/pages/Collect.tsx`

- World building: switch from `POST /worldbuilding/generate` to `POST /worldbuilding/generate-async`
- Character generation: switch from `POST /characters/generate` to `POST /characters/generate-async`
- Show TaskProgress inline next to each generate button
- Populate form fields from async task result on completion

#### Step 3.5: Add editor auto-save

**Edit:** `frontend/src/components/editor/EditorContent.tsx`

- Implement `useAutoSave` hook: 5-second debounce after last keystroke
- Show save indicator: "已保存" / "保存中..." / "未保存"
- Save via `PUT /chapters/{id}` with only `content` and `word_count` fields
- Version snapshot only created on explicit save (not auto-save) to avoid version spam

#### Step 3.6: Add keyboard shortcuts to editor

**Edit:** `frontend/src/components/editor/EditorContent.tsx`

- `Ctrl+S` / `Cmd+S` → Save chapter
- `Ctrl+Shift+P` → Preview mode toggle
- `Ctrl+Shift+V` → Version history modal
- `Ctrl+Shift+Q` → Quality analysis

---

### Phase 4: UI Consistency & Responsive Design (P2)

#### Step 4.1: Add breadcrumb navigation

**New file:** `frontend/src/components/Breadcrumb.tsx`

Route-based breadcrumb:
- `/` → "首页"
- `/project/:id` → "首页 > 项目名称"
- `/project/:id/collect` → "首页 > 项目名称 > 需求收集"
- `/project/:id/characters` → "首页 > 项目名称 > 角色管理"
- `/project/:id/interact` → "首页 > 项目名称 > 角色交互"
- `/project/:id/edit` → "首页 > 项目名称 > 内容编辑"

Integrate into AppHeader.

#### Step 4.2: Add responsive layout system

**Edit:** `frontend/src/App.tsx` and all page components

- Use Ant Design `Grid.useBreakpoint()` for responsive detection
- Breakpoints: mobile (<576px), tablet (576-992px), desktop (>992px)
- Home.tsx: 1 column on mobile, 2 on tablet, 3 on desktop for project cards
- Edit.tsx: Sidebar collapses to bottom drawer on mobile; toolbar becomes horizontal scroll
- Characters.tsx: Stacked layout on mobile (form above list)
- Collect.tsx: Single column on mobile, two columns on desktop
- Interact.tsx: Full-width dialogue area on mobile

#### Step 4.3: Add loading states and skeletons

**Edit:** All page components

- Replace `Spin` wrappers with Ant Design `Skeleton` components
- Home.tsx: Card skeletons while loading project list
- Edit.tsx: Paragraph skeletons while loading chapter content
- Characters.tsx: Card skeletons while loading character list
- Project.tsx: Statistic + list skeletons while loading

#### Step 4.4: Enhance Characters.tsx with card-based layout

**Edit:** `frontend/src/pages/Characters.tsx`

- Replace flat `List` with visual character cards (inspired by NovelForge's card system)
- Each card shows: colored avatar, name, role tag, personality traits as tags, motivation excerpt
- Grid layout: 1 col mobile, 2 col tablet, 3 col desktop
- Click card to expand details in a drawer
- Drag-and-drop reordering (future enhancement placeholder)

#### Step 4.5: Enhance Home.tsx project cards

**Edit:** `frontend/src/pages/Home.tsx`

- Add genre icon/color to each card header
- Show progress indicator (chapters completed / total)
- Add "last edited" relative time
- Hover actions: quick edit, delete, duplicate
- Empty state illustration when no projects exist

#### Step 4.6: Add dark/light theme support

**New file:** `frontend/src/stores/uiStore.ts`

- Store theme preference in localStorage
- Use Ant Design `ConfigProvider` with `theme.darkAlgorithm` / `theme.defaultAlgorithm`
- Add theme toggle button in AppHeader
- Persist choice across sessions

---

### Phase 5: Performance Optimization (P2)

#### Step 5.1: Add code splitting with React.lazy

**Edit:** `frontend/src/App.tsx`

```typescript
const Home = React.lazy(() => import('./pages/Home'));
const Project = React.lazy(() => import('./pages/Project'));
const Collect = React.lazy(() => import('./pages/Collect'));
const Characters = React.lazy(() => import('./pages/Characters'));
const Interact = React.lazy(() => import('./pages/Interact'));
const Edit = React.lazy(() => import('./pages/Edit'));
```

Wrap routes with `<Suspense fallback={<PageSkeleton />}>`.

#### Step 5.2: Add API response caching

**Edit:** `frontend/src/api/client.ts`

- Implement simple in-memory cache with TTL (5 minutes for GET requests)
- Cache key: method + URL + serialized params
- Invalidate on mutations (POST/PUT/DELETE)
- Use for project list, character list, chapter list

#### Step 5.3: Optimize editor performance

**Edit:** `frontend/src/components/editor/EditorContent.tsx`

- Use `React.memo` for the preview component
- Debounce word count calculation
- Use `useMemo` for quality metrics display calculations
- Lazy-load the quality analysis chart (only render when panel is open)

---

### Phase 6: Final Integration & Polish (P2)

#### Step 6.1: Wire up all unused backend endpoints

Ensure every backend endpoint is accessible from the UI:

| Endpoint | UI Location | Implementation |
|----------|-------------|----------------|
| `GET /projects/{id}` | Project page | Replace full list fetch with single project fetch |
| `POST /content/generate-outline` | Project page | Add "Generate Outline" button before novel generation |
| `DELETE /chapters/{id}` | Edit page | Add delete chapter button with confirmation |
| `GET /characters/{id}` | Characters page | Use for edit modal instead of filtering list |
| `GET /tasks` | Dashboard | Add task history section to Home page |
| `GET /health/minimax` | Header | Show AI service status indicator in AppHeader |

#### Step 6.2: Add chapter outline generation workflow

**Edit:** `frontend/src/pages/Project.tsx`

- Add "Generate Outline" step between Collect and Generate Novel
- Call `POST /content/generate-outline` and display the outline
- Allow user to edit the outline before proceeding to full generation
- Pass outline data to `generate-novel` call

#### Step 6.3: Add delete chapter functionality

**Edit:** `frontend/src/components/editor/EditorHeader.tsx`

- Add "Delete Chapter" button in the chapter dropdown area
- Confirm via Modal.confirm
- Call `DELETE /chapters/{id}`
- Navigate to next available chapter or show empty state

#### Step 6.4: Add AI health indicator

**Edit:** `frontend/src/components/AppHeader.tsx`

- Poll `GET /health/minimax` on app load
- Show green/red dot indicator next to the header title
- Tooltip shows AI service status details
- Re-check every 60 seconds

---

## 3. File Change Summary

### New Files (14)

| File | Purpose |
|------|---------|
| `src/types/index.ts` | Shared TypeScript interfaces |
| `src/constants/index.ts` | Shared constants (status maps, genre options) |
| `src/hooks/usePollingTask.ts` | Async task polling hook |
| `src/hooks/useAutoSave.ts` | Editor auto-save hook |
| `src/hooks/useProjects.ts` | Project data hook |
| `src/hooks/useChapters.ts` | Chapter data hook |
| `src/hooks/useCharacters.ts` | Character data hook |
| `src/hooks/useAsyncTask.ts` | Async task submission hook |
| `src/components/TaskProgress.tsx` | Reusable progress bar component |
| `src/components/Breadcrumb.tsx` | Breadcrumb navigation |
| `src/components/AppHeader.tsx` | Header with breadcrumb + theme toggle + health |
| `src/components/editor/EditorHeader.tsx` | Chapter selector + save/create |
| `src/components/editor/EditorToolbar.tsx` | AI tools + export + preview toggle |
| `src/components/editor/EditorContent.tsx` | TextArea + preview renderer |

### Files to Rewrite (3)

| File | Reason |
|------|--------|
| `src/api/client.ts` | Replace unused Axios client with typed fetch client covering all 36 endpoints |
| `src/stores/projectStore.ts` | Restructure as active data layer with API integration |
| `src/pages/Edit.tsx` | Decompose from 487-line monolith to ~100-line orchestrator |

### Files to Significantly Modify (5)

| File | Changes |
|------|---------|
| `src/App.tsx` | Error boundary, React.lazy, Suspense, theme ConfigProvider, new AppHeader |
| `src/pages/Interact.tsx` | Fix broken integrate endpoint, add "Save as Chapter" |
| `src/pages/Collect.tsx` | Load existing data, align form fields with backend model, async generation |
| `src/pages/Project.tsx` | Async generation with progress, outline generation step, breadcrumb |
| `src/pages/Characters.tsx` | Card-based layout, responsive grid, extract sub-components |

### Files to Modify (3)

| File | Changes |
|------|---------|
| `src/pages/Home.tsx` | Skeleton loading, enhanced cards, responsive grid |
| `src/index.css` | Theme variables, responsive breakpoints |
| `src/stores/` (new files) | `editorStore.ts`, `uiStore.ts` |

---

## 4. Implementation Order

The implementation should follow this strict sequence to avoid breaking changes:

```
Phase 1 (Foundation)
  1.1 types/index.ts          → No dependencies
  1.2 constants/index.ts      → Depends on types
  1.3 api/client.ts rewrite   → Depends on types, constants
  1.4 Fix Interact.tsx        → Depends on new api/client.ts
  1.5 Fix Collect.tsx         → Depends on new api/client.ts
  1.6 Error boundary          → No dependencies

Phase 2 (Architecture)
  2.1 Edit.tsx decomposition  → Depends on Phase 1
  2.2 Other decompositions    → Depends on 2.1 pattern
  2.3 Store activation        → Depends on api/client.ts
  2.4 Custom hooks            → Depends on stores + api/client.ts

Phase 3 (Async & UX)
  3.1 usePollingTask hook     → Depends on api/client.ts
  3.2 TaskProgress component  → Depends on 3.1
  3.3 Project.tsx async       → Depends on 3.1, 3.2
  3.4 Collect.tsx async       → Depends on 3.1, 3.2
  3.5 Editor auto-save        → Depends on 2.1 decomposition
  3.6 Keyboard shortcuts      → Depends on 2.1 decomposition

Phase 4 (UI & Responsive)
  4.1 Breadcrumb              → Depends on App.tsx changes
  4.2 Responsive layout       → All pages
  4.3 Loading skeletons       → All pages
  4.4 Character cards         → Characters.tsx
  4.5 Project cards           → Home.tsx
  4.6 Theme support           → Depends on uiStore

Phase 5 (Performance)
  5.1 Code splitting          → App.tsx
  5.2 API caching             → api/client.ts
  5.3 Editor optimization     → Editor components

Phase 6 (Integration)
  6.1 Wire unused endpoints   → All pages
  6.2 Outline workflow        → Project.tsx
  6.3 Delete chapter          → Edit.tsx
  6.4 AI health indicator     → AppHeader
```

---

## 5. Expected Outcomes

| Metric | Before | After |
|--------|--------|-------|
| Backend API coverage | 18/36 (50%) | 34/36 (94%) |
| Shared type definitions | 0 | ~20 interfaces |
| Duplicated code locations | 6+ | 0 |
| Largest component | Edit.tsx (487 lines) | ~100 lines (orchestrator) |
| Code splitting | None | All 6 pages lazy-loaded |
| Responsive breakpoints | 0 | 3 (mobile/tablet/desktop) |
| Broken features | 2 (Interact, Collect) | 0 |
| Dead code files | 2 (client.ts, projectStore.ts) | 0 (rewritten and active) |
| Loading UX | Spin spinner only | Skeleton screens + progress bars |
| Error handling | Console.log only | Error boundary + user notifications |
| Async task visibility | None | Real-time progress with percentage |
