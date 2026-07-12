import os
import re
import pickle
import joblib
import pandas as pd
import asyncio

from investment_suitability_engine import InvestmentSuitabilityEngine
from contextlib import asynccontextmanager
from typing import Dict, Any, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from credit_risk_adapter import CreditRiskAdapter

from financial_digital_twin import (
    FinancialProfile,
    FinancialDigitalTwin,
)

from scenario_comparison_engine import (
    ScenarioConfiguration,
    ScenarioComparisonEngine,
)


# ==============================================================
# GLOBAL MODELS / SERVICES
# ==============================================================

models: Dict[str, Any] = {}

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def get_pickle_path(filename: str) -> str:
    return os.path.join(BASE_DIR, filename)


# ==============================================================
# DEMOGRAPHIC HELPERS
# ==============================================================

def clean_region_name(name: str) -> str:
    if not isinstance(name, str):
        return ""

    parts = [
        part.strip()
        for part in name.split("\n")
        if part.strip()
    ]

    if not parts:
        return ""

    name_str = parts[1] if len(parts) >= 2 else parts[0]

    name_str = re.sub(
        r"\s*-\s*",
        "-",
        name_str,
    )

    return name_str.strip()


def encode_education(education: str) -> int:
    education_lower = str(education).lower()

    if "bachelor" in education_lower:
        return 1

    if "master" in education_lower:
        return 2

    if (
        "phd" in education_lower
        or "doctor" in education_lower
    ):
        return 3

    return 1


def get_seniority(title: str) -> int:
    if not isinstance(title, str):
        return 2

    title_lower = title.lower()

    if any(
        word in title_lower
        for word in [
            "director",
            "vp",
            "executive",
            "head",
            "chief",
            "president",
        ]
    ):
        return 4

    if any(
        word in title_lower
        for word in [
            "senior",
            "lead",
            "manager",
            "principal",
            "sr",
        ]
    ):
        return 3

    if any(
        word in title_lower
        for word in [
            "junior",
            "entry",
            "coordinator",
            "clerk",
            "intern",
            "assistant",
            "jr",
        ]
    ):
        return 1

    return 2


# ==============================================================
# MODEL LOADING
# ==============================================================

investment_engine = InvestmentSuitabilityEngine()

def load_models():
    print("\n[STARTUP] Loading machine learning models...")

    models.clear()

    # ----------------------------------------------------------
    # CREDIT CLASSIFIER
    # ----------------------------------------------------------

    credit_filenames = [
        "risk_model.pkl",
        "credit_risk_and_score_classifier.pkl",
    ]

    for filename in credit_filenames:
        credit_path = get_pickle_path(filename)

        if not os.path.exists(credit_path):
            continue

        try:
            credit_model = joblib.load(credit_path)

            models["credit_classifier"] = credit_model

            print(
                f" -> Loaded Credit Risk Classifier: {filename}"
            )

            break

        except Exception as error:
            print(
                f" [ERROR] Failed loading {filename}: {error}"
            )

    if "credit_classifier" not in models:
        print(" [WARNING] Credit classifier was not loaded.")

    # ----------------------------------------------------------
    # CREDIT RISK ADAPTER
    # ----------------------------------------------------------

    try:
        models["credit_risk_adapter"] = CreditRiskAdapter()

        print(" -> CreditRiskAdapter initialized.")

    except Exception as error:
        print(
            " [WARNING] CreditRiskAdapter "
            f"initialization failed: {error}"
        )

    # ----------------------------------------------------------
    # SOCIO-ECONOMIC MODELS
    # ----------------------------------------------------------

    kmeans_path = get_pickle_path("kmeans_model.pkl")
    scaler_path = get_pickle_path("scaler.pkl")
    benchmarks_path = get_pickle_path("benchmarks.pkl")

    if (
        os.path.exists(kmeans_path)
        and os.path.exists(scaler_path)
        and os.path.exists(benchmarks_path)
    ):
        try:
            with open(kmeans_path, "rb") as file:
                models["kmeans"] = pickle.load(file)

            with open(scaler_path, "rb") as file:
                models["scaler"] = pickle.load(file)

            with open(benchmarks_path, "rb") as file:
                models["benchmarks_data"] = pickle.load(file)

            print(" -> Loaded K-Means, Scaler and Benchmarks.")

        except Exception as error:
            print(
                " [ERROR] Failed loading "
                f"Socio-Economic models: {error}"
            )

    else:
        print(
            " [WARNING] Socio-Economic model files are missing."
        )

            # ----------------------------------------------------------
    # EXPENSE CATEGORIZATION MODEL
    # ----------------------------------------------------------
    

    expense_model_path = get_pickle_path("expense_categorizer_model.pkl")

    if os.path.exists(expense_model_path):
        try:
            models["expense_classifier"] = joblib.load(
                expense_model_path
            )

            print(" -> Loaded Expense Categorization Model.")

        except Exception as error:
            print(
                " [ERROR] Failed loading "
                f"Expense Categorization Model: {error}"
            )

    else:
        print(
            " [WARNING] Expense Categorization Model is missing."
        )

    print("[STARTUP] Startup sequence complete.\n")

    


