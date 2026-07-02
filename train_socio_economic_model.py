import os
import re
import pickle
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

def extract_english_name(text):
    """
    Extracts the English translation from a cell containing both Arabic and English text separated by newlines.
    """
    if not isinstance(text, str):
        return ""
    parts = [p.strip() for p in text.split('\n') if p.strip()]
    if len(parts) >= 2:
        return parts[1]
    return parts[0]

def clean_region_name(name):
    """
    Cleans region name to standard format. For example, "AL - Baha" -> "AL-Baha".
    """
    name = extract_english_name(name)
    name = re.sub(r'\s*-\s*', '-', name)
    name = name.strip()
    return name

def clean_education_name(name):
    """
    Cleans education level name from survey.
    """
    name = extract_english_name(name)
    name = name.replace("’", "'").strip()
    return name

def get_age_group(age):
    """
    Maps a numeric age to the corresponding age bracket in the survey.
    """
    if age < 20: return '15 - 19'
    elif age <= 24: return '20 - 24'
    elif age <= 29: return '25 - 29'
    elif age <= 34: return '30 - 34'
    elif age <= 39: return '35 - 39'
    elif age <= 44: return '40 - 44'
    elif age <= 49: return '45 - 49'
    elif age <= 54: return '50 - 54'
    elif age <= 59: return '55 - 59'
    elif age <= 64: return '60 - 64'
    else: return '65+'

def map_education_to_survey(edu):
    """
    Maps CSV education level to survey education level names.
    """
    edu_lower = str(edu).lower()
    if 'bachelor' in edu_lower:
        return "Bachelor's or equivalent level"
    elif 'master' in edu_lower:
        return "Master's or equivalent level"
    elif 'phd' in edu_lower or 'doctor' in edu_lower:
        return "Doctoral or equivalent level"
    return "Secondary education"

def get_seniority(title):
    """
    Maps Job Title keywords to numeric seniority level (1-4).
    """
    if not isinstance(title, str):
        return 2
    title_lower = title.lower()
    if any(word in title_lower for word in ['director', 'vp', 'executive', 'head', 'chief', 'president']):
        return 4
    elif any(word in title_lower for word in ['senior', 'lead', 'manager', 'principal', 'sr']):
        return 3
    elif any(word in title_lower for word in ['junior', 'entry', 'coordinator', 'clerk', 'intern', 'assistant', 'jr']):
        return 1
    else:
        return 2

def encode_education(edu):
    """
    Ordinal encoding for Education Level.
    """
    edu_lower = str(edu).lower()
    if 'bachelor' in edu_lower:
        return 1
    elif 'master' in edu_lower:
        return 2
    elif 'phd' in edu_lower or 'doctor' in edu_lower:
        return 3
    return 1

