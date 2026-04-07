from typing import Any, Optional
from pydantic import BaseModel

class StandardResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    message: str = "OK"

def success_response(data: Any = None, message: str = "OK") -> dict:
    return {"success": True, "data": data, "message": message}

def error_response(message: str = "Error", data: Any = None) -> dict:
    return {"success": False, "data": data, "message": message}
