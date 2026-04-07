from fastapi import status

class AppBaseException(Exception):
    def __init__(self, message: str, error_code: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        super().__init__(self.message)

class AuthenticationError(AppBaseException):
    def __init__(self, message: str = "Authentication failed", error_code: str = "AUTH_ERROR"):
        super().__init__(message, error_code, status.HTTP_401_UNAUTHORIZED)

class AuthorizationError(AppBaseException):
    def __init__(self, message: str = "Permission denied", error_code: str = "PERMISSION_DENIED"):
        super().__init__(message, error_code, status.HTTP_403_FORBIDDEN)

class ResourceNotFoundError(AppBaseException):
    def __init__(self, message: str = "Resource not found", error_code: str = "NOT_FOUND"):
        super().__init__(message, error_code, status.HTTP_404_NOT_FOUND)

class ValidationError(AppBaseException):
    def __init__(self, message: str = "Validation failed", error_code: str = "VALIDATION_ERROR", status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(message, error_code, status_code)

class AIServiceError(AppBaseException):
    def __init__(self, message: str = "AI service unavailable", error_code: str = "AI_ERROR"):
        super().__init__(message, error_code, status.HTTP_503_SERVICE_UNAVAILABLE)

class RateLimitError(AppBaseException):
    def __init__(self, message: str = "Too many requests", error_code: str = "RATE_LIMIT_EXCEEDED"):
        super().__init__(message, error_code, status.HTTP_429_TOO_MANY_REQUESTS)
