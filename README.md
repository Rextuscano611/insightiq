# InsightIQ — AI-Powered Insurance CRM Assistant

An internal AI tool for insurance company employees to retrieve 
customer data through natural language conversation.

## What it does
Instead of manually querying databases, agents simply enter a 
customer's email and ask questions in plain English like:
- "Is this customer's premium overdue?"
- "What policies does this customer hold?"
- "What investments does this customer have?"

## Tech Stack
- Frontend: React.js + React Router
- Backend: FastAPI (Python)
- AI: Google Gemini API
- Data: Mock JSON (simulating CRM database)

## Features
- Employee login with authentication
- Customer lookup by email
- AI-powered chat interface
- Customer profile panel with policy and investment details
- Premium status badges (paid/overdue)
- Multi-turn conversation memory
- Suggested questions for quick access

## Demo Customers
- priya.mehta@gmail.com 
- arjun.desai@gmail.com 
- sneha.kulkarni@gmail.com 

## Setup Instructions

### Backend
```bash
cd backend
pip install fastapi uvicorn google-generativeai python-dotenv
```
Create a `.env` file in the backend folder:
GEMINI_API_KEY=your_key_here
Run:
```bash
uvicorn main:app --reload
```

### Frontend
```bash
npm install
npm run dev
```

## Future Roadmap
- PostgreSQL database integration
- RAG pipeline with ChromaDB
- Role-based access control
- PDF policy summarizer
- ML-based policy recommendation engine
- Cloud deployment (Vercel + Render)