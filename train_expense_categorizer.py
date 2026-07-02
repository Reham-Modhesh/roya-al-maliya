import os
import pickle
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score

def load_and_standardize_data(expenses_csv_path, personal_finance_path):
    """
    Loads Expenses Data Set.csv and Personal Finance Dataset,
    standardizing them into a unified format:
    - Date (Datetime)
    - Transaction Description (String)
    - Category (String)
    - Amount (Float, absolute value)
    - Type (String: 'Income' or 'Expense')
    """
    print("--- Loading and Standardizing Datasets ---")
    
    # 1. Load Expenses Data Set.csv
    if not os.path.exists(expenses_csv_path):
        raise FileNotFoundError(f"Expenses CSV file not found at: {expenses_csv_path}")
    
    print(f"Loading expenses dataset from: {expenses_csv_path}")
    df_exp = pd.read_csv(expenses_csv_path)
    
    # Standardize df_exp
    # Raw columns: Posting Date, Day of the Week, Amount, Category, Description, Source
    df_exp_std = pd.DataFrame()
    df_exp_std['Date'] = pd.to_datetime(df_exp['Posting Date'], format='mixed', errors='coerce')
    df_exp_std['Transaction Description'] = df_exp['Description'].fillna('')
    df_exp_std['Category'] = df_exp['Category']
    df_exp_std['Amount'] = df_exp['Amount'].abs()
    # Negative amount represents expense, positive represents income
    df_exp_std['Type'] = df_exp['Amount'].apply(lambda x: 'Income' if x > 0 else 'Expense')
    df_exp_std['Source_Dataset'] = 'Expenses Data Set'
    
    # 2. Load Personal Finance Dataset
    # Since Personal_Finance_Dataset.csv may be named Personal_Finance_Dataset.xlsx in some environments,
    # we handle both formats gracefully.
    df_pf = None
    actual_pf_path = personal_finance_path
    
    if not os.path.exists(actual_pf_path):
        # If .csv was specified but doesn't exist, check for .xlsx fallback
        if actual_pf_path.endswith('.csv'):
            xlsx_fallback = actual_pf_path[:-4] + '.xlsx'
            if os.path.exists(xlsx_fallback):
                print(f"Personal Finance CSV not found, falling back to Excel: {xlsx_fallback}")
                actual_pf_path = xlsx_fallback
            else:
                raise FileNotFoundError(f"Personal Finance file not found as .csv or .xlsx: {personal_finance_path}")
        else:
            raise FileNotFoundError(f"Personal Finance file not found at: {personal_finance_path}")
            
    print(f"Loading personal finance dataset from: {actual_pf_path}")
    if actual_pf_path.endswith('.xlsx'):
        df_pf = pd.read_excel(actual_pf_path)
    else:
        df_pf = pd.read_csv(actual_pf_path)
        
    # Standardize df_pf
    # Raw columns: Date, Transaction Description, Category, Amount, Type
    df_pf_std = pd.DataFrame()
    df_pf_std['Date'] = pd.to_datetime(df_pf['Date'], format='mixed', errors='coerce')
    df_pf_std['Transaction Description'] = df_pf['Transaction Description'].fillna('')
    df_pf_std['Category'] = df_pf['Category']
    df_pf_std['Amount'] = df_pf['Amount']
    df_pf_std['Type'] = df_pf['Type']  # Already has 'Income' or 'Expense'
    df_pf_std['Source_Dataset'] = 'Personal Finance Dataset'
    
    # Combine datasets
    combined_df = pd.concat([df_exp_std, df_pf_std], ignore_index=True)
    
    # Drop rows where critical fields (Date or Category) are missing
    initial_len = len(combined_df)
    combined_df = combined_df.dropna(subset=['Date', 'Category'])
    if len(combined_df) < initial_len:
        print(f"Dropped {initial_len - len(combined_df)} rows due to missing Date or Category.")
        
    print(f"Data loading complete. Total records: {len(combined_df)}")
    print(f"  - Records from Expenses Data Set: {len(df_exp_std)}")
    print(f"  - Records from Personal Finance Dataset: {len(df_pf_std)}")
    return combined_df

def calculate_average_monthly_cashflow(df):
    """
    Calculates the average monthly income and expenses for the user.
    """
    print("\n--- Calculating Average Monthly Income and Expenses ---")
    
    # Make a copy to avoid SettingWithCopyWarning
    cashflow_df = df.copy()
    
    # Extract Year-Month period for grouping
    cashflow_df['YearMonth'] = cashflow_df['Date'].dt.to_period('M')
    
    # Group by YearMonth and Type, sum the amounts
    monthly_grouped = cashflow_df.groupby(['YearMonth', 'Type'])['Amount'].sum().unstack(fill_value=0.0)
    
    # Ensure both columns exist
    if 'Income' not in monthly_grouped.columns:
        monthly_grouped['Income'] = 0.0
    if 'Expense' not in monthly_grouped.columns:
        monthly_grouped['Expense'] = 0.0
        
    # Calculate the average across all months
    avg_monthly_income = monthly_grouped['Income'].mean()
    avg_monthly_expense = monthly_grouped['Expense'].mean()
    
    print(f"Analyzed period: {monthly_grouped.index.min()} to {monthly_grouped.index.max()} ({len(monthly_grouped)} months)")
    print(f"Average Monthly Income:  ${avg_monthly_income:,.2f}")
    print(f"Average Monthly Expense: ${avg_monthly_expense:,.2f}")
    print(f"Average Net Cashflow:    ${(avg_monthly_income - avg_monthly_expense):,.2f}")
    
    return {
        'average_monthly_income': avg_monthly_income,
        'average_monthly_expenses': avg_monthly_expense,
        'monthly_breakdown': monthly_grouped
    }

