import os
import re
import pickle
import pandas as pd
import numpy as np

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score


# ============================================================
# CATEGORY CONFIGURATION
# ============================================================

CATEGORY_MAPPING = {
    # Food
    "food": "Food & Dining",
    "food & drink": "Food & Dining",
    "food and drink": "Food & Dining",
    "dining": "Food & Dining",
    "restaurant": "Food & Dining",
    "restaurants": "Food & Dining",
    "groceries": "Food & Dining",
    "grocery": "Food & Dining",
    "supermarket": "Food & Dining",
    "coffee": "Food & Dining",
    "cafe": "Food & Dining",

    # Housing
    "rent": "Rent & Housing",
    "housing": "Rent & Housing",
    "mortgage": "Rent & Housing",

    # Transport
    "travel": "Travel & Transport",
    "transport": "Travel & Transport",
    "transportation": "Travel & Transport",
    "uber/lyft": "Travel & Transport",
    "uber": "Travel & Transport",
    "lyft": "Travel & Transport",
    "taxi": "Travel & Transport",
    "ride share": "Travel & Transport",
    "rideshare": "Travel & Transport",

    # Utilities
    "utilities": "Utilities",
    "bills": "Utilities",
    "bill": "Utilities",
    "phone": "Utilities",

    # Shopping
    "shopping": "Shopping",
    "merchandise": "Shopping",
    "retail": "Shopping",

    # Health
    "health": "Health & Fitness",
    "health & fitness": "Health & Fitness",
    "fitness": "Health & Fitness",
    "medical": "Health & Fitness",
    "pharmacy": "Health & Fitness",
    "healthcare": "Health & Fitness",

    # Entertainment
    "entertainment": "Entertainment",

    # Investment
    "investment": "Investment",
    "investments": "Investment",

    # Income / Salary
    "salary": "Salary",
    "income": "Salary",
    "direct deposit": "Salary",
    "payroll": "Salary",
    "wire transfer": "Salary",

    # Education
    "tuition": "Education",
    "education": "Education",

    # Other
    "other": "Other",
}


# ============================================================
# MANUALLY CURATED TRAINING EXAMPLES
# ============================================================

