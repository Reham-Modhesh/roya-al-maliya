import React, { useState, useEffect } from 'react';
import LandingPage from "./pages/LandingPage";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";
import AdminPanel from "./pages/AdminPanel";
import Overview from "./pages/Overview";
import NewSimulation from "./pages/NewSimulation";
import HomePurchaseForm from "./pages/HomePurchaseForm";
import LoanForm from "./pages/LoanForm";
import CarPurchaseForm from "./pages/CarPurchaseForm";
import InvestmentForm from "./pages/InvestmentForm";
import InvestmentResults from "./pages/InvestmentResults";
import EducationForm from "./pages/EducationForm";
import EntertainmentForm from "./pages/EntertainmentForm";
import SimulationResults from "./pages/SimulationResults";
import ScenarioComparison from "./pages/ScenarioComparison";
import SimulationHistory from "./pages/SimulationHistory";
import Recommendations from "./pages/Recommendations";
import FinancialInfo from "./pages/FinancialInfo";
import { 
  Home, 
  PieChart, 
  BrainCircuit, 
  TrendingUp, 
  User as UserIcon, 
  LogOut,
  Activity, 
  ArrowUpRight, 
  ArrowDownRight, 
  Info,
  CheckCircle,
  RefreshCw,
  Plus,
  Sliders,
  DollarSign,
  TrendingDown,
  Sparkles,
  Lock,
  Wallet,
  Shield,
  BarChart2,
  Clock,
  PlusCircle,
} from 'lucide-react';
import { apiService, tokenStorage, decodeTokenPayload } from './services/api';
import { useLanguage } from './i18n/LanguageContext';

// Pure helper — compute age from ISO date string (yyyy-mm-dd)
function calcAge(dob) {
  if (!dob) return 0;
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return Math.max(0, age);
}

const EXP_CAT_KEY = {
  'Food & Dining': 'exp_cat_food', 'Rent & Housing': 'exp_cat_rent',
  'Travel & Transport': 'exp_cat_transport', 'Utilities': 'exp_cat_utilities',
  'Shopping': 'exp_cat_shopping', 'Health & Fitness': 'exp_cat_health',
  'Entertainment': 'exp_cat_entertainment', 'Investment': 'exp_cat_investment',
  'Salary': 'exp_cat_salary', 'Other': 'exp_cat_other',
};
function tExpCat(cat, t) { return t(EXP_CAT_KEY[cat] || 'exp_cat_other'); }

function App() {
  // --- CORE VIEW STATE ---
  const { t, lang, setLang } = useLanguage();
  const [authLoading, setAuthLoading] = useState(true);
  const [currentView, setCurrentView] = useState('landing');
  const [onboardLoading, setOnboardLoading] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [userRole, setUserRole] = useState(() => localStorage.getItem('roya_user_role') || 'user');
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem('roya_user_email') || '');

  // Active navigation tab on the dashboard
const [activeTab, setActiveTab] = useState(() => {
  // Migrate stale 'Home' persisted state → 'Overview' (renamed tab)
  const saved = localStorage.getItem('roya_active_tab');
  return (!saved || saved === 'Home') ? 'Overview' : saved;
});

  // --- FINANCIAL PROFILE STATE VARIABLES (USER PROFILE) ---
  const [userProfile, setUserProfile] = useState({
     name: '',

    age: '',

    income: '',

    debt: '',

    savings: '',

    monthlyDebtPayments: '',

    creditScore: '',

    education: "",

    city: '',
  });

  // Onboarding form state
  // Sidebar collapse state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Income edit state for Settings tab
  const [incomeEditing, setIncomeEditing] = useState(false);
  const [incomeEditVal, setIncomeEditVal] = useState('');
  const [incomeSaving, setIncomeSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    dob: '',
    income: '',
    debt: '',
    education: "",
    city: '',
    savings: '',
    monthlyDebtPayments: '',
    creditScore: '',
  });

  const [formErrors, setFormErrors] = useState({
    savings: '',
    monthlyDebt: '',
    creditScore: '',
  });

  // --- CORE DASHBOARD STATS (STATE VARIABLES POPULATED BY AI BACKEND) ---
  // Total Balance Card: state variable (default SAR 6,770.00 as requested)
  const [totalBalance, setTotalBalance] = useState(6770.00);

  // Cashflow: state variables
  const [cashflow, setCashflow] = useState({
    income: '', // monthly income (SAR)
    expenses: '', // monthly expenses (SAR)
    net: '',
  });

  const [loanForm, setLoanForm] = useState({
  amounts: "",
  durations: "",
  interestRate: "",
  purpose: "",
});

const [loanComparison, setLoanComparison] = useState(null);
const [loanLoading, setLoanLoading] = useState(false);

// --- INVESTMENT ANALYSIS STATE ---
const [investmentResult, setInvestmentResult] = useState(null);
const [investmentLoading, setInvestmentLoading] = useState(false);
const [investmentError, setInvestmentError] = useState('');
const [invResultData, setInvResultData] = useState(null);
const [invResultFormData, setInvResultFormData] = useState(null);

  // Health Score: circular progress gauge score (0-100 state variable)
  const [healthScore, setHealthScore] = useState(0);
  const [defaultProbability, setDefaultProbability] = useState(0);
  const [creditClass, setCreditClass] = useState('');

  // Liabilities Card: state variables
  const [liabilities, setLiabilities] = useState({
    totalDebt: 0,
    monthlyPayment: 0,
  });

  // Smart Expense Tracker: state variables
  const [expenseText, setExpenseText] = useState('');
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseResult, setExpenseResult] = useState(null);
  const [expenseError, setExpenseError] = useState(null);
  
  // Transaction list (updates the expenses list/chart dynamically)
  const [transactions, setTransactions] = useState([]);
  const [expensesLoading, setExpensesLoading] = useState(false);

  // AI Debt Simulator: state variables
  const [simulateAmount, setSimulateAmount] = useState('');
  const [simulateIncome, setSimulateIncome] = useState(''); // monthly income
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState(null);

  // ── Home Purchase simulation state (Task #6) ────────────────────────────────
  const [homePurchaseResult, setHomePurchaseResult] = useState(null);
  const [homePurchaseFormData, setHomePurchaseFormData] = useState(null);
  const [simulationHistory, setSimulationHistory] = useState(() => {
    try {
      const uid = localStorage.getItem('roya_user_id');
      if (!uid) return [];
      return JSON.parse(localStorage.getItem(`roya_sim_history_${uid}`) || '[]');
    } catch { return []; }
  });

  // --- ADD EXPENSE / INCOME MODAL STATE VARIABLES ---
  const [activeModal, setActiveModal] = useState(null); // 'expense' | 'income' | null
  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    note: ''
  });
  const [incomeForm, setIncomeForm] = useState({
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    note: ''
  });

  // --- BUDGET TAB STATE VARIABLES ---
  const [aiBudget, setAiBudget] = useState(null);
const [budgets, setBudgets] = useState([
  { category: 'Rent', allocated: 0, spent: 0 },
  { category: 'Food', allocated: 0, spent: 0 },
  { category: 'Shopping', allocated: 0, spent: 0 },
  { category: 'Bills', allocated: 0, spent: 0 },
  { category: 'Transport', allocated: 0, spent: 0 },
  { category: 'Health', allocated: 0, spent: 0 },
  { category: 'Education', allocated: 0, spent: 0 },
  { category: 'Entertainment', allocated: 0, spent: 0 },
  { category: 'Other', allocated: 0, spent: 0 },
]);
  const [editingCategory, setEditingCategory] = useState(null); // string | null
  const [editAllocatedValue, setEditAllocatedValue] = useState('');

  // --- RE-TRIGGER AI RISK SCORE ON PROFILE / SLIDER ADJUSTMENT ---
  // Pull risk profile calculations from local FastAPI or mock
  const fetchRiskAndDemographics = async (age, income, debt) => {
    try {
      const riskData = await apiService.getRiskScore({ age, income, debt });
      const score = Math.max(10, Math.min(100, Math.round((1 - riskData.default_probability) * 100)));
      
      setHealthScore(score);
      setDefaultProbability(riskData.default_probability);
      setCreditClass(riskData.credit_score);
    } catch (err) {
      console.error('Error fetching risk score:', err);
    }
  };




// =====================================================
// RESTORE LAST ANALYSIS RESULTS AFTER PAGE REFRESH
// =====================================================
useEffect(() => {
  localStorage.setItem('roya_active_tab', activeTab);
}, [activeTab]);

// Reload simulation history from server (+ localStorage fallback) on sign-in
useEffect(() => {
  if (currentView === 'dashboard') {
    const uid = localStorage.getItem('roya_user_id');
    if (!uid) return;
    // Load from server; fall back to localStorage if server fails
    apiService.getSimulations(uid).then(serverHistory => {
      if (serverHistory && serverHistory.length > 0) {
        setSimulationHistory(serverHistory);
      } else {
        try {
          const local = JSON.parse(localStorage.getItem(`roya_sim_history_${uid}`) || '[]');
          setSimulationHistory(local);
        } catch { setSimulationHistory([]); }
      }
    }).catch(() => {
      try {
        const local = JSON.parse(localStorage.getItem(`roya_sim_history_${uid}`) || '[]');
        setSimulationHistory(local);
      } catch { setSimulationHistory([]); }
    });
  }
}, [currentView]);

useEffect(() => {
  const savedInvestmentResult =
    localStorage.getItem("roya_investment_result");

  const savedLoanComparison =
    localStorage.getItem("roya_loan_comparison");

  if (savedInvestmentResult) {
    try {
      setInvestmentResult(
        JSON.parse(savedInvestmentResult)
      );
    } catch (error) {
      console.error(
        "Failed to restore investment result:",
        error
      );

      localStorage.removeItem(
        "roya_investment_result"
      );
    }
  }

  if (savedLoanComparison) {
    try {
      setLoanComparison(
        JSON.parse(savedLoanComparison)
      );
    } catch (error) {
      console.error(
        "Failed to restore loan comparison:",
        error
      );

      localStorage.removeItem(
        "roya_loan_comparison"
      );
    }
  }
}, []);

  // Run on startup to check backend status
  useEffect(() => {
    const checkServer = async () => {
      try {
        await apiService.checkStatus();
        setIsLiveMode(true); // Default to live mode if server is active!
      } catch (err) {
        setIsLiveMode(false); // Default to mock mode if server is offline
      }
    };
    checkServer();
  }, []);

  useEffect(() => {
  const loadUserExpenses = async () => {
    const savedUserId = localStorage.getItem("roya_user_id");

    if (!savedUserId) {
      return;
    }

    try {
      setExpensesLoading(true);

      
      const response = await apiService.getUserExpenses(savedUserId);



      const databaseExpenses = response.expenses.map((expense) => ({
        id: expense.id,
        description: expense.description,
        amount: Number(expense.amount),
        category: expense.category,
        confidence: expense.confidence,
        createdAt: expense.created_at,
        type: "Expense",
      }));

      setTransactions(databaseExpenses);

      console.log(
        "Expenses restored from database:",
        databaseExpenses
      );
    } catch (error) {
      console.error(
        "Failed to load user expenses:",
        error
      );
    } finally {
      setExpensesLoading(false);
    }
  };

  loadUserExpenses();
}, []);



  // Update dynamic calculations of Cashflow Net whenever income or expenses changes
