import os
import pickle
import pandas as pd

def simulate_loan(desired_loan_amount, current_income, credit_score=None):
    """
    Simulates a loan and predicts the optimal loan term, estimated interest rate, and monthly installment.
    - desired_loan_amount: Loan amount requested by the user
    - current_income: Current monthly income of the user
    - credit_score: (Optional) User's FICO score. Defaults to historical median if None.
    """
    # Find current directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    pkl_path = os.path.join(script_dir, "loan_simulator_model.pkl")

    if not os.path.exists(pkl_path):
        raise FileNotFoundError(f"Model file not found at: {pkl_path}. Please run train_loan_simulator.py first.")

    with open(pkl_path, 'rb') as f:
        model_data = pickle.load(f)

    ir_model = model_data['interest_rate_model']
    inst_model = model_data['installment_model']
    median_credit_score = model_data['median_credit_score']
    ir_features = model_data['features']['ir_features']
    inst_features = model_data['features']['inst_features']

    if credit_score is None:
        credit_score = median_credit_score

    results = {}
    for term in [36, 60]:
        # Predict interest rate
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

def print_test_case(loan_amount, income, credit_score=None):
    print(f"\n--- Scenario: Loan ${loan_amount:,.2f} | Monthly Income ${income:,.2f} | Credit Score: {credit_score or 'Default (680)'} ---")
    try:
        res = simulate_loan(loan_amount, income, credit_score)
        print(f"Optimal Term:             {res['optimal_term_months']} months")
        print(f"Estimated Interest Rate:  {res['estimated_interest_rate']:.2f}%")
        print(f"Monthly Installment:      ${res['monthly_installment']:.2f}")
        
        print("All options evaluated:")
        for term, opt in res['all_options'].items():
            dti = (opt['installment'] / income) * 100
            print(f"  * {term}-month term: Interest Rate: {opt['interest_rate']:.2f}%, Installment: ${opt['installment']:.2f}/mo (DTI: {dti:.1f}%)")
    except Exception as e:
        print(f"Error executing simulation: {e}")

def main():
    print("==================================================")
    print("Running Loan Simulator Verification Tests")
    print("==================================================")

    # Test cases:
    # 1. Standard Case (Moderate amount, good credit)
    print_test_case(10000, 4000, 720)

    # 2. Low Income / High Loan (Affordability shifts optimal term to 60)
    print_test_case(25000, 3000, 700)

    # 3. High Income / Small Loan (Comfortable 36-month term)
    print_test_case(5000, 8000, 750)

    # 4. Default Credit Case
    print_test_case(12000, 5000, None)

    # 5. Poor Credit (Higher interest rate expected)
    print_test_case(10000, 4000, 550)

if __name__ == '__main__':
    main()
