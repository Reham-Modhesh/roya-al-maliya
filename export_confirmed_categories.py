"""
export_confirmed_categories.py
================================
Export user-confirmed expense categorizations from the application
database to a CSV file that the training pipeline can consume.

Usage:
    python export_confirmed_categories.py

Output:
    user_confirmed_categories.csv  (in the same directory)

After running this script, retrain the model with:
    python train_expense_categorizer.py
"""

import os
import csv

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from models import Expense


# ------------------------------------------------------------------
# Database connection
# ------------------------------------------------------------------

DATABASE_URL = os.environ.get("DATABASE_URL", "")

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL environment variable is not set. "
        "Make sure the Replit PostgreSQL database is provisioned."
    )

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ------------------------------------------------------------------
# Export
# ------------------------------------------------------------------

OUTPUT_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "user_confirmed_categories.csv",
)


def export_confirmed_categories():
    db = SessionLocal()

    try:
        confirmed_expenses = (
            db.query(Expense)
            .filter(Expense.confirmed_category.isnot(None))
            .filter(Expense.confirmed_category != "")
            .all()
        )

        if not confirmed_expenses:
            print(
                "[INFO] No confirmed categorizations found in the database.\n"
                "       Have users confirm categories via the app first, "
                "then re-run this script."
            )
            return

        rows_written = 0

        with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(
                ["Transaction Description", "Category"]
            )

            for expense in confirmed_expenses:
                writer.writerow(
                    [
                        expense.description,
                        expense.confirmed_category,
                    ]
                )
                rows_written += 1

        print(
            f"[SUCCESS] Exported {rows_written} confirmed categorization(s) "
            f"to:\n         {OUTPUT_FILE}"
        )
        print(
            "\nNow retrain the model with:\n"
            "    python train_expense_categorizer.py"
        )

    finally:
        db.close()


if __name__ == "__main__":
    export_confirmed_categories()
