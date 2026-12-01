"""
Conversational database updates for InsightIQ.

Design rules:
  1. The LLM never writes SQL. It only picks ONE action from a fixed menu and
     fills in parameters. All SQL lives in this file and is parameterized.
  2. Every change is validated against whitelists before it is proposed.
  3. Nothing is written until the agent explicitly confirms.
  4. Every applied change is recorded in the audit_log table.
"""
import json
import re
import time
import uuid
from datetime import datetime

from google.genai import types

from database import get_connection, get_customer_by_email

PENDING_TTL_SECONDS = 300  # a proposed change expires after 5 minutes
_pending = {}  # token -> proposed change waiting for confirmation

# Only words like these can possibly mean "change something".
# Used to skip the extra LLM call for ordinary questions.
UPDATE_HINT = re.compile(
    r"\b(change|update|set|mark|add|record|log|edit|modify|correct|replace)\b",
    re.IGNORECASE,
)

PREMIUM_STATUSES = {"paid": "Paid", "overdue": "Overdue"}
CLAIM_STATUSES = {
    "pending": "Pending",
    "under review": "Under Review",
    "settled": "Settled",
    "rejected": "Rejected",
}
PAYMENT_MODES = {
    "upi": "UPI",
    "net banking": "Net Banking",
    "cheque": "Cheque",
    "cash": "Cash",
    "card": "Card",
}
KNOWN_ACTIONS = {
    "update_premium_status",
    "update_phone",
    "update_claim_status",
    "add_payment",
}

SUPPORTED_TEXT = (
    "premium status (Paid/Overdue), phone number, claim status, "
    "and recording a new payment"
)


# ── helpers ────────────────────────────────────────────────────────────────

def _inr(amount):
    """Format a number with Indian digit grouping, e.g. 1500000 -> ₹15,00,000"""
    s = str(int(amount))
    if len(s) <= 3:
        return "₹" + s
    head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2:
        parts.insert(0, head[-2:])
        head = head[:-2]
    if head:
        parts.insert(0, head)
    return "₹" + ",".join(parts + [tail])


def _today():
    now = datetime.now()
    return f"{now:%B} {now.day}, {now.year}"


def _fail(message):
    return {"ok": False, "message": message}


def _purge_expired():
    now = time.time()
    for token in [t for t, e in _pending.items() if e["expires"] < now]:
        del _pending[token]


# ── step 1: understand what the agent wants ────────────────────────────────

def _extract_intent(client, question, customer):
    policy_ids = [p["policy_id"] for p in customer["policies"]]
    claim_ids = [c["claim_id"] for c in customer["claims"]]

    prompt = f"""You convert an insurance agent's chat message into a structured database action.

Loaded customer: {customer["name"]}
Policy IDs: {policy_ids}
Claim IDs: {claim_ids}

Supported actions:
- "update_premium_status": params {{"value": "Paid" or "Overdue"}}
- "update_phone": params {{"value": "<new phone number>"}}
- "update_claim_status": params {{"claim_id": "<one of the claim IDs, or null>", "value": "Pending" | "Under Review" | "Settled" | "Rejected"}}
- "add_payment": params {{"policy_id": "<one of the policy IDs, or null>", "amount": <number in rupees>, "payment_mode": "UPI" | "Net Banking" | "Cheque" | "Cash" | "Card" | null}}
- "wrong_customer": the message is about a different person than the loaded customer
- "unsupported_change": the agent wants to change or add data, but it is not one of the supported actions above
- "none": the message is a question, or anything that does not ask to change data

Return ONLY JSON in this shape: {{"action": "<one of the above>", "params": {{...}}}}

Agent message: {question}"""

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0,
        ),
    )
    return json.loads(response.text)


# ── step 2: validate against whitelists ────────────────────────────────────

