import asyncio
import json
from app.services.ai_service import ai_evaluate_interview

async def test_ai_evaluation():
    questions = ["Tell me about your experience with FastAPI.", "How do you handle async in Python?"]
    answers = ["I have used FastAPI to build high-performance microservices.", "I use async/await to handle concurrent I/O operations efficiently."]
    
    print("Testing AI Evaluation...")
    try:
        result = await ai_evaluate_interview(questions, answers)
        print("SUCCESS: AI Evaluation result:")
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(f"FAILED: AI Evaluation error: {e}")

if __name__ == "__main__":
    asyncio.run(test_ai_evaluation())
