from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ---- ASSET SCHEMAS ----
class AssetCreate(BaseModel):
    name: str
    asset_type: str
    category: str = "IT"
    serial_number: str
    description: Optional[str] = None
    image_url: Optional[str] = None


class AssetUpdate(BaseModel):
    name: Optional[str] = None
    asset_type: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None


class AssetStatusUpdate(BaseModel):
    status: str
    reason: Optional[str] = None
    changed_by: str = "admin"


class AssetOut(BaseModel):
    id: int
    name: str
    asset_type: str
    category: str
    serial_number: str
    description: Optional[str]
    status: str
    image_url: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# ---- EMPLOYEE SCHEMAS ----
class EmployeeCreate(BaseModel):
    full_name: str
    employee_id: str
    department: str
    branch: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class EmployeeOut(BaseModel):
    id: int
    full_name: str
    employee_id: str
    department: str
    branch: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ---- ASSIGNMENT SCHEMAS ----
class AssignmentCreate(BaseModel):
    asset_id: int
    employee_id: Optional[int] = None
    department: Optional[str] = None
    branch: Optional[str] = None
    notes: Optional[str] = None


class AssignmentReturn(BaseModel):
    reason: Optional[str] = None
    changed_by: str = "admin"


class AssignmentOut(BaseModel):
    id: int
    asset_id: int
    employee_id: Optional[int]
    department: Optional[str]
    branch: Optional[str]
    assigned_at: datetime
    returned_at: Optional[datetime]
    is_active: int
    notes: Optional[str]
    asset: Optional[AssetOut]
    employee: Optional[EmployeeOut]

    class Config:
        from_attributes = True


# ---- HISTORY SCHEMAS ----
class HistoryOut(BaseModel):
    id: int
    asset_id: int
    action: str
    old_status: Optional[str]
    new_status: Optional[str]
    changed_by: str
    reason: Optional[str]
    details: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ---- ANALYTICS ----
class StatsOut(BaseModel):
    total_assets: int
    by_status: dict
    by_category: dict
    by_department: dict
    recent_actions: int
