# API 文档

## 概述

- Base URL: `http://localhost:8000/api/v1`
- 认证: 当前版本无需认证
- 数据格式: JSON

---

## 项目管理 API

### 创建项目

```http
POST /api/v1/projects
Content-Type: application/json

{
  "title": "我的小说",
  "description": "小说描述",
  "genre": "fantasy",
  "story_premise": "故事前提",
  "world_setting": "世界观设定"
}
```

**响应示例**:
```json
{
  "id": 1,
  "title": "我的小说",
  "description": "小说描述",
  "genre": "fantasy",
  "created_at": "2026-05-03T10:00:00Z",
  "updated_at": "2026-05-03T10:00:00Z"
}
```

---

### 获取项目列表

```http
GET /api/v1/projects
```

**响应示例**:
```json
[
  {
    "id": 1,
    "title": "我的小说",
    "description": "小说描述",
    "genre": "fantasy"
  }
]
```

---

### 获取项目详情

```http
GET /api/v1/projects/{project_id}
```

---

### 更新项目

```http
PUT /api/v1/projects/{project_id}
Content-Type: application/json

{
  "title": "更新后的标题",
  "description": "更新后的描述",
  "genre": "scifi",
  "story_premise": "新的故事前提",
  "world_setting": "新的世界观"
}
```

---

### 删除项目

```http
DELETE /api/v1/projects/{project_id}
```

---

## 角色管理 API

### 创建角色

```http
POST /api/v1/characters
Content-Type: application/json

{
  "project_id": 1,
  "name": "张三",
  "description": "角色描述",
  "personality": "性格特点",
  "background": "背景故事",
  "traits": {
    "bravery": 80,
    "wisdom": 60,
    "charm": 70
  }
}
```

---

### 获取项目角色列表

```http
GET /api/v1/projects/{project_id}/characters
```

---

### 获取角色详情

```http
GET /api/v1/characters/{character_id}
```

---

### 更新角色

```http
PUT /api/v1/characters/{character_id}
Content-Type: application/json

{
  "name": "张三",
  "description": "更新后的描述",
  "personality": "更新后的性格"
}
```

---

### 删除角色

```http
DELETE /api/v1/characters/{character_id}
```

---

## 内容管理 API

### 创建章节

```http
POST /api/v1/chapters
Content-Type: application/json

{
  "project_id": 1,
  "title": "第一章",
  "content": "章节内容...",
  "chapter_number": 1
}
```

---

### 获取章节列表

```http
GET /api/v1/projects/{project_id}/chapters
```

---

### 获取章节详情

```http
GET /api/v1/chapters/{chapter_id}
```

---

### 更新章节

```http
PUT /api/v1/chapters/{chapter_id}
Content-Type: application/json

{
  "title": "第一章",
  "content": "更新后的内容..."
}
```

---

### 删除章节

```http
DELETE /api/v1/chapters/{chapter_id}
```

---

## AI 生成 API

### 生成世界观

```http
POST /api/v1/worldbuilding/generate
Content-Type: application/json

{
  "prompt": "一个魔法世界",
  "project_id": 1,
  "temperature": 0.7
}
```

**响应示例**:
```json
{
  "content": "在这个世界里，魔法是一种基本力量...",
  "model": "MiniMax-M2.7",
  "usage": {
    "prompt_tokens": 50,
    "completion_tokens": 200
  }
}
```

---

### 生成角色

```http
POST /api/v1/characters/generate
Content-Type: application/json

{
  "prompt": "一个勇敢的骑士",
  "project_id": 1
}
```

---

### 角色对话生成

```http
POST /api/v1/interact/character-dialogue
Content-Type: application/json

{
  "project_id": 1,
  "character_ids": [1, 2],
  "scene": "在酒吧里",
  "prompt": "他们在讨论什么？",
  "max_turns": 5
}
```

**响应示例**:
```json
{
  "dialogues": [
    {
      "character_id": 1,
      "character_name": "张三",
      "content": "今天天气真好..."
    },
    {
      "character_id": 2,
      "character_name": "李四",
      "content": "是啊，适合冒险。"
    }
  ]
}
```

---

### 内容生成

```http
POST /api/v1/content/generate
Content-Type: application/json

{
  "project_id": 1,
  "prompt": "续写故事",
  "system_prompt": "你是一个小说家...",
  "temperature": 0.7,
  "max_tokens": 1000
}
```

---

### 内容整合

```http
POST /api/v1/content/integrate
Content-Type: application/json

{
  "project_id": 1,
  "dialogue_history": [...],
  "style": "literary"
}
```

---

### 健康检查

```http
GET /health
```

**响应**:
```json
{
  "status": "healthy"
}
```

---

## 错误响应

所有错误响应格式:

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
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 422 | 验证失败 |
| 500 | 服务器内部错误 |

---

## 交互式文档

启动后端服务后，访问:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
