import os
import re
import pickle
import joblib
import pandas as pd
import numpy as np
from contextlib import asynccontextmanager
from typing import Optional, Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Global dictionary to store pre-loaded ML models and metadata
models: Dict[str, Any] = {}

# BASE DIR for finding pickle files
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def get_pickle_path(filename: str) -> str:
    """Helper function to resolve absolute pickle file paths."""
    return os.path.join(BASE_DIR, filename)

# Helper functions for demographic encoding (copied/adapted from training scripts for safety and self-containment)
def clean_region_name(name: str) -> str:
    """Extracts English name from region string and standardizes hyphen spacing."""
    if not isinstance(name, str):
        return ""
    parts = [p.strip() for p in name.split('\n') if p.strip()]
    name_str = parts[1] if len(parts) >= 2 else parts[0]
    name_str = re.sub(r'\s*-\s*', '-', name_str)
    return name_str.strip()

def encode_education(edu: str) -> int:
    """Encodes education level to ordinal numeric mapping."""
    edu_lower = str(edu).lower()
    if 'bachelor' in edu_lower:
        return 1
    elif 'master' in edu_lower:
        return 2
    elif 'phd' in edu_lower or 'doctor' in edu_lower:
        return 3
    return 1

def get_seniority(title: str) -> int:
    """Decides numeric seniority level based on job title keywords."""
    if not isinstance(title, str):
        return 2
    title_lower = title.lower()
    if any(word in title_lower for word in ['director', 'vp', 'executive', 'head', 'chief', 'president']):
        return 4
    elif any(word in title_lower for word in ['senior', 'lead', 'manager', 'principal', 'sr']):
        return 3
    elif any(word in title_lower for word in ['junior', 'entry', 'coordinator', 'clerk', 'intern', 'assistant', 'jr']):
        return 1
    else:
        return 2


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager to handle model loading during server startup
    and clean resources during shutdown.
    """
    print("\n[STARTUP] Loading saved machine learning models...")

    # 1. Load Credit Classifier (representing the risk model)
    # We check for both risk_model.pkl and credit_risk_and_score_classifier.pkl to be extremely robust
    credit_filenames = ["risk_model.pkl", "credit_risk_and_score_classifier.pkl"]
    loaded_credit = False
    for filename in credit_filenames:
        credit_path = get_pickle_path(filename)
        if os.path.exists(credit_path):
            try:
                # XGBoost MultiOutputClassifier is usually serialized with joblib
                models["credit_classifier"] = joblib.load(credit_path)
                print(f" -> Loaded Credit Risk Classifier model from: {filename}")
                loaded_credit = True
                break
            except Exception as e:
                print(f" [ERROR] Failed to load credit classifier from {filename}: {e}")
                
    if not loaded_credit:
         print(" [WARNING] Credit Risk Classifier model not found.")

    # 2. Load Socio-Economic Benchmarking Models
    kmeans_path = get_pickle_path("kmeans_model.pkl")
    scaler_path = get_pickle_path("scaler.pkl")
    benchmarks_path = get_pickle_path("benchmarks.pkl")
    if os.path.exists(kmeans_path) and os.path.exists(scaler_path) and os.path.exists(benchmarks_path):
        try:
            with open(kmeans_path, 'rb') as f:
                models["kmeans"] = pickle.load(f)
            with open(scaler_path, 'rb') as f:
                models["scaler"] = pickle.load(f)
            with open(benchmarks_path, 'rb') as f:
                models["benchmarks_data"] = pickle.load(f)
            print(" -> Loaded K-Means, Scaler, and Benchmarks metadata.")
        except Exception as e:
            print(f" [ERROR] Failed to load Socio-Economic models: {e}")
    else:
        print(" [WARNING] Socio-Economic models or metadata files are missing.")

    print("[STARTUP] Model loading sequence complete.\n")
    yield
    print("\n[SHUTDOWN] Cleaning up resources...")
    models.clear()
    print("[SHUTDOWN] Server stopped.")


# Initialize FastAPI with Lifespan
app = FastAPI(
    title="Ro'ya Al-Maliya API Server",
    description="Backend API serving onboarding processing and custom dashboard metric simulations.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# Pydantic Schemas for API Requests & Responses
# ==============================================================================

class OnboardUserRequest(BaseModel):
    age: int = Field(..., description="Age of the user", ge=18, le=100, example=30)
    annual_income: float = Field(..., description="Annual income of the user", ge=0, example=85000.0)
    total_debt: float = Field(..., description="Total debt of the user", ge=0, example=12750.0)
    education_level: str = Field(..., description="Education level of the user (e.g. 'Bachelor's', 'Master's', 'PhD')", example="Bachelor's")
    location: str = Field(..., description="Administrative Region or City in Saudi Arabia", example="Riyadh")

class SocioEconomicProfile(BaseModel):
    cluster_id: int = Field(..., description="Assigned K-Means socio-economic cluster ID")
    benchmark_salary: float = Field(..., description="Cluster average annual salary")
    benchmark_spending: float = Field(..., description="Cluster average monthly spending")
    demographic_averages: Dict[str, Any] = Field(..., description="Detailed average demographic statistics of the cluster")

class BudgetRecommendation(BaseModel):
    monthly_net_income: float = Field(..., description="Calculated user monthly net income")
    essentials_limit_50: float = Field(..., description="50% allocation for essential monthly spending")
    wants_limit_30: float = Field(..., description="30% allocation for lifestyle spending/wants")
    savings_limit_20: float = Field(..., description="20% allocation for savings/debt payment")
    debt_to_income_ratio: float = Field(..., description="Calculated debt-to-income ratio")
    spending_vs_benchmark_advice: str = Field(..., description="Contextual advice comparing income and cluster benchmarks")

class OnboardUserResponse(BaseModel):
    financial_health_score: float = Field(..., description="Financial Health Score (0-100) derived from risk prediction")
    risk_level: str = Field(..., description="Risk class assessment ('Low Risk', 'Moderate Risk', 'High Risk')")
    credit_bracket: str = Field(..., description="Predicted credit scoring bracket ('Low', 'Average', 'High')")
    default_probability: float = Field(..., description="Calculated default probability")
    socio_economic_profile: SocioEconomicProfile = Field(..., description="Socio-economic grouping and regional benchmarks")
    recommended_monthly_budget: BudgetRecommendation = Field(..., description="Personalized budget limits and twin insights")


# ==============================================================================
# API Routes Implementation
# ==============================================================================

@app.get("/")
def read_root():
    """Welcome endpoint confirming server status and loaded models."""
    loaded_status = {
        "credit_risk_model": (models.get("credit_classifier") is not None),
        "socio_economic_kmeans": (models.get("kmeans") is not None)
    }
    return {
        "status": "online",
        "message": "Ro'ya Al-Maliya Onboarding API Server is running.",
        "loaded_models": loaded_status
    }


@app.post("/api/onboard-user", response_model=OnboardUserResponse)
def onboard_user(request: OnboardUserRequest):
    """
    Onboards a new user, running demographic and financial metrics through the
    credit risk and K-Means socio-economic models. Returns tailored twin recommendations.
    """
    # 1. Check if models are loaded
    credit_model = models.get("credit_classifier")
    kmeans = models.get("kmeans")
    scaler = models.get("scaler")
    benchmarks_data = models.get("benchmarks_data")

    if credit_model is None:
        raise HTTPException(status_code=503, detail="Credit risk/score model is not loaded.")
    if kmeans is None or scaler is None or benchmarks_data is None:
        raise HTTPException(status_code=503, detail="Socio-economic benchmarking models are not fully loaded.")

    try:
        # ==========================================
        # PART A: CREDIT RISK MODEL & HEALTH SCORE
        # ==========================================
        # Calculate debt to income ratio
        debt_ratio = request.total_debt / request.annual_income if request.annual_income > 0 else 0.0
        
        # Build features for credit risk model
        # Column names: ['age', 'income', 'home_ownership', 'debt_to_income_ratio']
        # Since home_ownership is not in onboarding request, default it to 1 (OWN)
        credit_features_df = pd.DataFrame([{
            'age': request.age,
            'income': request.annual_income,
            'home_ownership': 1,
            'debt_to_income_ratio': debt_ratio
        }])

        # Predict targets (credit score bracket & loan status)
        credit_predictions = credit_model.predict(credit_features_df)
        pred_score_idx = int(credit_predictions[0][0])
        
        # Map credit score bracket index to name
        inv_score_map = {0: 'Low', 1: 'Average', 2: 'High'}
        credit_bracket = inv_score_map.get(pred_score_idx, 'Average')

        # Get default probability using the second target's estimator
        default_prob = float(credit_model.estimators_[1].predict_proba(credit_features_df)[0][1])

        # Derive Financial Health Score: (1 - default_probability) * 100
        financial_health_score = round((1.0 - default_prob) * 100, 1)

        # Map default probability to risk level
        if default_prob < 0.05:
            risk_level = "Low Risk"
        elif default_prob < 0.20:
            risk_level = "Moderate Risk"
        else:
            risk_level = "High Risk"

        # ==========================================
        # PART B: SOCIO-ECONOMIC BENCHMARK CLUSTERING
        # ==========================================
        # Encode values
        edu_enc = encode_education(request.education_level)
        seniority = get_seniority("Professional")  # Default title seniority to mid-level
        location_cleaned = clean_region_name(request.location)

        # Retrieve regional survey demographics
        region_income = benchmarks_data.get('region_income', {})
        region_spending = benchmarks_data.get('region_spending', {})
        loc_income = float(region_income.get(location_cleaned, 11839.0))
        loc_spending = float(region_spending.get(location_cleaned, 10884.0))

        # Build K-Means feature DataFrame
        se_features_df = pd.DataFrame([{
            'Age': float(request.age),
            'Education_Enc': edu_enc,
            'Seniority': seniority,
            'Location_Income': loc_income,
            'Location_Spending': loc_spending
        }])
        
        # Reorder columns to match fit behavior
        se_features_df = se_features_df[benchmarks_data['feature_cols']]

        # Scale features and predict cluster
        scaled_se_features = scaler.transform(se_features_df)
        cluster_id = int(kmeans.predict(scaled_se_features)[0])

        # Extract cluster stats
        cluster_stats = benchmarks_data['cluster_benchmarks'][cluster_id]
        benchmark_salary = float(cluster_stats['avg_salary'])
        benchmark_spending = float(cluster_stats['avg_spending'])

        # ==========================================
        # PART C: RECOMMENDED BUDGET LIMITS
        # ==========================================
        # Calculate monthly net income
        monthly_net_income = request.annual_income / 12.0
        
        # 50/30/20 budget division
        essentials_limit = monthly_net_income * 0.50
        wants_limit = monthly_net_income * 0.30
        savings_limit = monthly_net_income * 0.20

        # Construct budget advice comparing monthly income to cluster monthly spending
        if monthly_net_income < benchmark_spending:
            spending_advice = (
                f"Your estimated monthly income (${monthly_net_income:,.2f}) is below your "
                f"socio-economic cluster's average monthly spending (${benchmark_spending:,.2f}). "
                f"We recommend prioritizing your essentials budget (${essentials_limit:,.2f}) and reducing lifestyle spending "
                f"to maintain a balanced cashflow."
            )
        else:
            spending_advice = (
                f"Your estimated monthly income (${monthly_net_income:,.2f}) is healthy compared to your "
                f"socio-economic cluster's average monthly spending (${benchmark_spending:,.2f}). "
                f"We recommend dedicating 20% (${savings_limit:,.2f}) towards savings and investments to build long-term wealth."
            )

        # Build composite response payload
        return OnboardUserResponse(
            financial_health_score=financial_health_score,
            risk_level=risk_level,
            credit_bracket=credit_bracket,
            default_probability=default_prob,
            socio_economic_profile=SocioEconomicProfile(
                cluster_id=cluster_id,
                benchmark_salary=benchmark_salary,
                benchmark_spending=benchmark_spending,
                demographic_averages={
                    "avg_age": round(cluster_stats.get("avg_age", 0), 1),
                    "avg_seniority": round(cluster_stats.get("avg_seniority", 0), 2),
                    "avg_education_enc": round(cluster_stats.get("avg_education_enc", 0), 2),
                    "avg_loc_income": round(cluster_stats.get("avg_loc_income", 0), 2),
                    "avg_loc_spending": round(cluster_stats.get("avg_loc_spending", 0), 2)
                }
            ),
            recommended_monthly_budget=BudgetRecommendation(
                monthly_net_income=round(monthly_net_income, 2),
                essentials_limit_50=round(essentials_limit, 2),
                wants_limit_30=round(wants_limit, 2),
                savings_limit_20=round(savings_limit, 2),
                debt_to_income_ratio=round(debt_ratio, 4),
                spending_vs_benchmark_advice=spending_advice
            )
        )
    except Exception as e:
         raise HTTPException(status_code=500, detail=f"User onboarding metrics compilation failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