MANUAL_EXAMPLES = {

    "Food & Dining": [
        # Restaurants
        "restaurant payment",
        "paid for restaurant",
        "dinner at restaurant",
        "lunch at restaurant",
        "breakfast at restaurant",
        "restaurant bill",
        "meal payment",
        "mcdonalds meal",
        "albaik restaurant",
        "kfc restaurant",
        "burger king meal",
        "pizza restaurant",
        "fast food",
        "dine out",
        "takeout order",
        "food delivery",
        "ordered food",
        # Coffee / Cafes
        "coffee at starbucks",
        "starbucks coffee",
        "starbucks",
        "coffee shop",
        "cafe payment",
        "paid for coffee",
        "super card",
        # Groceries / Supermarkets
        "grocery food purchase",
        "supermarket groceries",
        "bought groceries",
        "weekly groceries",
        "grocery store",
        "supermarket",
        "fresh market",
        "whole foods",
        "bought food",
        "grocery shopping",
        "food shopping",
        "produce purchase",
    ],

    "Rent & Housing": [
        "rent payment",
        "monthly rent",
        "apartment rent",
        "house rent",
        "paid landlord",
        "landlord payment",
        "housing payment",
        "mortgage payment",
        "monthly mortgage",
        "home mortgage",
        "apartment maintenance",
        "home maintenance",
        "lease payment",
        "property payment",
        "condo fee",
        "home rent",
        "rent due",
        "rent transfer",
        "paid rent",
        "apartment fee",
        "housing fee",
        "property rent",
        "studio rent",
    ],

    "Travel & Transport": [
        # Ride sharing
        "uber ride",
        "uber trip",
        "uber lyft",
        "lyft ride",
        "careem ride",
        "taxi ride",
        "taxi payment",
        "rideshare payment",
        "ride payment",
        # Public transit
        "bus ticket",
        "train ticket",
        "metro ticket",
        "subway ticket",
        "bus fare",
        # Air travel
        "flight ticket",
        "airline ticket",
        "airport taxi",
        "plane ticket",
        "air travel",
        # Fuel / Driving
        "fuel payment",
        "gas station",
        "car fuel",
        "petrol",
        "gasoline",
        "fill up tank",
        # Other transport
        "parking payment",
        "car rental",
        "toll payment",
        "vehicle maintenance",
    ],

    "Utilities": [
        "electricity bill",
        "monthly electricity bill",
        "water bill",
        "internet bill",
        "stc internet",
        "mobile phone bill",
        "telephone bill",
        "utility payment",
        "paid electricity",
        "paid water bill",
        "wifi payment",
        "broadband bill",
        "gas bill",
        "cable bill",
        "power bill",
        "phone bill",
        "cell phone bill",
        "telecom bill",
    ],

    "Shopping": [
        # Online
        "amazon purchase",
        "amazon electronics",
        "online shopping",
        "online order",
        "ebay purchase",
        # In-store
        "shopping mall",
        "store purchase",
        "retail purchase",
        "best buy",
        "best buy purchase",
        "electronics purchase",
        # Clothes / Personal
        "clothes purchase",
        "bought clothes",
        "clothing store",
        "shoes purchase",
        "fashion purchase",
        "makeup skin care",
        "makeup purchase",
        "cosmetics",
        # Electronics
        "bought laptop",
        "bought phone",
        "gadget purchase",
        "subscription box",
        "sub box",
    ],

    "Health & Fitness": [
        "hospital payment",
        "doctor appointment",
        "medical bill",
        "pharmacy purchase",
        "medicine purchase",
        "drug store purchase",
        "pharmacy",
        "gym membership",
        "gym fee",
        "fitness membership",
        "health insurance",
        "dental clinic",
        "dentist payment",
        "optician",
        "vision care",
        "lab test",
        "blood test",
        "medical appointment",
        "clinic visit",
        "prescription medicine",
        "health checkup",
        "specialist visit",
        "urgent care",
        "chiropractor",
        "therapy session",
        "yoga membership",
        "sports club",
        "health supplement",
        "vitamin purchase",
    ],

    "Entertainment": [
        "cinema ticket",
        "movie ticket",
        "netflix subscription",
        "netflix",
        "spotify subscription",
        "spotify",
        "gaming purchase",
        "video game",
        "concert ticket",
        "entertainment payment",
        "theme park ticket",
        "apple music",
        "youtube premium",
        "hulu subscription",
        "disney plus",
        "streaming service",
        "live show",
        "bowling",
        "game purchase",
        "app purchase",
        "museum ticket",
        "event ticket",
        "stand up comedy",
        "theater ticket",
        "amusement park",
        "escape room",
        "karting",
        "golf game",
        "sports event ticket",
        "music festival",
    ],

    "Investment": [
        "stock investment",
        "investment deposit",
        "bought stocks",
        "mutual fund investment",
        "investment account",
        "portfolio investment",
        "etf investment",
        "shares purchase",
        "brokerage deposit",
        "retirement fund",
        "index fund",
        "crypto purchase",
        "bitcoin purchase",
        "dividend reinvestment",
        "buy shares",
        "invest in stocks",
        "stock purchase",
        "equity investment",
        "savings investment",
        "trading account deposit",
        "investment transfer",
        "stock market",
        "bond purchase",
        "ipo purchase",
    ],

    "Salary": [
        "salary payment",
        "salary payroll deposit",
        "monthly salary",
        "salary deposit",
        "payroll income",
        "received salary",
        "employer salary payment",
        "monthly payroll",
        "direct deposit",
        "paycheck deposit",
        "wage deposit",
        "income deposit",
        "wire transfer",
        "bank transfer received",
        "transferred funds",
        "employer payment",
        "bi-weekly paycheck",
        "biweekly salary",
        "freelance payment",
        "consulting income",
        "contract payment",
        "work income",
        "job salary",
        "earned income",
    ],

    "Education": [
        "tuition payment",
        "school tuition",
        "college tuition",
        "university fee",
        "course fee",
        "education payment",
        "student loan payment",
        "textbook purchase",
        "school supplies",
        "exam fee",
        "certification fee",
        "online course",
    ],

    "Other": [
        "miscellaneous payment",
        "unknown expense",
        "other payment",
        "general expense",
        "uncategorized transaction",
        "misc purchase",
        "general payment",
        "unclassified expense",
    ],

    # ── Arabic examples ──────────────────────────────────────────
}

