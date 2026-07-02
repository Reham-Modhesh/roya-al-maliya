import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.multioutput import MultiOutputClassifier
from sklearn.metrics import accuracy_score, classification_report
import xgboost as xgb
import joblib

def main():
    print("==================================================")
    print("Starting Credit Risk & Score Classifier Pipeline")
    print("==================================================")

    # 1. Paths to datasets
    script_dir = os.path.dirname(os.path.abspath(__file__))
    score_path = os.path.join(script_dir, "Credit Score Classification Dataset.csv")
    risk_path = os.path.join(script_dir, "credit_risk_dataset.csv")

    print(f"Loading datasets:\n - Score Dataset: {score_path}\n - Risk Dataset: {risk_path}")

    # Load datasets
    df_score = pd.read_csv(score_path)
    df_risk = pd.read_csv(risk_path)

    # 2. Data Cleaning and Outlier Removal
    print("\n--- Preprocessing & Outlier Filtering ---")
    
    # Clean Credit Score Dataset
    initial_score_len = len(df_score)
    df_score = df_score.dropna(subset=['Age', 'Income', 'Home Ownership', 'Credit Score'])
    print(f"Cleaned Credit Score Dataset: {initial_score_len} -> {len(df_score)} rows after dropping NaNs.")

    # Clean Credit Risk Dataset
    initial_risk_len = len(df_risk)
    # Remove records with missing target/features and extreme age outliers (age > 100)
    df_risk = df_risk.dropna(subset=['person_age', 'person_income', 'person_home_ownership', 'loan_percent_income', 'loan_status'])
    df_risk = df_risk[df_risk['person_age'] <= 100]
    print(f"Cleaned Credit Risk Dataset: {initial_risk_len} -> {len(df_risk)} rows after dropping NaNs and ages > 100.")

    # 3. Standardize and Encode 'Home Ownership'
    # Map both datasets' Home Ownership to a unified binary representation: RENT (0) and OWN (1)
    # df_score['Home Ownership'] features 'Rented' and 'Owned'
    # df_risk['person_home_ownership'] features 'RENT', 'MORTGAGE', 'OWN', 'OTHER'
    def clean_home_ownership_score(val):
        val = str(val).strip().lower()
        if 'rent' in val:
            return 'RENT'
        return 'OWN'

    def clean_home_ownership_risk(val):
        val = str(val).strip().upper()
        if val in ['OWN', 'MORTGAGE']:
            return 'OWN'
        return 'RENT' # Grouping RENT and OTHER together as RENT

    df_score['home_ownership_enc'] = df_score['Home Ownership'].apply(clean_home_ownership_score).map({'RENT': 0, 'OWN': 1})
    df_risk['home_ownership_enc'] = df_risk['person_home_ownership'].apply(clean_home_ownership_risk).map({'RENT': 0, 'OWN': 1})

    # 4. Step 1: Train a Classifier on the Credit Score Dataset for Label Transfer
    print("\n--- Step 1: Training Demographics-to-Credit-Score Classifier ---")
    X_transfer = df_score[['Age', 'Income', 'home_ownership_enc']]
    y_transfer = df_score['Credit Score']

    # Train Random Forest on the entire credit score dataset
    clf_transfer = RandomForestClassifier(n_estimators=100, random_state=42)
    clf_transfer.fit(X_transfer, y_transfer)
    print("Demographics-to-Credit-Score Classifier trained successfully.")

    # 5. Step 2: Predict Credit Score Brackets for the Risk Dataset
    print("\n--- Step 2: Performing Label Transfer to Risk Dataset ---")
    X_risk_demographics = df_risk[['person_age', 'person_income', 'home_ownership_enc']].copy()
    X_risk_demographics.columns = ['Age', 'Income', 'home_ownership_enc'] # Match feature names at fit time
    
    df_risk['pred_credit_score'] = clf_transfer.predict(X_risk_demographics)
    print("Predicted Credit Score brackets distribution for Risk Dataset:")
    print(df_risk['pred_credit_score'].value_counts())

    # 6. Prepare Unified Dataset for XGBoost Classification
    print("\n--- Step 3: Structuring Features and Targets for Multi-Output Model ---")
    # Features: age, income, home_ownership, debt_to_income_ratio
    X_final = df_risk[['person_age', 'person_income', 'home_ownership_enc', 'loan_percent_income']].copy()
    X_final.columns = ['age', 'income', 'home_ownership', 'debt_to_income_ratio']

    # Target Mapping
    score_map = {'Low': 0, 'Average': 1, 'High': 2}
    y_credit_score = df_risk['pred_credit_score'].map(score_map)
    y_loan_status = df_risk['loan_status']

    y_final = pd.DataFrame({
        'credit_score': y_credit_score,
        'loan_status': y_loan_status
    })

    print(f"Features shape: {X_final.shape}, Targets shape: {y_final.shape}")

    # 7. Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(X_final, y_final, test_size=0.2, random_state=42)
    print(f"Split data into train size: {len(X_train)} and test size: {len(X_test)}")

    # 8. Train Multi-Output XGBoost Classification Model
    print("\n--- Step 4: Training Multi-Output XGBoost Model ---")
    # MultiOutputClassifier fits one classifier per target
    xgb_base = xgb.XGBClassifier(
        random_state=42, 
        eval_metric='logloss',
        max_depth=6,
        learning_rate=0.1,
        n_estimators=100
    )
    multi_output_clf = MultiOutputClassifier(xgb_base)
    multi_output_clf.fit(X_train, y_train)
    print("XGBoost Multi-Output Model trained successfully.")

    # 9. Evaluate model performance on Test Set
    print("\n--- Step 5: Evaluating Model ---")
    y_pred = multi_output_clf.predict(X_test)
    y_pred_df = pd.DataFrame(y_pred, columns=['credit_score', 'loan_status'], index=y_test.index)

    inv_score_map = {v: k for k, v in score_map.items()}

    # Target 1: Credit Score Bracket
    cs_acc = accuracy_score(y_test['credit_score'], y_pred_df['credit_score'])
    print(f"\nTarget 1: 'Credit Score' Bracket (High/Average/Low)")
    print(f"Accuracy: {cs_acc:.4f}")
    print("Classification Report:")
    print(classification_report(
        y_test['credit_score'].map(inv_score_map), 
        y_pred_df['credit_score'].map(inv_score_map),
        labels=['High', 'Average', 'Low']
    ))

    # Target 2: Loan Status
    ls_acc = accuracy_score(y_test['loan_status'], y_pred_df['loan_status'])
    print(f"Target 2: 'loan_status' (Default Flag)")
    print(f"Accuracy: {ls_acc:.4f}")
    print("Classification Report:")
    print(classification_report(y_test['loan_status'], y_pred_df['loan_status']))

    # 10. Export trained model
    model_output_path = os.path.join(script_dir, "credit_risk_and_score_classifier.pkl")
    print(f"\n--- Step 6: Exporting model to {model_output_path} ---")
    joblib.dump(multi_output_clf, model_output_path)
    print("Model saved successfully.")

    # 11. Verification - Load and Test Predict
    print("\n--- Step 7: Verifying Exported Model ---")
    loaded_model = joblib.load(model_output_path)
    sample_data = pd.DataFrame([{
        'age': 30,
        'income': 85000,
        'home_ownership': 1, # Owned/Mortgage
        'debt_to_income_ratio': 0.15
    }])
    sample_pred = loaded_model.predict(sample_data)
    pred_score_bracket = inv_score_map[sample_pred[0][0]]
    pred_default_status = "Default" if sample_pred[0][1] == 1 else "Non-Default"
    print("Sample Input:")
    print(sample_data.to_string(index=False))
    print(f"Sample Prediction -> Credit Score Bracket: {pred_score_bracket}, Loan Status: {pred_default_status}")
    print("==================================================")

if __name__ == "__main__":
    main()
