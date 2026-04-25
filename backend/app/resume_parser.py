# Module resolution check
import PyPDF2
import docx
import io
import logging
from app.services.ai_service import ai_parse_resume

logger = logging.getLogger(__name__)

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extracts text from PDF bytes using PyPDF2."""
    try:
        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            try:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
            except Exception as e:
                logger.warning(f"Failed to extract text from PDF page: {e}")
        return text.strip()
    except Exception as e:
        logger.error(f"Structured PDF Read Error: {e}", exc_info=True)
        return None

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extracts text from DOCX bytes using python-docx."""
    try:
        doc = docx.Document(io.BytesIO(file_bytes))
        return "\n".join([para.text for para in doc.paragraphs]).strip()
    except Exception as e:
        logger.error(f"DOCX Read Error: {e}")
        return ""

async def parse_resume(file_bytes: bytes, filename: str) -> dict:
    """
    Complete resume parsing pipeline:
    1. Extract raw text based on file type.
    2. Call AI service to structure the data.
    """
    text = ""
    if filename.lower().endswith(".pdf"):
        text = extract_text_from_pdf(file_bytes)
    elif filename.lower().endswith(".docx"):
        text = extract_text_from_docx(file_bytes)
    if not text:
        # Deep Fallback: If binary parsing failed, try raw UTF-8 recovery for malformed/test files
        try:
            text = file_bytes.decode("utf-8")
        except:
            pass

    if not text:
        return {"text": "", "skills": [], "domain": "Unknown", "experience_years": 0}

    # AI Parsing
    try:
        ai_data = await ai_parse_resume(text)
        return {
            "text": text,
            "skills": ai_data.get("skills", []),
            "domain": ai_data.get("domain", "General"),
            "experience_years": ai_data.get("experience_years", 0),
            "summary": ai_data.get("summary", ""),
            "education": ai_data.get("education", ""),
            "experience": ai_data.get("experience", []) # Explicitly return experience list
        }
    except Exception as e:
        logger.error(f"AI resume parsing failed: {e}")
        return {"text": text, "skills": [], "domain": "General", "experience_years": 0}
