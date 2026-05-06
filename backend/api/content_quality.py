from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import logging

from core.quality_metrics import QualityMetrics

logger = logging.getLogger("content_quality_api")

router = APIRouter()


class QualityAnalysisRequest(BaseModel):
    content: str


class QualityAnalysisResponse(BaseModel):
    status: str
    metrics: dict


@router.post("/content/quality", response_model=QualityAnalysisResponse)
async def analyze_quality(request: QualityAnalysisRequest):
    if not request.content.strip():
        raise HTTPException(status_code=400, detail="内容不能为空")
    metrics = QualityMetrics.analyze(request.content)
    return {"status": "success", "metrics": metrics}
