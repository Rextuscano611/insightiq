import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "insightiq.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            customer_id TEXT NOT NULL,
            name TEXT NOT NULL,
            age INTEGER,
            phone TEXT,
            city TEXT,
            joined TEXT,
            premium_status TEXT,
            last_payment TEXT,
            occupation TEXT,
            annual_income TEXT,
            marital_status TEXT,
            nominee_name TEXT,
            nominee_relation TEXT,
            risk_profile TEXT
        );

        CREATE TABLE IF NOT EXISTS policies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_email TEXT NOT NULL,
            policy_id TEXT,
            name TEXT,
            type TEXT,
            sum_assured TEXT,
            status TEXT,
            start_date TEXT,
            next_premium_due TEXT,
            premium_amount TEXT,
            policy_term TEXT,
            payment_frequency TEXT,
            maturity_date TEXT,
            coverage_details TEXT,
            FOREIGN KEY (customer_email) REFERENCES customers(email)
        );

        CREATE TABLE IF NOT EXISTS investments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_email TEXT NOT NULL,
            plan_id TEXT,
            name TEXT,
            type TEXT,
            invested_amount TEXT,
            current_value TEXT,
            maturity_date TEXT,
            status TEXT,
            fund_type TEXT,
            returns_percentage TEXT,
            lock_in_period TEXT,
            FOREIGN KEY (customer_email) REFERENCES customers(email)
        );

        CREATE TABLE IF NOT EXISTS claims (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_email TEXT NOT NULL,
            claim_id TEXT,
            claim_type TEXT,
            claim_amount TEXT,
            claim_date TEXT,
            claim_status TEXT,
            settlement_date TEXT,
            remarks TEXT,
            FOREIGN KEY (customer_email) REFERENCES customers(email)
        );

        CREATE TABLE IF NOT EXISTS payment_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_email TEXT NOT NULL,
            payment_id TEXT,
            amount TEXT,
            payment_date TEXT,
            payment_mode TEXT,
            status TEXT,
            policy_id TEXT,
            FOREIGN KEY (customer_email) REFERENCES customers(email)
        );

        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            agent TEXT,
            customer_email TEXT NOT NULL,
            action TEXT NOT NULL,
            field TEXT,
            old_value TEXT,
            new_value TEXT
        );
    """)

    cursor.execute("SELECT COUNT(*) FROM customers")
    count = cursor.fetchone()[0]

    if count == 0:

        # ── CUSTOMER 1 — Priya Mehta ──────────────────────────────
        cursor.execute("""
            INSERT INTO customers VALUES
            (NULL, 'priya.mehta@gmail.com', 'IIQ-2019-00101',
            'Priya Mehta', 34, '+91 98201 11234', 'Mumbai',
            'March 2019', 'Paid', 'February 10, 2026 via Net Banking',
            'Software Engineer', '₹12,00,000', 'Married',
            'Ramesh Mehta', 'Husband', 'Medium')
        """)

        cursor.execute("""
            INSERT INTO policies VALUES
            (NULL, 'priya.mehta@gmail.com', 'POL-TL-2019-001',
            'SecureLife Term Plan', 'Term Life Insurance',
            '₹75 Lakhs', 'Active', 'March 15, 2019',
            'March 15, 2026', '₹14,200/year',
            '20 years', 'Annual', 'March 2039',
            'Death benefit, Terminal illness, Accidental death rider')
        """)

        cursor.execute("""
            INSERT INTO policies VALUES
            (NULL, 'priya.mehta@gmail.com', 'POL-HL-2021-002',
            'HealthShield Plus', 'Health Insurance',
            '₹10 Lakhs', 'Active', 'June 1, 2021',
            'June 1, 2026', '₹8,500/year',
            '1 year renewable', 'Annual', 'June 2026',
            'Hospitalization, Day care procedures, Pre and post hospitalization, Ambulance charges')
        """)

        cursor.execute("""
            INSERT INTO investments VALUES
            (NULL, 'priya.mehta@gmail.com', 'INV-2020-001',
            'WealthGrow ULIP', 'Unit Linked Insurance Plan',
            '₹3,00,000', '₹4,12,500', 'March 2030', 'Active',
            'Balanced - Equity and Debt', '12.5%', '5 years')
        """)

        cursor.executemany("""
            INSERT INTO payment_history VALUES
            (NULL, 'priya.mehta@gmail.com', ?, ?, ?, ?, ?, ?)
        """, [
            ('PAY-2026-001', '₹14,200', 'February 10, 2026', 'Net Banking', 'Success', 'POL-TL-2019-001'),
            ('PAY-2025-001', '₹14,200', 'March 12, 2025', 'UPI', 'Success', 'POL-TL-2019-001'),
            ('PAY-2024-001', '₹14,200', 'March 10, 2024', 'Net Banking', 'Success', 'POL-TL-2019-001'),
            ('PAY-2023-001', '₹13,800', 'March 14, 2023', 'Net Banking', 'Success', 'POL-TL-2019-001'),
            ('PAY-2026-002', '₹8,500', 'February 10, 2026', 'Net Banking', 'Success', 'POL-HL-2021-002'),
            ('PAY-2025-002', '₹8,500', 'June 3, 2025', 'UPI', 'Success', 'POL-HL-2021-002'),
        ])

        cursor.execute("""
            INSERT INTO claims VALUES
            (NULL, 'priya.mehta@gmail.com', 'CLM-2023-001',
            'Health', '₹45,000', 'August 2023', 'Settled',
            'September 2023', 'Hospitalization for appendix surgery')
        """)

        # ── CUSTOMER 2 — Arjun Desai ─────────────────────────────
        cursor.execute("""
            INSERT INTO customers VALUES
            (NULL, 'arjun.desai@gmail.com', 'IIQ-2020-00245',
            'Arjun Desai', 45, '+91 97654 22345', 'Pune',
            'July 2020', 'Overdue', 'July 5, 2025 via UPI',
            'Business Owner', '₹25,00,000', 'Married',
            'Sunita Desai', 'Wife', 'High')
        """)

        cursor.execute("""
            INSERT INTO policies VALUES
            (NULL, 'arjun.desai@gmail.com', 'POL-TL-2020-003',
            'SecureLife Term Plan', 'Term Life Insurance',
            '₹1 Crore', 'Active', 'July 20, 2020',
            'July 20, 2025', '₹22,800/year',
            '25 years', 'Annual', 'July 2045',
            'Death benefit, Critical illness rider, Accidental death and disability rider')
        """)

        cursor.executemany("""
            INSERT INTO investments VALUES
            (NULL, 'arjun.desai@gmail.com', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, [
            ('INV-2020-002', 'RetireEasy Pension Plan', 'Pension Plan',
             '₹5,00,000', '₹6,85,000', 'July 2035', 'Active',
             'Debt', '8.2%', '10 years'),
            ('INV-2022-003', 'ChildFuture Savings Plan', 'Child Plan',
             '₹1,50,000', '₹1,78,000', 'June 2028', 'Active',
             'Equity', '10.5%', '3 years'),
        ])

        cursor.executemany("""
            INSERT INTO payment_history VALUES
            (NULL, 'arjun.desai@gmail.com', ?, ?, ?, ?, ?, ?)
        """, [
            ('PAY-2025-003', '₹22,800', 'July 5, 2025', 'UPI', 'Success', 'POL-TL-2020-003'),
            ('PAY-2024-002', '₹22,800', 'July 18, 2024', 'Net Banking', 'Success', 'POL-TL-2020-003'),
            ('PAY-2023-002', '₹22,800', 'July 20, 2023', 'Cheque', 'Success', 'POL-TL-2020-003'),
            ('PAY-2022-001', '₹21,500', 'July 22, 2022', 'Net Banking', 'Success', 'POL-TL-2020-003'),
        ])

        cursor.executemany("""
            INSERT INTO claims VALUES
            (NULL, 'arjun.desai@gmail.com', ?, ?, ?, ?, ?, ?, ?)
        """, [
            ('CLM-2022-001', 'Critical Illness', '₹2,00,000',
             'March 2022', 'Settled', 'April 2022', 'Diagnosed with kidney stones requiring surgery'),
            ('CLM-2024-001', 'Accidental', '₹75,000',
             'November 2024', 'Settled', 'December 2024', 'Road accident injury claim'),
        ])

        # ── CUSTOMER 3 — Sneha Kulkarni ──────────────────────────
        cursor.execute("""
            INSERT INTO customers VALUES
            (NULL, 'sneha.kulkarni@gmail.com', 'IIQ-2022-00389',
            'Sneha Kulkarni', 28, '+91 96321 33456', 'Nashik',
            'January 2022', 'Paid', 'January 3, 2026 via UPI',
            'Teacher', '₹5,50,000', 'Single',
            'Madhuri Kulkarni', 'Mother', 'Low')
        """)

        cursor.execute("""
            INSERT INTO policies VALUES
            (NULL, 'sneha.kulkarni@gmail.com', 'POL-TL-2022-004',
            'YoungShield Term Plan', 'Term Life Insurance',
            '₹50 Lakhs', 'Active', 'January 10, 2022',
            'January 10, 2027', '₹9,600/year',
            '30 years', 'Annual', 'January 2052',
            'Death benefit, Accidental death rider, Waiver of premium on disability')
        """)

        cursor.execute("""
            INSERT INTO investments VALUES
            (NULL, 'sneha.kulkarni@gmail.com', 'INV-2022-004',
            'SanchayPlus Guaranteed Plan', 'Guaranteed Return Plan',
            '₹2,00,000', '₹2,31,000', 'January 2032', 'Active',
            'Debt - Guaranteed', '7.5%', '5 years')
        """)

        cursor.executemany("""
            INSERT INTO payment_history VALUES
            (NULL, 'sneha.kulkarni@gmail.com', ?, ?, ?, ?, ?, ?)
        """, [
            ('PAY-2026-003', '₹9,600', 'January 3, 2026', 'UPI', 'Success', 'POL-TL-2022-004'),
            ('PAY-2025-004', '₹9,600', 'January 5, 2025', 'UPI', 'Success', 'POL-TL-2022-004'),
            ('PAY-2024-003', '₹9,600', 'January 8, 2024', 'UPI', 'Success', 'POL-TL-2022-004'),
            ('PAY-2023-003', '₹9,200', 'January 10, 2023', 'Net Banking', 'Success', 'POL-TL-2022-004'),
        ])

        # Sneha has no claims — good customer profile

    conn.commit()
    conn.close()
    print("Database initialized successfully with rich data")


