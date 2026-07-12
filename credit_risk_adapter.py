import warnings
from pathlib import Path
from typing import Dict

import joblib
import pandas as pd


class CreditRiskAdapter:
    REQUIRED_FEATURES = [
        "age",
        "income",
        "home_ownership",
        "debt_to_income_ratio",
    ]

    SCORE_MAP = {
        0: "Low",
        1: "Average",
        2: "High",
    }

    def __init__(
        self,
        model_path: str = "credit_risk_and_score_classifier.pkl",
    ):
        self.model_path = Path(model_path)

        if not self.model_path.exists():
            raise FileNotFoundError(
                f"Credit model not found: {self.model_path}"
            )

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            self.model = joblib.load(self.model_path)

        self._validate_model()

    def _validate_model(self) -> None:
        if not hasattr(self.model, "predict"):
            raise TypeError(
                "Loaded model does not support predict()."
            )

        if not hasattr(self.model, "predict_proba"):
            raise TypeError(
                "Loaded model does not support predict_proba()."
            )

        model_features = list(
            getattr(self.model, "feature_names_in_", [])
        )

        if (
            model_features
            and model_features != self.REQUIRED_FEATURES
        ):
            raise ValueError(
                "Model feature mismatch. "
                f"Expected {self.REQUIRED_FEATURES}, "
                f"but model uses {model_features}."
            )

    def prepare_input(
        self,
        age: int,
        annual_income: float,
        home_ownership: int,
        debt_to_income_ratio: float,
    ) -> pd.DataFrame:

        if age <= 0:
            raise ValueError(
                "age must be greater than zero."
            )

        if annual_income < 0:
            raise ValueError(
                "annual_income cannot be negative."
            )

        if debt_to_income_ratio < 0:
            raise ValueError(
                "debt_to_income_ratio cannot be negative."
            )

        return pd.DataFrame(
            [
                {
                    "age": age,
                    "income": annual_income,
                    "home_ownership": home_ownership,
                    "debt_to_income_ratio": debt_to_income_ratio,
                }
            ],
            columns=self.REQUIRED_FEATURES,
        )

    def predict(
        self,
        age: int,
        annual_income: float,
        home_ownership: int,
        debt_to_income_ratio: float,
    ) -> Dict:

        model_input = self.prepare_input(
            age=age,
            annual_income=annual_income,
            home_ownership=home_ownership,
            debt_to_income_ratio=debt_to_income_ratio,
        )

        predictions = self.model.predict(model_input)[0]

        probability_outputs = (
            self.model.predict_proba(model_input)
        )

        credit_score_class = int(predictions[0])
        default_class = int(predictions[1])

        credit_estimator = self.model.estimators_[0]
        default_estimator = self.model.estimators_[1]

        credit_classes = list(
            credit_estimator.classes_
        )

        default_classes = list(
            default_estimator.classes_
        )

        credit_probabilities = (
            probability_outputs[0][0]
        )

        default_probabilities = (
            probability_outputs[1][0]
        )

        credit_probability_map = {
            self.SCORE_MAP[int(class_id)]: round(
                float(probability),
                4,
            )
            for class_id, probability in zip(
                credit_classes,
                credit_probabilities,
            )
        }

        default_probability_map = {
            (
                "Non-Default"
                if int(class_id) == 0
                else "Default"
            ): round(
                float(probability),
                4,
            )
            for class_id, probability in zip(
                default_classes,
                default_probabilities,
            )
        }

        return {
            "input": model_input.iloc[0].to_dict(),

            "credit_score": {
                "predicted_class": credit_score_class,
                "predicted_label": self.SCORE_MAP[
                    credit_score_class
                ],
                "probabilities": credit_probability_map,
            },

            "loan_default": {
                "predicted_class": default_class,

                "predicted_label": (
                    "Default"
                    if default_class == 1
                    else "Non-Default"
                ),

                "default_probability": (
                    default_probability_map.get(
                        "Default",
                        0.0,
                    )
                ),

                "non_default_probability": (
                    default_probability_map.get(
                        "Non-Default",
                        0.0,
                    )
                ),

                "probabilities": (
                    default_probability_map
                ),
            },
        }


if __name__ == "__main__":

    adapter = CreditRiskAdapter()

    result = adapter.predict(
        age=30,
        annual_income=85000,
        home_ownership=1,
        debt_to_income_ratio=0.15,
    )

    from pprint import pprint

    pprint(result)