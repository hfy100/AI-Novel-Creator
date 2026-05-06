# 开发规范

## 代码风格

### Python 代码规范

- 使用 Black 进行代码格式化
- 使用 isort 管理导入
- 使用 flake8 进行代码检查
- 使用 mypy 进行类型检查

### JavaScript/TypeScript 代码规范

- 使用 Prettier 进行代码格式化
- 使用 ESLint 进行代码检查
- 遵循 Airbnb JavaScript Style Guide

## Git 提交规范

使用 Conventional Commits:

```
<type>(<scope>): <subject>

类型：
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式（不影响功能）
- refactor: 重构
- test: 测试相关
- chore: 构建/工具

示例：
feat(backend): 添加 Minimax API 客户端
fix(frontend): 修复角色对话显示问题
docs: 更新 README
```

## 分支策略

- `main`: 生产环境分支，受保护
- `develop`: 开发分支
- `feature/*`: 功能开发分支
- `fix/*`: 修复分支
- `hotfix/*`: 紧急修复分支

## 代码审查

- 所有代码变更必须经过 Code Review
- 至少需要 1 人 Approve
- CI/CD 检查必须通过

## 文档标准

- 所有公共模块必须有文档字符串
- API 端点必须有完整的 OpenAPI 文档
- 功能变更必须更新相关文档
