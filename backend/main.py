from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from dotenv import load_dotenv
import json
import os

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

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "customers.json")

def load_customers():
    with open(DATA_PATH, "r") as f:
        return json.load(f)


class LookupRequest(BaseModel):
    email: str


class ChatRequest(BaseModel):
    email: str
    question: str
    history: list = []


@app.get("/")
def root():
    return {"status": "InsightIQ backend is running"}


@app.post("/lookup")
def lookup_customer(req: LookupRequest):
    customers = load_customers()
    email = req.email.strip().lower()
    if email not in customers:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customers[email]


@app.post("/chat")
def chat(req: ChatRequest):
    customers = load_customers()
    email = req.email.strip().lower()

    if email not in customers:
        raise HTTPException(status_code=404, detail="Customer not found")

    customer = customers[email]
    customer_json = json.dumps(customer, indent=2)

    history_text = ""
    if req.history:
        for msg in req.history[-6:]:
            role = "Agent" if msg["role"] == "user" else "InsightIQ"
            history_text += f"{role}: {msg['content']}\n"

    prompt = f"""You are InsightIQ, an AI-powered internal CRM assistant for an insurance company.
You help company agents and managers quickly retrieve and understand customer information.

You have access to the following customer's complete data:
{customer_json}

Previous conversation:
{history_text}

Agent's question: {req.question}

Instructions:
- Answer clearly and professionally in 2-4 sentences
- Use the customer data above to answer accurately
- Always refer to the customer by their first name
- Format currency values properly (e.g. Rs 50 Lakhs, Rs 14,200)
- If premium is overdue, mention it clearly and suggest a follow-up
- Do not make up any information not present in the data
- Keep the tone professional and helpful
"""

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt
    )

    return {"answer": response.text}