# ==============================================================
# LIFESPAN
# ==============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    await asyncio.to_thread(load_models)

    yield

    print("\n[SHUTDOWN] Cleaning resources...")

    models.clear()

    print("[SHUTDOWN] Server stopped.")


# ==============================================================
# FASTAPI APPLICATION
# ==============================================================

app = FastAPI(
    title="Ro'ya Al-Maliya API Server",

    description=(
        "AI-powered financial decision support "
        "platform using Machine Learning, "
        "Financial Digital Twin simulation and "
        "Scenario Comparison."
    ),

    version="2.0.0",

    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,

    allow_origins=["*"],

    allow_credentials=False,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ==============================================================
# SCHEMAS
# ==============================================================

class ExpenseCategorizationRequest(BaseModel):
    description: str = Field(..., min_length=1)

class OnboardUserRequest(BaseModel):
    age: int = Field(..., ge=18, le=100)

    annual_income: float = Field(..., ge=0)

    total_debt: float = Field(..., ge=0)

    education_level: str

    location: str

class InvestmentRequest(BaseModel):
    monthly_income: float = Field(..., gt=0)
    monthly_expenses: float = Field(..., ge=0)
    current_savings: float = Field(..., ge=0)
    current_debt: float = Field(..., ge=0)
    monthly_debt_payments: float = Field(..., ge=0)
    credit_score: int = Field(..., ge=300, le=850)
    age: int = Field(..., ge=18, le=100)
    financial_health_score: float = Field(..., ge=0, le=100)


class SocioEconomicProfile(BaseModel):
    cluster_id: int

    benchmark_salary: float

    benchmark_spending: float

    demographic_averages: Dict[str, Any]


class BudgetRecommendation(BaseModel):
    monthly_net_income: float

    essentials_limit_50: float

    wants_limit_30: float

    savings_limit_20: float

    debt_to_income_ratio: float

    spending_vs_benchmark_advice: str


class OnboardUserResponse(BaseModel):
    financial_health_score: float

    risk_level: str

    credit_bracket: str

    default_probability: float

    socio_economic_profile: SocioEconomicProfile

    recommended_monthly_budget: BudgetRecommendation


class FinancialProfileRequest(BaseModel):
    monthly_income: float = Field(..., gt=0)

    monthly_expenses: float = Field(..., ge=0)

    current_savings: float = Field(..., ge=0)

    current_debt: float = Field(..., ge=0)

    monthly_debt_payments: float = Field(..., ge=0)

    credit_score: int = Field(..., ge=300, le=850)

    age: int = Field(..., ge=18, le=100)

    home_ownership: int = Field(..., ge=0, le=2)

    dependents: int = Field(..., ge=0)


class LoanScenarioRequest(BaseModel):
    profile: FinancialProfileRequest

    amounts: List[float] = Field(..., min_length=1)

    durations_months: List[int] = Field(..., min_length=1)

    interest_rate: float = Field(..., ge=0)

    decision_purpose: str = "general"

    asset_retention_rate: float = Field(
        default=0.85,
        ge=0,
        le=1,
    )

    comparison_horizon_months: int = Field(
        default=12,
        ge=1,
    )

    near_optimal_threshold: float = Field(
        default=2.0,
        ge=0,
    )

    max_near_optimal_alternatives: int = Field(
        default=3,
        ge=0,
        le=10,
    )


# ==============================================================
# BASIC ENDPOINTS
# ==============================================================

@app.get("/ping")
async def ping():
    return {
        "message": "pong",
    }


@app.get("/")
async def read_root():
    return {
        "status": "online",

        "message": "Ro'ya Al-Maliya API Server is running.",

        "version": "2.0.0",

        "loaded_models": {
            "credit_risk_model":
                models.get("credit_classifier") is not None,

            "credit_risk_adapter":
                models.get("credit_risk_adapter") is not None,

            "socio_economic_kmeans":
                models.get("kmeans") is not None,
        },
    }


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",

        "services": {
            "credit_classifier":
                models.get("credit_classifier") is not None,

            "credit_risk_adapter":
                models.get("credit_risk_adapter") is not None,

            "socio_economic_models":
                (
                    models.get("kmeans") is not None
                    and models.get("scaler") is not None
                    and models.get("benchmarks_data") is not None
                ),

            "scenario_engine": True,
        },
    }


