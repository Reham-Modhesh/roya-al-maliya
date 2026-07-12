from typing import Dict, Any


class InvestmentSuitabilityEngine:
    """
    AI Investment Suitability & Allocation Engine

    Uses the user's financial profile to determine:

    1. Financial capacity to invest
    2. Risk tolerance profile
    3. Recommended monthly investment amount
    4. Suggested asset allocation
    5. Suitability score
    6. Human-readable recommendation
    """

    def __init__(self):
        pass

    # =========================================================
    # Utility
    # =========================================================

    @staticmethod
    def _clamp(value: float, minimum: float, maximum: float) -> float:
        return max(minimum, min(value, maximum))

    # =========================================================
    # Calculate Financial Metrics
    # =========================================================

    def calculate_metrics(
        self,
        monthly_income: float,
        monthly_expenses: float,
        current_savings: float,
        current_debt: float,
        monthly_debt_payments: float,
    ) -> Dict[str, float]:

        disposable_income = monthly_income - monthly_expenses

        net_monthly_cashflow = (
            monthly_income
            - monthly_expenses
            - monthly_debt_payments
        )

        if monthly_income > 0:
            debt_to_income_ratio = (
                monthly_debt_payments / monthly_income
            )
        else:
            debt_to_income_ratio = 1.0

        if monthly_expenses > 0:
            emergency_fund_months = (
                current_savings / monthly_expenses
            )
        else:
            emergency_fund_months = 0.0

        savings_rate = (
            net_monthly_cashflow / monthly_income
            if monthly_income > 0
            else 0.0
        )

        return {
            "disposable_income": round(disposable_income, 2),
            "net_monthly_cashflow": round(net_monthly_cashflow, 2),
            "debt_to_income_ratio": round(debt_to_income_ratio, 4),
            "emergency_fund_months": round(emergency_fund_months, 2),
            "savings_rate": round(savings_rate, 4),
        }

    # =========================================================
    # Determine Risk Tolerance
    # =========================================================

    def determine_risk_profile(
        self, age: int, credit_score: float, financial_health_score: float,
        debt_to_income_ratio: float, emergency_fund_months: float,
        net_monthly_cashflow: float,
    ) -> Dict[str, Any]:
        score = 40.0

        if age < 25: score += 15
        elif age <= 35: score += 12
        elif age <= 45: score += 7
        elif age <= 55: score += 2
        elif age <= 65: score -= 5
        else: score -= 12

        if credit_score >= 750: score += 10
        elif credit_score >= 700: score += 7
        elif credit_score >= 650: score += 3
        elif credit_score >= 550: score -= 5
        else: score -= 12

        if financial_health_score >= 85: score += 12
        elif financial_health_score >= 70: score += 7
        elif financial_health_score >= 55: score += 2
        elif financial_health_score >= 40: score -= 7
        else: score -= 15

        if debt_to_income_ratio <= 0.10: score += 8
        elif debt_to_income_ratio <= 0.20: score += 4
        elif debt_to_income_ratio <= 0.35: score -= 5
        elif debt_to_income_ratio <= 0.50: score -= 15
        else: score -= 25

        if emergency_fund_months >= 6: score += 10
        elif emergency_fund_months >= 3: score += 5
        elif emergency_fund_months >= 1: score -= 8
        else: score -= 20

        if net_monthly_cashflow <= 0: score -= 25
        elif net_monthly_cashflow < 1000: score -= 8
        elif net_monthly_cashflow < 3000: score += 2
        elif net_monthly_cashflow < 5000: score += 5
        else: score += 8

        if net_monthly_cashflow <= 0: score = min(score, 30)
        if emergency_fund_months < 1: score = min(score, 45)
        if debt_to_income_ratio > 0.50: score = min(score, 40)
        if financial_health_score < 40: score = min(score, 35)

        risk_score = self._clamp(score, 0, 100)

        if risk_score >= 80: risk_profile = "Aggressive"
        elif risk_score >= 60: risk_profile = "Growth"
        elif risk_score >= 40: risk_profile = "Balanced"
        else: risk_profile = "Conservative"

        return {"risk_score": round(risk_score, 2), "risk_profile": risk_profile}

    # =========================================================
    # Calculate Investment Capacity
    # =========================================================

    def calculate_investment_capacity(
        self, net_monthly_cashflow: float, emergency_fund_months: float,
        debt_to_income_ratio: float, risk_profile: str,
    ) -> Dict[str, Any]:
        if net_monthly_cashflow <= 0: investment_rate = 0.0
        elif emergency_fund_months < 1: investment_rate = 0.05
        elif debt_to_income_ratio >= 0.50: investment_rate = 0.05
        elif emergency_fund_months < 3: investment_rate = 0.10
        elif debt_to_income_ratio >= 0.35: investment_rate = 0.15
        else:
            profile_rates = {"Conservative": 0.15, "Balanced": 0.20, "Growth": 0.30, "Aggressive": 0.35}
            investment_rate = profile_rates.get(risk_profile, 0.20)
            if emergency_fund_months < 6: investment_rate = min(investment_rate, 0.25)
            if debt_to_income_ratio >= 0.20: investment_rate = min(investment_rate, 0.20)
        recommended_monthly_investment = net_monthly_cashflow * investment_rate
        return {"investment_rate": round(investment_rate, 4),
                "recommended_monthly_investment": round(max(recommended_monthly_investment, 0), 2)}

    # =========================================================
    # Asset Allocation
    # =========================================================

    def generate_asset_allocation(
        self,
        risk_profile: str,
    ) -> Dict[str, float]:

        allocations = {
            "Conservative": {
                "cash": 20,
                "sukuk_bonds": 55,
                "equity_funds": 15,
                "reit_funds": 10,
            },

            "Balanced": {
                "cash": 10,
                "sukuk_bonds": 35,
                "equity_funds": 35,
                "reit_funds": 20,
            },

            "Growth": {
                "cash": 5,
                "sukuk_bonds": 20,
                "equity_funds": 55,
                "reit_funds": 20,
            },

            "Aggressive": {
                "cash": 5,
                "sukuk_bonds": 10,
                "equity_funds": 70,
                "reit_funds": 15,
            },
        }

        return allocations[risk_profile]

    # =========================================================
    # Suitability Score
    # =========================================================

    def calculate_suitability_score(
        self,
        financial_health_score: float,
        debt_to_income_ratio: float,
        emergency_fund_months: float,
        net_monthly_cashflow: float,
        monthly_income: float,
    ) -> float:

        # Financial Health: 30 points
        health_component = (
            self._clamp(
                financial_health_score,
                0,
                100,
            ) / 100
        ) * 30

        # Emergency Fund: 25 points
        emergency_component = (
            self._clamp(
                emergency_fund_months,
                0,
                6,
            ) / 6
        ) * 25

        # Debt Burden: 25 points
        debt_component = (
            1
            - (
                self._clamp(
                    debt_to_income_ratio,
                    0,
                    0.60,
                ) / 0.60
            )
        ) * 25

        # Positive Cashflow Strength: 20 points
        if monthly_income > 0:
            cashflow_ratio = (
                net_monthly_cashflow / monthly_income
            )
        else:
            cashflow_ratio = 0.0

        cashflow_component = (
            self._clamp(
                cashflow_ratio,
                0,
                0.30,
            ) / 0.30
        ) * 20

        score = (
            health_component
            + emergency_component
            + debt_component
            + cashflow_component
        )

        # Hard Financial Constraints
        if net_monthly_cashflow <= 0:
            score = min(score, 25)

        elif emergency_fund_months < 1:
            score = min(score, 45)

        elif debt_to_income_ratio >= 0.50:
            score = min(score, 50)

        return round(
            self._clamp(score, 0, 100),
            2,
        )

    # =========================================================
    # Recommendation
    # =========================================================

    def generate_recommendation(
        self,
        risk_profile: str,
        investment_amount: float,
        emergency_fund_months: float,
        debt_to_income_ratio: float,
    ) -> str:

        if investment_amount <= 0:
            return (
                "Investment is not currently recommended because "
                "the user's monthly financial cashflow does not "
                "provide sufficient investment capacity."
            )

        if emergency_fund_months < 1:
            return (
                "Investment capacity is currently limited. "
                "Priority should be given to building an emergency "
                "fund before significantly increasing investment exposure."
            )

        if debt_to_income_ratio >= 0.50:
            return (
                "The user's debt burden is high. "
                "A small investment allocation may be maintained, "
                "but reducing debt should remain the primary "
                "financial priority."
            )

        return (
            f"The user's financial profile supports a "
            f"{risk_profile.lower()} investment strategy. "
            f"A monthly investment of approximately SAR "
            f"{investment_amount:,.2f} may be considered while "
            f"maintaining sufficient liquidity and monitoring debt exposure."
        )

    # =========================================================
    # Main Evaluation Method
    # =========================================================

    def evaluate(
        self,
        profile: Dict[str, Any],
    ) -> Dict[str, Any]:

        monthly_income = float(profile["monthly_income"])
        monthly_expenses = float(profile["monthly_expenses"])
        current_savings = float(profile["current_savings"])
        current_debt = float(profile["current_debt"])
        monthly_debt_payments = float(
            profile["monthly_debt_payments"]
        )

        age = int(profile["age"])
        credit_score = float(profile["credit_score"])
        financial_health_score = float(
            profile["financial_health_score"]
        )

        # Calculate Financial Metrics
        metrics = self.calculate_metrics(
            monthly_income=monthly_income,
            monthly_expenses=monthly_expenses,
            current_savings=current_savings,
            current_debt=current_debt,
            monthly_debt_payments=monthly_debt_payments,
        )

        # Determine Risk Profile
        risk_result = self.determine_risk_profile(
            age=age,
            credit_score=credit_score,
            financial_health_score=financial_health_score,
            debt_to_income_ratio=metrics["debt_to_income_ratio"],
            emergency_fund_months=metrics["emergency_fund_months"],
            net_monthly_cashflow=metrics["net_monthly_cashflow"],
        )

        # Calculate Investment Capacity
        capacity = self.calculate_investment_capacity(
            net_monthly_cashflow=metrics["net_monthly_cashflow"],
            emergency_fund_months=metrics["emergency_fund_months"],
            debt_to_income_ratio=metrics["debt_to_income_ratio"],
            risk_profile=risk_result["risk_profile"],
        )

        # Generate Asset Allocation
        allocation = self.generate_asset_allocation(
            risk_result["risk_profile"]
        )

        # Calculate Suitability Score
        suitability_score = self.calculate_suitability_score(
            financial_health_score=financial_health_score,
            debt_to_income_ratio=metrics["debt_to_income_ratio"],
            emergency_fund_months=metrics["emergency_fund_months"],
            net_monthly_cashflow=metrics["net_monthly_cashflow"],
            monthly_income=monthly_income,
        )

        # Generate Recommendation
        recommendation = self.generate_recommendation(
            risk_profile=risk_result["risk_profile"],
            investment_amount=capacity[
                "recommended_monthly_investment"
            ],
            emergency_fund_months=metrics[
                "emergency_fund_months"
            ],
            debt_to_income_ratio=metrics[
                "debt_to_income_ratio"
            ],
        )

        return {
            "suitability_score": suitability_score,
            "risk_score": risk_result["risk_score"],
            "risk_profile": risk_result["risk_profile"],
            "recommended_monthly_investment": capacity[
                "recommended_monthly_investment"
            ],
            "investment_rate": capacity["investment_rate"],
            "asset_allocation": allocation,
            "financial_metrics": metrics,
            "recommendation": recommendation,
        }