def get_customer_by_email(email):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM customers WHERE email = ?", (email,))
    customer = cursor.fetchone()

    if not customer:
        conn.close()
        return None

    cursor.execute("SELECT * FROM policies WHERE customer_email = ?", (email,))
    policies = cursor.fetchall()

    cursor.execute("SELECT * FROM investments WHERE customer_email = ?", (email,))
    investments = cursor.fetchall()

    cursor.execute("SELECT * FROM claims WHERE customer_email = ?", (email,))
    claims = cursor.fetchall()

    cursor.execute("""
        SELECT * FROM payment_history
        WHERE customer_email = ?
        ORDER BY payment_date DESC
    """, (email,))
    payments = cursor.fetchall()

    conn.close()

    return {
        "customer_id": customer["customer_id"],
        "name": customer["name"],
        "age": customer["age"],
        "email": customer["email"],
        "phone": customer["phone"],
        "city": customer["city"],
        "joined": customer["joined"],
        "occupation": customer["occupation"],
        "annual_income": customer["annual_income"],
        "marital_status": customer["marital_status"],
        "nominee_name": customer["nominee_name"],
        "nominee_relation": customer["nominee_relation"],
        "risk_profile": customer["risk_profile"],
        "premium_status": customer["premium_status"],
        "last_payment": customer["last_payment"],
        "policies": [
            {
                "policy_id": p["policy_id"],
                "name": p["name"],
                "type": p["type"],
                "sum_assured": p["sum_assured"],
                "status": p["status"],
                "start_date": p["start_date"],
                "next_premium_due": p["next_premium_due"],
                "premium_amount": p["premium_amount"],
                "policy_term": p["policy_term"],
                "payment_frequency": p["payment_frequency"],
                "maturity_date": p["maturity_date"],
                "coverage_details": p["coverage_details"]
            } for p in policies
        ],
        "investments": [
            {
                "plan_id": inv["plan_id"],
                "name": inv["name"],
                "type": inv["type"],
                "invested_amount": inv["invested_amount"],
                "current_value": inv["current_value"],
                "maturity_date": inv["maturity_date"],
                "status": inv["status"],
                "fund_type": inv["fund_type"],
                "returns_percentage": inv["returns_percentage"],
                "lock_in_period": inv["lock_in_period"]
            } for inv in investments
        ],
        "claims": [
            {
                "claim_id": c["claim_id"],
                "claim_type": c["claim_type"],
                "claim_amount": c["claim_amount"],
                "claim_date": c["claim_date"],
                "claim_status": c["claim_status"],
                "settlement_date": c["settlement_date"],
                "remarks": c["remarks"]
            } for c in claims
        ],
        "payment_history": [
            {
                "payment_id": pay["payment_id"],
                "amount": pay["amount"],
                "payment_date": pay["payment_date"],
                "payment_mode": pay["payment_mode"],
                "status": pay["status"],
                "policy_id": pay["policy_id"]
            } for pay in payments
        ]
    }