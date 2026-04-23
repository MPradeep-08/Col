from app.config import settings
from app.services.ai_service import is_ai_configured

print(f"ENABLE_AI: {settings.ENABLE_AI}")
print(f"GROQ_API_KEY (masked): {settings.GROQ_API_KEY[:5]}...{settings.GROQ_API_KEY[-5:] if settings.GROQ_API_KEY else ''}")
print(f"is_ai_configured(): {is_ai_configured()}")
