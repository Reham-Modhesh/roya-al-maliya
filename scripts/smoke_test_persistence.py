#!/usr/bin/env python3
"""
Persistence Smoke Test
======================
Verifies that user data, expenses, and simulation history survive an
app restart / redeploy by writing records, disposing the database
connection pool (simulating a restart), reconnecting, and confirming
every record is still retrievable.

Usage
-----
    python scripts/smoke_test_persistence.py

Exit codes
----------
    0  – all checks passed
    1  – one or more checks failed (details printed to stdout)

Requirements
------------
    DATABASE_URL must be set in the environment (same as the app).
"""

import json
import os
import sys

# Allow running from the repo root or from scripts/
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from datetime import datetime

from sqlalchemy import text

from database import engine, SessionLocal
from models import Base, Expense, Simulation, UserProfile

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

PASS = "\033[92m[PASS]\033[0m"
FAIL = "\033[91m[FAIL]\033[0m"
INFO = "\033[94m[INFO]\033[0m"

failures: list[str] = []


def check(label: str, condition: bool, detail: str = "") -> None:
    if condition:
        print(f"{PASS} {label}")
    else:
        msg = f"{label}" + (f" — {detail}" if detail else "")
        print(f"{FAIL} {msg}")
        failures.append(msg)


# ---------------------------------------------------------------------------
# Phase 1 – ensure schema exists and all migrations are applied
# ---------------------------------------------------------------------------

print(f"\n{INFO} Creating tables if they don't exist …")
Base.metadata.create_all(bind=engine)

# Mirror exactly what the app does on startup: add any columns that may be
# missing from an older schema (idempotent — errors are silently ignored).
print(f"{INFO} Running incremental column migrations …")
with engine.connect() as _conn:
    for _table, _col, _definition in [
        ("user_profiles", "email",              "VARCHAR"),
        ("user_profiles", "password_hash",      "VARCHAR"),
        ("user_profiles", "role",               "VARCHAR DEFAULT 'user'"),
        ("expenses",      "confirmed_category", "VARCHAR"),
    ]:
        try:
            _conn.execute(text(f"ALTER TABLE {_table} ADD COLUMN {_col} {_definition}"))
            _conn.commit()
            print(f"{INFO}   Added column: {_table}.{_col}")
        except Exception:
            _conn.rollback()  # column already exists — no-op


# ---------------------------------------------------------------------------
# Phase 2 – write test records
# ---------------------------------------------------------------------------

print(f"{INFO} Writing test records …")

TEST_EMAIL = f"smoke_test_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}@internal.test"

db = SessionLocal()
try:
    # -- User ----------------------------------------------------------------
    user = UserProfile(
        name="Smoke Test User",
        age=30,
        annual_income=60000.0,
        total_debt=10000.0,
        education_level="Bachelor's",
        location="Test City",
        current_savings=5000.0,
        monthly_debt_payments=300.0,
        credit_score=700,
        email=TEST_EMAIL,
        password_hash="smoke_test_hash",
        role="user",
        financial_health_score=72.5,
        default_probability=0.05,
        credit_bracket="Good",
    )
    db.add(user)
    db.flush()  # get the auto-generated id before committing
    user_id: int = user.id

    # -- Expense -------------------------------------------------------------
    expense = Expense(
        user_id=user_id,
        description="Smoke test grocery run",
        amount=120.50,
        category="Food",
        confidence=0.95,
    )
    db.add(expense)
    db.flush()
    expense_id: int = expense.id

    # -- Simulation ----------------------------------------------------------
    result_payload = {"risk": "Low", "verdict": "Approved", "smoke": True}
    form_payload = {"amount": 5000, "term": 12}

    simulation = Simulation(
        user_id=user_id,
        sim_type="Loan",
        risk_level="Low",
        result_json=json.dumps(result_payload),
        form_json=json.dumps(form_payload),
    )
    db.add(simulation)
    db.flush()
    simulation_id: int = simulation.id

    db.commit()
    print(
        f"{INFO} Wrote user_id={user_id}, expense_id={expense_id}, "
        f"simulation_id={simulation_id}"
    )

