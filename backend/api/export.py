import os
import io
import tempfile
import atexit
import glob
import re
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database.database import get_db
from models.project import Project
from models.chapter import Chapter
import logging

logger = logging.getLogger("export")
router = APIRouter(prefix="/export", tags=["导出"])


def strip_html_tags(html_content: str) -> str:
    """剥离HTML标签，保留纯文本内容"""
    if not html_content:
        return ""
    # 移除HTML标签
    text = re.sub(r'<[^>]+>', '', html_content)
    # 处理HTML实体
    text = text.replace('&nbsp;', ' ')
    text = text.replace('&amp;', '&')
    text = text.replace('&lt;', '<')
    text = text.replace('&gt;', '>')
    text = text.replace('&quot;', '"')
    text = text.replace('&#39;', "'")
    # 清理多余空白
    text = re.sub(r'\n\s*\n', '\n\n', text)
    return text.strip()

# 临时文件清理：启动时清理上次遗留的临时文件，注册退出清理
_TEMP_DIR = tempfile.gettempdir()


def _cleanup_temp_files():
    """清理本服务创建的临时 docx 文件"""
    for f in glob.glob(os.path.join(_TEMP_DIR, "tmp*.docx")):
        try:
            os.unlink(f)
        except OSError:
            pass


atexit.register(_cleanup_temp_files)


class ExportRequest(BaseModel):
    project_id: int
    format: str = "txt"


@router.get("/project/{project_id}/txt")
async def export_txt(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id
    ).order_by(Chapter.order).all()

    lines = [f"《{project.name}》", ""]
    if project.description:
        lines.append(f"简介：{project.description}")
        lines.append("")

    for ch in chapters:
        lines.append(f"{'=' * 40}")
        lines.append(ch.title or f"第{ch.order}章")
        lines.append(f"{'=' * 40}")
        lines.append("")
        if ch.content:
            lines.append(strip_html_tags(ch.content))
        lines.append("")

    content = "\n".join(lines)
    
    import urllib.parse
    filename = f"{project.name}.txt"
    encoded_filename = urllib.parse.quote(filename)

    return StreamingResponse(
        io.BytesIO(content.encode("utf-8")),
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"}
    )


@router.get("/project/{project_id}/docx")
async def export_docx(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    try:
        from docx import Document
        from docx.shared import Pt, Cm
        from docx.enum.text import WD_ALIGN_PARAGRAPH
    except ImportError:
        raise HTTPException(status_code=500, detail="python-docx未安装")

    chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id
    ).order_by(Chapter.order).all()

    doc = Document()

    style = doc.styles['Normal']
    font = style.font
    font.name = 'SimSun'
    font.size = Pt(12)

    title = doc.add_heading(project.name, level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    if project.description:
        desc = doc.add_paragraph(project.description)
        desc.alignment = WD_ALIGN_PARAGRAPH.CENTER
        doc.add_paragraph()

    for ch in chapters:
        doc.add_heading(ch.title or f"第{ch.order}章", level=1)
        if ch.content:
            paragraphs = ch.content.split("\n")
            for p in paragraphs:
                p = p.strip()
                if p:
                    para = doc.add_paragraph(p)
                    para.paragraph_format.first_line_indent = Cm(0.74)

    with tempfile.NamedTemporaryFile(suffix=".docx", delete=False) as f:
        doc.save(f.name)
        filename = f"{project.name}.docx"
        return FileResponse(
            f.name,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            filename=filename
        )


@router.get("/project/{project_id}/markdown")
async def export_markdown(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id
    ).order_by(Chapter.order).all()

    lines = [f"# {project.name}", ""]
    if project.description:
        lines.append(f"> {project.description}")
        lines.append("")

    lines.append("## 目录")
    lines.append("")
    for ch in chapters:
        lines.append(f"- [{ch.title or f'第{ch.order}章'}](#{ch.title or f'第{ch.order}章'})")
    lines.append("")

    for ch in chapters:
        title = ch.title or f"第{ch.order}章"
        lines.append(f"## {title}")
        lines.append("")
        if ch.content:
            lines.append(strip_html_tags(ch.content))
        lines.append("")

    content = "\n".join(lines)
    filename = f"{project.name}.md"

    import urllib.parse
    encoded_filename = urllib.parse.quote(filename)

    return StreamingResponse(
        io.BytesIO(content.encode("utf-8")),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"}
    )
