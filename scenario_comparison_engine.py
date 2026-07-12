from dataclasses import dataclass, asdict
from typing import Dict, List
from pprint import pprint

from financial_digital_twin import (
    FinancialProfile,
    FinancialDecision,
    FinancialDigitalTwin,
)

from credit_risk_adapter import CreditRiskAdapter


@dataclass
class ScenarioConfiguration:
    amounts: List[float]
    durations_months: List[int]
    interest_rate: float
    decision_purpose: str
    asset_retention_rate: float
    comparison_horizon_months: int = 12
    near_optimal_threshold: float = 2.0
    max_near_optimal_alternatives: int = 3


class ScenarioComparisonEngine:

    RISK_LEVEL_PRIORITY = {
        "LOW": 0,
        "MODERATE": 1,
        "HIGH": 2,
    }

    def __init__(
        self,
        twin: FinancialDigitalTwin,
    ):
        self.twin = twin

    # ==========================================================
    # SCENARIO GENERATION
    # ==========================================================

    def generate_scenarios(
        self,
        configuration: ScenarioConfiguration,
    ) -> List[FinancialDecision]:

        scenarios = []

        for amount in configuration.amounts:

            for duration in configuration.durations_months:

                scenario = FinancialDecision(
                    decision_type="loan",
                    amount=amount,
                    interest_rate=configuration.interest_rate,
                    duration_months=duration,
                    decision_purpose=configuration.decision_purpose,
                    asset_retention_rate=configuration.asset_retention_rate,
                )

                scenarios.append(scenario)

        return scenarios

    # ==========================================================
    # SCENARIO EVALUATION
    # ==========================================================

    def evaluate_scenario(
        self,
        scenario_id: str,
        decision: FinancialDecision,
        comparison_horizon_months: int,
    ) -> Dict:

        horizons = sorted(
            set([
                3,
                6,
                comparison_horizon_months,
            ])
        )

        result = self.twin.simulate_loan_decision(
            decision=decision,
            horizons=horizons,
        )

        summary = result["summary"]

        final_period = result[
            "decision_simulation"
        ][
            f"{comparison_horizon_months}_months"
        ]

        baseline_period = result[
            "baseline_without_decision"
        ][
            f"{comparison_horizon_months}_months"
        ]

        return {
            "scenario_id": scenario_id,

            "decision": asdict(decision),

            "monthly_payment": (
                result["loan_details"][
                    "monthly_payment"
                ]
            ),

            "total_interest_cost": (
                result["loan_details"][
                    "total_interest_cost"
                ]
            ),

            "monthly_cash_flow": (
                final_period[
                    "monthly_cash_flow"
                ]
            ),

            "retained_asset_value": (
                final_period[
                    "retained_asset_value"
                ]
            ),

            "risk_score": (
                summary[
                    "decision_risk_score"
                ]
            ),

            "risk_level": (
                summary[
                    "risk_level"
                ]
            ),

            "risk_priority": (
                self.RISK_LEVEL_PRIORITY[
                    summary["risk_level"]
                ]
            ),

            "stability_score": (
                summary[
                    "decision_stability_score"
                ]
            ),

            "stability_difference": (
                summary[
                    "stability_score_difference"
                ]
            ),

            "net_worth": (
                summary[
                    "decision_net_worth"
                ]
            ),

            "net_worth_difference": (
                summary[
                    "net_worth_difference"
                ]
            ),

            "baseline_net_worth": (
                baseline_period[
                    "total_net_worth"
                ]
            ),

            "ml_default_probability": (
                summary[
                    "final_ml_default_probability"
                ]
            ),

            "guardrails": (
                summary[
                    "guardrails"
                ]
            ),

            "recommendation": (
                summary[
                    "recommendation"
                ]
            ),
        }

    # ==========================================================
    # PROFILE-AWARE SCENARIO SCORING
    # ==========================================================

    def calculate_scenario_score(
        self,
        scenario: Dict,
    ) -> Dict:

        profile = self.twin.profile

        risk_score = scenario["risk_score"]

        stability_score = scenario[
            "stability_score"
        ]

        monthly_cash_flow = scenario[
            "monthly_cash_flow"
        ]

        net_worth_difference = scenario[
            "net_worth_difference"
        ]

        baseline_net_worth = scenario[
            "baseline_net_worth"
        ]

        total_interest_cost = scenario[
            "total_interest_cost"
        ]

        decision_amount = scenario[
            "decision"
        ][
            "amount"
        ]

        # ------------------------------------------------------
        # 1. RISK COMPONENT
        # Lower risk is better.
        # ------------------------------------------------------

        risk_component = max(
            0.0,
            min(
                100.0,
                100.0 - risk_score,
            ),
        )

        # ------------------------------------------------------
        # 2. STABILITY COMPONENT
        # Higher stability is better.
        # ------------------------------------------------------

        stability_component = max(
            0.0,
            min(
                100.0,
                stability_score,
            ),
        )

        # ------------------------------------------------------
        # 3. CASH FLOW COMPONENT
        # Profile-aware normalization.
        #
        # Free monthly cash flow equal to 30% of income
        # receives the maximum component score.
        # ------------------------------------------------------

        target_cash_flow = max(
            profile.monthly_income * 0.30,
            1.0,
        )

        cash_flow_component = max(
            0.0,
            min(
                100.0,
                (
                    monthly_cash_flow
                    / target_cash_flow
                )
                * 100.0,
            ),
        )

        # ------------------------------------------------------
        # 4. NET WORTH COMPONENT
        #
        # Measures the financial deterioration relative
        # to the baseline financial position.
        # ------------------------------------------------------

        net_worth_reference = max(
            abs(baseline_net_worth),
            profile.monthly_income * 6,
            1.0,
        )

        if net_worth_difference >= 0:

            net_worth_component = 100.0

        else:

            net_worth_loss_ratio = min(
                abs(net_worth_difference)
                / net_worth_reference,
                1.0,
            )

            net_worth_component = (
                100.0
                * (
                    1.0
                    - net_worth_loss_ratio
                )
            )

        # ------------------------------------------------------
        # 5. FINANCING EFFICIENCY COMPONENT
        #
        # Lower interest cost relative to borrowed amount
        # receives a higher score.
        # ------------------------------------------------------

        if decision_amount <= 0:

            financing_efficiency_component = 0.0

        else:

            interest_cost_ratio = min(
                total_interest_cost
                / decision_amount,
                1.0,
            )

            financing_efficiency_component = (
                100.0
                * (
                    1.0
                    - interest_cost_ratio
                )
            )

        # ------------------------------------------------------
        # 6. BASE PROFILE-AWARE SCORE
        # ------------------------------------------------------

        base_score = (
            risk_component * 0.30
            + stability_component * 0.25
            + cash_flow_component * 0.20
            + net_worth_component * 0.15
            + financing_efficiency_component * 0.10
        )

        # ------------------------------------------------------
        # 7. SAFETY PENALTIES
        # ------------------------------------------------------

        penalty = 0.0

        penalty_reasons = []

        guardrails = scenario["guardrails"]

        if guardrails[
            "moderate_guardrail_triggered"
        ]:

            penalty += 8.0

            penalty_reasons.append(
                "moderate_guardrail"
            )

        if guardrails[
            "high_guardrail_triggered"
        ]:

            penalty += 30.0

            penalty_reasons.append(
                "high_guardrail"
            )

        if scenario["risk_level"] == "HIGH":

            penalty += 15.0

            penalty_reasons.append(
                "high_risk_classification"
            )

        if monthly_cash_flow < 0:

            penalty += 25.0

            penalty_reasons.append(
                "negative_monthly_cash_flow"
            )

        scenario_score = max(
            0.0,
            base_score - penalty,
        )

        return {
            "scenario_score": round(
                scenario_score,
                2,
            ),

            "base_score": round(
                base_score,
                2,
            ),

            "penalty": round(
                penalty,
                2,
            ),

            "penalty_reasons": (
                penalty_reasons
            ),

            "score_components": {

                "risk_component": round(
                    risk_component,
                    2,
                ),

                "stability_component": round(
                    stability_component,
                    2,
                ),

                "cash_flow_component": round(
                    cash_flow_component,
                    2,
                ),

                "net_worth_component": round(
                    net_worth_component,
                    2,
                ),

                "financing_efficiency_component": round(
                    financing_efficiency_component,
                    2,
                ),
            },
        }

    # ==========================================================
    # SAFETY CHECK
    # ==========================================================

    @staticmethod
    def is_safe_candidate(
        scenario: Dict,
    ) -> bool:

        return (
            scenario["risk_level"] != "HIGH"

            and not scenario[
                "guardrails"
            ][
                "high_guardrail_triggered"
            ]

            and scenario[
                "monthly_cash_flow"
            ] >= 0
        )

    # ==========================================================
    # SCENARIO COMPARISON
    # ==========================================================

    def compare_scenarios(
        self,
        configuration: ScenarioConfiguration,
    ) -> Dict:

        decisions = self.generate_scenarios(
            configuration
        )

        evaluated_scenarios = []

        for index, decision in enumerate(
            decisions,
            start=1,
        ):

            evaluation = self.evaluate_scenario(
                scenario_id=f"SCENARIO_{index}",

                decision=decision,

                comparison_horizon_months=(
                    configuration
                    .comparison_horizon_months
                ),
            )

            score_result = (
                self.calculate_scenario_score(
                    evaluation
                )
            )

            evaluation.update(
                score_result
            )

            evaluation[
                "is_safe_candidate"
            ] = self.is_safe_candidate(
                evaluation
            )

            evaluated_scenarios.append(
                evaluation
            )

        # ------------------------------------------------------
        # SAFE CANDIDATES
        # ------------------------------------------------------

        safe_candidates = [
            scenario
            for scenario in evaluated_scenarios
            if scenario["is_safe_candidate"]
        ]

        if safe_candidates:

            winner_pool = safe_candidates

        else:

            winner_pool = evaluated_scenarios

        # ------------------------------------------------------
        # SELECT BEST SCENARIO
        # ------------------------------------------------------

        winner_pool = sorted(
            winner_pool,

            key=lambda scenario: (
                -scenario["scenario_score"],
                scenario["risk_score"],
                -scenario["stability_score"],
                -scenario["net_worth_difference"],
                scenario["monthly_payment"],
            ),
        )

        selected_best = winner_pool[0]

        # ------------------------------------------------------
        # FULL RANKING
        # ------------------------------------------------------

        ranked_scenarios = sorted(
            evaluated_scenarios,

            key=lambda scenario: (
                not scenario["is_safe_candidate"],
                -scenario["scenario_score"],
                scenario["risk_score"],
                -scenario["stability_score"],
                -scenario["net_worth_difference"],
                scenario["monthly_payment"],
            ),
        )

        for rank, scenario in enumerate(
            ranked_scenarios,
            start=1,
        ):

            scenario["rank"] = rank

        best_scenario = next(
            scenario
            for scenario in ranked_scenarios
            if scenario["scenario_id"]
            == selected_best["scenario_id"]
        )

        # ------------------------------------------------------
        # NEAR-OPTIMAL ALTERNATIVES
        # ------------------------------------------------------

        near_optimal_alternatives = [
            scenario
            for scenario in ranked_scenarios

            if (
                scenario["scenario_id"]
                != best_scenario["scenario_id"]

                and scenario[
                    "is_safe_candidate"
                ]

                and (
                    best_scenario[
                        "scenario_score"
                    ]
                    - scenario[
                        "scenario_score"
                    ]
                )
                <= configuration.near_optimal_threshold
            )
        ]

        near_optimal_alternatives = (
            near_optimal_alternatives[
                :
                configuration
                .max_near_optimal_alternatives
            ]
        )

        # ------------------------------------------------------
        # RESULT
        # ------------------------------------------------------

        return {
            "configuration": (
                asdict(configuration)
            ),

            "total_scenarios": len(
                ranked_scenarios
            ),

            "safe_scenarios_count": len(
                safe_candidates
            ),

            "best_scenario": (
                best_scenario
            ),

            "near_optimal_alternatives": (
                near_optimal_alternatives
            ),

            "ranked_scenarios": (
                ranked_scenarios
            ),

            "selection_explanation": (
                self.generate_selection_explanation(
                    best_scenario,
                    ranked_scenarios,
                )
            ),

            "tradeoff_summary": (
                self.generate_tradeoff_summary(
                    best_scenario,
                    near_optimal_alternatives,
                )
            ),
        }

    # ==========================================================
    # BEST-SCENARIO EXPLANATION
    # ==========================================================

    @staticmethod
    def generate_selection_explanation(
        best_scenario: Dict,
        ranked_scenarios: List[Dict],
    ) -> str:

        decision = best_scenario[
            "decision"
        ]

        competitors = [
            scenario
            for scenario in ranked_scenarios

            if (
                scenario["scenario_id"]
                != best_scenario["scenario_id"]

                and scenario[
                    "is_safe_candidate"
                ]
            )
        ]

        if competitors:

            score_advantage = round(
                best_scenario[
                    "scenario_score"
                ]
                - competitors[0][
                    "scenario_score"
                ],
                2,
            )

        else:

            score_advantage = 0.0

        return (
            f"The recommended scenario is a loan amount "
            f"of {decision['amount']:,.2f} over "
            f"{decision['duration_months']} months. "
            f"It achieved a profile-aware scenario score "
            f"of {best_scenario['scenario_score']} after "
            f"applying a safety penalty of "
            f"{best_scenario['penalty']}. "
            f"Its weighted decision risk score is "
            f"{best_scenario['risk_score']} with a final "
            f"classification of "
            f"{best_scenario['risk_level']}. "
            f"The projected stability score is "
            f"{best_scenario['stability_score']}, "
            f"monthly cash flow is "
            f"{best_scenario['monthly_cash_flow']:,.2f}, "
            f"and projected net worth difference versus "
            f"the baseline is "
            f"{best_scenario['net_worth_difference']:,.2f}. "
            f"The score advantage over the next safe "
            f"candidate is {score_advantage} points."
        )

    # ==========================================================
    # TRADE-OFF SUMMARY
    # ==========================================================

    @staticmethod
    def generate_tradeoff_summary(
        best_scenario: Dict,
        alternatives: List[Dict],
    ) -> List[str]:

        if not alternatives:

            return [
                (
                    "No near-optimal safe alternatives were "
                    "found within the configured score threshold."
                )
            ]

        summaries = []

        best_decision = best_scenario[
            "decision"
        ]

        for alternative in alternatives:

            alternative_decision = (
                alternative["decision"]
            )

            score_gap = round(
                best_scenario["scenario_score"]
                - alternative["scenario_score"],
                2,
            )

            payment_difference = round(
                alternative["monthly_payment"]
                - best_scenario["monthly_payment"],
                2,
            )

            interest_difference = round(
                alternative["total_interest_cost"]
                - best_scenario["total_interest_cost"],
                2,
            )

            stability_difference = round(
                alternative["stability_score"]
                - best_scenario["stability_score"],
                2,
            )

            projected_net_worth_difference = round(
                alternative["net_worth_difference"]
                - best_scenario["net_worth_difference"],
                2,
            )

            risk_difference = round(
                alternative["risk_score"]
                - best_scenario["risk_score"],
                2,
            )

            advantages = []

            disadvantages = []

            # Monthly payment

            if payment_difference < 0:

                advantages.append(
                    f"reduces monthly payment by "
                    f"{abs(payment_difference):,.2f}"
                )

            elif payment_difference > 0:

                disadvantages.append(
                    f"increases monthly payment by "
                    f"{payment_difference:,.2f}"
                )

            # Interest cost

            if interest_difference < 0:

                advantages.append(
                    f"reduces total interest cost by "
                    f"{abs(interest_difference):,.2f}"
                )

            elif interest_difference > 0:

                disadvantages.append(
                    f"increases total interest cost by "
                    f"{interest_difference:,.2f}"
                )

            # Stability

            if stability_difference > 0:

                advantages.append(
                    f"improves stability by "
                    f"{stability_difference:.2f} points"
                )

            elif stability_difference < 0:

                disadvantages.append(
                    f"reduces stability by "
                    f"{abs(stability_difference):.2f} points"
                )

            # Net worth

            if projected_net_worth_difference > 0:

                advantages.append(
                    f"improves projected net worth by "
                    f"{projected_net_worth_difference:,.2f}"
                )

            elif projected_net_worth_difference < 0:

                disadvantages.append(
                    f"reduces projected net worth by "
                    f"{abs(projected_net_worth_difference):,.2f}"
                )

            # Risk

            if risk_difference < 0:

                advantages.append(
                    f"reduces weighted risk score by "
                    f"{abs(risk_difference):.2f} points"
                )

            elif risk_difference > 0:

                disadvantages.append(
                    f"increases weighted risk score by "
                    f"{risk_difference:.2f} points"
                )

            advantages_text = (
                "; ".join(advantages)

                if advantages

                else (
                    "offers no material measured advantage"
                )
            )

            disadvantages_text = (
                "; ".join(disadvantages)

                if disadvantages

                else (
                    "has no material measured disadvantage"
                )
            )

            summary = (
                f"Alternative: "
                f"{alternative_decision['amount']:,.2f} "
                f"over "
                f"{alternative_decision['duration_months']} "
                f"months. "
                f"It is {score_gap:.2f} points below the "
                f"best scenario "
                f"({best_decision['amount']:,.2f} over "
                f"{best_decision['duration_months']} months). "
                f"Advantages: {advantages_text}. "
                f"Trade-offs: {disadvantages_text}."
            )

            summaries.append(summary)

        return summaries


