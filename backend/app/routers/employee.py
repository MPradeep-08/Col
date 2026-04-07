from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Employee, User, LeaveRequest, AuditLog
from app.core.security import get_current_user, require_role
from app.schemas import OnboardEmployeeRequest
from typing import List, Optional
from datetime import datetime
import json

router = APIRouter(prefix="/employee", tags=["employee"])

@router.get("/employees")
async def list_employees_hr(
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Lists all employees for HR/Admin."""
    result = await db.execute(select(Employee))
    return result.scalars().all()

@router.get("/{id}")
async def get_employee_details(
    id: int,
    db: AsyncSession = Depends(require_role("hr", "admin", "employee"))
):
    """Returns full details of an employee."""
    employee = await db.get(Employee, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/{id}")
async def update_employee_admin(
    id: int,
    payload: dict,
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Updates employee position, department, or salary."""
    employee = await db.get(Employee, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
        
    for key, value in payload.items():
        if hasattr(employee, key):
            setattr(employee, key, value)
            
    await db.commit()
    return {"message": "Employee updated"}

@router.post("/onboard")
async def onboard_new_employee(
    payload: OnboardEmployeeRequest,
    db: AsyncSession = Depends(require_role("hr", "admin"))
):
    """Onboards a candidate as an employee."""
    user = await db.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Check if already employee
    exists = await db.execute(select(Employee).where(Employee.user_id == payload.user_id))
    if exists.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already an employee")

    user.role = "employee"
    employee = Employee(
        user_id=payload.user_id,
        department=payload.department,
        position=payload.position,
        salary=payload.salary,
        hire_date=payload.hire_date or datetime.utcnow()
    )
    db.add(employee)
    await db.commit()
    return {"message": "Employee onboarded"}

@router.get("/me/payslip")
async def get_my_payslip(
    current_user: User = Depends(require_role("employee")),
    db: AsyncSession = Depends(get_db)
):
    """Calculates and returns a payslip based on CTC."""
    result = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")
        
    salary = employee.salary or 0.0
    basic = salary * 0.40
    hra = salary * 0.20
    pf = basic * 0.12
    pt = 200.0
    net = basic + hra - pf - pt
    
    return {
        "employee_name": current_user.full_name,
        "salary_details": {
            "basic": round(basic, 2),
            "hra": round(hra, 2),
            "pf": round(pf, 2),
            "professional_tax": pt,
            "net_salary": round(net, 2)
        },
        "period": datetime.utcnow().strftime("%B %Y")
    }

@router.post("/leave/request")
async def request_leave(
    payload: dict, # { "leave_type": "sick", "start_date": "...", "end_date": "...", "reason": "..." }
    current_user: User = Depends(require_role("employee")),
    db: AsyncSession = Depends(get_db)
):
    """Submits a leave request."""
    result = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
    employee = result.scalar_one_or_none()
    
    start = datetime.fromisoformat(payload["start_date"])
    end = datetime.fromisoformat(payload["end_date"])
    
    # Simple day calculation (ignoring weekends/holidays for now as per prompt "exclude weekends" - I'll add simple check)
    working_days = 0
    curr = start
    while curr <= end:
        if curr.weekday() < 5: # Mon-Fri
            working_days += 1
        curr += timedelta(days=1)

    leave_req = LeaveRequest(
        employee_id=employee.id,
        leave_type=payload["leave_type"],
        start_date=start,
        end_date=end,
        working_days=working_days,
        reason=payload.get("reason"),
        status="pending"
    )
    db.add(leave_req)
    await db.commit()
    return {"message": "Leave request submitted", "working_days": working_days}

@router.get("/leave/requests")
async def my_leave_requests(
    current_user: User = Depends(require_role("employee", "hr", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """Returns leave requests. HR sees all, employee sees theirs."""
    if current_user.role in ["hr", "admin"]:
        result = await db.execute(select(LeaveRequest))
    else:
        emp_res = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
        emp = emp_res.scalar_one()
        result = await db.execute(select(LeaveRequest).where(LeaveRequest.employee_id == emp.id))
        
    return result.scalars().all()
