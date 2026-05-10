const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel,
  BorderStyle, WidthType, ShadingType, PageNumber, PageBreak
} = require("docx");

// ─── Constants ──────────────────────────────────────────────────────
const PAGE_WIDTH = 12240;  // US Letter
const PAGE_HEIGHT = 15840;
const MARGIN = 1440;       // 1 inch
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 9360

const BLUE = "1F4E79";
const LIGHT_BLUE = "D6E4F0";
const DARK_GRAY = "333333";
const MED_GRAY = "666666";
const LIGHT_GRAY = "F2F2F2";
const GREEN = "2E7D32";
const RED = "C62828";
const ORANGE = "E65100";
const WHITE = "FFFFFF";
const PALE_GREEN = "E8F5E9";
const PALE_RED = "FFEBEE";
const PALE_ORANGE = "FFF3E0";

// ─── Helpers ────────────────────────────────────────────────────────
const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };
const noBorder = { style: BorderStyle.NONE, size: 0 };

function cell(opts) {
  const { text, bold, color, shading, align } = opts;
  const children = [];
  if (Array.isArray(text)) {
    text.forEach((t, i) => {
      children.push(new TextRun({ text: t, bold: bold || false, color: color || DARK_GRAY, size: 20 }));
      if (i < text.length - 1) children.push(new TextRun({ text: "\n", size: 20 }));
    });
  } else {
    children.push(new TextRun({ text: text || "", bold: bold || false, color: color || DARK_GRAY, size: 20 }));
  }
  return new TableCell({
    borders,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    shading: shading ? { fill: shading, type: ShadingType.CLEAR } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    verticalAlign: "center",
    children: [new Paragraph({ alignment: align || AlignmentType.LEFT, children })]
  });
}

function heading(text, level) {
  return new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
    spacing: { before: level === 1 ? 360 : level === 2 ? 280 : 200, after: 160 },
    children: [new TextRun({ text, bold: true, color: BLUE, size: level === 1 ? 36 : level === 2 ? 28 : 24 })]
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 276 },
    children: [new TextRun({ text, color: opts.color || DARK_GRAY, size: 21, bold: opts.bold || false, italics: opts.italics || false })]
  });
}

function emptyLine() {
  return new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: "", size: 12 })] });
}

function hr() {
  return new Paragraph({
    spacing: { before: 120, after: 120 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BLUE, space: 1 } },
    children: []
  });
}

// ─── Document Structure ──────────────────────────────────────────────

const children = [];

// ============================================================
// COVER PAGE
// ============================================================
children.push(emptyLine());
children.push(emptyLine());
children.push(emptyLine());
children.push(emptyLine());
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 120 },
  children: [new TextRun({ text: "AI-Novel-Creator", size: 52, bold: true, color: BLUE })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 80 },
  children: [new TextRun({ text: "全面优化实施报告", size: 40, bold: true, color: DARK_GRAY })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 40 },
  children: [new TextRun({ text: "Comprehensive Optimization Implementation Report", size: 22, color: MED_GRAY, italics: true })]
}));
children.push(emptyLine());
children.push(hr());
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 80 },
  children: [new TextRun({ text: "版本 1.0  |  2026-05-08  |  机密", size: 22, color: MED_GRAY })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 40 },
  children: [new TextRun({ text: "基于多维度系统性审查（安全/架构/代码质量/测试/设计/性能）", size: 20, color: MED_GRAY })]
}));
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [new TextRun({ text: "审查来源：GStack 五专家联合审计 + Comprehensive Review Report.docx", size: 20, color: MED_GRAY })]
}));

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// TABLE OF CONTENTS
// ============================================================
children.push(heading("目录", 1));
children.push(emptyLine());
const tocItems = [
  "1. 执行摘要",
  "2. 当前性能指标与问题分析",
  "   2.1 各维度评分总览",
  "   2.2 性能瓶颈详细分析",
  "   2.3 安全问题清单",
  "   2.4 测试覆盖率缺口",
  "3. 优化建议与实施步骤",
  "   3.1 安全性优化",
  "   3.2 性能优化",
  "   3.3 代码质量优化",
  "   3.4 测试覆盖率提升",
  "   3.5 架构优化",
  "   3.6 设计系统优化",
  "4. 优先级矩阵",
  "5. 预期成果与成功标准",
  "6. 技术约束与潜在挑战",
  "7. 实施时间线与资源配置",
  "8. 监控与评估框架",
  "附录 A: 完整问题清单",
  "附录 B: 关键文件清单"
];
tocItems.forEach(item => {
  children.push(new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun({ text: item, size: 21, color: item.startsWith("   ") ? MED_GRAY : DARK_GRAY, bold: !item.startsWith("   ") })]
  }));
});

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 1. EXECUTIVE SUMMARY
// ============================================================
children.push(heading("1. 执行摘要", 1));

children.push(para("本报告基于两次独立系统性审查的结果编写：", { bold: true }));
children.push(para("(a) Comprehensive Review Report.docx 审查（2026-05-08）— 覆盖代码质量、架构、性能、安全、可维护性、文档、测试七个维度，综合评分 7.1/10", { color: MED_GRAY }));
children.push(para("(b) GStack 五专家联合审计（2026-05-08）— 产品官/安全卫士/质量门神/设计师/排障手覆盖 38 条问题清单", { color: MED_GRAY }));
children.push(emptyLine());

children.push(para("整体判定：🟡 有条件通过 — 基础架构扎实，但存在 4 项阻塞性问题和多项重要技术债务需在正式发布前修复。", { bold: true }));

children.push(emptyLine());
children.push(heading("综合评分对比", 2));

const scoreTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [2400, 1000, 1000, 1000, 2960],
  rows: [
    new TableRow({ children: [
      cell({ text: "维度", bold: true, shading: BLUE, color: WHITE, width: 2400 }),
      cell({ text: "Review.docx", bold: true, shading: BLUE, color: WHITE, width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "GStack", bold: true, shading: BLUE, color: WHITE, width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "综合", bold: true, shading: BLUE, color: WHITE, width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "关键问题", bold: true, shading: BLUE, color: WHITE, width: 2960 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "架构设计", width: 2400 }), cell({ text: "7.8/10", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "B+", width: 1000, align: AlignmentType.CENTER }), cell({ text: "B+", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "两套 AI 调用路径，异步改造不完整", width: 2960 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "代码质量", width: 2400, shading: LIGHT_GRAY }), cell({ text: "7.8/10", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "B", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }), cell({ text: "B", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "~300行重复代码，generate_novel过长", width: 2960, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "安全性", width: 2400 }), cell({ text: "7.5/10", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "C+", width: 1000, align: AlignmentType.CENTER }), cell({ text: "C+", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "API Key嵌入前端bundle，无用户级访问控制", width: 2960 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "性能", width: 2400, shading: LIGHT_GRAY }), cell({ text: "6.5/10", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "C+", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }), cell({ text: "C+", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "N+1查询，SQLite单机锁，无缓存层", width: 2960, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "可维护性", width: 2400 }), cell({ text: "7.5/10", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "B", width: 1000, align: AlignmentType.CENTER }), cell({ text: "B", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "Alembic缺失，历史文档堆积", width: 2960 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "测试覆盖", width: 2400, shading: LIGHT_GRAY }), cell({ text: "5.0/10", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "D", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }), cell({ text: "D", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "后端~25%，前端~8%，AI链路0%", width: 2960, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "文档完整性", width: 2400 }), cell({ text: "7.5/10", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "C+", width: 1000, align: AlignmentType.CENTER }), cell({ text: "C+", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "API文档与代码脱节", width: 2960 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "设计系统", width: 2400, shading: LIGHT_GRAY }), cell({ text: "N/A", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "B+", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }), cell({ text: "B+", width: 1000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Token未落地，双组件库混用", width: 2960, shading: LIGHT_GRAY }),
    ]}),
  ]
});
children.push(scoreTable);
children.push(emptyLine());

