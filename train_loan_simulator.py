import os
import re
import pickle
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

def parse_fico_range(fico_str):
    """
    Parses a FICO range string like '690-694' to a single numeric FICO score (average of range).
    """
    if pd.isna(fico_str):
        return np.nan
    try:
        parts = str(fico_str).strip().split('-')
        if len(parts) == 2:
            return (float(parts[0]) + float(parts[1])) / 2.0
        return float(parts[0])
    except Exception:
        return np.nan

def parse_loan_length(length_str):
    """
    Parses a loan length string like '36 months' to a numeric integer (months).
    """
    if pd.isna(length_str):
        return np.nan
    try:
        digits = re.findall(r'\d+', str(length_str))
        if digits:
            return int(digits[0])
        return np.nan
    except Exception:
        return np.nan

def main():
    print("==================================================")
    print("Starting Loan Simulator Model Pipeline")
    print("==================================================")

    # 1. Setup paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    train_path = os.path.join(script_dir, "loan_dataset_20000.csv")
    test_path = os.path.join(script_dir, "loan_data_test.csv")

    print(f"Loading datasets:\n - Training Set: {train_path}\n - Test Set: {test_path}")

    # Load datasets
    df_train_raw = pd.read_csv(train_path)
    df_test_raw = pd.read_csv(test_path)

    # 2. Preprocess Training Set
    print("\n--- Preprocessing Training Dataset ---")
    # Training columns of interest:
    # annual_income, monthly_income, credit_score, loan_amount, interest_rate, loan_term, installment
    
    # Check for NaNs in key training columns
    train_cols = ['monthly_income', 'credit_score', 'loan_amount', 'interest_rate', 'loan_term', 'installment']
    df_train = df_train_raw.dropna(subset=train_cols).copy()
    print(f"Cleaned training rows: {len(df_train_raw)} -> {len(df_train)}")
    
    # Calculate median credit score for prediction defaults
    median_credit_score = int(df_train['credit_score'].median())
    print(f"Median Credit Score in training set: {median_credit_score}")

    # 3. Train/Validation Split for Internal Evaluation
    print("\n--- Splitting Training Data ---")
    # We will split df_train into train (80%) and validation (20%)
    train_data, val_data = train_test_split(df_train, test_size=0.2, random_state=42)
    print(f"Train size: {len(train_data)}, Validation size: {len(val_data)}")

    # 4. Train Models
    print("\n--- Training Predictive Models ---")
    
    # Feature columns for interest rate prediction
    ir_features = ['loan_amount', 'monthly_income', 'credit_score', 'loan_term']
    X_train_ir = train_data[ir_features]
    y_train_ir = train_data['interest_rate']
    
    X_val_ir = val_data[ir_features]
    y_val_ir = val_data['interest_rate']

    print("Training Interest Rate Model (Random Forest Regressor)...")
    ir_model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
    ir_model.fit(X_train_ir, y_train_ir)

    # Feature columns for installment prediction
    inst_features = ['loan_amount', 'monthly_income', 'credit_score', 'interest_rate', 'loan_term']
    X_train_inst = train_data[inst_features]
    y_train_inst = train_data['installment']
    
    X_val_inst = val_data[inst_features]
    y_val_inst = val_data['installment']

    print("Training Installment Model (Random Forest Regressor)...")
    inst_model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
    inst_model.fit(X_train_inst, y_train_inst)

    # 5. Evaluate Models on Validation Set
    print("\n--- Evaluating Models on Validation Set ---")
    
    # Interest Rate Evaluation
    ir_pred = ir_model.predict(X_val_ir)
    ir_r2 = r2_score(y_val_ir, ir_pred)
    ir_mae = mean_absolute_error(y_val_ir, ir_pred)
    ir_rmse = np.sqrt(mean_squared_error(y_val_ir, ir_pred))
    
    print("Interest Rate Model Validation Metrics:")
    print(f"  R2 Score:  {ir_r2:.4f}")
    print(f"  MAE:       {ir_mae:.4f}%")
    print(f"  RMSE:      {ir_rmse:.4f}%")

    # Installment Evaluation
    inst_pred = inst_model.predict(X_val_inst)
    inst_r2 = r2_score(y_val_inst, inst_pred)
    inst_mae = mean_absolute_error(y_val_inst, inst_pred)
    inst_rmse = np.sqrt(mean_squared_error(y_val_inst, inst_pred))
    
    print("\nInstallment Model Validation Metrics:")
    print(f"  R2 Score:  {inst_r2:.4f}")
    print(f"  MAE:       ${inst_mae:.4f}")
    print(f"  RMSE:      ${inst_rmse:.4f}")

    # 6. Preprocess and Predict on Test Set (Inference)
    print("\n--- Running Inference on Test Dataset (loan_data_test.csv) ---")
    df_test = df_test_raw.copy()
    
    # Standardize columns
    df_test['loan_amount'] = pd.to_numeric(df_test['Amount.Requested'], errors='coerce')
    df_test['monthly_income'] = pd.to_numeric(df_test['Monthly.Income'], errors='coerce')
    df_test['credit_score'] = df_test['FICO.Range'].apply(parse_fico_range)
    df_test['loan_term'] = df_test['Loan.Length'].apply(parse_loan_length)
    
    # Drop rows with NaNs in processed test columns
    test_clean_cols = ['loan_amount', 'monthly_income', 'credit_score', 'loan_term']
    df_test = df_test.dropna(subset=test_clean_cols)
    print(f"Cleaned test rows: {len(df_test_raw)} -> {len(df_test)}")

    # Predict interest rate for test set
    X_test_ir = df_test[ir_features]
    df_test['pred_interest_rate'] = ir_model.predict(X_test_ir)

    # Predict installment for test set
    X_test_inst = df_test[['loan_amount', 'monthly_income', 'credit_score', 'pred_interest_rate', 'loan_term']]
    X_test_inst.columns = inst_features  # Match column names exactly
    df_test['pred_installment'] = inst_model.predict(X_test_inst)

    # Save test predictions
    predictions_path = os.path.join(script_dir, "loan_test_predictions.csv")
    df_test.to_csv(predictions_path, index=False)
    print(f"Test set predictions saved to: {predictions_path}")
    print("\nSummary of Test Set Predictions:")
    print(df_test[['loan_amount', 'monthly_income', 'credit_score', 'loan_term', 'pred_interest_rate', 'pred_installment']].head(5))

    # 7. Export Model Pickles
    model_export = {
        'interest_rate_model': ir_model,
        'installment_model': inst_model,
        'median_credit_score': median_credit_score,
        'features': {
            'ir_features': ir_features,
            'inst_features': inst_features
        }
    }
    
    pkl_path = os.path.join(script_dir, "loan_simulator_model.pkl")
    with open(pkl_path, 'wb') as f:
        pickle.dump(model_export, f)
    print(f"\nModel exported successfully to: {pkl_path}")

    # 8. Define prediction simulator function for Ro'ya Al-Maliya platform
    print("\n--- Defining Simulator Prediction Function ---")
    
    def simulate_loan(desired_loan_amount, current_income, credit_score=None):
        """
        Predicts optimal loan term, estimated interest rate, and monthly installment.
        - desired_loan_amount: Loan amount requested by the user
        - current_income: Current monthly income of the user
        - credit_score: (Optional) User's FICO score, defaults to historical median if None.
        """
        if credit_score is None:
            credit_score = median_credit_score

        results = {}
        for term in [36, 60]:
            # Predict interest rate for this term
            ir_feats = pd.DataFrame([{
                'loan_amount': desired_loan_amount,
                'monthly_income': current_income,
                'credit_score': credit_score,
                'loan_term': term
            }])
            pred_ir = ir_model.predict(ir_feats[ir_features])[0]

            # Predict monthly installment
            inst_feats = pd.DataFrame([{
                'loan_amount': desired_loan_amount,
                'monthly_income': current_income,
                'credit_score': credit_score,
                'interest_rate': pred_ir,
                'loan_term': term
            }])
            pred_inst = inst_model.predict(inst_feats[inst_features])[0]

            results[term] = {
                'interest_rate': pred_ir,
                'installment': pred_inst
            }

        # Determine optimal term: 36 months if installment <= 30% of monthly income, else 60 months
        # If both terms exceed 30%, or if 36 months is affordable, choose accordingly.
        limit = current_income * 0.30
        if results[36]['installment'] <= limit:
            optimal_term = 36
        else:
            optimal_term = 60

        optimal_details = results[optimal_term]

        return {
            'optimal_term_months': optimal_term,
            'estimated_interest_rate': optimal_details['interest_rate'],
            'monthly_installment': optimal_details['installment'],
            'all_options': results
        }

    # Test the local prediction function
    test_sim = simulate_loan(15000, 4500, credit_score=720)
    print("Test Simulation Output (Amount: $15,000, Income: $4,500, Credit: 720):")
    print(f"  Optimal Term:             {test_sim['optimal_term_months']} months")
    print(f"  Estimated Interest Rate:  {test_sim['estimated_interest_rate']:.2f}%")
    print(f"  Monthly Installment:      ${test_sim['monthly_installment']:.2f}")

if __name__ == '__main__':
    main()