def _validate(action, params, customer):
    name = customer["name"]
    first = name.split()[0]

    if action == "update_premium_status":
        value = PREMIUM_STATUSES.get(str(params.get("value", "")).strip().lower())
        if not value:
            return _fail("Premium status can only be set to Paid or Overdue.")
        old = customer["premium_status"]
        if value == old:
            return _fail(f"{first}'s premium status is already {value}, so no change is needed.")
        return {
            "ok": True,
            "params": {"value": value},
            "summary": f"Change {name}'s premium status from {old} to {value}.",
        }

    if action == "update_phone":
        value = str(params.get("value", "")).strip()
        digits = re.sub(r"\D", "", value)
        if not re.fullmatch(r"\+?[\d\s\-]+", value) or not (10 <= len(digits) <= 13):
            return _fail("That doesn't look like a valid phone number. Please give it with at least 10 digits.")
        if value == customer["phone"]:
            return _fail(f"{first}'s phone number is already {value}.")
        return {
            "ok": True,
            "params": {"value": value},
            "summary": f"Change {name}'s phone number from {customer['phone']} to {value}.",
        }

    if action == "update_claim_status":
        claims = customer["claims"]
        if not claims:
            return _fail(f"{first} has no claims on record, so there is nothing to update.")
        value = CLAIM_STATUSES.get(str(params.get("value", "")).strip().lower())
        if not value:
            return _fail("Claim status can only be Pending, Under Review, Settled or Rejected.")
        claim_id = params.get("claim_id")
        match = next((c for c in claims if c["claim_id"] == claim_id), None)
        if not match:
            if len(claims) == 1:
                match = claims[0]
            else:
                ids = ", ".join(f"{c['claim_id']} ({c['claim_type']})" for c in claims)
                return _fail(f"Which claim do you mean? {first} has: {ids}.")
        if match["claim_status"] == value:
            return _fail(f"Claim {match['claim_id']} is already {value}.")
        return {
            "ok": True,
            "params": {"claim_id": match["claim_id"], "value": value},
            "summary": (
                f"Change claim {match['claim_id']} ({match['claim_type']}) "
                f"from {match['claim_status']} to {value}."
            ),
        }

    if action == "add_payment":
        try:
            amount = int(float(params.get("amount")))
        except (TypeError, ValueError):
            return _fail("What amount was paid? Please include the rupee amount.")
        if not (1 <= amount <= 10_000_000):
            return _fail("That amount looks out of range. Please check it and try again.")
        mode = PAYMENT_MODES.get(str(params.get("payment_mode") or "").strip().lower())
        if not mode:
            return _fail("How was it paid? Please say UPI, Net Banking, Cheque, Cash or Card.")
        policies = customer["policies"]
        if not policies:
            return _fail(f"{first} has no policies to record a payment against.")
        policy_id = params.get("policy_id")
        match = next((p for p in policies if p["policy_id"] == policy_id), None)
        if not match:
            if len(policies) == 1:
                match = policies[0]
            else:
                ids = ", ".join(f"{p['policy_id']} ({p['name']})" for p in policies)
                return _fail(f"Which policy is this payment for? {first} has: {ids}.")
        date_str = _today()
        return {
            "ok": True,
            "params": {
                "policy_id": match["policy_id"],
                "amount": amount,
                "payment_mode": mode,
                "date": date_str,
            },
            "summary": (
                f"Record a payment of {_inr(amount)} via {mode} for {match['name']} "
                f"({match['policy_id']}) dated {date_str}, and set it as {first}'s last payment. "
                f"Premium status will not change."
            ),
        }

    return _fail("That change isn't supported.")


# ── public API used by main.py ─────────────────────────────────────────────

def try_propose_update(client, question, customer, agent):
    """
    Returns None if the message is not an update request (normal chat continues),
    {"type": "error", "message": ...} if it is one but cannot be done as asked,
    or {"type": "confirm", "token": ..., "summary": ...} if a change is ready
    and waiting for the agent's confirmation.
    """
    if not UPDATE_HINT.search(question):
        return None

    try:
        intent = _extract_intent(client, question, customer)
    except Exception as e:
        print(f"Intent extraction failed: {e}")
        return {
            "type": "error",
            "message": "I couldn't process that request right now. Please try again in a moment.",
        }

    action = intent.get("action", "none")
    params = intent.get("params") or {}

    if action == "wrong_customer":
        return {
            "type": "error",
            "message": (
                f"{customer['name']} is the customer currently loaded. "
                f"Search for the other customer first, then make the change."
            ),
        }
    if action == "unsupported_change":
        return {
            "type": "error",
            "message": f"I can currently update: {SUPPORTED_TEXT}. That change isn't one of them.",
        }
    if action not in KNOWN_ACTIONS:
        return None  # "none" or anything unexpected -> treat as a normal question

    checked = _validate(action, params, customer)
    if not checked["ok"]:
        return {"type": "error", "message": checked["message"]}

    _purge_expired()
    token = uuid.uuid4().hex
    _pending[token] = {
        "email": customer["email"],
        "agent": agent or "Agent",
        "action": action,
        "params": checked["params"],
        "summary": checked["summary"],
        "expires": time.time() + PENDING_TTL_SECONDS,
    }
    return {"type": "confirm", "token": token, "summary": checked["summary"]}