children.push(para("综合评分 6.8/10 — 项目具备良好的技术基础，但测试覆盖率和性能是需要立即关注的两个关键短板。", { bold: true, color: BLUE }));

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 2. CURRENT METRICS & ISSUES
// ============================================================
children.push(heading("2. 当前性能指标与问题分析", 1));

// 2.1 Overview
children.push(heading("2.1 各维度评分总览", 2));

children.push(para("以下表格综合来自 Review.docx 和 GStack 审计的各项评估结果：", { color: MED_GRAY }));
children.push(emptyLine());

const metricsTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [1800, 800, 1200, 1000, 4560],
  rows: [
    new TableRow({ children: [
      cell({ text: "评估维度", bold: true, shading: BLUE, color: WHITE, width: 1800 }),
      cell({ text: "评分", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "评级", bold: true, shading: BLUE, color: WHITE, width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "趋势", bold: true, shading: BLUE, color: WHITE, width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "现状摘要", bold: true, shading: BLUE, color: WHITE, width: 4560 }),
    ]}),
    // Row 1
    new TableRow({ children: [
      cell({ text: "代码质量", width: 1800, shading: PALE_GREEN }),
      cell({ text: "7.8/10", width: 800, align: AlignmentType.CENTER, shading: PALE_GREEN }),
      cell({ text: "B", width: 1200, align: AlignmentType.CENTER, shading: PALE_GREEN, color: GREEN, bold: true }),
      cell({ text: "→", width: 1000, align: AlignmentType.CENTER, shading: PALE_GREEN }),
      cell({ text: "TypeScript/Pydantic类型覆盖良好，命名规范一致。CRUD基类设计合理。代码重复集中在AI生成模块。", width: 4560, shading: PALE_GREEN }),
    ]}),
    // Row 2
    new TableRow({ children: [
      cell({ text: "架构设计", width: 1800 }),
      cell({ text: "7.8/10", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "B+", width: 1200, align: AlignmentType.CENTER, color: GREEN, bold: true }),
      cell({ text: "→", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "分层清晰(agents→core→api→db)，中间件链设计精巧。存在双路径AI调用和异步改造不完整问题。", width: 4560 }),
    ]}),
    // Row 3
    new TableRow({ children: [
      cell({ text: "安全性", width: 1800, shading: PALE_ORANGE }),
      cell({ text: "7.0/10", width: 800, align: AlignmentType.CENTER, shading: PALE_ORANGE }),
      cell({ text: "C+", width: 1200, align: AlignmentType.CENTER, shading: PALE_ORANGE, color: ORANGE, bold: true }),
      cell({ text: "↘", width: 1000, align: AlignmentType.CENTER, shading: PALE_ORANGE }),
      cell({ text: "纵深防御扎实(4层中间件)。API Key嵌入前端bundle是致命漏洞。无CSP、无用户级访问控制。", width: 4560, shading: PALE_ORANGE }),
    ]}),
    // Row 4
    new TableRow({ children: [
      cell({ text: "性能", width: 1800, shading: PALE_RED }),
      cell({ text: "6.3/10", width: 800, align: AlignmentType.CENTER, shading: PALE_RED }),
      cell({ text: "C+", width: 1200, align: AlignmentType.CENTER, shading: PALE_RED, color: RED, bold: true }),
      cell({ text: "↘", width: 1000, align: AlignmentType.CENTER, shading: PALE_RED }),
      cell({ text: "N+1查询未解决，SQLite单机锁限制扩展，无Redis缓存。前端chunk过大(>500KB)。", width: 4560, shading: PALE_RED }),
    ]}),
    // Row 5
    new TableRow({ children: [
      cell({ text: "可维护性", width: 1800 }),
      cell({ text: "7.5/10", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "B", width: 1200, align: AlignmentType.CENTER, color: GREEN, bold: true }),
      cell({ text: "→", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "模块职责清晰。缺失Alembic迁移和结构化日志。历史文档堆积(7份Phase报告)。", width: 4560 }),
    ]}),
    // Row 6
    new TableRow({ children: [
      cell({ text: "测试覆盖", width: 1800, shading: PALE_RED }),
      cell({ text: "4.0/10", width: 800, align: AlignmentType.CENTER, shading: PALE_RED }),
      cell({ text: "D", width: 1200, align: AlignmentType.CENTER, shading: PALE_RED, color: RED, bold: true }),
      cell({ text: "↘↘", width: 1000, align: AlignmentType.CENTER, shading: PALE_RED }),
      cell({ text: "后端~25%覆盖率，前端~8%，AI生成核心链路零覆盖。无E2E测试，无CI/CD管道。最大短板。", width: 4560, shading: PALE_RED }),
    ]}),
    // Row 7
    new TableRow({ children: [
      cell({ text: "文档完整性", width: 1800 }),
      cell({ text: "7.0/10", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "C+", width: 1200, align: AlignmentType.CENTER, color: ORANGE, bold: true }),
      cell({ text: "↘", width: 1000, align: AlignmentType.CENTER }),
      cell({ text: "设计规范详尽(DESIGN_SYSTEM.md)。API文档字段名与代码不一致。缺少数据库架构文档。", width: 4560 }),
    ]}),
    // Row 8
    new TableRow({ children: [
      cell({ text: "设计系统", width: 1800, shading: PALE_GREEN }),
      cell({ text: "8.0/10", width: 800, align: AlignmentType.CENTER, shading: PALE_GREEN }),
      cell({ text: "B+", width: 1200, align: AlignmentType.CENTER, shading: PALE_GREEN, color: GREEN, bold: true }),
      cell({ text: "→", width: 1000, align: AlignmentType.CENTER, shading: PALE_GREEN }),
      cell({ text: "设计规范完整。Token未映射到Tailwind config。双组件库(Ant Design+shadcn/ui)混用。", width: 4560, shading: PALE_GREEN }),
    ]}),
  ]
});
children.push(metricsTable);
children.push(emptyLine());

// 2.2 Performance Bottlenecks
children.push(heading("2.2 性能瓶颈详细分析", 2));

children.push(heading("2.2.1 数据库查询性能", 3));
children.push(para("当前使用 SQLAlchemy 同步 Session 进行所有数据库操作，并发请求会阻塞事件循环。具体问题包括：", { bold: true }));
children.push(para("N+1 查询：character_crud.get_by_project() 和 chapter_crud.get_by_project() 未使用 joinedload，导致关联对象懒加载触发额外查询"));
children.push(para("SQLite 写锁限制：WAL 模式虽支持并发读，但写操作串行化，多 Worker 部署下写入冲突概率高"));
children.push(para("连接池配置：sync_engine pool_size 默认 5，高并发场景下连接耗尽会排队等待"));
children.push(emptyLine());

