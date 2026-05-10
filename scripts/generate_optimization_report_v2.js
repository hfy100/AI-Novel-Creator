const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel,
  BorderStyle, WidthType, ShadingType, PageNumber, PageBreak
} = require("docx");

// ─── Constants ──────────────────────────────────────────────────────
const PW = 12240, PH = 15840, M = 1440, CW = PW - M * 2;
const _B = "1F4E79", _LB = "D6E4F0", _DG = "333333", _MG = "666666", _LG = "F2F2F2";
const _GN = "2E7D32", _RD = "C62828", _OR = "E65100", _WH = "FFFFFF";
const _PG = "E8F5E9", _PR = "FFEBEE", _PO = "FFF3E0";

const _bd = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const _bds = { top: _bd, bottom: _bd, left: _bd, right: _bd };

function c(opts) {
  const { t, b, cl, s, a } = opts;
  const kids = Array.isArray(t) ? t.map((x,i) => new TextRun({ text: x, bold: b||false, color: cl||_DG, size: 20 })) :
    [new TextRun({ text: t||"", bold: b||false, color: cl||_DG, size: 20 })];
  return new TableCell({
    borders: _bds, width: opts.w ? { size: opts.w, type: WidthType.DXA } : undefined,
    shading: s ? { fill: s, type: ShadingType.CLEAR } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: "center",
    children: [new Paragraph({ alignment: a || AlignmentType.LEFT, children: kids })]
  });
}

function h(text, lvl) {
  return new Paragraph({
    heading: lvl===1?HeadingLevel.HEADING_1:lvl===2?HeadingLevel.HEADING_2:HeadingLevel.HEADING_3,
    spacing: { before: lvl===1?360:lvl===2?280:200, after: 160 },
    children: [new TextRun({ text, bold: true, color: _B, size: lvl===1?36:lvl===2?28:24 })]
  });
}

function p(text, opts={}) {
  return new Paragraph({
    spacing: { after: 120, line: 276 },
    children: [new TextRun({ text, color: opts.cl||_DG, size: 21, bold: !!opts.b, italics: !!opts.i })]
  });
}

const el = () => new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: "", size: 12 })] });

function hr() {
  return new Paragraph({ spacing: { before:120, after:120 }, border: { bottom: { style: BorderStyle.SINGLE, size:6, color:_B, space:1 } }, children: [] });
}

function trow(cells, shade) {
  return new TableRow({ children: cells.map(x => c({...x, s: x.s || shade})) });
}

const kids = [];

// ============================================================
// COVER
// ============================================================
kids.push(el(),el(),el(),el());
kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing:{after:120}, children: [new TextRun({ text:"AI-Novel-Creator", size:52, bold:true, color:_B })] }));
kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing:{after:80}, children: [new TextRun({ text:"\u4F18\u5316\u5B9E\u65BD\u62A5\u544A v2", size:40, bold:true, color:_DG })] }));
kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing:{after:40}, children: [new TextRun({ text:"\u57FA\u4E8E\u5B9E\u9645\u4EE3\u7801\u9A8C\u8BC1 \u00B7 2026-05-08", size:22, color:_MG, italics:true })] }));
kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing:{after:40}, children: [new TextRun({ text:"\u672C\u7248\u5DF2\u9010\u9879\u5BF9\u7167\u5F53\u524D\u4EE3\u7801\u9A8C\u8BC1\uFF0C\u6392\u9664 6 \u9879\u5DF2\u4FEE\u590D\u7684\u5386\u53F2\u95EE\u9898", size:20, color:_MG })] }));
kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 1. EXECUTIVE SUMMARY
// ============================================================
kids.push(h("1. \u6267\u884C\u6458\u8981", 1));
kids.push(p("\u672C\u62A5\u544A\u57FA\u4E8E\u5BF9\u5F53\u524D\u4EE3\u7801\u7684\u5B9E\u9645\u9010\u6587\u4EF6\u9A8C\u8BC1\uFF08\u975E\u5386\u53F2\u5BA1\u8BA1\u62A5\u544A\uFF09\uFF0C\u786E\u8BA4\u9879\u76EE\u5DF2\u5728\u591A\u4E2A\u7EF4\u5EA6\u5B9E\u65BD\u4E86\u663E\u8457\u6539\u8FDB\uFF1A", {b:true}));
kids.push(p("\u2022 \u5B89\u5168\u9632\u7EBF\uFF1AAPI Key \u5DF2\u4ECE\u524D\u7AEF bundle \u79FB\u9664\uFF08\u751F\u4EA7\u73AF\u5883 API_KEY=''\uFF09\uFF0C\u7531 Nginx \u4EE3\u7406\u5C42\u6CE8\u5165\uFF1BCSP \u5DF2\u5728 nginx.conf \u914D\u7F6E\uFF1B\u5B89\u5168\u54CD\u5E94\u5934\u4E0E\u9519\u8BEF\u8131\u654F\u5B8C\u5907"));
kids.push(p("\u2022 \u5DE5\u5177\u94FE\uFF1AVite \u5DF2\u5347\u7EA7\u81F3 8.0.11\uFF1BCI/CD \u6D41\u6C34\u7EBF\u5DF2\u5305\u542B 4 \u4E2A job\uFF08\u540E\u7AEF\u6D4B\u8BD5/\u524D\u7AEF\u6784\u5EFA/Docker\u955C\u50CF/\u4EE3\u7801\u68C0\u67E5\uFF09\uFF1B\u524D\u7AEF\u5DF2\u7EDF\u4E00\u4E3A shadcn/ui"));
kids.push(p("\u2022 \u6784\u5EFA\u4F18\u5316\uFF1A\u5DF2\u914D\u7F6E manualChunks \u62C6\u5206 + gzip \u538B\u7F29\uFF0C\u6700\u5927 chunk 343.6KB\uFF0C\u65E0\u8D85 500KB \u95EE\u9898"));
kids.push(el());
kids.push(p("\u5F53\u524D\u4ECD\u5B58\u5728\u7684\u4E3B\u8981\u95EE\u9898\u96C6\u4E2D\u5728\uFF1A\u4EE3\u7801\u8D28\u91CF\uFF08\u957F\u51FD\u6570/\u91CD\u590D\u903B\u8F91\uFF09\u3001\u6D4B\u8BD5\u8986\u76D6\uFF08AI \u6838\u5FC3\u94FE\u8DEF\u4ECD\u504F\u4F4E\uFF09\u3001\u67B6\u6784\u5065\u58EE\u6027\uFF08\u5E76\u53D1\u5B89\u5168/\u4EFB\u52A1\u6301\u4E45\u5316/\u6570\u636E\u5E93\u8FC1\u79FB\uFF09\u4E09\u4E2A\u65B9\u5411\u3002", {b:true}));