useEffect(() => {
  const totalMonthlyExpenses = transactions
    .filter((transaction) => transaction.type === "Expense")
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  const monthlyIncome =
    Number(userProfile.income || 0) / 12;

  setCashflow({
    income: Math.round(monthlyIncome),
    expenses: Math.round(totalMonthlyExpenses),
    net: Math.round(
      monthlyIncome - totalMonthlyExpenses
    ),
  });

}, [transactions, userProfile.income]);

  // --- HANDLERS ---

  useEffect(() => {

  const restoreCurrentUser = async () => {
    const token = tokenStorage.get();
    const savedUserId = localStorage.getItem("roya_user_id");

    if (!token && !savedUserId) {
      setAuthLoading(false);
      return;
    }

    // ── Phase 1: instant restore from JWT payload (no network) ──
    // Tokens issued after the profile-snapshot update embed name, role, and
    // has_income directly so the app can show the correct view immediately,
    // even when the backend is slow or temporarily unreachable.
    if (token) {
      const localPayload = decodeTokenPayload(token);
      if (localPayload && localPayload.sub) {
        const cachedRole  = localPayload.role  || localStorage.getItem('roya_user_role') || 'user';
        const cachedEmail = localPayload.email || localStorage.getItem('roya_user_email') || '';
        const cachedName  = localPayload.name  || '';

        if (cachedName) setUserProfile(prev => ({ ...prev, name: cachedName }));
        setUserRole(cachedRole);
        setUserEmail(cachedEmail);

        // Check token expiry locally so we don't leave an expired token sitting
        const nowSecs = Math.floor(Date.now() / 1000);
        if (localPayload.exp && localPayload.exp < nowSecs) {
          // Expired — clear and bail before any network call
          console.warn("Session expired (local check) — signing out.");
          tokenStorage.clear();
          localStorage.removeItem("roya_user_id");
          localStorage.removeItem("roya_user_role");
          localStorage.removeItem("roya_user_email");
          setCurrentView("landing");
          setAuthLoading(false);
          return;
        }

        // Show the right view immediately using embedded snapshot
        if (localPayload.has_income) {
          setCurrentView("dashboard");
        } else {
          setCurrentView("onboarding");
        }

        // Release the loading spinner so the user sees content right away
        setAuthLoading(false);
      }
    }

    // ── Phase 2: background server sync for the full profile ──
    // This runs after the UI is already showing.  Failures here are silent
    // for transient errors; only a definitive 401 signs the user out.
    try {
      let response;
      if (token) {
        response = await apiService.getMe();
      } else {
        // Legacy fallback: sessions created before JWT support
        response = await apiService.getUser(savedUserId);
      }
      const user = response.user;

      setUserProfile({
        name: user.name,
        age: user.age,
        income: user.annual_income,
        debt: user.total_debt,
        education: user.education_level,
        city: user.location,
      });

      setHealthScore(user.financial_health_score);
      setUserRole(user.role || localStorage.getItem('roya_user_role') || 'user');
      setUserEmail(user.email || localStorage.getItem('roya_user_email') || '');

      // Persist resolved identifiers so other parts of the app can read them
      if (user.id) localStorage.setItem('roya_user_id', user.id.toString());
      if (user.role) localStorage.setItem('roya_user_role', user.role);
      if (user.email) localStorage.setItem('roya_user_email', user.email);

      // Reconcile view with authoritative server data
      if (user.annual_income > 0) {
        setCurrentView("dashboard");
      } else {
        setCurrentView("onboarding");
      }

      console.log("Session synced from server:", user.email);
    } catch (error) {
      const status = error?.response?.status ?? error?.status;
      if (status === 401) {
        // Definitive auth failure — the token was rejected server-side
        console.warn("Session rejected by server — signing out.");
        tokenStorage.clear();
        localStorage.removeItem("roya_user_id");
        localStorage.removeItem("roya_user_role");
        localStorage.removeItem("roya_user_email");
        setCurrentView("landing");
        setUserProfile({ name: '', age: '', income: '', debt: '', education: '', city: '' });
      } else {
        // Transient network / server error — keep the locally-decoded view
        // that Phase 1 already applied; user stays logged in.
        console.warn("Background session sync failed (transient) — keeping local session:", error.message);
      }
    } finally {
      // Ensure the spinner is cleared even if Phase 1 was skipped (legacy path)
      setAuthLoading(false);
    }
  };


  restoreCurrentUser();
}, []);

useEffect(() => {
const categoryMapping = {
  "Food & Dining": "Food",
  "Travel & Transport": "Transport",
  "Rent & Housing": "Rent",

  "Utilities": "Bills",
  "Bills & Utilities": "Bills",

  "Shopping": "Shopping",
  "Health & Medical": "Health",
  "Education": "Education",
  "Entertainment": "Entertainment",
  "Other": "Other",
};

  const spentByCategory = transactions.reduce(
    (totals, transaction) => {
      if (transaction.type !== "Expense") {
        return totals;
      }

      const budgetCategory =
        categoryMapping[transaction.category] || "Other";

      totals[budgetCategory] =
        (totals[budgetCategory] || 0) +
        Number(transaction.amount);

      return totals;
    },
    {}
  );

  setBudgets((previousBudgets) =>
    previousBudgets.map((budget) => ({
      ...budget,
      spent: spentByCategory[budget.category] || 0,
    }))
  );
}, [transactions]);
  
  // View 1: Handle onboarding registration form submission
 const handleOnboardSubmit = async (e) => {
  e.preventDefault();

  const computedAge = calcAge(formData.dob);

  // Validate the three required fields with inline messages
  const errs = { savings: '', monthlyDebt: '', creditScore: '' };
  if (formData.savings === '' || formData.savings === null) {
    errs.savings = t('ob_err_savings_required');
  }
  if (formData.monthlyDebtPayments === '' || formData.monthlyDebtPayments === null) {
    errs.monthlyDebt = t('ob_err_monthly_debt_required');
  }
  if (formData.creditScore === '' || formData.creditScore === null) {
    errs.creditScore = t('ob_err_credit_score_required');
  } else {
    const cs = Number(formData.creditScore);
    if (cs < 300 || cs > 850) {
      errs.creditScore = t('ob_err_credit_score_range');
    }
  }
  if (errs.savings || errs.monthlyDebt || errs.creditScore) {
    setFormErrors(errs);
    return;
  }

  if (
    !formData.name.trim() ||
    !formData.dob ||
    computedAge < 18 ||
    !formData.income ||
    !formData.debt
  ) {
    if (formData.dob && computedAge < 18) {
      alert(t('ob_underage'));
    }
    return;
  }

  setOnboardLoading(true);

  try {
    const profileData = {
      name: formData.name,
      age: computedAge,
      income: parseFloat(formData.income),
      debt: parseFloat(formData.debt),
      education: formData.education || "Bachelor's",
      city: formData.city || "Riyadh",
      savings:
        parseFloat(formData.savings),

      monthlyDebtPayments:
         parseFloat(formData.monthlyDebtPayments),

      creditScore:
           parseInt(formData.creditScore, 10),
    };

    // =====================================================
    // SEND REAL DATA TO FASTAPI BACKEND
    // =====================================================

    const existingUserId = localStorage.getItem("roya_user_id");

    const onboardingResult = await apiService.onboardUser({
      name: profileData.name,
      age: profileData.age,
      annualIncome: profileData.income,
      totalDebt: profileData.debt,
      educationLevel: profileData.education,
      location: profileData.city,
      currentSavings: profileData.savings,
      monthlyDebtPayments: profileData.monthlyDebtPayments,
      creditScore: profileData.creditScore,
      existingUserId: existingUserId ? parseInt(existingUserId, 10) : null,
    });

    localStorage.setItem(
  "roya_user_id",
  onboardingResult.user_id.toString()
);

    console.log("REAL ONBOARDING RESULT:", onboardingResult);

    setAiBudget(onboardingResult.recommended_monthly_budget);

    const recommendedBudget = onboardingResult.recommended_monthly_budget;

setBudgets([
  {
    category: 'Essentials',
    allocated: Math.round(recommendedBudget.essentials_limit_50),
    spent: 0,
  },
  {
    category: 'Wants',
    allocated: Math.round(recommendedBudget.wants_limit_30),
    spent: 0,
  },
  {
    category: 'Savings',
    allocated: Math.round(recommendedBudget.savings_limit_20),
    spent: 0,
  },
]);

    // =====================================================
    // SAVE USER PROFILE
    // =====================================================

    setUserProfile(profileData);

setTotalBalance(
  Number(profileData.savings || 0)
);

setLiabilities({
  totalDebt:
    Number(profileData.debt || 0),

  monthlyPayment:
    Number(
      profileData.monthlyDebtPayments || 0
    ),
});

    // =====================================================
    // UPDATE ML RESULTS
    // =====================================================

    setHealthScore(
      Math.round(onboardingResult.financial_health_score)
    );

    setDefaultProbability(
      onboardingResult.default_probability
    );

    setCreditClass(
      onboardingResult.credit_bracket
    );



    // =====================================================
    // UPDATE CASHFLOW
    // =====================================================

    const monthlyIncome =
      onboardingResult
        .recommended_monthly_budget
        .monthly_net_income;

    const benchmarkSpending =
      onboardingResult
        .socio_economic_profile
        .benchmark_spending;

    // Do NOT pre-fill expenses with benchmark data — expenses must reflect
    // only what the user actually enters via the expense tracker.
    setCashflow({
      income: Math.round(monthlyIncome),
      expenses: 0,
      net: Math.round(monthlyIncome),
    });

    // =====================================================
    // UPDATE BENCHMARK DATA
    // =====================================================

   

    // =====================================================
    // MOVE TO DASHBOARD ONLY AFTER SUCCESS
    // =====================================================

    setCurrentView("dashboard");

  } catch (error) {
    console.error("Onboarding failed:", error);

    alert(
      `Could not create financial profile.\n${error.message}`
    );

  } finally {
    setOnboardLoading(false);
  }
};

  // View 2: Home Tab -> Slider Adjustments
  const handleSliderAgeChange = (e) => {
    const ageVal = parseInt(e.target.value, 10);
    setUserProfile(prev => ({ ...prev, age: ageVal }));
    
    if (isLiveMode) {
      fetchRiskAndDemographics(ageVal, userProfile.income, userProfile.debt);
    } else {
      const incomeVal = userProfile.income;
      const debtVal = userProfile.debt;
      const dti = incomeVal > 0 ? (debtVal / incomeVal) : 0.15;
      let defProb = 0.05;
      if (dti > 0.4) defProb += 0.25;
      else if (dti > 0.2) defProb += 0.1;
      if (incomeVal < 50000) defProb += 0.15;
      if (ageVal > 60 || ageVal < 22) defProb += 0.05;
      defProb = Math.max(0.01, Math.min(0.95, defProb));
      const score = Math.max(10, Math.min(100, Math.round((1 - defProb) * 100)));
      setHealthScore(score);
    }
  };

  const handleSliderIncomeChange = (e) => {
    const incomeVal = parseInt(e.target.value, 10);
    setUserProfile(prev => ({ ...prev, income: incomeVal }));
    setSimulateIncome(Math.round(incomeVal / 12).toString());
    
    if (isLiveMode) {
      fetchRiskAndDemographics(userProfile.age, incomeVal, userProfile.debt);
    } else {
      const ageVal = userProfile.age;
      const debtVal = userProfile.debt;
      const dti = incomeVal > 0 ? (debtVal / incomeVal) : 0.15;
      let defProb = 0.05;
      if (dti > 0.4) defProb += 0.25;
      else if (dti > 0.2) defProb += 0.1;
      if (incomeVal < 50000) defProb += 0.15;
      if (ageVal > 60 || ageVal < 22) defProb += 0.05;
      defProb = Math.max(0.01, Math.min(0.95, defProb));
      const score = Math.max(10, Math.min(100, Math.round((1 - defProb) * 100)));
      setHealthScore(score);
    }
  };

  const handleModalExpenseSubmit = async (e) => {
  e.preventDefault();

  const amountVal =
    parseFloat(expenseForm.amount);

  if (
    isNaN(amountVal) ||
    amountVal <= 0 ||
    !expenseForm.category
  ) {
    alert(
      "Please provide a valid amount and select a category."
    );

    return;
  }

  const savedUserId =
    localStorage.getItem("roya_user_id");

  if (!savedUserId) {
    alert("No logged-in user found.");
    return;
  }

  try {
    const description =
      expenseForm.note.trim() ||
      `${expenseForm.category} Expense`;

    const response =
      await apiService.saveExpense({

        user_id:
          Number(savedUserId),

        description,

        amount:
          amountVal,
      });

    const savedExpense =
      response.expense;

    const newTransaction = {
      id:
        savedExpense.id,

      description:
        savedExpense.description,

      amount:
        Number(savedExpense.amount),

      category:
        savedExpense.category,

      confidence:
        savedExpense.confidence,

      createdAt:
        savedExpense.created_at,

      type:
        "Expense",
    };

    setTransactions((prev) => [
      newTransaction,
      ...prev,
    ]);

    setExpenseForm({
      amount: '',

      category: '',

      date:
        new Date()
          .toISOString()
          .split('T')[0],

      note: '',
    });

    setActiveModal(null);

  } catch (error) {
    console.error(
      "Failed to save expense:",
      error
    );

    alert(error.message);
  }
};

  // Modals: Add Income Submit Handler
  const handleModalIncomeSubmit = async (e) => {
    e.preventDefault();
    const amountVal = parseFloat(incomeForm.amount);
    if (isNaN(amountVal) || amountVal <= 0 || !incomeForm.category) {
      alert("Please provide a valid amount and select a category.");
      return;
    }

    const payload = {
      amount: amountVal,
      category: incomeForm.category,
      date: incomeForm.date,
      note: incomeForm.note,
      type: 'Income'
    };

    try {
      await apiService.addTransaction(payload);
    } catch (err) {
      console.error("Failed to post transaction:", err);
    }

    // Update Cash Balance (Add Income)
    setTotalBalance(prev => prev + amountVal);

    // Append to Transaction History list
    const newTx = {
      id: Date.now(),
      description: incomeForm.note.trim() || `${incomeForm.category} Income`,
      amount: amountVal,
      category: incomeForm.category,
      type: 'Income',
      date: incomeForm.date
    };
    setTransactions(prev => [newTx, ...prev]);

    // Reset Form & Close Modal
    setIncomeForm({
      amount: '',
      category: '',
      date: new Date().toISOString().split('T')[0],
      note: ''
    });
    setActiveModal(null);
  };