def train_and_export_classifier(df, model_export_path):
    """
    Builds a Machine Learning pipeline (TF-IDF + Random Forest Classifier)
    that takes 'Transaction Description' as input and predicts 'Category'.
    """
    print("\n--- Training Category Classification Model ---")
    
    # Filter out empty or null descriptions because TF-IDF requires textual features
    # Note: Expenses Data Set has many null descriptions. We drop them for classifier training
    ml_df = df[df['Transaction Description'].str.strip() != ''].copy()
    print(f"Training on {len(ml_df)} records with valid descriptions (out of {len(df)} total).")
    
    X = ml_df['Transaction Description']
    y = ml_df['Category']
    
    # Split into train and test sets for evaluation
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # Build pipeline: TF-IDF Vectorizer followed by Random Forest Classifier
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            ngram_range=(1, 2),  # Use both unigrams and bigrams
            stop_words='english',
            min_df=1,
            lowercase=True
        )),
        ('classifier', RandomForestClassifier(
            n_estimators=150,
            random_state=42,
            class_weight='balanced'  # Handle class imbalance
        ))
    ])
    
    # Fit the pipeline
    print("Fitting the machine learning pipeline...")
    pipeline.fit(X_train, y_train)
    
    # Evaluate model
    y_pred = pipeline.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"Validation Accuracy: {accuracy:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, zero_division=0))
    
    # Fit on all available non-empty descriptions before exporting
    print("Retraining model on all available non-empty descriptions...")
    pipeline.fit(X, y)
    
    # Export model to .pkl file
    print(f"Exporting trained model pipeline to: {model_export_path}")
    with open(model_export_path, 'wb') as f:
        pickle.dump(pipeline, f)
        
    print("Model export complete!")
    return pipeline

def verify_exported_model(model_path):
    """
    Loads the exported model and tests it with sample transaction descriptions.
    """
    print("\n--- Verifying Exported Model Inference ---")
    if not os.path.exists(model_path):
        print("Exported model file not found!")
        return
        
    with open(model_path, 'rb') as f:
        loaded_model = pickle.load(f)
        
    # Sample descriptions to test
    sample_descriptions = [
        "Rent payment for July",
        "Coffee at Starbucks",
        "Uber ride to airport",
        "Salary payroll deposit",
        "Amazon purchase electronics",
        "Monthly electricity bill",
        "Flight ticket to Paris"
    ]
    
    print("Testing loaded model with sample descriptions:")
    for desc in sample_descriptions:
        pred_category = loaded_model.predict([desc])[0]
        # Get prediction probabilities
        probs = loaded_model.predict_proba([desc])[0]
        max_prob = np.max(probs)
        print(f"  Description: '{desc}' -> Predicted Category: '{pred_category}' (Confidence: {max_prob:.2%})")

if __name__ == '__main__':
    # File paths (defaulting to the root directory)
    EXPENSES_CSV = 'Expenses Data Set.csv'
    PERSONAL_FINANCE_DATA = 'Personal_Finance_Dataset.csv'
    MODEL_PATH = 'expense_categorizer_model.pkl'
    
    # Resolve relative paths in case of script execution locations
    base_dir = os.path.dirname(os.path.abspath(__file__)) if '__file__' in locals() else os.getcwd()
    
    expenses_path = os.path.join(base_dir, EXPENSES_CSV)
    personal_finance_path = os.path.join(base_dir, PERSONAL_FINANCE_DATA)
    model_export_path = os.path.join(base_dir, MODEL_PATH)
    
    try:
        # 1. Load and Standardize Data
        combined_df = load_and_standardize_data(expenses_path, personal_finance_path)
        
        # 2. Calculate average monthly income and expenses
        cashflow_metrics = calculate_average_monthly_cashflow(combined_df)
        
        # 3. Train ML Model and Export as .pkl
        model = train_and_export_classifier(combined_df, model_export_path)
        
        # 4. Verify model inference
        verify_exported_model(model_export_path)
        
        print("\n=== Success! The script ran to completion. ===")
        
    except Exception as e:
        print(f"\n[ERROR] An error occurred during execution: {e}")
        import traceback
        traceback.print_exc()