MANUAL_EXAMPLES_AR = {

    "Food & Dining": [
        "دفعت للطعام",
        "دفعت على الطعام",
        "دفعت للعشاء",
        "دفعت للغداء",
        "دفعت للفطور",
        "دفعت للقهوة",
        "دفعت على العشاء",
        "دفعت على الغداء",
        "دفعت على القهوة",
        "طعام",
        "للطعام",
        "على الطعام",
        "مطعم",
        "وجبة",
        "غداء",
        "للغداء",
        "عشاء",
        "للعشاء",
        "فطور",
        "للفطور",
        "قهوة",
        "للقهوة",
        "مقهى",
        "بقالة",
        "سوبرماركت",
        "توصيل طعام",
        "اكل",
        "للاكل",
        "على الاكل",
        "مطاعم",
        "طلبت اكل",
        "دفعت عشاء",
        "دفعت غداء",
        "دفعت قهوة",
        "مطعم البيك",
        "كنتاكي",
        "ماكدونالدز",
        "برغر",
        "شاورما",
        "فلافل",
        "مندي",
        "كبسة",
        "حلويات",
        "مخبز",
        "خبز",
        "فاكهة",
        "خضار",
        "لحم",
        "دجاج",
    ],

    "Rent & Housing": [
        "إيجار",
        "ايجار",
        "دفعت الايجار",
        "دفعت للايجار",
        "ايجار شقة",
        "ايجار منزل",
        "سكن",
        "فيلا ايجار",
        "ايجار شهري",
    ],

    "Travel & Transport": [
        "أوبر",
        "اوبر",
        "دفعت للاوبر",
        "دفعت اوبر",
        "تاكسي",
        "دفعت للتاكسي",
        "كريم",
        "دفعت كريم",
        "رحلة",
        "وقود",
        "بنزين",
        "للبنزين",
        "محطة وقود",
        "تذكرة طيران",
        "تذكرة سفر",
        "مواصلات",
        "باص",
        "مترو",
        "دفعت بنزين",
        "دفعت للبنزين",
    ],

    "Utilities": [
        "فاتورة كهرباء",
        "فاتورة ماء",
        "فاتورة إنترنت",
        "فاتورة",
        "للفاتورة",
        "كهرباء",
        "للكهرباء",
        "ماء",
        "للماء",
        "إنترنت",
        "للانترنت",
        "اتصالات",
        "stc",
        "موبايلي",
        "زين",
        "دفعت فاتورة",
        "دفعت للفاتورة",
        "فاتورة الكهرباء",
        "فاتورة الانترنت",
    ],

    "Shopping": [
        "تسوق",
        "للتسوق",
        "ملابس",
        "للملابس",
        "شراء ملابس",
        "إلكترونيات",
        "جوال",
        "لابتوب",
        "أمازون",
        "شراء",
        "مول",
        "للمول",
        "بوتيك",
        "دفعت تسوق",
        "دفعت للتسوق",
        "دفعت للملابس",
    ],

    "Health & Fitness": [
        "دكتور",
        "للدكتور",
        "طبيب",
        "للطبيب",
        "مستشفى",
        "للمستشفى",
        "عيادة",
        "صيدلية",
        "للصيدلية",
        "دواء",
        "للدواء",
        "نادي رياضي",
        "جيم",
        "للجيم",
        "تأمين صحي",
        "مراجعة طبية",
        "دفعت دكتور",
        "دفعت للدكتور",
        "دفعت للدواء",
    ],

    "Entertainment": [
        "سينما",
        "للسينما",
        "نتفليكس",
        "سبوتيفاي",
        "ترفيه",
        "للترفيه",
        "تذكرة",
        "ألعاب",
        "للألعاب",
        "حفلة",
        "دفعت سينما",
        "دفعت للسينما",
        "دفعت للترفيه",
    ],

    "Investment": [
        "استثمار",
        "أسهم",
        "محفظة",
        "صندوق استثماري",
        "دفعت استثمار",
    ],

    "Salary": [
        "راتب",
        "استلمت راتب",
        "مرتب",
        "رواتب",
    ],

    "Other": [
        "مصاريف أخرى",
        "دفعة متنوعة",
        "مدفوعات أخرى",
    ],
}


