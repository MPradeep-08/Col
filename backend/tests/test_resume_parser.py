import pytest
from unittest.mock import MagicMock, patch
from app.resume_parser import extract_text_from_pdf
import io

def test_valid_pdf_extracts_skills_correctly():
    """Mock PyPDF2 to simulate successful extraction."""
    with patch("PyPDF2.PdfReader") as mock_reader:
        mock_page = MagicMock()
        mock_page.extract_text.return_value = "Python, FastAPI, AWS expert"
        mock_reader.return_value.pages = [mock_page]
        
        text = extract_text_from_pdf(b"%PDF-1.4 dummy content")
        assert "Python" in text
        assert "FastAPI" in text

def test_corrupted_pdf_sets_status_to_parsing_failed():
    """Verify parser returns None on corruption which triggers status change in service."""
    with patch("PyPDF2.PdfReader") as mock_reader:
        from PyPDF2.errors import PdfReadError
        mock_reader.side_effect = PdfReadError("Corrupted")
        
        text = extract_text_from_pdf(b"not a pdf")
        assert text is None

def test_oversized_pdf_rejected_before_save(client, candidate_token):
    """Test router level check for file size (simulated)."""
    large_file = b"0" * (6 * 1024 * 1024)  # 6MB
    response = client.post(
        "/api/candidate/upload-resume",
        data={"job_id": 1},
        files={"resume": ("resume.pdf", large_file, "application/pdf")},
        headers={"Authorization": f"Bearer {candidate_token}"},
    )
    assert response.status_code == 413  # Content too large

def test_non_pdf_mime_type_rejected_with_400(client, candidate_token):
    """Verify strictly PDF uploads."""
    response = client.post(
        "/api/candidate/upload-resume",
        data={"job_id": 1},
        files={"resume": ("resume.exe", b"malware", "application/x-msdownload")},
        headers={"Authorization": f"Bearer {candidate_token}"},
    )
    assert response.status_code == 400

def test_path_traversal_filename_saved_as_uuid(client, candidate_token):
    """Verify filename sanitization."""
    target_file = "../../etc/passwd.pdf"
    response = client.post(
        "/api/candidate/upload-resume",
        data={"job_id": 1},
        files={"resume": (target_file, b"%PDF-1.4 ", "application/pdf")},
        headers={"Authorization": f"Bearer {candidate_token}"},
    )
    assert response.status_code == 200
    # The saved path should NOT contain the path traversal string
    assert "etc/passwd" not in response.json().get("file_url", "")

def test_parser_logs_full_stack_trace_on_error():
    """Verify error logging configuration."""
    with patch("app.resume_parser.logger.error") as mock_log:
        extract_text_from_pdf(None) # Causes TypeError
        assert mock_log.called
        # Check if exc_info=True was passed
        args, kwargs = mock_log.call_args
        assert kwargs.get("exc_info") is True
