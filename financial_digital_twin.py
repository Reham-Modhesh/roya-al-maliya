from dataclasses import dataclass, asdict
from typing import Dict, List, Optional

from credit_risk_adapter import CreditRiskAdapter


@dataclass
class FinancialProfile:
    monthly_income: float
    monthly_expenses: float
    current_savings: float
    current_debt: float
    monthly_debt_payments: float
    credit_score: int
    age: int
    home_ownership: int
    dependents: int = 0


@dataclass
class FinancialDecision:
    decision_type: str
    amount: float
    interest_rate: float = 0.0
    duration_months: int = 0
    decision_purpose: str = "consumption"
    asset_retention_rate: float = 0.0


class FinancialDigitalTwin:

    def __init__(
        self,
        profile: FinancialProfile,
        credit_risk_adapter: Optional[CreditRiskAdapter] = None,
    ):
        self.profile = profile
        self.credit_risk_adapter = credit_risk_adapter

    @staticmethod
    def safe_divide(
        numerator: float,
        denominator: float,
    ) -> float:

        if denominator <= 0:
            return 0.0

        return numerator / denominator

    @staticmethod
    def clamp(
        value: float,
        minimum: float,
        maximum: float,
    ) -> float:

        return max(minimum, min(value, maximum))

    def calculate_financial_indicators(
        self,
        savings: Optional[float] = None,
        debt: Optional[float] = None,
        additional_monthly_payment: float = 0.0,
        additional_asset_value: float = 0.0,
    ) -> Dict[str, float]:

        if savings is None:
            savings = self.profile.current_savings

        if debt is None:
            debt = self.profile.current_debt

        total_debt_payments = (
            self.profile.monthly_debt_payments
            + additional_monthly_payment
        )

        monthly_cash_flow = (
            self.profile.monthly_income
            - self.profile.monthly_expenses
            - total_debt_payments
        )

        expense_ratio = self.safe_divide(
            self.profile.monthly_expenses,
            self.profile.monthly_income,
        )

        debt_service_ratio = self.safe_divide(
            total_debt_payments,
            self.profile.monthly_income,
        )

        savings_rate = self.safe_divide(
            monthly_cash_flow,
            self.profile.monthly_income,
        )

        emergency_fund_months = self.safe_divide(
            savings,
            self.profile.monthly_expenses,
        )

        debt_to_annual_income = self.safe_divide(
            debt,
            self.profile.monthly_income * 12,
        )

        liquid_net_worth = savings - debt

        total_net_worth = (
            savings
            + additional_asset_value
            - debt
        )

        return {
            "monthly_cash_flow": round(monthly_cash_flow, 2),
            "expense_ratio": round(expense_ratio, 4),
            "debt_service_ratio": round(debt_service_ratio, 4),
            "savings_rate": round(savings_rate, 4),
            "emergency_fund_months": round(
                emergency_fund_months,
                2,
            ),
            "debt_to_annual_income": round(
                debt_to_annual_income,
                4,
            ),
            "liquid_net_worth": round(
                liquid_net_worth,
                2,
            ),
            "total_net_worth": round(
                total_net_worth,
                2,
            ),
        }

    def calculate_stability_score(
        self,
        savings: Optional[float] = None,
        debt: Optional[float] = None,
        additional_monthly_payment: float = 0.0,
        additional_asset_value: float = 0.0,
    ) -> float:

        indicators = self.calculate_financial_indicators(
            savings=savings,
            debt=debt,
            additional_monthly_payment=additional_monthly_payment,
            additional_asset_value=additional_asset_value,
        )

        cash_flow_ratio = self.safe_divide(
            indicators["monthly_cash_flow"],
            self.profile.monthly_income,
        )

        cash_flow_component = self.clamp(
            cash_flow_ratio / 0.30,
            0.0,
            1.0,
        )

        emergency_component = self.clamp(
            indicators["emergency_fund_months"] / 6.0,
            0.0,
            1.0,
        )

        debt_service_component = 1.0 - self.clamp(
            indicators["debt_service_ratio"] / 0.50,
            0.0,
            1.0,
        )

        debt_income_component = 1.0 - self.clamp(
            indicators["debt_to_annual_income"] / 1.0,
            0.0,
            1.0,
        )

        credit_component = self.clamp(
            (self.profile.credit_score - 300) / 550,
            0.0,
            1.0,
        )

        if indicators["total_net_worth"] >= 0:

            net_worth_component = self.clamp(
                self.safe_divide(
                    indicators["total_net_worth"],
                    self.profile.monthly_income * 12,
                ),
                0.0,
                1.0,
            )

        else:

            negative_net_worth_ratio = self.safe_divide(
                abs(indicators["total_net_worth"]),
                self.profile.monthly_income * 12,
            )

            net_worth_component = 1.0 - self.clamp(
                negative_net_worth_ratio,
                0.0,
                1.0,
            )

        score = (
            cash_flow_component * 25
            + emergency_component * 20
            + debt_service_component * 20
            + debt_income_component * 15
            + credit_component * 10
            + net_worth_component * 10
        )

        return round(
            self.clamp(score, 0.0, 100.0),
            2,
        )

    def assess_credit_risk(
        self,
        debt: Optional[float] = None,
    ) -> Dict:

        if self.credit_risk_adapter is None:

            return {
                "available": False,
                "reason": (
                    "Credit risk model is not configured."
                ),
            }

        if debt is None:
            debt = self.profile.current_debt

        annual_income = (
            self.profile.monthly_income * 12
        )

        debt_to_income_ratio = self.safe_divide(
            debt,
            annual_income,
        )

        prediction = self.credit_risk_adapter.predict(
            age=self.profile.age,
            annual_income=annual_income,
            home_ownership=self.profile.home_ownership,
            debt_to_income_ratio=debt_to_income_ratio,
        )

        return {
            "available": True,
            "debt_to_income_ratio": round(
                debt_to_income_ratio,
                4,
            ),
            "credit_score_prediction": (
                prediction["credit_score"]
            ),
            "loan_default_prediction": (
                prediction["loan_default"]
            ),
        }

    @staticmethod
    def calculate_monthly_loan_payment(
        principal: float,
        annual_interest_rate: float,
        duration_months: int,
    ) -> float:

        if principal <= 0:
            return 0.0

        if duration_months <= 0:
            raise ValueError(
                "duration_months must be greater than zero."
            )

        monthly_rate = (
            annual_interest_rate / 100 / 12
        )

        if monthly_rate == 0:
            return principal / duration_months

        return (
            principal
            * monthly_rate
            * (1 + monthly_rate) ** duration_months
            / (
                (1 + monthly_rate) ** duration_months
                - 1
            )
        )

    @staticmethod
    def calculate_remaining_loan_balance(
        principal: float,
        annual_interest_rate: float,
        duration_months: int,
        months_elapsed: int,
    ) -> float:

        if months_elapsed >= duration_months:
            return 0.0

        monthly_rate = (
            annual_interest_rate / 100 / 12
        )

        if monthly_rate == 0:

            paid_principal = (
                principal
                / duration_months
                * months_elapsed
            )

            return max(
                0.0,
                principal - paid_principal,
            )

        payment = (
            FinancialDigitalTwin
            .calculate_monthly_loan_payment(
                principal,
                annual_interest_rate,
                duration_months,
            )
        )

        balance = principal

        for _ in range(months_elapsed):

            interest_payment = (
                balance * monthly_rate
            )

            principal_payment = (
                payment - interest_payment
            )

            balance -= principal_payment
            balance = max(0.0, balance)

        return balance

    @staticmethod
    def calculate_retained_asset_value(
        decision: FinancialDecision,
        months_elapsed: int,
    ) -> float:

        initial_asset_value = (
            decision.amount
            * decision.asset_retention_rate
        )

        if initial_asset_value <= 0:
            return 0.0

        purpose = (
            decision.decision_purpose
            .strip()
            .lower()
        )

        annual_change_rates = {
            "car": -0.15,
            "home": 0.02,
            "investment": 0.05,
            "education": -1.0,
            "business": -0.10,
            "consumption": -1.0,
        }

        annual_rate = annual_change_rates.get(
            purpose,
            -0.10,
        )

        if annual_rate <= -1.0:
            return 0.0

        years_elapsed = (
            months_elapsed / 12
        )

        future_asset_value = (
            initial_asset_value
            * (1 + annual_rate) ** years_elapsed
        )

        return max(
            0.0,
            future_asset_value,
        )

    def simulate_baseline(
        self,
        horizons: List[int],
    ) -> Dict:

        baseline = {}

        normal_monthly_cash_flow = (
            self.profile.monthly_income
            - self.profile.monthly_expenses
            - self.profile.monthly_debt_payments
        )

        for months in horizons:

            projected_savings = max(
                0.0,
                self.profile.current_savings
                + normal_monthly_cash_flow * months,
            )

            projected_debt = (
                self.profile.current_debt
            )

            indicators = (
                self.calculate_financial_indicators(
                    savings=projected_savings,
                    debt=projected_debt,
                )
            )

            stability_score = (
                self.calculate_stability_score(
                    savings=projected_savings,
                    debt=projected_debt,
                )
            )

            baseline[f"{months}_months"] = {

                "projected_savings": round(
                    projected_savings,
                    2,
                ),

                "projected_debt": round(
                    projected_debt,
                    2,
                ),

                "total_net_worth": (
                    indicators["total_net_worth"]
                ),

                "monthly_cash_flow": (
                    indicators["monthly_cash_flow"]
                ),

                "stability_score": (
                    stability_score
                ),

                "financial_indicators": indicators,
            }

        return baseline

    def calculate_decision_risk_score(
        self,
        decision_indicators: Dict,
        baseline_indicators: Dict,
        decision_stability_score: float,
        baseline_stability_score: float,
        ml_default_probability: float,
    ) -> Dict:

        debt_service_ratio = (
            decision_indicators[
                "debt_service_ratio"
            ]
        )

        debt_burden_risk = self.clamp(
            debt_service_ratio / 0.50,
            0.0,
            1.0,
        )

        monthly_cash_flow = (
            decision_indicators[
                "monthly_cash_flow"
            ]
        )

        cash_flow_risk = 1.0 - self.clamp(
            self.safe_divide(
                monthly_cash_flow,
                self.profile.monthly_income * 0.30,
            ),
            0.0,
            1.0,
        )

        emergency_fund_risk = (
            1.0
            - self.clamp(
                decision_indicators[
                    "emergency_fund_months"
                ] / 6.0,
                0.0,
                1.0,
            )
        )

        net_worth_difference = (
            decision_indicators[
                "total_net_worth"
            ]
            - baseline_indicators[
                "total_net_worth"
            ]
        )

        net_worth_loss_ratio = (
            self.safe_divide(
                max(
                    0.0,
                    -net_worth_difference,
                ),
                self.profile.monthly_income * 12,
            )
        )

        net_worth_risk = self.clamp(
            net_worth_loss_ratio,
            0.0,
            1.0,
        )

        stability_loss = (
            baseline_stability_score
            - decision_stability_score
        )

        stability_risk = self.clamp(
            stability_loss / 40.0,
            0.0,
            1.0,
        )

        ml_risk = self.clamp(
            ml_default_probability,
            0.0,
            1.0,
        )

        combined_risk = (
            debt_burden_risk * 0.25
            + cash_flow_risk * 0.20
            + emergency_fund_risk * 0.15
            + net_worth_risk * 0.15
            + stability_risk * 0.10
            + ml_risk * 0.15
        )

        risk_score = round(
            self.clamp(
                combined_risk * 100,
                0.0,
                100.0,
            ),
            2,
        )

        # -----------------------------------------------
        # BASE CLASSIFICATION
        # -----------------------------------------------

        if risk_score >= 70:
            risk_level = "HIGH"

        elif risk_score >= 40:
            risk_level = "MODERATE"

        else:
            risk_level = "LOW"

        # -----------------------------------------------
        # RISK GUARDRAILS
        # -----------------------------------------------
        # Critical deterioration cannot be hidden by
        # averaging multiple financial risk components.

        moderate_guardrail_triggered = (
            stability_loss >= 15
            or debt_burden_risk >= 0.45
            or net_worth_loss_ratio >= 0.20
            or ml_default_probability >= 0.30
        )

        high_guardrail_triggered = (
            decision_indicators[
                "monthly_cash_flow"
            ] < 0
            or debt_burden_risk >= 0.70
            or stability_loss >= 35
            or net_worth_loss_ratio >= 0.75
            or ml_default_probability >= 0.60
        )

        if high_guardrail_triggered:

            risk_level = "HIGH"

        elif (
            moderate_guardrail_triggered
            and risk_level == "LOW"
        ):

            risk_level = "MODERATE"

        return {

            "risk_score": risk_score,

            "risk_level": risk_level,

            "guardrails": {

                "moderate_guardrail_triggered": (
                    moderate_guardrail_triggered
                ),

                "high_guardrail_triggered": (
                    high_guardrail_triggered
                ),
            },

            "components": {

                "debt_burden_risk": round(
                    debt_burden_risk * 100,
                    2,
                ),

                "cash_flow_risk": round(
                    cash_flow_risk * 100,
                    2,
                ),

                "emergency_fund_risk": round(
                    emergency_fund_risk * 100,
                    2,
                ),

                "net_worth_risk": round(
                    net_worth_risk * 100,
                    2,
                ),

                "stability_risk": round(
                    stability_risk * 100,
                    2,
                ),

                "ml_default_risk": round(
                    ml_risk * 100,
                    2,
                ),
            },
        }

    def generate_recommendation(
        self,
        risk_assessment: Dict,
        decision_indicators: Dict,
        net_worth_difference: float,
    ) -> str:

        risk_level = (
            risk_assessment["risk_level"]
        )

        risk_score = (
            risk_assessment["risk_score"]
        )

        if (
            decision_indicators[
                "monthly_cash_flow"
            ] < 0
        ):

            return (
                "The decision produces negative monthly "
                "cash flow and may not be financially "
                "sustainable. Reduce the decision amount "
                "or increase the repayment duration."
            )

        if risk_level == "HIGH":

            return (
                f"The decision has a high financial risk "
                f"classification with a weighted score of "
                f"{risk_score}. Significant deterioration "
                f"was detected in one or more critical "
                f"financial indicators. Consider a smaller "
                f"amount, lower financing cost, or an "
                f"alternative decision."
            )

        if risk_level == "MODERATE":

            if net_worth_difference < 0:

                return (
                    f"The decision has a moderate financial "
                    f"risk classification with a weighted "
                    f"score of {risk_score}. Although the "
                    f"monthly payments may be manageable, "
                    f"the decision weakens projected net "
                    f"worth or other critical financial "
                    f"indicators. Compare alternative "
                    f"scenarios before proceeding."
                )

            return (
                f"The decision has a moderate financial "
                f"risk classification with a weighted "
                f"score of {risk_score}. Compare smaller "
                f"amounts or alternative repayment "
                f"durations before proceeding."
            )

        return (
            f"The decision has a low combined risk score "
            f"of {risk_score} under the current simulation "
            f"assumptions. It appears financially "
            f"manageable, although alternative scenarios "
            f"should still be compared."
        )

    def simulate_loan_decision(
        self,
        decision: FinancialDecision,
        horizons: Optional[List[int]] = None,
    ) -> Dict:

        if horizons is None:
            horizons = [3, 6, 12]

        if (
            decision.decision_type
            .strip()
            .lower()
            != "loan"
        ):
            raise ValueError(
                "The current version supports "
                "loan decisions only."
            )

        if not (
            0.0
            <= decision.asset_retention_rate
            <= 1.0
        ):
            raise ValueError(
                "asset_retention_rate must be "
                "between 0 and 1."
            )

        monthly_payment = (
            self.calculate_monthly_loan_payment(
                principal=decision.amount,
                annual_interest_rate=(
                    decision.interest_rate
                ),
                duration_months=(
                    decision.duration_months
                ),
            )
        )

        total_payment = (
            monthly_payment
            * decision.duration_months
        )

        total_interest_cost = (
            total_payment - decision.amount
        )

        before_indicators = (
            self.calculate_financial_indicators()
        )

        before_stability = (
            self.calculate_stability_score()
        )

        before_credit_risk = (
            self.assess_credit_risk()
        )

        baseline = (
            self.simulate_baseline(horizons)
        )

        decision_simulation = {}

        monthly_cash_flow_after_decision = (
            self.profile.monthly_income
            - self.profile.monthly_expenses
            - self.profile.monthly_debt_payments
            - monthly_payment
        )

        for months in horizons:

            projected_savings = max(
                0.0,
                self.profile.current_savings
                + monthly_cash_flow_after_decision
                * months,
            )

            remaining_new_loan = (
                self.calculate_remaining_loan_balance(
                    principal=decision.amount,
                    annual_interest_rate=(
                        decision.interest_rate
                    ),
                    duration_months=(
                        decision.duration_months
                    ),
                    months_elapsed=months,
                )
            )

            projected_total_debt = (
                self.profile.current_debt
                + remaining_new_loan
            )

            retained_asset_value = (
                self.calculate_retained_asset_value(
                    decision=decision,
                    months_elapsed=months,
                )
            )

            indicators = (
                self.calculate_financial_indicators(
                    savings=projected_savings,
                    debt=projected_total_debt,
                    additional_monthly_payment=(
                        monthly_payment
                    ),
                    additional_asset_value=(
                        retained_asset_value
                    ),
                )
            )

            stability_score = (
                self.calculate_stability_score(
                    savings=projected_savings,
                    debt=projected_total_debt,
                    additional_monthly_payment=(
                        monthly_payment
                    ),
                    additional_asset_value=(
                        retained_asset_value
                    ),
                )
            )

            future_credit_risk = (
                self.assess_credit_risk(
                    debt=projected_total_debt,
                )
            )

            ml_default_probability = (
                future_credit_risk[
                    "loan_default_prediction"
                ][
                    "default_probability"
                ]
            )

            baseline_period = (
                baseline[
                    f"{months}_months"
                ]
            )

            risk_assessment = (
                self.calculate_decision_risk_score(
                    decision_indicators=indicators,
                    baseline_indicators=(
                        baseline_period[
                            "financial_indicators"
                        ]
                    ),
                    decision_stability_score=(
                        stability_score
                    ),
                    baseline_stability_score=(
                        baseline_period[
                            "stability_score"
                        ]
                    ),
                    ml_default_probability=(
                        ml_default_probability
                    ),
                )
            )

            decision_simulation[
                f"{months}_months"
            ] = {

                "projected_savings": round(
                    projected_savings,
                    2,
                ),

                "remaining_new_loan_balance": round(
                    remaining_new_loan,
                    2,
                ),

                "projected_total_debt": round(
                    projected_total_debt,
                    2,
                ),

                "retained_asset_value": round(
                    retained_asset_value,
                    2,
                ),

                "total_net_worth": (
                    indicators[
                        "total_net_worth"
                    ]
                ),

                "monthly_cash_flow": (
                    indicators[
                        "monthly_cash_flow"
                    ]
                ),

                "stability_score": (
                    stability_score
                ),

                "financial_indicators": indicators,

                "ml_credit_risk": (
                    future_credit_risk
                ),

                "decision_risk": (
                    risk_assessment
                ),

                "comparison_to_baseline": {

                    "savings_difference": round(
                        projected_savings
                        - baseline_period[
                            "projected_savings"
                        ],
                        2,
                    ),

                    "debt_difference": round(
                        projected_total_debt
                        - baseline_period[
                            "projected_debt"
                        ],
                        2,
                    ),

                    "net_worth_difference": round(
                        indicators[
                            "total_net_worth"
                        ]
                        - baseline_period[
                            "total_net_worth"
                        ],
                        2,
                    ),

                    "stability_score_difference": round(
                        stability_score
                        - baseline_period[
                            "stability_score"
                        ],
                        2,
                    ),
                },
            }

        final_horizon = (
            f"{max(horizons)}_months"
        )

        final_result = (
            decision_simulation[
                final_horizon
            ]
        )

        final_baseline = (
            baseline[
                final_horizon
            ]
        )

        final_net_worth_difference = (
            final_result[
                "comparison_to_baseline"
            ][
                "net_worth_difference"
            ]
        )

        final_recommendation = (
            self.generate_recommendation(
                risk_assessment=(
                    final_result[
                        "decision_risk"
                    ]
                ),
                decision_indicators=(
                    final_result[
                        "financial_indicators"
                    ]
                ),
                net_worth_difference=(
                    final_net_worth_difference
                ),
            )
        )

        return {

            "financial_profile": (
                asdict(self.profile)
            ),

            "decision": (
                asdict(decision)
            ),

            "before_decision": {

                "stability_score": (
                    before_stability
                ),

                "financial_indicators": (
                    before_indicators
                ),

                "ml_credit_risk": (
                    before_credit_risk
                ),
            },

            "loan_details": {

                "monthly_payment": round(
                    monthly_payment,
                    2,
                ),

                "total_payment": round(
                    total_payment,
                    2,
                ),

                "total_interest_cost": round(
                    total_interest_cost,
                    2,
                ),

                "initial_retained_asset_value": round(
                    decision.amount
                    * decision.asset_retention_rate,
                    2,
                ),
            },

            "baseline_without_decision": baseline,

            "decision_simulation": (
                decision_simulation
            ),

            "summary": {

                "comparison_horizon_months": (
                    max(horizons)
                ),

                "baseline_stability_score": (
                    final_baseline[
                        "stability_score"
                    ]
                ),

                "decision_stability_score": (
                    final_result[
                        "stability_score"
                    ]
                ),

                "stability_score_difference": (
                    final_result[
                        "comparison_to_baseline"
                    ][
                        "stability_score_difference"
                    ]
                ),

                "baseline_net_worth": (
                    final_baseline[
                        "total_net_worth"
                    ]
                ),

                "decision_net_worth": (
                    final_result[
                        "total_net_worth"
                    ]
                ),

                "net_worth_difference": (
                    final_net_worth_difference
                ),

                "final_ml_default_probability": (
                    final_result[
                        "ml_credit_risk"
                    ][
                        "loan_default_prediction"
                    ][
                        "default_probability"
                    ]
                ),

                "decision_risk_score": (
                    final_result[
                        "decision_risk"
                    ][
                        "risk_score"
                    ]
                ),

                "risk_level": (
                    final_result[
                        "decision_risk"
                    ][
                        "risk_level"
                    ]
                ),

                "guardrails": (
                    final_result[
                        "decision_risk"
                    ][
                        "guardrails"
                    ]
                ),

                "risk_components": (
                    final_result[
                        "decision_risk"
                    ][
                        "components"
                    ]
                ),

                "recommendation": (
                    final_recommendation
                ),
            },
        }


