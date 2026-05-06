# AI Novel Creator - Frontend Deep Analysis Report

**Analysis Date**: 2026-05-06
**Analyzer**: frontend-analyzer
**Project Path**: `frontend/`
**Version**: 0.2.0

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [File-by-File Analysis](#2-file-by-file-analysis)
3. [API Interface Catalog](#3-api-interface-catalog)
4. [Style Analysis](#4-style-analysis)
5. [Code Quality Issues](#5-code-quality-issues)
6. [Componentization Opportunities](#6-componentization-opportunities)
7. [Backend API Alignment Check](#7-backend-api-alignment-check)

---

## 1. Project Overview

### Tech Stack
| Category | Technology | Version |
|----------|-----------|---------|
| Framework | React | ^18.2.0 |
| Routing | react-router-dom | ^6.14.0 |
| UI Library | Ant Design | ^5.7.0 |
| State Management | Zustand | ^4.4.0 |
| Build Tool | Vite | ^4.4.5 |
| Language | TypeScript | ^5.0.2 |

### File Structure
```
frontend/
  index.html (13 lines)
  package.json (34 lines)
  vite.config.ts (15 lines)
  tsconfig.json (21 lines)
  public/              -- EMPTY (missing vite.svg)
  src/
    main.tsx (10 lines)
    App.tsx (176 lines)
    index.css (33 lines)
    api/
      client.ts (271 lines)
    constants/
      index.ts (52 lines)
    stores/
      projectStore.ts (102 lines)
    types/
      index.ts (216 lines)
    components/        -- EMPTY (no reusable components)
    pages/
      Home.tsx (223 lines)
      Project.tsx (348 lines)
      Collect.tsx (269 lines)
      Characters.tsx (330 lines)
      Interact.tsx (298 lines)
      Edit.tsx (605 lines)
```

**Total Source Lines**: ~2,578 lines of frontend code (excluding config/package files)

---

## 2. File-by-File Analysis

### 2.1 `index.html` (13 lines)
- **Role**: HTML entry point
- **Lang**: `zh-CN` (Chinese)
- **Title**: "多Agent协作小说创作平台"
- **Notes**: References `/vite.svg` as favicon, but `public/` directory is empty - this will 404 in production

### 2.2 `main.tsx` (10 lines)
- **Role**: React entry point, mounts `<App />` into `#root`
- **Uses**: `React.StrictMode`
- **Notes**: Minimal, clean

### 2.3 `App.tsx` (176 lines)

**Components Defined**:
| Component | Type | Purpose |
|-----------|------|---------|
| `PageSkeleton` | FC | Loading skeleton for lazy-loaded pages |
| `ErrorBoundary` | Class Component | Catches render errors, shows Result page |
| `AppBreadcrumb` | FC | Navigation breadcrumb (Home > Project > Sub-page) |
| `AppHeader` | FC | Top header with title, AI health badge, new project button |
| `NotFound` | FC | 404 page |
| `App` | FC | Root layout with router |

**Routing Structure**:
| Path | Component | Purpose |
|------|-----------|---------|
| `/` | Home | Project list |
| `/project/:id` | Project | Project dashboard |
| `/project/:id/collect` | Collect | Requirements collection |
| `/project/:id/characters` | Characters | Character management |
| `/project/:id/interact` | Interact | Character dialogue |
| `/project/:id/edit` | Edit | Content editor |

**State in AppHeader**:
- `aiHealthy: boolean | null` - AI service health status, polled every 60s via `healthAPI.minimax()`

**Key Patterns**:
- Code splitting via `React.lazy()` for all page components
- `ErrorBoundary` wraps the entire app
- Uses `window.location` directly in `AppBreadcrumb` instead of React Router's hooks (anti-pattern)

### 2.4 `index.css` (33 lines)
- **Role**: Global CSS reset + minimal styles
- **Approach**: Plain CSS, no CSS modules or preprocessor
- **Defines**: `.layout` (min-height), `.trigger` (sidebar toggle, unused)
- **Notes**: Very sparse - relies heavily on Ant Design inline styles

### 2.5 `api/client.ts` (271 lines)

**Core Infrastructure**:
- **Base fetch wrapper**: `api<T>(path, options)` with:
  - GET response caching (5-minute TTL, in-memory `Map`)
  - 300-second timeout (5 minutes) via `AbortController`
  - Automatic `Content-Type: application/json` header
  - Custom `ApiError` class with `status`, `statusText`, `body`
  - Cache invalidation on mutations

**API Namespaces** (see Section 3 for full catalog):
- `projectAPI` - CRUD for projects
- `characterAPI` - CRUD for characters
- `chapterAPI` - CRUD for chapters
- `contentAPI` - AI content generation, editing, quality analysis
- `versionAPI` - Chapter version history
- `worldbuildingAPI` - World setting generation
- `characterGenAPI` - AI character generation
- `interactAPI` - Character dialogue
- `taskAPI` - Async task polling
- `exportAPI` - File export (returns URL strings)
- `healthAPI` - Health check

### 2.6 `constants/index.ts` (52 lines)

**Exports**:
| Constant | Type | Purpose |
|----------|------|---------|
| `STATUS_MAP` | `Record<string, {color, text}>` | Project status display mapping |
| `GENRE_MAP` | `Record<string, string>` | Genre key-to-Chinese label |
| `GENRE_OPTIONS` | `{value, label}[]` | Genre select options |
| `ROLE_OPTIONS` | `{value, label, color}[]` | Character role select options |
| `ROLE_MAP` | `Record<string, {label, color}>` | Role display mapping |
| `API_BASE_URL` | `string` | API base URL from env var |
| `PAGE_SIZES` | `{mobile, tablet, desktop}` | Responsive breakpoints (defined but unused) |
| `AUTOSAVE_DELAY` | `5000` | Autosave interval (defined but unused) |
| `TASK_POLL_INTERVAL` | `2000` | Task polling interval (defined but unused) |
| `HEALTH_CHECK_INTERVAL` | `60000` | Health check interval (hardcoded in App.tsx instead) |

### 2.7 `stores/projectStore.ts` (102 lines)

**Two Zustand Stores** (both use `persist` middleware):

#### `useUIStore`
- `theme: 'light' | 'dark'` - theme toggle (defined but never applied to Ant Design's ConfigProvider)
- `sidebarCollapsed: boolean` - sidebar state (no sidebar exists)

#### `useProjectStore`
- `projects: Project[]`
- `currentProject: Project | null`
- `characters: Character[]`
- `loading: boolean`, `error: string | null`
- Mutations: `addProject`, `updateProject`, `removeProject`, `addCharacter`, `updateCharacter`, `removeCharacter`

**Critical Issue**: The Zustand store is defined and persisted to localStorage, but **NO page component actually uses it**. All pages manage their own local state with `useState` and call the API directly. The store is completely dead code.

### 2.8 `types/index.ts` (216 lines)

**Interfaces Defined** (24 total):

| Interface | Purpose | Fields |
|-----------|---------|--------|
| `Project` | Project entity | id, name, genre, theme, description, world_setting, initial_concept, status, timestamps |
| `ProjectCreate` | Create payload | name (required), optional genre/theme/description/world_setting/initial_concept |
| `ProjectUpdate` | Update payload | All optional |
| `Character` | Character entity | id, project_id, name, role, basic_info, personality, background, motivation, speech_style, timestamps |
| `CharacterCreate` | Create payload | name (required), optional role/basic_info/personality/background/motivation/speech_style |
| `CharacterUpdate` | Update payload | `Partial<CharacterCreate>` |
| `Chapter` | Chapter entity | id, project_id, title, summary, outline, content, order, word_count, status |
| `ChapterCreate` | Create payload | project_id, title (required), optional summary/outline/content |
| `ChapterUpdate` | Update payload | All optional |
| `ChapterVersion` | Version entity | id, chapter_id, version_number, title, content, word_count, created_at |
| `VersionListItem` | Version list item | id, version_number, title, word_count, created_at |
| `VersionListResponse` | Version list response | chapter_id, current_title, current_word_count, versions[], total_versions |
| `QualityMetrics` | Quality analysis | quality_score, rating, ttr, avg_sentence_length, dialogue_ratio, paragraph_count, issues[] |
| `AsyncTask` | Background task | task_id, type, status, progress, result, error, timestamps |
| `ContentGenerateRequest` | Content gen request | project_id, chapter_outline?, characters?, style?, word_count? |
| `NovelGenerateRequest` | Novel gen request | project_id, target_word_count?, chapters_count?, style? |
| `AiEditRequest` | AI edit request | action (polish/check_consistency/expand/continue), content, project_id, style? |
| `WorldbuildingGenerateRequest` | World gen request | project_id, concept?, genre?, themes? |
| `CharacterGenerateRequest` | Char gen request | project_id, role?, story_context?, genre? |
| `CharacterDialogueRequest` | Dialogue request | project_id, character_id, situation, other_character_ids? |
| `ApiResponse<T>` | Generic response | status, [key: string]: T or string |
| `PaginatedResponse<T>` | Paginated list | items[], total |
| `TaskResponse` | Task creation response | task_id, status, message |
| `HealthResponse` | Health check | status, api_configured, message? |
| `NovelChapterResult` | Novel gen result | chapter_id, title, word_count, order, error? |
| `NovelGenerateResponse` | Novel gen response | status, project_id, total_word_count, chapters[], message |

**Issue**: `ApiResponse<T>` has an overly loose index signature `[key: string]: T | string`, which weakens type safety throughout the codebase.

### 2.9 `pages/Home.tsx` (223 lines)

**State**:
| State | Type | Purpose |
|-------|------|---------|
| `projects` | `Project[]` | All loaded projects |
| `loading` | `boolean` | Loading state |
| `searchText` | `string` | Search filter |
| `filterGenre` | `string \| undefined` | Genre filter |
| `filterStatus` | `string \| undefined` | Status filter |

**API Calls**:
- `projectAPI.list()` on mount
- `projectAPI.create({name: '新项目', genre: 'fantasy', theme: '冒险'})` for new project
- `projectAPI.delete(projectId)` for deletion

**Features**: Project listing with card grid, search/filter, create/delete, navigation to project detail

**Issues**:
- `createProject` hardcodes name/genre/theme values
- Uses `as unknown as React.MouseEvent` type casting (hack)
- Client-side filtering only (no server-side pagination)

### 2.10 `pages/Project.tsx` (348 lines)

**State**:
| State | Type | Purpose |
|-------|------|---------|
| `project` | `Project \| null` | Current project data |
| `chapters` | `Chapter[]` | Project chapters |
| `loading` | `boolean` | Loading state |
| `generating` | `boolean` | Novel generation in progress |
| `generatingOutline` | `boolean` | Outline generation in progress |
| `genProgress` | `number` | Fake progress percentage |

**API Calls**:
- `projectAPI.get(id)` on mount
- `chapterAPI.list(id)` on mount
- `contentAPI.generateOutline({project_id, target_word_count: 10000, chapters_count: 5})`
- `contentAPI.generateNovel({project_id, target_word_count: 10000, chapters_count: 5, style: '文学性强的小说风格'})`

**Issues**:
- `genProgress` is faked (hardcoded 10 -> 30 -> 100), not real progress
- Hardcoded `target_word_count: 10000` and `chapters_count: 5`
- Duplicate navigation buttons (top bar AND sidebar "创作流程" card)
- Status display repeated 3 times (`STATUS_MAP[project.status] || STATUS_MAP.active`)
- All chapter items navigate to the same edit page without passing chapter ID

### 2.11 `pages/Collect.tsx` (269 lines)

**State**:
| State | Type | Purpose |
|-------|------|---------|
| `loading` | `boolean` | Save loading |
| `generatingWorld` | `boolean` | World-building generation |
| `generatingCharacter` | `boolean` | Character generation |

**API Calls**:
- `projectAPI.get(id)` on mount (to populate form)
- `projectAPI.update(id, data)` on save
- `worldbuildingAPI.generate({project_id, concept, genre, themes})` for AI world generation
- `characterGenAPI.generate({project_id, role: '主角', story_context, genre})` for AI character generation

**Features**: Form-based requirements collection with AI-assisted world-building and character generation

**Issues**:
- `world_setting` is stored as JSON string in TextArea, with manual `JSON.stringify`/`JSON.parse` conversion
- Error message concatenates raw error object: `'保存失败: ' + error`
- `generateCharacter` hardcodes `role: '主角'`
- API response shape check: `data.world_setting` may not exist on `ApiResponse` type

### 2.12 `pages/Characters.tsx` (330 lines)

**State**:
| State | Type | Purpose |
|-------|------|---------|
| `characters` | `Character[]` | List of characters |
| `loading` | `boolean` | Loading state |
| `creating` | `boolean` | Creating character |
| `generating` | `boolean` | AI generating character |
| `editModal` | `boolean` | Edit modal visibility |
| `editingChar` | `Character \| null` | Character being edited |

**API Calls**:
- `characterAPI.list(projectId)` on mount
- `characterAPI.create(projectId, data)` for manual creation
- `characterAPI.update(projectId, charId, data)` for editing
- `characterAPI.delete(projectId, charId)` for deletion
- `characterGenAPI.generate({project_id, role: '主角', story_context: '奇幻冒险故事', genre: 'fantasy'})` for AI generation

**Issues**:
- AI generation hardcodes `story_context: '奇幻冒险故事'` and `genre: 'fantasy'` instead of using project data
- The form component is shared between create and edit modes but is duplicated in the JSX (inline form + modal form)
- `ROLE_OPTIONS` values are remapped to `opt.label` as the select value, losing the original key
- `as unknown as React.MouseEvent` type casting

### 2.13 `pages/Interact.tsx` (298 lines)

**State**:
| State | Type | Purpose |
|-------|------|---------|
| `characters` | `Character[]` | Available characters |
| `selectedCharacters` | `number[]` | Selected character IDs |
| `situation` | `string` | Scene description |
| `dialogueHistory` | `DialogueEntry[]` | Generated dialogue turns |
| `loading` | `boolean` | Loading characters |
| `generating` | `boolean` | Generating dialogue |
| `savingChapter` | `boolean` | Saving dialogue as chapter |

**API Calls**:
- `characterAPI.list(projectId)` on mount
- `interactAPI.characterDialogue({project_id, character_id, situation, other_character_ids})`
- `chapterAPI.create({project_id, title, content})` to save dialogue as chapter

**Features**: Multi-character dialogue simulation, save as chapter, copy to clipboard

**Issues**:
- Local `DialogueEntry` interface (not in types/)
- `getCharacterAvatar` is duplicated from Characters page (different color palette)
- `navigator.clipboard.writeText` may not work in all browsers (no fallback)
- API response `data.character_name` and `data.dialogue` are not typed

### 2.14 `pages/Edit.tsx` (605 lines) - **LARGEST FILE**

**State** (13 state variables):
| State | Type | Purpose |
|-------|------|---------|
| `content` | `string` | Current editor content |
| `originalContent` | `string` | Last saved content |
| `saving` | `boolean` | Saving state |
| `hasChanges` | `boolean` | Dirty flag |
| `chapters` | `Chapter[]` | Chapter list |
| `selectedChapterId` | `number \| null` | Active chapter |
| `viewMode` | `'edit' \| 'preview'` | Edit/preview toggle |
| `aiLoading` | `string \| null` | Which AI action is loading |
| `versions` | `VersionListItem[]` | Version history |
| `versionModalOpen` | `boolean` | Version modal visibility |
| `qualityData` | `QualityMetrics \| null` | Quality analysis results |
| `qualityLoading` | `boolean` | Quality analysis loading |

**API Calls**:
- `chapterAPI.list(projectId)` on mount
- `chapterAPI.get(chapterId)` on version restore
- `chapterAPI.create({project_id, title, content})` for new chapter
- `chapterAPI.update(chapterId, {content})` for saving
- `chapterAPI.delete(chapterId)` for deletion
- `versionAPI.list(chapterId)` for version history
- `versionAPI.restore(chapterId, versionId)` to restore version
- `contentAPI.aiEdit({action, content, project_id})` for AI editing
- `contentAPI.quality(content)` for quality analysis

**Features**: Full content editor with edit/preview modes, AI editing (polish/consistency/expand/continue), quality analysis, version history, export (TXT/DOCX/Markdown), Ctrl+S save shortcut

**Issues**:
- 605 lines in a single component - far too large
- No auto-save despite `AUTOSAVE_DELAY` being defined in constants
- No rich text editor (plain TextArea only)
- `qualityData.issues` typed as `any` in rendering
- Preview mode uses regex paragraph splitting (`content.split(/\n+/)`)
- `handleExport` uses `window.open()` which may be blocked by popup blockers
- 13 state variables - should be refactored into useReducer or multiple hooks

### 2.15 `package.json` (34 lines)

**Dependencies**:
| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.2.0 | UI framework |
| react-dom | ^18.2.0 | React DOM renderer |
| react-router-dom | ^6.14.0 | Client-side routing |
| antd | ^5.7.0 | UI component library |
| @ant-design/icons | ^5.2.6 | Icon library |
| zustand | ^4.4.0 | State management |

**Dev Dependencies**: TypeScript, ESLint, Prettier, Vite, related plugins

**Missing Dependencies** (commonly needed):
- No HTTP client library (uses raw `fetch`)
- No testing library (`@testing-library/react`, `vitest`)
- No CSS preprocessor (`sass`, `less`)

### 2.16 `vite.config.ts` (15 lines)

- Dev server on port 5173
- Proxy `/api` to `http://localhost:8000` (backend)
- React plugin enabled

### 2.17 `tsconfig.json` (21 lines)

- Target: ES2020
- Strict mode enabled
- `noUnusedLocals` and `noUnusedParameters` enabled (but violated by unused imports)

---

## 3. API Interface Catalog

### 3.1 Projects API

| Method | Endpoint | Request | Response | Notes |
|--------|----------|---------|----------|-------|
| GET | `/api/v1/projects?skip=0&limit=100` | Query: skip, limit | `PaginatedResponse<Project>` | Cached 5min |
| GET | `/api/v1/projects/{id}` | Path: id | `Project` | Cached 5min |
| POST | `/api/v1/projects` | Body: `ProjectCreate` | `Project` | No cache invalidation |
| PUT | `/api/v1/projects/{id}` | Body: `ProjectUpdate` | `Project` | Invalidates `/projects` cache |
| DELETE | `/api/v1/projects/{id}` | Path: id | `void` | Invalidates `/projects` cache |

**Issue**: `projectAPI.create` does NOT invalidate the cache, so the Home page won't show newly created projects without a manual reload.

### 3.2 Characters API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| GET | `/api/v1/projects/{projectId}/characters` | Path: projectId | `Character[]` |
| GET | `/api/v1/projects/{projectId}/characters/{characterId}` | Path: projectId, characterId | `Character` |
| POST | `/api/v1/projects/{projectId}/characters` | Body: `CharacterCreate` | `Character` |
| PUT | `/api/v1/projects/{projectId}/characters/{characterId}` | Body: `CharacterUpdate` | `Character` |
| DELETE | `/api/v1/projects/{projectId}/characters/{characterId}` | Path: both | `void` |

### 3.3 Chapters API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| GET | `/api/v1/projects/{projectId}/chapters` | Path: projectId | `Chapter[]` |
| GET | `/api/v1/chapters/{chapterId}` | Path: chapterId | `Chapter` |
| POST | `/api/v1/chapters` | Body: `ChapterCreate` | `Chapter` |
| PUT | `/api/v1/chapters/{chapterId}` | Body: `ChapterUpdate` | `Chapter` |
| DELETE | `/api/v1/chapters/{chapterId}` | Path: chapterId | `void` |

### 3.4 Content Generation API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| POST | `/api/v1/content/generate` | `ContentGenerateRequest` | `ApiResponse` |
| POST | `/api/v1/content/generate-outline` | `NovelGenerateRequest` | `ApiResponse` |
| POST | `/api/v1/content/generate-novel` | `NovelGenerateRequest` | `NovelGenerateResponse` |
| POST | `/api/v1/content/ai-edit` | `AiEditRequest` | `ApiResponse` |
| POST | `/api/v1/content/quality` | `{content: string}` | `{status, metrics: QualityMetrics}` |

### 3.5 Version API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| GET | `/api/v1/chapters/{chapterId}/versions` | Path: chapterId | `VersionListResponse` |
| GET | `/api/v1/chapters/{chapterId}/versions/{versionId}` | Path: both | `ChapterVersion` |
| POST | `/api/v1/chapters/{chapterId}/restore/{versionId}` | Path: both | `ApiResponse` |

### 3.6 Worldbuilding API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| POST | `/api/v1/worldbuilding/generate` | `WorldbuildingGenerateRequest` | `ApiResponse` |
| POST | `/api/v1/worldbuilding/generate-async` | `WorldbuildingGenerateRequest` | `TaskResponse` |

**Note**: `generateAsync` endpoint exists but is never called from the frontend.

### 3.7 Character Generation API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| POST | `/api/v1/characters/generate` | `CharacterGenerateRequest` | `ApiResponse` |
| POST | `/api/v1/characters/generate-async` | `CharacterGenerateRequest` | `TaskResponse` |

**Note**: `generateAsync` endpoint exists but is never called from the frontend.

### 3.8 Interaction API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| POST | `/api/v1/interact/character-dialogue` | `CharacterDialogueRequest` | `ApiResponse` |

**Issue**: Response shape (`character_name`, `dialogue`) is not typed - accessed via loose `ApiResponse`.

### 3.9 Task API

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| GET | `/api/v1/tasks/{taskId}` | Path: taskId | `AsyncTask` |
| GET | `/api/v1/tasks` | None | `{tasks: AsyncTask[]}` |

**Note**: Defined in client but never used by any page component. The async task polling infrastructure exists but is not integrated.

### 3.10 Export API

| Method | Endpoint | Returns |
|--------|----------|---------|
| GET | `/api/v1/export/project/{projectId}/txt` | URL string (direct download) |
| GET | `/api/v1/export/project/{projectId}/docx` | URL string (direct download) |
| GET | `/api/v1/export/project/{projectId}/markdown` | URL string (direct download) |

### 3.11 Health API

| Method | Endpoint | Response |
|--------|----------|---------|
| GET | `/api/v1/health/minimax` | `HealthResponse` |

### Error Handling Summary

- All API calls use a custom `ApiError` class with `status`, `statusText`, `body`
- Timeout: 300 seconds (5 minutes)
- Network errors are wrapped as `ApiError(0, 'Network Error', ...)`
- **No global error interceptor** - each page handles errors individually with `message.error()`
- **No retry logic**
- **No request deduplication** (only caching for GETs)
- **No authentication/token handling**

---

## 4. Style Analysis

### 4.1 CSS Approach
- **Primary**: Ant Design component library (v5)
- **Global CSS**: Minimal `index.css` (33 lines) - just a reset
- **Component Styling**: Almost entirely inline `style={{}}` props
- **No CSS Modules, no CSS-in-JS, no preprocessors**

### 4.2 Ant Design Usage Patterns
- Heavy usage of: `Card`, `Button`, `Row/Col`, `Space`, `Typography`, `Form`, `Modal`, `Tag`, `List`, `Select`, `Input`, `Divider`, `Skeleton`, `Progress`, `Statistic`, `Descriptions`, `Avatar`, `Dropdown`, `Tooltip`, `Badge`
- Layout: `Layout` (Header, Content, Footer) + `Row/Col` grid system
- All text is hardcoded in Chinese (no i18n)

### 4.3 Responsive Design
- **Grid breakpoints used**: `xs={24}`, `sm={12}`, `md={8/10/14/16}`, `lg={6/8/16/18}`
- `PAGE_SIZES` constant defined but **never used** for responsive behavior
- **No media queries** in CSS
- **No mobile-specific layouts** - responsive grid alone may not be sufficient
- The `Edit` page is essentially unusable on mobile (18/6 column split)

### 4.4 Theme
- `useUIStore` has theme toggle (light/dark) but **never applied to Ant Design's ConfigProvider**
- Dark mode is dead code
- No custom Ant Design theme configuration
- All colors are hardcoded inline or using Ant Design defaults

### 4.5 Style Issues
- Massive use of inline styles (anti-pattern for maintainability)
- Magic numbers everywhere (`padding: '20px 50px'`, `marginBottom: 16`, etc.)
- No design tokens or CSS custom properties
- No consistent spacing system
- Unused CSS classes (`.trigger` in index.css)

---

## 5. Code Quality Issues

### 5.1 Critical Issues

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| 1 | **Zustand store completely unused** | All pages | Dead code, misleading architecture |
| 2 | **No reusable components** | `components/` empty | All pages are monolithic |
| 3 | **Edit.tsx is 605 lines** | Edit.tsx | Unmaintainable single component |
| 4 | **No error boundary per page** | App.tsx | Any page error crashes entire app after boundary |
| 5 | **Cache not invalidated on create** | client.ts:122 | New projects won't appear without page reload |
| 6 | **No authentication** | client.ts | No auth headers, no login flow |

### 5.2 Architecture Issues

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| 7 | Each page re-fetches data independently | All pages | No shared state, redundant API calls |
| 8 | `ApiResponse<T>` too generic | types/index.ts:179 | Weak type safety for AI responses |
| 9 | Async task polling defined but never used | client.ts, constants | Infrastructure exists but not integrated |
| 10 | `AUTOSAVE_DELAY`, `PAGE_SIZES`, `TASK_POLL_INTERVAL` defined but never used | constants | Dead constants |
| 11 | `useUIStore` defined but never used | projectStore.ts | Dead store (theme, sidebar) |

### 5.3 Code Duplication

| Pattern | Locations | Description |
|---------|-----------|-------------|
| Status display | Home.tsx:200, Project.tsx:163, Project.tsx:245, Project.tsx:231 | `STATUS_MAP[project.status] \|\| STATUS_MAP.active` repeated 4+ times |
| Genre display | Home.tsx:208, Project.tsx:166, Project.tsx:249 | `GENRE_MAP[project.genre \|\| ''] \|\| project.genre` repeated 3+ times |
| "Back to project" button | Collect.tsx:145, Characters.tsx:153, Interact.tsx:168, Edit.tsx:304 | Identical back button pattern in all sub-pages |
| Loading skeleton | Home.tsx:151, Characters.tsx:217, Project.tsx:138 | Similar skeleton patterns |
| Character avatar color function | Characters.tsx:146, Interact.tsx:155 | Same logic, different color arrays |
| Delete confirmation modal | Home.tsx:70, Characters.tsx:115 | Same confirm pattern |
| Error message pattern | Throughout | `message.error('xxx失败')` repeated 30+ times |

### 5.4 Type Safety Issues

| Issue | Location | Description |
|-------|----------|-------------|
| `as unknown as React.MouseEvent` casting | Home.tsx:191, Characters.tsx:247 | Unsafe type assertions |
| `error: any` in catch | Characters.tsx:69 | Lost type information |
| String concatenation with error | Collect.tsx:77, Interact.tsx:101 | `'失败: ' + error` produces `[object Object]` |
| Untyped API responses | Interact.tsx:88-93 | `data.character_name`, `data.dialogue` not typed |
| `issues.map` with `any` | Edit.tsx:470 | `issue` typed as `any` |
| `action as any` | Edit.tsx:228 | AiEditRequest action type bypass |

### 5.5 Performance Issues

| Issue | Location | Impact |
|-------|----------|--------|
| No memoization on filtered lists | Home.tsx:92 | Re-filters on every render |
| All pages fetch on mount, no shared cache | All pages | Redundant API calls when navigating |
| 5-minute in-memory cache only | client.ts | Cache lost on page refresh, not shared across tabs |
| No virtualization for long chapter lists | Edit.tsx | Could be slow with many chapters |
| Health check every 60s even when tab is hidden | App.tsx:107 | Wastes resources |
| `window.location` used instead of React Router hooks | App.tsx:69 | Breadcrumb doesn't re-render on navigation properly |

### 5.6 Missing Features / Gaps

| Missing Feature | Expected Location |
|----------------|-------------------|
| Auto-save | Edit.tsx (constant defined but not used) |
| Dark mode implementation | App.tsx (store exists but not applied) |
| Rich text editor | Edit.tsx (plain TextArea only) |
| Unit/E2E tests | None anywhere |
| Loading states for all actions | Partial across pages |
| Keyboard shortcuts (beyond Ctrl+S) | Edit.tsx |
| Offline support / PWA | None |
| Accessibility (a11y) | Minimal |
| Form validation | Only Characters has required field validation |
| Pagination | Home.tsx loads all projects with limit=100 |
| File upload | No UI for importing content |
| Undo/redo | Edit.tsx has no undo/redo stack |

---

## 6. Componentization Opportunities

### 6.1 Recommended Extracted Components

| Component | Extracted From | Props | Purpose |
|-----------|---------------|-------|---------|
| **ProjectCard** | Home.tsx:171-216 | `project, onSelect, onDelete` | Project display card |
| **ProjectStatusTag** | Home.tsx, Project.tsx | `status` | Status tag with color mapping |
| **GenreTag** | Home.tsx, Project.tsx | `genre` | Genre display tag |
| **BackButton** | All sub-pages | `projectId` | "Return to project" navigation |
| **ConfirmDeleteModal** | Home.tsx, Characters.tsx | `onConfirm, entityName` | Reusable delete confirmation |
| **CharacterCard** | Characters.tsx:237-283 | `character, onEdit, onDelete` | Character display card |
| **CharacterForm** | Characters.tsx (inline + modal) | `form, mode` | Create/edit character form |
| **CharacterAvatar** | Characters.tsx, Interact.tsx | `name, size?` | Avatar with consistent color logic |
| **DialogueEntry** | Interact.tsx:271-288 | `entry` | Single dialogue turn display |
| **ChapterList** | Project.tsx:262-287 | `chapters, onSelect` | Chapter listing |
| **ChapterSelector** | Edit.tsx:307-319 | `chapters, selectedId, onChange` | Chapter dropdown |
| **QualityAnalysisPanel** | Edit.tsx:437-501 | `qualityData, loading, onAnalyze` | Quality metrics display |
| **AiToolbar** | Edit.tsx:503-538 | `loading, onAction` | AI editing buttons |
| **StatCard** | Project.tsx:218-236 | `title, value, suffix` | Statistic card |
| **LoadingSkeleton** | Multiple pages | `variant: 'card' \| 'list' \| 'page'` | Consistent loading state |
| **ErrorState** | Multiple pages | `message, onRetry?` | Error display |
| **EmptyState** | Multiple pages | `message, action?` | Empty content display |
| **WorkflowSteps** | Project.tsx:292-340 | `projectId` | Creation workflow navigation |

### 6.2 Recommended Custom Hooks

| Hook | Purpose | Used By |
|------|---------|---------|
| `useProject(projectId)` | Fetch and cache project data | Project, Collect, Edit |
| `useCharacters(projectId)` | Fetch and manage character list | Characters, Interact |
| `useChapters(projectId)` | Fetch and manage chapter list | Project, Edit |
| `useConfirmDelete()` | Reusable delete confirmation modal | Home, Characters, Edit |
| `useAsyncAction()` | Loading/error state wrapper for async operations | All pages |
| `useAutoSave(content, delay)` | Auto-save with debounce | Edit |
| `useTaskPolling(taskId)` | Poll async task status | (Future) for async generation |

### 6.3 Recommended Refactoring

1. **Edit.tsx** (605 lines) should be split into:
   - `Edit.tsx` (main container, ~200 lines)
   - `EditorToolbar.tsx` (~100 lines)
   - `ContentEditor.tsx` (~150 lines)
   - `ContentPreview.tsx` (~50 lines)
   - `VersionHistoryModal.tsx` (~50 lines)
   - `QualityAnalysisPanel.tsx` (~80 lines)
   - `AiToolbar.tsx` (~50 lines)
   - `EditorSidebar.tsx` (~100 lines)

2. **Project.tsx** (348 lines) should be split into:
   - `Project.tsx` (main container, ~100 lines)
   - `ProjectHeader.tsx` (~50 lines)
   - `ProjectStats.tsx` (~40 lines)
   - `ProjectInfo.tsx` (~60 lines)
   - `ChapterList.tsx` (~50 lines)
   - `WorkflowSidebar.tsx` (~50 lines)

---

## 7. Backend API Alignment Check

### 7.1 Data Format Alignment

| Endpoint | Frontend Type | Potential Mismatch |
|----------|--------------|-------------------|
| `POST /api/v1/projects` | `ProjectCreate` -> `Project` | Frontend hardcodes `name: '新项目'` - may want user input |
| `POST /api/v1/worldbuilding/generate` | Returns `ApiResponse` | Frontend checks `data.world_setting` but type is `ApiResponse` which doesn't have that field |
| `POST /api/v1/characters/generate` | Returns `ApiResponse` | Frontend checks `data.character_profile` - same typing issue |
| `POST /api/v1/interact/character-dialogue` | Returns `ApiResponse` | Frontend accesses `data.character_name` and `data.dialogue` - untyped |
| `POST /api/v1/content/ai-edit` | Returns `ApiResponse` | Frontend accesses `data.content` - untyped |
| `POST /api/v1/content/quality` | Returns `{status, metrics}` | `metrics` field is properly typed |
| `POST /api/v1/content/generate-novel` | Returns `NovelGenerateResponse` | Properly typed |
| `GET /api/v1/chapters/{id}/versions` | Returns `VersionListResponse` | Properly typed |
| `POST /api/v1/chapters/{id}/restore/{vid}` | Returns `ApiResponse` | Frontend accesses `restoreData.message` - untyped |

### 7.2 Error Code Handling

| HTTP Status | Frontend Handling |
|-------------|-------------------|
| 200 OK | Parsed as JSON, returned |
| 204 No Content | Returns `undefined` |
| 4xx / 5xx | Wrapped as `ApiError(status, statusText, body)` |
| Network Error | Wrapped as `ApiError(0, 'Network Error', ...)` |
| Timeout (300s) | `AbortError` caught and wrapped |

**Gaps**:
- No differentiation between 401 (unauthorized), 403 (forbidden), 404 (not found), 422 (validation error)
- No redirect to login on 401 (no auth system exists)
- No user-friendly error messages based on status codes
- Error body is stored as raw string, never parsed for structured error messages

### 7.3 Async Task Flow

The backend supports async generation via:
- `POST /api/v1/worldbuilding/generate-async` -> `TaskResponse`
- `POST /api/v1/characters/generate-async` -> `TaskResponse`
- `GET /api/v1/tasks/{taskId}` -> `AsyncTask`

**But the frontend**:
- Only uses synchronous generation endpoints
- Never calls `taskAPI.get()` or `taskAPI.list()`
- Has `TASK_POLL_INTERVAL` constant defined but unused
- Has `AsyncTask` type defined but unused
- Long-running operations (novel generation, world-building) block the UI with no real progress feedback

### 7.4 Character API Mismatch

In `Characters.tsx`, the role select options use `opt.label` (Chinese: "主角", "配角") as the value sent to the API:
```tsx
options={ROLE_OPTIONS.map((opt) => ({
  value: opt.label,  // Sends "主角" instead of "protagonist"
  label: opt.label,
}))}
```
But `ROLE_OPTIONS` has English keys (`protagonist`, `supporting`, etc.) and `ROLE_MAP` maps English keys to labels. The backend likely expects English keys, but the frontend sends Chinese labels. This is a data mismatch.

### 7.5 Project Create Mismatch

`Home.tsx` creates projects with hardcoded values:
```tsx
projectAPI.create({ name: '新项目', genre: 'fantasy', theme: '冒险' })
```
This bypasses any user input, creating a "dummy" project that the user must then edit. The API supports creating projects with custom names and settings, but the frontend doesn't use this capability.

---

## Summary of Findings

### Strengths
1. Clean TypeScript types for most data models
2. Lazy loading for all page routes
3. Proper error boundary at the app level
4. Centralized API client with caching and error handling
5. Zustand store architecture (even if unused currently)
6. Vite proxy configuration for dev environment

### Top 10 Priority Issues
1. **No reusable components** - `components/` directory is empty, all pages are monolithic
2. **Zustand store is dead code** - all pages use local state, defeating the purpose of global state
3. **Edit.tsx is 605 lines** - needs to be broken into 6-8 components
4. **No async task integration** - long operations block UI, async endpoints unused
5. **Weak API response typing** - `ApiResponse` is too generic, AI responses untyped
6. **Character role value mismatch** - sends Chinese labels instead of English keys to backend
7. **No cache invalidation on create** - new projects don't appear in list
8. **Massive code duplication** - status/genre display, back buttons, delete modals, loading states
9. **No tests** - zero test coverage
10. **No authentication** - no login, no auth headers, no protected routes
