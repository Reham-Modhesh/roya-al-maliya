from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from datetime import datetime

from database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)

    annual_income = Column(Float, nullable=False)
    total_debt = Column(Float, nullable=False)

    education_level = Column(String, nullable=False)
    location = Column(String, nullable=False)

    financial_health_score = Column(Float, nullable=True)
    default_probability = Column(Float, nullable=True)
    credit_bracket = Column(String, nullable=True)
    
    current_savings = Column(Float, nullable=False, default=0.0)
    monthly_debt_payments = Column(Float, nullable=False, default=0.0)
    credit_score = Column(Integer, nullable=False, default=650)

    # Auth fields (nullable for backward compatibility with existing rows)
    email = Column(String, nullable=True, unique=False, index=True)
    password_hash = Column(String, nullable=True)
    role = Column(String, nullable=False, default='user')

    created_at = Column(DateTime, default=datetime.utcnow)


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False)
    confidence = Column(Float, nullable=True)
    # User-confirmed category — set when the user corrects or confirms the AI prediction.
    # NULL means the user has not reviewed this expense yet.
    confirmed_category = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Simulation(Base):
    __tablename__ = "simulations"

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("user_profiles.id"), nullable=False, index=True)
    sim_type    = Column(String, nullable=False)   # 'Home Purchase', 'Loan', 'Car Purchase', etc.
    risk_level  = Column(String, nullable=True)    # 'Low', 'Medium', 'High'
    result_json = Column(Text, nullable=False)     # JSON-serialised API result
    form_json   = Column(Text, nullable=True)      # JSON-serialised form inputs
    created_at  = Column(DateTime, default=datetime.utcnow)
