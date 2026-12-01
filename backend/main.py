from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from dotenv import load_dotenv
from database import init_db, get_customer_by_email
from rag import load_documents, search_documents, is_document_question
from actions import try_propose_update, confirm_action
import json
import os
import fitz  # PyMuPDF

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Initialize database and RAG on startup
print("Initializing InsightIQ...")
init_db()
load_documents()
print("InsightIQ ready!")


class LookupRequest(BaseModel):
    email: str


class ChatRequest(BaseModel):
    email: str
    question: str
    history: list = []
    agent: str = "Agent"


class ConfirmRequest(BaseModel):
    token: str


@app.get("/")
def root():
    return {"status": "InsightIQ backend is running with RAG"}


@app.post("/lookup")
def lookup_customer(req: LookupRequest):
    email = req.email.strip().lower()
    customer = get_customer_by_email(email)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@app.post("/chat")
def chat(req: ChatRequest):
    email = req.email.strip().lower()
    customer = get_customer_by_email(email)

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Is the agent asking to CHANGE data? If so, propose it and wait for confirmation.
    proposal = try_propose_update(client, req.question, customer, req.agent)
    if proposal:
        if proposal["type"] == "confirm":
            return {
                "answer": f"I can do that. {proposal['summary']} Please confirm to apply this change.",
                "rag_used": False,
                "pending_action": {
                    "token": proposal["token"],
                    "summary": proposal["summary"],
                },
            }
        return {"answer": proposal["message"], "rag_used": False}

    customer_json = json.dumps(customer, indent=2)

    history_text = ""
    if req.history:
        for msg in req.history[-6:]:
            role = "Agent" if msg["role"] == "user" else "InsightIQ"
            history_text += f"{role}: {msg['content']}\n"

    document_context = ""
    if is_document_question(req.question):
        document_context = search_documents(req.question)
        print(f"RAG triggered for: {req.question}")
    else:
        print(f"Direct DB answer for: {req.question}")

    if document_context:
        prompt = f"""You are InsightIQ, an AI-powered internal CRM assistant for an insurance company.
You help agents retrieve and understand customer information accurately.

CUSTOMER DATA FROM DATABASE:
{customer_json}

RELEVANT POLICY DOCUMENT INFORMATION:
{document_context}

PREVIOUS CONVERSATION:
{history_text}

AGENT QUESTION: {req.question}

Instructions:
- Answer using BOTH the customer data and policy document information above
- Be specific — mention exact values from customer data where relevant
- Always refer to the customer by their first name
- Format currency as Rs X Lakhs or Rs X,XXX
- If premium is overdue mention it and suggest follow up
- Keep answer professional and clear in 3-5 sentences
- Do not make up information not present in the data above
"""
    else:
        prompt = f"""You are InsightIQ, an AI-powered internal CRM assistant for an insurance company.
You help agents retrieve and understand customer information accurately.

CUSTOMER DATA FROM DATABASE:
{customer_json}

PREVIOUS CONVERSATION:
{history_text}

AGENT QUESTION: {req.question}

Instructions:
- Answer directly using the customer data above
- Be specific — mention exact values, dates, and amounts
- Always refer to the customer by their first name
- Format currency as Rs X Lakhs or Rs X,XXX
- If premium is overdue mention it and suggest follow up
- Keep answer professional and clear in 2-4 sentences
- Do not make up information not present in the data above
"""

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt
    )

    return {
        "answer": response.text,
        "rag_used": bool(document_context)
    }


@app.post("/chat/confirm")
def chat_confirm(req: ConfirmRequest):
    result = confirm_action(req.token)
    if result["type"] == "error":
        raise HTTPException(status_code=400, detail=result["message"])
    return {"answer": result["message"], "customer": result["customer"]}


@app.post("/summarize")
async def summarize_pdf(file: UploadFile = File(...)):
    # Validate file type
    if not file.filename.endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    # Read uploaded PDF bytes
    pdf_bytes = await file.read()

    # Check file size — max 10MB
    if len(pdf_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File too large. Maximum size is 10MB"
        )

    # Extract text from PDF using PyMuPDF
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        extracted_text = ""
        for page in doc:
            extracted_text += page.get_text()
        doc.close()
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail="Could not read PDF file. Please make sure it is a valid PDF."
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail="PDF appears to be empty or contains only images. Please upload a text-based PDF."
        )

    # Limit text to avoid token limit — take first 8000 characters
    extracted_text = extracted_text[:8000]

    # Build summarization prompt
    prompt = f"""You are an expert insurance document analyst at InsightIQ.
An agent has uploaded a policy document for analysis.
Read the following insurance policy document text carefully and provide a structured summary.

DOCUMENT TEXT:
{extracted_text}

Provide a clear structured summary with these exact sections:

POLICY OVERVIEW:
(2-3 sentences describing what this policy is and who it is for)

KEY BENEFITS:
(List the main benefits and coverage points)

WHAT IS NOT COVERED (EXCLUSIONS):
(List the main exclusions clearly)

CLAIM PROCESS:
(How to file a claim — steps involved)

PREMIUM AND PAYMENT:
(Premium details, payment frequency, grace period if mentioned)

TAX BENEFITS:
(Any tax deductions or exemptions mentioned)

IMPORTANT TERMS:
(Any important conditions, waiting periods, or terms agents should know)

Keep each section concise and in plain simple English that any agent can understand.
Avoid insurance jargon where possible.
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        summary = response.text
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail="AI summarization failed. Please try again."
        )

    return {
        "filename": file.filename,
        "pages": len(fitz.open(stream=pdf_bytes, filetype="pdf")),
        "summary": summary
    }