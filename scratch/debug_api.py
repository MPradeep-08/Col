import asyncio
import json
from sqlalchemy import select, func
from app.database import AsyncSessionLocal
from app.models import Candidate, Interview
from app.config import settings

async def debug_api_logic():
    print(f"Using DATABASE_URL: {settings.DATABASE_URL}")
    async with AsyncSessionLocal() as db:
        stmt = select(Candidate)
        result = await db.execute(stmt)
        candidates = result.scalars().all()
        
        out = []
        for c in candidates:
            # Fetch highest interview score
            int_stmt = select(func.max(Interview.score)).where(Interview.candidate_id == c.id)
            int_res = await db.execute(int_stmt)
            max_int_score = int_res.scalar() or 0.0
            
            print(f"DEBUG: Candidate {c.id} ({c.full_name}) -> max_int_score from DB: {max_int_score}, rounded: {round(max_int_score)}")
            
            out.append({
                "id": c.id,
                "full_name": c.full_name,
                "email": c.email,
                "domain": c.domain,
                "status": c.status,
                "ai_score": round(max_int_score),
                "resume_path": c.resume_path
            })
        
        print("\nFinal JSON output:")
        print(json.dumps(out, indent=2))

if __name__ == "__main__":
    asyncio.run(debug_api_logic())
