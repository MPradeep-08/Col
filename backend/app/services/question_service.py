from groq import Groq
from app.config import settings
from app.utils import logger
import json

client = None
if settings.GROQ_API_KEY:
    client = Groq(api_key=settings.GROQ_API_KEY)

async def generate_groq_questions(job_title: str, candidate_name: str, skills: list = None, resume_context: str = ""):
    """
    Generates intelligent interview questions using Groq and Llama-3.3-70b.
    Returns a list of 10 question objects with difficulty and hints.
    """
    if not client:
        logger.error("Groq client not initialized. Check GROQ_API_KEY.")
        return []

    skills_str = ", ".join(skills) if skills else "relevant industry skills"
    resume_info = f"\nCandidate Resume Excerpt: {resume_context}" if resume_context else ""
    
    prompt = f"""
    You are an expert HR interviewer. Generate exactly 10 DEEP, highly professional, and RESUME-SPECIFIC interview questions for a {job_title} position.
    Candidate Name: {candidate_name}
    Focus Skills: {skills_str}
    {resume_info}

    CRITICAL INSTRUCTIONS:
    1. Do NOT ask generic questions like "Tell me about your experience."
    2. Read the resume excerpt and ask about SPECIFIC projects, technologies, or achievements mentioned.
    3. If no resume is available, ask deep technical questions about {job_title} and {skills_str}.
    4. Generate EXACTLY 10 questions.
    5. Return the response as a JSON object with a 'questions' key containing an array of 10 objects. 
    6. Each object in the 'questions' array MUST have:
       - 'question_text': The full text of the interview question.
       - 'difficulty': One of ['Easy', 'Medium', 'Hard'].
       - 'hint': A brief (1 sentence) tip for the interviewer on what to look for.

    Return ONLY the raw JSON.
    """

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are a professional HR assistant that returns ONLY JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=3500
        )
        
        content = response.choices[0].message.content
        data = json.loads(content)
        return data.get("questions", [])
    except Exception as e:
        logger.error(f"Groq question generation failed: {e}")
        return []
