import os
import aiofiles
try:
    from supabase import create_client, Client
except (ImportError, Exception):
    create_client = None
    Client = "Client" # Dummy type string
from app.config import settings
from app.utils import logger

# Initialize Supabase Client ONLY if configured
supabase: Client = None
if settings.SUPABASE_URL and settings.SUPABASE_KEY and create_client:
    try:
        supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
        logger.info("Supabase client initialized.")
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")

async def upload_file(file_bytes: bytes, filename: str) -> str:
    """
    Universal file uploader. 
    Returns: Public URL (Supabase) or relative path (Local).
    """
    # 1. Try Supabase if enabled
    if supabase and settings.ENABLE_SUPABASE:
        try:
            bucket = settings.SUPABASE_BUCKET or "resumes"
            # Supabase upload is sync in the official client
            supabase.storage.from_(bucket).upload(
                path=filename,
                file=file_bytes,
                file_options={"upsert": "true"}
            )
            return supabase.storage.from_(bucket).get_public_url(filename)
        except Exception as e:
            logger.warning(f"Supabase upload failed, falling back to local: {e}")

    # 2. Local Fallback
    try:
        upload_dir = "uploads"
        if not os.path.exists(upload_dir):
            os.makedirs(upload_dir)
            
        file_path = os.path.join(upload_dir, filename)
        async with aiofiles.open(file_path, mode='wb') as f:
            await f.write(file_bytes)
            
        # Return relative path for local serving
        return f"uploads/{filename}"
    except Exception as e:
        logger.error(f"Local file upload failed: {e}")
        return ""