children.push(heading("2.2.2 前端性能", 3));
children.push(para("无意义组件重渲染：部分页面组件缺少 React.memo 和 useMemo，父组件状态变化导致子树全量渲染"));
children.push(para("Bundle 体积过大：2 个 chunk 超过 500KB，未做代码分割优化"));
children.push(para("Vite 4.4 版本已停止维护：无法享受 Vite 5/6 的构建优化和 Tree Shaking 改进"));
children.push(emptyLine());

children.push(heading("2.2.3 API 层性能", 3));
children.push(para("无缓存层：重复的 GET 请求每次都执行完整数据库查询。前端虽有 LRU 缓存但仅限浏览器端"));
children.push(para("RateLimitMiddleware 内存存储：重启丢失计数，多 Worker 各自独立限流"));
children.push(para("异步任务内存存储：AI 生成任务结果仅存内存，进程重启丢失所有进行中任务"));
children.push(emptyLine());

children.push(para("2.3 安全问题清单 — 参见附录 A 完整列表，本节聚焦 4 项阻塞性风险", { bold: true }));

children.push(heading("2.3 安全问题清单", 2));

const securityTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [800, 2200, 2860, 3500],
  rows: [
    new TableRow({ children: [
      cell({ text: "级别", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "问题", bold: true, shading: BLUE, color: WHITE, width: 2200 }),
      cell({ text: "影响", bold: true, shading: BLUE, color: WHITE, width: 2860 }),
      cell({ text: "修复方向", bold: true, shading: BLUE, color: WHITE, width: 3500 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "🔴", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "API Key嵌入前端JS bundle", bold: true, shading: PALE_RED, width: 2200 }),
      cell({ text: "任何人打开浏览器即可通过DevTools提取Key", shading: PALE_RED, width: 2860 }),
      cell({ text: "改为JWT/会话认证，Key仅存后端", shading: PALE_RED, width: 3500 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "🔴", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "无用户级访问控制", bold: true, shading: PALE_RED, width: 2200 }),
      cell({ text: "任意持有Key者可操作所有项目数据", shading: PALE_RED, width: 2860 }),
      cell({ text: "添加creator_id + 资源级权限校验", shading: PALE_RED, width: 3500 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "🟠", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "缺少CSP响应头", bold: true, shading: PALE_ORANGE, width: 2200 }),
      cell({ text: "XSS攻击无内容安全策略防护", shading: PALE_ORANGE, width: 2860 }),
      cell({ text: "添加严格Content-Security-Policy头", shading: PALE_ORANGE, width: 3500 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "🟠", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "限流仅单进程有效", bold: true, shading: PALE_ORANGE, width: 2200 }),
      cell({ text: "多Worker部署时各自独立计数，限流失效", shading: PALE_ORANGE, width: 2860 }),
      cell({ text: "引入Redis分布式限流", shading: PALE_ORANGE, width: 3500 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "🟠", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "生产环境安全配置缺校验", bold: true, shading: PALE_ORANGE, width: 2200 }),
      cell({ text: "环境变量未设置时以不安全默认值运行", shading: PALE_ORANGE, width: 2860 }),
      cell({ text: "启动时强制校验MINIMAX_API_KEY等关键配置", shading: PALE_ORANGE, width: 3500 }),
    ]}),
  ]
});
children.push(securityTable);
children.push(emptyLine());

// 2.4 Test Coverage Gaps
children.push(heading("2.4 测试覆盖率缺口", 2));

children.push(para("测试覆盖率是项目的最大短板，综合评分仅 4.0/10。以下为关键缺口分析：", { bold: true }));
children.push(emptyLine());

const testGapTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [2200, 1200, 1200, 1200, 3560],
  rows: [
    new TableRow({ children: [
      cell({ text: "测试领域", bold: true, shading: BLUE, color: WHITE, width: 2200 }),
      cell({ text: "当前覆盖", bold: true, shading: BLUE, color: WHITE, width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "目标覆盖", bold: true, shading: BLUE, color: WHITE, width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "缺口", bold: true, shading: BLUE, color: WHITE, width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "缺失的关键测试", bold: true, shading: BLUE, color: WHITE, width: 3560 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "后端单元测试", width: 2200 }),
      cell({ text: "~30%", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "70%", width: 1200, align: AlignmentType.CENTER, color: GREEN, bold: true }),
      cell({ text: "40%", width: 1200, align: AlignmentType.CENTER, color: RED, bold: true }),
      cell({ text: "7个Agent均缺独立测试；CRUD操作缺边界测试", width: 3560 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "后端API集成测试", width: 2200, shading: LIGHT_GRAY }),
      cell({ text: "~20%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "60%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: GREEN, bold: true }),
      cell({ text: "40%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: RED, bold: true }),
      cell({ text: "AI生成(generate_novel)零覆盖；导出端点缺测试；认证端点缺测试", width: 3560, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "前端组件测试", width: 2200 }),
      cell({ text: "~8%", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "40%", width: 1200, align: AlignmentType.CENTER, color: GREEN, bold: true }),
      cell({ text: "32%", width: 1200, align: AlignmentType.CENTER, color: RED, bold: true }),
      cell({ text: "Home/Project/Edit页面全缺测试；Hooks缺测试；表单提交缺测试", width: 3560 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "E2E测试", width: 2200, shading: LIGHT_GRAY }),
      cell({ text: "0%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "20%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: GREEN, bold: true }),
      cell({ text: "20%", width: 1200, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: RED, bold: true }),
      cell({ text: "完整创作流程(创建→生成→编辑→导出)零覆盖", width: 3560, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "CI/CD自动化", width: 2200 }),
      cell({ text: "0%", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: "100%", width: 1200, align: AlignmentType.CENTER, color: GREEN, bold: true }),
      cell({ text: "100%", width: 1200, align: AlignmentType.CENTER, color: RED, bold: true }),
      cell({ text: "无任何自动化测试/构建/部署管道", width: 3560 }),
    ]}),
  ]
});
children.push(testGapTable);
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 3. OPTIMIZATION RECOMMENDATIONS
// ============================================================
children.push(heading("3. 优化建议与实施步骤", 1));

// 3.1 Security
children.push(heading("3.1 安全性优化 (P0/P1)", 2));

children.push(heading("3.1.1 P0: 消除前端API Key嵌入", 3));
children.push(para("当前状态：API Key 通过 docker-compose.yml build arg 注入前端镜像，任何浏览器用户可通过 DevTools 提取"));
children.push(para("实施步骤："));
children.push(para("  a) 后端添加 JWT 认证端点 (POST /api/v1/auth/login)"));
children.push(para("  b) 前端移除 API Key 硬编码，改为登录后获取 token 存入 localStorage"));
children.push(para("  c) 所有 API 请求头从 X-API-Key 迁移到 Authorization: Bearer <token>"));
children.push(para("  d) docker-compose.yml 移除前端 build arg API_KEY"));
children.push(emptyLine());