finally:
    db.close()


# ---------------------------------------------------------------------------
# Phase 3 – simulate a restart by disposing the connection pool
# ---------------------------------------------------------------------------

print(f"{INFO} Disposing connection pool (simulating server restart) …")
engine.dispose()
print(f"{INFO} Pool disposed. Reconnecting …")


# ---------------------------------------------------------------------------
# Phase 4 – verify records are still retrievable after reconnection
# ---------------------------------------------------------------------------

print(f"{INFO} Verifying persistence …\n")

db2 = SessionLocal()
try:
    # -- User ----------------------------------------------------------------
    fetched_user = db2.query(UserProfile).filter(UserProfile.id == user_id).first()
    check(
        f"UserProfile id={user_id} exists after reconnect",
        fetched_user is not None,
        "record not found",
    )
    if fetched_user:
        check(
            "UserProfile.email matches",
            fetched_user.email == TEST_EMAIL,
            f"got {fetched_user.email!r}",
        )
        check(
            "UserProfile.financial_health_score matches",
            fetched_user.financial_health_score == 72.5,
            f"got {fetched_user.financial_health_score!r}",
        )
        check(
            "UserProfile.credit_bracket matches",
            fetched_user.credit_bracket == "Good",
            f"got {fetched_user.credit_bracket!r}",
        )

    # -- Expense -------------------------------------------------------------
    fetched_expense = db2.query(Expense).filter(Expense.id == expense_id).first()
    check(
        f"Expense id={expense_id} exists after reconnect",
        fetched_expense is not None,
        "record not found",
    )
    if fetched_expense:
        check(
            "Expense.amount matches",
            fetched_expense.amount == 120.50,
            f"got {fetched_expense.amount!r}",
        )
        check(
            "Expense.user_id is linked correctly",
            fetched_expense.user_id == user_id,
            f"got {fetched_expense.user_id!r}",
        )

    # -- Simulation ----------------------------------------------------------
    fetched_sim = db2.query(Simulation).filter(Simulation.id == simulation_id).first()
    check(
        f"Simulation id={simulation_id} exists after reconnect",
        fetched_sim is not None,
        "record not found",
    )
    if fetched_sim:
        check(
            "Simulation.sim_type matches",
            fetched_sim.sim_type == "Loan",
            f"got {fetched_sim.sim_type!r}",
        )
        parsed = json.loads(fetched_sim.result_json)
        check(
            "Simulation.result_json round-trips correctly",
            parsed == result_payload,
            f"got {parsed!r}",
        )
        check(
            "Simulation.user_id is linked correctly",
            fetched_sim.user_id == user_id,
            f"got {fetched_sim.user_id!r}",
        )

    # -- Raw SQL connectivity check ------------------------------------------
    raw_count = db2.execute(
        text("SELECT COUNT(*) FROM user_profiles WHERE id = :uid"),
        {"uid": user_id},
    ).scalar()
    check(
        "Raw SQL query returns the same user",
        raw_count == 1,
        f"COUNT returned {raw_count}",
    )

finally:
    db2.close()


# ---------------------------------------------------------------------------
# Phase 5 – clean up test data
# ---------------------------------------------------------------------------

print(f"\n{INFO} Cleaning up test records …")
db3 = SessionLocal()
try:
    db3.query(Simulation).filter(Simulation.id == simulation_id).delete()
    db3.query(Expense).filter(Expense.id == expense_id).delete()
    db3.query(UserProfile).filter(UserProfile.id == user_id).delete()
    db3.commit()
    print(f"{INFO} Test records removed.")
finally:
    db3.close()


# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------

print()
if failures:
    print(f"\033[91mSMOKE TEST FAILED\033[0m — {len(failures)} check(s) failed:")
    for f in failures:
        print(f"  • {f}")
    sys.exit(1)
else:
    print(
        "\033[92mSMOKE TEST PASSED\033[0m — "
        "all records survived the simulated restart. "
        "Data persistence is confirmed. ✓"
    )
    sys.exit(0)
