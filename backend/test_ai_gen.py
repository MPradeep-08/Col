import asyncio
import json
from app.services.ai_service import ai_generate_questions

async def test_gen():
    resume = {"skills": ["Python", "React"]}
    job = {"title": "Fullstack Dev", "requirements": "Python, React"}
    print("Generating questions...")
    questions = await ai_generate_questions(resume, job)
    print(f"Questions: {json.dumps(questions, indent=2)}")

if __name__ == "__main__":
    asyncio.run(test_gen())
