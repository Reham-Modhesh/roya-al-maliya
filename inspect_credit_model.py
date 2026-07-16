import joblib


MODEL_PATH = "credit_risk_and_score_classifier.pkl"

model = joblib.load(MODEL_PATH)


print("=" * 60)
print("MODEL INFORMATION")
print("=" * 60)

print("Python type:")
print(type(model))

print("\nModel representation:")
print(model)


print("\n" + "=" * 60)
print("AVAILABLE ATTRIBUTES")
print("=" * 60)

attributes = [
    "feature_names_in_",
    "n_features_in_",
    "classes_",
    "estimators_",
    "named_steps",
]

for attribute in attributes:

    if hasattr(model, attribute):

        print(f"\n{attribute}:")
        print(getattr(model, attribute))


print("\n" + "=" * 60)
print("PIPELINE INSPECTION")
print("=" * 60)

if hasattr(model, "named_steps"):

    for step_name, step_object in model.named_steps.items():

        print(f"\nStep: {step_name}")
        print("Type:", type(step_object))

        if hasattr(step_object, "feature_names_in_"):
            print(
                "Features:",
                step_object.feature_names_in_,
            )

        if hasattr(step_object, "n_features_in_"):
            print(
                "Number of features:",
                step_object.n_features_in_,
            )

        if hasattr(step_object, "classes_"):
            print(
                "Classes:",
                step_object.classes_,
            )


print("\n" + "=" * 60)
print("MODEL METHODS")
print("=" * 60)

methods = [
    "predict",
    "predict_proba",
    "decision_function",
]

for method in methods:

    print(
        method,
        "AVAILABLE" if hasattr(model, method) else "NOT AVAILABLE",
    )