from fastapi import Request
from fastapi.responses import JSONResponse
from app.exceptions import AppBaseException
from app.utils import logger

async def app_base_exception_handler(request: Request, exc: AppBaseException):
    logger.error(f"App Error: {exc.message} | Code: {exc.error_code}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "message": exc.message, "data": {"code": exc.error_code}}
    )

async def universal_exception_handler(request: Request, exc: Exception):
    logger.critical(f"Unhandled Exception at {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "An unexpected error occurred. Please try again later.", "data": {"error": str(exc)}}
    )

def include_exception_handlers(app):
    app.add_exception_handler(AppBaseException, app_base_exception_handler)
    app.add_exception_handler(Exception, universal_exception_handler)
