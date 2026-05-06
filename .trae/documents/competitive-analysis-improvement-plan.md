# AI小说创作工具竞品分析与改进计划

## 一、研究概述

基于对GitHub开源项目和商业平台的全面搜索，识别出以下**8个核心竞品项目**，按相关性排序：

| # | 项目名称 | 类型 | 技术栈 | 相关性 |
|---|---------|------|--------|--------|
| 1 | **NovelForge (RhythmicWave)** | 开源 | Python + Pydantic + JSON Schema | ⭐⭐⭐⭐⭐ 最高 |
| 2 | **WenShape文枢** | 开源 | TypeScript + Context Engineering | ⭐⭐⭐⭐⭐ |
| 3 | **webnovel-writer** | 开源 | Claude Code + RAG + 双Agent | ⭐⭐⭐⭐ |
| 4 | **novel-forge (Milimo)** | 开源 | Python + pydantic-ai + pydantic-graph | ⭐⭐⭐⭐ |
| 5 | **BMad Book Builder** | 开源 | 8 Agent + 17 Workflow | ⭐⭐⭐⭐ |
| 6 | **Novel Studio (Copilot CLI)** | 开源 | 13 Agent + AGENTS.md | ⭐⭐⭐ |
| 7 | **Morpheus** | 开源 | React + FastAPI + ReactFlow | ⭐⭐⭐⭐⭐ |
| 8 | **Sudowrite / NovelAI** | 商业 | SaaS闭源 | ⭐⭐⭐ |

---

## 二、竞品深度分析

### 2.1 NovelForge (RhythmicWave) — 最相关竞品

**架构亮点：**
- **卡片式创作系统**：所有内容（世界观、角色、章节、场景）都是"卡片"，每张卡片可定义JSON Schema，AI生成按结构校验
- **指令流式生成**：字段粒度的流式填充，而非一次性整段生成
- **上下文注入 @DSL**：通过 `@角色名` `@世界观` 等语法精准引用项目数据
- **知识图谱**：维护角色关系图谱，支持一致性检查
- **工作流系统**：代码式工作流 + 可视化编辑 + 触发器 + Agent自动编写工作流
- **灵感助手Agent**：可持续对话、引用卡片、调用工具修改内容

**可借鉴点：**
1. **Schema驱动的结构化生成** — 我们当前AI输出是自由格式，需要更严格的输出约束
2. **卡片式知识管理** — 比我们的纯文本世界观更系统化
3. **工作流编排** — 可自动化的创作流程（如"生成大纲→审核→修正→生成正文"）

### 2.2 WenShape文枢 — 上下文工程系统

**架构亮点：**
- **上下文工程（Context Engineering）**：核心解决"LLM遗忘早期设定"问题
- **编排式上下文注入**：自动选择相关上下文注入到生成请求中
- **深度上下文感知**：跨数万字叙事时保持一致性

**可借鉴点：**
1. **智能上下文选择** — 我们的ContextManager是简单追加，需要实现相关性检索
2. **上下文窗口优化** — 长篇小说生成时自动截取最相关的历史内容

### 2.3 webnovel-writer — 长篇网文系统

**架构亮点：**
- **双Agent架构**：Context Agent（管理上下文）+ Writer Agent（写内容）
- **RAG检索增强**：基于向量数据库的记忆检索
- **追读力系统**：Hook/爽点/微兑现/债务追踪
- **伏笔管理**：自动追踪待回收伏笔
- **37个网文题材模板**
- **可视化Dashboard**：项目状态、实体图谱、章节内容、追读力数据

**可借鉴点：**
1. **RAG记忆系统** — 用向量检索替代我们的关键词搜索
2. **追读力系统** — 独特的网文质量评估维度
3. **伏笔追踪** — 对长篇创作极有价值
4. **题材模板** — 降低用户使用门槛

### 2.4 novel-forge (Milimo) — Graph驱动平台

**架构亮点：**
- **40+节点的持久化Graph工作流**：从市场分析到出版准备
- **pydantic-ai + pydantic-graph**：类型安全的多Agent协调
- **迭代反馈循环**：Agent间结构化反馈，支持多轮修正
- **质量指标**：可读性评分(Flesch-Kincaid等)、对话比例、描写密度
- **版本控制**：完整的状态和章节版本历史
- **多格式导出**：Markdown, EPUB, PDF, DOCX
- **Streamlit UI**：实时进度、交互图表(POV分布、Agent活跃度)

**可借鉴点：**
1. **质量指标量化** — 我们缺少客观的质量评估
2. **多格式导出** — EPUB/PDF/DOCX
3. **版本控制系统** — 我们完全没有

### 2.5 BMad Book Builder — 8Agent专业系统

**架构亮点：**
- **8个专业Agent**：Story Architect、Character Keeper、Style Coach、Chapter Writer、Continuity Editor、Thematic Weaver、Rhythm Monitor、Documentaliste
- **三模态工作流**：Create/Edit/Validate三种模式
- **量化风格指标**：TTR(>0.175)、句长(20-24词)、复杂度比(80/20)
- **22项写前检查清单**
- **Living Bible**：5维故事追踪系统
- **角色审计**：每章每角色矛盾检测

