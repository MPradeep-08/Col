import os
import aiofiles
from app.utils import logger

async def upload_file(file_bytes: bytes, filename: str) -> str:
    """
    Saves a file to the local 'uploads' directory.
    Returns: Relative path for local serving.
    """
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