children.push(heading("3.1.2 P0: 添加资源归属校验", 3));
children.push(para("当前状态：所有 CRUD 操作无资源归属检查，任意认证用户可操作任意项目"));
children.push(para("实施步骤："));
children.push(para("  a) Project/Character/Chapter/Outline 模型添加 creator_id 字段（可为空，兼容现有数据）"));
children.push(para("  b) CRUD 基类添加 ownership_check(db, model, obj_id, user_id) 方法"));
children.push(para("  c) 所有 API 路由在操作前调用 ownership_check"));
children.push(emptyLine());

children.push(heading("3.1.3 P1: 添加CSP头 + 生产配置强制校验", 3));
children.push(para("  a) SecurityHeadersMiddleware 添加 Content-Security-Policy 响应头"));
children.push(para("  b) 应用启动时校验 MINIMAX_API_KEY/API_KEYS 等关键配置非空"));
children.push(para("  c) 生产模式下 API_AUTH_ENABLED 默认强制为 true"));
children.push(emptyLine());

// 3.2 Performance
children.push(heading("3.2 性能优化 (P1/P2)", 2));

children.push(heading("3.2.1 P1: 解决 N+1 查询问题", 3));
children.push(para("位置：backend/database/crud.py — get_by_project 系列方法"));
children.push(para("实施步骤："));
children.push(para("  a) character_crud.get_by_project() 使用 joinedload(Character.dialogues)"));
children.push(para("  b) chapter_crud.get_by_project() 使用 joinedload(Chapter.versions)"));
children.push(para("  c) projects CRUD 查询列表时使用 selectinload 替代懒加载"));
children.push(emptyLine());

children.push(heading("3.2.2 P1: 前端性能优化", 3));
children.push(para("  a) 页面组件添加 React.memo + useMemo 减少无意义重渲染"));
children.push(para("  b) 使用 Vite 的 manualChunks 配置拆分 vendor chunk"));
children.push(para("  c) 升级 Vite 4.4 → 6.x（享受构建优化和 Tree Shaking 改进）"));
children.push(emptyLine());

children.push(heading("3.2.3 P2: 引入后端缓存层", 3));
children.push(para("  a) 部署 Redis 实例"));
children.push(para("  b) 为 GET /api/v1/projects、GET /api/v1/projects/{id}/characters 等读密集型端点添加缓存"));
children.push(para("  c) 使用 Cache-Aside 模式：读缓存→缓存未命中→查DB→写缓存"));
children.push(para("  d) 写操作自动 invalidate 相关缓存"));
children.push(emptyLine());

children.push(heading("3.2.4 P2: 异步与并发优化", 3));
children.push(para("  a) 将 projects/chapters 路由从同步 Session 迁移到 AsyncSession"));
children.push(para("  b) ContextManager 添加 asyncio.Lock 保护共享字典并发写入"));
children.push(para("  c) RateLimitMiddleware 引入 Redis 支持分布式限流"));
children.push(emptyLine());

// 3.3 Code Quality
children.push(heading("3.3 代码质量优化 (P1/P2)", 2));

children.push(para("实施步骤：", { bold: true }));
children.push(para("  a) 重构 content_generation.py 的 generate_novel 函数：拆分为 build_prompt() + call_ai() + parse_response() 三个子函数"));
children.push(para("  b) 消除 content_generation.py 和 ai_generation.py 间的 ~300 行重复逻辑：提取到 shared/ai_helpers.py"));
children.push(para("  c) 统一 MinimaxClient 实例化路径：所有模块使用模块级单例 get_minimax_client()"));
children.push(para("  d) Agent 类硬编码的 model 参数改为从 config.settings 读取"));
children.push(para("  e) CRUD 基类添加类型注解：将 model: Any 改为 model: Type[Base]"));
children.push(emptyLine());

// 3.4 Test Coverage
children.push(heading("3.4 测试覆盖率提升 (P0/P1)", 2));

children.push(heading("3.4.1 P0: AI生成核心链路测试", 3));
children.push(para("需要测试的内容："));
children.push(para("  a) generate_novel 正常输入 → 预期输出格式"));
children.push(para("  b) generate_novel 空输入 → 合理错误处理"));
children.push(para("  c) generate_novel Minimax API 不可用 → 降级响应"));
children.push(para("  d) generate_novel 超长输入 → 截断或拒绝"));
children.push(emptyLine());

children.push(heading("3.4.2 P1: 前端关键Hooks测试", 3));
children.push(para("需要测试的内容："));
children.push(para("  a) useProject Hook: 项目列表加载/创建/删除"));
children.push(para("  b) useChapter Hook: 章节 CRUD 和版本管理"));
children.push(para("  c) useCharacter Hook: 角色 CRUD 和对话管理"));
children.push(emptyLine());

children.push(heading("3.4.3 P1: Agent单元测试补齐", 3));
children.push(para("每个 Agent 需要至少 3 个测试用例："));
children.push(para("  a) 正确执行任务 → 返回预期结果"));
children.push(para("  b) 无效输入 → 正确错误处理"));
children.push(para("  c) API 调用失败 → 优雅降级"));
children.push(emptyLine());

// 3.5 Architecture
children.push(heading("3.5 架构优化 (P2/P3)", 2));
children.push(para("  a) 引入 Alembic 数据库迁移管理"));
children.push(para("  b) 添加结构化日志（python-json-logger）+ Prometheus metrics"));
children.push(para("  c) 异步任务持久化：将内存存储迁移到 SQLite task_results 表"));
children.push(para("  d) 评估 PostgreSQL 迁移时间点和成本"));
children.push(emptyLine());

// 3.6 Design System
children.push(heading("3.6 设计系统优化 (P2)", 2));
children.push(para("  a) 将 DESIGN_SYSTEM.md 的 CSS 变量映射到 Tailwind theme.extend"));
children.push(para("  b) 统一组件库选择：渐进移除 Ant Design 依赖，全面使用 shadcn/ui"));
children.push(para("  c) 启用深色模式：将 dark: 前缀应用到现有组件"));
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 4. PRIORITIZATION MATRIX
// ============================================================
children.push(heading("4. 优先级矩阵", 1));

children.push(para("基于「影响 × 可行性 × 紧急度」三维评分（每项 1-5 分），对 21 项行动进行优先级排序：", { color: MED_GRAY }));
children.push(emptyLine());

const priorityTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [500, 2960, 800, 800, 800, 800, 2700],
  rows: [
    new TableRow({ children: [
      cell({ text: "#", bold: true, shading: BLUE, color: WHITE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "优化项", bold: true, shading: BLUE, color: WHITE, width: 2960 }),
      cell({ text: "影响", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "可行", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "紧急", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "总分", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "预期 Sprint", bold: true, shading: BLUE, color: WHITE, width: 2700 }),
    ]}),
    // P0 items
    new TableRow({ children: [
      cell({ text: "1", bold: true, shading: PALE_RED, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "前端API Key移除 → JWT认证", bold: true, shading: PALE_RED, width: 2960 }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "14", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER, color: RED }),
      cell({ text: "Sprint 1", shading: PALE_RED, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "2", bold: true, shading: PALE_RED, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "添加用户资源归属校验", bold: true, shading: PALE_RED, width: 2960 }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "14", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER, color: RED }),
      cell({ text: "Sprint 1", shading: PALE_RED, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "3", bold: true, shading: PALE_RED, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "AI生成核心链路测试补充", bold: true, shading: PALE_RED, width: 2960 }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "13", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER, color: RED }),
      cell({ text: "Sprint 1", shading: PALE_RED, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "4", bold: true, shading: PALE_RED, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "建立CI/CD自动化管道", bold: true, shading: PALE_RED, width: 2960 }),
      cell({ text: "5", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_RED, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "13", bold: true, shading: PALE_RED, width: 800, align: AlignmentType.CENTER, color: RED }),
      cell({ text: "Sprint 1", shading: PALE_RED, width: 2700 }),
    ]}),
    // P1 items
    new TableRow({ children: [
      cell({ text: "5", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "解决N+1查询（joinedload）", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "12", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "6", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "统一MinimaxClient实例化", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "11", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "7", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "ContextManager并发安全修复", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "11", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "8", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "消除重复代码(~300行)", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "5", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "11", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "9", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "前端hooks + 组件测试补充", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "11", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "10", bold: true, shading: PALE_ORANGE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "Agent单元测试补齐(7个)", bold: true, shading: PALE_ORANGE, width: 2960 }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "10", bold: true, shading: PALE_ORANGE, width: 800, align: AlignmentType.CENTER, color: ORANGE }),
      cell({ text: "Sprint 2", shading: PALE_ORANGE, width: 2700 }),
    ]}),
    // P2 items
    new TableRow({ children: [
      cell({ text: "11", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "引入Alembic数据库迁移", width: 2960 }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "9", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 3", width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "12", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "前端性能优化(memo/chunk)", width: 2960, shading: LIGHT_GRAY }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "9", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Sprint 3", width: 2700, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "13", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "设计Token统一到Tailwind", width: 2960 }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "8", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 3", width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "14", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "引入Redis后端缓存", width: 2960, shading: LIGHT_GRAY }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "8", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Sprint 3", width: 2700, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "15", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "统一UI组件库(shadcn/ui)", width: 2960 }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "7", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 3", width: 2700 }),
    ]}),
    // P3 items
    new TableRow({ children: [
      cell({ text: "16", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "异步任务持久化(SQLite表)", width: 2960, shading: LIGHT_GRAY }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "7", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Sprint 4", width: 2700, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "17", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "结构化日志+Prometheus", width: 2960 }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "7", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 4", width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "18", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "E2E测试(Playwright)", width: 2960, shading: LIGHT_GRAY }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "6", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Sprint 4", width: 2700, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "19", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "PostgreSQL迁移评估", width: 2960 }),
      cell({ text: "3", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "6", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 4", width: 2700 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "20", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "API文档重写与代码同步", width: 2960, shading: LIGHT_GRAY }),
      cell({ text: "2", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "7", width: 800, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Sprint 4", width: 2700, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "21", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "深色模式启用 + 归档历史文档", width: 2960 }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "4", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "1", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "6", width: 800, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 4", width: 2700 }),
    ]}),
  ]
});
children.push(priorityTable);
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 5. EXPECTED OUTCOMES
// ============================================================
children.push(heading("5. 预期成果与成功标准", 1));

children.push(para("每个优化项均定义了可量化的成功标准，以便在实施后进行效果评估：", { color: MED_GRAY }));
children.push(emptyLine());

const outcomesTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [500, 2400, 2400, 4060],
  rows: [
    new TableRow({ children: [
      cell({ text: "#", bold: true, shading: BLUE, color: WHITE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "优化项", bold: true, shading: BLUE, color: WHITE, width: 2400 }),
      cell({ text: "成功标准", bold: true, shading: BLUE, color: WHITE, width: 2400 }),
      cell({ text: "验证方法", bold: true, shading: BLUE, color: WHITE, width: 4060 }),
    ]}),
    // P0
    new TableRow({ children: [
      cell({ text: "1", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "API Key移除→JWT", width: 2400 }),
      cell({ text: "前端bundle中零API Key；DevTools无法提取认证凭据", width: 2400 }),
      cell({ text: "浏览器Network面板检查/前端源码全局搜索API_KEY", width: 4060 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "2", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "资源归属校验", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "用户A无法访问用户B的项目(403)；归属检查覆盖率100%", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "自动化测试: 用户A查询用户B项目返回403", width: 4060, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "3", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "AI生成链路测试", width: 2400 }),
      cell({ text: "generate_novel测试覆盖率≥80%", width: 2400 }),
      cell({ text: "pytest --cov=api/content_generation --cov-report=term", width: 4060 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "4", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "CI/CD管道", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "每次push自动运行测试；main分支合并前所有测试通过", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "GitHub Actions workflow状态徽章为绿色", width: 4060, shading: LIGHT_GRAY }),
    ]}),
    // P1
    new TableRow({ children: [
      cell({ text: "5", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "N+1查询解决", width: 2400 }),
      cell({ text: "章节列表API查询数由N+1降至2（含关联对象加载）", width: 2400 }),
      cell({ text: "SQLAlchemy echo=True观察SQL日志/APM监控", width: 4060 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "6-8", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "架构与代码质量三项", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "重复代码减少≥200行；ContextManager无竞态条件", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "代码审查+并发测试(pytest-asyncio + 并发测试用例)", width: 4060, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "9-10", width: 500, align: AlignmentType.CENTER }),
      cell({ text: "测试补充（前端+Agent）", width: 2400 }),
      cell({ text: "前端测试覆盖率≥30%；每个Agent≥3个测试用例", width: 2400 }),
      cell({ text: "Vitest coverage + pytest summary", width: 4060 }),
    ]}),
    // P2
    new TableRow({ children: [
      cell({ text: "11-15", width: 500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "P2五项优化", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "Alembic就绪；前端首屏加载<2s；后端热门API p99<200ms", width: 2400, shading: LIGHT_GRAY }),
      cell({ text: "Lighthouse 评分≥80；数据库迁移测试通过", width: 4060, shading: LIGHT_GRAY }),
    ]}),
  ]
});
children.push(outcomesTable);

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 6. TECHNICAL CONSTRAINTS
// ============================================================
children.push(heading("6. 技术约束与潜在挑战", 1));

children.push(heading("6.1 SQLite 迁移约束", 2));
children.push(para("当前数据库为 SQLite 单文件，以下操作受限于此架构："));
children.push(para("  a) 多 Worker 部署：SQLite 写锁为文件级，即使启用 WAL 模式，高并发写入仍会串行化"));
children.push(para("  b) 迁移至 PostgreSQL 需改造所有原生 SQL 查询（如 text('SELECT 1')），并处理 JSON 字段序列化差异"));
children.push(para("  c) 连接池配置在 SQLite 下与 PostgreSQL 有本质不同，切换需充分压测"));
children.push(emptyLine());

