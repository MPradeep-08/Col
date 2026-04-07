# AI-Based Virtual HR Management System (V2)

This is a production-ready, strictly structured AI HR system built identically to spec.

## Tech Stack
- **Backend:** Python 3.11, FastAPI, SQLAlchemy, SQLite3, PyPDF2, JWT, OpenAI (for LLM), Pydantic
- **Frontend:** React (Vite), Axios

## AI Capabilities
- **Resume Parsing & Domain Detection:** Dynamically reads uploaded PDFs to extract the exact domain and technical skills.
- **Dynamic Interviews:** Crafts specialized technical questions based strictly on the derived domain/skills.
- **Adaptive Scoring:** AI evaluates candidate answers on technical depth and outputs a 0-100 score + explainable report.
- **Context-Aware Chatbot:** The AI assistant knows who the employee is behind the scenes to answer questions accurately.
- **FALLBACK MODE INCLUDED**: Even if `AI_API_KEY` is not present, the system will gracefully utilize built-in dummy logic for complete application operability.

## Installation & Running

### 1. Backend Setup

Navigate to the `backend` folder:
```bash
cd backend
```

Create environment:
```bash
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate # Mac/Linux
```

Install requirements:
```bash
pip install -r requirements.txt
```

Set Environment Variables:
```bash
cp .env.example .env
```
(Populate `AI_API_KEY` in `.env` if you wish to use real AI).

Run Server:
```bash
uvicorn app.main:app --reload
```
Seed accounts will be auto-generated:
- `admin@hr.com` / `admin123`
- `hr@hr.com` / `hr123`
- `candidate@test.com` / `candidate123`

### 2. Frontend Setup

Navigate to the `frontend` folder:
```bash
cd frontend
npm install
npm run dev
```

The system will now be up and running seamlessly!