const handleAnalyzeInvestment = async () => {
  setInvestmentLoading(true);

  setInvestmentError("");

  try {
    const profileData = {
      monthly_income:
        Number(userProfile.income || 0) / 12,

      monthly_expenses:
        Number(cashflow.expenses || 0),

      current_savings:
        Number(userProfile.savings || 0),

      current_debt:
        Number(userProfile.debt || 0),

      monthly_debt_payments:
        Number(
          userProfile.monthlyDebtPayments || 0
        ),

      credit_score:
        Number(userProfile.creditScore || 650),

      age:
        Number(userProfile.age || 0),

      financial_health_score:
        Number(healthScore || 0),
    };

    console.log(
      "Investment Analysis Payload:",
      profileData
    );

    const response =
      await apiService.analyzeInvestment(
        profileData
      );

    const result = response.result;

    setInvestmentResult(result);

    localStorage.setItem(
      "roya_investment_result",
      JSON.stringify(result)
    );

  } catch (error) {
    console.error(
      "Investment analysis failed:",
      error
    );

    setInvestmentError(
      error.message ||
      "Could not analyze investment."
    );

  } finally {
    setInvestmentLoading(false);
  }
};
// View 2: Smart Expense Tracker
const handleAddExpense = async (e) => {
  e.preventDefault();

  if (!expenseText.trim()) return;

  const savedUserId = localStorage.getItem("roya_user_id");

  if (!savedUserId) {
    alert("No logged-in user found.");
    return;
  }

  setExpenseLoading(true);
  setExpenseResult(null);
  setExpenseError(null);

  try {
    // =====================================================
    // 1. Send expense to backend
    // Backend will:
    // - Run ML categorization
    // - Save expense in database
    // =====================================================

    const response = await apiService.saveExpense({
      user_id: Number(savedUserId),
      description: expenseText,
      amount: (() => {
        const regex = /(\d+(?:\.\d+)?)\s*(?:sar|riyal|usd|\$)?/i;
        const match = expenseText.match(regex);

        return match ? parseFloat(match[1]) : 0;
      })(),
    });

    console.log("SAVED EXPENSE RESULT:", response);

    // =====================================================
    // 2. Get saved expense returned from backend
    // =====================================================

    const savedExpense = response.expense;

    const newTransaction = {
      id: savedExpense.id,
      description: savedExpense.description,
      amount: Number(savedExpense.amount),
      category: savedExpense.category,
      confidence: savedExpense.confidence,
      createdAt: savedExpense.created_at,
      type: "Expense",
    };

    // =====================================================
    // 3. Add saved expense to UI immediately
    // =====================================================

    setTransactions((prev) => [
      newTransaction,
      ...prev,
    ]);


    // =====================================================
    // 5. Show ML categorization result
    // =====================================================

    setExpenseResult({
      category: savedExpense.category,
      confidence: savedExpense.confidence,
      amount: Number(savedExpense.amount),
    });

    // =====================================================
    // 6. Clear input
    // =====================================================

    setExpenseText("");

  } catch (error) {
    console.error("Expense save failed:", error);
    setExpenseError(
      error.message?.toLowerCase().includes('model') ? 'model' : 'generic'
    );
  } finally {
    setExpenseLoading(false);
  }
};

  // View 2: Data Coach -> AI Debt Simulator
  const handleSimulateDebt = (e) => {
    e.preventDefault();
    const amountVal = parseFloat(simulateAmount);
    const incomeVal = parseFloat(simulateIncome);
    if (isNaN(amountVal) || amountVal <= 0 || isNaN(incomeVal) || incomeVal <= 0) return;

    setSimLoading(true);
    setSimResult(null);

    const runSimulation = async () => {
      try {
        let simData;
        if (isLiveMode) {
          simData = await apiService.simulateLoan({
            amount: amountVal,
            income: incomeVal * 12,
            creditScore: creditClass === 'High' ? 780 : (creditClass === 'Average' ? 710 : 610),
          });
        } else {
          const score = creditClass === 'High' ? 780 : 710;
          const rate = score >= 740 ? 5.0 : 6.5;
          const monthlyRate = (rate / 100) / 12;
          const installment = (amountVal * monthlyRate * Math.pow(1 + monthlyRate, 60)) / (Math.pow(1 + monthlyRate, 60) - 1);
          simData = {
            monthly_installment: installment,
            estimated_interest_rate: rate,
          };
        }

        const newTotalDebt = userProfile.debt + amountVal;
        let drop = 5;

        if (isLiveMode) {
          const newRisk = await apiService.getRiskScore({
            age: userProfile.age,
            income: userProfile.income,
            debt: newTotalDebt,
          });
          const newScore = Math.max(10, Math.min(100, Math.round((1 - newRisk.default_probability) * 100)));
          drop = Math.max(0, healthScore - newScore);
        } else {
          const currentDTI = userProfile.debt / userProfile.income;
          const newDTI = newTotalDebt / userProfile.income;
          drop = Math.round(Math.max(2, (newDTI - currentDTI) * 35));
        }

        setSimResult({
          monthlyPayment: Math.round(simData.monthly_installment),
          interestRate: simData.estimated_interest_rate,
          healthDrop: drop,
          newDebtTotal: newTotalDebt,
        });

      } catch (err) {
        console.error('Simulation failed:', err);
      } finally {
        setSimLoading(false);
      }
    };

    if (isLiveMode) {
      setTimeout(runSimulation, 900);
    } else {
      runSimulation();
    }
  };

const applySimulatedLoan = async () => {
  if (!simResult) return;

  try {
    const userId = Number(
      localStorage.getItem("roya_user_id")
    );

    if (!userId) {
      alert("User ID was not found.");
      return;
    }

    const newDebtTotal = Number(
      simResult.newDebtTotal
    );

    const newMonthlyPayment =
      Number(liabilities.monthlyPayment) +
      Number(simResult.monthlyPayment);

    const newBalance =
      Number(totalBalance) +
      Number(simulateAmount);

    await apiService.updateFinancialState(
      userId,
      {
        current_debt: newDebtTotal,

        monthly_debt_payments:
          newMonthlyPayment,

        current_savings:
          newBalance,
      }
    );

    setLiabilities({
      totalDebt: newDebtTotal,
      monthlyPayment: newMonthlyPayment,
    });

    setUserProfile((prev) => ({
      ...prev,

      debt: newDebtTotal,

      monthlyDebtPayments:
        newMonthlyPayment,

      savings: newBalance,
    }));

    setTotalBalance(newBalance);

    setSimResult(null);

    setSimulateAmount("45000");

    console.log(
      "Financial state saved successfully."
    );

  } catch (error) {
    console.error(
      "Failed to apply simulated loan:",
      error
    );

    alert(
      error.message ||
      "Could not save the new financial state."
    );
  }
};

  // Sign out handler