**可借鉴点：**
1. **节奏监控(Rhythm Monitor)** — 对应我们的EditorAgent.check_pacing但更专业
2. **量化风格指标** — 可实现的客观质量评估
3. **Living Bible概念** — 动态更新的故事设定手册

### 2.6 Morpheus — 技术栈最相似

**架构亮点：**
- **React 18 + TypeScript + Vite 5 + Zustand 4** — 与我们完全相同的前端栈
- **FastAPI + Pydantic 2 + SQLite** — 与我们完全相同的后端栈
- **ReactFlow 11 + D3.js 7** — 可视化故事结构
- **RAG + 记忆检索** — 长文本上下文管理
- **章节规划→正文生成→记忆检索→一致性审查→导出** — 相似工作流

**可借鉴点：**
1. **ReactFlow可视化** — 故事结构图、角色关系图
2. **相同技术栈的成熟实现模式**

### 2.7 商业工具 (Sudowrite / NovelAI)

**Sudowrite核心特性：**
- Story Bible：系统化搭建小说框架
- 感官描述增强：为情节添加视听嗅等细节
- 无损改写：保持原风格优化
- 实时反馈
- 100,000字级别一致性

**NovelAI核心特性：**
- 基于文学微调的模型
- 交互式小说/角色扮演
- 灵活的Instruct模块
- 创意自由度

---

## 三、差距分析与关键洞察

### 3.1 我们的优势（已具备但竞品不一定有的）

| 能力 | 我们 | 竞品对比 |
|------|------|---------|
| 7 Agent多智能体架构 | ✅ 完整实现 | 仅BMad(8)、novel-forge、Novel Studio(13)有类似规模 |
| 端到端小说生成 | ✅ generate-novel | 大部分竞品不具备一键完整流程 |
| 角色交互模拟 | ✅ InteractionCoordinator | 独特能力，多数竞品无此功能 |
| AI痕迹去除 | ✅ remove_ai_traces | 仅BMad有类似anti-slop |
| Docker一键部署 | ✅ 完整 | 多数竞品仅CLI或需复杂配置 |

### 3.2 关键差距（需要补齐的）

| 差距 | 优先级 | 竞品参考 | 实现难度 |
|------|--------|---------|---------|
| **RAG/向量记忆系统** | P0 | webnovel-writer, Morpheus | 中 |
| **知识图谱/关系图** | P0 | NovelForge, webnovel-writer | 中-高 |
| **版本历史** | P1 | novel-forge, BMad | 低 |
| **多格式导出(EPUB/PDF)** | P1 | novel-forge, Sudowrite | 中 |
| **量化质量指标** | P1 | BMad(TTR,句长), novel-forge(可读性) | 中 |
| **题材模板系统** | P2 | webnovel-writer(37模板) | 低 |
| **可视化工作流** | P2 | Morpheus(ReactFlow), NovelForge | 高 |
| **伏笔追踪** | P2 | webnovel-writer | 中 |
| **追读力评估** | P3 | webnovel-writer | 高 |
| **自动保存与恢复** | P0 | 所有竞品 | 低 |
| **上下文工程优化** | P1 | WenShape | 中 |
| **流式生成(字段级)** | P2 | NovelForge | 高 |

---

## 四、实施计划

### Phase 1：基础能力补齐（P0级，建议优先实施）

#### 任务1.1：RAG记忆系统
- **目标**：将MemoryManager从关键词搜索升级为向量检索
- **方案**：集成 `chromadb` 或 `sentence-transformers` 实现语义搜索
- **参考**：webnovel-writer的RAG架构
- **文件变更**：
  - `backend/core/memory_manager.py` — 添加向量索引和语义搜索
  - `backend/requirements.txt` — 添加chromadb依赖
  - `backend/Dockerfile` — 添加chromadb安装
- **预期成果**：记忆检索准确率提升，长篇小说一致性改善

#### 任务1.2：自动保存与持久化
- **目标**：ContextManager/MemoryManager数据持久化到SQLite
- **方案**：创建context_state和memory_state表，定时同步内存→数据库
- **文件变更**：
  - `backend/core/context_manager.py` — 添加DB持久化
  - `backend/core/memory_manager.py` — 添加DB持久化
  - `backend/models/` — 新增持久化模型
- **预期成果**：服务重启后创作状态不丢失

#### 任务1.3：前端流式进度显示
- **目标**：AI生成操作使用async端点+轮询进度
- **方案**：前端切换到generate-async，轮询/tasks/{id}显示进度条
- **文件变更**：
  - `frontend/src/pages/Collect.tsx` — 世界观/角色生成改为异步
  - `frontend/src/pages/Project.tsx` — 一键生成改为异步+进度条
  - 新建 `frontend/src/components/TaskProgress.tsx` — 可复用进度组件
