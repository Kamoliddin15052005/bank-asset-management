from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from database import get_db
import models
import schemas

router = APIRouter(tags=["Employees & Assignments"])

# ---- EMPLOYEES ----
emp_router = APIRouter(prefix="/employees")

@emp_router.post("/", response_model=schemas.EmployeeOut)
def create_employee(emp: schemas.EmployeeCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Employee).filter(models.Employee.employee_id == emp.employee_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Employee ID already exists")
    db_emp = models.Employee(**emp.dict())
    db.add(db_emp)
    db.commit()
    db.refresh(db_emp)
    return db_emp

@emp_router.get("/", response_model=List[schemas.EmployeeOut])
def list_employees(db: Session = Depends(get_db)):
    return db.query(models.Employee).all()

@emp_router.get("/{emp_id}", response_model=schemas.EmployeeOut)
def get_employee(emp_id: int, db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    return emp

@emp_router.delete("/{emp_id}")
def delete_employee(emp_id: int, db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    db.delete(emp)
    db.commit()
    return {"message": "Employee deleted"}


# ---- ASSIGNMENTS ----
assign_router = APIRouter(prefix="/assignments")

@assign_router.post("/", response_model=schemas.AssignmentOut)
def assign_asset(data: schemas.AssignmentCreate, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == data.asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Business rules
    if asset.status == "LOST":
        raise HTTPException(status_code=400, detail="LOST assets cannot be reassigned")
    if asset.status == "WRITTEN_OFF":
        raise HTTPException(status_code=400, detail="Written-off assets cannot be assigned")
    if asset.status == "IN_REPAIR":
        raise HTTPException(status_code=400, detail="Asset is in repair, cannot assign")

    # Deactivate any existing active assignment
    existing = db.query(models.Assignment).filter(
        models.Assignment.asset_id == data.asset_id,
        models.Assignment.is_active == 1
    ).first()
    if existing:
        existing.is_active = 0
        existing.returned_at = datetime.utcnow()

    # Create new assignment
    assignment = models.Assignment(**data.dict())
    db.add(assignment)

    # Update asset status
    old_status = asset.status
    asset.status = "ASSIGNED"
    db.commit()
    db.refresh(assignment)

    # Log history
    history = models.AssetHistory(
        asset_id=data.asset_id,
        action="ASSIGNED",
        old_status=old_status,
        new_status="ASSIGNED",
        changed_by="admin",
        details=f"Assigned to employee_id={data.employee_id}, dept={data.department}"
    )
    db.add(history)
    db.commit()
    db.refresh(assignment)
    return assignment

@assign_router.get("/", response_model=List[schemas.AssignmentOut])
def list_assignments(active_only: bool = True, db: Session = Depends(get_db)):
    query = db.query(models.Assignment)
    if active_only:
        query = query.filter(models.Assignment.is_active == 1)
    return query.all()

@assign_router.post("/{assignment_id}/return")
def return_asset(assignment_id: int, data: schemas.AssignmentReturn, db: Session = Depends(get_db)):
    assignment = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if not assignment.is_active:
        raise HTTPException(status_code=400, detail="Assignment already returned")

    assignment.is_active = 0
    assignment.returned_at = datetime.utcnow()

    asset = assignment.asset
    old_status = asset.status
    asset.status = "REGISTERED"

    history = models.AssetHistory(
        asset_id=asset.id,
        action="RETURNED",
        old_status=old_status,
        new_status="REGISTERED",
        changed_by=data.changed_by,
        reason=data.reason
    )
    db.add(history)
    db.commit()
    return {"message": "Asset returned successfully"}


router.include_router(emp_router)
router.include_router(assign_router)