# ==============================================================
# LOCAL TEST
# ==============================================================

if __name__ == "__main__":

    # ----------------------------------------------------------
    # USER PROFILE
    # ----------------------------------------------------------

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

    # ----------------------------------------------------------
    # ML MODEL
    # ----------------------------------------------------------

    credit_adapter = CreditRiskAdapter()

    # ----------------------------------------------------------
    # DIGITAL TWIN
    # ----------------------------------------------------------

    twin = FinancialDigitalTwin(
        profile=profile,
        credit_risk_adapter=credit_adapter,
    )

    # ----------------------------------------------------------
    # SCENARIO CONFIGURATION
    # ----------------------------------------------------------

    configuration = ScenarioConfiguration(
        amounts=[
            50000,
            75000,
            100000,
        ],

        durations_months=[
            36,
            48,
            60,
        ],

        interest_rate=5,

        decision_purpose="car",

        asset_retention_rate=0.85,

        comparison_horizon_months=12,

        near_optimal_threshold=2.0,

        max_near_optimal_alternatives=3,
    )

    # ----------------------------------------------------------
    # RUN ENGINE
    # ----------------------------------------------------------

    engine = ScenarioComparisonEngine(
        twin=twin
    )

    comparison = engine.compare_scenarios(
        configuration
    )

    # ----------------------------------------------------------
    # PRINT FULL RANKING
    # ----------------------------------------------------------

    print("=" * 120)
    print("PROFILE-AWARE SCENARIO COMPARISON")
    print("=" * 120)

    print(
        f"Total Scenarios: "
        f"{comparison['total_scenarios']}"
    )

    print(
        f"Safe Scenarios: "
        f"{comparison['safe_scenarios_count']}"
    )

    print()

    for scenario in comparison[
        "ranked_scenarios"
    ]:

        decision = scenario[
            "decision"
        ]

        print(
            f"Rank {scenario['rank']}"
            f" | {scenario['scenario_id']}"
            f" | Amount: {decision['amount']:,.0f}"
            f" | Duration: "
            f"{decision['duration_months']}m"
            f" | Payment: "
            f"{scenario['monthly_payment']:,.2f}"
            f" | Risk: "
            f"{scenario['risk_score']} "
            f"{scenario['risk_level']}"
            f" | Stability: "
            f"{scenario['stability_score']}"
            f" | Net Worth Diff: "
            f"{scenario['net_worth_difference']:,.2f}"
            f" | Base Score: "
            f"{scenario['base_score']}"
            f" | Penalty: "
            f"{scenario['penalty']}"
            f" | Final Score: "
            f"{scenario['scenario_score']}"
            f" | Safe: "
            f"{scenario['is_safe_candidate']}"
        )

    # ----------------------------------------------------------
    # BEST SCENARIO
    # ----------------------------------------------------------

    print("\n" + "=" * 120)
    print("BEST SCENARIO")
    print("=" * 120)

    pprint(
        comparison[
            "best_scenario"
        ]
    )

    # ----------------------------------------------------------
    # SELECTION EXPLANATION
    # ----------------------------------------------------------

    print("\n" + "=" * 120)
    print("SELECTION EXPLANATION")
    print("=" * 120)

    print(
        comparison[
            "selection_explanation"
        ]
    )

    # ----------------------------------------------------------
    # NEAR-OPTIMAL ALTERNATIVES
    # ----------------------------------------------------------

    print("\n" + "=" * 120)
    print("NEAR-OPTIMAL ALTERNATIVES")
    print("=" * 120)

    alternatives = comparison[
        "near_optimal_alternatives"
    ]

    if alternatives:

        for alternative in alternatives:

            decision = alternative[
                "decision"
            ]

            print(
                f"Rank {alternative['rank']}"
                f" | {alternative['scenario_id']}"
                f" | Amount: "
                f"{decision['amount']:,.0f}"
                f" | Duration: "
                f"{decision['duration_months']}m"
                f" | Score: "
                f"{alternative['scenario_score']}"
                f" | Risk: "
                f"{alternative['risk_level']}"
                f" | Payment: "
                f"{alternative['monthly_payment']:,.2f}"
                f" | Interest: "
                f"{alternative['total_interest_cost']:,.2f}"
            )

    else:

        print(
            "No near-optimal safe alternatives found."
        )

    # ----------------------------------------------------------
    # TRADE-OFF SUMMARY
    # ----------------------------------------------------------

    print("\n" + "=" * 120)
    print("TRADE-OFF SUMMARY")
    print("=" * 120)

    for summary in comparison[
        "tradeoff_summary"
    ]:

        print(
            f"- {summary}"
        )