# ==============================================================
# ONBOARDING LOGIC
# ==============================================================

def process_onboard_user(request: OnboardUserRequest):

    credit_model = models.get("credit_classifier")

    kmeans = models.get("kmeans")

    scaler = models.get("scaler")

    benchmarks_data = models.get("benchmarks_data")


    if credit_model is None:
        raise HTTPException(
            status_code=503,
            detail="Credit risk model is not loaded.",
        )


    if (
        kmeans is None
        or scaler is None
        or benchmarks_data is None
    ):
        raise HTTPException(
            status_code=503,
            detail="Socio-economic models are not fully loaded.",
        )


    debt_ratio = (
        request.total_debt / request.annual_income

        if request.annual_income > 0

        else 0.0
    )


    credit_features_df = pd.DataFrame(
        [
            {
                "age": request.age,

                "income": request.annual_income,

                "home_ownership": 1,

                "debt_to_income_ratio": debt_ratio,
            }
        ]
    )


    credit_predictions = credit_model.predict(
        credit_features_df
    )


    pred_score_idx = int(
        credit_predictions[0][0]
    )


    inv_score_map = {
        0: "Low",
        1: "Average",
        2: "High",
    }


    credit_bracket = inv_score_map.get(
        pred_score_idx,
        "Average",
    )


    default_prob = float(
        credit_model
        .estimators_[1]
        .predict_proba(credit_features_df)[0][1]
    )


    financial_health_score = round(
        (1.0 - default_prob) * 100,
        1,
    )


    if default_prob < 0.05:
        risk_level = "Low Risk"

    elif default_prob < 0.20:
        risk_level = "Moderate Risk"

    else:
        risk_level = "High Risk"


    edu_enc = encode_education(
        request.education_level
    )


    seniority = get_seniority(
        "Professional"
    )


    location_cleaned = clean_region_name(
        request.location
    )


    region_income = benchmarks_data.get(
        "region_income",
        {},
    )


    region_spending = benchmarks_data.get(
        "region_spending",
        {},
    )


    loc_income = float(
        region_income.get(
            location_cleaned,
            11839.0,
        )
    )


    loc_spending = float(
        region_spending.get(
            location_cleaned,
            10884.0,
        )
    )


    se_features_df = pd.DataFrame(
        [
            {
                "Age": float(request.age),

                "Education_Enc": edu_enc,

                "Seniority": seniority,

                "Location_Income": loc_income,

                "Location_Spending": loc_spending,
            }
        ]
    )


    se_features_df = se_features_df[
        benchmarks_data["feature_cols"]
    ]


    scaled_features = scaler.transform(
        se_features_df
    )


    cluster_id = int(
        kmeans.predict(scaled_features)[0]
    )


    cluster_stats = benchmarks_data[
        "cluster_benchmarks"
    ][cluster_id]


    benchmark_salary = float(
        cluster_stats["avg_salary"]
    )


    benchmark_spending = float(
        cluster_stats["avg_spending"]
    )


    monthly_net_income = (
        request.annual_income / 12.0
    )


    essentials_limit = monthly_net_income * 0.50

    wants_limit = monthly_net_income * 0.30

    savings_limit = monthly_net_income * 0.20


    if monthly_net_income < benchmark_spending:

        spending_advice = (
            "Your estimated monthly income is below "
            "your socio-economic cluster average monthly "
            "spending. Prioritize essential expenses and "
            "reduce discretionary spending."
        )

    else:

        spending_advice = (
            "Your estimated monthly income is healthy "
            "compared to your socio-economic cluster "
            "average. Consider allocating at least 20% "
            "toward savings and investments."
        )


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
                "avg_age": round(
                    cluster_stats.get("avg_age", 0),
                    1,
                ),

                "avg_seniority": round(
                    cluster_stats.get("avg_seniority", 0),
                    2,
                ),

                "avg_education_enc": round(
                    cluster_stats.get("avg_education_enc", 0),
                    2,
                ),

                "avg_loc_income": round(
                    cluster_stats.get("avg_loc_income", 0),
                    2,
                ),

                "avg_loc_spending": round(
                    cluster_stats.get("avg_loc_spending", 0),
                    2,
                ),
            },
        ),

        recommended_monthly_budget=BudgetRecommendation(
            monthly_net_income=round(
                monthly_net_income,
                2,
            ),

            essentials_limit_50=round(
                essentials_limit,
                2,
            ),

            wants_limit_30=round(
                wants_limit,
                2,
            ),

            savings_limit_20=round(
                savings_limit,
                2,
            ),

            debt_to_income_ratio=round(
                debt_ratio,
                4,
            ),

            spending_vs_benchmark_advice=spending_advice,
        ),
    )


