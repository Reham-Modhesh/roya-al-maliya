# Ro'ya Al-Maliya (رؤية المالية)

AI-powered financial digital twin platform. Users simulate financial decisions (home purchase, loans, investments, etc.) and see their projected future impact before acting. Targets Saudi Arabian users, with Arabic/English support.

## Stack

- **Backend**: Python + FastAPI, running on port `8002` (`python main.py`)
- **Frontend**: React 19 + Vite + Tailwind CSS, running on port `5000` (`cd frontend && npm run dev`)
- **Database**: SQLite via SQLAlchemy (`roya_al_maliya.db`)
- **ML Models**: scikit-learn (credit risk, KMeans clustering), XGBoost (credit classifier), pre-trained `.pkl` files loaded at startup

## How to run

Two workflows are configured and should both be started:

1. **Backend API** — `python main.py` (port 8002)
2. **Start application** — `cd frontend && npm run dev` (port 5000)

The frontend dev server proxies `/api/*` requests to the backend at `http://127.0.0.1:8002`.

## Architecture

- `main.py` — FastAPI app; onboarding, simulations, auth, admin endpoints
- `database.py` / `models.py` — SQLAlchemy setup and ORM models (UserProfile, Expense, Simulation)
- `financial_digital_twin.py` — Core financial projection engine
- `scenario_comparison_engine.py` — Side-by-side scenario comparison logic
- `credit_risk_adapter.py` — XGBoost credit risk adapter
- `investment_suitability_engine.py` — Investment suitability scoring
- `frontend/src/` — React pages and components

## Known gaps

- Expense categorization model (`train_expense_categorizer.py` exists but the trained `.pkl` is missing — that feature is degraded)
- Auth uses bcrypt via `passlib`; first registered user becomes admin

## User preferences

- Keep existing project structure and stack
- Arabic/English bilingual support is intentional