# ============================================================
# TEXT CLEANING
# ============================================================

def clean_text(text):
    if pd.isna(text):
        return ""

    text = str(text).lower().strip()

    text = re.sub(r"http\S+|www\S+", " ", text)
    # Keep ASCII letters/digits, Arabic Unicode block (U+0600–U+06FF), and whitespace
    text = re.sub(r"[^a-z0-9\u0600-\u06ff\s]", " ", text)
    text = re.sub(r"\d+", " number ", text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


# ============================================================
# CATEGORY STANDARDIZATION
# ============================================================

def standardize_category(category):

    if pd.isna(category):
        return "Other"

    category = str(category).strip().lower()

    return CATEGORY_MAPPING.get(category, "Other")


# ============================================================
# LOAD DATA
# ============================================================

def load_user_confirmed_categories(feedback_csv_path):
    """
    Load user-confirmed categorizations exported from the application
    database.  Returns an empty DataFrame if the file does not exist.
    The CSV must have columns: Transaction Description, Category
    """

    if not os.path.exists(feedback_csv_path):
        print(
            "[INFO] No user feedback file found "
            f"({feedback_csv_path}). Skipping."
        )
        return pd.DataFrame(
            columns=["Transaction Description", "Category"]
        )

    df = pd.read_csv(feedback_csv_path)

    # Accept either "confirmed_category" or "Category" column names.
    if "confirmed_category" in df.columns and "Category" not in df.columns:
        df = df.rename(
            columns={"confirmed_category": "Category"}
        )

    required = {"Transaction Description", "Category"}

    if not required.issubset(df.columns):
        print(
            "[WARNING] User feedback CSV is missing required columns. "
            "Expected: Transaction Description, Category. Skipping."
        )
        return pd.DataFrame(
            columns=["Transaction Description", "Category"]
        )

    # Only keep rows that have a confirmed category.
    df = df.dropna(subset=["Category"])
    df = df[df["Category"].str.strip() != ""]

    # Validate that categories are in our standard set.
    valid_categories = set(CATEGORY_MAPPING.values())

    df = df[df["Category"].isin(valid_categories)].copy()

    print(
        f"User Feedback Records Loaded: {len(df)}"
    )

    return df[["Transaction Description", "Category"]]


def load_and_standardize_data(
    expenses_csv_path,
    personal_finance_path,
    user_feedback_path=None,
):

    print("\n--- Loading and Standardizing Datasets ---")

    frames = []

    # --------------------------------------------------------
    # EXPENSES DATASET
    # --------------------------------------------------------

    if not os.path.exists(expenses_csv_path):
        raise FileNotFoundError(
            f"Expenses dataset not found: {expenses_csv_path}"
        )

    print(f"Loading Expenses Dataset: {expenses_csv_path}")

    df_exp = pd.read_csv(expenses_csv_path)

    exp = pd.DataFrame()

    # Use Description when available; fall back to Category name so rows
    # with no description still contribute a training signal.
    exp["Transaction Description"] = df_exp.apply(
        lambda row: (
            str(row["Description"]).strip()
            if pd.notna(row["Description"]) and str(row["Description"]).strip()
            else str(row["Category"]).strip()
        ),
        axis=1,
    )

    exp["Category"] = (
        df_exp["Category"]
        .apply(standardize_category)
    )

    frames.append(exp)

    print(f"Expenses Dataset Records: {len(exp)}")

    # --------------------------------------------------------
    # PERSONAL FINANCE DATASET
    # --------------------------------------------------------

    actual_pf_path = personal_finance_path

    pf_found = False

    if not os.path.exists(actual_pf_path):

        if actual_pf_path.lower().endswith(".csv"):

            xlsx_path = actual_pf_path[:-4] + ".xlsx"

            if os.path.exists(xlsx_path):

                actual_pf_path = xlsx_path

                print(
                    "Personal Finance CSV not found. "
                    f"Using Excel: {xlsx_path}"
                )

                pf_found = True

            else:

                print(
                    "[WARNING] Personal Finance dataset not found. "
                    "Training with Expenses dataset only."
                )

        else:

            print(
                f"[WARNING] Personal Finance dataset not found: "
                f"{actual_pf_path}. Training with Expenses dataset only."
            )

    else:

        pf_found = True

    if pf_found:

        if actual_pf_path.lower().endswith(".xlsx"):

            df_pf = pd.read_excel(actual_pf_path)

        else:

            df_pf = pd.read_csv(actual_pf_path)

        pf = pd.DataFrame()

        pf["Transaction Description"] = (
            df_pf["Transaction Description"]
            .fillna("")
            .astype(str)
        )

        pf["Category"] = (
            df_pf["Category"]
            .apply(standardize_category)
        )

        # Exclude "Other" records from the Personal Finance dataset —
        # their descriptions are too varied and ambiguous, which adds
        # noise that hurts accuracy on all other categories.
        pf = pf[pf["Category"] != "Other"].copy()

        frames.append(pf)

        print(f"Personal Finance Dataset Records (excl. Other): {len(pf)}")

    else:

        print("Personal Finance Dataset Records: 0 (skipped)")

    # --------------------------------------------------------
    # USER FEEDBACK (confirmed categorizations)
    # --------------------------------------------------------

    if user_feedback_path is not None:

        feedback_df = load_user_confirmed_categories(
            user_feedback_path
        )

        if len(feedback_df) > 0:

            frames.append(feedback_df)

            print(
                f"User Feedback Records Added: {len(feedback_df)}"
            )

    # --------------------------------------------------------
    # COMBINE
    # --------------------------------------------------------

    combined = pd.concat(
        frames,
        ignore_index=True
    )

    combined["Transaction Description"] = (
        combined["Transaction Description"]
        .apply(clean_text)
    )

    combined = combined[
        combined["Transaction Description"].str.len() >= 3
    ].copy()

    combined = combined.dropna(
        subset=["Category"]
    )

    combined = combined.drop_duplicates(
        subset=[
            "Transaction Description",
            "Category"
        ]
    )

    print(
        f"Valid Dataset Records After Cleaning: "
        f"{len(combined)}"
    )

    print("\nCategory Distribution:")

    print(
        combined["Category"]
        .value_counts()
        .to_string()
    )

    return combined


# ============================================================
# ADD MANUAL EXAMPLES
# ============================================================

def add_manual_training_examples(df):

    rows = []

    # Repeat curated examples to give strong,
    # clear signals for common financial transactions.

    repeat_count = 15

    for source in (MANUAL_EXAMPLES, MANUAL_EXAMPLES_AR):
        for category, descriptions in source.items():

            for description in descriptions:

                cleaned = clean_text(description)

                for _ in range(repeat_count):

                    rows.append({
                        "Transaction Description": cleaned,
                        "Category": category,
                    })

    manual_df = pd.DataFrame(rows)

    result = pd.concat(
        [df, manual_df],
        ignore_index=True
    )

    print(
        f"\nAdded {len(manual_df)} curated training records."
    )

    print(
        f"Final Training Dataset Size: {len(result)}"
    )

    return result


# ============================================================
# MODEL
# ============================================================

def create_model():

    return Pipeline([

        (
            "tfidf",

            TfidfVectorizer(

                ngram_range=(1, 2),

                lowercase=True,

                sublinear_tf=True,

                min_df=1,

                max_df=0.98,

                max_features=15000,
            )
        ),

        (
            "classifier",

            LogisticRegression(

                max_iter=3000,

                class_weight="balanced",

                solver="lbfgs",

                random_state=42,
            )
        ),
    ])


# ============================================================
# TRAIN MODEL
# ============================================================

def train_and_export_classifier(
    df,
    model_export_path
):

    print("\n--- Training Expense Categorization Model ---")

    training_df = add_manual_training_examples(df)

    X = training_df["Transaction Description"]

    y = training_df["Category"]

    class_counts = y.value_counts()

    valid_classes = class_counts[
        class_counts >= 2
    ].index

    training_df = training_df[
        training_df["Category"].isin(valid_classes)
    ].copy()

    X = training_df["Transaction Description"]

    y = training_df["Category"]

    X_train, X_test, y_train, y_test = (
        train_test_split(

            X,

            y,

            test_size=0.20,

            random_state=42,

            stratify=y,
        )
    )

    model = create_model()

    print(
        f"Training on {len(X_train)} records."
    )

    print(
        f"Validating on {len(X_test)} records."
    )

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    accuracy = accuracy_score(
        y_test,
        predictions
    )

    print("\n===================================")

    print(
        f"VALIDATION ACCURACY: {accuracy:.4f}"
    )

    print("===================================")

    print("\nClassification Report:")

    print(
        classification_report(
            y_test,
            predictions,
            zero_division=0
        )
    )

    # Retrain using all available records.

    print(
        "\nRetraining final model "
        "using complete dataset..."
    )

    final_model = create_model()

    final_model.fit(X, y)

    with open(model_export_path, "wb") as file:

        pickle.dump(
            final_model,
            file
        )

    print(
        f"\nModel successfully exported to:\n"
        f"{model_export_path}"
    )

    return final_model


# ============================================================
# VERIFY MODEL
# ============================================================

def verify_exported_model(model_path):

    print("\n--- Verifying Model Predictions ---")

    with open(model_path, "rb") as file:

        model = pickle.load(file)

    tests = [

        "Paid 250 SAR for restaurant",

        "Coffee at Starbucks",

        "Uber ride to airport",

        "Rent payment for July",

        "Monthly electricity bill",

        "Salary payroll deposit",

        "Amazon purchase electronics",

        "Doctor appointment at hospital",

        "Netflix monthly subscription",

        "Bought stocks for investment",

        "Flight ticket to Paris",

        "Paid STC internet bill",
    ]

    correct_expectations = [

        "Food & Dining",

        "Food & Dining",

        "Travel & Transport",

        "Rent & Housing",

        "Utilities",

        "Salary",

        "Shopping",

        "Health & Fitness",

        "Entertainment",

        "Investment",

        "Travel & Transport",

        "Utilities",
    ]

    correct_count = 0

    print()

    for description, expected in zip(
        tests,
        correct_expectations
    ):

        cleaned_description = clean_text(description)

        prediction = model.predict(
            [cleaned_description]
        )[0]

        probabilities = model.predict_proba(
            [cleaned_description]
        )[0]

        confidence = float(
            np.max(probabilities)
        )

        is_correct = prediction == expected

        if is_correct:
            correct_count += 1

        status = "PASS" if is_correct else "FAIL"

        print(
            f"[{status}] "
            f"{description}"
        )

        print(
            f"       Expected:   {expected}"
        )

        print(
            f"       Prediction: {prediction}"
        )

        print(
            f"       Confidence: {confidence:.2%}"
        )

    test_accuracy = (
        correct_count / len(tests)
    )

    print("\n===================================")

    print(
        f"SAMPLE TEST ACCURACY: "
        f"{correct_count}/{len(tests)} "
        f"({test_accuracy:.2%})"
    )

    print("===================================")


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    EXPENSES_CSV = (
        "Expenses Data Set.csv"
    )

    PERSONAL_FINANCE_DATA = (
        "Personal_Finance_Dataset.csv"
    )

    MODEL_PATH = (
        "expense_categorizer_model.pkl"
    )

    # User-confirmed categorizations exported from the app database.
    # Run `python export_confirmed_categories.py` to refresh this file
    # before retraining to incorporate the latest user feedback.
    USER_FEEDBACK_CSV = (
        "user_confirmed_categories.csv"
    )

    base_dir = os.path.dirname(
        os.path.abspath(__file__)
    )

    expenses_path = os.path.join(
        base_dir,
        EXPENSES_CSV
    )

    personal_finance_path = os.path.join(
        base_dir,
        PERSONAL_FINANCE_DATA
    )

    model_export_path = os.path.join(
        base_dir,
        MODEL_PATH
    )

    user_feedback_path = os.path.join(
        base_dir,
        USER_FEEDBACK_CSV
    )

    try:

        # 1. Load datasets.

        combined_df = (
            load_and_standardize_data(
                expenses_path,
                personal_finance_path,
                user_feedback_path,
            )
        )

        # 2. Train and export model.

        train_and_export_classifier(
            combined_df,
            model_export_path
        )

        # 3. Verify model.

        verify_exported_model(
            model_export_path
        )

        print(
            "\n=== SUCCESS: "
            "Expense Categorization Model "
            "Training Completed ==="
        )

    except Exception as error:

        print(
            f"\n[ERROR] {error}"
        )

        import traceback

        traceback.print_exc()