children.push(heading("6.2 用户系统引入的架构变更", 2));
children.push(para("添加用户认证将引起连锁变更："));
children.push(para("  a) 需要新的 User 模型 + 认证中间件 + 前端登录页面"));
children.push(para("  b) 所有现有 API 端点需添加用户上下文依赖（backend/main.py 路由注册已使用全局 Depends(verify_api_key)）"));
children.push(para("  c) 数据库迁移：现有数据的 creator_id 需设为 NULL 或默认管理员"));
children.push(para("  d) 前端需新增登录/注册页面和路由守卫"));
children.push(emptyLine());

children.push(heading("6.3 技术栈版本约束", 2));
children.push(para("  a) Vite 4 → 6 升级涉及配置迁移和可能的插件兼容性问题"));
children.push(para("  b) React 18 → 19 涉及 Suspense 行为和并发模式变更"));
children.push(para("  c) Pydantic V2 Config 类已废弃，需迁移到 model_config"));
children.push(para("  d) SQLAlchemy declarative_base() 已废弃，需迁移到 DeclarativeBase"));
children.push(emptyLine());

children.push(heading("6.4 资源限制", 2));
children.push(para("  a) 团队资源：当前为单人项目，所有 Sprint 计划需考虑上下文切换成本"));
children.push(para("  b) 基础设施：Redis 和 CI/CD 需要额外服务器/服务资源"));
children.push(para("  c) MiniMax API 依赖：测试覆盖受限于 API 调用成本，需合理的 Mock 策略"));
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 7. IMPLEMENTATION TIMELINE
// ============================================================
children.push(heading("7. 实施时间线与资源配置", 1));

children.push(heading("7.1 Sprint 路线图", 2));

const timelineTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [1200, 1200, 2960, 2000, 2000],
  rows: [
    new TableRow({ children: [
      cell({ text: "Sprint", bold: true, shading: BLUE, color: WHITE, width: 1200 }),
      cell({ text: "周期", bold: true, shading: BLUE, color: WHITE, width: 1200 }),
      cell({ text: "任务", bold: true, shading: BLUE, color: WHITE, width: 2960 }),
      cell({ text: "交付物", bold: true, shading: BLUE, color: WHITE, width: 2000 }),
      cell({ text: "人力", bold: true, shading: BLUE, color: WHITE, width: 2000 }),
    ]}),
    // Sprint 1
    new TableRow({ children: [
      cell({ text: "Sprint 1\n🔴 阻塞项", bold: true, shading: PALE_RED, width: 1200 }),
      cell({ text: "Week 1-2", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: ["1. API Key移除→JWT认证", "2. 资源归属校验", "3. AI生成核心链路测试", "4. CI/CD管道搭建"], width: 2960 }),
      cell({ text: ["JWT认证端点", "creator_id迁移脚本", "generate_novel测试套件", "GitHub Actions配置"], width: 2000 }),
      cell({ text: ["后端 4人日", "前端 2人日", "DevOps 1人日"], width: 2000 }),
    ]}),
    // Sprint 2
    new TableRow({ children: [
      cell({ text: "Sprint 2\n🟠 强化", bold: true, shading: PALE_ORANGE, width: 1200 }),
      cell({ text: "Week 3-4", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: ["5. N+1查询解决", "6. MinimaxClient统一", "7. ContextManager并发修复", "8. 消除重复代码", "9. 前端测试补充", "10. Agent测试补齐"], width: 2960 }),
      cell({ text: ["优化后CRUD", "shared/ai_helpers.py", "thread-safe ContextManager", "7个Agent测试文件"], width: 2000 }),
      cell({ text: ["后端 8人日", "前端 3人日"], width: 2000 }),
    ]}),
    // Sprint 3
    new TableRow({ children: [
      cell({ text: "Sprint 3\n🟡 提升", bold: true, width: 1200 }),
      cell({ text: "Week 5-6", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: ["11. Alembic迁移", "12. 前端性能优化", "13. 设计Token统一", "14. Redis缓存", "15. 组件库统一"], width: 2960 }),
      cell({ text: ["Alembic配置+迁移脚本", "优化后tailwind.config", "Redis Docker配置", "移除Ant Design"], width: 2000 }),
      cell({ text: ["后端 5人日", "前端 4人日", "DevOps 2人日"], width: 2000 }),
    ]}),
    // Sprint 4
    new TableRow({ children: [
      cell({ text: "Sprint 4\n🟢 完善", bold: true, width: 1200 }),
      cell({ text: "Week 7-10", width: 1200, align: AlignmentType.CENTER }),
      cell({ text: ["16. 异步任务持久化", "17. 结构化日志+监控", "18. E2E测试", "19. PostgreSQL评估", "20. API文档重写", "21. 深色模式+归档"], width: 2960 }),
      cell({ text: ["task_results表", "Prometheus面板", "Playwright测试套件", "PostgreSQL迁移计划", "新版API_DOCUMENTATION.md"], width: 2000 }),
      cell({ text: ["后端 6人日", "前端 3人日", "DevOps 3人日"], width: 2000 }),
    ]}),
  ]
});
children.push(timelineTable);
children.push(emptyLine());

children.push(heading("7.2 总资源估算", 2));

const resourceTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [3000, 2000, 2000, 2360],
  rows: [
    new TableRow({ children: [
      cell({ text: "角色", bold: true, shading: BLUE, color: WHITE, width: 3000 }),
      cell({ text: "总人日", bold: true, shading: BLUE, color: WHITE, width: 2000, align: AlignmentType.CENTER }),
      cell({ text: "关键依赖", bold: true, shading: BLUE, color: WHITE, width: 2000 }),
      cell({ text: "风险", bold: true, shading: BLUE, color: WHITE, width: 2360 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "后端开发", width: 3000 }),
      cell({ text: "23 人日", width: 2000, align: AlignmentType.CENTER }),
      cell({ text: "Python 3.12+", width: 2000 }),
      cell({ text: "用户系统架构变更风险", width: 2360 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "前端开发", width: 3000, shading: LIGHT_GRAY }),
      cell({ text: "12 人日", width: 2000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "Node 25+, React 18+", width: 2000, shading: LIGHT_GRAY }),
      cell({ text: "Vite 6升级兼容性", width: 2360, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "DevOps/基础设施", width: 3000 }),
      cell({ text: "6 人日", width: 2000, align: AlignmentType.CENTER }),
      cell({ text: "Docker, Redis, GH Actions", width: 2000 }),
      cell({ text: "Redis/CI基础设施获取", width: 2360 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "QA/测试", width: 3000, shading: LIGHT_GRAY }),
      cell({ text: "5 人日", width: 2000, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "pytest, Vitest, Playwright", width: 2000, shading: LIGHT_GRAY }),
      cell({ text: "Mock策略设计复杂度", width: 2360, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "总计", bold: true, width: 3000 }),
      cell({ text: "46 人日", bold: true, width: 2000, align: AlignmentType.CENTER }),
      cell({ text: "~10 周", bold: true, width: 2000 }),
      cell({ text: "单人项目需合理分配", width: 2360 }),
    ]}),
  ]
});
children.push(resourceTable);
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 8. MONITORING & EVALUATION FRAMEWORK
// ============================================================
children.push(heading("8. 监控与评估框架", 1));

children.push(para("为确保优化效果可量化评估，建立以下三层监控体系：", { bold: true }));
children.push(emptyLine());

