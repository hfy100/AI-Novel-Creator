# API 设计文档

## 概述

本文档定义了多Agent协作小说创作平台的所有 RESTful API。

## 基础信息

- **Base URL**: `http://localhost:8000`
- **API 前缀**: `/api/v1`
- **内容类型**: `application/json`
- **认证**: TBD (预留)

## 项目管理 API

### 创建项目

```
POST /api/v1/projects
```

**请求体:**
```json
{
  "name": "我的小说",
  "genre": "fantasy",
  "theme": "冒险",
  "description": "一个关于魔法世界的故事",
  "world_setting": {},
  "initial_concept": "主角发现自己有魔法能力"
}
```

**响应 (200 OK):**
```json
{
  "id": 1,
  "name": "我的小说",
  "genre": "fantasy",
  "theme": "冒险",
  "description": "一个关于魔法世界的故事",
  "world_setting": {},
  "initial_concept": "主角发现自己有魔法能力",
  "created_at": "2026-05-03T10:00:00Z",
  "updated_at": "2026-05-03T10:00:00Z"
}
```

### 获取项目列表

```
GET /api/v1/projects
```

**响应 (200 OK):**
```json
{
  "items": [
    {
      "id": 1,
      "name": "我的小说",
      "genre": "fantasy",
      "theme": "冒险",
      "created_at": "2026-05-03T10:00:00Z",
      "updated_at": "2026-05-03T10:00:00Z"
    }
  ],
  "total": 1
}
```

### 获取项目详情

```
GET /api/v1/projects/{id}
```

**响应 (200 OK):**
```json
{
  "id": 1,
  "name": "我的小说",
  "genre": "fantasy",
  "theme": "冒险",
  "description": "一个关于魔法世界的故事",
  "world_setting": {
    "world_name": "魔法大陆",
    "world_type": "fantasy"
  },
  "initial_concept": "主角发现自己有魔法能力",
  "characters": [
    {
      "id": 1,
      "name": "主角",
      "role": "protagonist"
    }
  ],
  "chapters": [
    {
      "id": 1,
      "title": "第一章",
      "order": 1
    }
  ],
  "created_at": "2026-05-03T10:00:00Z",
  "updated_at": "2026-05-03T10:00:00Z"
}
```

### 更新项目

```
PUT /api/v1/projects/{id}
```

**请求体:**
```json
{
  "name": "更新的小说名称",
  "world_setting": {
    "world_name": "魔法大陆",
    "world_type": "fantasy",
    "geography": {}
  }
}
```

### 删除项目

```
DELETE /api/v1/projects/{id}
```

**响应 (204 No Content)**

---

## 角色管理 API

### 创建角色

```
POST /api/v1/projects/{project_id}/characters
```

**请求体:**
```json
{
  "name": "主角",
  "role": "protagonist",
  "basic_info": {
    "age": 18,
    "gender": "male",
    "appearance": "高大英俊"
  },
  "personality": {
    "traits": ["勇敢", "善良"],
    "strengths": ["坚毅", "智慧"],
    "weaknesses": ["冲动"]
  },
  "background": "来自一个小山村",
  "motivation": "寻找自己的身世",
  "speech_style": "简洁有力"
}
```

### 获取角色列表

```
GET /api/v1/projects/{project_id}/characters
```

### 获取角色详情

```
GET /api/v1/projects/{project_id}/characters/{character_id}
```

### 更新角色

```
PUT /api/v1/projects/{project_id}/characters/{character_id}
```

### 删除角色

```
DELETE /api/v1/projects/{project_id}/characters/{character_id}
```

---

## AI 辅助 API

### 生成世界观

```
POST /api/v1/worldbuilding/generate
```

**请求体:**
```json
{
  "project_id": 1,
  "concept": "魔法世界",
  "genre": "fantasy",
  "themes": ["冒险", "友情"]
}
```

**响应:**
```json
{
  "status": "success",
  "world_setting": {
    "world_name": "艾泽拉斯",
    "world_type": "fantasy",
    "geography": {}
  }
}
```

### 生成角色

```
POST /api/v1/characters/generate
```

**请求体:**
```json
{
  "project_id": 1,
  "role": "protagonist",
  "story_context": "魔法世界",
  "genre": "fantasy"
}
```

### 角色对话

```
POST /api/v1/interact/character-dialogue
```

**请求体:**
```json
{
  "project_id": 1,
  "character_id": 1,
  "situation": "第一次到达魔法学院",
  "other_characters": [2, 3]
}
```

---

## 内容生成 API

### 生成内容

```
POST /api/v1/content/generate
```

**请求体:**
```json
{
  "project_id": 1,
  "chapter_outline": {
    "chapter_number": 1,
    "title": "第一章",
    "summary": "主角到达魔法学院"
  },
  "characters": [1, 2],
  "style": "文学性强的小说风格",
  "word_count": 3000
}
```

**响应:**
```json
{
  "status": "success",
  "content": "第一章正文...",
  "word_count": 2950
}
```

### 整合内容

```
POST /api/v1/content/integrate
```

**请求体:**
```json
{
  "project_id": 1,
  "interaction_history": [...],
  "character_profiles": [...]
}
```

---

## 编辑优化 API

### 优化内容

```
POST /api/v1/content/optimize
```

**请求体:**
```json
{
  "original_content": "原文...",
  "optimization_type": "style",
  "style_requirements": "文学性强"
}
```

---

## 错误响应

### 400 Bad Request

```json
{
  "detail": "Invalid input data"
}
```

### 404 Not Found

```json
{
  "detail": "Resource not found"
}
```

### 500 Internal Server Error

```json
{
  "detail": "An error occurred while processing your request"
}
```
