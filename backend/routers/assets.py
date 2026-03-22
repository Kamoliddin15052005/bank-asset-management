from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
import qrcode
import io
import base64
from database import get_db
import models
import schemas

router = APIRouter(prefix="/assets", tags=["Assets"])

# Status transition rules
ALLOWED_TRANSITIONS = {
    "REGISTERED": ["ASSIGNED", "WRITTEN_OFF"],
    "ASSIGNED": ["IN_REPAIR", "LOST", "REGISTERED", "WRITTEN_OFF"],
    "IN_REPAIR": ["ASSIGNED", "REGISTERED", "WRITTEN_OFF"],
    "LOST": ["WRITTEN_OFF"],  # LOST cannot be reassigned
    "WRITTEN_OFF": [],         # Terminal state
}


def log_history(db: Session, asset_id: int, action: str,
                old_status: str = None, new_status: str = None,
                changed_by: str = "admin", reason: str = None, details: str = None):
    entry = models.AssetHistory(
        asset_id=asset_id,
        action=action,
        old_status=old_status,
        new_status=new_status,
        changed_by=changed_by,
        reason=reason,
        details=details
    )
    db.add(entry)


@router.post("/", response_model=schemas.AssetOut)
def create_asset(asset: schemas.AssetCreate, db: Session = Depends(get_db)):
    # Check duplicate serial number
    existing = db.query(models.Asset).filter(models.Asset.serial_number == asset.serial_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Serial number already exists")

    db_asset = models.Asset(**asset.dict())
    db.add(db_asset)
    db.commit()
    db.refresh(db_asset)

    log_history(db, db_asset.id, "CREATED", new_status="REGISTERED",
                details=f"Asset '{asset.name}' registered with serial {asset.serial_number}")
    db.commit()
    return db_asset


@router.get("/", response_model=List[schemas.AssetOut])
def list_assets(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(models.Asset)
    if search:
        query = query.filter(
            or_(
                models.Asset.name.ilike(f"%{search}%"),
                models.Asset.serial_number.ilike(f"%{search}%"),
                models.Asset.asset_type.ilike(f"%{search}%")
            )
        )
    if status:
        query = query.filter(models.Asset.status == status)
    if category:
        query = query.filter(models.Asset.category == category)
    return query.offset(skip).limit(limit).all()


@router.get("/{asset_id}", response_model=schemas.AssetOut)
def get_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.put("/{asset_id}", response_model=schemas.AssetOut)
def update_asset(asset_id: int, update: schemas.AssetUpdate, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    for field, value in update.dict(exclude_unset=True).items():
        setattr(asset, field, value)
    db.commit()
    db.refresh(asset)
    log_history(db, asset_id, "UPDATED", details="Asset info updated")
    db.commit()
    return asset


@router.patch("/{asset_id}/status", response_model=schemas.AssetOut)
def change_status(asset_id: int, update: schemas.AssetStatusUpdate, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    old_status = asset.status
    new_status = update.status

    allowed = ALLOWED_TRANSITIONS.get(old_status, [])
    if new_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change status from {old_status} to {new_status}. Allowed: {allowed}"
        )

    # If marking as returned from ASSIGNED, deactivate assignment
    if new_status == "REGISTERED" and old_status == "ASSIGNED":
        active_assignment = db.query(models.Assignment).filter(
            models.Assignment.asset_id == asset_id,
            models.Assignment.is_active == 1
        ).first()
        if active_assignment:
            from datetime import datetime
            active_assignment.is_active = 0
            active_assignment.returned_at = datetime.utcnow()

    asset.status = new_status
    db.commit()
    db.refresh(asset)

    log_history(db, asset_id, "STATUS_CHANGED",
                old_status=old_status, new_status=new_status,
                changed_by=update.changed_by, reason=update.reason)
    db.commit()
    return asset


@router.delete("/{asset_id}")
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    db.delete(asset)
    db.commit()
    return {"message": "Asset deleted"}


@router.get("/{asset_id}/qr")
def get_qr_code(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Get current assignment
    assignment = db.query(models.Assignment).filter(
        models.Assignment.asset_id == asset_id,
        models.Assignment.is_active == 1
    ).first()

    qr_data = {
        "id": asset.id,
        "name": asset.name,
        "serial": asset.serial_number,
        "category": asset.category,
        "status": asset.status,
        "owner": assignment.employee.full_name if assignment and assignment.employee else "Unassigned"
    }

    qr_text = "\n".join([f"{k}: {v}" for k, v in qr_data.items()])
    qr = qrcode.QRCode(box_size=8, border=4)
    qr.add_data(qr_text)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    b64 = base64.b64encode(buffer.getvalue()).decode()

    return {"qr_base64": b64, "asset": qr_data}


@router.get("/{asset_id}/history", response_model=List[schemas.HistoryOut])
def get_asset_history(asset_id: int, db: Session = Depends(get_db)):
    return db.query(models.AssetHistory).filter(
        models.AssetHistory.asset_id == asset_id
    ).order_by(models.AssetHistory.created_at.desc()).all()
