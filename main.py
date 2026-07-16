import os
import re
import json
import pickle
import joblib
import hashlib
import base64
import pandas as pd
import asyncio
import datetime

import jwt as pyjwt

from passlib.context import CryptContext
from sqlalchemy import text

from database import engine, SessionLocal
from models import Base, UserProfile, Expense, Simulation
from investment_suitability_engine import InvestmentSuitabilityEngine
from contextlib import asynccontextmanager
from typing import Dict, Any, List, Optional

from fastapi import FastAPI, HTTPException, Header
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

Base.metadata.create_all(bind=engine)

# ── Password hashing ──────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def _pre_hash(plain: str) -> str:
    """SHA-256 digest → base64 so bcrypt's 72-byte limit is never hit."""
    return base64.b64encode(hashlib.sha256(plain.encode("utf-8")).digest()).decode("ascii")

def hash_password(plain: str) -> str:
    return pwd_context.hash(_pre_hash(plain))

def verify_password(plain: str, hashed: str) -> bool:
    """Verify against new-style (SHA-256 pre-hash) then old-style (direct bcrypt).
    Old-style fallback enables lazy migration for passwords stored before this fix."""
    try:
        if pwd_context.verify(_pre_hash(plain), hashed):
            return True
    except Exception:
        pass
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False

# ── DB migration: add auth columns to existing tables ─────────
def run_db_migrations():
    with engine.connect() as conn:
        for table, col, definition in [
            ("user_profiles", "email",              "VARCHAR"),
            ("user_profiles", "password_hash",      "VARCHAR"),
            ("user_profiles", "role",               "VARCHAR DEFAULT 'user'"),
            # Stores the user-corrected category for an expense, used to
            # collect feedback for future model retraining.
            ("expenses",      "confirmed_category", "VARCHAR"),
        ]:
            try:
                conn.execute(text(
                    f"ALTER TABLE {table} ADD COLUMN {col} {definition}"
                ))
                conn.commit()
                print(f"[MIGRATION] Added column: {table}.{col}")
            except Exception:
                pass  # column already exists

run_db_migrations()

# ==============================================================
# GLOBAL MODELS / SERVICES
# ==============================================================

models: Dict[str, Any] = {}

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# scikit-learn version the current .pkl files were saved with.
# If the installed version differs, run:  python scripts/upgrade_models.py
SKLEARN_TRAINED_VERSION = "1.9.0"


def _check_sklearn_version() -> None:
    """Warn loudly (and non-fatally) when the installed scikit-learn version
    differs from the one used to train/save the model files.  A mismatch can
    cause InconsistentVersionWarning today and silent breakage tomorrow."""
    try:
        import sklearn
        installed = sklearn.__version__
    except ImportError:
        print("[STARTUP] WARNING: scikit-learn not found — ML features will be unavailable.")
        return

    if installed != SKLEARN_TRAINED_VERSION:
        print(
            f"\n[STARTUP] ⚠  scikit-learn version mismatch!\n"
            f"           Models saved with : {SKLEARN_TRAINED_VERSION}\n"
            f"           Currently running : {installed}\n"
            f"           Fix: run  python scripts/upgrade_models.py\n"
            f"           Then retrain any models whose training data is available.\n"
        )
    else:
        print(f"[STARTUP] scikit-learn {installed} ✓ matches trained model version.")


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

    _check_sklearn_version()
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
    name: str = Field(..., min_length=1)
    age: int = Field(..., ge=18, le=100)
    annual_income: float = Field(..., ge=0)
    total_debt: float = Field(..., ge=0)
    education_level: str
    location: str
    current_savings: float = Field(default=0, ge=0)
    monthly_debt_payments: float = Field(default=0, ge=0)
    credit_score: int = Field(default=650, ge=300, le=850)
    # Optional: update an existing user instead of creating a new one
    existing_user_id: Optional[int] = None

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

class SaveExpenseRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    description: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)

