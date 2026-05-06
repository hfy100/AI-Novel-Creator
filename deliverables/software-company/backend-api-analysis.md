# AI Novel Creator - Backend API Layer Deep Analysis

**Analysis Date**: 2026-05-06
**Project Version**: 0.2.0
**Framework**: FastAPI + SQLAlchemy + Pydantic v2
**Database**: SQLite (configurable)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Complete API Endpoint Inventory](#2-complete-api-endpoint-inventory)
3. [Data Models](#3-data-models)
4. [Middleware Analysis](#4-middleware-analysis)
5. [CRUD Layer](#5-crud-layer)
6. [API-Frontend Contract Analysis](#6-api-frontend-contract-analysis)
7. [Identified Issues & Risks](#7-identified-issues--risks)

---

## 1. Architecture Overview

### Entry Point (`backend/main.py`)

- **App factory**: FastAPI instance with lifespan context manager
- **API versioning**: All endpoints under `/api/v1/` prefix
- **Router registration**: 5 routers (projects, characters, content, ai_generation, export)
- **Global dependencies**: `verify_api_key` applied to all routers via `dependencies=[Depends(verify_api_key)]`
- **Middleware stack** (execution order):
  1. `RateLimitMiddleware` (custom, outermost)
  2. `CORSMiddleware` (Starlette built-in)
- **Error handlers**: 3 exception handlers (HTTP, ValidationError, generic Exception)

### Configuration (`backend/config.py`)

| Setting | Default | Environment Variable |
|---------|---------|---------------------|
| `app_name` | `"Multi-Agent Novel Creator"` | `APP_NAME` |
| `debug` | `False` | `DEBUG` |
| `host` | `"0.0.0.0"` | `HOST` |
| `port` | `8000` | `PORT` |
| `minimax_api_key` | `None` | `MINIMAX_API_KEY` |
| `minimax_api_base` | `"https://api.minimaxi.com/v1"` | `MINIMAX_API_BASE` |
| `minimax_model` | `"MiniMax-M2.7"` | `MINIMAX_MODEL` |
| `minimax_timeout` | `120` | `MINIMAX_TIMEOUT` |
| `database_url` | `"sqlite:///./novel_creator.db"` | `DATABASE_URL` |
| `vite_api_base_url` | `None` | `VITE_API_BASE_URL` |

### Database (`backend/database/database.py`)

- **Sync engine**: SQLAlchemy `create_engine` (used by all endpoints currently)
- **Async engine**: `create_async_engine` (defined but **not used** in any endpoint)
- **Session management**: `SessionLocal` (sync) with generator-based `get_db()` dependency
- **Auto-table creation**: `init_db()` called at startup via lifespan

---

## 2. Complete API Endpoint Inventory

### 2.1 Project Management (`backend/api/projects.py`)

#### POST `/api/v1/projects` — Create Project

| Aspect | Detail |
|--------|--------|
| **Status Code** | `201 Created` |
| **Auth** | Optional API Key (`X-API-Key` header) |
| **Request Body** | `ProjectCreate` |

**Request Body Schema (`ProjectCreate`)**:
```json
{
  "name": "string (required, max 200 chars, trimmed, non-empty)",
  "genre": "string | null (max 50 chars)",
  "theme": "string | null (max 100 chars)",
  "description": "string | null",
  "world_setting": "object (default: {})",
  "initial_concept": "string | null"
}
```
- `extra="ignore"` — extra fields silently discarded
- `name` validator: must not be empty/whitespace

**Response Body (`ProjectResponse`)**:
```json
{
  "name": "string",
  "genre": "string | null",
  "theme": "string | null",
  "description": "string | null",
  "world_setting": "object",
  "initial_concept": "string | null",
  "id": "integer",
  "status": "string",
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 400 | Duplicate name | `"项目名称已存在"` |
| 422 | Validation failure | Field-level error details |

---

#### GET `/api/v1/projects` — List Projects

| Aspect | Detail |
|--------|--------|
| **Status Code** | `200 OK` |
| **Query Params** | `skip` (int, default 0), `limit` (int, default 100) |

**Response Body (`ProjectListResponse`)**:
```json
{
  "items": [ProjectResponse, ...],
  "total": "integer"
}
```

---

#### GET `/api/v1/projects/{project_id}` — Get Project

| Aspect | Detail |
|--------|--------|
| **Path Params** | `project_id` (int) |

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found | `"项目不存在"` |

---

#### PUT `/api/v1/projects/{project_id}` — Update Project

| Aspect | Detail |
|--------|--------|
| **Path Params** | `project_id` (int) |
| **Request Body** | `ProjectUpdate` (all fields optional) |

**Request Body Schema (`ProjectUpdate`)**:
```json
{
  "name": "string | null",
  "genre": "string | null",
  "theme": "string | null",
  "description": "string | null",
  "world_setting": "object | null",
  "initial_concept": "string | null",
  "status": "string | null"
}
```
- Uses `exclude_unset=True` — only provided fields are updated

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found | `"项目不存在"` |

---

#### DELETE `/api/v1/projects/{project_id}` — Delete Project

| Aspect | Detail |
|--------|--------|
| **Status Code** | `204 No Content` |
| **Path Params** | `project_id` (int) |

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found | `"项目不存在"` |

**Note**: Cascading delete — all characters and chapters are deleted with the project.

---

### 2.2 Character Management (`backend/api/characters.py`)

#### POST `/api/v1/projects/{project_id}/characters` — Create Character

| Aspect | Detail |
|--------|--------|
| **Status Code** | `201 Created` |
| **Path Params** | `project_id` (int) |

**Request Body Schema (`CharacterCreate`)**:
```json
{
  "name": "string (required, max 100 chars)",
  "role": "string | null (max 50 chars)",
  "basic_info": "object (default: {})",
  "personality": "object (default: {})",
  "background": "string | null",
  "motivation": "string | null",
  "speech_style": "string | null"
}
```

**Response Body (`CharacterResponse`)**:
```json
{
  "name": "string",
  "role": "string | null",
  "basic_info": "object",
  "personality": "object",
  "background": "string | null",
  "motivation": "string | null",
  "speech_style": "string | null",
  "id": "integer",
  "project_id": "integer",
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Project not found | `"项目不存在"` |

---

#### GET `/api/v1/projects/{project_id}/characters` — List Characters

**Response**: `List[CharacterResponse]`

---

#### GET `/api/v1/projects/{project_id}/characters/{character_id}` — Get Character

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found or mismatched project | `"角色不存在"` |

**Note**: Validates `character.project_id == project_id` ownership.

---

#### PUT `/api/v1/projects/{project_id}/characters/{character_id}` — Update Character

**Request Body**: `CharacterUpdate` (all fields optional, `exclude_unset=True`)

**Error Codes**: Same as GET — validates ownership.

---

#### DELETE `/api/v1/projects/{project_id}/characters/{character_id}` — Delete Character

| Aspect | Detail |
|--------|--------|
| **Status Code** | `204 No Content` |

**Note**: Cascading delete removes associated dialogues.

---

### 2.3 Content Management (`backend/api/content.py`) — Largest module (887 lines)

#### POST `/api/v1/chapters` — Create Chapter

| Aspect | Detail |
|--------|--------|
| **Status Code** | `201 Created` |

**Request Body Schema (`ChapterCreate`)**:
```json
{
  "project_id": "integer (required)",
  "title": "string (required, max 200 chars)",
  "summary": "string | null",
  "outline": "object (default: {})"
}
```

**Response Body (`ChapterResponse`)**:
```json
{
  "title": "string",
  "summary": "string | null",
  "outline": "object",
  "id": "integer",
  "project_id": "integer",
  "content": "string | null",
  "order": "integer",
  "word_count": "integer",
  "status": "string"
}
```

**Behavior**: Auto-calculates `order` via `crud.chapter_crud.get_next_order()`.

---

#### GET `/api/v1/projects/{project_id}/chapters` — List Chapters

**Response**: `List[ChapterResponse]` (ordered by `Chapter.order`)

---

#### GET `/api/v1/chapters/{chapter_id}` — Get Chapter

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found | `"章节不存在"` |

---

#### PUT `/api/v1/chapters/{chapter_id}` — Update Chapter

**Request Body Schema (`ChapterUpdate`)**:
```json
{
  "title": "string | null",
  "summary": "string | null",
  "outline": "object | null",
  "content": "string | null",
  "word_count": "integer | null",
  "status": "string | null"
}
```

**Special Behavior**:
- If `content` is updated, `word_count` is auto-recalculated as `len(content)`
- If `content` changes, a `ChapterVersion` snapshot is created of the **old** content before update
- Version auto-increments from the latest existing version number

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Not found | `"章节不存在"` |

---

#### DELETE `/api/v1/chapters/{chapter_id}` — Delete Chapter

| Aspect | Detail |
|--------|--------|
| **Status Code** | `204 No Content` |

---

#### POST `/api/v1/content/generate` — Generate Chapter Content

**Request Body Schema (`ContentGenerateRequest`)**:
```json
{
  "project_id": "integer (required)",
  "chapter_outline": "object (default: {})",
  "characters": "List[int] (default: [], character IDs)",
  "style": "string (default: '文学性强的小说风格')",
  "word_count": "integer (default: 3000)"
}
```

**Response Body (`ContentGenerateResponse`)**:
```json
{
  "status": "success",
  "content": "string (generated text)",
  "word_count": "integer (len of content)"
}
```

**Behavior**:
1. Validates project exists
2. Loads character data by IDs (looks up name, role, personality, background, speech_style)
3. Delegates to `writer_agent.execute()` with `action: "write"`
4. Returns generated content (does NOT auto-save to chapter)

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Project not found | `"项目不存在"` |
| 500 | Agent error | `"生成失败"` or `"内容生成失败: {detail}"` |

---

#### POST `/api/v1/content/generate-outline` — Generate Chapter Outline

**Request Body Schema (`NovelGenerateRequest`)**:
```json
{
  "project_id": "integer (required)",
  "target_word_count": "integer (default: 10000)",
  "chapters_count": "integer (default: 5)",
  "style": "string (default: '文学性强的小说风格')"
}
```

**Response**:
```json
{
  "status": "success",
  "outline": "string (JSON string of outline)",
  "project_id": "integer",
  "chapters_count": "integer"
}
```

**Behavior**: Uses `integration_agent.generate_chapter_outline()` to produce an outline based on project characters and world setting.

**Note**: `outline` field is returned as a **JSON string** (not parsed object) — potential inconsistency.

---

#### POST `/api/v1/content/generate-novel` — Generate Full Novel (Synchronous)

**Request Body**: Same `NovelGenerateRequest` as above.

**Response Body (`NovelGenerateResponse`)**:
```json
{
  "status": "success",
  "project_id": "integer",
  "total_word_count": "integer",
  "chapters": [
    {
      "chapter_id": "integer | null",
      "title": "string",
      "word_count": "integer",
      "order": "integer",
      "error": "string (only on failure)"
    }
  ],
  "message": "string"
}
```

**Complex Multi-Step Behavior**:
1. Creates context for project
2. Loads all characters from DB
3. Generates outline via `integration_agent.generate_chapter_outline()`
4. For each chapter in outline:
   - Calls `writer_agent.execute()` with write action
   - Retries once on failure
   - If content < 50% of target, calls writer again with `action: "continue"`
   - Saves chapter to DB with status `"completed"`
5. If total words < target, generates extra chapters with `action: "continue"`
6. Updates project status to `"completed"`

**CRITICAL**: This is a **synchronous blocking endpoint** — can take minutes for large novels. Has a tendency to time out.

---

#### POST `/api/v1/content/generate-novel-async` — Generate Full Novel (Asynchronous)

**Request Body**: Same `NovelGenerateRequest`.

**Response Body (`TaskResponse`)**:
```json
{
  "task_id": "string (8-char UUID)",
  "status": "pending",
  "message": "string (includes polling URL)"
}
```

**Behavior**:
- Validates project exists
- Checks concurrent task limit (`max_concurrent=3`)
- Creates `asyncio.create_task` for background execution
- Client polls `GET /api/v1/tasks/{task_id}` for progress

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Project not found | `"项目不存在"` |
| 429 | Too many concurrent tasks | `"当前生成任务过多，请稍后重试"` |

---

#### POST `/api/v1/content/ai-edit` — AI Edit Content

**Request Body Schema (`AiEditRequest`)**:
```json
{
  "action": "string (required: 'polish' | 'check_consistency' | 'expand' | 'continue')",
  "content": "string (required)",
  "project_id": "integer (required)",
  "style": "string (default: '文学性强的小说风格')"
}
```

**Response**:
```json
{
  "status": "success",
  "content": "string (edited content)",
  "action": "string (only for check_consistency)"
}
```

**Actions**:
| Action | Behavior |
|--------|----------|
| `polish` | Rewrites for better prose quality |
| `check_consistency` | Returns JSON with consistency analysis |
| `expand` | Expands content to 1.5-2x original length |
| `continue` | Generates ~500-800 chars continuation with character awareness |

**Timeout**: 180 seconds, max 3000 tokens, temperature 0.7, 3 retries.

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 400 | Invalid action | `"不支持的操作: {action}"` |
| 404 | Project not found | `"项目不存在"` |
| 502 | Empty AI response | `"AI生成内容为空"` |
| 504 | Timeout | `"AI处理超时，请稍后重试"` |
| 500 | General error | `"AI编辑失败: {detail}"` |

---

#### GET `/api/v1/chapters/{chapter_id}/versions` — List Chapter Versions

**Response**:
```json
{
  "chapter_id": "integer",
  "current_title": "string",
  "current_word_count": "integer",
  "versions": [
    {
      "id": "integer",
      "version_number": "integer",
      "title": "string",
      "word_count": "integer",
      "created_at": "datetime (ISO string)"
    }
  ],
  "total_versions": "integer"
}
```

**Note**: Does NOT include version `content` — only metadata. Use the version detail endpoint to get full content.

---

#### GET `/api/v1/chapters/{chapter_id}/versions/{version_id}` — Get Version Detail

**Response**:
```json
{
  "id": "integer",
  "chapter_id": "integer",
  "version_number": "integer",
  "title": "string",
  "content": "string",
  "word_count": "integer",
  "created_at": "datetime (ISO string)"
}
```

---

#### POST `/api/v1/chapters/{chapter_id}/restore/{version_id}` — Restore Chapter Version

**Response**:
```json
{
  "status": "success",
  "message": "已恢复到版本 {version_number}",
  "chapter": {
    "id": "integer",
    "title": "string",
    "word_count": "integer"
  }
}
```

**Behavior**:
1. Validates chapter and version exist
2. If current chapter has content, creates a backup version first
3. Restores the target version's title, content, and word_count

---

#### POST `/api/v1/content/quality` — Analyze Content Quality

**Request Body**:
```json
{
  "content": "string (required)"
}
```

**Response**:
```json
{
  "status": "success",
  "metrics": "object (QualityMetrics analysis result)"
}
```

**Note**: Uses raw `dict` as request body — no Pydantic validation schema. This is an inconsistency.

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 400 | Empty content | `"内容不能为空"` |

---

### 2.4 AI Generation (`backend/api/ai_generation.py`)

#### POST `/api/v1/worldbuilding/generate` — Generate World Setting (Sync)

**Request Body Schema (`WorldbuildingGenerateRequest`)**:
```json
{
  "project_id": "integer (required)",
  "concept": "string (default: '默认世界概念')",
  "genre": "string (default: 'fantasy')",
  "themes": "List[string] (default: [])"
}
```

**Response**:
```json
{
  "status": "success",
  "world_setting": "string (JSON string or raw text)",
  "model": "string"
}
```

**Behavior**: Calls Minimax API with `WORLDBUILDING_SYSTEM` / `WORLDBUILDING_USER` prompts. Updates context manager world state.

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 404 | Project not found | `"项目不存在"` |
| 502 | AI error | `"AI生成错误: {error}"` |
| 503 | Minimax unavailable | `"AI服务暂时不可用: {detail}"` |
| 504 | Timeout (180s) | `"AI生成超时（180秒），请稍后重试或使用异步接口"` |
| 500 | General | `"世界观生成失败: {detail}"` |

---

#### POST `/api/v1/worldbuilding/generate-async` — Generate World Setting (Async)

**Response Body (`TaskResponse`)**:
```json
{
  "task_id": "string",
  "status": "pending",
  "message": "世界观生成任务已创建，请通过 /api/v1/tasks/{task_id} 查询进度"
}
```

Same error codes as novel async for concurrency limits (429).

---

#### POST `/api/v1/characters/generate` — Generate Character (Sync)

**Request Body Schema (`CharacterGenerateRequest`)**:
```json
{
  "project_id": "integer (required)",
  "role": "string (default: '主角')",
  "story_context": "string (default: '')",
  "genre": "string (default: 'fantasy')"
}
```

**Response**:
```json
{
  "status": "success",
  "character_profile": "string (JSON string or raw text)",
  "model": "string"
}
```

**Note**: Uses `CHARACTER_USER_SIMPLE` prompt (not the full `CHARACTER_USER`). The async version uses `CHARACTER_USER`. This is an inconsistency.

---

#### POST `/api/v1/characters/generate-async` — Generate Character (Async)

Same pattern as worldbuilding async. Uses `CHARACTER_USER` (full version) instead of `CHARACTER_USER_SIMPLE`.

---

#### POST `/api/v1/interact/character-dialogue` — Generate Character Dialogue

**Request Body Schema (`CharacterDialogueRequest`)**:
```json
{
  "project_id": "integer (required)",
  "character_id": "integer (required)",
  "situation": "string (required)",
  "other_character_ids": "List[int] (default: [])"
}
```

**Response**:
```json
{
  "status": "success",
  "dialogue": "string",
  "character_name": "string",
  "model": "string"
}
```

**Behavior**:
1. Validates character exists and belongs to project
2. Constructs system prompt from character data (name, role, personality traits, speech_style, background)
3. Calls Minimax API (temp 0.85, max 1500 tokens)
4. Stores dialogue in memory manager

**Note**: `other_character_ids` is accepted but **never used** in the generation logic.

---

#### GET `/api/v1/tasks/{task_id}` — Get Task Status

**Response** (from `TaskInfo.to_dict()`):
```json
{
  "task_id": "string",
  "task_type": "string (novel|worldbuilding|character)",
  "status": "pending|running|completed|failed",
  "progress": "float (0.0-1.0)",
  "result": "object | null (only when completed)",
  "error": "string | null (only when failed)",
  "elapsed_seconds": "float",
  "created_at": "float (unix timestamp)"
}
```

---

#### GET `/api/v1/tasks` — List All Tasks

**Response**:
```json
{
  "tasks": [TaskInfo.to_dict(), ...]
}
```

**Behavior**: Cleans up old tasks (completed/failed older than 1 hour) before returning.

---

#### GET `/api/v1/health/minimax` — Minimax Health Check

**Response**:
```json
{
  "status": "healthy|unhealthy|error",
  "api_configured": "boolean",
  "message": "string (only on error)"
}
```

---

### 2.5 Export (`backend/api/export.py`)

**Router prefix**: `/api/v1/export` (note: router itself has `prefix="/export"`, so full path is `/api/v1/export/project/{id}/{format}`)

#### GET `/api/v1/export/project/{project_id}/txt` — Export as TXT

**Response**: `StreamingResponse` with `text/plain; charset=utf-8`, Content-Disposition attachment.

**Format**: Title, description, then chapters separated by `====` lines.

---

#### GET `/api/v1/export/project/{project_id}/docx` — Export as DOCX

**Response**: `FileResponse` with `.docx` file.

**Format**:
- Title as heading level 0, centered
- Description as centered paragraph
- Chapters as heading level 1
- Content with 0.74cm first-line indent
- Font: SimSun 12pt

**Note**: Creates temporary files with `delete=False` — relies on `atexit` cleanup. If process crashes, temp files leak.

**Error Codes**:
| Code | Condition | Detail |
|------|-----------|--------|
| 500 | python-docx not installed | `"python-docx未安装"` |

---

#### GET `/api/v1/export/project/{project_id}/markdown` — Export as Markdown

**Response**: `StreamingResponse` with `text/markdown; charset=utf-8`.

**Format**: Title as H1, description as blockquote, TOC as link list, chapters as H2.

---

### 2.6 Root Endpoints (`backend/main.py`)

#### GET `/` — API Info

```json
{
  "message": "多Agent协作小说创作平台 API",
  "version": "0.2.0",
  "docs": "/docs",
  "auth_enabled": "boolean"
}
```

#### GET `/health` — Health Check

```json
{
  "status": "healthy",
  "auth_enabled": "boolean"
}
```

---

## 3. Data Models

### 3.1 SQLAlchemy Models

#### `Project` (`backend/models/project.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `name` | `String(200)` | NOT NULL | — |
| `genre` | `String(50)` | nullable | `NULL` |
| `theme` | `String(100)` | nullable | `NULL` |
| `description` | `Text` | nullable | `NULL` |
| `world_setting` | `JSON` | nullable | `{}` |
| `initial_concept` | `Text` | nullable | `NULL` |
| `status` | `String(20)` | nullable | `"draft"` |
| `created_at` | `DateTime` | nullable | `datetime.now` |
| `updated_at` | `DateTime` | nullable | `datetime.now`, onupdate |

**Relationships**:
- `characters` → `Character` (one-to-many, cascade delete)
- `chapters` → `Chapter` (one-to-many, cascade delete)

---

#### `Character` (`backend/models/character.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `project_id` | `Integer` | FK→`projects.id`, NOT NULL | — |
| `name` | `String(100)` | NOT NULL | — |
| `role` | `String(50)` | nullable | `NULL` |
| `basic_info` | `JSON` | nullable | `{}` |
| `personality` | `JSON` | nullable | `{}` |
| `background` | `Text` | nullable | `NULL` |
| `motivation` | `Text` | nullable | `NULL` |
| `goals` | `JSON` | nullable | `[]` |
| `speech_style` | `Text` | nullable | `NULL` |
| `created_at` | `DateTime` | nullable | `datetime.now` |
| `updated_at` | `DateTime` | nullable | `datetime.now`, onupdate |

**Relationships**:
- `project` → `Project` (many-to-one)
- `dialogues` → `Dialogue` (one-to-many, cascade delete)

---

#### `Dialogue` (`backend/models/character.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `character_id` | `Integer` | FK→`characters.id`, NOT NULL | — |
| `content` | `Text` | NOT NULL | — |
| `situation` | `Text` | nullable | `NULL` |
| `meta` | `JSON` | nullable | `{}` |
| `created_at` | `DateTime` | nullable | `datetime.now` |

**Note**: `Dialogue` model exists but has **no CRUD endpoints** — only used via `character-dialogue` generation which stores dialogue in memory manager, not in this table.

---

#### `Chapter` (`backend/models/chapter.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `project_id` | `Integer` | FK→`projects.id`, NOT NULL | — |
| `title` | `String(200)` | nullable | `NULL` |
| `content` | `Text` | nullable | `NULL` |
| `summary` | `Text` | nullable | `NULL` |
| `outline` | `JSON` | nullable | `{}` |
| `order` | `Integer` | nullable | `0` |
| `word_count` | `Integer` | nullable | `0` |
| `status` | `String(20)` | nullable | `"draft"` |
| `created_at` | `DateTime` | nullable | `datetime.now` |
| `updated_at` | `DateTime` | nullable | `datetime.now`, onupdate |

**Relationships**:
- `project` → `Project` (many-to-one)
- `versions` → `ChapterVersion` (one-to-many, cascade delete, ordered by version_number desc)

---

#### `ChapterVersion` (`backend/models/chapter_version.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `chapter_id` | `Integer` | FK→`chapters.id` (CASCADE), NOT NULL | — |
| `version_number` | `Integer` | NOT NULL | — |
| `title` | `String(200)` | nullable | `NULL` |
| `content` | `Text` | nullable | `NULL` |
| `word_count` | `Integer` | nullable | `0` |
| `created_at` | `DateTime` | nullable | `datetime.now` |

---

#### `PersistedContext` (`backend/models/persistence.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `project_id` | `String(50)` | UNIQUE, NOT NULL, indexed | — |
| `world_state` | `JSON` | nullable | `{}` |
| `character_states` | `JSON` | nullable | `{}` |
| `story_state` | `JSON` | nullable | `{}` |
| `extra_data` | `JSON` | nullable | `{}` |
| `created_at` | `DateTime` | nullable | `datetime.now` |
| `updated_at` | `DateTime` | nullable | `datetime.now`, onupdate |

---

#### `PersistedMemory` (`backend/models/persistence.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `project_id` | `String(50)` | NOT NULL, indexed | — |
| `content` | `Text` | NOT NULL | — |
| `memory_type` | `String(50)` | nullable | `"general"` |
| `extra_data` | `JSON` | nullable | `{}` |
| `character_name` | `String(100)` | nullable | `NULL` |
| `created_at` | `DateTime` | nullable | `datetime.now` |

---

#### `PersistedHistory` (`backend/models/persistence.py`)

| Column | Type | Constraints | Default |
|--------|------|-------------|---------|
| `id` | `Integer` | PK, indexed | auto |
| `project_id` | `String(50)` | NOT NULL, indexed | — |
| `content` | `Text` | NOT NULL | — |
| `content_type` | `String(50)` | nullable | `"general"` |
| `extra_data` | `JSON` | nullable | `{}` |
| `created_at` | `DateTime` | nullable | `datetime.now` |

---

### 3.2 Pydantic Schemas Summary

| Schema | Fields | Usage |
|--------|--------|-------|
| `ProjectBase` | name, genre, theme, description, world_setting, initial_concept | Base for create/response |
| `ProjectCreate` | extends fields with validation (max_length, name not empty) | POST /projects request |
| `ProjectUpdate` | all optional | PUT /projects/{id} request |
| `ProjectResponse` | ProjectBase + id, status, created_at, updated_at | All project responses |
| `ProjectListResponse` | items: List[ProjectResponse], total: int | GET /projects response |
| `CharacterBase` | name, role, basic_info, personality, background, motivation, speech_style | Base |
| `CharacterCreate` | with max_length on name (100), role (50) | POST request |
| `CharacterUpdate` | all optional | PUT request |
| `CharacterResponse` | CharacterBase + id, project_id, created_at, updated_at | All responses |
| `ChapterBase` | title, summary, outline | Base |
| `ChapterCreate` | project_id, title (max 200), summary, outline | POST request |
| `ChapterUpdate` | all optional + content, word_count, status | PUT request |
| `ChapterResponse` | ChapterBase + id, project_id, content, order, word_count, status | All responses |
| `ContentGenerateRequest` | project_id, chapter_outline, characters, style, word_count | Content generation |
| `ContentGenerateResponse` | status, content, word_count | Generation result |
| `NovelGenerateRequest` | project_id, target_word_count, chapters_count, style | Novel generation |
| `NovelGenerateResponse` | status, project_id, total_word_count, chapters, message | Novel result |
| `AiEditRequest` | action, content, project_id, style | AI editing |
| `TaskResponse` | task_id, status, message | Async task creation |
| `WorldbuildingGenerateRequest` | project_id, concept, genre, themes | Worldbuilding |
| `CharacterGenerateRequest` | project_id, role, story_context, genre | Character generation |
| `CharacterDialogueRequest` | project_id, character_id, situation, other_character_ids | Dialogue generation |
| `ExportRequest` | project_id, format | **Defined but NOT used** — exports use GET params |

---

## 4. Middleware Analysis

### 4.1 Authentication Middleware (`verify_api_key`)

**Implementation**: FastAPI dependency (not middleware), applied via `dependencies=[Depends(verify_api_key)]` on all routers.

**Configuration**:
- `API_AUTH_ENABLED`: env var `API_AUTH_ENABLED`, default `"false"`
- `VALID_API_KEYS`: env var `API_KEYS`, comma-separated
- Header name: `X-API-Key`

**Behavior**:
| `API_AUTH_ENABLED` | Missing Key | Invalid Key | Valid Key |
|---------------------|-------------|-------------|-----------|
| `false` (default) | Pass through | Pass through | Pass through |
| `true` | 401 `"缺少 API Key..."` | 403 `"无效的 API Key"` | Pass |

**Scope**: Applied to ALL `/api/v1/*` routes. Root `/` and `/health` endpoints are NOT protected.

---

### 4.2 CORS Middleware

**Configuration**:
```python
allow_origins = ["http://localhost:5173", "http://localhost:3000"] + CORS_ORIGINS env var
allow_credentials = True
allow_methods = ["*"]  # All HTTP methods
allow_headers = ["*"]  # All headers
```

**Notes**:
- Default origins cover Vite dev server (5173) and CRA (3000)
- Production origins must be added via `CORS_ORIGINS` env var
- `allow_credentials=True` with wildcard methods/headers is permissive

---

### 4.3 Rate Limit Middleware (`RateLimitMiddleware`)

**Custom Starlette middleware** — runs before FastAPI routing.

**Rules**:
| Endpoint Pattern | Limit | Window |
|------------------|-------|--------|
| `/api/v1/export/*` | 10 requests | 60 seconds |
| `/api/v1/*` (excludes `/health`, `/minimax`) | 60 requests | 60 seconds |
| Other paths | No limit | — |

**Implementation Details**:
- Tracks by **client IP** (from ASGI scope)
- In-memory `defaultdict(list)` storage — resets on restart
- Cleanup every 100 requests to prevent memory growth
- Returns 429 with Chinese message when exceeded
- **Health check and Minimax health endpoints are exempted**

**Memory Concern**: IP addresses accumulate indefinitely between cleanup cycles. With many unique IPs, memory could grow.

---

### 4.4 Error Handlers

#### HTTP Exception Handler
- Translates English default messages to Chinese
- Maps status codes to user-friendly Chinese messages
- Preserves custom detail strings from application code

#### ValidationError Handler (Pydantic)
- Returns 422 with structured field-level errors
- Special handling for: `string_too_long`, `string_type`, `missing`
- Format: `{"detail": "输入数据验证失败", "errors": [{"field": "...", "message": "..."}]}`

#### Generic Exception Handler
- Returns 500 with sanitized message: `"服务器内部错误，请稍后重试"`
- Logs full traceback server-side
- **Never exposes internal error details to client**

---

## 5. CRUD Layer

### `CRUDBase` (`backend/database/crud.py`)

Generic CRUD base class with static methods:

| Method | Signature | Behavior |
|--------|-----------|----------|
| `create` | `(db, model, obj_in: dict)` → model instance | Creates, commits, refreshes |
| `get` | `(db, model, obj_id: int)` → model \| None | Query by primary key |
| `get_all` | `(db, model, skip, limit)` → list | Paginated list |
| `update` | `(db, model, obj_id, obj_in: dict)` → model \| None | setattr loop, commit, refresh |
| `delete` | `(db, model, obj_id)` → bool | Delete by PK |

### Specialized CRUD Classes

#### `CRUDProject`
- `get_by_name(db, name)` — unique name lookup
- `get_multi_by_status(db, status, skip, limit)` — filter by status

#### `CRUDCharacter`
- `get_by_project(db, project_id)` — all characters for a project
- `get_by_name(db, project_id, name)` — character by name within project

#### `CRUDChapter`
- `get_by_project(db, project_id)` — ordered by `Chapter.order`
- `get_next_order(db, project_id)` — calculates next order number

### Instantiated Singletons
```python
project_crud = CRUDProject()
character_crud = CRUDCharacter()
chapter_crud = CRUDChapter()
```

---

## 6. API-Frontend Contract Analysis

### 6.1 Endpoint Usage Assessment

Based on standard SPA patterns for this type of application:

**Likely Used by Frontend** (core CRUD + generation):
| Endpoint | Purpose |
|----------|---------|
| `POST /api/v1/projects` | Create project |
| `GET /api/v1/projects` | List projects |
| `GET /api/v1/projects/{id}` | View project |
| `PUT /api/v1/projects/{id}` | Edit project |
| `DELETE /api/v1/projects/{id}` | Delete project |
| `POST /projects/{id}/characters` | Create character |
| `GET /projects/{id}/characters` | List characters |
| `PUT /projects/{id}/characters/{cid}` | Edit character |
| `DELETE /projects/{id}/characters/{cid}` | Delete character |
| `POST /api/v1/chapters` | Create chapter |
| `GET /projects/{id}/chapters` | List chapters |
| `GET /chapters/{id}` | View chapter |
| `PUT /chapters/{id}` | Edit chapter (content save) |
| `DELETE /chapters/{id}` | Delete chapter |
| `POST /content/generate` | Generate content |
| `POST /content/ai-edit` | AI edit content |
| `GET /chapters/{id}/versions` | View version history |
| `POST /chapters/{id}/restore/{vid}` | Restore version |
| `GET /export/project/{id}/txt` | Export TXT |
| `GET /export/project/{id}/docx` | Export DOCX |

**Possibly Underutilized** (advanced features):
| Endpoint | Issue |
|----------|-------|
| `POST /content/generate-outline` | May not have dedicated UI |
| `POST /content/generate-novel` (sync) | Likely replaced by async version |
| `POST /content/generate-novel-async` | Used if async generation UI exists |
| `POST /worldbuilding/generate` | May not have dedicated UI flow |
| `POST /characters/generate` | May not have dedicated UI flow |
| `POST /interact/character-dialogue` | Likely unused (no dialogue UI) |
| `GET /content/quality` | No Pydantic schema, may be incomplete |
| `GET /export/project/{id}/markdown` | Markdown export may be hidden |
| `GET /health/minimax` | Admin/debug only |

### 6.2 Data Format Consistency Issues

| Issue | Details |
|-------|---------|
| **Mixed JSON string/object** | `generate-outline` returns `outline` as JSON string; `Chapter.outline` column stores it as JSON object. Frontend must parse differently. |
| **Character profile format** | `characters/generate` returns `character_profile` as raw string (JSON string?), but `CharacterCreate` expects structured fields. No auto-save. |
| **World setting format** | `worldbuilding/generate` returns `world_setting` as string, but `Project.world_setting` is a JSON column. Frontend must bridge the gap. |
| **Quality analysis** | Uses raw `dict` for request body instead of Pydantic model — inconsistent with all other endpoints. |
| **`word_count` semantic** | In chapter context, `word_count` = `len(content)` which counts **characters**, not words. Misleading for Chinese text where character count IS word count, but confusing for mixed-language content. |
| **Timestamps** | `ChapterVersion` API returns `created_at.isoformat()` as string, but `ChapterResponse` returns datetime objects. Frontend must handle both. |
| **ExportRequest unused** | `ExportRequest` Pydantic model is defined but never used — exports are all GET endpoints with path params. |
| **No `updated_at` in response** | `ChapterResponse` and `CharacterResponse` include `updated_at` via `from_attributes=True` but it's not explicitly declared. |

### 6.3 Error Handling Completeness

**Well-handled**:
- All CRUD endpoints have 404 checks
- Validation errors return structured field info
- AI endpoints handle timeout (504), service unavailability (503), empty response (502)
- Generic errors sanitized in production

**Gaps**:
- **No pagination metadata**: `list_projects` returns total, but `list_characters` and `list_chapters` do not — inconsistent
- **No `project_id` validation on chapters**: `create_chapter` accepts `project_id` in body but `update_chapter` and `delete_chapter` do not verify chapter belongs to any project
- **No concurrent write protection**: No optimistic locking or ETags
- **Dialogue model orphaned**: `Dialogue` table has no API endpoints; dialogues are stored in memory manager, not DB
- **Missing `get_character` by ID**: No endpoint to get a single character without knowing project_id
- **`goals` field in Character model**: Not exposed in any Pydantic schema — inaccessible via API
- **`initial_concept` field**: In Project model but never auto-populated or used by generation logic

---

## 7. Identified Issues & Risks

### Critical Issues

1. **Synchronous novel generation can block for minutes** (`generate-novel`) — can exceed reverse proxy timeouts and cause connection drops. Async version exists but sync is still available.

2. **Rate limiter uses in-memory state** — resets on restart, doesn't work in multi-worker deployments (gunicorn/uvicorn with workers > 1).

3. **Auth is disabled by default** — all API endpoints are open. `API_AUTH_ENABLED` defaults to `"false"`.

4. **`update_chapter` creates version on EVERY content change** including minor edits — no debounce or meaningful-change detection. Could bloat the `chapter_versions` table.

5. **`_run_novel_generation` creates its own DB session** — `SessionLocal()` without `get_db()` dependency. The session is properly closed in `finally`, but it bypasses FastAPI's session management.

### Medium Issues

6. **`other_character_ids` in `CharacterDialogueRequest`** is accepted but never used — dead parameter.

7. **Character generation sync vs async use different prompts** — sync uses `CHARACTER_USER_SIMPLE`, async uses `CHARACTER_USER`. This means the same request gives different quality results.

8. **`ExportRequest` model is defined but unused** — dead code.

9. **`Dialogue` SQLAlchemy model has no CRUD** — table may exist but is never written to via the character-dialogue endpoint (writes to memory manager instead).

10. **No database migrations** — uses `Base.metadata.create_all()` which doesn't handle schema changes to existing tables.

11. **`ChapterUpdate` accepts `status`** but no validation on allowed values — any string is accepted.

12. **`ProjectUpdate` accepts `status`** — same issue, no enum validation.

13. **`get_chapter_version` does not verify chapter_id matches** — could return versions from other chapters if version_id is known.

### Low Issues

14. **`goals` field on Character model** not exposed in any API schema — effectively dead column.

15. **`CharacterCreate` has no empty-name validation** — unlike `ProjectCreate` which strips and validates.

16. **No API versioning strategy** — all under `/api/v1/` but no mechanism to support v2.

17. **Async engine defined but unused** — `async_engine` and `AsyncSessionLocal` are created at startup but no endpoint uses them.

18. **Docx export creates temp files** — relies on atexit cleanup which may not run on crash.

19. **`content/quality` uses raw `dict`** for request body — no Pydantic validation.

20. **Rate limiter path matching** uses `endswith(("/health", "/minimax"))` which would incorrectly match paths like `/api/v1/something/health`.

### Architecture Observations

- **Singleton pattern for agents**: `WriterAgent`, `IntegrationAgent`, `MinimaxClient`, `ContextManager`, `MemoryManager` are instantiated at module level in `content.py` and `ai_generation.py`. This means shared state across all requests.
- **Mixed sync/async DB**: Endpoints use sync SQLAlchemy sessions despite being async functions. This blocks the event loop on DB operations.
- **Task manager is in-memory**: All task state is lost on restart. No persistence for async task results.
- **No OpenAPI schema customization**: FastAPI auto-generates docs but no custom examples or descriptions for most endpoints.
- **`project_id` type mismatch**: In `Project` model it's `Integer`, but in persistence models it's `String(50)` — the conversion (`str(project_id)`) is done ad-hoc in content/ai_generation code.

---

## Appendix: Complete Endpoint Summary Table

| # | Method | Path | Tag | Status | Auth | Rate Limit |
|---|--------|------|-----|--------|------|------------|
| 1 | POST | `/api/v1/projects` | 项目管理 | 201 | Optional | 60/min |
| 2 | GET | `/api/v1/projects` | 项目管理 | 200 | Optional | 60/min |
| 3 | GET | `/api/v1/projects/{id}` | 项目管理 | 200 | Optional | 60/min |
| 4 | PUT | `/api/v1/projects/{id}` | 项目管理 | 200 | Optional | 60/min |
| 5 | DELETE | `/api/v1/projects/{id}` | 项目管理 | 204 | Optional | 60/min |
| 6 | POST | `/api/v1/projects/{pid}/characters` | 角色管理 | 201 | Optional | 60/min |
| 7 | GET | `/api/v1/projects/{pid}/characters` | 角色管理 | 200 | Optional | 60/min |
| 8 | GET | `/api/v1/projects/{pid}/characters/{cid}` | 角色管理 | 200 | Optional | 60/min |
| 9 | PUT | `/api/v1/projects/{pid}/characters/{cid}` | 角色管理 | 200 | Optional | 60/min |
| 10 | DELETE | `/api/v1/projects/{pid}/characters/{cid}` | 角色管理 | 204 | Optional | 60/min |
| 11 | POST | `/api/v1/chapters` | 内容生成 | 201 | Optional | 60/min |
| 12 | GET | `/api/v1/projects/{pid}/chapters` | 内容生成 | 200 | Optional | 60/min |
| 13 | GET | `/api/v1/chapters/{cid}` | 内容生成 | 200 | Optional | 60/min |
| 14 | PUT | `/api/v1/chapters/{cid}` | 内容生成 | 200 | Optional | 60/min |
| 15 | DELETE | `/api/v1/chapters/{cid}` | 内容生成 | 204 | Optional | 60/min |
| 16 | POST | `/api/v1/content/generate` | 内容生成 | 200 | Optional | 60/min |
| 17 | POST | `/api/v1/content/generate-outline` | 内容生成 | 200 | Optional | 60/min |
| 18 | POST | `/api/v1/content/generate-novel` | 内容生成 | 200 | Optional | 60/min |
| 19 | POST | `/api/v1/content/generate-novel-async` | 内容生成 | 200 | Optional | 60/min |
| 20 | POST | `/api/v1/content/ai-edit` | 内容生成 | 200 | Optional | 60/min |
| 21 | GET | `/api/v1/chapters/{cid}/versions` | 内容生成 | 200 | Optional | 60/min |
| 22 | GET | `/api/v1/chapters/{cid}/versions/{vid}` | 内容生成 | 200 | Optional | 60/min |
| 23 | POST | `/api/v1/chapters/{cid}/restore/{vid}` | 内容生成 | 200 | Optional | 60/min |
| 24 | POST | `/api/v1/content/quality` | 内容生成 | 200 | Optional | 60/min |
| 25 | POST | `/api/v1/worldbuilding/generate` | AI辅助生成 | 200 | Optional | 60/min |
| 26 | POST | `/api/v1/worldbuilding/generate-async` | AI辅助生成 | 200 | Optional | 60/min |
| 27 | POST | `/api/v1/characters/generate` | AI辅助生成 | 200 | Optional | 60/min |
| 28 | POST | `/api/v1/characters/generate-async` | AI辅助生成 | 200 | Optional | 60/min |
| 29 | POST | `/api/v1/interact/character-dialogue` | AI辅助生成 | 200 | Optional | 60/min |
| 30 | GET | `/api/v1/tasks/{tid}` | AI辅助生成 | 200 | Optional | 60/min |
| 31 | GET | `/api/v1/tasks` | AI辅助生成 | 200 | Optional | 60/min |
| 32 | GET | `/api/v1/health/minimax` | AI辅助生成 | 200 | Optional | Exempt |
| 33 | GET | `/api/v1/export/project/{pid}/txt` | 导出 | 200 | Optional | 10/min |
| 34 | GET | `/api/v1/export/project/{pid}/docx` | 导出 | 200 | Optional | 10/min |
| 35 | GET | `/api/v1/export/project/{pid}/markdown` | 导出 | 200 | Optional | 10/min |
| 36 | GET | `/` | Root | 200 | None | None |
| 37 | GET | `/health` | Root | 200 | None | Exempt |

**Total: 37 endpoints** (5 project, 5 character, 14 content, 8 AI generation, 3 export, 2 root)