@app.post(
    "/api/onboard-user",
    response_model=OnboardUserResponse,
)
async def onboard_user(request: OnboardUserRequest):

    try:
        return await asyncio.to_thread(
            process_onboard_user,
            request,
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,

            detail=f"User onboarding failed: {error}",
        )


# ==============================================================
# SCENARIO COMPARISON LOGIC
# ==============================================================

def process_scenario_comparison(
    request: LoanScenarioRequest,
):

    credit_adapter = models.get(
        "credit_risk_adapter"
    )


    if credit_adapter is None:
        raise HTTPException(
            status_code=503,

            detail="CreditRiskAdapter is not initialized.",
        )


    profile = FinancialProfile(
        monthly_income=request.profile.monthly_income,

        monthly_expenses=request.profile.monthly_expenses,

        current_savings=request.profile.current_savings,

        current_debt=request.profile.current_debt,

        monthly_debt_payments=(
            request.profile.monthly_debt_payments
        ),

        credit_score=request.profile.credit_score,

        age=request.profile.age,

        home_ownership=request.profile.home_ownership,

        dependents=request.profile.dependents,
    )


    twin = FinancialDigitalTwin(
        profile=profile,

        credit_risk_adapter=credit_adapter,
    )


    configuration = ScenarioConfiguration(
        amounts=request.amounts,

        durations_months=request.durations_months,

        interest_rate=request.interest_rate,

        decision_purpose=request.decision_purpose,

        asset_retention_rate=request.asset_retention_rate,

        comparison_horizon_months=(
            request.comparison_horizon_months
        ),

        near_optimal_threshold=request.near_optimal_threshold,

        max_near_optimal_alternatives=(
            request.max_near_optimal_alternatives
        ),
    )


    engine = ScenarioComparisonEngine(
        twin=twin
    )


    comparison = engine.compare_scenarios(
        configuration
    )


    return {
        "status": "success",

        "message": (
            "Loan scenarios evaluated successfully."
        ),

        "result": comparison,
    }


@app.post("/api/compare-loan-scenarios")
async def compare_loan_scenarios(
    request: LoanScenarioRequest,
):

    try:
        return await asyncio.to_thread(
            process_scenario_comparison,
            request,
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,

            detail=f"Scenario comparison failed: {error}",
        )
    
    # ==============================================================
# EXPENSE CATEGORIZATION
# ==============================================================

def process_expense_categorization(
    request: ExpenseCategorizationRequest,
):
    expense_model = models.get("expense_classifier")
    investment_engine = InvestmentSuitabilityEngine()

    if expense_model is None:
        raise HTTPException(
            status_code=503,
            detail="Expense categorization model is not loaded.",
        )

    prediction = expense_model.predict(
        [request.description]
    )[0]

    confidence = None

    if hasattr(expense_model, "predict_proba"):
        probabilities = expense_model.predict_proba(
            [request.description]
        )[0]

        confidence = float(max(probabilities))

    return {
        "category": str(prediction),
        "confidence": (
            round(confidence, 4)
            if confidence is not None
            else None
        ),
    }


@app.post("/api/categorize")
async def categorize_expense(
    request: ExpenseCategorizationRequest,
):
    try:
        return await asyncio.to_thread(
            process_expense_categorization,
            request,
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Expense categorization failed: {error}",
        )

@app.post("/api/analyze-investment")
async def analyze_investment(request: InvestmentRequest):
    try:
        profile = request.model_dump()

        result = await asyncio.to_thread(
            investment_engine.evaluate,
            profile,
        )

        return {
            "status": "success",
            "message": "Investment suitability analysis completed successfully.",
            "result": result,
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Investment analysis failed: {error}",
        )

# ==============================================================
# LOCAL DEVELOPMENT SERVER
# ==============================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8002,
        reload=False,
        workers=1,
    )