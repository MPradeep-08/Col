from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import User, ChatHistory
from app.dependencies import get_current_user, require_role
from app.services.ai_service import chatbot_response
from app.schemas import ChatbotRequest
from app.core.responses import success_response, error_response
from datetime import datetime
from typing import List

router = APIRouter(tags=["chatbot"])

@router.post("/message")
async def chat_message(
    payload: ChatbotRequest, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "hr", "candidate", "employee"]))
):
    """Handles user chatbot message and saves history."""
    # Get recent history for context
    result = await db.execute(
        select(ChatHistory)
        .where(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(5)
    )
    history = result.scalars().all()
    context = []
    for h in reversed(history):
        context.append({"role": "user", "content": h.message})
        context.append({"role": "assistant", "content": h.response})

    response = await chatbot_response(payload.message, context=context)
    
    # Save to history
    chat_entry = ChatHistory(
        user_id=current_user.id,
        message=payload.message,
        response=response
    )
    db.add(chat_entry)
    await db.commit()
    
    return success_response(
        data={
            "response": response,
            "timestamp": datetime.utcnow()
        }
    )

@router.get("/history")
async def get_chat_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["admin", "hr", "candidate", "employee"]))
):
    """Returns chat history for current user (limited to last 50)."""
    result = await db.execute(
        select(ChatHistory)
        .where(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(50)
    )
    history = result.scalars().all()
    return success_response(data=history)