def confirm_action(token):
    """Apply a previously proposed change. A token works exactly once."""
    entry = _pending.pop(token, None)
    if not entry:
        return {"type": "error", "message": "This request has expired or was already processed."}
    if entry["expires"] < time.time():
        return {"type": "error", "message": "This request expired. Please ask again."}

    try:
        _apply(entry)
    except Exception as e:
        print(f"Update failed: {e}")
        return {"type": "error", "message": "The update failed and nothing was changed."}

    customer = get_customer_by_email(entry["email"])
    return {
        "type": "done",
        "message": f"Done. {entry['summary']}",
        "customer": customer,
    }


# ── step 3: write to the database (change + audit entry, one transaction) ──

def _apply(entry):
    email, action, p = entry["email"], entry["action"], entry["params"]
    conn = get_connection()
    try:
        cur = conn.cursor()

        if action == "update_premium_status":
            old = cur.execute("SELECT premium_status FROM customers WHERE email = ?", (email,)).fetchone()[0]
            cur.execute("UPDATE customers SET premium_status = ? WHERE email = ?", (p["value"], email))
            field, old_value, new_value = "customers.premium_status", old, p["value"]

        elif action == "update_phone":
            old = cur.execute("SELECT phone FROM customers WHERE email = ?", (email,)).fetchone()[0]
            cur.execute("UPDATE customers SET phone = ? WHERE email = ?", (p["value"], email))
            field, old_value, new_value = "customers.phone", old, p["value"]

        elif action == "update_claim_status":
            row = cur.execute(
                "SELECT claim_status FROM claims WHERE customer_email = ? AND claim_id = ?",
                (email, p["claim_id"]),
            ).fetchone()
            if not row:
                raise ValueError("claim not found")
            cur.execute(
                "UPDATE claims SET claim_status = ? WHERE customer_email = ? AND claim_id = ?",
                (p["value"], email, p["claim_id"]),
            )
            field, old_value, new_value = f"claims.claim_status ({p['claim_id']})", row[0], p["value"]

        elif action == "add_payment":
            year = p["date"].split(",")[-1].strip()
            count = cur.execute(
                "SELECT COUNT(*) FROM payment_history WHERE payment_id LIKE ?",
                (f"PAY-{year}-%",),
            ).fetchone()[0]
            payment_id = f"PAY-{year}-{count + 1:03d}"
            cur.execute(
                "INSERT INTO payment_history "
                "(customer_email, payment_id, amount, payment_date, payment_mode, status, policy_id) "
                "VALUES (?, ?, ?, ?, ?, 'Success', ?)",
                (email, payment_id, _inr(p["amount"]), p["date"], p["payment_mode"], p["policy_id"]),
            )
            cur.execute(
                "UPDATE customers SET last_payment = ? WHERE email = ?",
                (f"{p['date']} via {p['payment_mode']}", email),
            )
            field = "payment_history + customers.last_payment"
            old_value = ""
            new_value = f"{payment_id}: {_inr(p['amount'])} via {p['payment_mode']} on {p['date']} ({p['policy_id']})"

        else:
            raise ValueError("unknown action")

        cur.execute(
            "INSERT INTO audit_log (timestamp, agent, customer_email, action, field, old_value, new_value) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                entry["agent"],
                email,
                action,
                field,
                old_value,
                new_value,
            ),
        )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
