"""
upgrade_models.py
-----------------
Re-saves all ML model .pkl files using the currently installed scikit-learn
version. Run this after any scikit-learn upgrade to eliminate
InconsistentVersionWarning and prevent runtime crashes.

Usage:
    python scripts/upgrade_models.py

Safe to run multiple times (idempotent).
"""
import os
import sys
import warnings
import pickle
import joblib

# Resolve paths relative to the project root (one directory above scripts/)
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Models saved with joblib.dump — must be reloaded + resaved with joblib
JOBLIB_MODELS = [
    "credit_risk_and_score_classifier.pkl",
    "expense_categorizer_model.pkl",
]

# Models saved with pickle.dump — must be reloaded + resaved with pickle
PICKLE_MODELS = [
    "kmeans_model.pkl",
    "scaler.pkl",
    "benchmarks.pkl",
]


def _load_joblib(path: str):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return joblib.load(path)


def _load_pickle(path: str):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        with open(path, "rb") as f:
            return pickle.load(f)


def upgrade_joblib(fname: str) -> str:
    path = os.path.join(PROJECT_ROOT, fname)
    if not os.path.exists(path):
        return f"  SKIP  {fname} (file not found)"
    obj = _load_joblib(path)
    joblib.dump(obj, path)
    return f"  OK    {fname}"


def upgrade_pickle(fname: str) -> str:
    path = os.path.join(PROJECT_ROOT, fname)
    if not os.path.exists(path):
        return f"  SKIP  {fname} (file not found)"
    obj = _load_pickle(path)
    with open(path, "wb") as f:
        pickle.dump(obj, f)
    return f"  OK    {fname}"


def main():
    try:
        import sklearn
        version = sklearn.__version__
    except ImportError:
        print("ERROR: scikit-learn is not installed.", file=sys.stderr)
        sys.exit(1)

    print(f"scikit-learn {version} — re-saving model files...\n")

    results = []
    for fname in JOBLIB_MODELS:
        results.append(upgrade_joblib(fname))
    for fname in PICKLE_MODELS:
        results.append(upgrade_pickle(fname))

    for line in results:
        print(line)

    skipped = sum(1 for r in results if "SKIP" in r)
    upgraded = sum(1 for r in results if "OK" in r)
    print(f"\nDone: {upgraded} upgraded, {skipped} skipped.")


if __name__ == "__main__":
    main()
