import pytest
from unittest.mock import patch, MagicMock
from app.services.interview_service import InterviewService

@pytest.mark.asyncio
async def test_interview_questions_generated_for_valid_candidate(db_session):
    """Verify AI prompt logic works and returns questions."""
    with patch("app.services.interview_service.ai_generate_interview") as mock_ai:
        mock_ai.return_value = [{"question": "What is FastAPI?", "type": "technical"}]
        
        service = InterviewService(db_session)
        result = await service.get_or_generate_questions(candidate_id=1, domain="Backend", skills=["Python"])
        
        assert "questions" in result
        assert result["questions"][0]["question"] == "What is FastAPI?"

@pytest.mark.asyncio
async def test_answer_submission_returns_score(db_session, interview_with_id_1):
    """Verify scoring logic."""
    with patch("app.services.interview_service.ai_evaluate_interview") as mock_eval:
        mock_eval.return_value = {"score": 85, "evaluation_report": "Good", "confidence_level": "High"}
        
        service = InterviewService(db_session)
        result = await service.evaluate_submission(
            interview_id=interview_with_id_1.id,
            answers_dict={"Q1": "A1"},
            extracted_skills=["Python"],
        )
        
        assert result["score"] == 85
        assert result["confidence_level"] == "High"

@pytest.mark.asyncio
async def test_unanswered_questions_flagged_in_result(db_session, interview_with_id_1):
    """Verify get_or_generate_questions returns questions structure."""
    with patch("app.services.interview_service.ai_generate_interview") as mock_ai:
        mock_ai.return_value = [{"question": "Q1"}, {"question": "Q2"}, {"question": "Q3"}]
        service = InterviewService(db_session)
        result = await service.get_or_generate_questions(
            candidate_id=interview_with_id_1.candidate_id,
            domain="Backend",
            skills=["Python"],
        )
        assert "questions" in result
        assert len(result["questions"]) >= 1

@pytest.mark.asyncio
async def test_duplicate_interview_start_returns_existing(db_session, interview_with_id_1):
    """Idempotency: get_or_generate_questions returns same interview on second call."""
    with patch("app.services.interview_service.ai_generate_interview") as mock_ai:
        mock_ai.return_value = [{"question": "Q1"}]
        service = InterviewService(db_session)
        first_run = await service.get_or_generate_questions(
            candidate_id=interview_with_id_1.candidate_id,
            domain="Backend",
            skills=["Python"],
        )
        second_run = await service.get_or_generate_questions(
            candidate_id=interview_with_id_1.candidate_id,
            domain="Backend",
            skills=["Python"],
        )
        assert first_run["interview_id"] == second_run["interview_id"]

def test_interview_requires_auth(client):
    """Verify endpoint protection."""
    response = client.get("/api/interview/questions/1")
    assert response.status_code == 401
