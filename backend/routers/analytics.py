from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models
import os
import httpx
import json

router = APIRouter(tags=["Analytics & AI"])

# ---- ANALYTICS ----
analytics_router = APIRouter(prefix="/analytics")

@analytics_router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    total = db.query(models.Asset).count()

    # By status
    by_status = {}
    status_rows = db.query(models.Asset.status, func.count(models.Asset.id)).group_by(models.Asset.status).all()
    for status, count in status_rows:
        by_status[status] = count

    # By category
    by_category = {}
    cat_rows = db.query(models.Asset.category, func.count(models.Asset.id)).group_by(models.Asset.category).all()
    for cat, count in cat_rows:
        by_category[cat] = count

    # By department (from active assignments)
    by_dept = {}
    dept_rows = db.query(models.Assignment.department, func.count(models.Assignment.id)).filter(
        models.Assignment.is_active == 1,
        models.Assignment.department != None
    ).group_by(models.Assignment.department).all()
    for dept, count in dept_rows:
        if dept:
            by_dept[dept] = count

    # Recent actions (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent = db.query(models.AssetHistory).filter(models.AssetHistory.created_at >= week_ago).count()

    return {
        "total_assets": total,
        "by_status": by_status,
        "by_category": by_category,
        "by_department": by_dept,
        "recent_actions": recent
    }

@analytics_router.get("/history")
def get_all_history(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    return db.query(models.AssetHistory).order_by(
        models.AssetHistory.created_at.desc()
    ).offset(skip).limit(limit).all()

@analytics_router.get("/aging")
def get_aging_assets(db: Session = Depends(get_db)):
    """Detect old assets (registered more than 3 years ago)"""
    from datetime import datetime, timedelta
    three_years_ago = datetime.utcnow() - timedelta(days=3*365)
    assets = db.query(models.Asset).filter(
        models.Asset.created_at <= three_years_ago
    ).all()
    return {"aging_assets": [{"id": a.id, "name": a.name, "created_at": a.created_at} for a in assets]}


# ---- AI ----
ai_router = APIRouter(prefix="/ai")

@ai_router.post("/recommend-category")
async def recommend_category(data: dict):
    """AI-powered category recommendation based on asset description"""
    name = data.get("name", "")
    description = data.get("description", "")
    asset_type = data.get("asset_type", "")

    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key:
        # Fallback simple logic
        text = f"{name} {asset_type} {description}".lower()
        if any(w in text for w in ["laptop", "kompyuter", "monitor", "printer", "server", "router", "switch"]):
            return {"category": "IT", "confidence": "rule-based"}
        elif any(w in text for w in ["stol", "kursiy", "shkaf", "desk", "chair"]):
            return {"category": "FURNITURE", "confidence": "rule-based"}
        elif any(w in text for w in ["kamera", "camera", "lock", "qulf", "xavfsizlik", "security"]):
            return {"category": "SECURITY", "confidence": "rule-based"}
        else:
            return {"category": "OFFICE", "confidence": "rule-based"}

    prompt = f"""You are an asset categorization expert for a bank. 
Given this asset info, recommend the best category.
Categories: IT, OFFICE, SECURITY, FURNITURE, OTHER

Asset name: {name}
Asset type: {asset_type}
Description: {description}

Respond ONLY with valid JSON in this exact format:
{{"category": "IT", "reason": "short explanation"}}"""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 200,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=15.0
            )
            result = response.json()
            text = result["content"][0]["text"]
            parsed = json.loads(text)
            return {"category": parsed.get("category", "OTHER"), "reason": parsed.get("reason", ""), "confidence": "AI"}
    except Exception as e:
        return {"category": "OTHER", "error": str(e)}

@ai_router.post("/risk-analysis")
async def analyze_risk(data: dict):
    """AI risk analysis for an asset based on its history"""
    asset_name = data.get("asset_name", "")
    history_summary = data.get("history_summary", "")
    status = data.get("status", "")

    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key:
        return {"risk_level": "UNKNOWN", "message": "AI key not configured"}

    prompt = f"""You are a bank IT asset risk analyst.
Asset: {asset_name}
Current status: {status}
History: {history_summary}

Analyze risk level and give recommendation.
Respond ONLY with JSON:
{{"risk_level": "LOW|MEDIUM|HIGH", "recommendation": "brief recommendation in English"}}"""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json={
                    "model": "claude-sonnet-4-20250514",
                    "max_tokens": 300,
                    "messages": [{"role": "user", "content": prompt}]
                },
                timeout=15.0
            )
            result = response.json()
            text = result["content"][0]["text"]
            parsed = json.loads(text)
            return parsed
    except Exception as e:
        return {"risk_level": "UNKNOWN", "error": str(e)}


router.include_router(analytics_router)
router.include_router(ai_router)
