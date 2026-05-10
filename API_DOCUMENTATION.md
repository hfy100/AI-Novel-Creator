# API 文档

## 概述

- Base URL: `http://localhost:8000/api/v1`
- 数据格式: JSON
- 交互式文档: [Swagger UI](http://localhost:8000/docs) | [ReDoc](http://localhost:8000/redoc)

---

## 认证

所有 API 请求需要在 Header 中携带 API Key：

```
X-API-Key: your-api-key
```

API Key 通过环境变量 `API_KEYS` 配置（逗号分隔多个 Key）。未配置时所有请求返回 503。

---

## 通用响应格式

### 成功响应

各端点返回对应的数据结构，通常包含 `status: "success"` 字段。

### 列表响应（分页）

```json
{
  "items": [...],
  "total": 100
}
```

### 错误响应

```json
{
  "detail": "错误描述信息"
}
```

### HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 204 | 删除成功（无响应体） |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 422 | 请求体验证失败 |
| 429 | 当前任务过多，请稍后重试 |
| 500 | 服务器内部错误 |
| 502 | AI 生成内容为空 |
| 503 | AI 服务暂时不可用 |
| 504 | AI 处理超时 |

---

## 端点列表

---

### 项目管理

#### POST /api/v1/projects

创建新项目。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 项目名称（最大200字符，不能为空） |
| genre | string | 否 | 题材类型（最大50字符） |
| theme | string | 否 | 主题（最大100字符） |
| description | string | 否 | 项目描述 |
| world_setting | object | 否 | 世界观设定 |
| initial_concept | string | 否 | 初始概念 |

**响应** `201`:

```json
{
  "id": 1,
  "name": "我的小说",
  "genre": "fantasy",
  "theme": "冒险",
  "description": "小说描述",
  "world_setting": {},
  "initial_concept": "初始概念",
  "status": "draft",
  "created_at": "2026-05-03T10:00:00",
  "updated_at": "2026-05-03T10:00:00"
}
```

---

#### GET /api/v1/projects

获取项目列表（分页）。

**查询参数**:

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| skip | int | 0 | 跳过数量 |
| limit | int | 100 | 每页数量 |

**响应**:

```json
{
  "items": [
    { "id": 1, "name": "我的小说", "status": "draft", ... }
  ],
  "total": 1
}
```

---

#### GET /api/v1/projects/{project_id}

获取项目详情。

**路径参数**: `project_id` (int)

**响应**: 项目对象（同创建响应）

---

#### PUT /api/v1/projects/{project_id}

更新项目。仅传入需要更新的字段。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 否 | 项目名称 |
| genre | string | 否 | 题材类型 |
| theme | string | 否 | 主题 |
| description | string | 否 | 描述 |
| world_setting | object | 否 | 世界观设定 |
| initial_concept | string | 否 | 初始概念 |
| status | string | 否 | 状态 |

**响应**: 更新后的项目对象

---

#### DELETE /api/v1/projects/{project_id}

删除项目。

**响应** `204`: 无响应体

---

### 角色管理

#### POST /api/v1/projects/{project_id}/characters

在指定项目下创建角色。

**路径参数**: `project_id` (int)

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 角色名称（最大100字符） |
| role | string | 否 | 角色类型（最大50字符） |
| basic_info | object | 否 | 基本信息 |
| personality | object | 否 | 性格特征 |
| background | string | 否 | 背景故事 |
| motivation | string | 否 | 动机 |
| speech_style | string | 否 | 说话风格 |

**响应** `201`:

```json
{
  "id": 1,
  "project_id": 1,
  "name": "张三",
  "role": "主角",
  "basic_info": {},
  "personality": {},
  "background": "背景故事",
  "motivation": "动机",
  "speech_style": "正常",
  "created_at": "2026-05-03T10:00:00",
  "updated_at": "2026-05-03T10:00:00"
}
```

---

#### GET /api/v1/projects/{project_id}/characters

获取项目的角色列表（分页）。

**查询参数**:

| 参数 | 类型 | 默认值 | 范围 | 说明 |
|------|------|--------|------|------|
| skip | int | 0 | >=0 | 跳过数量 |
| limit | int | 100 | 1-500 | 每页数量 |

**响应**:

```json
{
  "items": [...],
  "total": 5
}
```

---

#### GET /api/v1/projects/{project_id}/characters/{character_id}

获取角色详情。

---

#### PUT /api/v1/projects/{project_id}/characters/{character_id}

更新角色。仅传入需要更新的字段。

---

#### DELETE /api/v1/projects/{project_id}/characters/{character_id}

删除角色。

**响应** `204`: 无响应体

---

### 章节管理

#### POST /api/v1/chapters

创建章节。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 所属项目ID |
| title | string | 是 | 章节标题（最大200字符） |
| summary | string | 否 | 章节摘要 |
| outline | object | 否 | 章节大纲 |

**响应** `201`:

```json
{
  "id": 1,
  "project_id": 1,
  "title": "第一章",
  "summary": "章节摘要",
  "outline": {},
  "content": null,
  "order": 1,
  "word_count": 0,
  "status": "draft"
}
```

---

#### GET /api/v1/projects/{project_id}/chapters

获取项目的章节列表（分页）。

**查询参数**: `skip` (默认0), `limit` (默认100, 1-500)

**响应**:

```json
{
  "items": [...],
  "total": 10
}
```

---

#### GET /api/v1/chapters/{chapter_id}

获取章节详情。

---

#### PUT /api/v1/chapters/{chapter_id}

更新章节。更新内容时自动创建版本快照，并重新计算字数。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 标题 |
| summary | string | 否 | 摘要 |
| outline | object | 否 | 大纲 |
| content | string | 否 | 内容（更新时自动计算 word_count 并创建版本） |
| word_count | int | 否 | 字数 |
| status | string | 否 | 状态 |

---

#### DELETE /api/v1/chapters/{chapter_id}

删除章节。

**响应** `204`: 无响应体

---

### 章节版本管理

#### GET /api/v1/chapters/{chapter_id}/versions

获取章节的版本历史列表。

**响应**:

```json
{
  "chapter_id": 1,
  "current_title": "第一章",
  "current_word_count": 3000,
  "versions": [
    {
      "id": 1,
      "version_number": 1,
      "title": "第一章",
      "word_count": 2800,
      "created_at": "2026-05-03T10:00:00"
    }
  ],
  "total_versions": 1
}
```

---

#### GET /api/v1/chapters/{chapter_id}/versions/{version_id}

获取特定版本的完整内容。

**响应**:

```json
{
  "id": 1,
  "chapter_id": 1,
  "version_number": 1,
  "title": "第一章",
  "content": "章节内容...",
  "word_count": 2800,
  "created_at": "2026-05-03T10:00:00"
}
```

---

#### POST /api/v1/chapters/{chapter_id}/restore/{version_id}

将章节恢复到指定版本。恢复前会自动备份当前内容为新版本。

**响应**:

```json
{
  "status": "success",
  "message": "已恢复到版本 1",
  "chapter": {
    "id": 1,
    "title": "第一章",
    "word_count": 2800
  }
}
```

---

### 大纲管理

#### GET /api/v1/projects/{project_id}/outlines

获取项目的大纲列表（按 order 排序）。

**响应**: Outline 对象数组

```json
[
  {
    "id": 1,
    "project_id": 1,
    "title": "第一章大纲",
    "description": "描述",
    "order": 1,
    "chapter_id": null,
    "status": "draft",
    "estimated_word_count": 3000,
    "created_at": "2026-05-03T10:00:00",
    "updated_at": "2026-05-03T10:00:00"
  }
]
```

---

#### POST /api/v1/outlines

创建大纲。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 所属项目ID |
| title | string | 是 | 大纲标题（最大200字符） |
| description | string | 否 | 大纲描述 |
| order | int | 否 | 排序（默认自动递增） |
| estimated_word_count | int | 否 | 预估字数 |

**响应** `201`: Outline 对象

---

#### GET /api/v1/outlines/{outline_id}

获取大纲详情。

---

#### PUT /api/v1/outlines/{outline_id}

更新大纲。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 标题 |
| description | string | 否 | 描述 |
| order | int | 否 | 排序 |
| status | string | 否 | 状态 |
| estimated_word_count | int | 否 | 预估字数 |

---

#### DELETE /api/v1/outlines/{outline_id}

删除大纲。

**响应** `204`: 无响应体

---

#### POST /api/v1/outlines/{outline_id}/convert

将大纲转化为章节。转化后大纲状态变为 `converted`，并关联新章节。

**响应**:

```json
{
  "status": "success",
  "chapter_id": 5,
  "message": "大纲已转化为章节 (ID: 5)"
}
```

---

#### PUT /api/v1/outlines/reorder

批量更新大纲排序。

**请求体**:

```json
{
  "items": [
    { "id": 1, "order": 2 },
    { "id": 2, "order": 1 }
  ]
}
```

**响应**:

```json
{
  "status": "success",
  "message": "已更新 2 个大纲的排序"
}
```

---

### 时间线管理

#### GET /api/v1/projects/{project_id}/timeline-events

获取项目的时间线事件列表。

**响应**: TimelineEvent 对象数组

```json
[
  {
    "id": 1,
    "project_id": 1,
    "title": "出发冒险",
    "description": "主角离开家乡",
    "time_period": "第一年春",
    "event_type": "plot",
    "related_characters": ["张三"],
    "order": 1,
    "created_at": "2026-05-03T10:00:00",
    "updated_at": "2026-05-03T10:00:00"
  }
]
```

---

#### POST /api/v1/projects/{project_id}/timeline-events

创建时间线事件。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 是 | 事件标题（最大200字符） |
| description | string | 否 | 事件描述 |
| time_period | string | 否 | 时间段 |
| event_type | string | 否 | 事件类型（默认 "plot"） |
| related_characters | string[] | 否 | 关联角色 |
| order | int | 否 | 排序（默认自动递增） |

**响应** `201`: TimelineEvent 对象

---

#### GET /api/v1/timeline-events/{event_id}

获取时间线事件详情。

---

#### PUT /api/v1/timeline-events/{event_id}

更新时间线事件。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 标题 |
| description | string | 否 | 描述 |
| time_period | string | 否 | 时间段 |
| event_type | string | 否 | 事件类型 |
| related_characters | string[] | 否 | 关联角色 |
| order | int | 否 | 排序 |

---

#### DELETE /api/v1/timeline-events/{event_id}

删除时间线事件。

**响应** `204`: 无响应体

---

#### PUT /api/v1/projects/{project_id}/timeline-events/reorder

批量更新时间线事件排序。

**请求体**:

```json
{
  "items": [
    { "id": 1, "order": 2 },
    { "id": 2, "order": 1 }
  ]
}
```

---

### 内容生成

#### POST /api/v1/content/generate

生成单章节内容（同步）。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| chapter_outline | object | 否 | 章节大纲 |
| characters | int[] | 否 | 角色ID列表 |
| style | string | 否 | 写作风格（默认 "文学性强的小说风格"） |
| word_count | int | 否 | 目标字数（默认 3000） |

**响应**:

```json
{
  "status": "success",
  "content": "生成的小说内容...",
  "word_count": 3000
}
```

---

#### POST /api/v1/content/generate-novel

生成完整小说（同步）。自动生成大纲、逐章生成内容，并在字数不足时自动补充章节。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| target_word_count | int | 否 | 目标总字数（默认 10000） |
| chapters_count | int | 否 | 章节数（默认 5） |
| style | string | 否 | 写作风格（默认 "文学性强的小说风格"） |

**响应**:

```json
{
  "status": "success",
  "project_id": 1,
  "total_word_count": 10500,
  "chapters": [
    { "chapter_id": 1, "title": "第一章", "word_count": 2100, "order": 1 }
  ],
  "message": "小说生成完成，共5章，总字数10500"
}
```

---

#### POST /api/v1/content/generate-novel-async

异步生成完整小说。返回任务 ID，可通过任务状态接口轮询进度。

**请求体**: 同 `generate-novel`

**响应**:

```json
{
  "task_id": "abc-123",
  "status": "pending",
  "message": "小说生成任务已创建，请通过 /api/v1/tasks/{task_id} 查询进度"
}
```

---

#### POST /api/v1/content/generate-outline

生成章节大纲。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| target_word_count | int | 否 | 目标总字数（默认 10000） |
| chapters_count | int | 否 | 章节数（默认 5） |
| style | string | 否 | 写作风格 |

**响应**:

```json
{
  "status": "success",
  "outline": "...",
  "project_id": 1,
  "chapters_count": 5
}
```

---

### AI 编辑

#### POST /api/v1/content/ai-edit

AI 辅助内容编辑。支持多种编辑操作。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| action | string | 是 | 操作类型 |
| content | string | 是 | 待编辑内容 |
| project_id | int | 是 | 项目ID |
| style | string | 否 | 写作风格（默认 "文学性强的小说风格"） |
| character_name | string | 否 | 角色名（仅 character_voice 操作） |
| custom_instruction | string | 否 | 自定义指令 |

**支持的 action 值**:

| action | 说明 |
|--------|------|
| polish | 润色内容 |
| expand | 扩展内容（1.5-2倍） |
| continue | 续写内容 |
| check_consistency | 检查逻辑一致性 |
| generate_dialogue | 生成角色对话 |
| style_check | 检查写作风格一致性 |
| plot_suggest | 情节发展建议 |
| character_voice | 以角色语气改写内容 |

**响应**:

```json
{
  "status": "success",
  "content": "编辑后的内容...",
  "action": "polish",
  "original_word_count": 1000,
  "new_word_count": 1050
}
```

---

### 内容质量分析

#### POST /api/v1/content/quality

分析内容质量指标。

**请求体**:

```json
{
  "content": "待分析的小说内容..."
}
```

**响应**:

```json
{
  "status": "success",
  "metrics": { ... }
}
```

---

### AI 辅助生成

#### POST /api/v1/worldbuilding/generate

生成世界观设定（同步）。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| concept | string | 否 | 世界概念（默认 "默认世界概念"） |
| genre | string | 否 | 题材（默认 "fantasy"） |
| themes | string[] | 否 | 主题列表 |

**响应**:

```json
{
  "status": "success",
  "world_setting": "生成的世界观设定...",
  "model": "unknown"
}
```

---

#### POST /api/v1/worldbuilding/generate-async

异步生成世界观设定。

**请求体**: 同上

**响应**:

```json
{
  "task_id": "abc-123",
  "status": "pending",
  "message": "世界观生成任务已创建，请通过 /api/v1/tasks/{task_id} 查询进度"
}
```

---

#### POST /api/v1/characters/generate

AI 生成角色设定（同步）。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| role | string | 否 | 角色类型（默认 "主角"） |
| story_context | string | 否 | 故事上下文 |
| genre | string | 否 | 题材（默认 "fantasy"） |

**响应**:

```json
{
  "status": "success",
  "character_profile": "生成的角色设定...",
  "model": "unknown"
}
```

---

#### POST /api/v1/characters/generate-async

异步生成角色设定。

**请求体**: 同上

**响应**: 异步任务响应

---

#### POST /api/v1/interact/character-dialogue

生成角色对话。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| character_id | int | 是 | 角色ID |
| situation | string | 是 | 对话情境 |
| other_character_ids | int[] | 否 | 其他角色ID |
| dialogue_history | object[] | 否 | 对话历史（每项含 character, dialogue 字段） |
| world_setting | string | 否 | 世界观设定 |

**响应**:

```json
{
  "status": "success",
  "dialogue": "生成的对话内容...",
  "character_name": "张三",
  "model": "unknown"
}
```

---

#### POST /api/v1/interact/roleplay-scene

生成多角色演绎场景（至少需要 2 个角色）。

**请求体**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| project_id | int | 是 | 项目ID |
| character_ids | int[] | 是 | 参与角色ID列表（至少2个） |
| scenario | string | 是 | 场景设定 |
| direction | string | 否 | 导演指示 |
| history | object[] | 否 | 历史场景记录 |

**响应**:

```json
{
  "status": "success",
  "scene": "生成的场景内容...",
  "characters": ["张三", "李四"],
  "model": "unknown"
}
```

---

### 任务管理

#### GET /api/v1/tasks

列出所有任务（含已完成任务）。

**响应**:

```json
{
  "tasks": [
    {
      "task_id": "abc-123",
      "type": "novel",
      "status": "completed",
      "progress": 1.0,
      "result": { ... },
      "error": null,
      "created_at": 1234567890.0,
      "started_at": 1234567890.1,
      "completed_at": 1234567900.0
    }
  ]
}
```

---

#### GET /api/v1/tasks/{task_id}

查询异步任务状态与进度。

**响应**:

```json
{
  "task_id": "abc-123",
  "type": "worldbuilding",
  "status": "running",
  "progress": 0.5,
  "result": null,
  "error": null,
  "created_at": 1234567890.0,
  "started_at": 1234567890.1,
  "completed_at": null
}
```

**任务状态值**: `pending` → `running` → `completed` / `failed`

---

### 导出

#### GET /api/v1/export/project/{project_id}/txt

导出项目为 TXT 纯文本文件。

**响应**: `text/plain` 文件下载

---

#### GET /api/v1/export/project/{project_id}/docx

导出项目为 Word 文档（.docx）。需要安装 `python-docx`。

**响应**: `application/vnd.openxmlformats-officedocument.wordprocessingml.document` 文件下载

---

#### GET /api/v1/export/project/{project_id}/markdown

导出项目为 Markdown 文件。

**响应**: `text/markdown` 文件下载

---

### 数据管理

#### GET /api/v1/data/backup/all

导出所有项目的完整备份（JSON 文件）。

**响应**: JSON 文件下载，包含所有项目的项目信息、角色、章节、大纲、时间线数据。

---

#### GET /api/v1/data/backup/project/{project_id}

导出单个项目的完整备份（JSON 文件）。

**响应**:

```json
{
  "metadata": {
    "version": "1.0",
    "created_at": "2026-05-03T10:00:00",
    "project_name": "我的小说",
    "project_id": 1,
    "item_counts": {
      "characters": 3,
      "chapters": 10,
      "outlines": 10,
      "timeline_events": 5
    }
  },
  "project": { ... },
  "characters": [...],
  "chapters": [...],
  "outlines": [...],
  "timeline_events": [...]
}
```

---

#### POST /api/v1/data/restore

从备份 JSON 恢复项目。创建新项目（不使用原 ID），恢复所有关联数据。

**请求体**: 备份 JSON 数据（同备份导出格式）

**响应**:

```json
{
  "success": true,
  "message": "项目恢复成功",
  "project_id": 2,
  "project_name": "我的小说 (恢复)",
  "restored_items": {
    "characters": 3,
    "chapters": 10,
    "outlines": 10,
    "timeline_events": 5
  }
}
```

---

### 健康检查

#### GET /api/v1/health

通用健康检查（不调用 AI API）。

**响应**:

```json
{
  "status": "healthy",
  "api_configured": true,
  "database": true
}
```

---

#### GET /api/v1/health/minimax

检查 Minimax API 配置状态与数据库连接。

**响应**:

```json
{
  "status": "healthy",
  "api_configured": true,
  "database": true
}
```