children.push(heading("8.1 技术指标 (Technical KPIs)", 2));

const kpiTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [2200, 1500, 1500, 1500, 2660],
  rows: [
    new TableRow({ children: [
      cell({ text: "指标", bold: true, shading: BLUE, color: WHITE, width: 2200 }),
      cell({ text: "当前值", bold: true, shading: BLUE, color: WHITE, width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 2目标", bold: true, shading: BLUE, color: WHITE, width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "Sprint 4目标", bold: true, shading: BLUE, color: WHITE, width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "测量方式", bold: true, shading: BLUE, color: WHITE, width: 2660 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "后端测试覆盖率", width: 2200 }),
      cell({ text: "~25%", width: 1500, align: AlignmentType.CENTER, color: RED, bold: true }),
      cell({ text: "≥50%", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "≥70%", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "pytest --cov", width: 2660 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "前端测试覆盖率", width: 2200, shading: LIGHT_GRAY }),
      cell({ text: "~8%", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: RED, bold: true }),
      cell({ text: "≥20%", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "≥40%", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "vitest --coverage", width: 2660, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "API响应时间(p99)", width: 2200 }),
      cell({ text: "未知", width: 1500, align: AlignmentType.CENTER, color: ORANGE, bold: true }),
      cell({ text: "已建立基线", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "<500ms(GET) <2s(POST)", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "RequestLogging中间件+Prometheus", width: 2660 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "数据库每请求查询数", width: 2200, shading: LIGHT_GRAY }),
      cell({ text: "N+1(章节列表)", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: RED, bold: true }),
      cell({ text: "≤3(章节列表)", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "≤3(全路由N+1消除)", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "SQLAlchemy echo + 日志分析", width: 2660, shading: LIGHT_GRAY }),
    ]}),
    new TableRow({ children: [
      cell({ text: "前端Lighthouse得分", width: 2200 }),
      cell({ text: "未知", width: 1500, align: AlignmentType.CENTER, color: ORANGE, bold: true }),
      cell({ text: "≥70", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "≥85", width: 1500, align: AlignmentType.CENTER }),
      cell({ text: "Chrome DevTools Lighthouse", width: 2660 }),
    ]}),
    new TableRow({ children: [
      cell({ text: "安全漏洞数(Critical+)", width: 2200, shading: LIGHT_GRAY }),
      cell({ text: "4个🔴", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: RED, bold: true }),
      cell({ text: "0个🔴", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY, color: GREEN, bold: true }),
      cell({ text: "0个🔴", width: 1500, align: AlignmentType.CENTER, shading: LIGHT_GRAY }),
      cell({ text: "安全审查报告", width: 2660, shading: LIGHT_GRAY }),
    ]}),
  ]
});
children.push(kpiTable);
children.push(emptyLine());

children.push(heading("8.2 审查节奏 (Review Cadence)", 2));
children.push(para("  a) 每日：开发者自测（pytest / vitest）"));
children.push(para("  b) 每 Sprint 结束：CI/CD 自动运行全量测试 + Lighthouse 审计"));
children.push(para("  c) 每两个 Sprint：安全复审（OWASP Top 10 checklist）"));
children.push(para("  d) Sprint 4 结束：最终审查报告（对照本文档所有 KPI）"));
children.push(emptyLine());

children.push(heading("8.3 门禁标准 (Quality Gates)", 2));
children.push(para("以下条件未满足时禁止合并到 main 分支："));
children.push(para("  a) 后端测试覆盖率 < 当前值（只升不降）"));
children.push(para("  b) CI/CD pipeline 任一步骤失败"));
children.push(para("  c) 新增 🔴 级安全问题"));
children.push(para("  d) 未通过代码审查（Code Review）"));
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// APPENDIX A: FULL ISSUE LIST
// ============================================================
children.push(heading("附录 A: 完整问题清单", 1));
children.push(para("以下列出 38 条已识别问题，按严重度分组。来源标注：R=Review.docx, G=GStack审计", { color: MED_GRAY }));
children.push(emptyLine());

// Simplified appendix table - key issues only
const appendixTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [500, 800, 2200, 1600, 1400, 2860],
  rows: [
    new TableRow({ children: [
      cell({ text: "#", bold: true, shading: BLUE, color: WHITE, width: 500, align: AlignmentType.CENTER }),
      cell({ text: "级别", bold: true, shading: BLUE, color: WHITE, width: 800, align: AlignmentType.CENTER }),
      cell({ text: "问题", bold: true, shading: BLUE, color: WHITE, width: 2200 }),
      cell({ text: "来源", bold: true, shading: BLUE, color: WHITE, width: 1600 }),
      cell({ text: "类别", bold: true, shading: BLUE, color: WHITE, width: 1400 }),
      cell({ text: "建议操作", bold: true, shading: BLUE, color: WHITE, width: 2860 }),
    ]}),
  ]
});

// Add rows for all 38 issues
const issues = [
  ["1","🔴","API Key嵌入前端JS bundle","R+G","安全","JWT认证替代"],
  ["2","🔴","无用户级访问控制","G","安全","creator_id + 权限"],
  ["3","🔴","AI生成核心链路零测试","R+G","测试","补齐generate_novel测试"],
  ["4","🔴","无CI/CD管道","G","DevOps","GitHub Actions"],
  ["5","🟠","两套MinimaxClient实例化路径","G","架构","统一单例"],
  ["6","🟠","ContextManager并发竞态","G","并发","asyncio.Lock"],
  ["7","🟠","~300行重复代码(AI模块)","G","代码","提取shared模块"],
  ["8","🟠","缺少CSP响应头","G","安全","添加CSP头"],
  ["9","🟠","N+1查询问题","R","性能","joinedload"],
  ["10","🟠","生产配置无强制校验","R","安全","启动时校验"],
  ["11","🟠","无数据库迁移策略","G","可维护","Alembic"],
  ["12","🟠","7个Agent缺独立测试","G","测试","各≥3测试用例"],
  ["13","🟠","前端测试仅8%覆盖率","R+G","测试","Vitest+TestingLib"],
  ["14","🟠","RateLimit仅单进程有效","G","安全","Redis分布式"],
  ["15","🟠","SQLite单机锁限制","G","可扩展","评估PG迁移"],
  ["16","🟠","双组件库(AntD+shadcn)混用","G","设计","统一shadcn/ui"],
  ["17","🟠","设计Token未落地Tailwind","G","设计","theme.extend映射"],
  ["18","🟠","API文档与代码脱节","G","文档","重写文档"],
  ["19","🟠","限流内存存储重启丢失","G","安全","Redis持久化"],
  ["20","🟠","数据库写入过于频繁","G","性能","批量写入缓冲"],
  ["21","🟠","load_from_db异常吞掉","G","代码","细化异常处理"],
  ["22","🟠","Agent硬编码model参数","G","代码","从config读取"],
  ["23","🟡","面包屑硬编码映射","G","代码","提取路由配置"],
  ["24","🟡","minimax_api_key全局可访问","G","安全","getter访问"],
  ["25","🟡","缺少结构化日志","G","可维护","python-json-logger"],
  ["26","🟡","fetch不支持进度回调","G","代码","大文件场景优化"],
  ["27","🟡","历史文档堆积(7份Phase报告)","G","文档","归档整理"],
  ["28","🟡","角色数硬编码默认值","G","代码","配置项提取"],
  ["29","🟡","Mock使用过于宽泛","G","测试","精确Mock策略"],
  ["30","🟡","进度条样式不一致","G","设计","共享组件"],
  ["31","🟡","async_engine未使用","G","代码","移除或完成迁移"],
  ["32","🟡","generate_with_retry缺fallback","G","代码","添加异常处理"],
  ["33","🟡","health端点暴露DB状态","G","安全","不暴露详情"],
  ["34","🟡","前端依赖版本锁定不精确","G","质量","package-lock.json"],
  ["35","🟡","前端chunk过大(>500KB)","R","性能","代码分割"],
  ["36","🟡","缺少多阶段Docker构建","G","部署","镜像体积优化"],
  ["37","🟡","请求日志记录客户端IP","G","合规","IP匿名化选项"],
  ["38","🟡","限制检查高频触发","G","性能","降低检查频率"],
];

