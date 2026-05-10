const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType, LevelFormat } = require('docx');
const fs = require('fs');

// 中文字体配置
const cjkFont = "Microsoft YaHei";
const latinFont = "Arial";

// 辅助函数：创建带样式的文本
function text(content, options = {}) {
  return new TextRun({
    text: content,
    font: { ascii: latinFont, hAnsi: latinFont, eastAsia: cjkFont },
    size: options.size || 24,
    bold: options.bold || false,
    color: options.color || undefined,
  });
}

// 辅助函数：创建表格单元格
function cell(content, options = {}) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
  return new TableCell({
    borders: { top: border, bottom: border, left: border, right: border },
    shading: options.shading ? { fill: options.shading, type: ShadingType.CLEAR } : undefined,
    width: options.width ? { size: options.width, type: WidthType.DXA } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({
      children: [text(content, { size: options.size || 21 })],
      alignment: options.align || AlignmentType.LEFT,
    })],
  });
}

// 评分颜色
function scoreColor(score) {
  if (score >= 8) return "2E7D32"; // 绿色
  if (score >= 6) return "F57C00"; // 橙色
  return "C62828"; // 红色
}

const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: { ascii: latinFont, hAnsi: latinFont, eastAsia: cjkFont },
          size: 24,
        },
      },
    },
    paragraphStyles: [
      {
        id: "Heading1",
        name: "Heading 1",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { size: 36, bold: true, font: { ascii: latinFont, hAnsi: latinFont, eastAsia: cjkFont } },
        paragraph: { spacing: { before: 240, after: 240 }, outlineLevel: 0, keepNext: false, keepLines: false },
      },
      {
        id: "Heading2",
        name: "Heading 2",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { size: 28, bold: true, font: { ascii: latinFont, hAnsi: latinFont, eastAsia: cjkFont } },
        paragraph: { spacing: { before: 180, after: 180 }, outlineLevel: 1, keepNext: false, keepLines: false },
      },
      {
        id: "Heading3",
        name: "Heading 3",
        basedOn: "Normal",
        next: "Normal",
        quickFormat: true,
        run: { size: 26, bold: true, font: { ascii: latinFont, hAnsi: latinFont, eastAsia: cjkFont } },
        paragraph: { spacing: { before: 120, after: 120 }, outlineLevel: 2, keepNext: false, keepLines: false },
      },
    ],
  },
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0,
          format: LevelFormat.BULLET,
          text: "•",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } },
        }],
      },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    children: [
      // 标题
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        children: [text("AI Novel Creator 项目", { size: 40, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [text("全面系统性审查报告", { size: 36, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [text("审查日期：2026年5月8日", { size: 22 })],
      }),

      // 执行摘要
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("一、执行摘要")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("本报告对 AI Novel Creator 项目进行了全面系统性审查，涵盖代码质量、架构设计、性能优化、安全性、可维护性、文档完整性及测试覆盖率等七个关键维度。", { size: 22 })],
      }),

      // 总体评分表
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("1.1 总体评分")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [3500, 2000, 3860],
        rows: [
          new TableRow({
            children: [
              cell("评估维度", { shading: "4472C4", size: 22 }),
              cell("评分", { shading: "4472C4", size: 22 }),
              cell("等级", { shading: "4472C4", size: 22 }),
            ],
          }),
          new TableRow({ children: [
            cell("代码质量", { size: 21 }),
            cell("7.8/10", { size: 21, color: scoreColor(7.8) }),
            cell("良好", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("架构设计", { size: 21 }),
            cell("7.8/10", { size: 21, color: scoreColor(7.8) }),
            cell("良好", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("性能优化", { size: 21 }),
            cell("6.5/10", { size: 21, color: scoreColor(6.5) }),
            cell("中等", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("安全性", { size: 21 }),
            cell("7.5/10", { size: 21, color: scoreColor(7.5) }),
            cell("良好", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("可维护性", { size: 21 }),
            cell("7.5/10", { size: 21, color: scoreColor(7.5) }),
            cell("良好", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("文档完整性", { size: 21 }),
            cell("7.5/10", { size: 21, color: scoreColor(7.5) }),
            cell("良好", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("测试覆盖率", { size: 21 }),
            cell("5.0/10", { size: 21, color: scoreColor(5.0) }),
            cell("需改进", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("综合评分", { shading: "D9E2F3", size: 22 }),
            cell("7.1/10", { shading: "D9E2F3", size: 22, bold: true }),
            cell("良好", { shading: "D9E2F3", size: 22, bold: true }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 关键发现
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("1.2 关键发现")],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("项目采用现代技术栈（React 18 + FastAPI + SQLAlchemy 2.0），架构设计合理", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("前端测试覆盖率严重不足（约8%），是最大短板", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("性能方面存在 N+1 查询和组件重渲染问题", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("安全性整体良好，但生产环境配置需加强校验", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 240 },
        children: [text("文档完善度高，但代码注释覆盖率有待提升", { size: 22 })],
      }),

      // 项目概况
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("二、项目概况")],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("2.1 基本信息")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [3000, 6360],
        rows: [
          new TableRow({ children: [
            cell("项目名称", { shading: "F2F2F2", size: 21 }),
            cell("AI Novel Creator（多Agent协作小说创作平台）", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("项目类型", { shading: "F2F2F2", size: 21 }),
            cell("Web应用（前后端分离）", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("前端技术栈", { shading: "F2F2F2", size: 21 }),
            cell("React 18 + TypeScript + Vite + Tailwind CSS + Zustand + React Query", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("后端技术栈", { shading: "F2F2F2", size: 21 }),
            cell("FastAPI + Python + SQLAlchemy 2.0 + SQLite + Minimax API", { size: 21 }),
          ]}),
          new TableRow({ children: [
            cell("部署方式", { shading: "F2F2F2", size: 21 }),
            cell("Docker Compose（含Prometheus + Grafana监控）", { size: 21 }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 代码质量章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("三、代码质量评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：7.8/10（前端 7.5/10，后端 8.0/10）", { size: 22, bold: true })],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("3.1 优势")],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("TypeScript 类型覆盖率高，类型定义规范", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("Python 类型注解完整，Pydantic 模型设计良好", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("异常处理机制完善，生产环境安全", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 120 },
        children: [text("命名规范一致，代码可读性好", { size: 22 })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("3.2 问题清单")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [1500, 4000, 2000, 1860],
        rows: [
          new TableRow({ children: [
            cell("ID", { shading: "4472C4", size: 20 }),
            cell("问题描述", { shading: "4472C4", size: 20 }),
            cell("位置", { shading: "4472C4", size: 20 }),
            cell("优先级", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("CQ-01", { size: 20 }),
            cell("generate_novel 函数过长（220行）", { size: 20 }),
            cell("content_generation.py", { size: 20 }),
            cell("高", { size: 20, color: "C62828" }),
          ]}),
          new TableRow({ children: [
            cell("CQ-02", { size: 20 }),
            cell("write_content 函数职责过多", { size: 20 }),
            cell("writer_agent.py", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
          new TableRow({ children: [
            cell("CQ-03", { size: 20 }),
            cell("Hooks 结构重复可提取通用模式", { size: 20 }),
            cell("frontend/hooks/", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 架构设计章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("四、架构设计评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：7.8/10", { size: 22, bold: true })],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("4.1 架构模式")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("项目采用前后端分离架构，后端使用分层架构（API/Core/Database/Models），前端采用功能分组组织。Agent模式设计良好，有抽象基类 BaseAgent。", { size: 22 })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("4.2 架构问题")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [1500, 4000, 2000, 1860],
        rows: [
          new TableRow({ children: [
            cell("ID", { shading: "4472C4", size: 20 }),
            cell("问题描述", { shading: "4472C4", size: 20 }),
            cell("影响", { shading: "4472C4", size: 20 }),
            cell("优先级", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("ARCH-01", { size: 20 }),
            cell("数据库同步/异步混用", { size: 20 }),
            cell("可能阻塞事件循环", { size: 20 }),
            cell("高", { size: 20, color: "C62828" }),
          ]}),
          new TableRow({ children: [
            cell("ARCH-02", { size: 20 }),
            cell("API层使用全局单例模式", { size: 20 }),
            cell("测试困难", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
          new TableRow({ children: [
            cell("ARCH-03", { size: 20 }),
            cell("缺少Service层抽象", { size: 20 }),
            cell("业务与API耦合", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 性能优化章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("五、性能优化评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：6.5/10", { size: 22, bold: true })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("5.1 性能瓶颈")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [2000, 3500, 2000, 1860],
        rows: [
          new TableRow({ children: [
            cell("瓶颈", { shading: "4472C4", size: 20 }),
            cell("位置", { shading: "4472C4", size: 20 }),
            cell("影响", { shading: "4472C4", size: 20 }),
            cell("优先级", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("N+1查询", { size: 20 }),
            cell("content_generation.py", { size: 20 }),
            cell("角色查询性能差", { size: 20 }),
            cell("高", { size: 20, color: "C62828" }),
          ]}),
          new TableRow({ children: [
            cell("组件重渲染", { size: 20 }),
            cell("Edit/index.tsx", { size: 20 }),
            cell("UI卡顿", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
          new TableRow({ children: [
            cell("无后端缓存", { size: 20 }),
            cell("所有API端点", { size: 20 }),
            cell("重复查询数据库", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 安全性章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("六、安全性评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：7.5/10", { size: 22, bold: true })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("6.1 安全风险清单")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [1200, 3500, 1500, 1200, 1960],
        rows: [
          new TableRow({ children: [
            cell("ID", { shading: "4472C4", size: 19 }),
            cell("风险描述", { shading: "4472C4", size: 19 }),
            cell("CVSS", { shading: "4472C4", size: 19 }),
            cell("等级", { shading: "4472C4", size: 19 }),
            cell("位置", { shading: "4472C4", size: 19 }),
          ]}),
          new TableRow({ children: [
            cell("SEC-001", { size: 19 }),
            cell("API认证可通过环境变量禁用", { size: 19 }),
            cell("5.3", { size: 19 }),
            cell("中", { size: 19, color: "F57C00" }),
            cell("main.py:36", { size: 19 }),
          ]}),
          new TableRow({ children: [
            cell("SEC-002", { size: 19 }),
            cell("数值输入缺少范围验证", { size: 19 }),
            cell("5.3", { size: 19 }),
            cell("中", { size: 19, color: "F57C00" }),
            cell("outlines.py:194", { size: 19 }),
          ]}),
          new TableRow({ children: [
            cell("SEC-003", { size: 19 }),
            cell("CORS生产配置依赖环境变量", { size: 19 }),
            cell("5.3", { size: 19 }),
            cell("中", { size: 19, color: "F57C00" }),
            cell("main.py:109", { size: 19 }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 可维护性章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("七、可维护性与技术债务")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：7.5/10", { size: 22, bold: true })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("7.1 技术债务清单")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [1500, 4000, 2000, 1860],
        rows: [
          new TableRow({ children: [
            cell("ID", { shading: "4472C4", size: 20 }),
            cell("债务描述", { shading: "4472C4", size: 20 }),
            cell("影响", { shading: "4472C4", size: 20 }),
            cell("优先级", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("TD-01", { size: 20 }),
            cell("硬编码默认值（target_word_count=10000）", { size: 20 }),
            cell("可配置性差", { size: 20 }),
            cell("高", { size: 20, color: "C62828" }),
          ]}),
          new TableRow({ children: [
            cell("TD-02", { size: 20 }),
            cell("同步/异步数据库临时方案", { size: 20 }),
            cell("技术债务", { size: 20 }),
            cell("中", { size: 20, color: "F57C00" }),
          ]}),
          new TableRow({ children: [
            cell("TD-03", { size: 20 }),
            cell("魔法数字（Progress 35）", { size: 20 }),
            cell("可维护性差", { size: 20 }),
            cell("低", { size: 20, color: "2E7D32" }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 文档完整性章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("八、文档完整性评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：7.5/10", { size: 22, bold: true })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("8.1 文档清单")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [3000, 2000, 2000, 2360],
        rows: [
          new TableRow({ children: [
            cell("文档类型", { shading: "4472C4", size: 20 }),
            cell("状态", { shading: "4472C4", size: 20 }),
            cell("评分", { shading: "4472C4", size: 20 }),
            cell("备注", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("README.md", { size: 20 }),
            cell("✅ 存在", { size: 20 }),
            cell("9/10", { size: 20 }),
            cell("内容完整", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("API文档", { size: 20 }),
            cell("✅ 存在", { size: 20 }),
            cell("8/10", { size: 20 }),
            cell("FastAPI自动文档", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("部署文档", { size: 20 }),
            cell("✅ 存在", { size: 20 }),
            cell("9/10", { size: 20 }),
            cell("非常完善", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("代码注释", { size: 20 }),
            cell("⚠️ 部分缺失", { size: 20 }),
            cell("6/10", { size: 20 }),
            cell("模型层注释不足", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("数据库架构文档", { size: 20 }),
            cell("❌ 缺失", { size: 20 }),
            cell("-", { size: 20 }),
            cell("需要补充", { size: 20 }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 测试覆盖率章节
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("九、测试覆盖率评估")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("评分：5.0/10", { size: 22, bold: true, color: "C62828" })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("9.1 测试覆盖情况")],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [2500, 2000, 2000, 2860],
        rows: [
          new TableRow({ children: [
            cell("模块", { shading: "4472C4", size: 20 }),
            cell("测试文件数", { shading: "4472C4", size: 20 }),
            cell("覆盖率", { shading: "4472C4", size: 20 }),
            cell("缺口", { shading: "4472C4", size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("后端单元测试", { size: 20 }),
            cell("9个", { size: 20 }),
            cell("~19%", { size: 20 }),
            cell("Agent系统覆盖不足", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("前端单元测试", { size: 20 }),
            cell("7个", { size: 20 }),
            cell("~8%", { size: 20, color: "C62828" }),
            cell("Hooks、API层缺失", { size: 20 }),
          ]}),
          new TableRow({ children: [
            cell("E2E测试", { size: 20 }),
            cell("0个", { size: 20 }),
            cell("0%", { size: 20, color: "C62828" }),
            cell("完全缺失", { size: 20 }),
          ]}),
        ],
      }),
      new Paragraph({ spacing: { after: 240 }, children: [] }),

      // 改进建议
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("十、改进建议与实施路线图")],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("10.1 高优先级（1-2周）")],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("重构 content_generation.py 中的 generate_novel 函数（拆分职责）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("解决 N+1 查询问题（使用 joinedload/selectinload）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("添加前端关键 Hooks 测试（useProject、useChapter、useCharacter）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 120 },
        children: [text("修复生产环境安全配置强制校验", { size: 22 })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("10.2 中优先级（1个月）")],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("完成数据库全异步迁移", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("添加后端缓存层（Redis）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("补充前端页面组件测试", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 120 },
        children: [text("创建数据库架构文档", { size: 22 })],
      }),

      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [text("10.3 低优先级（2-3个月）")],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("引入 E2E 测试（Playwright/Cypress）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("添加国际化支持", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("引入消息队列处理异步任务", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 240 },
        children: [text("评估数据库迁移至 PostgreSQL", { size: 22 })],
      }),

      // 总结
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [text("十一、总结")],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("AI Novel Creator 项目整体质量良好（综合评分 7.1/10），采用现代技术栈，架构设计合理，安全性和可维护性达标。主要改进方向为：", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("测试覆盖率提升（特别是前端）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("性能优化（N+1查询、组件重渲染）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [text("代码质量（长函数重构）", { size: 22 })],
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        spacing: { after: 120 },
        children: [text("文档完善（数据库架构、代码注释）", { size: 22 })],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [text("建议优先处理高优先级项，特别是测试覆盖率和性能优化，这将显著提升项目的生产就绪程度。", { size: 22, bold: true })],
      }),

      // 页脚
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400 },
        children: [text("— 报告结束 —", { size: 20, color: "666666" })],
      }),
    ],
  }],
});

// 生成文档
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("C:\\Users\\Aaaaaaa\\Documents\\trae_projects\\ai-novel-creator\\reviews\\comprehensive-review-report.docx", buffer);
  console.log("报告已生成: comprehensive-review-report.docx");
});
