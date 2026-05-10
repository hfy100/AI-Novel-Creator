# 多Agent小说创作平台 - UI设计系统

## 🎨 设计概览

| 设计属性 | 值 |
|---------|----|
| 设计风格 | 现代、简洁、专业 |
| 色彩主题 | 蓝色系为主的简洁风格 |
| 主要用户群 | 作家、创作者 |
| 关键场景 | 长时间创作、编辑 |

---

## 🎯 色彩系统

### 主色调
```css
--primary-50: #EFF6FF;
--primary-100: #DBEAFE;
--primary-200: #BFDBFE;
--primary-300: #93C5FD;
--primary-400: #60A5FA;
--primary-500: #3B82F6;  /* 主要品牌色 */
--primary-600: #2563EB;  /* 悬停状态 */
--primary-700: #1D4ED8;  /* 点击状态 */
--primary-800: #1E40AF;
--primary-900: #1E3A8A;
```

### 功能色
```css
/* 成功 */
--success-500: #10B981;
--success-600: #059669;
--success-bg: #ECFDF5;
--success-text: #065F46;

/* 警告 */
--warning-500: #F59E0B;
--warning-600: #D97706;
--warning-bg: #FFFBEB;
--warning-text: #92400E;

/* 错误 */
--error-500: #EF4444;
--error-600: #DC2626;
--error-bg: #FEF2F2;
--error-text: #991B1B;

/* 信息 */
--info-500: #6366F1;
--info-600: #4F46E5;
--info-bg: #EEF2FF;
--info-text: #3730A3;
```

### 中性色系统
```css
--gray-50: #F9FAFB;
--gray-100: #F3F4F6;
--gray-200: #E5E7EB;
--gray-300: #D1D5DB;
--gray-400: #9CA3AF;
--gray-500: #6B7280;
--gray-600: #4B5563;
--gray-700: #374151;
--gray-800: #1F2937;
--gray-900: #111827;
```

### 深色模式（Dark Mode）
```css
--dm-primary: #60A5FA;
--dm-bg: #111827;
--dm-surface: #1F2937;
--dm-border: #374151;
--dm-text-primary: #F9FAFB;
--dm-text-secondary: #D1D5DB;
--dm-text-muted: #9CA3AF;
```

---

## ✍️ 字体系统

### 字体栈
```css
--font-sans: "PingFang SC", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-mono: "JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace;
```

### 字号层级
```css
/* Display */
--text-6xl: 60px;
--text-5xl: 48px;
--text-4xl: 36px;

/* Headings */
--text-3xl: 30px;
--text-2xl: 24px;
--text-xl: 20px;

/* Body */
--text-lg: 18px;
--text-base: 16px;
--text-sm: 14px;
--text-xs: 12px;
```

### 行高规范
```css
--leading-tight: 1.2;    /* 标题 */
--leading-normal: 1.5;   /* 正文 */
--leading-relaxed: 1.6;  /* 长文 */
```

### 字体权重
```css
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;
```

---

## 📐 间距与布局

### 间距系统
```css
--spacing-0: 0;
--spacing-1: 4px;
--spacing-2: 8px;
--spacing-3: 12px;
--spacing-4: 16px;
--spacing-5: 20px;
--spacing-6: 24px;
--spacing-8: 32px;
--spacing-10: 40px;
--spacing-12: 48px;
--spacing-16: 64px;
```

### 容器尺寸
```css
--container-sm: 640px;
--container-md: 768px;
--container-lg: 1024px;
--container-xl: 1280px;
```

### 圆角规范
```css
--radius-sm: 6px;
--radius-md: 8px;
--radius-lg: 12px;
--radius-xl: 16px;
--radius-full: 9999px;
```

---

## 🧩 组件设计系统

### 1. 按钮 (Button)

#### 主要按钮
```css
.btn-primary
  background: #3B82F6
  color: white
  padding: 12px 24px
  border-radius: 8px
  font-weight: 600
  transition: all 0.2s

.btn-primary:hover
  background: #2563EB
  transform: translateY(-1px)

.btn-primary:active
  background: #1D4ED8

.btn-primary:disabled
  background: #D1D5DB
  cursor: not-allowed
  opacity: 0.6
```