def main():
    print("==================================================")
    print("Starting Socio-Economic Benchmarking Model Pipeline")
    print("==================================================")

    # 1. File Paths
    script_dir = os.path.dirname(os.path.abspath(__file__))
    salary_csv_path = os.path.join(script_dir, "Salary Data.csv")
    survey_xlsx_path = os.path.join(script_dir, "Publication tables of Household Income and Consumption Expenditure Survey 2023_2 (1).xlsx")

    # 2. Load and Clean Salary Data
    print("\n--- Step 1: Loading and Cleaning Salary Data ---")
    if not os.path.exists(salary_csv_path):
        raise FileNotFoundError(f"Salary Data CSV not found at: {salary_csv_path}")
    
    df_salary = pd.read_csv(salary_csv_path)
    initial_len = len(df_salary)
    df_salary = df_salary.dropna(subset=['Age', 'Education Level', 'Job Title', 'Salary'])
    print(f"Dropped {initial_len - len(df_salary)} rows with missing values.")
    
    # Correct salary outlier in row 259 (350.0 -> 35000.0)
    outliers_mask = df_salary['Salary'] == 350.0
    if outliers_mask.any():
        df_salary.loc[outliers_mask, 'Salary'] = 35000.0
        print("Corrected salary outlier of 350.0 to 35000.0 for Junior Business Operations Analyst.")
        
    print(f"Salary data loaded successfully. Shape: {df_salary.shape}")
    print(f"Salary range: {df_salary['Salary'].min()} - {df_salary['Salary'].max()}")

    # 3. Parse Excel Survey Data
    print("\n--- Step 2: Parsing Household Income and Consumption Expenditure Survey 2023 ---")
    if not os.path.exists(survey_xlsx_path):
        raise FileNotFoundError(f"Survey Excel file not found at: {survey_xlsx_path}")
    
    # Read sheets
    print("Loading sheets from Excel...")
    df_region_inc = pd.read_excel(survey_xlsx_path, sheet_name='1-2')
    df_region_exp = pd.read_excel(survey_xlsx_path, sheet_name='1-3')
    df_age_exp = pd.read_excel(survey_xlsx_path, sheet_name='3-3')
    df_edu_exp = pd.read_excel(survey_xlsx_path, sheet_name='4-3 ')
    
    region_income = {}
    region_spending = {}
    age_spending = {}
    edu_spending = {}
    
    # Parse region income
    for _, row in df_region_inc.iterrows():
        raw_name = row.iloc[0]
        val = row.iloc[3]
        if pd.isna(raw_name):
            continue
        raw_str = str(raw_name)
        if any(k in raw_str for k in ['جدول', 'متوسط', 'المنطقة الإدارية', 'المصدر', '*', 'الإجمالي', 'Total', 'الفهرس']):
            continue
        region_income[clean_region_name(raw_name)] = float(val)
        
    # Parse region spending
    for _, row in df_region_exp.iterrows():
        raw_name = row.iloc[0]
        val = row.iloc[3]
        if pd.isna(raw_name):
            continue
        raw_str = str(raw_name)
        if any(k in raw_str for k in ['جدول', 'متوسط', 'المنطقة الإدارية', 'المصدر', '*', 'الإجمالي', 'Total', 'الفهرس']):
            continue
        region_spending[clean_region_name(raw_name)] = float(val)
        
    # Parse age spending
    for _, row in df_age_exp.iterrows():
        raw_name = row.iloc[0]
        val = row.iloc[3]
        if pd.isna(raw_name):
            continue
        raw_str = str(raw_name)
        if any(k in raw_str for k in ['جدول', 'متوسط', 'الفئات', 'المصدر', '*', 'الإجمالي', 'Total', 'الفهرس']):
            continue
        age_spending[raw_name.strip()] = float(val)
        
    # Parse education spending
    for _, row in df_edu_exp.iterrows():
        raw_name = row.iloc[0]
        val = row.iloc[3]
        if pd.isna(raw_name):
            continue
        raw_str = str(raw_name)
        if any(k in raw_str for k in ['جدول', 'متوسط', 'المستوى', 'المصدر', '*', 'الإجمالي', 'Total', 'الفهرس']):
            continue
        edu_spending[clean_education_name(raw_name)] = float(val)
        
    print(f"Successfully parsed:")
    print(f" - {len(region_income)} Administrative Regions")
    print(f" - {len(age_spending)} Age Groups")
    print(f" - {len(edu_spending)} Education Levels")

    # 4. Generate Augmented Profiles
    print("\n--- Step 3: Generating Augmented Socio-Economic Profiles ---")
    profiles = []
    regions = sorted(list(region_spending.keys()))
    
    for _, row in df_salary.iterrows():
        age = row['Age']
        edu = row['Education Level']
        job = row['Job Title']
        salary = row['Salary']
        
        age_grp = get_age_group(age)
        survey_edu = map_education_to_survey(edu)
        
        # Look up baseline spending for demographics
        sp_age = age_spending.get(age_grp, 10884.0)
        sp_edu = edu_spending.get(survey_edu, 10884.0)
        
        # Expand row for each region to simulate geographic distribution
        for region in regions:
            sp_reg = region_spending.get(region, 10884.0)
            inc_reg = region_income.get(region, 11839.0)
            
            # Combine the regional, age-group, and educational spending to estimate individual spending behavior
            estimated_spending = (sp_reg + sp_age + sp_edu) / 3.0
            
            profiles.append({
                'Age': age,
                'Education Level': edu,
                'Job Title': job,
                'Location': region,
                'Salary': salary,
                'Spending': estimated_spending,
                'Education_Enc': encode_education(edu),
                'Seniority': get_seniority(job),
                'Location_Income': inc_reg,
                'Location_Spending': sp_reg
            })
            
    df_profiles = pd.DataFrame(profiles)
    print(f"Generated {len(df_profiles)} augmented profiles.")

    # 5. Feature Scaling and KMeans Training
    print("\n--- Step 4: Training K-Means Clustering Algorithm ---")
    # Features for clustering
    feature_cols = ['Age', 'Education_Enc', 'Seniority', 'Location_Income', 'Location_Spending']
    X = df_profiles[feature_cols]
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Train KMeans (optimal clusters = 4 based on silhouette analysis and business interpretability)
    kmeans = KMeans(n_clusters=4, random_state=42, n_init=10)
    df_profiles['Cluster'] = kmeans.fit_predict(X_scaled)
    
    print(f"K-Means trained successfully. Inertia: {kmeans.inertia_:.2f}")

    # 6. Calculate Cluster Averages (Benchmarks)
    print("\n--- Step 5: Calculating Cluster Benchmark Averages ---")
    cluster_benchmarks = {}
    for cluster_id in range(4):
        sub_df = df_profiles[df_profiles['Cluster'] == cluster_id]
        
        # Gather stats
        avg_salary = float(sub_df['Salary'].mean())
        avg_spending = float(sub_df['Spending'].mean())
        
        cluster_benchmarks[cluster_id] = {
            'avg_salary': avg_salary,
            'avg_spending': avg_spending,
            'size': len(sub_df),
            'avg_age': float(sub_df['Age'].mean()),
            'avg_seniority': float(sub_df['Seniority'].mean()),
            'avg_education_enc': float(sub_df['Education_Enc'].mean()),
            'avg_loc_income': float(sub_df['Location_Income'].mean()),
            'avg_loc_spending': float(sub_df['Location_Spending'].mean())
        }
        
        print(f"Cluster {cluster_id}: Size={len(sub_df)}, Avg Salary={avg_salary:.2f}, Avg Spending={avg_spending:.2f}")
        print(f"  Profile: Avg Age={sub_df['Age'].mean():.1f}, Avg Seniority={sub_df['Seniority'].mean():.2f}, Main Locations={list(sub_df['Location'].value_counts().head(3).index)}")

    # 7. Export Models
    print("\n--- Step 6: Exporting Models and Scalers ---")
    kmeans_path = os.path.join(script_dir, "kmeans_model.pkl")
    scaler_path = os.path.join(script_dir, "scaler.pkl")
    benchmarks_path = os.path.join(script_dir, "benchmarks.pkl")
    
    with open(kmeans_path, 'wb') as f:
        pickle.dump(kmeans, f)
    with open(scaler_path, 'wb') as f:
        pickle.dump(scaler, f)
        
    # Store mapping functions and dictionaries alongside averages for runtime mapping
    benchmarks_data = {
        'cluster_benchmarks': cluster_benchmarks,
        'region_income': region_income,
        'region_spending': region_spending,
        'feature_cols': feature_cols
    }
    with open(benchmarks_path, 'wb') as f:
        pickle.dump(benchmarks_data, f)
        
    print(f"Models exported successfully:")
    print(f" - KMeans: {kmeans_path}")
    print(f" - Scaler: {scaler_path}")
    print(f" - Benchmarks metadata: {benchmarks_path}")
    print("\nPipeline Complete!")

