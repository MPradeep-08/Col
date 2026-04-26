import asyncio
from sqlalchemy import select, func
from app.database import AsyncSessionLocal
from app.models import Interview, Candidate

async def check_scores():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Candidate.id, Candidate.full_name))
        candidates = res.all()
        
        print("Candidates and their scores:")
        for c in candidates:
            int_res = await db.execute(select(func.max(Interview.score)).where(Interview.candidate_id == c.id))
            score = int_res.scalar() or 0.0
            print(f"ID: {c.id}, Name: {c.full_name}, Max Interview Score: {score}")
            
            # Also check if there are interviews for this candidate
            int_exists = await db.execute(select(Interview).where(Interview.candidate_id == c.id))
            ints = int_exists.scalars().all()
            if ints:
                print(f"  Found {len(ints)} interviews:")
                for i in ints:
                    print(f"    Interview ID: {i.id}, Status: {i.status}, Score: {i.score}, CandidateID: {i.candidate_id}")
            else:
                print("  No interviews found for this candidate ID.")

if __name__ == "__main__":
    asyncio.run(check_scores())
