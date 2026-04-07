import asyncio
from groq import Groq
import os
import json
from dotenv import load_dotenv
from app.database import AsyncSessionLocal
from sqlalchemy import text

load_dotenv()

async def deep_diagnostic():
    api_key = os.getenv("GROQ_API_KEY")
    print(f"API Key starts with: {api_key[:5] if api_key else 'None'}")
    
    if not api_key:
        print("ERROR: GROQ_API_KEY is missing!")
        return

    # 1. Fetch real resume text for Gallego
    resume_text = ""
    async with AsyncSessionLocal() as db:
        res = await db.execute(text('SELECT resume_text FROM candidates WHERE id=1'))
        row = res.first()
        if row:
            resume_text = row.resume_text
            print(f"Found resume text: {len(resume_text)} chars")
        else:
            print("ERROR: Candidate 1 not found in DB")
            return

    client = Groq(api_key=api_key)
    
    print("\n--- TESTING GROQ WITH REAL RESUME ---")
    prompt = f"""
    You are an expert HR interviewer. Generate exactly 10 DEEP, highly professional, and RESUME-SPECIFIC interview questions for a Software Engineer position.
    Candidate Name: Gallego
    Candidate Resume Excerpt: {resume_text[:2000]}

    CRITICAL: Reference specific projects like 'AI Recruitment Platform' and skills like 'FastAPI' or 'React' if found in the text.
    Return ONLY JSON with a 'questions' key containing 10 objects with 'question_text', 'difficulty', and 'hint'.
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
        print("GROQ RESPONSE SUCCESS!")
        content = response.choices[0].message.content
        data = json.loads(content)
        questions = data.get("questions", [])
        print(f"Generated {len(questions)} questions.")
        if questions:
            print(f"FIRST QUESTION: {questions[0].get('question_text')}")
    except Exception as e:
        print(f"GROQ ERROR: {e}")

    print("\n--- CHECKING SCHEMA REQUIREMENTS ---")
    from app.schemas import InterviewCreate
    schema = InterviewCreate.schema()
    required = schema.get('required', [])
    print(f"REQUIRED FIELDS IN SCHEMA: {required}")

if __name__ == "__main__":
    asyncio.run(deep_diagnostic())
