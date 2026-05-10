# Alembic 数据库迁移配置

## 概述

Alembic 是 SQLAlchemy 的数据库迁移工具，支持版本化的数据库迁移。

## 初始化步骤

### 1. 安装 Alembic

```bash
cd backend
pip install alembic
pip install pymysql  # 如果使用 MySQL
```

### 2. 初始化 Alembic

```bash
alembic init migrations
```

### 3. 配置 alembic.ini

编辑 `backend/alembic.ini`：

```ini
[alembic]
script_location = migrations
prepend_sys_path = .
sqlalchemy.url = sqlite:///../novel_creator.db  # 或你的数据库 URL

[post_write_hooks]
```

### 4. 配置 env.py

编辑 `backend/migrations/env.py`，添加模型引用：

```python
from models.project import Project
from models.chapter import Chapter
from models.character import Character
from models.outline import Outline
from models.persistence import PersistedContext, PersistedMemory, PersistedHistory, TaskResult

target_metadata = Base.metadata
```

### 5. 创建初始迁移

```bash
alembic revision --autogenerate -m "initial migration"
```

### 6. 应用迁移

```bash
alembic upgrade head
```

## 常用命令

| 命令 | 说明 |
|------|------|
| `alembic revision -m "message"` | 创建新迁移 |
| `alembic revision --autogenerate -m "message"` | 自动检测变更 |
| `alembic upgrade head` | 升级到最新版本 |
| `alembic downgrade -1` | 回退一个版本 |
| `alembic history` | 查看迁移历史 |
| `alembic current` | 查看当前版本 |

## 集成到 CI/CD

在 `.github/workflows/ci.yml` 中添加：

```yaml
- name: Run database migrations
  run: |
    cd backend
    alembic upgrade head
```

## 当前数据库模型

项目使用以下数据库模型（位于 `models/` 目录）：

- `Project` - 项目表
- `Chapter` - 章节表
- `Character` - 角色表
- `Outline` - 大纲表
- `PersistedContext` - 持久化上下文
- `PersistedMemory` - 持久化记忆
- `PersistedHistory` - 持久化历史
- `TaskResult` - 任务结果（新增）

## 注意事项

1. 首次初始化需要手动运行 `alembic init migrations`
2. 每次模型变更后运行 `alembic revision --autogenerate`
3. 提交迁移脚本到版本控制
4. 生产环境使用 `--sql` 参数检查生成的 SQL