issues.forEach((row, idx) => {
  const shade = idx % 2 === 1 ? LIGHT_GRAY : WHITE;
  const severityColor = row[1] === "🔴" ? RED : row[1] === "🟠" ? ORANGE : MED_GRAY;
  appendixTable.root[appendixTable.root.length - 1].root.push(
    new TableRow({
      children: [
        cell({ text: row[0], width: 500, align: AlignmentType.CENTER, shading: shade }),
        cell({ text: row[1], bold: true, width: 800, align: AlignmentType.CENTER, shading: shade, color: severityColor }),
        cell({ text: row[2], width: 2200, shading: shade }),
        cell({ text: row[3], width: 1600, align: AlignmentType.CENTER, shading: shade }),
        cell({ text: row[4], width: 1400, align: AlignmentType.CENTER, shading: shade }),
        cell({ text: row[5], width: 2860, shading: shade }),
      ]
    })
  );
});

children.push(appendixTable);
children.push(emptyLine());

children.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// APPENDIX B: KEY FILES
// ============================================================
children.push(heading("附录 B: 关键文件清单", 1));
children.push(para("审查涉及的核心文件路径（供实施时参考）：", { color: MED_GRAY }));
children.push(emptyLine());

const fileTable = new Table({
  width: { size: CONTENT_WIDTH, type: WidthType.DXA },
  columnWidths: [4680, 4680],
  rows: [
    new TableRow({ children: [
      cell({ text: "后端文件", bold: true, shading: BLUE, color: WHITE, width: 4680 }),
      cell({ text: "前端文件", bold: true, shading: BLUE, color: WHITE, width: 4680 }),
    ]}),
  ]
});

const backendFiles = [
  "backend/main.py — FastAPI入口+中间件链",
  "backend/config.py — Pydantic Settings配置",
  "backend/database/database.py — DB引擎+会话管理",
  "backend/database/crud.py — CRUD基类+专用子类",
  "backend/core/context_manager.py — 上下文管理",
  "backend/core/memory_manager.py — 记忆管理",
  "backend/core/minimax_client.py — MiniMax API客户端",
  "backend/api/content_generation.py — AI内容生成(565行)",
  "backend/api/ai_generation.py — AI辅助生成(550行)",
  "backend/api/projects.py — 项目管理API",
  "backend/api/chapters.py — 章节管理API",
  "backend/api/characters.py — 角色管理API",
  "backend/api/outlines.py — 大纲管理API",
  "backend/api/export.py — 导出API",
  "backend/agents/base_agent.py — Agent基类",
  "backend/agents/writer_agent.py — 写作Agent",
  "backend/agents/editor_agent.py — 编辑Agent",
  "backend/agents/integration_agent.py — 整合Agent",
  "backend/tests/conftest.py — 测试fixtures",
  "backend/tests/test_api.py — API测试",
  "backend/tests/test_agents.py — Agent测试",
];

const frontendFiles = [
  "frontend/src/App.tsx — 根组件+路由",
  "frontend/src/api/client.ts — HTTP客户端(279行)",
  "frontend/src/pages/Home.tsx — 首页",
  "frontend/src/pages/Project.tsx — 项目详情页",
  "frontend/src/pages/Edit/index.tsx — 编辑页(三栏布局)",
  "frontend/src/pages/Characters.tsx — 角色管理页",
  "frontend/src/stores/projectStore.ts — Zustand状态",
  "frontend/src/components/ui/ — shadcn/ui组件(52文件)",
  "frontend/package.json — 前端依赖",
  "frontend/vite.config.ts — Vite构建配置",
  "frontend/tailwind.config.* — Tailwind配置",
  "docker-compose.yml",
  "docker-compose-minimal.yml",
  "DESIGN_SYSTEM.md",
  "API_DOCUMENTATION.md",
  "CODING_STANDARDS.md",
  "DEPLOYMENT_GUIDE.md",
  "PROJECT_STRUCTURE.md",
  "reviews/comprehensive-review-report.docx",
  "deliverables/gstack/comprehensive-audit-novel-creator-2026-05-08.md",
];

const maxRows = Math.max(backendFiles.length, frontendFiles.length);
for (let i = 0; i < maxRows; i++) {
  const be = backendFiles[i] || "";
  const fe = frontendFiles[i] || "";
  const shade = i % 2 === 1 ? LIGHT_GRAY : WHITE;
  fileTable.root[fileTable.root.length - 1].root.push(
    new TableRow({
      children: [
        cell({ text: be, width: 4680, shading: shade }),
        cell({ text: fe, width: 4680, shading: shade }),
      ]
    })
  );
}

children.push(fileTable);
children.push(emptyLine());

children.push(hr());
children.push(new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 200, after: 100 },
  children: [new TextRun({ text: "\u2014 报告结束 \u2014", size: 22, color: MED_GRAY, italics: true })]
}));

// ============================================================
// BUILD DOCUMENT
// ============================================================
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: BLUE },
        paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: BLUE },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: DARK_GRAY },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
        margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN }
      }
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BLUE, space: 4 } },
          children: [
            new TextRun({ text: "AI-Novel-Creator \u4F18\u5316\u5B9E\u65BD\u62A5\u544A", size: 18, color: MED_GRAY, italics: true }),
            new TextRun({ text: "  |  \u673A\u5BC6", size: 18, color: MED_GRAY }),
          ]
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: BLUE, space: 4 } },
          children: [
            new TextRun({ text: "\u7B2C ", size: 18, color: MED_GRAY }),
            new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MED_GRAY }),
            new TextRun({ text: " \u9875", size: 18, color: MED_GRAY }),
          ]
        })]
      })
    },
    children
  }]
});

// ─── Generate ────────────────────────────────────────────────────────
const outputPath = "C:\\Users\\Aaaaaaa\\Documents\\trae_projects\\ai-novel-creator\\reviews\\comprehensive-optimization-report.docx";

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(outputPath, buffer);
  console.log("Report generated: " + outputPath);
  console.log("File size: " + (buffer.length / 1024).toFixed(1) + " KB");
}).catch(err => {
  console.error("Error generating report:", err);
  process.exit(1);
});