# ── JWT helpers ───────────────────────────────────────────────
_JWT_SECRET_ENV = os.environ.get("SESSION_SECRET", "")
if not _JWT_SECRET_ENV:
    import sys
    if os.environ.get("ENVIRONMENT", "development") == "production":
        print(
            "[FATAL] SESSION_SECRET environment variable is not set. "
            "JWT tokens cannot be signed securely. Set SESSION_SECRET before deploying.",
            file=sys.stderr,
        )
        sys.exit(1)
    else:
        print(
            "[WARNING] SESSION_SECRET is not set. Using an insecure default — "
            "set SESSION_SECRET in your environment before deploying to production."
        )
        _JWT_SECRET_ENV = "roya-dev-secret-change-in-production"

_JWT_SECRET = _JWT_SECRET_ENV
_JWT_ALGORITHM = "HS256"
_JWT_EXPIRE_DAYS = 30

def create_access_token(user_id: int, email: str, role: str, name: str = "", has_income: bool = False) -> str:
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "name": name,
        "has_income": has_income,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=_JWT_EXPIRE_DAYS),
    }
    return pyjwt.encode(payload, _JWT_SECRET, algorithm=_JWT_ALGORITHM)

def decode_access_token(token: str) -> dict:
    """Returns payload dict or raises jwt.ExpiredSignatureError / jwt.InvalidTokenError."""
    return pyjwt.decode(token, _JWT_SECRET, algorithms=[_JWT_ALGORITHM])

# ── Auth request models ───────────────────────────────────────
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=8)

class LoginRequest(BaseModel):
    email: str
    password: str

class PromoteUserRequest(BaseModel):
    target_user_id: int
    role: str  # 'user' or 'admin'

# ==============================================================
# BASIC ENDPOINTS
# ==============================================================

# ==============================================================
# AUTH ENDPOINTS
# ==============================================================