#### 次要按钮
```css
.btn-secondary
  background: white
  color: #374151
  border: 1px solid #D1D5DB
  padding: 12px 24px
  border-radius: 8px
  font-weight: 500
  transition: all 0.2s

.btn-secondary:hover
  background: #F9FAFB
  border-color: #9CA3AF

.btn-secondary:active
  background: #F3F4F6
```

#### 幽灵按钮
```css
.btn-ghost
  background: transparent
  color: #374151
  border: none
  padding: 10px 16px
  border-radius: 8px
  transition: all 0.2s

.btn-ghost:hover
  background: #F3F4F6
```

#### 按钮尺寸
| 尺寸 | padding | 字号 |
|-----|---------|------|
| Small | 8px 16px | 14px |
| Default | 12px 24px | 16px |
| Large | 16px 32px | 18px |

### 2. 输入框 (Input)

#### 默认状态
```css
.input
  width: 100%
  padding: 12px 16px
  font-size: 16px
  border: 1px solid #D1D5DB
  border-radius: 8px
  background: white
  color: #1F2937
  transition: all 0.2s
  outline: none
```

#### 交互状态
```css
.input:hover
  border-color: #9CA3AF

.input:focus
  border-color: #3B82F6
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1)

.input:disabled
  background: #F3F4F6
  cursor: not-allowed
  opacity: 0.6

.input.error
  border-color: #EF4444
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1)
```

### 3. 卡片 (Card)

#### 基础卡片
```css
.card
  background: white
  border: 1px solid #E5E7EB
  border-radius: 12px
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05)
  padding: 24px
  transition: all 0.2s
```

#### 悬浮效果
```css
.card:hover
  border-color: #D1D5DB
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)
  transform: translateY(-2px)
```

#### 卡片变体
| 变体 | 样式 |
|-----|------|
| Default | 白色背景、浅阴影 |
| Outlined | 无阴影、明显边框 |
| Elevated | 深色阴影、悬浮 |

### 4. 徽章 (Badge)

#### 状态徽章
```css
/* 成功 */
.badge-success
  background: #ECFDF5
  color: #065F46
  padding: 4px 10px
  border-radius: 9999px
  font-size: 12px
  font-weight: 500

/* 警告 */
.badge-warning
  background: #FFFBEB
  color: #92400E

/* 错误 */
.badge-error
  background: #FEF2F2
  color: #991B1B

/* 信息 */
.badge-info
  background: #EEF2FF
  color: #3730A3
```

### 5. 对话框 (Dialog)

```css
.dialog-overlay
  position: fixed
  inset: 0
  background: rgba(0, 0, 0, 0.5)
  backdrop-filter: blur(4px)
  display: flex
  align-items: center
  justify-content: center
  z-index: 1000

.dialog
  background: white
  border-radius: 12px
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1)
  width: 100%
  max-width: 480px
  padding: 24px

.dialog-header
  margin-bottom: 16px

.dialog-title
  font-size: 20px
  font-weight: 600
  color: #111827

.dialog-content
  color: #6B7280
  line-height: 1.6
  margin-bottom: 20px

.dialog-footer
  display: flex
  justify-content: flex-end
  gap: 12px
```

---

## 📱 响应式设计

### 断点系统
```css
/* Mobile */
@media (max-width: 639px)
  --grid-columns: 4
  --container-padding: 16px

/* Tablet */
@media (min-width: 640px) and (max-width: 1023px)
  --grid-columns: 8
  --container-padding: 24px

/* Desktop */
@media (min-width: 1024px) and (max-width: 1439px)
  --grid-columns: 12
  --container-padding: 32px

/* Large Desktop */
@media (min-width: 1440px)
  --grid-columns: 12
  --container-padding: 48px
  --container-max-width: 1280px
```

### 布局策略

#### 移动端
- 单列布局
- 按钮全宽度
- 侧边栏改为抽屉
- 触摸优化间距

#### 平板端
- 双列网格
- 侧边栏可收缩
- 合理的断点

#### 桌面端
- 三栏布局 (项目页)
- 固定侧边栏
- 充分利用空间

---

## 🎬 交互与动画

### 动画时长
```css
--duration-fast: 100ms;
--duration-normal: 200ms;
--duration-slow: 300ms;
--duration-slower: 500ms;
```

