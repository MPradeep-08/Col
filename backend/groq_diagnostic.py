import asyncio
from groq import Groq
import os
import json
from dotenv import load_dotenv

load_dotenv()

async def diagnostic():
    api_key = os.getenv("GROQ_API_KEY")
    print(f"API Key starts with: {api_key[:5] if api_key else 'None'}")
    
    if not api_key:
        print("ERROR: GROQ_API_KEY is missing!")
        return

    client = Groq(api_key=api_key)
    
    print("\nTesting Groq API with Llama-3.3-70b-versatile...")
    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "Return ONLY JSON with a 'test' key."},
                {"role": "user", "content": "Hello"}
            ],
            response_format={"type": "json_object"}
        )
        print("Groq Response Status: SUCCESS")
        print(f"Response Content: {response.choices[0].message.content}")
    except Exception as e:
        print(f"Groq API Error: {e}")

    print("\nChecking InterviewCreate Schema usage in router...")
    # We can't easily check runtime schema here, but we can verify file content again if needed.

if __name__ == "__main__":
    asyncio.run(diagnostic())
