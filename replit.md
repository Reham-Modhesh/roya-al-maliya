# Ro'ya Al-Maliya — Financial Digital Twin

An AI-powered personal finance app that simulates your financial future using machine learning and Digital Twin technology.

## Stack

- **Backend**: Python 3.12 + FastAPI, served by Uvicorn on port 8002
- **Frontend**: React 19 + Vite + Tailwind CSS, served on port 5000
- **Database**: SQLite (`roya_al_maliya.db`) via SQLAlchemy
- **ML Models**: scikit-learn, XGBoost (pre-trained `.pkl` files included)

## Features

- Credit risk scoring & classification
- Investment suitability analysis
- AI expense categorization
- Loan simulation & scenario comparison
- Financial digital twin profiling

## How to Run

Two workflows run in parallel:

1. **Backend API** — `python main.py` (port 8002, console output)
2. **Start application** — `cd frontend && npm run dev` (port 5000, webview)

The Vite dev server proxies all `/api` requests to the FastAPI backend, so the preview pane (port 5000) shows the full app.

## Notes

- The ML models were trained with scikit-learn 1.7.2; version mismatch warnings on startup are non-fatal.
- The expense categorization model (`Expense Categorization Model`) is missing — that feature will be degraded until the model is retrained.
- No external secrets or API keys are required to run the app.

## User Preferences

(none yet)