if __name__ == "__main__":

    from pprint import pprint

    profile = FinancialProfile(
        monthly_income=12000,
        monthly_expenses=6000,
        current_savings=25000,
        current_debt=40000,
        monthly_debt_payments=1000,
        credit_score=680,
        age=30,
        home_ownership=1,
        dependents=2,
    )

    decision = FinancialDecision(
        decision_type="loan",
        amount=100000,
        interest_rate=5,
        duration_months=60,
        decision_purpose="car",
        asset_retention_rate=0.85,
    )

    credit_adapter = CreditRiskAdapter()

    twin = FinancialDigitalTwin(
        profile=profile,
        credit_risk_adapter=credit_adapter,
    )

    result = twin.simulate_loan_decision(
        decision
    )

    print("=" * 60)
    print("ML RISK EVOLUTION")
    print("=" * 60)

    print(
        "Before Decision:",
        result[
            "before_decision"
        ][
            "ml_credit_risk"
        ][
            "loan_default_prediction"
        ][
            "default_probability"
        ],
    )

    for period, simulation in (
        result[
            "decision_simulation"
        ].items()
    ):

        print(
            period,
            "| ML Default:",
            simulation[
                "ml_credit_risk"
            ][
                "loan_default_prediction"
            ][
                "default_probability"
            ],
            "| Risk Score:",
            simulation[
                "decision_risk"
            ][
                "risk_score"
            ],
            "| Final Level:",
            simulation[
                "decision_risk"
            ][
                "risk_level"
            ],
            "| Guardrails:",
            simulation[
                "decision_risk"
            ][
                "guardrails"
            ],
        )

    print("\n" + "=" * 60)
    print("FINAL SUMMARY")
    print("=" * 60)

    pprint(result["summary"])