### 缓动函数
```css
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in: cubic-bezier(0.36, 0, 0.66, -0.56);
--ease-in-out: cubic-bezier(0.44, 0, 0.56, 1);
--ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
```

### 常见动效

#### 悬浮效果
```css
.hover-lift
  transition: transform var(--duration-normal) var(--ease-out), box-shadow var(--duration-normal) var(--ease-out)

.hover-lift:hover
  transform: translateY(-4px)
  box-shadow: 0 12px 24px -8px rgba(0, 0, 0, 0.15)
```

#### 淡入淡出
```css
@keyframes fadeIn
  from
    opacity: 0
  to
    opacity: 1

@keyframes fadeOut
  from
    opacity: 1
  to
    opacity: 0

.fade-in
  animation: fadeIn var(--duration-normal) var(--ease-out)
```

#### 滑动进入
```css
@keyframes slideUp
  from
    opacity: 0
    transform: translateY(20px)
  to
    opacity: 1
    transform: translateY(0)

.slide-up
  animation: slideUp var(--duration-normal) var(--ease-out)
```

---

## 📝 主要页面设计

### 首页 (Home)

#### 布局结构
```
[ Header - Logo + 新建按钮 ]
-----------------------------------
[ 搜索栏 ] [ 类型筛选 ] [ 状态筛选 ]
-----------------------------------
[ 项目卡片网格 ]
```

#### 项目卡片布局
```
┌───────────────────────────┐
│ 📖 项目标题               │
│                           │
│ 项目描述...               │
│                           │
│ 🎭 类型 | 📊 状态        │
│ 👥 角色数 | 📖 章节数    │
│ 🕐 更新时间               │
└───────────────────────────┘
```

### 项目页面 (Project)

#### 布局结构
```
[ Header - 返回 + 操作按钮 ]
-----------------------------------
[ 面包屑导航 ]
-----------------------------------
[ 项目信息卡片 ]
[ 统计数据卡片 ]
[ 工作流程步骤 ]
[ 章节列表 ]
```

### 编辑页面 (Edit)

#### 三栏布局
```
┌──────────────┬─────────────────────────────┬───────────────────┐
│  章节列表    │  编辑器主区域               │  AI工具面板      │
│              │                             │                   │
│  [+] 新建    │  [标签栏: 编辑|预览|版本] │  [AI工具按钮]    │
│   Chapter 1  │                             │                   │
│   Chapter 2  │  [编辑器内容]              │  [质量分析]      │
│  ...         │                             │  [快捷操作]      │
└──────────────┴─────────────────────────────┴───────────────────┘
```

---

## 🎯 写作体验优化

### 编辑器视觉设计

#### 专注模式
- 最小化干扰
- 干净的编辑区域
- 柔和的背景色
- 适当的行高

#### 内容层次
- 标题字号: 24px, 粗体
- 正文字号: 16px, 行高1.6
- 行宽: 65-75字符
- 段落间距: 16px

#### 视觉反馈
- 保存指示器
- 自动保存提醒
- 版本提示
- 字数统计

---

## 🔧 组件使用规范

### 按钮使用规则
- 主要操作: 主按钮
- 次要操作: 次要按钮
- 辅助操作: 幽灵按钮
- 危险操作: 红色按钮

### 间距规范
- 相关元素: 8px
- 元素组: 16px
- 区块之间: 24-32px
- 页面边缘: 32-48px

### 信息层级
- 主标题: 24-30px, 粗体
- 副标题: 18-20px, 500重量
- 正文: 16px
- 辅助文字: 14px
- 说明文字: 12-14px, 灰色

---

## 📐 设计检查清单

### 发布前检查
- [ ] 色彩对比度符合WCAG标准
- [ ] 响应式适配各断点
- [ ] 各浏览器兼容性测试
- [ ] 键盘可访问性支持
- [ ] 加载状态和空状态设计
- [ ] 错误状态和成功提示
- [ ] 深色模式适配
- [ ] 图标系统统一
- [ ] 间距系统一致

---

## 📚 参考资源

- Tailwind CSS Default Theme
- Material Design Guidelines
- Apple Human Interface Guidelines
- WCAG Accessibility Standards

---

**版本**: v1.0
**最后更新**: 2026-05-07