const handleSignOut = () => {
  tokenStorage.clear();
  localStorage.removeItem("roya_user_id");
  localStorage.removeItem("roya_user_role");
  localStorage.removeItem("roya_user_email");

  localStorage.removeItem(
    "roya_investment_result"
  );

  localStorage.removeItem(
    "roya_loan_comparison"
  );

  setInvestmentResult(null);
  setLoanComparison(null);
  setTransactions([]);
  // Clear simulation state so next user's sign-in starts with a clean slate
  setHomePurchaseResult(null);
  setHomePurchaseFormData(null);
  setSimulationHistory([]);
  setUserRole('user');
  setUserEmail('');
  setCurrentView("landing");
  setActiveTab("Overview");

  setFormData({
    name: "",
    age: "28",
    income: "120000",
    debt: "60000",
    education: "Bachelor's",
    city: "Riyadh",
    savings: "10000",
    monthlyDebtPayments: "1500",
    creditScore: "720",
  });
};

  // ── Simulation complete handler (loan-type sims → SimResults page) ──────────
  const handleSimComplete = (result, formData) => {
    setHomePurchaseResult(result);
    setHomePurchaseFormData(formData);
    const scenarios = result?.result?.ranked_scenarios ?? [];
    const riskRaw   = scenarios[0]?.risk_level ?? 'MEDIUM';
    const riskLabel = riskRaw.charAt(0).toUpperCase() + riskRaw.slice(1).toLowerCase();
    const simType   = formData?.type || 'Home Purchase';
    const entry = {
      id: Date.now(), type: simType, riskLevel: riskLabel,
      date: new Date().toISOString(), result, formData,
    };
    // Persist locally
    setSimulationHistory(prev => {
      const uid = localStorage.getItem('roya_user_id');
      const key = uid ? `roya_sim_history_${uid}` : 'roya_sim_history_guest';
      const updated = [entry, ...prev].slice(0, 20);
      localStorage.setItem(key, JSON.stringify(updated));
      return updated;
    });
    // Fire-and-forget server save
    const uid = localStorage.getItem('roya_user_id');
    if (uid) {
      apiService.saveSimulation(uid, {
        simType: simType, riskLevel: riskLabel, result, formData,
      }).catch(() => {}); // non-fatal
    }
    setActiveTab('SimResults');
  };

  // ── Investment simulation complete (inline results, still save to history) ──
  const handleInvSimComplete = (result, formData) => {
    const uid = localStorage.getItem('roya_user_id');
    const entry = {
      id: Date.now(), type: 'Investment', riskLevel: result?.result?.risk_profile || 'N/A',
      date: new Date().toISOString(), result, formData,
    };
    setSimulationHistory(prev => {
      const key = uid ? `roya_sim_history_${uid}` : 'roya_sim_history_guest';
      const updated = [entry, ...prev].slice(0, 20);
      localStorage.setItem(key, JSON.stringify(updated));
      return updated;
    });
    if (uid) {
      apiService.saveSimulation(uid, {
        simType: 'Investment', riskLevel: entry.riskLevel, result, formData,
      }).catch(() => {});
    }
  };

  // Sign-in handler
  const handleSignIn = async (email, password) => {
    const result = await apiService.login({ email, password });
    localStorage.setItem('roya_user_id', result.user_id.toString());
    localStorage.setItem('roya_user_role', result.role);
    localStorage.setItem('roya_user_email', result.email);
    setUserRole(result.role);
    setUserEmail(result.email);
    if (result.needs_onboarding) {
      setCurrentView('onboarding');
    } else {
      const userResponse = await apiService.getUser(result.user_id);
      const user = userResponse.user;
      setUserProfile({
        name: user.name,
        age: user.age,
        income: user.annual_income,
        debt: user.total_debt,
        education: user.education_level,
        city: user.location,
      });
      setHealthScore(user.financial_health_score);
      setCurrentView('dashboard');
    }
  };

  // Sign-up handler — creates account, then goes to financial onboarding
  const handleSignUp = async (name, email, password) => {
    const result = await apiService.register({ name, email, password });
    localStorage.setItem('roya_user_id', result.user_id.toString());
    localStorage.setItem('roya_user_role', result.role);
    localStorage.setItem('roya_user_email', result.email);
    setUserRole(result.role);
    setUserEmail(result.email);
    setFormData(prev => ({ ...prev, name: result.name }));
    setCurrentView('onboarding');
  };

  // Radial circle details
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (healthScore / 100) * circumference;

  const radialColor = healthScore >= 80 ? '#10B981' : (healthScore >= 55 ? '#EAB308' : '#EF4444');
  const healthLabel = healthScore >= 80 ? 'Healthy' : (healthScore >= 55 ? 'Caution' : 'Critical');
  const healthLabelColor = healthScore >= 80 ? 'text-brand-green' : (healthScore >= 55 ? 'text-yellow-500' : 'text-red-500');

const handleCompareLoans = async () => {
  try {
    setLoanLoading(true);

    const amounts = loanForm.amounts
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) =>
        Number.isFinite(value) && value > 0
      );

    const durations = loanForm.durations
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) =>
        Number.isFinite(value) &&
        value > 0 &&
        value <= 600
      );

    if (amounts.length === 0) {
      alert(
        "Please enter at least one valid loan amount."
      );

      return;
    }

    if (durations.length === 0) {
      alert(
        "Please enter valid loan durations between 1 and 600 months."
      );

      return;
    }

    const result =
      await apiService.compareLoanScenarios({
        profile: {
          monthly_income:
            Number(userProfile.income || 0) / 12,

          monthly_expenses:
            Number(cashflow.expenses || 0),

          current_savings:
            Number(userProfile.savings || 0),

          current_debt:
            Number(userProfile.debt || 0),

          monthly_debt_payments:
            Number(
              userProfile.monthlyDebtPayments || 0
            ),

          credit_score:
            Number(userProfile.creditScore || 650),

          age:
            Number(userProfile.age || 0),

          home_ownership: 1,

          dependents: 0,
        },

        amounts,

        durations_months: durations,

        interest_rate:
          Number(loanForm.interestRate),

        decision_purpose:
          loanForm.purpose,

        asset_retention_rate: 0.85,

        comparison_horizon_months: 12,

        near_optimal_threshold: 2,

        max_near_optimal_alternatives: 3,
      });

    setLoanComparison(result);

    localStorage.setItem(
      "roya_loan_comparison",
      JSON.stringify(result)
    );

  } catch (error) {
    console.error(
      "Loan comparison failed:",
      error
    );

    alert(
      error.message ||
      "Could not compare loan scenarios."
    );

  } finally {
    setLoanLoading(false);
  }
};

if (authLoading) {
  return (
    <div className="min-h-screen bg-[#090b10]" />
  );
}

