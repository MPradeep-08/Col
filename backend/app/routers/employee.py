from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Employee, User, LeaveRequest, AuditLog
from app.dependencies import get_current_user, require_role
from app.schemas import OnboardEmployeeRequest
from typing import List, Optional
from datetime import datetime, timedelta
import json

router = APIRouter(prefix="/employee", tags=["employee"])

@router.get("/dashboard")
async def get_employee_dashboard(
    current_user: User = Depends(require_role(["employee", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns employee dashboard statistics with real data from database."""
    from sqlalchemy import func
    
    result = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
    employee = result.scalar_one_or_none()
    
    # Initialize stats with default empty state
    stats = {
        "leave_balance": None,  # null if not set
        "pending_requests": 0,
        "notifications": 0
    }
    
    if employee:
        # Get actual approved leave balance (sum of approved working days)
        leave_result = await db.execute(
            select(func.sum(LeaveRequest.working_days)).where(
                LeaveRequest.employee_id == employee.id,
                LeaveRequest.status == "approved"
            )
        )
        approved_days = leave_result.scalar() or 0
        # Leave balance = 0 if no records (HR needs to set allowance)
        stats["leave_balance"] = None  # Will be null until HR sets leave allowance
        
        # Get actual count of pending leave requests
        pending_result = await db.execute(
            select(func.count(LeaveRequest.id)).where(
                LeaveRequest.employee_id == employee.id,
                LeaveRequest.status == "pending"
            )
        )
        stats["pending_requests"] = pending_result.scalar() or 0
        
        # Get actual count of unread notifications
        from app.models import Notification
        notif_result = await db.execute(
            select(func.count(Notification.id)).where(
                Notification.user_id == current_user.id,
                Notification.is_read == False
            )
        )
        stats["notifications"] = notif_result.scalar() or 0
    
    return {
        "employee": {
            "id": employee.id if employee else None,
            "department": employee.department if employee else None,
            "position": employee.position if employee else None,
            "salary": employee.salary if employee else None,
            "hire_date": employee.hire_date.isoformat() if employee and employee.hire_date else None,
        } if employee else None,
        "stats": stats,
        "upcoming_events": [],
        "recent_activity": []
    }

@router.get("/org-chart")
async def get_org_chart(
    current_user: User = Depends(require_role(["employee", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns organization chart data."""
    result = await db.execute(select(Employee))
    employees = result.scalars().all()
    
    return {
        "root": {
            "id": 1,
            "name": "CEO",
            "role": "Chief Executive Officer",
            "children": [
                {
                    "id": emp.id,
                    "name": emp.user.full_name if hasattr(emp, 'user') else f"Employee {emp.id}",
                    "role": emp.position or "Employee",
                }
                for emp in employees[:5]  # Limit to first 5 for demo
            ]
        }
    }

@router.get("/payslip")
async def get_payslip_alt(
    current_user: User = Depends(require_role(["employee", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Alternative payslip endpoint - returns 404 if no employee record found."""
    result = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="No payslips available yet")
    
    salary = employee.salary or 0.0
    if salary == 0:
        raise HTTPException(status_code=404, detail="No payslips available yet")
    
    basic = salary * 0.40
    hra = salary * 0.20
    pf = basic * 0.12
    pt = 200.0
    net = basic + hra - pf - pt

    return {
        "employee_name": current_user.full_name,
        "month": datetime.utcnow().strftime("%B %Y"),
        "salary_details": {
            "basic": round(basic, 2),
            "hra": round(hra, 2),
            "pf": round(pf, 2),
            "professional_tax": pt,
            "net_salary": round(net, 2)
        },
        "period": datetime.utcnow().strftime("%B %Y")
    }

@router.get("/leave")
async def get_leave_requests_alt(
    current_user: User = Depends(require_role(["employee", "admin", "hr"])),
    db: AsyncSession = Depends(get_db)
):
    """Alternative leave endpoint."""
    if current_user.role in ["hr", "admin"]:
        result = await db.execute(select(LeaveRequest))
    else:
        emp_res = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
        emp = emp_res.scalar_one_or_none()
        if not emp:
            return []
        result = await db.execute(select(LeaveRequest).where(LeaveRequest.employee_id == emp.id))
    
    return result.scalars().all()

@router.get("/employees")
async def list_employees_hr(
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Lists all employees for HR/Admin."""
    result = await db.execute(select(Employee))
    return result.scalars().all()

@router.get("/me/payslip")
@router.get("/payslips")
async def get_my_payslip(
    current_user: User = Depends(require_role(["employee", "admin", "hr"])),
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
        "month": datetime.utcnow().strftime("%B %Y"),
        "salary_details": {
            "basic": round(basic, 2),
            "hra": round(hra, 2),
            "pf": round(pf, 2),
            "professional_tax": pt,
            "net_salary": round(net, 2)
        },
        "period": datetime.utcnow().strftime("%B %Y")
    }

@router.post("/onboard")
async def onboard_new_employee(
    payload: OnboardEmployeeRequest,
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Onboards a candidate as an employee."""
    user = await db.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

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

@router.get("/{id}")
async def get_employee_details(
    id: int,
    current_user: User = Depends(require_role(["hr", "admin", "employee"])),
    db: AsyncSession = Depends(get_db)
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
    current_user: User = Depends(require_role(["hr", "admin"])),
    db: AsyncSession = Depends(get_db)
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

@router.post("/leave/request")
async def request_leave(
    payload: dict,
    current_user: User = Depends(require_role(["employee"])),
    db: AsyncSession = Depends(get_db)
):
    """Submits a leave request."""
    result = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
    employee = result.scalar_one_or_none()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")

    start = datetime.fromisoformat(payload["start_date"])
    end = datetime.fromisoformat(payload["end_date"])

    working_days = 0
    curr = start
    while curr <= end:
        if curr.weekday() < 5:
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
    current_user: User = Depends(require_role(["employee", "hr", "admin"])),
    db: AsyncSession = Depends(get_db)
):
    """Returns leave requests. HR sees all, employee sees theirs."""
    if current_user.role in ["hr", "admin"]:
        result = await db.execute(select(LeaveRequest))
    else:
        emp_res = await db.execute(select(Employee).where(Employee.user_id == current_user.id))
        emp = emp_res.scalar_one_or_none()
        if not emp:
            return []
        result = await db.execute(select(LeaveRequest).where(LeaveRequest.employee_id == emp.id))

    return result.scalars().all()