// Score table
const st = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[2200,1200,1200,1200,3560],
  rows: [
    trow([{t:"\u7EF4\u5EA6",b:true,s:_B,cl:_WH,w:2200},{t:"\u5F53\u524D\u8BC4\u5206",b:true,s:_B,cl:_WH,w:1200,a:AlignmentType.CENTER},{t:"\u8D8B\u52BF",b:true,s:_B,cl:_WH,w:1200,a:AlignmentType.CENTER},{t:"\u76EE\u6807",b:true,s:_B,cl:_WH,w:1200,a:AlignmentType.CENTER},{t:"\u5173\u952E\u53D1\u73B0",b:true,s:_B,cl:_WH,w:3560}]),
    trow([{t:"\u5B89\u5168\u6027",w:2200,s:_PG},{t:"8.0/10",w:1200,a:AlignmentType.CENTER,s:_PG,cl:_GN,b:true},{t:"\u2191",w:1200,a:AlignmentType.CENTER,s:_PG},{t:"8.5/10",w:1200,a:AlignmentType.CENTER,s:_PG},{t:"\u9632\u5FA1\u6DF1\u5EA6\u5DF2\u8F83\u597D\uFF0CCSP \u53EF\u52A0\u5F3A(unsafe-inline)",w:3560,s:_PG}]),
    trow([{t:"\u67B6\u6784\u8BBE\u8BA1",w:2200},{t:"7.5/10",w:1200,a:AlignmentType.CENTER},{t:"\u2192",w:1200,a:AlignmentType.CENTER},{t:"8.0/10",w:1200,a:AlignmentType.CENTER},{t:"\u5206\u5C42\u6E05\u6670\uFF0C\u5F02\u6B65\u8FC1\u79FB\u5F85\u5B8C\u6210\uFF0C\u7F3A Alembic",w:3560}]),
    trow([{t:"\u4EE3\u7801\u8D28\u91CF",w:2200,s:_LG},{t:"6.5/10",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"\u2192",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"7.5/10",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"generate_novel \u8FC7\u957F(218+146\u884C,\u542B\u540C\u6B65/\u5F02\u6B65\u4E24\u7248\u672C)\uFF0C\u903B\u8F91\u91CD\u590D",w:3560,s:_LG}]),
    trow([{t:"\u6027\u80FD",w:2200},{t:"7.0/10",w:1200,a:AlignmentType.CENTER},{t:"\u2192",w:1200,a:AlignmentType.CENTER},{t:"7.5/10",w:1200,a:AlignmentType.CENTER},{t:"\u540C\u6B65 Session \u963B\u585E\u4E8B\u4EF6\u5FAA\u73AF\uFF0C\u65E0\u7F13\u5B58\u5C42",w:3560}]),
    trow([{t:"\u6D4B\u8BD5\u8986\u76D6",w:2200,s:_PR},{t:"5.0/10",w:1200,a:AlignmentType.CENTER,s:_PR,cl:_RD,b:true},{t:"\u2192",w:1200,a:AlignmentType.CENTER,s:_PR},{t:"7.0/10",w:1200,a:AlignmentType.CENTER,s:_PR},{t:"AI \u751F\u6210\u94FE\u8DEF\u8986\u76D6\u4F4E\uFF0C\u524D\u7AEF\u6D4B\u8BD5\u5C11\uFF0C\u7F3A E2E",w:3560,s:_PR}]),
    trow([{t:"\u53EF\u7EF4\u62A4\u6027",w:2200},{t:"7.0/10",w:1200,a:AlignmentType.CENTER},{t:"\u2192",w:1200,a:AlignmentType.CENTER},{t:"8.0/10",w:1200,a:AlignmentType.CENTER},{t:"\u7F3A Alembic/\u7ED3\u6784\u5316\u65E5\u5FD7/\u5386\u53F2\u6587\u6863\u5806\u79EF",w:3560}]),
    trow([{t:"\u8BBE\u8BA1\u7CFB\u7EDF",w:2200,s:_LG},{t:"7.5/10",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"\u2192",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"8.0/10",w:1200,a:AlignmentType.CENTER,s:_LG},{t:"Token \u672A\u6620\u5C04\u5230 Tailwind\uFF0C\u6DF1\u8272\u6A21\u5F0F\u5F85\u542F\u7528",w:3560,s:_LG}]),
  ]});
kids.push(st); kids.push(el());
kids.push(p("\u7EFC\u5408\u8BC4\u5206 7.0/10 \u2014 \u9879\u76EE\u57FA\u7840\u8D28\u91CF\u826F\u597D\uFF0C\u5DF2\u89E3\u51B3\u591A\u9879\u963B\u585E\u6027\u95EE\u9898\u3002\u5F53\u524D\u4F18\u5148\u7EA7\u6700\u9AD8\u7684\u662F\u4EE3\u7801\u91CD\u6784\u548C\u6D4B\u8BD5\u8865\u5145\u3002", {b:true, cl:_B}));

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 2. VERIFICATION METHODOLOGY
// ============================================================
kids.push(h("2. \u9A8C\u8BC1\u65B9\u6CD5\u4E0E\u5DF2\u6392\u9664\u95EE\u9898", 1));
kids.push(p("\u672C\u62A5\u544A\u7684\u6240\u6709\u58F0\u660E\u5747\u901A\u8FC7\u5B9E\u9645\u8BFB\u53D6\u5F53\u524D\u4EE3\u7801\u6587\u4EF6\u9A8C\u8BC1\u3002\u4EE5\u4E0B\u662F v1 \u62A5\u544A\u4E2D\u88AB\u8BC1\u5B9E\u4E3A\u9519\u8BEF\u7684\u58F0\u660E\u53CA\u5176\u4FEE\u6B63\uFF1A", {b:true}));

const fixTable = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[2800,2800,3760],
  rows: [
    trow([{t:"v1 \u9519\u8BEF\u58F0\u660E",b:true,s:_B,cl:_WH,w:2800},{t:"\u5B9E\u9645\u4EE3\u7801\u72B6\u6001",b:true,s:_B,cl:_WH,w:2800},{t:"\u4FEE\u6B63",b:true,s:_B,cl:_WH,w:3760}]),
    trow([{t:"Vite 4.4 \u5DF2\u505C\u6B62\u7EF4\u62A4",w:2800,s:_PR},{t:"vite 8.0.11 (package.json L78)",w:2800,s:_PG},{t:"\u5DF2\u662F\u6700\u65B0\u4E3B\u7248\u672C\uFF0C\u65E0\u9700\u5347\u7EA7",w:3760,s:_PG}]),
    trow([{t:"CI/CD \u81EA\u52A8\u5316\u4E3A 0%",w:2800,s:_PR},{t:".github/workflows/ci.yml \u542B 4 job",w:2800,s:_PG},{t:"CI \u5DF2\u5B58\u5728\uFF0C\u53EF\u589E\u5F3A\u4E3A\u5B8C\u6574 CI/CD",w:3760,s:_PG}]),
    trow([{t:"API Key \u5D4C\u5165\u524D\u7AEF bundle",w:2800,s:_PR},{t:"\u751F\u4EA7\u73AF\u5883 API_KEY='' (config.ts L5-7)",w:2800,s:_PG},{t:"\u5DF2\u89E3\u51B3\uFF0CNginx \u4EE3\u7406\u5C42\u6CE8\u5165 Key",w:3760,s:_PG}]),
    trow([{t:"\u7F3A\u5C11 CSP \u54CD\u5E94\u5934",w:2800,s:_PR},{t:"nginx.conf L34: \u5B8C\u6574 CSP \u7B56\u7565",w:2800,s:_PG},{t:"\u5DF2\u914D\u7F6E\uFF0C\u53EF\u52A0\u5F3A(unsafe-inline\u2192nonce)",w:3760,s:_PG}]),
    trow([{t:"\u53CC\u7EC4\u4EF6\u5E93\u6DF7\u7528",w:2800,s:_PR},{t:"\u65E0 antd \u4F9D\u8D56(package.json)",w:2800,s:_PG},{t:"\u5DF2\u7EDF\u4E00\u4E3A shadcn/ui+Radix",w:3760,s:_PG}]),
    trow([{t:"2\u4E2A chunk \u8D85 500KB",w:2800,s:_PR},{t:"\u6700\u5927 chunk 343.6KB",w:2800,s:_PG},{t:"\u5DF2\u5728\u5408\u7406\u8303\u56F4\u5185",w:3760,s:_PG}]),
  ]});