if (currentView === "landing") {
  return (
    <LandingPage
      onGetStarted={() => setCurrentView("signup")}
      onLogin={() => setCurrentView("signin")}
    />
  );
}

  if (currentView === "signin") {
    return (
      <SignInPage
        onSuccess={handleSignIn}
        onGoSignUp={() => setCurrentView("signup")}
        onBack={() => setCurrentView("landing")}
      />
    );
  }

  if (currentView === "signup") {
    return (
      <SignUpPage
        onSuccess={handleSignUp}
        onGoSignIn={() => setCurrentView("signin")}
        onBack={() => setCurrentView("landing")}
      />
    );
  }

  // --- RENDER VIEW 1: ONBOARDING ---
  if (currentView === 'onboarding') {
    return (
      <div className="min-h-screen bg-[#1A1A1C] text-white flex flex-col justify-center items-center p-4 relative overflow-hidden">
        {/* Glowing background highlights */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-cyan/5 rounded-full filter blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-green/5 rounded-full filter blur-3xl" />

        {/* Logo and Intro */}
        <div className="text-center mb-8 z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-cyan to-brand-green flex items-center justify-center shadow-lg shadow-brand-cyan/20 mx-auto mb-4">
            <Activity className="w-8 h-8 text-[#0E1326] stroke-[2.5]" />
          </div>
          <h1 className="text-3xl font-extrabold font-display tracking-tight bg-gradient-to-r from-white via-white to-brand-cyan bg-clip-text text-transparent mb-1">
            Ro'ya Al-Maliya
          </h1>
          <p className="text-sm text-brand-gray">AI-Powered Financial Digital Twin Analytics</p>
        </div>

        {/* Register & Profile card */}
        <div className="w-full max-w-lg glass-card p-8 rounded-3xl z-10 border border-white/5 space-y-6">
          <div className="border-b border-white/5 pb-4">
            <h2 className="text-xl font-bold font-display text-white flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-brand-cyan" />
              {t('ob_title')}
            </h2>
            <p className="text-xs text-brand-gray mt-1">
              {t('ob_subtitle')}
            </p>
          </div>

          <form onSubmit={handleOnboardSubmit} className="space-y-4">
            {/* User Name */}
            <div>
              <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_name')}</label>
              <input 
                type="text" 
                required
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('ob_name_ph')}
                className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white placeholder-brand-gray"
              />
            </div>

            {/* DOB & Education Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_dob')}</label>
                <input
                  type="date"
                  required
                  max={new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                  value={formData.dob}
                  onChange={(e) => setFormData(prev => ({ ...prev, dob: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white [color-scheme:dark]"
                />
                {formData.dob && (
                  <p className="text-[10px] text-brand-cyan mt-1 font-medium">
                    {calcAge(formData.dob)} {t('ob_age')}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_education')}</label>
                <select 
                  value={formData.education}
                  onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                >
                  <option value="Bachelor's">{t('edu_bachelor')}</option>
                  <option value="Master's">{t('edu_master')}</option>
                  <option value="PhD">{t('edu_phd')}</option>
                  <option value="Secondary education">{t('edu_secondary')}</option>
                </select>
              </div>
            </div>

            {/* Income & Debt Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_income')}</label>
                <input 
                  type="number" 
                  required
                  min="1000"
                  value={formData.income}
                  onChange={(e) => setFormData(prev => ({ ...prev, income: e.target.value }))}
                  placeholder={t('ob_income_ph')}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                />
              </div>

              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_debt')}</label>
                <input 
                  type="number" 
                  required
                  min="0"
                  value={formData.debt}
                  onChange={(e) => setFormData(prev => ({ ...prev, debt: e.target.value }))}
                  placeholder={t('ob_debt_ph')}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                />
              </div>
            </div>

            {/* Savings & Monthly Debt Payments Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_savings')}</label>
                <input
                  type="number"
                  min="0"
                  value={formData.savings}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, savings: e.target.value }));
                    setFormErrors(prev => ({ ...prev, savings: '' }));
                  }}
                  placeholder="e.g. 50000"
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white placeholder-brand-gray"
                />
                {formErrors.savings && <p className="text-xs text-red-400 mt-1">{formErrors.savings}</p>}
              </div>

              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_monthly_debt')}</label>
                <input
                  type="number"
                  min="0"
                  value={formData.monthlyDebtPayments}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, monthlyDebtPayments: e.target.value }));
                    setFormErrors(prev => ({ ...prev, monthlyDebt: '' }));
                  }}
                  placeholder="e.g. 2000"
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white placeholder-brand-gray"
                />
                {formErrors.monthlyDebt && <p className="text-xs text-red-400 mt-1">{formErrors.monthlyDebt}</p>}
              </div>
            </div>

            {/* Credit Score */}
            <div>
              <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_credit_score')}</label>
              <input
                type="number"
                min="300"
                max="850"
                value={formData.creditScore}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, creditScore: e.target.value }));
                  setFormErrors(prev => ({ ...prev, creditScore: '' }));
                }}
                placeholder="300 – 850"
                className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white placeholder-brand-gray"
              />
              {formErrors.creditScore && <p className="text-xs text-red-400 mt-1">{formErrors.creditScore}</p>}
            </div>

            {/* City/Location */}
            <div>
              <label className="text-xs text-brand-gray block mb-1 font-medium">{t('ob_location')}</label>
              <select 
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
              >
                <option value="Riyadh">{t('city_riyadh')}</option>
                <option value="Makkah">{t('city_makkah')}</option>
                <option value="Eastern Region">{t('city_eastern')}</option>
                <option value="Madinah">{t('city_madinah')}</option>
                <option value="Asir">{t('city_asir')}</option>
              </select>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={onboardLoading}
              className="w-full py-3 mt-2 bg-gradient-to-r from-brand-cyan to-brand-green text-[#0E1326] text-sm font-bold rounded-xl transition duration-300 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-brand-cyan/15 hover:brightness-110"
            >
              {onboardLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#0E1326]" />
                  {t('ob_submitting')}
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 text-[#0E1326]" />
                  {t('ob_submit')}
                </>
              )}
            </button>
          </form>
        </div>

      </div>
    );
  }

  // --- RENDER VIEW 2: MAIN DASHBOARD ---
  return (
    <div className="flex h-screen overflow-hidden bg-[#07111d]">
      
      {/* ── Sidebar — Figma design ─────────────────────────────────────────── */}
      <aside className={`${sidebarCollapsed ? 'w-[68px]' : 'w-[220px]'} bg-[#1a4a56] flex flex-col shrink-0 transition-all duration-300 overflow-hidden`}>

        {/* Hamburger toggle */}
        <div className={`pt-6 pb-3 ${sidebarCollapsed ? 'flex justify-center' : 'px-5'}`}>
          <button
            onClick={() => setSidebarCollapsed(prev => !prev)}
            className="text-white/60 hover:text-white transition cursor-pointer"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="0" y1="2"  x2="22" y2="2"/>
              <line x1="0" y1="9"  x2="22" y2="9"/>
              <line x1="0" y1="16" x2="22" y2="16"/>
            </svg>
          </button>
        </div>

        {/* Primary navigation (matches Figma) */}
        <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
          {[
            { name: 'Overview',         label: t('nav_overview'),        icon: Home       },
            { name: 'NewSim',           label: t('nav_new_sim'),         icon: PlusCircle },
            { name: 'PrevSim',          label: t('nav_prev_sim'),        icon: Clock      },
            { name: 'Recommendations',  label: t('nav_recommendations'), icon: CheckCircle},
            { name: 'FinancialInfo',    label: t('nav_financial_info'),  icon: BarChart2  },
          ].map(({ name, label, icon: Icon }) => {
            // Highlight NewSim during the simulation sub-flow
            const SIM_SUB = ['SimForm','LoanForm','CarForm','InvForm','EduForm','EntertainForm','SimResults','ScenarioComparison','InvResults'];
            const isActive = activeTab === name || (name === 'NewSim' && SIM_SUB.includes(activeTab));
            return (
              <button
                key={name}
                onClick={() => setActiveTab(name)}
                title={sidebarCollapsed ? label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  sidebarCollapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/65 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!sidebarCollapsed && <span className="truncate text-left">{label}</span>}
              </button>
            );
          })}

          {/* Divider */}
          <div className="border-t border-white/10 my-2" />

          {/* Legacy tools — existing functionality kept accessible */}
          {!sidebarCollapsed && <p className="text-white/30 text-[10px] uppercase tracking-wider px-4 py-1">{t('nav_tools')}</p>}
          {[
            { name: 'Budget',       label: t('nav_budget'),  icon: PieChart  },
            { name: 'Debt Manager', label: t('nav_debt'),    icon: Sliders   },
            { name: 'Invest',       label: t('nav_invest'),  icon: TrendingUp },
          ].map(({ name, label, icon: Icon }) => {
            const isActive = activeTab === name;
            return (
              <button
                key={name}
                onClick={() => setActiveTab(name)}
                title={sidebarCollapsed ? label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  sidebarCollapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/50 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!sidebarCollapsed && <span className="truncate text-left">{label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom section — Settings, Admin, Log Out */}
        <div className="px-2 pb-6 border-t border-white/10 pt-3 space-y-0.5">
          {[
            { name: 'Profile', label: t('nav_settings'), icon: Sliders },
            ...(userRole === 'admin' ? [{ name: 'Admin', label: t('nav_admin'), icon: Shield }] : []),
          ].map(({ name, label, icon: Icon }) => {
            const isActive = activeTab === name;
            return (
              <button
                key={name}
                onClick={() => setActiveTab(name)}
                title={sidebarCollapsed ? label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  sidebarCollapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/65 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!sidebarCollapsed && <span className="truncate text-left">{label}</span>}
              </button>
            );
          })}
          <button
            onClick={handleSignOut}
            title={sidebarCollapsed ? t('nav_logout') : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/65 hover:text-white hover:bg-white/8 transition-all duration-200 cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span className="truncate text-left">{t('nav_logout')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-[#07111d]">

        {/* ── Overview Tab (new Figma design) ─────────────────────────────── */}
        {activeTab === 'Overview' && (
          <Overview
            userProfile={userProfile}
            healthScore={healthScore}
            defaultProbability={defaultProbability}
            creditClass={creditClass}
            cashflow={cashflow}
            transactions={transactions}
            budgets={budgets}
            aiBudget={aiBudget}
            liabilities={liabilities}
            expenseText={expenseText}
            setExpenseText={setExpenseText}
            expenseLoading={expenseLoading}
            expenseResult={expenseResult}
            expenseError={expenseError}
            setExpenseError={setExpenseError}
            handleAddExpense={handleAddExpense}
            setActiveModal={setActiveModal}
          />
        )}

        {/* ── Simulation system pages ─────────────────────────────────────── */}
        {activeTab === 'NewSim' && (
          <NewSimulation
            onSelectHomePurchase={() => setActiveTab('SimForm')}
            onSelectLoan={() => setActiveTab('LoanForm')}
            onSelectCarPurchase={() => setActiveTab('CarForm')}
            onSelectInvestment={() => setActiveTab('InvForm')}
            onSelectEducation={() => setActiveTab('EduForm')}
            onSelectEntertainment={() => setActiveTab('EntertainForm')}
          />
        )}
        {activeTab === 'LoanForm' && (
          <LoanForm
            userProfile={userProfile} cashflow={cashflow} liabilities={liabilities}
            healthScore={healthScore} creditClass={creditClass}
            onSimulationComplete={handleSimComplete}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'CarForm' && (
          <CarPurchaseForm
            userProfile={userProfile} cashflow={cashflow} liabilities={liabilities}
            healthScore={healthScore} creditClass={creditClass}
            onSimulationComplete={handleSimComplete}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'InvForm' && (
          <InvestmentForm
            userProfile={userProfile} cashflow={cashflow} liabilities={liabilities}
            healthScore={healthScore} creditClass={creditClass}
            onSimulationComplete={handleInvSimComplete}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'InvResults' && (
          <InvestmentResults
            invResult={invResultData}
            invFormData={invResultFormData}
            onBack={() => setActiveTab('PrevSim')}
          />
        )}
        {activeTab === 'EduForm' && (
          <EducationForm
            userProfile={userProfile} cashflow={cashflow} liabilities={liabilities}
            healthScore={healthScore} creditClass={creditClass}
            onSimulationComplete={handleSimComplete}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'EntertainForm' && (
          <EntertainmentForm
            userProfile={userProfile} cashflow={cashflow}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'SimForm' && (
          <HomePurchaseForm
            userProfile={userProfile}
            cashflow={cashflow}
            liabilities={liabilities}
            healthScore={healthScore}
            creditClass={creditClass}
            onSimulationComplete={handleSimComplete}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'SimResults' && homePurchaseResult && (
          <SimulationResults
            simResult={homePurchaseResult}
            simFormData={homePurchaseFormData}
            userProfile={userProfile}
            cashflow={cashflow}
            onCompareScenarios={() => setActiveTab('ScenarioComparison')}
            onBack={() => setActiveTab('NewSim')}
          />
        )}
        {activeTab === 'SimResults' && !homePurchaseResult && (
          <div className="flex-1 flex items-center justify-center bg-[#07111d] min-h-screen">
            <div className="text-center p-10">
              <p className="text-white/40 mb-3">No simulation result yet.</p>
              <button onClick={() => setActiveTab('NewSim')}
                className="text-sm text-[#0abfb8] hover:underline cursor-pointer">
                Run a simulation →
              </button>
            </div>
          </div>
        )}
        {activeTab === 'ScenarioComparison' && (
          <ScenarioComparison
            simResult={homePurchaseResult}
            simFormData={homePurchaseFormData}
            userProfile={userProfile}
            cashflow={cashflow}
            onBack={() => setActiveTab('SimResults')}
          />
        )}
        {activeTab === 'PrevSim' && (
          <SimulationHistory
            simHistory={simulationHistory}
            onShowResult={(item) => {
              if (item.type === 'Investment') {
                setInvResultData(item.result?.result ?? item.result);
                setInvResultFormData(item.formData);
                setActiveTab('InvResults');
              } else {
                setHomePurchaseResult(item.result);
                setHomePurchaseFormData(item.formData);
                setActiveTab('SimResults');
              }
            }}
          />
        )}
        {activeTab === 'Recommendations' && (
          <Recommendations
            userProfile={userProfile}
            healthScore={healthScore}
            creditClass={creditClass}
            cashflow={cashflow}
            liabilities={liabilities}
          />
        )}
        {activeTab === 'FinancialInfo' && (
          <FinancialInfo
            userProfile={userProfile}
            cashflow={cashflow}
            liabilities={liabilities}
            transactions={transactions}
          />
        )}

        {/* ── Legacy Home content — preserved as dead code, Overview replaced it ── */}
        {activeTab === '_legacy_home' && (
          <div className="p-8 space-y-6 flex-grow">
            
            {/* Top Tier: KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* Total Balance Card */}
              <div className="glass-card p-6 rounded-2xl relative overflow-hidden group flex flex-col justify-between min-h-[140px] glass-card-hover transition duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-cyan/5 rounded-full filter blur-xl" />
                <div className="flex justify-between items-start mb-2 z-10">
                  <span className="text-[10px] font-bold text-brand-gray tracking-wider uppercase">Total Balance</span>
                  <Wallet className="w-4 h-4 text-brand-cyan" />
                </div>
                <div className="z-10">
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">
                    SAR {totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h3>
                  <div className="flex gap-2 mt-3">
                    <button 
                      onClick={() => setActiveModal('expense')} 
                      className="flex-1 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/20 transition cursor-pointer"
                    >
                      - Expense
                    </button>
                    <button 
                      onClick={() => setActiveModal('income')} 
                      className="flex-1 py-1 bg-brand-green/10 hover:bg-brand-green/20 text-brand-green text-[10px] font-bold rounded-lg border border-brand-green/20 transition cursor-pointer"
                    >
                      + Income
                    </button>
                  </div>
                </div>
              </div>

              {/* Income KPI */}
              <div className="glass-card p-6 rounded-2xl relative overflow-hidden group flex flex-col justify-between min-h-[140px] glass-card-hover transition duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-green/5 rounded-full filter blur-xl" />
                <div className="flex justify-between items-start mb-2 z-10">
                  <span className="text-[10px] font-bold text-brand-gray tracking-wider uppercase">Monthly Income</span>
                  <ArrowUpRight className="w-4 h-4 text-brand-green" />
                </div>
                <div className="z-10">
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">
                    SAR {cashflow.income.toLocaleString()}
                  </h3>
                  <p className="text-[9px] text-brand-gray mt-1">Current month payroll</p>
                </div>
              </div>

              {/* Expenses KPI */}
              <div className="glass-card p-6 rounded-2xl relative overflow-hidden group flex flex-col justify-between min-h-[140px] glass-card-hover transition duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full filter blur-xl" />
                <div className="flex justify-between items-start mb-2 z-10">
                  <span className="text-[10px] font-bold text-brand-gray tracking-wider uppercase">Monthly Expenses</span>
                  <ArrowDownRight className="w-4 h-4 text-red-400" />
                </div>
                <div className="z-10">
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">
                    SAR {cashflow.expenses.toLocaleString()}
                  </h3>
                  <p className="text-[9px] text-brand-gray mt-1 font-sans">Bills & transactional spending</p>
                </div>
              </div>

              {/* Net Savings KPI */}
              <div className="glass-card p-6 rounded-2xl relative overflow-hidden group flex flex-col justify-between min-h-[140px] glass-card-hover transition duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#3B82F6]/5 rounded-full filter blur-xl" />
                <div className="flex justify-between items-start mb-2 z-10">
                  <span className="text-[10px] font-bold text-brand-gray tracking-wider uppercase">Net Savings</span>
                  <TrendingUp className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div className="z-10">
                  <h3 className={`text-2xl font-extrabold tracking-tight ${cashflow.net >= 0 ? 'text-brand-green' : 'text-red-400'}`}>
                    {cashflow.net >= 0 ? '+' : ''}SAR {cashflow.net.toLocaleString()}
                  </h3>
                  <p className="text-[9px] text-brand-gray mt-1 font-sans">Monthly net change</p>
                </div>
              </div>

            </div>

            {/* Middle Tier: Main Focus */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Financial Trend Chart */}
              <div className="lg:col-span-2 glass-card p-6 rounded-2xl flex flex-col justify-between space-y-4">
                <div className="flex justify-between items-center border-b border-[#26262D] pb-3">
                  <div>
                    <h4 className="text-sm font-bold font-display text-white">Financial Trend Analysis</h4>
                    <p className="text-[10px] text-brand-gray">Income vs Expense trends over last 3 months</p>
                  </div>
                  <div className="flex items-center gap-4 text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-brand-green" />
                      <span className="text-brand-gray">Income</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-brand-gray">Expenses</span>
                    </div>
                  </div>
                </div>

                <div className="relative w-full">
                  <svg viewBox="0 0 500 180" className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EF4444" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    
                    {/* Horizontal grid lines */}
                    <line x1="40" y1="30" x2="480" y2="30" stroke="#26262D" strokeDasharray="3" />
                    <line x1="40" y1="80" x2="480" y2="80" stroke="#26262D" strokeDasharray="3" />
                    <line x1="40" y1="130" x2="480" y2="130" stroke="#26262D" strokeDasharray="3" />
                    
                    {/* Income Area & Line */}
                    <path d="M 40 130 L 40 60 L 260 55 L 480 45 L 480 130 Z" fill="url(#incomeGrad)" />
                    <path d="M 40 60 Q 150 58 260 55 T 480 45" fill="none" stroke="#10B981" strokeWidth="2.5" />
                    
                    {/* Expense Area & Line */}
                    <path d="M 40 130 L 40 95 L 260 85 L 480 90 L 480 130 Z" fill="url(#expenseGrad)" />
                    <path d="M 40 95 Q 150 90 260 85 T 480 90" fill="none" stroke="#EF4444" strokeWidth="2.5" />

                    {/* Chart Dots */}
                    <circle cx="40" cy="60" r="4" fill="#10B981" stroke="#1C1C21" strokeWidth="1.5" />
                    <circle cx="260" cy="55" r="4" fill="#10B981" stroke="#1C1C21" strokeWidth="1.5" />
                    <circle cx="480" cy="45" r="4" fill="#10B981" stroke="#1C1C21" strokeWidth="1.5" />

                    <circle cx="40" cy="95" r="4" fill="#EF4444" stroke="#1C1C21" strokeWidth="1.5" />
                    <circle cx="260" cy="85" r="4" fill="#EF4444" stroke="#1C1C21" strokeWidth="1.5" />
                    <circle cx="480" cy="90" r="4" fill="#EF4444" stroke="#1C1C21" strokeWidth="1.5" />

                    {/* Timeline X-labels */}
                    <text x="40" y="155" fill="#A0A0A0" fontSize="9" textAnchor="middle" fontWeight="500">April</text>
                    <text x="260" y="155" fill="#A0A0A0" fontSize="9" textAnchor="middle" fontWeight="500">May</text>
                    <text x="480" y="155" fill="#A0A0A0" fontSize="9" textAnchor="middle" fontWeight="500">June</text>
                  </svg>
                </div>
              </div>

              {/* Budget Overview */}
              <div className="lg:col-span-1 glass-card p-6 rounded-2xl flex flex-col justify-between space-y-4">
                <div className="border-b border-[#26262D] pb-3 flex justify-between items-center">
                  <h4 className="text-sm font-bold font-display text-white">Budget Allocations</h4>
                  <span className="text-[10px] text-brand-gray">Remaining track</span>
                </div>

                <div className="space-y-4 flex-grow overflow-y-auto max-h-56 pr-1 font-sans">
                  {budgets.map((b) => {
                    const percentage = b.allocated > 0 ? (b.spent / b.allocated) * 100 : 0;
                    const remaining = b.allocated - b.spent;
                    
                    let barColor = 'bg-brand-green';
                    if (percentage >= 100) barColor = 'bg-red-500';
                    else if (percentage >= 70) barColor = 'bg-yellow-500';

                    return (
                      <div key={b.category} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-white">{t('bud_cat_' + b.category.toLowerCase())}</span>
                          <span className="text-[10px] text-brand-gray font-mono">
                            {remaining >= 0 ? `SAR ${remaining.toLocaleString()} left` : `SAR ${Math.abs(remaining).toLocaleString()} over`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#121214] rounded-full overflow-hidden border border-[#26262D]">
                          <div 
                            className={`h-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${Math.min(100, percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Bottom Tier: Detailed Management */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Recent Transactions Table */}
              <div className="lg:col-span-2 glass-card p-6 rounded-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-[#26262D] pb-3">
                  <h4 className="text-sm font-bold font-display text-white">Recent Transactions</h4>
                  <span className="text-[10px] text-brand-gray">Mapping local client cashflows</span>
                </div>
                
                <div className="overflow-x-auto max-h-56 overflow-y-auto pr-1">
                  <table className="w-full text-left text-xs border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-[#26262D] text-brand-gray font-semibold">
                        <th className="py-2.5">Date</th>
                        <th className="py-2.5">Description</th>
                        <th className="py-2.5">Category</th>
                        <th className="py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26262D]">
                      {transactions.map((t) => (
                        <tr key={t.id} className="hover:bg-white/[0.02] transition">
                          <td className="py-3 text-brand-gray font-mono">{t.date || '2026-07-01'}</td>
                          <td className="py-3 font-semibold text-white">{t.description}</td>
                          <td className="py-3 text-brand-gray">{t.category}</td>
                          <td className={`py-3 text-right font-bold ${t.type === 'Income' ? 'text-brand-green' : 'text-red-400'}`}>
                            {t.type === 'Income' ? '+' : '-'}SAR {t.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Smart Expense Tracker */}
<div className="glass-card p-6 rounded-3xl">
  <div className="flex items-center justify-between mb-5">
    <div>
      <h3 className="text-lg font-bold font-display text-white">
        Smart Expense Tracker
      </h3>

      <p className="text-xs text-brand-gray mt-1">
        Describe an expense and let the AI model categorize it automatically.
      </p>
    </div>

    <BrainCircuit className="w-5 h-5 text-brand-cyan" />
  </div>

  <form
    onSubmit={handleAddExpense}
    className="space-y-4"
  >
    <input
      type="text"
      value={expenseText}
      onChange={(e) => setExpenseText(e.target.value)}
      placeholder="Example: Paid 250 SAR for restaurant"
      className="w-full px-4 py-3 bg-[#0E1326] border border-white/5 rounded-xl text-white text-sm focus:outline-none focus:border-brand-cyan"
    />

    <button
      type="submit"
      disabled={expenseLoading}
      className="w-full py-3 bg-gradient-to-r from-brand-cyan to-brand-green text-[#0E1326] text-sm font-bold rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"
    >
      {expenseLoading ? (
        <>
          <RefreshCw className="w-4 h-4 animate-spin" />
          Analyzing Expense...
        </>
      ) : (
        <>
          <BrainCircuit className="w-4 h-4" />
          Analyze & Add Expense
        </>
      )}
    </button>
  </form>

  {expenseResult && (
    <div className="mt-5 grid grid-cols-2 gap-4">
      <div className="bg-white/[0.03] p-4 rounded-2xl text-center">
        <span className="text-[10px] uppercase text-brand-gray">
          {t('exp_ai_category')}
        </span>

        <div className="text-lg font-bold text-brand-cyan mt-1">
          {tExpCat(expenseResult.category, t)}
        </div>
      </div>

      <div className="bg-white/[0.03] p-4 rounded-2xl text-center">
        <span className="text-[10px] uppercase text-brand-gray">
          Confidence
        </span>

        <div className="text-lg font-bold text-brand-green mt-1">
          {Math.round(Number(expenseResult.confidence) * 100)}%
        </div>
      </div>
    </div>
  )}
</div>

              {/* Active Debts Card */}
              <div className="lg:col-span-1 glass-card p-6 rounded-2xl flex flex-col justify-between min-h-[220px]">
                <div className="border-b border-[#26262D] pb-3 flex justify-between items-center">
                  <h4 className="text-sm font-bold font-display text-white">Active Liabilities</h4>
                  <TrendingDown className="w-4 h-4 text-red-500" />
                </div>
                
                <div className="space-y-4 my-auto py-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-gray uppercase tracking-wider block font-medium">Total Outstanding Debt</span>
                    <strong className="text-2xl font-extrabold text-white">
                      SAR {liabilities.totalDebt.toLocaleString()}
                    </strong>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-gray uppercase tracking-wider block font-medium">Projected Monthly Payment</span>
                    <strong className="text-xl font-bold text-white">
                      SAR {liabilities.monthlyPayment.toLocaleString()}/mo
                    </strong>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#26262D] flex justify-between items-center text-[10px] text-brand-gray font-semibold uppercase">
                  <span>DTI Ratio:</span>
                  <span className={`font-bold ${
                    (liabilities.monthlyPayment / (userProfile.income / 12)) > 0.35 ? 'text-red-500' : 'text-brand-green'
                  }`}>
                    {((liabilities.monthlyPayment / (userProfile.income / 12)) * 100).toFixed(0)}%
                  </span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Invest Tab Layout */}
{activeTab === 'Invest' && (
  <div className="p-8 space-y-6 flex-1 flex flex-col max-w-4xl mx-auto w-full">

    {/* Header */}
    <div className="flex justify-between items-center border-b border-white/5 pb-4">
      <div>
        <h3 className="text-xl font-bold font-display text-white">
          {t('old_inv_title')}
        </h3>

        <p className="text-xs text-brand-gray mt-1">
          {t('old_inv_sub')}
        </p>
      </div>

      <span className="text-[10px] text-brand-gray bg-white/5 border border-white/10 px-3 py-1 rounded-full">
        {t('old_inv_badge')}
      </span>
    </div>


    {/* Analysis Card */}
    <div className="glass-card p-6 rounded-3xl space-y-5">

      <div>
        <h4 className="text-white font-bold text-lg">
          {t('old_inv_profile_title')}
        </h4>

        <p className="text-xs text-brand-gray mt-1">
          {t('old_inv_profile_sub')}
        </p>
      </div>


      {/* Financial Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

        <div className="bg-white/5 border border-white/5 rounded-xl p-4">
          <p className="text-[10px] text-brand-gray uppercase">
            {t('old_inv_income')}
          </p>

          <p className="text-white font-bold mt-1">
            SAR {cashflow.income.toLocaleString()}
          </p>
        </div>


        <div className="bg-white/5 border border-white/5 rounded-xl p-4">
          <p className="text-[10px] text-brand-gray uppercase">
            {t('old_inv_expenses')}
          </p>

          <p className="text-white font-bold mt-1">
            SAR {cashflow.expenses.toLocaleString()}
          </p>
        </div>


        <div className="bg-white/5 border border-white/5 rounded-xl p-4">
          <p className="text-[10px] text-brand-gray uppercase">
            {t('old_inv_savings')}
          </p>

          <p className="text-white font-bold mt-1">
            SAR {totalBalance.toLocaleString()}
          </p>
        </div>


        <div className="bg-white/5 border border-white/5 rounded-xl p-4">
          <p className="text-[10px] text-brand-gray uppercase">
            {t('old_inv_health')}
          </p>

          <p className="text-brand-green font-bold mt-1">
            {healthScore}/100
          </p>
        </div>

      </div>


      {/* Analyze Button */}
      <button
        onClick={handleAnalyzeInvestment}
        disabled={investmentLoading}
        className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-brand-cyan to-brand-green text-[#0E1326] disabled:opacity-50"
      >
        {investmentLoading
          ? t('old_inv_analyzing')
          : t('old_inv_btn')}
      </button>


      {/* Error */}
      {investmentError && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-sm text-red-400">
          {investmentError}
        </div>
      )}

    </div>


    {/* AI RESULT */}
    {investmentResult && (
      <div className="glass-card p-6 rounded-3xl space-y-6">

        <div className="flex justify-between items-center">

          <div>
            <p className="text-[10px] text-brand-gray uppercase tracking-wider">
              {t('old_inv_decision')}
            </p>

            <h4 className="text-xl text-white font-bold mt-1">
              {investmentResult.risk_profile} {t('old_inv_investor')}
            </h4>
          </div>


          <div className="text-right">
            <p className="text-[10px] text-brand-gray uppercase">
              {t('old_inv_suit_score')}
            </p>

            <p className="text-3xl font-bold text-brand-cyan">
              {investmentResult.suitability_score}
            </p>
          </div>

        </div>


        {/* Recommendation */}
        <div className="bg-white/5 border border-white/5 rounded-xl p-5">

          <p className="text-xs text-brand-gray uppercase mb-2">
            {t('old_inv_ai_rec')}
          </p>

          <p className="text-sm text-white leading-relaxed">
            {investmentResult.recommendation}
          </p>

        </div>


        {/* Recommended Investment */}
        <div className="grid grid-cols-2 gap-4">

          <div className="bg-white/5 border border-white/5 rounded-xl p-5">

            <p className="text-xs text-brand-gray">
              {t('old_inv_rec_monthly')}
            </p>

            <p className="text-2xl font-bold text-brand-green mt-2">
              SAR {Math.max(0, investmentResult.recommended_monthly_investment || 0).toLocaleString()}
            </p>

          </div>


          <div className="bg-white/5 border border-white/5 rounded-xl p-5">

            <p className="text-xs text-brand-gray">
              {t('old_inv_rate')}
            </p>

            <p className="text-2xl font-bold text-brand-cyan mt-2">
              {(investmentResult.investment_rate * 100).toFixed(0)}%
            </p>

          </div>

        </div>


        {/* Asset Allocation */}
        <div>

          <h4 className="text-white font-bold mb-4">
            {t('old_inv_alloc')}
          </h4>


          <div className="space-y-4">

            {Object.entries(investmentResult.asset_allocation || {}).map(
              ([asset, percentage]) => (

                <div key={asset}>

                  <div className="flex justify-between text-xs mb-1">

                    <span className="text-brand-gray capitalize">
                      {asset.replaceAll('_', ' ')}
                    </span>

                    <span className="text-white font-bold">
                      {percentage}%
                    </span>

                  </div>


                  <div className="w-full h-2 bg-[#0E1326] rounded-full overflow-hidden">

                    <div
                      className="h-full bg-gradient-to-r from-brand-cyan to-brand-green rounded-full"
                      style={{ width: `${percentage}%` }}
                    />

                  </div>

                </div>

              )
            )}

          </div>

        </div>

      </div>
    )}

  </div>
)}

        {/* Budget Tab Layout */}
        {activeTab === 'Budget' && (
          <div className="p-8 space-y-6 flex-1 flex flex-col max-w-4xl mx-auto w-full">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <div>
                <h3 className="text-xl font-bold font-display text-white">{t('bud_title')}</h3>
                <p className="text-xs text-brand-gray mt-1">{t('bud_sub')}</p>
              </div>
              <span className="text-[10px] text-brand-gray bg-white/5 border border-white/10 px-3 py-1 rounded-full">
                {t('bud_currency')}
              </span>
            </div>

            {/* Top Summary Card */}
            {(() => {
              const totalAllocated = budgets.reduce((sum, b) => sum + b.allocated, 0);
              const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
              const ratio = totalAllocated > 0 ? Math.min(100, (totalSpent / totalAllocated) * 100) : 0;
              const isOverOverall = totalSpent > totalAllocated;

              return (
                <div className="glass-card p-6 rounded-3xl relative overflow-hidden space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-semibold text-brand-gray uppercase tracking-wider block">{t('bud_total_label')}</span>
                      <h4 className="text-3xl font-extrabold font-display text-white mt-1">
                        SAR {totalSpent.toLocaleString()} <span className="text-sm font-normal text-brand-gray">{t('bud_spent_of')}</span> SAR {totalAllocated.toLocaleString()}
                      </h4>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      isOverOverall ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-brand-green/10 text-brand-green border border-brand-green/20'
                    }`}>
                      {isOverOverall ? t('bud_over') : t('bud_within')}
                    </span>
                  </div>

                  {/* Summary Progress Bar */}
                  <div className="space-y-1">
                    <div className="w-full h-2.5 bg-[#0E1326] rounded-full overflow-hidden border border-white/5">
                      <div 
                        className={`h-full transition-all duration-500 ${isOverOverall ? 'bg-red-500' : 'bg-brand-cyan'}`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-brand-gray font-semibold">
                      <span>0%</span>
                      <span>{ratio.toFixed(0)}{t('bud_pct_used')}</span>
                      <span>100{t('bud_limit')}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Category Budgets Grid */}
            <div className="glass-card p-6 rounded-3xl space-y-4">
              <div className="border-b border-white/5 pb-2">
                <h4 className="text-sm font-bold font-display text-white">{t('bud_cat_title')}</h4>
              </div>

              <div className="space-y-4 divide-y divide-white/5">
                {budgets.map((b) => {
                  const percentage = b.allocated > 0 ? (b.spent / b.allocated) * 100 : 0;
                  const isOver = b.spent > b.allocated;
                  const isEditing = editingCategory === b.category;

                  const handleSave = () => {
                    const parsed = parseFloat(editAllocatedValue);
                    if (isNaN(parsed) || parsed < 0) {
                      alert("Please enter a valid allocation limit.");
                      return;
                    }
                    setBudgets(prev => prev.map(budget => 
                      budget.category === b.category ? { ...budget, allocated: parsed } : budget
                    ));
                    setEditingCategory(null);
                  };

                  const handleCancel = () => {
                    setEditingCategory(null);
                  };

                  const handleStartEdit = () => {
                    setEditingCategory(b.category);
                    setEditAllocatedValue(b.allocated.toString());
                  };

                  return (
                    <div key={b.category} className="pt-4 first:pt-0 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        {/* Left Info */}
                        <div>
                          <strong className="text-white text-sm font-display block">{t('bud_cat_' + b.category.toLowerCase())}</strong>
                          {isEditing ? (
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-xs text-brand-gray">SAR</span>
                              <input 
                                type="number" 
                                value={editAllocatedValue}
                                onChange={(e) => setEditAllocatedValue(e.target.value)}
                                className="w-24 px-2 py-1 bg-[#0E1326] border border-white/10 rounded focus:outline-none focus:border-brand-cyan text-white text-xs font-semibold"
                                placeholder={t('bud_allocation_ph')}
                              />
                              <button 
                                onClick={handleSave}
                                className="px-2 py-1 bg-brand-green hover:bg-[#0E9F6E] text-[#0E1326] text-[10px] font-bold rounded"
                              >
                                {t('bud_save')}
                              </button>
                              <button 
                                onClick={handleCancel}
                                className="px-2 py-1 bg-white/5 hover:bg-white/10 text-brand-gray text-[10px] rounded"
                              >
                                {t('bud_cancel')}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-brand-gray">
                                SAR {b.spent.toLocaleString()} {t('bud_spent_of')} <span className="font-semibold text-white">SAR {b.allocated.toLocaleString()}</span>
                              </span>
                              <button 
                                onClick={handleStartEdit}
                                className="text-[10px] text-brand-cyan hover:text-[#00B4D8] underline hover:no-underline transition cursor-pointer font-semibold"
                              >
                                {t('bud_edit_limit')}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Right: Percent badge */}
                        <div className="text-right shrink-0">
                          <span className={`text-xs font-bold px-2 py-1 rounded-lg ${
                            isOver ? 'bg-red-500/15 text-red-500' : 'bg-brand-green/15 text-brand-green'
                          }`}>
                            {percentage.toFixed(0)}%
                          </span>
                        </div>
                      </div>

                      {/* Row Progress bar */}
                      <div className="w-full h-2 bg-[#0E1326] rounded-full overflow-hidden border border-white/5">
                        <div 
                          className={`h-full transition-all duration-300 ${isOver ? 'bg-red-500' : 'bg-brand-cyan'}`}
                          style={{ width: `${Math.min(100, percentage)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Debt Manager Tab Layout */}
        {activeTab === 'Debt Manager' && (
          <div className="p-8 space-y-6 flex-1 max-w-6xl mx-auto w-full">
            <div className="border-b border-white/5 pb-4">
              <h3 className="text-xl font-bold font-display text-white">{t('debt_title')}</h3>
              <p className="text-xs text-brand-gray mt-1">{t('debt_sub')}</p>
            </div>

            <div className="glass-card p-6 rounded-3xl space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div><label className="text-xs text-brand-gray block mb-1">{t('debt_amounts')}</label><input value={loanForm.amounts} onChange={(e) => setLoanForm(p => ({...p, amounts:e.target.value}))} className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl text-white focus:outline-none focus:border-brand-cyan" /></div>
                <div><label className="text-xs text-brand-gray block mb-1">{t('debt_durations')}</label><input value={loanForm.durations} onChange={(e) => setLoanForm(p => ({...p, durations:e.target.value}))} className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl text-white focus:outline-none focus:border-brand-cyan" /></div>
                <div><label className="text-xs text-brand-gray block mb-1">{t('debt_interest')}</label><input type="number" step="0.1" min="0" value={loanForm.interestRate} onChange={(e) => setLoanForm(p => ({...p, interestRate:e.target.value}))} className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl text-white focus:outline-none focus:border-brand-cyan" /></div>
                <div><label className="text-xs text-brand-gray block mb-1">{t('debt_purpose')}</label><select value={loanForm.purpose} onChange={(e) => setLoanForm(p => ({...p, purpose:e.target.value}))} className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl text-white focus:outline-none focus:border-brand-cyan"><option value="general">{t('debt_p_general')}</option><option value="car">{t('debt_p_car')}</option><option value="home">{t('debt_p_home')}</option><option value="education">{t('debt_p_edu')}</option><option value="business">{t('debt_p_biz')}</option></select></div>
              </div>
              <button onClick={handleCompareLoans} disabled={loanLoading} className="w-full py-3 bg-gradient-to-r from-brand-cyan to-brand-green text-[#0E1326] text-sm font-bold rounded-xl disabled:opacity-50 flex items-center justify-center gap-2">
                {loanLoading ? <><RefreshCw className="w-4 h-4 animate-spin" /> {t('debt_comparing')}</> : <><BrainCircuit className="w-4 h-4" /> {t('debt_compare')}</>}
              </button>
            </div>

            {loanComparison && (() => {
  const result = loanComparison.result || loanComparison;

  const best =
    result.best_scenario ||
    result.bestScenario ||
    result.best;

  const alternatives =
    result.near_optimal_alternatives ||
    result.nearOptimalAlternatives ||
    [];

  const tradeoffs =
    result.trade_off_summary ||
    result.tradeOffSummary ||
    [];



  if (!best) {
    return (
      <div className="glass-card p-6 rounded-3xl text-sm text-brand-gray">
        {t('debt_no_best')}
      </div>
    );
  }
  
              return <div className="space-y-6">
                <div className="glass-card p-6 rounded-3xl border border-brand-green/20">
                  <div className="flex flex-wrap justify-between gap-4 border-b border-white/5 pb-4 mb-5"><div><span className="text-[10px] uppercase tracking-wider text-brand-green font-bold">{t('debt_recommended')}</span><h4 className="text-2xl font-extrabold text-white mt-1">SAR {Number(best.decision?.amount ?? 0).toLocaleString()} {t('debt_over')} {best.decision?.duration_months ?? '-'} {t('debt_months')}</h4></div><div className="text-right"><span className="text-xs text-brand-gray">{t('debt_score')}</span><div className="text-3xl font-extrabold text-brand-cyan">{best.scenario_score ?? best.base_score ?? '-'}</div></div></div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center"><div className="bg-white/[0.03] p-4 rounded-2xl"><span className="text-[10px] text-brand-gray">{t('debt_monthly_pay')}</span><div className="text-lg font-bold text-white">SAR {Number(best.monthly_payment ?? 0).toLocaleString()}</div></div><div className="bg-white/[0.03] p-4 rounded-2xl"><span className="text-[10px] text-brand-gray">{t('debt_risk_lbl')}</span><div className="text-lg font-bold text-brand-green">{best.risk_score ?? '-'} {best.risk_level ?? ''}</div></div><div className="bg-white/[0.03] p-4 rounded-2xl"><span className="text-[10px] text-brand-gray">{t('debt_stability')}</span><div className="text-lg font-bold text-white">{best.stability_score ?? '-'}</div></div><div className="bg-white/[0.03] p-4 rounded-2xl"><span className="text-[10px] text-brand-gray">{t('debt_total_int')}</span><div className="text-lg font-bold text-white">SAR {Number(best.total_interest_cost ?? 0).toLocaleString()}</div></div></div>
                  {best.recommendation && <p className="text-sm text-brand-gray mt-5">{best.recommendation}</p>}
                </div>
                {alternatives.length > 0 && <div className="glass-card p-6 rounded-3xl"><h4 className="text-sm font-bold text-white mb-4">{t('debt_alternatives')}</h4><div className="space-y-3">{alternatives.map((a,i)=><div key={a.scenario_id || i} className="flex flex-wrap justify-between gap-3 bg-white/[0.03] p-4 rounded-2xl text-sm"><span className="font-semibold text-white">#{a.rank ?? i+2} · SAR {Number(a.decision?.amount ?? 0).toLocaleString()} / {a.decision?.duration_months ?? '-'}m</span><span className="text-brand-gray">Score {a.scenario_score ?? '-'} · Risk {a.risk_level ?? '-'} · Payment SAR {Number(a.monthly_payment ?? 0).toLocaleString()}</span></div>)}</div></div>}
                {tradeoffs.length > 0 && <div className="glass-card p-6 rounded-3xl"><h4 className="text-sm font-bold text-white mb-4">{t('debt_tradeoffs')}</h4><div className="space-y-2 text-sm text-brand-gray">{tradeoffs.map((t,i)=><p key={i}>• {typeof t === 'string' ? t : JSON.stringify(t)}</p>)}</div></div>}
              </div>;
            })()}
          </div>
        )}

        {/* Profile Tab Layout */}
{activeTab === 'Profile' && (
  <div className="p-8 space-y-6 flex-1 max-w-5xl mx-auto w-full">

    <div className="border-b border-white/5 pb-4">
      <h3 className="text-xl font-bold font-display text-white">
        {t('set_title')}
      </h3>

      <p className="text-xs text-brand-gray mt-1">
        {t('set_subtitle')}
      </p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* Personal Information */}
      <div className="glass-card p-6 rounded-3xl space-y-5">

        <h4 className="text-sm font-bold text-white border-b border-white/5 pb-3">
          {t('set_personal')}
        </h4>

        <div className="space-y-4 text-sm">

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_name')}</span>
            <span className="text-white font-semibold">
              {userProfile.name}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_age')}</span>
            <span className="text-white font-semibold">
              {userProfile.age}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_education')}</span>
            <span className="text-white font-semibold">
              {userProfile.education}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_region')}</span>
            <span className="text-white font-semibold">
              {userProfile.city}
            </span>
          </div>

        </div>

      </div>


      {/* Financial Information */}
      <div className="glass-card p-6 rounded-3xl space-y-5">

        <h4 className="text-sm font-bold text-white border-b border-white/5 pb-3">
          {t('set_financial')}
        </h4>

        <div className="space-y-4 text-sm">

          <div className="flex justify-between items-center">
            <span className="text-brand-gray">{t('set_income')}</span>
            {incomeEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-brand-gray">SAR</span>
                <input
                  type="number"
                  min="1000"
                  autoFocus
                  value={incomeEditVal}
                  onChange={e => setIncomeEditVal(e.target.value)}
                  className="w-32 text-sm px-2 py-1 bg-[#0E1326] border border-brand-cyan/40 rounded-lg text-white focus:outline-none focus:border-brand-cyan text-right"
                />
                <button
                  disabled={incomeSaving}
                  onClick={async () => {
                    const val = parseFloat(incomeEditVal);
                    if (!val || val <= 0) return;
                    setIncomeSaving(true);
                    try {
                      const uid = Number(localStorage.getItem('roya_user_id'));
                      await apiService.updateUserIncome(uid, val);
                      setUserProfile(prev => ({ ...prev, income: val }));
                      setCashflow(prev => ({ ...prev, income: Math.round(val / 12) }));
                      setIncomeEditing(false);
                    } catch (err) {
                      alert('Failed to save: ' + err.message);
                    } finally {
                      setIncomeSaving(false);
                    }
                  }}
                  className="text-[10px] font-bold px-2 py-1 bg-brand-green/20 text-brand-green border border-brand-green/30 rounded-lg hover:bg-brand-green/30 transition cursor-pointer disabled:opacity-50"
                >
                  {incomeSaving ? '…' : t('set_save')}
                </button>
                <button
                  onClick={() => setIncomeEditing(false)}
                  className="text-[10px] px-2 py-1 bg-white/5 text-brand-gray border border-white/10 rounded-lg hover:bg-white/10 transition cursor-pointer"
                >
                  {t('set_cancel')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-white font-semibold">
                  SAR {userProfile.income.toLocaleString()}
                </span>
                <button
                  onClick={() => { setIncomeEditVal(userProfile.income.toString()); setIncomeEditing(true); }}
                  className="text-[10px] text-brand-cyan hover:text-[#00B4D8] underline hover:no-underline transition cursor-pointer font-semibold"
                >
                  {t('set_edit')}
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_debt')}</span>

            <span className="text-white font-semibold">
              SAR {userProfile.debt.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_monthly_income')}</span>

            <span className="text-white font-semibold">
              SAR {cashflow.income.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-gray">{t('set_monthly_expenses')}</span>

            <span className="text-white font-semibold">
              SAR {cashflow.expenses.toLocaleString()}
            </span>
          </div>

        </div>

      </div>

    </div>


    {/* AI Assessment */}

    <div className="glass-card p-6 rounded-3xl">

      <h4 className="text-sm font-bold text-white border-b border-white/5 pb-3 mb-6">
        {t('set_ai_title')}
      </h4>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">


        {/* Health Score */}

        <div className="bg-white/[0.03] rounded-2xl p-5">

          <span className="text-xs text-brand-gray">
            {t('set_health_score')}
          </span>

          <div className="text-3xl font-extrabold text-brand-green mt-2">

            {healthScore}

          </div>

          <span className="text-[10px] text-brand-gray">
            {t('set_of_100')}
          </span>

        </div>


        {/* Credit Class */}

        <div className="bg-white/[0.03] rounded-2xl p-5">

          <span className="text-xs text-brand-gray">
            {t('set_credit_bracket')}
          </span>

          <div className="text-2xl font-extrabold text-brand-cyan mt-3">

            {creditClass}

          </div>

        </div>


        {/* Default Probability */}

        <div className="bg-white/[0.03] rounded-2xl p-5">

          <span className="text-xs text-brand-gray">
            {t('set_default_prob')}
          </span>

          <div className="text-3xl font-extrabold text-yellow-500 mt-2">

            {(defaultProbability * 100).toFixed(2)}%

          </div>

          <span className="text-[10px] text-brand-gray">
            {t('set_ai_pred')}
          </span>

        </div>

      </div>

    </div>

    {/* Language Preferences */}
    <div className="glass-card p-6 rounded-3xl">
      <h4 className="text-sm font-bold text-white border-b border-white/5 pb-3 mb-5">
        {t('set_language')}
      </h4>
      <p className="text-xs text-brand-gray mb-4">{t('set_lang_desc')}</p>
      <div className="flex gap-3">
        {['en', 'ar'].map(l => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all border ${
              lang === l
                ? 'bg-[#0abfb8]/20 border-[#0abfb8]/50 text-[#0abfb8]'
                : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            {l === 'en' ? 'English' : 'العربية'}
          </button>
        ))}
      </div>
    </div>

  </div>
)}

        
        {/* Admin Panel */}
        {activeTab === 'Admin' && userRole === 'admin' && (
          <AdminPanel currentUserId={Number(localStorage.getItem('roya_user_id'))} />
        )}

      </main>

      {/* MODAL 1: ADD EXPENSE MODAL */}
      {activeModal === 'expense' && (
        <div className="fixed inset-0 bg-[#1A1A1C]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0E1326] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <h3 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                Add New Expense
              </h3>
              <button 
                onClick={() => setActiveModal(null)}
                className="text-brand-gray hover:text-white transition cursor-pointer text-sm font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleModalExpenseSubmit} className="space-y-4">
              {/* Amount */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Amount (SAR) *</label>
                <input 
                  type="number" 
                  required 
                  min="0.01" 
                  step="any"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="Enter amount..."
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-red-500 text-white"
                />
              </div>

              {/* Category Dropdown */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Category *</label>
                <select 
                  required
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-red-500 text-white"
                >
                  <option value="" disabled>Select category...</option>
                  <option value="Food">Food</option>
                  <option value="Transport">Transport</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Bills">Bills</option>
                  <option value="Health">Health</option>
                  <option value="Education">Education</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Rent">Rent</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Date Picker */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Date *</label>
                <input 
                  type="date" 
                  required
                  value={expenseForm.date}
                  onChange={(e) => setExpenseForm(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-red-500 text-white"
                />
              </div>

              {/* Note Area */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Note (Optional)</label>
                <textarea 
                  value={expenseForm.note}
                  onChange={(e) => setExpenseForm(prev => ({ ...prev, note: e.target.value }))}
                  placeholder="Enter transaction note..."
                  rows="3"
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-red-500 text-white placeholder-brand-gray resize-none"
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                className="w-full py-3 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow shadow-red-500/10 flex items-center justify-center gap-1"
              >
                <CheckCircle className="w-4 h-4" /> Save Expense
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD INCOME MODAL */}
      {activeModal === 'income' && (
        <div className="fixed inset-0 bg-[#1A1A1C]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0E1326] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <h3 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-green animate-pulse" />
                Add New Income
              </h3>
              <button 
                onClick={() => setActiveModal(null)}
                className="text-brand-gray hover:text-white transition cursor-pointer text-sm font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleModalIncomeSubmit} className="space-y-4">
              {/* Amount */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Amount (SAR) *</label>
                <input 
                  type="number" 
                  required 
                  min="0.01" 
                  step="any"
                  value={incomeForm.amount}
                  onChange={(e) => setIncomeForm(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="Enter amount..."
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-brand-green text-white"
                />
              </div>

              {/* Category Dropdown */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Category *</label>
                <select 
                  required
                  value={incomeForm.category}
                  onChange={(e) => setIncomeForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-brand-green text-white"
                >
                  <option value="" disabled>Select category...</option>
                  <option value="Salary">Salary</option>
                  <option value="Freelance">Freelance</option>
                  <option value="Investment">Investment</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Date Picker */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Date *</label>
                <input 
                  type="date" 
                  required
                  value={incomeForm.date}
                  onChange={(e) => setIncomeForm(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-brand-green text-white"
                />
              </div>

              {/* Note Area */}
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Note (Optional)</label>
                <textarea 
                  value={incomeForm.note}
                  onChange={(e) => setIncomeForm(prev => ({ ...prev, note: e.target.value }))}
                  placeholder="Enter income source note..."
                  rows="3"
                  className="w-full text-sm px-4 py-2.5 bg-[#161B30]/50 border border-white/5 rounded-xl focus:outline-none focus:border-brand-green text-white placeholder-brand-gray resize-none"
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                className="w-full py-3 bg-brand-green hover:bg-[#0E9F6E] text-[#0E1326] text-xs font-bold rounded-xl transition cursor-pointer shadow shadow-brand-green/10 flex items-center justify-center gap-1"
              >
                <CheckCircle className="w-4 h-4 text-[#0E1326]" /> Save Income
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;