# Exported runtime function that takes a new user's profile and returns benchmark averages
def get_socio_economic_benchmark(profile, models_dir=None):
    """
    Takes a new user profile dictionary and returns their cluster's average salary and average spending.
    
    Parameters:
    - profile: dict containing keys 'Age', 'Education Level', 'Job Title', 'Location'
    - models_dir: path where the .pkl files are stored (defaults to script directory)
    
    Returns:
    - dict with keys 'cluster_id', 'benchmark_salary', 'benchmark_spending', 'profile_cluster_averages'
    """
    if models_dir is None:
        models_dir = os.path.dirname(os.path.abspath(__file__))
        
    kmeans_path = os.path.join(models_dir, "kmeans_model.pkl")
    scaler_path = os.path.join(models_dir, "scaler.pkl")
    benchmarks_path = os.path.join(models_dir, "benchmarks.pkl")
    
    if not (os.path.exists(kmeans_path) and os.path.exists(scaler_path) and os.path.exists(benchmarks_path)):
        raise FileNotFoundError("Clustering models and scalers .pkl files must be trained first. Run the pipeline.")
        
    with open(kmeans_path, 'rb') as f:
        kmeans = pickle.load(f)
    with open(scaler_path, 'rb') as f:
        scaler = pickle.load(f)
    with open(benchmarks_path, 'rb') as f:
        benchmarks_data = pickle.load(f)
        
    # Extract values
    age = float(profile.get('Age'))
    edu = profile.get('Education Level')
    job = profile.get('Job Title')
    location = clean_region_name(profile.get('Location'))
    
    # Process values
    edu_enc = encode_education(edu)
    seniority = get_seniority(job)
    
    # Get regional socio-economic values from survey parsed data
    region_income = benchmarks_data['region_income']
    region_spending = benchmarks_data['region_spending']
    
    # Fallback to survey averages if region not found
    loc_income = region_income.get(location, 11839.0)
    loc_spending = region_spending.get(location, 10884.0)
    
    # Feature array matching feature_cols: ['Age', 'Education_Enc', 'Seniority', 'Location_Income', 'Location_Spending']
    X_new = pd.DataFrame([{
        'Age': age,
        'Education_Enc': edu_enc,
        'Seniority': seniority,
        'Location_Income': loc_income,
        'Location_Spending': loc_spending
    }])
    
    # Reorder columns just to be sure
    X_new = X_new[benchmarks_data['feature_cols']]
    
    # Scale and predict
    X_scaled = scaler.transform(X_new)
    cluster_id = int(kmeans.predict(X_scaled)[0])
    
    # Retrieve benchmarks
    benchmarks = benchmarks_data['cluster_benchmarks'][cluster_id]
    
    return {
        'cluster_id': cluster_id,
        'benchmark_salary': benchmarks['avg_salary'],
        'benchmark_spending': benchmarks['avg_spending'],
        'profile_cluster_averages': benchmarks
    }

if __name__ == '__main__':
    main()