- **预期成果**：用户在AI生成时看到实时进度

### Phase 2：核心功能增强（P1级）

#### 任务2.1：版本历史系统
- **参考**：novel-forge的版本控制
- **方案**：创建chapter_versions表，每次更新保存快照
- **文件变更**：
  - `backend/models/chapter.py` — 添加ChapterVersion模型
  - `backend/api/content.py` — 添加版本端点
  - `frontend/src/pages/Edit.tsx` — 添加版本对比UI

#### 任务2.2：多格式导出
- **参考**：novel-forge的EPUB/PDF/DOCX导出
- **方案**：集成python-docx + ebooklib
- **文件变更**：
  - `backend/api/export.py` — 新建导出端点
  - `frontend/src/pages/Edit.tsx` — 添加格式选择

#### 任务2.3：量化质量指标
- **参考**：BMad的TTR/句长指标，novel-forge的可读性评分
- **方案**：实现中文文本质量分析(词汇丰富度、句长分布、对话比例)
- **文件变更**：
  - `backend/core/quality_metrics.py` — 新建质量分析模块
  - `backend/api/content.py` — 添加质量评估端点
  - `frontend/src/pages/Edit.tsx` — 显示质量雷达图

#### 任务2.4：上下文工程优化
- **参考**：WenShape的上下文编排
- **方案**：实现智能上下文窗口管理，自动选择最相关的内容注入
- **文件变更**：
  - `backend/core/context_manager.py` — 添加相关性排序和窗口管理

### Phase 3：差异化功能（P2级）

#### 任务3.1：知识图谱与可视化
- **参考**：Morpheus的ReactFlow可视化，NovelForge的关系图谱
- **方案**：使用ReactFlow + D3.js渲染角色关系图和故事结构图

#### 任务3.2：题材模板系统
- **参考**：webnovel-writer的37个网文题材模板
- **方案**：预设10+常见题材的参数模板

#### 任务3.3：伏笔追踪系统
- **参考**：webnovel-writer的伏笔管理
- **方案**：AI自动识别伏笔+追踪回收状态

### Phase 4：创新功能（P3级）

#### 任务4.1：追读力评估
- **参考**：webnovel-writer的Hook/爽点追踪
- **方案**：AI分析章节的吸引力指标

#### 任务4.2：卡片式知识管理
- **参考**：NovelForge的Schema驱动卡片
- **方案**：重构世界观/角色管理为结构化卡片系统

---

## 五、优先级排序矩阵

| 优先级 | 任务 | 相关性 | 可行性 | 影响力 | 综合评分 |
|--------|------|--------|--------|--------|---------|
| **P0-1** | RAG记忆系统 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | **14/15** |
| **P0-2** | 自动保存与持久化 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | **15/15** |
| **P0-3** | 前端流式进度 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | **13/15** |
| **P1-1** | 版本历史 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | **13/15** |
| **P1-2** | 多格式导出 | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | **11/15** |
| **P1-3** | 质量指标 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | **11/15** |
| **P1-4** | 上下文优化 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | **12/15** |
| **P2-1** | 知识图谱可视化 | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | **10/15** |
| **P2-2** | 题材模板 | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | **11/15** |
| **P2-3** | 伏笔追踪 | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | **10/15** |

---

## 六、实施步骤

### Step 1：RAG记忆系统（预计修改3个文件）
1. 添加 `chromadb` 到 requirements.txt
2. 重构 `memory_manager.py` 添加向量索引
3. 更新 Dockerfile 安装依赖
4. 测试语义搜索效果

### Step 2：自动保存与持久化（预计修改4个文件）
1. 创建 `backend/models/persistence.py` 定义持久化模型
2. 修改 `context_manager.py` 添加DB同步
3. 修改 `memory_manager.py` 添加DB同步
4. 添加定时同步机制

### Step 3：前端异步进度（预计修改3个文件+新建1个）
1. 创建 `TaskProgress.tsx` 可复用进度组件
2. 修改 Collect.tsx 使用async端点
3. 修改 Project.tsx 使用async端点+进度条
4. 测试进度显示效果

### Step 4：版本历史（预计修改3个文件+新建1个）
1. 创建 `ChapterVersion` 模型
2. 添加版本API端点
3. 前端添加版本对比UI

### Step 5：多格式导出（预计新建1个文件+修改2个）
1. 创建 `backend/api/export.py`
2. 集成python-docx + ebooklib
3. 前端添加导出格式选择

---

## 七、预期成果

| Phase | 完成后效果 |
|-------|-----------|
| Phase 1 | 系统稳定性大幅提升，长篇小说一致性改善，用户体验基本达标 |
| Phase 2 | 功能完整度达到行业平均水准，具备版本管理和多格式输出 |
| Phase 3 | 形成差异化竞争力，知识图谱和模板系统降低使用门槛 |
| Phase 4 | 创新功能领先，追读力和卡片系统成为独特卖点 |