@app.post("/api/auth/register")
async def register(request: RegisterRequest):
    db = SessionLocal()
    try:
        # Check email uniqueness
        existing = db.query(UserProfile).filter(
            UserProfile.email == request.email.lower()
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        # First registered user becomes admin; others are 'user'
        admin_emails_env = os.environ.get("ADMIN_EMAILS", "")
        admin_emails = [e.strip().lower() for e in admin_emails_env.split(",") if e.strip()]
        # If no admins exist yet, the first registrant becomes admin
        existing_admin = db.query(UserProfile).filter(
            UserProfile.role == "admin"
        ).first()

        if request.email.lower() in admin_emails or existing_admin is None:
            role = "admin"
        else:
            role = "user"

        user = UserProfile(
            name=request.name,
            age=25,                # placeholder until onboarding
            annual_income=0.0,
            total_debt=0.0,
            education_level="Bachelor's",
            location="Riyadh",
            email=request.email.lower(),
            password_hash=hash_password(request.password),
            role=role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = create_access_token(user.id, user.email, user.role, name=user.name, has_income=False)
        return {
            "status": "created",
            "user_id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "needs_onboarding": True,
            "access_token": token,
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Registration failed: {e}")
    finally:
        db.close()


@app.post("/api/auth/login")
async def login(request: LoginRequest):
    db = SessionLocal()
    try:
        user = db.query(UserProfile).filter(
            UserProfile.email == request.email.lower()
        ).first()
        if not user or not user.password_hash:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        if not verify_password(request.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid email or password.")

        needs_onboarding = (user.annual_income == 0.0)
        token = create_access_token(
            user.id, user.email, user.role,
            name=user.name, has_income=not needs_onboarding,
        )
        return {
            "status": "ok",
            "user_id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "needs_onboarding": needs_onboarding,
            "access_token": token,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {e}")
    finally:
        db.close()


@app.get("/api/auth/me")
async def auth_me(authorization: Optional[str] = Header(None)):
    """Validate a stored JWT and return the current user's minimal profile.
    Expects the token in the Authorization header as: Bearer <jwt>
    Returns 401 if the token is missing, expired, or invalid.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token required.")
    token = authorization[len("Bearer "):].strip()
    try:
        payload = decode_access_token(token)
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired.")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")

    user_id = int(payload["sub"])
    db = SessionLocal()
    try:
        user = db.query(UserProfile).filter(UserProfile.id == user_id).first()
        if not user:
            raise HTTPException(status_code=401, detail="User not found.")
        return {
            "status": "ok",
            "user": {
                "id": user.id,
                "name": user.name,
                "age": user.age,
                "annual_income": user.annual_income,
                "total_debt": user.total_debt,
                "education_level": user.education_level,
                "location": user.location,
                "financial_health_score": user.financial_health_score,
                "default_probability": user.default_probability,
                "credit_bracket": user.credit_bracket,
                "current_savings": user.current_savings,
                "monthly_debt_payments": user.monthly_debt_payments,
                "credit_score": user.credit_score,
                "email": user.email or "",
                "role": user.role or "user",
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to verify session: {e}")
    finally:
        db.close()

@app.get("/api/admin/users")
async def admin_get_users(requesting_user_id: int):
    db = SessionLocal()
    try:
        requester = db.query(UserProfile).filter(UserProfile.id == requesting_user_id).first()
        if not requester or requester.role != "admin":
            raise HTTPException(status_code=403, detail="Admin access required.")
        users = db.query(UserProfile).order_by(UserProfile.id).all()
        return {
            "status": "ok",
            "users": [
                {
                    "id": u.id,
                    "name": u.name,
                    "email": u.email or "(no email)",
                    "role": u.role or "user",
                    "annual_income": u.annual_income,
                    "financial_health_score": u.financial_health_score,
                    "created_at": u.created_at.isoformat() if u.created_at else None,
                }
                for u in users
            ],
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch users: {e}")
    finally:
        db.close()


@app.post("/api/admin/promote-user")
async def admin_promote_user(request: PromoteUserRequest, requesting_user_id: int):
    if request.role not in ("user", "admin"):
        raise HTTPException(status_code=400, detail="Role must be 'user' or 'admin'.")
    db = SessionLocal()
    try:
        requester = db.query(UserProfile).filter(UserProfile.id == requesting_user_id).first()
        if not requester or requester.role != "admin":
            raise HTTPException(status_code=403, detail="Admin access required.")
        target = db.query(UserProfile).filter(UserProfile.id == request.target_user_id).first()
        if not target:
            raise HTTPException(status_code=404, detail="User not found.")
        target.role = request.role
        db.commit()
        return {"status": "ok", "user_id": target.id, "new_role": target.role}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Promotion failed: {e}")
    finally:
        db.close()


@app.delete("/api/admin/delete-user/{target_user_id}")
async def admin_delete_user(target_user_id: int, requesting_user_id: int):
    db = SessionLocal()
    try:
        requester = db.query(UserProfile).filter(UserProfile.id == requesting_user_id).first()
        if not requester or requester.role != "admin":
            raise HTTPException(status_code=403, detail="Admin access required.")
        if target_user_id == requesting_user_id:
            raise HTTPException(status_code=400, detail="You cannot delete your own account.")
        target = db.query(UserProfile).filter(UserProfile.id == target_user_id).first()
        if not target:
            raise HTTPException(status_code=404, detail="User not found.")
        # Delete related records first to avoid FK constraint errors
        db.query(Simulation).filter(Simulation.user_id == target_user_id).delete()
        db.query(Expense).filter(Expense.user_id == target_user_id).delete()
        db.delete(target)
        db.commit()
        return {"status": "ok", "deleted_user_id": target_user_id}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Delete failed: {e}")
    finally:
        db.close()


@app.patch("/api/users/{user_id}")
async def patch_user(user_id: int, payload: dict):
    db = SessionLocal()
    try:
        user = db.query(UserProfile).filter(UserProfile.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")
        if "annual_income" in payload:
            val = float(payload["annual_income"])
            if val <= 0:
                raise HTTPException(status_code=400, detail="Income must be positive.")
            user.annual_income = val
        db.commit()
        return {"status": "ok", "user_id": user_id, "annual_income": user.annual_income}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Update failed: {e}")
    finally:
        db.close()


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
    
)
async def onboard_user(request: OnboardUserRequest):

    try:
        # ------------------------------------------------------
        # 1. Run existing ML + Socio-Economic onboarding logic
        # ------------------------------------------------------

        result = await asyncio.to_thread(
            process_onboard_user,
            request,
        )

        # ------------------------------------------------------
        # 2. Save User Profile + ML Results to Database
        # ------------------------------------------------------

        db = SessionLocal()

        try:
            if request.existing_user_id:
                # Update the existing user (created during sign-up)
                user_profile = db.query(UserProfile).filter(
                    UserProfile.id == request.existing_user_id
                ).first()
                if user_profile is None:
                    raise HTTPException(status_code=404, detail="User not found.")
                user_profile.name = request.name
                user_profile.age = request.age
                user_profile.annual_income = request.annual_income
                user_profile.total_debt = request.total_debt
                user_profile.education_level = request.education_level
                user_profile.location = request.location
                user_profile.financial_health_score = result.financial_health_score
                user_profile.default_probability = result.default_probability
                user_profile.credit_bracket = result.credit_bracket
                user_profile.current_savings = request.current_savings
                user_profile.monthly_debt_payments = request.monthly_debt_payments
                user_profile.credit_score = request.credit_score
                db.commit()
                db.refresh(user_profile)
            else:
                # Create a brand-new user (legacy / guest flow)
                user_profile = UserProfile(
                    name=request.name,
                    age=request.age,
                    annual_income=request.annual_income,
                    total_debt=request.total_debt,
                    education_level=request.education_level,
                    location=request.location,
                    financial_health_score=result.financial_health_score,
                    default_probability=result.default_probability,
                    credit_bracket=result.credit_bracket,
                    current_savings=request.current_savings,
                    monthly_debt_payments=request.monthly_debt_payments,
                    credit_score=request.credit_score,
                )
                db.add(user_profile)
                db.commit()
                db.refresh(user_profile)

            saved_user_id = user_profile.id

            print(
                "[DATABASE] User profile saved successfully. "
                f"ID: {user_profile.id}"
            )

        except Exception:
            db.rollback()
            raise

        finally:
            db.close()

        # ------------------------------------------------------
        # 3. Return the same response expected by Frontend
        # ------------------------------------------------------
        response_data = result.model_dump()
        response_data["user_id"] = saved_user_id

        # Issue a refreshed token that reflects the completed profile so the
        # frontend can restore the session from the token alone (has_income=True).
        if user_profile.email and user_profile.role:
            refreshed_token = create_access_token(
                user_profile.id, user_profile.email, user_profile.role,
                name=user_profile.name, has_income=True,
            )
            response_data["access_token"] = refreshed_token

        return response_data
        
    
    

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"User onboarding failed: {error}",
        )

@app.get("/api/users")
async def get_users():

    db = SessionLocal()

    try:
        users = db.query(UserProfile).order_by(
            UserProfile.id.desc()
        ).all()

        return {
            "status": "success",
            "count": len(users),
            "users": [
                {
                    "id": user.id,
                    "name": user.name,
                    "age": user.age,
                    "annual_income": user.annual_income,
                    "total_debt": user.total_debt,
                    "education_level": user.education_level,
                    "location": user.location,
                    "financial_health_score": user.financial_health_score,
                    "default_probability": user.default_probability,
                    "credit_bracket": user.credit_bracket,
                    "current_savings": user.current_savings,

                    "monthly_debt_payments":
                            user.monthly_debt_payments,

                    "credit_score": user.credit_score,
                    "created_at": (
                        user.created_at.isoformat()
                        if user.created_at
                        else None
                    ),
                    
                }
                for user in users
            ],
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve users: {error}",
        )

    finally:
        db.close()        


@app.get("/api/users/{user_id}")
async def get_user(user_id: int):

    db = SessionLocal()

    try:
        user = (
            db.query(UserProfile)
            .filter(UserProfile.id == user_id)
            .first()
        )

        if user is None:
            raise HTTPException(
                status_code=404,
                detail="User not found.",
            )

        return {
            "status": "success",
            "user": {
                "id": user.id,
                "name": user.name,
                "age": user.age,
                "annual_income": user.annual_income,
                "total_debt": user.total_debt,
                "education_level": user.education_level,
                "location": user.location,
                "financial_health_score": user.financial_health_score,
                "default_probability": user.default_probability,
                "credit_bracket": user.credit_bracket,
                "current_savings": user.current_savings,
                "monthly_debt_payments": user.monthly_debt_payments,
                "credit_score": user.credit_score,
                "email": user.email or "",
                "role": user.role or "user",
                "created_at": (
                    user.created_at.isoformat()
                    if user.created_at
                    else None
                ),
            },
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve user: {error}",
        )

    finally:
        db.close()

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

def _clean_expense_text(text: str) -> str:
    """Mirror of train_expense_categorizer.clean_text — must stay in sync."""
    import re as _re
    text = str(text).lower().strip()
    text = _re.sub(r"http\S+|www\S+", " ", text)
    text = _re.sub(r"[^a-z0-9\u0600-\u06ff\s]", " ", text)
    text = _re.sub(r"\d+", " number ", text)
    text = _re.sub(r"\s+", " ", text)
    return text.strip()


def process_expense_categorization(
    request: ExpenseCategorizationRequest,
):
    expense_model = models.get("expense_classifier")

    if expense_model is None:
        raise HTTPException(
            status_code=503,
            detail="Expense categorization model is not loaded.",
        )

    cleaned = _clean_expense_text(request.description)

    prediction = expense_model.predict(
        [cleaned]
    )[0]

    confidence = None

    if hasattr(expense_model, "predict_proba"):
        probabilities = expense_model.predict_proba(
            [cleaned]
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
    
@app.post("/api/expenses")
async def save_expense(
    request: SaveExpenseRequest,
):
    db = SessionLocal()

    try:
        # Make sure the user exists
        user = (
            db.query(UserProfile)
            .filter(UserProfile.id == request.user_id)
            .first()
        )

        if user is None:
            raise HTTPException(
                status_code=404,
                detail="User not found.",
            )

        # Run Expense Categorization Model
        categorization = await asyncio.to_thread(
            process_expense_categorization,
            ExpenseCategorizationRequest(
                description=request.description,
            ),
        )

        # Create expense record
        expense = Expense(
            user_id=request.user_id,
            description=request.description,
            amount=request.amount,
            category=categorization["category"],
            confidence=categorization["confidence"],
        )

        db.add(expense)
        db.commit()
        db.refresh(expense)

        return {
            "status": "success",
            "message": "Expense categorized and saved successfully.",
            "expense": {
                "id": expense.id,
                "user_id": expense.user_id,
                "description": expense.description,
                "amount": expense.amount,
                "category": expense.category,
                "confidence": expense.confidence,
                "confirmed_category": expense.confirmed_category,
                "created_at": (
                    expense.created_at.isoformat()
                    if expense.created_at
                    else None
                ),
            },
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Failed to save expense: {error}",
        )

    finally:
        db.close()

class ConfirmCategoryRequest(BaseModel):
    confirmed_category: str = Field(..., min_length=1)


VALID_EXPENSE_CATEGORIES = {
    "Food & Dining",
    "Rent & Housing",
    "Travel & Transport",
    "Utilities",
    "Shopping",
    "Health & Fitness",
    "Entertainment",
    "Investment",
    "Salary",
    "Education",
    "Other",
}


@app.patch("/api/expenses/{expense_id}/confirm-category")
async def confirm_expense_category(
    expense_id: int,
    request: ConfirmCategoryRequest,
    authorization: Optional[str] = Header(None),
):
    """
    Allow an authenticated user to confirm or correct the AI-predicted
    category for one of their own expenses.  Admins may correct any
    expense.  The confirmed value is stored and can be exported to a CSV
    for the next model retraining run.

    Requires:  Authorization: Bearer <jwt>
    """
    # ── Authenticate ─────────────────────────────────────────────
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token required.")

    token = authorization[len("Bearer "):].strip()

    try:
        payload = decode_access_token(token)
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired.")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")

    requester_id = int(payload["sub"])
    requester_role = payload.get("role", "user")

    # ── Validate category ─────────────────────────────────────────
    if request.confirmed_category not in VALID_EXPENSE_CATEGORIES:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Invalid category '{request.confirmed_category}'. "
                f"Valid options: {sorted(VALID_EXPENSE_CATEGORIES)}"
            ),
        )

    db = SessionLocal()

    try:
        expense = (
            db.query(Expense)
            .filter(Expense.id == expense_id)
            .first()
        )

        if expense is None:
            raise HTTPException(
                status_code=404,
                detail="Expense not found.",
            )

        # ── Authorise: owner or admin only ────────────────────────
        if expense.user_id != requester_id and requester_role != "admin":
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to modify this expense.",
            )

        expense.confirmed_category = request.confirmed_category

        db.commit()
        db.refresh(expense)

        return {
            "status": "success",
            "message": "Category confirmed successfully.",
            "expense_id": expense.id,
            "original_category": expense.category,
            "confirmed_category": expense.confirmed_category,
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Failed to confirm category: {error}",
        )

    finally:
        db.close()


@app.get("/api/users/{user_id}/expenses")
async def get_user_expenses(user_id: int):

    db = SessionLocal()

    try:
        # Make sure the user exists
        user = (
            db.query(UserProfile)
            .filter(UserProfile.id == user_id)
            .first()
        )

        if user is None:
            raise HTTPException(
                status_code=404,
                detail="User not found.",
            )

        expenses = (
            db.query(Expense)
            .filter(Expense.user_id == user_id)
            .order_by(Expense.created_at.desc())
            .all()
        )

        total_expenses = sum(
            expense.amount for expense in expenses
        )

        return {
            "status": "success",
            "user_id": user_id,
            "count": len(expenses),
            "total_expenses": round(total_expenses, 2),
            "expenses": [
                {
                    "id": expense.id,
                    "description": expense.description,
                    "amount": expense.amount,
                    "category": expense.category,
                    "confidence": expense.confidence,
                    "confirmed_category": expense.confirmed_category,
                    "created_at": (
                        expense.created_at.isoformat()
                        if expense.created_at
                        else None
                    ),
                }
                for expense in expenses
            ],
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve expenses: {error}",
        )

    finally:
        db.close()

# ==============================================================
# INVESTMENT SUITABILITY
# ==============================================================

@app.post("/api/analyze-investment")
async def analyze_investment(
    request: InvestmentRequest,
):
    try:
        profile = request.model_dump()

        result = await asyncio.to_thread(
            investment_engine.evaluate,
            profile,
        )

        return {
            "status": "success",
            "message": (
                "Investment suitability analysis "
                "completed successfully."
            ),
            "result": result,
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Investment analysis failed: {error}",
        )

# ==============================================================
# SIMULATION HISTORY ENDPOINTS
# ==============================================================

class SaveSimulationRequest(BaseModel):
    sim_type:    str
    risk_level:  Optional[str] = None
    result_json: str   # JSON string of the full API result
    form_json:   Optional[str] = None  # JSON string of form inputs


@app.post("/api/users/{user_id}/simulations")
async def save_simulation(user_id: int, request: SaveSimulationRequest):
    """Persist a completed simulation to the database."""
    db = SessionLocal()
    try:
        sim = Simulation(
            user_id     = user_id,
            sim_type    = request.sim_type,
            risk_level  = request.risk_level,
            result_json = request.result_json,
            form_json   = request.form_json,
        )
        db.add(sim)
        db.commit()
        db.refresh(sim)
        return {"status": "ok", "id": sim.id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to save simulation: {e}")
    finally:
        db.close()


@app.get("/api/users/{user_id}/simulations")
async def get_simulations(user_id: int, limit: int = 20):
    """Return a user's simulation history, newest first."""
    db = SessionLocal()
    try:
        rows = (
            db.query(Simulation)
            .filter(Simulation.user_id == user_id)
            .order_by(Simulation.created_at.desc())
            .limit(limit)
            .all()
        )
        return [
            {
                "id":         r.id,
                "type":       r.sim_type,
                "riskLevel":  r.risk_level,
                "date":       r.created_at.isoformat(),
                "result":     json.loads(r.result_json),
                "formData":   json.loads(r.form_json) if r.form_json else None,
            }
            for r in rows
        ]
    finally:
        db.close()


# ==============================================================
# LOCAL DEVELOPMENT SERVER
# ==============================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8002,
        reload=False,
        workers=1,
    )