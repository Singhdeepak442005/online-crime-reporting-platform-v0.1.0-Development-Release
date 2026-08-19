from fastapi import APIRouter
from ..schemas import AIAnalyzeIn
from ..services.ai import analyze_incident

router = APIRouter(prefix="/api/ai", tags=["AI Assistance"])

@router.post("/analyze")
def analyze(data: AIAnalyzeIn):
    return analyze_incident(data.text)
