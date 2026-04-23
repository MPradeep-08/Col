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
@router.post("/chat")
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

    ai_res = await chatbot_response(payload.message, context=context)
    
    # Handle unavailability
    if not ai_res.get("available", True):
         return success_response(
            data={
                "response": ai_res.get("message", "AI is currently unavailable."),
                "available": False,
                "timestamp": datetime.utcnow()
            }
        )

    text_response = ai_res.get("response")
    
    # Save to history
    chat_entry = ChatHistory(
        user_id=current_user.id,
        message=payload.message,
        response=text_response
    )
    db.add(chat_entry)
    await db.commit()
    
    return success_response(
        data={
            "response": text_response,
            "available": True,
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
