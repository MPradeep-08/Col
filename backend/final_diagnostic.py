import asyncio
from groq import Groq
import os
import json
from dotenv import load_dotenv
from app.database import AsyncSessionLocal
from sqlalchemy import text

load_dotenv()

async def final_diagnostic():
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
            print(f"Found resume text for Gallego: {len(resume_text)} chars")
        else:
            print("ERROR: Candidate 1 not found in DB")
            return

    client = Groq(api_key=api_key)
    
    print("\n--- STEP 6: GROQ PERSONALIZATION TEST ---")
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
        print("GROQ SUCCESS!")
        content = response.choices[0].message.content
        data = json.loads(content)
        questions = data.get("questions", [])
        print(f"Generated {len(questions)} questions.")
        for i, q in enumerate(questions[:3]):
            print(f"Q{i+1}: {q.get('question_text')[:100]}...")
    except Exception as e:
        print(f"GROQ ERROR: {e}")

    print("\n--- STEP 6: SCHEMA & ENDPOINT VALIDATION ---")
    from app.schemas import InterviewCreate
    schema = InterviewCreate.schema()
    required = schema.get('required', [])
    print(f"SCHEMA REQUIRED FIELDS: {required}")
    
    import urllib.request
    url = 'http://127.0.0.1:8001/interview/schedule'
    payload = {"candidate_id": 1, "scheduled_at": "2026-03-20T10:00:00Z"} 
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', 'accept': 'application/json'}, method='POST')

    print(f"\nHitting endpoint directly on port 8001 with minimal payload...")
    try:
        with urllib.request.urlopen(req) as response:
            print(f"Status: {response.getcode()} (SUCCESS)")
    except urllib.error.HTTPError as e:
        print(f"Status: {e.code}")
        error_body = e.read().decode()
        print(f"ERROR RESPONSE: {error_body}")
        try:
            error_json = json.loads(error_body)
            missing = [err['loc'][-1] for err in error_json.get('detail', [])]
            print(f"MISSING: {missing}")
        except:
            pass
    except Exception as e:
        print(f"Unexpected Error: {e}")

if __name__ == "__main__":
    asyncio.run(final_diagnostic())