kids.push(fixTable); kids.push(el());

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 3. ACTUAL ISSUES (VERIFIED)
// ============================================================
kids.push(h("3. \u5F53\u524D\u5B9E\u9645\u95EE\u9898\u6E05\u5355", 1));
kids.push(p("\u4EE5\u4E0B\u95EE\u9898\u5747\u5DF2\u901A\u8FC7\u5B9E\u9645\u4EE3\u7801\u9A8C\u8BC1\uFF0C\u9644\u6587\u4EF6\u8DEF\u5F84\u548C\u884C\u53F7\u3002", {cl:_MG}));

kids.push(h("3.1 \u4EE3\u7801\u8D28\u91CF\u95EE\u9898 (\uD83D\uDFE0 \u91CD\u8981)", 2));

kids.push(p("3.1.1 generate_novel \u51FD\u6570\u8FC7\u957F\u4E14\u903B\u8F91\u91CD\u590D", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/api/content_generation.py L148-365 (\u540C\u6B65\u7248\u672C, 218\u884C) + L419-564 (\u5F02\u6B65\u7248\u672C, 146\u884C)"));
kids.push(p("\u2022 _run_novel_generation_inner \u51E0\u4E4E\u5B8C\u5168\u590D\u5236\u4E86 generate_novel \u7684\u903B\u8F91"));
kids.push(p("\u2022 \u4E24\u4E2A\u51FD\u6570\u5171\u540C\u5305\u542B\uFF1A\u89D2\u8272\u6570\u636E\u63D0\u53D6\u3001\u4E16\u754C\u89C2\u8BBE\u5B9A\u63D0\u53D6\u3001\u5927\u7EB2\u751F\u6210\u3001\u7AE0\u8282\u5FAA\u73AF\u751F\u6210\u3001\u989D\u5916\u7AE0\u8282\u8865\u5145"));
kids.push(p("\u2022 \u6BCF\u4E2A\u51FD\u6570\u5185\u90E8\u5D4C\u5957\u5C42\u6DF1\uFF0C\u6700\u6DF1\u5904\u8FBE 5 \u5C42\uFF08for \u2192 try \u2192 if \u2192 try \u2192 if\uFF09"));

kids.push(p("3.1.2 content_generation.py \u72EC\u7ACB\u521B\u5EFA MinimaxClient \u5B9E\u4F8B", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/api/content_generation.py L26"));
kids.push(p("\u2022 L26: minimax_client = MinimaxClient() \u2014 \u72EC\u7ACB\u5B9E\u4F8B\uFF0C\u4E0E core/minimax_client.py \u6A21\u5757\u7EA7\u5355\u4F8B get_minimax_client() \u4E0D\u540C"));
kids.push(p("\u2022 \u5BFC\u81F4\u4E24\u5957\u8FDE\u63A5\u6C60\uFF0C\u8D44\u6E90\u6D6A\u8D39\u4E14\u8C03\u8BD5\u6DF7\u6DC6"));

kids.push(p("3.1.3 ContextManager \u7F3A\u5C11\u5E76\u53D1\u4FDD\u62A4", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/core/context_manager.py L12-15"));
kids.push(p("\u2022 self.contexts \u548C self.histories \u662F\u666E\u901A dict\uFF0C\u65E0 asyncio.Lock \u4FDD\u62A4"));
kids.push(p("\u2022 update_context/\u201Cupdate_world_state/update_character_state/update_story_state \u5747\u76F4\u63A5\u4FEE\u6539\u5171\u4EAB\u72B6\u6001"));
kids.push(p("\u2022 \u591A\u5E76\u53D1\u8BF7\u6C42\u4E0B\u53EF\u80FD\u4EA7\u751F\u6570\u636E\u7ADE\u6001"));

kids.push(h("3.2 \u67B6\u6784\u4E0E\u57FA\u7840\u8BBE\u65BD\u95EE\u9898 (\uD83D\uDFE1 \u4E2D\u7B49)", 2));

kids.push(p("3.2.1 \u7F3A\u5C11\u6570\u636E\u5E93\u8FC1\u79FB\u5DE5\u5177", {b:true}));
kids.push(p("\u2022 \u9879\u76EE\u4E2D\u65E0 alembic.ini\uFF0C\u65E0 migrations/ \u76EE\u5F55"));
kids.push(p("\u2022 \u6570\u636E\u5E93\u521D\u59CB\u5316\u4EC5\u901A\u8FC7 init_db() \u4E2D\u7684 Base.metadata.create_all()"));
kids.push(p("\u2022 \u6A21\u578B\u53D8\u66F4\u65E0\u6CD5\u8FFD\u8E2A\uFF0C\u6EDA\u56DE\u56F0\u96BE"));

kids.push(p("3.2.2 \u4EFB\u52A1\u72B6\u6001\u4EC5\u5B58\u50A8\u5185\u5B58", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/core/task_manager.py L53"));
kids.push(p("\u2022 self._tasks: Dict[str, TaskInfo] = {} \u2014 \u7EAF\u5185\u5B58\u5B57\u5178"));
kids.push(p("\u2022 \u8FDB\u7A0B\u91CD\u542F\u540E\u6240\u6709\u4EFB\u52A1\u72B6\u6001\u4E22\u5931"));
kids.push(p("\u2022 \u5DF2\u6709 cleanup_old_tasks() \u9632\u6B62\u5185\u5B58\u6CC4\u6F0F\uFF0C\u4F46\u7F3A\u6301\u4E45\u5316"));

kids.push(p("3.2.3 \u9650\u6D41\u4EC5\u5355\u8FDB\u7A0B\u6709\u6548", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/main.py L199-277"));
kids.push(p("\u2022 RateLimitMiddleware \u4F7F\u7528 defaultdict(list) \u5185\u5B58\u5B58\u50A8"));
kids.push(p("\u2022 \u591A Worker \u90E8\u7F72\u65F6\u5404\u81EA\u72EC\u7ACB\u8BA1\u6570\uFF0C\u9650\u6D41\u5931\u6548"));
kids.push(p("\u2022 \u5DF2\u6709\u5468\u671F\u6027\u6E05\u7406\u673A\u5236\uFF08_cleanup_stale_keys\uFF09\uFF0C\u8BBE\u8BA1\u826F\u597D"));

kids.push(p("3.2.4 \u540C\u6B65 Session \u963B\u585E\u4E8B\u4EF6\u5FAA\u73AF", {b:true}));
kids.push(p("\u6587\u4EF6\uFF1Abackend/database/database.py L33-39"));
kids.push(p("\u2022 \u6240\u6709 API \u8DEF\u7531\u4F7F\u7528 Depends(get_db) \u83B7\u53D6\u540C\u6B65 Session"));
kids.push(p("\u2022 async_engine \u548C get_async_db() \u5DF2\u5B9A\u4E49\u4F46\u672A\u88AB\u4EFB\u4F55\u8DEF\u7531\u4F7F\u7528"));
kids.push(p("\u2022 \u5DF2\u6709 get_async_db_compat() \u4F5C\u4E3A\u8FC7\u6E21\u65B9\u6848\uFF0C\u4F46\u4ECD\u672A\u5E7F\u6CDB\u91C7\u7528"));

kids.push(p("3.2.5 \u7F3A\u7ED3\u6784\u5316\u65E5\u5FD7\u4E0E\u76D1\u63A7", {b:true}));
kids.push(p("\u2022 \u65E5\u5FD7\u4F7F\u7528 Python \u5185\u7F6E logging\uFF0C\u65E0\u7ED3\u6784\u5316\u8F93\u51FA"));
kids.push(p("\u2022 \u7F3A Prometheus metrics \u66B4\u9732\uFF08docker-compose \u4E2D\u6709 Prometheus \u670D\u52A1\u4F46\u672A\u542F\u7528\uFF09"));
kids.push(p("\u2022 \u751F\u4EA7\u73AF\u5883\u6392\u67E5\u95EE\u9898\u4F9D\u8D56\u539F\u59CB\u65E5\u5FD7"));

kids.push(h("3.3 \u6D4B\u8BD5\u8986\u76D6\u95EE\u9898 (\uD83D\uDFE1 \u4E2D\u7B49)", 2));
kids.push(p("\u2022 AI \u751F\u6210\u6838\u5FC3\u94FE\u8DEF content_generation.py \u7F3A\u72EC\u7ACB\u5355\u5143\u6D4B\u8BD5\uFF08\u4EC5\u901A\u8FC7 test_api.py \u95F4\u63A5\u6D4B\u8BD5\uFF09"));
kids.push(p("\u2022 7 \u4E2A Agent \u7C7B\u7F3A\u72EC\u7ACB\u5355\u5143\u6D4B\u8BD5\uFF08writer/editor/integration/worldbuilding/character \u5747\u65E0\u5BF9\u5E94\u6D4B\u8BD5\u6587\u4EF6\uFF09"));
kids.push(p("\u2022 \u524D\u7AEF\u6D4B\u8BD5\u8986\u76D6\u4F4E\uFF08\u5DF2\u6709 vitest + Testing Library \u914D\u7F6E\uFF0C\u4F46\u7F3A\u9875\u9762\u7EC4\u4EF6\u6D4B\u8BD5\uFF09"));
kids.push(p("\u2022 \u7F3A E2E \u6D4B\u8BD5\uFF08\u65E0 Playwright/Cypress \u914D\u7F6E\uFF09"));

kids.push(h("3.4 \u8BBE\u8BA1\u4E0E\u6587\u6863\u95EE\u9898 (\uD83D\uDFE1 \u4E2D\u7B49)", 2));
kids.push(p("\u2022 DESIGN_SYSTEM.md CSS \u53D8\u91CF\u672A\u6620\u5C04\u5230 Tailwind theme.extend"));
kids.push(p("\u2022 \u6DF1\u8272\u6A21\u5F0F CSS \u53D8\u91CF\u5DF2\u5B9A\u4E49\u4F46\u672A\u5728\u7EC4\u4EF6\u4E2D\u542F\u7528"));
kids.push(p("\u2022 API_DOCUMENTATION.md \u5B57\u6BB5\u540D\u4E0E\u5B9E\u9645\u4EE3\u7801\u4E0D\u4E00\u81F4\uFF08\u5982 title\u2192name\uFF09"));
kids.push(p("\u2022 \u9879\u76EE\u6839\u76EE\u5F55\u5806\u79EF 7 \u4EFD\u5386\u53F2 Phase \u62A5\u544A + 3 \u4EFD\u5BA1\u8BA1\u62A5\u544A"));

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 4. OPTIMIZATION RECOMMENDATIONS
// ============================================================
kids.push(h("4. \u4F18\u5316\u5EFA\u8BAE\u4E0E\u5B9E\u65BD\u6B65\u9AA4", 1));

kids.push(h("4.1 P1: \u4EE3\u7801\u91CD\u6784", 2));
kids.push(p("4.1.1 \u62C6\u5206 generate_novel \u51FD\u6570", {b:true}));
kids.push(p("\u76EE\u6807\uFF1A\u5C06 218 \u884C\u7684\u5355\u4E00\u51FD\u6570\u62C6\u5206\u4E3A\u53EF\u6D4B\u8BD5\u7684\u5C0F\u5355\u5143"));
kids.push(p("  a) \u63D0\u53D6 _build_characters_data(db, project_id) \u2192 \u8F93\u5165\u6570\u636E\u51C6\u5907"));
kids.push(p("  b) \u63D0\u53D6 _build_world_setting(project) \u2192 \u4E16\u754C\u89C2\u89E3\u6790"));
kids.push(p("  c) \u63D0\u53D6 _generate_chapter_outlines(agent, ...) \u2192 \u5927\u7EB2\u751F\u6210\u4E0E\u9ED8\u8BA4\u503C\u586B\u5145"));
kids.push(p("  d) \u63D0\u53D6 _generate_single_chapter(agent, task, db) \u2192 \u5355\u7AE0\u751F\u6210+\u5199\u5165\u6570\u636E\u5E93"));
kids.push(p("  e) \u63D0\u53D6 _fill_remaining_chapters(...) \u2192 \u989D\u5916\u7AE0\u8282\u8865\u5145\u903B\u8F91"));
kids.push(p("  f) \u5408\u5E76 generate_novel \u548C _run_novel_generation_inner \u4E3A\u5355\u4E00\u5B9E\u73B0\uFF0C\u6D88\u9664\u91CD\u590D\u4EE3\u7801"));

kids.push(p("4.1.2 \u7EDF\u4E00 MinimaxClient \u5B9E\u4F8B\u5316", {b:true}));
kids.push(p("  a) content_generation.py L26 \u7684 minimax_client = MinimaxClient() \u66FF\u6362\u4E3A get_minimax_client()"));
kids.push(p("  b) WriterAgent/IntegrationAgent \u6539\u4E3A\u63A5\u53D7\u53EF\u9009\u7684 minimax_client \u53C2\u6570\uFF0C\u9ED8\u8BA4\u4F7F\u7528\u5355\u4F8B"));

kids.push(p("4.1.3 ContextManager \u5E76\u53D1\u5B89\u5168", {b:true}));
kids.push(p("  a) \u6DFB\u52A0 self._lock = asyncio.Lock()"));
kids.push(p("  b) \u6240\u6709\u4FEE\u6539 self.contexts/self.histories \u7684\u65B9\u6CD5\u4F7F\u7528 async with self._lock \u4FDD\u62A4"));

kids.push(h("4.2 P2: \u67B6\u6784\u5065\u58EE\u6027", 2));
kids.push(p("  a) \u5F15\u5165 Alembic\uFF1A alembic init + \u751F\u6210\u521D\u59CB\u8FC1\u79FB\u811A\u672C + \u7EB3\u5165 CI \u6D41\u6C34\u7EBF"));
kids.push(p("  b) TaskManager \u6301\u4E45\u5316\uFF1A\u6DFB\u52A0 task_results \u8868\uFF0C\u4EFB\u52A1\u72B6\u6001\u5199\u5165\u6570\u636E\u5E93\uFF0C\u542F\u52A8\u65F6\u6062\u590D"));
kids.push(p("  c) \u9650\u6D41\u5206\u5E03\u5F0F\u5316\uFF1A\u5F15\u5165 Redis \u4F5C\u4E3A\u9650\u6D41\u540E\u7AEF\uFF08\u591A Worker \u573A\u666F\uFF09"));
kids.push(p("  d) \u5F02\u6B65 DB \u8FC1\u79FB\uFF1A\u9010\u6B65\u5C06\u8DEF\u7531\u4ECE get_db \u8FC1\u79FB\u5230 get_async_db_compat \u2192 get_async_db"));
kids.push(p("  e) \u7ED3\u6784\u5316\u65E5\u5FD7\uFF1A\u5F15\u5165 python-json-logger\uFF0C\u542F\u7528 Prometheus metrics"));

kids.push(h("4.3 P2: \u6D4B\u8BD5\u8865\u5145", 2));
kids.push(p("  a) \u4E3A content_generation.py \u6DFB\u52A0\u5355\u5143\u6D4B\u8BD5\uFF08Mock MinimaxClient\uFF09"));
kids.push(p("  b) \u4E3A 7 \u4E2A Agent \u5404\u6DFB\u52A0\u81F3\u5C11 3 \u4E2A\u6D4B\u8BD5\u7528\u4F8B"));
kids.push(p("  c) \u524D\u7AEF\u8865\u5145\u5173\u952E Hooks/Page \u7EC4\u4EF6\u6D4B\u8BD5"));
kids.push(p("  d) \u5F15\u5165 Playwright \u4F5C\u4E3A E2E \u6D4B\u8BD5\u6846\u67B6"));

kids.push(h("4.4 P3: \u8BBE\u8BA1\u4E0E\u6587\u6863", 2));
kids.push(p("  a) \u5C06 DESIGN_SYSTEM.md \u7684 CSS \u53D8\u91CF\u6620\u5C04\u5230 tailwind.config theme.extend"));
kids.push(p("  b) \u542F\u7528\u6DF1\u8272\u6A21\u5F0F\uFF08\u5C06 dark: \u524D\u7F00\u5E94\u7528\u5230\u73B0\u6709\u7EC4\u4EF6\uFF09"));
kids.push(p("  c) \u91CD\u5199 API_DOCUMENTATION.md \u4E0E\u5B9E\u9645\u4EE3\u7801\u5B57\u6BB5\u540D\u4E00\u81F4"));
kids.push(p("  d) \u5F52\u6863\u5386\u53F2\u62A5\u544A\u5230 docs/archive/"));

kids.push(p("4.5 P3: CSP \u7B56\u7565\u52A0\u5F3A", 2));
kids.push(p("  a) nginx.conf \u4E2D CSP \u7684 'unsafe-inline' 'unsafe-eval' \u66FF\u6362\u4E3A nonce \u6216 hash \u7B56\u7565"));
kids.push(p("  b) \u540E\u7AEF SecurityHeadersMiddleware \u8865\u5145 CSP \u5934\uFF08\u4E0E Nginx \u5F62\u6210\u53CC\u91CD\u4FDD\u62A4\uFF09"));
kids.push(p("  c) \u6DFB\u52A0 Permissions-Policy \u5934"));

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 5. PRIORITY MATRIX
// ============================================================
kids.push(h("5. \u4F18\u5148\u7EA7\u77E9\u9635", 1));

// Pre-build all rows, then create Table (docx-js doesn't support post-creation row mutation)
const pmHeader = trow([{t:"#",b:true,s:_B,cl:_WH,w:500,a:AlignmentType.CENTER},{t:"\u4F18\u5316\u9879",b:true,s:_B,cl:_WH,w:3000},{t:"\u5F71\u54CD",b:true,s:_B,cl:_WH,w:700,a:AlignmentType.CENTER},{t:"\u53EF\u884C",b:true,s:_B,cl:_WH,w:700,a:AlignmentType.CENTER},{t:"\u7D27\u6025",b:true,s:_B,cl:_WH,w:700,a:AlignmentType.CENTER},{t:"\u603B\u5206",b:true,s:_B,cl:_WH,w:700,a:AlignmentType.CENTER},{t:"Sprint",b:true,s:_B,cl:_WH,w:2660}]);
const pmRows = [pmHeader];
const items = [
  ["1","\u62C6\u5206 generate_novel + \u6D88\u9664\u91CD\u590D\u4EE3\u7801","4","5","4","13","Sprint 1",_PO],
  ["2","\u7EDF\u4E00 MinimaxClient \u5B9E\u4F8B\u5316","3","5","4","12","Sprint 1",_PO],
  ["3","ContextManager \u5E76\u53D1\u5B89\u5168\u4FEE\u590D","4","4","3","11","Sprint 1",_PO],
  ["4","AI \u751F\u6210\u94FE\u8DEF\u5355\u5143\u6D4B\u8BD5","4","3","4","11","Sprint 1",_PO],
  ["5","7\u4E2AAgent\u5355\u5143\u6D4B\u8BD5\u8865\u9F50","3","4","3","10","Sprint 2",_PO],
  ["6","\u5F15\u5165 Alembic \u8FC1\u79FB\u7BA1\u7406","3","4","3","10","Sprint 2",_PO],
  ["7","TaskManager \u6301\u4E45\u5316","3","4","2","9","Sprint 2",""],
  ["8","\u5F02\u6B65 DB \u8FC1\u79FB\uFF08\u8DEF\u7531\u8FC1\u79FB\u5230 async\uFF09","3","3","2","8","Sprint 2",""],
  ["9","\u524D\u7AEF\u5173\u952E\u7EC4\u4EF6\u6D4B\u8BD5","3","3","2","8","Sprint 2",_LG],
  ["10","\u7ED3\u6784\u5316\u65E5\u5FD7 + Prometheus","2","4","2","8","Sprint 3",""],
  ["11","\u9650\u6D41\u5206\u5E03\u5F0F\u5316(Redis)","2","3","2","7","Sprint 3",_LG],
  ["12","API\u6587\u6863\u91CD\u5199","2","4","1","7","Sprint 3",""],
  ["13","\u8BBE\u8BA1Token\u6620\u5C04\u5230Tailwind","1","4","1","6","Sprint 3",_LG],
  ["14","CSP\u7B56\u7565\u52A0\u5F3A(nonce\u66FF\u4EE3unsafe-inline)","2","3","1","6","Sprint 3",""],
  ["15","E2E\u6D4B\u8BD5(Playwright)","3","2","1","6","Sprint 3",_LG],
  ["16","\u6DF1\u8272\u6A21\u5F0F\u542F\u7528","1","4","1","6","Sprint 3",""],
  ["17","\u5F52\u6863\u5386\u53F2\u62A5\u544A","1","5","1","7","Sprint 3",_LG],
];
items.forEach((r, i) => {
  const s = r[7] || (i%2===1?_LG:"");
  pmRows.push(trow([
    {t:r[0],b:true,w:500,a:AlignmentType.CENTER,s}, {t:r[1],b:true,w:3000,s},
    {t:r[2],w:700,a:AlignmentType.CENTER,s}, {t:r[3],w:700,a:AlignmentType.CENTER,s},
    {t:r[4],w:700,a:AlignmentType.CENTER,s}, {t:r[5],b:true,w:700,a:AlignmentType.CENTER,s,cl:r[0]<="4"?_RD:r[0]<="9"?_OR:_DG},
    {t:r[6],w:2660,s}
  ], s));
});
const pm = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[500,3000,700,700,700,700,2660], rows: pmRows });
kids.push(pm); kids.push(el());

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 6. EXPECTED OUTCOMES
// ============================================================
kids.push(h("6. \u9884\u671F\u6210\u679C\u4E0E\u6210\u529F\u6807\u51C6", 1));

const eo = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[500,2600,2600,3660],
  rows: [
    trow([{t:"#",b:true,s:_B,cl:_WH,w:500,a:AlignmentType.CENTER},{t:"\u4F18\u5316\u9879",b:true,s:_B,cl:_WH,w:2600},{t:"\u6210\u529F\u6807\u51C6",b:true,s:_B,cl:_WH,w:2600},{t:"\u9A8C\u8BC1\u65B9\u6CD5",b:true,s:_B,cl:_WH,w:3660}]),
    trow([{t:"1-3",w:500,a:AlignmentType.CENTER},{t:"\u4EE3\u7801\u91CD\u6784\u4E09\u9879",w:2600},{t:"generate_novel <80\u884C\uFF1B\u91CD\u590D\u4EE3\u7801\u6D88\u9664\uFF1BContextManager \u7EBF\u7A0B\u5B89\u5168",w:2600},{t:"\u4EE3\u7801\u5BA1\u67E5 + pytest \u5E76\u53D1\u6D4B\u8BD5\u7528\u4F8B",w:3660}]),
    trow([{t:"4-5",w:500,a:AlignmentType.CENTER,s:_LG},{t:"\u6D4B\u8BD5\u8865\u5145",w:2600,s:_LG},{t:"content_generation.py \u8986\u76D6\u7387\u226570%\uFF1B\u6BCF\u4E2AAgent\u22653\u6D4B\u8BD5\u7528\u4F8B",w:2600,s:_LG},{t:"pytest --cov + vitest --coverage",w:3660,s:_LG}]),
    trow([{t:"6-8",w:500,a:AlignmentType.CENTER},{t:"\u67B6\u6784\u5065\u58EE\u6027",w:2600},{t:"Alembic\u5C31\u7EEA\uFF1B\u4EFB\u52A1\u72B6\u6001\u91CD\u542F\u53EF\u6062\u590D\uFF1B\u8DEF\u7531\u5168\u5F02\u6B65",w:2600},{t:"alembic upgrade head + \u4EFB\u52A1\u6062\u590D\u6D4B\u8BD5 + SQLAlchemy echo",w:3660}]),
    trow([{t:"9",w:500,a:AlignmentType.CENTER,s:_LG},{t:"\u524D\u7AEF\u6D4B\u8BD5",w:2600,s:_LG},{t:"\u524D\u7AEF\u6D4B\u8BD5\u8986\u76D6\u7387\u226515%",w:2600,s:_LG},{t:"vitest --coverage",w:3660,s:_LG}]),
    trow([{t:"10-17",w:500,a:AlignmentType.CENTER},{t:"\u76D1\u63A7/\u8BBE\u8BA1/\u6587\u6863",w:2600},{t:"Prometheus\u9762\u677F\u53EF\u7528\uFF1B\u6DF1\u8272\u6A21\u5F0F\u542F\u7528\uFF1BAPI\u6587\u6863\u4E0E\u4EE3\u7801\u4E00\u81F4",w:2600},{t:"Grafana\u622A\u56FE + \u53EF\u89C6\u68C0\u67E5 + \u6587\u6863\u5BF9\u6BD4",w:3660}]),
  ]});
kids.push(eo); kids.push(el());

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 7. IMPLEMENTATION TIMELINE
// ============================================================
kids.push(h("7. \u5B9E\u65BD\u65F6\u95F4\u7EBF\u4E0E\u8D44\u6E90", 1));

const tl = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[1300,1300,3160,1800,1800],
  rows: [
    trow([{t:"Sprint",b:true,s:_B,cl:_WH,w:1300},{t:"\u5468\u671F",b:true,s:_B,cl:_WH,w:1300},{t:"\u4EFB\u52A1",b:true,s:_B,cl:_WH,w:3160},{t:"\u4EA4\u4ED8\u7269",b:true,s:_B,cl:_WH,w:1800},{t:"\u4EBA\u529B",b:true,s:_B,cl:_WH,w:1800}]),
    trow([{t:"Sprint 1\nP1 \u91CD\u6784",b:true,s:_PO,w:1300},{t:"Week 1-2",w:1300,a:AlignmentType.CENTER},{t:["1. \u62C6\u5206 generate_novel","2. \u7EDF\u4E00 MinimaxClient","3. ContextManager\u5E76\u53D1\u4FEE\u590D","4. AI\u751F\u6210\u94FE\u8DEF\u6D4B\u8BD5"],w:3160},{t:["\u91CD\u6784\u540E content_generation.py","\u4FEE\u590D\u540E context_manager.py","\u6D4B\u8BD5\u7528\u4F8B\u6587\u4EF6"],w:1800},{t:"\u540E\u7AEF 7\u4EBA\u65E5",w:1800}]),
    trow([{t:"Sprint 2\nP2 \u67B6\u6784",b:true,w:1300},{t:"Week 3-4",w:1300,a:AlignmentType.CENTER},{t:["5. 7\u4E2AAgent\u6D4B\u8BD5","6. Alembic\u8FC1\u79FB","7. TaskManager\u6301\u4E45\u5316","8. \u5F02\u6B65DB\u8FC1\u79FB","9. \u524D\u7AEF\u6D4B\u8BD5"],w:3160},{t:["Alembic\u914D\u7F6E+\u811A\u672C","task_results\u8868","\u524D\u7AEF\u6D4B\u8BD5\u6587\u4EF6"],w:1800},{t:"\u540E\u7AEF 8\u4EBA\u65E5\n\u524D\u7AEF 2\u4EBA\u65E5",w:1800}]),
    trow([{t:"Sprint 3\nP3 \u5B8C\u5584",b:true,w:1300},{t:"Week 5-6",w:1300,a:AlignmentType.CENTER},{t:["10. \u7ED3\u6784\u5316\u65E5\u5FD7","11. \u9650\u6D41\u5206\u5E03\u5F0F\u5316","12. API\u6587\u6863\u91CD\u5199","13. \u8BBE\u8BA1Token\u7EDF\u4E00","14. CSP\u52A0\u5F3A","15. E2E\u6D4B\u8BD5","16. \u6DF1\u8272\u6A21\u5F0F","17. \u5F52\u6863\u5386\u53F2\u6587\u6863"],w:3160},{t:["\u4F18\u5316\u540E\u914D\u7F6E\u6587\u4EF6","\u65B0\u7248API\u6587\u6863","Playwright\u6D4B\u8BD5"],w:1800},{t:"\u540E\u7AEF 5\u4EBA\u65E5\n\u524D\u7AEF 4\u4EBA\u65E5\nDevOps 2\u4EBA\u65E5",w:1800}]),
  ]});
kids.push(tl); kids.push(el());

kids.push(p("\u603B\u8D44\u6E90\u4F30\u7B97\uFF1A28 \u4EBA\u65E5 / 6 \u5468\uFF083 \u4E2A Sprint\uFF09\u3002\u5BF9\u6BD4 v1 \u62A5\u544A\u7684 46 \u4EBA\u65E5/10 \u5468\uFF0C\u51CF\u5C11 40%\uFF0C\u56E0\u4E3A\u6392\u9664\u4E86\u5DF2\u4FEE\u590D\u7684\u95EE\u9898\u548C\u9519\u8BEF\u524D\u63D0\u7684\u5EFA\u8BAE\u3002", {b:true}));

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// 8. MONITORING FRAMEWORK
// ============================================================
kids.push(h("8. \u76D1\u63A7\u4E0E\u8BC4\u4F30\u6846\u67B6", 1));

kids.push(h("8.1 \u6280\u672F KPI", 2));
const kpi = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[2200,1500,1500,1500,2660],
  rows: [
    trow([{t:"\u6307\u6807",b:true,s:_B,cl:_WH,w:2200},{t:"\u5F53\u524D",b:true,s:_B,cl:_WH,w:1500,a:AlignmentType.CENTER},{t:"S2\u76EE\u6807",b:true,s:_B,cl:_WH,w:1500,a:AlignmentType.CENTER},{t:"S3\u76EE\u6807",b:true,s:_B,cl:_WH,w:1500,a:AlignmentType.CENTER},{t:"\u6D4B\u91CF\u65B9\u5F0F",b:true,s:_B,cl:_WH,w:2660}]),
    trow([{t:"\u540E\u7AEF\u6D4B\u8BD5\u8986\u76D6\u7387",w:2200},{t:"~25%",w:1500,a:AlignmentType.CENTER,cl:_RD,b:true},{t:"\u226540%",w:1500,a:AlignmentType.CENTER},{t:"\u226560%",w:1500,a:AlignmentType.CENTER},{t:"pytest --cov",w:2660}]),
    trow([{t:"\u524D\u7AEF\u6D4B\u8BD5\u8986\u76D6\u7387",w:2200,s:_LG},{t:"<10%",w:1500,a:AlignmentType.CENTER,s:_LG,cl:_RD,b:true},{t:"\u226510%",w:1500,a:AlignmentType.CENTER,s:_LG},{t:"\u226520%",w:1500,a:AlignmentType.CENTER,s:_LG},{t:"vitest --coverage",w:2660,s:_LG}]),
    trow([{t:"generate_novel\u884C\u6570",w:2200},{t:"~350\u884C\uFF08\u542B\u5F02\u6B65\u7248\uFF09",w:1500,a:AlignmentType.CENTER,cl:_RD,b:true},{t:"<150\u884C\uFF08\u4E3B\u51FD\u6570\uFF09",w:1500,a:AlignmentType.CENTER},{t:"<150\u884C\uFF08\u4E3B\u51FD\u6570\uFF09",w:1500,a:AlignmentType.CENTER},{t:"\u4EE3\u7801\u5BA1\u67E5",w:2660}]),
    trow([{t:"CI\u901A\u8FC7\u7387",w:2200,s:_LG},{t:"\u5F85\u9A8C\u8BC1",w:1500,a:AlignmentType.CENTER,s:_LG},{t:"100%\uFF08main\u5206\u652F\uFF09",w:1500,a:AlignmentType.CENTER,s:_LG},{t:"100%\uFF08\u6240\u6709\u5206\u652F\uFF09",w:1500,a:AlignmentType.CENTER,s:_LG},{t:"GitHub Actions",w:2660,s:_LG}]),
  ]});
kids.push(kpi); kids.push(el());

kids.push(h("8.2 \u95E8\u7981\u6807\u51C6", 2));
kids.push(p("\u2022 CI pipeline \u4EFB\u4E00\u6B65\u9AA4\u5931\u8D25\u7981\u6B62\u5408\u5E76\u5230 main"));
kids.push(p("\u2022 \u540E\u7AEF\u6D4B\u8BD5\u8986\u76D6\u7387\u53EA\u5347\u4E0D\u964D"));
kids.push(p("\u2022 \u65B0\u589E\u4EE3\u7801\u9700\u901A\u8FC7\u4EE3\u7801\u5BA1\u67E5"));

kids.push(new Paragraph({ children: [new PageBreak()] }));

// ============================================================
// APPENDIX
// ============================================================
kids.push(h("\u9644\u5F55: \u5B8C\u6574\u95EE\u9898\u6E05\u5355\uFF08\u5DF2\u9A8C\u8BC1\uFF09", 1));

const apHeader = trow([{t:"#",b:true,s:_B,cl:_WH,w:500,a:AlignmentType.CENTER},{t:"\u7EA7\u522B",b:true,s:_B,cl:_WH,w:700,a:AlignmentType.CENTER},{t:"\u95EE\u9898",b:true,s:_B,cl:_WH,w:3000},{t:"\u4F4D\u7F6E",b:true,s:_B,cl:_WH,w:1800},{t:"\u5EFA\u8BAE\u64CD\u4F5C",b:true,s:_B,cl:_WH,w:3360}]);
const apRows = [apHeader];
const ai = [
  ["1","\uD83D\uDFE0","generate_novel \u8FC7\u957F + \u540C\u6B65/\u5F02\u6B65\u7248\u672C\u903B\u8F91\u91CD\u590D\uFF08\u5408\u8BA1~350\u884C\uFF09","content_generation.py L148-564","\u62C6\u5206\u4E3A 5 \u4E2A\u5B50\u51FD\u6570\uFF0C\u5408\u5E76\u91CD\u590D\u903B\u8F91"],
  ["2","\uD83D\uDFE0","content_generation.py \u72EC\u7ACB\u521B\u5EFA MinimaxClient","content_generation.py L26","\u66FF\u6362\u4E3A get_minimax_client()"],
  ["3","\uD83D\uDFE0","ContextManager \u7F3A\u5C11\u5E76\u53D1\u4FDD\u62A4","context_manager.py L12-15","\u6DFB\u52A0 asyncio.Lock"],
  ["4","\uD83D\uDFE1","\u7F3A\u6570\u636E\u5E93\u8FC1\u79FB\u5DE5\u5177","\u5168\u5C40","\u5F15\u5165 Alembic"],
  ["5","\uD83D\uDFE1","\u4EFB\u52A1\u72B6\u6001\u4EC5\u5B58\u50A8\u5185\u5B58","task_manager.py L53","\u6DFB\u52A0 task_results \u8868\u6301\u4E45\u5316"],
  ["6","\uD83D\uDFE1","\u9650\u6D41\u4EC5\u5355\u8FDB\u7A0B\u6709\u6548","main.py L199-277","\u5F15\u5165 Redis \u5206\u5E03\u5F0F\u9650\u6D41"],
  ["7","\uD83D\uDFE1","\u540C\u6B65 Session \u963B\u585E\u4E8B\u4EF6\u5FAA\u73AF","database.py L33-39","\u8DEF\u7531\u8FC1\u79FB\u5230 get_async_db"],
  ["8","\uD83D\uDFE1","\u7F3A\u7ED3\u6784\u5316\u65E5\u5FD7\u4E0E Prometheus","\u5168\u5C40","\u5F15\u5165 python-json-logger + metrics"],
  ["9","\uD83D\uDFE1","AI \u751F\u6210\u94FE\u8DEF\u5355\u5143\u6D4B\u8BD5\u4E0D\u8DB3","tests/","\u8865\u5145 content_generation \u6D4B\u8BD5"],
  ["10","\uD83D\uDFE1","7\u4E2AAgent\u7F3A\u72EC\u7ACB\u5355\u5143\u6D4B\u8BD5","tests/","\u6BCF\u4E2AAgent\u22653\u4E2A\u6D4B\u8BD5\u7528\u4F8B"],
  ["11","\uD83D\uDFE1","\u524D\u7AEF\u6D4B\u8BD5\u8986\u76D6\u4F4E","frontend/src/","\u8865\u5145 Hooks/Page \u7EC4\u4EF6\u6D4B\u8BD5"],
  ["12","\uD83D\uDFE1","\u7F3A E2E \u6D4B\u8BD5","\u5168\u5C40","\u5F15\u5165 Playwright"],
  ["13","\uD83D\uDFE1","\u8BBE\u8BA1Token\u672A\u6620\u5C04\u5230Tailwind","DESIGN_SYSTEM.md","theme.extend \u6620\u5C04"],
  ["14","\uD83D\uDFE1","\u6DF1\u8272\u6A21\u5F0F\u672A\u542F\u7528","frontend/","\u5E94\u7528 dark: \u524D\u7F00"],
  ["15","\uD83D\uDFE1","API\u6587\u6863\u4E0E\u4EE3\u7801\u4E0D\u4E00\u81F4","API_DOCUMENTATION.md","\u91CD\u5199\u4E0E\u4EE3\u7801\u540C\u6B65"],
  ["16","\uD83D\uDFE1","\u5386\u53F2\u6587\u6863\u5806\u79EF","\u9879\u76EE\u6839\u76EE\u5F55","\u5F52\u6863\u5230 docs/archive/"],
  ["17","\uD83D\uDFE1","CSP\u7B56\u7565\u53EF\u52A0\u5F3A","nginx.conf L34","unsafe-inline\u2192nonce/hash"],
];
ai.forEach((r, i) => {
  const s = i%2===1?_LG:"";
  const cl = r[1]==="\uD83D\uDFE0"?_OR:_DG;
  apRows.push(trow([
    {t:r[0],w:500,a:AlignmentType.CENTER,s},{t:r[1],b:true,w:700,a:AlignmentType.CENTER,s,cl},
    {t:r[2],w:3000,s},{t:r[3],w:1800,s},{t:r[4],w:3360,s}
  ], s));
});
const ap = new Table({ width:{size:CW,type:WidthType.DXA}, columnWidths:[500,700,3000,1800,3360], rows: apRows });
kids.push(ap); kids.push(el());

kids.push(hr());
kids.push(new Paragraph({ alignment:AlignmentType.CENTER, spacing:{before:200,after:100},
  children: [new TextRun({ text:"\u2014 \u62A5\u544A\u7ED3\u675F \u2014", size:22, color:_MG, italics:true })] }));

// ============================================================
// BUILD
// ============================================================
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 21 } } },
    paragraphStyles: [
      { id:"Heading1",name:"Heading 1",basedOn:"Normal",next:"Normal",quickFormat:true, run:{size:36,bold:true,font:"Arial",color:_B}, paragraph:{spacing:{before:360,after:200},outlineLevel:0} },
      { id:"Heading2",name:"Heading 2",basedOn:"Normal",next:"Normal",quickFormat:true, run:{size:28,bold:true,font:"Arial",color:_B}, paragraph:{spacing:{before:280,after:160},outlineLevel:1} },
      { id:"Heading3",name:"Heading 3",basedOn:"Normal",next:"Normal",quickFormat:true, run:{size:24,bold:true,font:"Arial",color:_DG}, paragraph:{spacing:{before:200,after:120},outlineLevel:2} },
    ]
  },
  sections: [{
    properties: { page: { size:{width:PW,height:PH}, margin:{top:M,right:M,bottom:M,left:M} } },
    headers: { default: new Header({ children: [new Paragraph({ alignment:AlignmentType.RIGHT,
      border:{bottom:{style:BorderStyle.SINGLE,size:4,color:_B,space:4}},
      children: [new TextRun({text:"AI-Novel-Creator \u4F18\u5316\u5B9E\u65BD\u62A5\u544A v2",size:18,color:_MG,italics:true})] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment:AlignmentType.CENTER,
      border:{top:{style:BorderStyle.SINGLE,size:4,color:_B,space:4}},
      children: [new TextRun({text:"\u7B2C ",size:18,color:_MG}), new TextRun({children:[PageNumber.CURRENT],size:18,color:_MG}), new TextRun({text:" \u9875",size:18,color:_MG})] })] }) },
    children: kids
  }]
});

const out = "C:\\Users\\Aaaaaaa\\Documents\\trae_projects\\ai-novel-creator\\reviews\\comprehensive-optimization-report.docx";
Packer.toBuffer(doc).then(b => {
  fs.writeFileSync(out, b);
  console.log("v2 report: " + out + " (" + (b.length/1024).toFixed(1) + " KB)");
});
