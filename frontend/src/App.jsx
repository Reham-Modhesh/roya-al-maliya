import React, { useState, useEffect } from 'react';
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
  Wallet
} from 'lucide-react';
import { apiService } from './services/api';

function App() {
  // --- CORE VIEW STATE ---
  // 'onboarding' (View 1) or 'dashboard' (View 2)
  const [currentView, setCurrentView] = useState('onboarding');
  const [onboardLoading, setOnboardLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(null);
  const [isLiveMode, setIsLiveMode] = useState(false);

  // Active navigation tab on the dashboard
  const [activeTab, setActiveTab] = useState('Home');

  // --- FINANCIAL PROFILE STATE VARIABLES (USER PROFILE) ---
  const [userProfile, setUserProfile] = useState({
    name: 'Sarah',
    age: 28,
    income: 144000, // Annual Salary in SAR
    debt: 60000, // Current Total Debt in SAR
    education: "Bachelor's",
    city: 'Riyadh',
  });

  // Onboarding form state
  const [formData, setFormData] = useState({
    name: '',
    age: '28',
    income: '120000',
    debt: '60000',
    education: "Bachelor's",
    city: 'Riyadh',
  });

  // --- CORE DASHBOARD STATS (STATE VARIABLES POPULATED BY AI BACKEND) ---
  // Total Balance Card: state variable (default SAR 6,770.00 as requested)
  const [totalBalance, setTotalBalance] = useState(6770.00);

  // Cashflow: state variables
  const [cashflow, setCashflow] = useState({
    income: 10000, // monthly income (SAR)
    expenses: 7200, // monthly expenses (SAR)
    net: 2800,
  });

  // Health Score: circular progress gauge score (0-100 state variable)
  const [healthScore, setHealthScore] = useState(95);
  const [defaultProbability, setDefaultProbability] = useState(0.05);
  const [creditClass, setCreditClass] = useState('High');

  // Liabilities Card: state variables
  const [liabilities, setLiabilities] = useState({
    totalDebt: 60000,
    monthlyPayment: 1500,
  });

  // Smart Expense Tracker: state variables
  const [expenseText, setExpenseText] = useState('Paid 150 SAR for STC internet');
  const [expenseLoading, setExpenseLoading] = useState(false);
  const [expenseResult, setExpenseResult] = useState(null);
  
  // Transaction list (updates the expenses list/chart dynamically)
  const [transactions, setTransactions] = useState([
    { id: 1, description: 'Starbucks Coffee', amount: 25, category: 'Food & Dining', type: 'Expense' },
    { id: 2, description: 'Rent Payment', amount: 3500, category: 'Rent & Housing', type: 'Expense' },
    { id: 3, description: 'Uber Ride', amount: 45, category: 'Travel & Transport', type: 'Expense' },
  ]);

  // AI Debt Simulator: state variables
  const [simulateAmount, setSimulateAmount] = useState('45000');
  const [simulateIncome, setSimulateIncome] = useState('10000'); // monthly income
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState(null);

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
  const [budgets, setBudgets] = useState([
    { category: 'Rent', allocated: 4000, spent: 3500 },
    { category: 'Food', allocated: 2000, spent: 1850 },
    { category: 'Shopping', allocated: 1500, spent: 900 },
    { category: 'Bills', allocated: 1000, spent: 1150 },
    { category: 'Transport', allocated: 800, spent: 450 },
    { category: 'Health', allocated: 500, spent: 120 },
    { category: 'Education', allocated: 1200, spent: 0 },
    { category: 'Entertainment', allocated: 1000, spent: 850 },
    { category: 'Other', allocated: 500, spent: 210 }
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

  // Run on startup to check backend status
  useEffect(() => {
    const checkServer = async () => {
      try {
        await apiService.checkStatus();
        setBackendOnline(true);
        setIsLiveMode(true); // Default to live mode if server is active!
      } catch (err) {
        setBackendOnline(false);
        setIsLiveMode(false); // Default to mock mode if server is offline
      }
    };
    checkServer();
  }, []);

  // Update dynamic calculations of Cashflow Net whenever income or expenses changes
  useEffect(() => {
    const totalAddedExpenses = transactions
      .filter(t => t.type === 'Expense')
      .reduce((sum, t) => sum + t.amount, 0);

    // Baseline cluster expenses (from socioeconomic API) plus transaction list addition
    const baselineExpenses = 6500; 
    const currentMonthlyExpenses = baselineExpenses + (totalAddedExpenses / 6); // distributed
    const monthlyInc = userProfile.income / 12;

    setCashflow({
      income: Math.round(monthlyInc),
      expenses: Math.round(currentMonthlyExpenses),
      net: Math.round(monthlyInc - currentMonthlyExpenses),
    });
  }, [transactions, userProfile.income]);

  // --- HANDLERS ---
  
  // View 1: Handle onboarding registration form submission
  const handleOnboardSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.age || !formData.income || !formData.debt) return;

    setOnboardLoading(true);

    const profileData = {
      name: formData.name,
      age: parseInt(formData.age, 10) || 28,
      income: parseFloat(formData.income) || 120000,
      debt: parseFloat(formData.debt) || 60000,
      education: formData.education || "Bachelor's",
      city: formData.city || "Riyadh",
    };

    setUserProfile(profileData);
    setSimulateIncome(Math.round(profileData.income / 12).toString());

    // Initialize liabilities and cashflow states instantly with local fallbacks
    setLiabilities({
      totalDebt: profileData.debt,
      monthlyPayment: Math.round(profileData.debt * 0.025), // Estimate monthly repayment (2.5%)
    });

    const mIncome = profileData.income / 12;
    const mExpenses = 7200; // Sensible default
    setCashflow({
      income: Math.round(mIncome),
      expenses: Math.round(mExpenses),
      net: Math.round(mIncome - mExpenses),
    });

    // Run parallel background fetches only if live mode is active!
    if (isLiveMode) {
      Promise.all([
        apiService.getRiskScore({
          age: profileData.age,
          income: profileData.income,
          debt: profileData.debt
        }),
        apiService.getBenchmark({
          age: profileData.age,
          education: profileData.education,
          location: profileData.city
        })
      ]).then(([riskData, benchmarkData]) => {
        if (riskData) {
          const score = Math.max(10, Math.min(100, Math.round((1 - riskData.default_probability) * 100)));
          setHealthScore(score);
          setDefaultProbability(riskData.default_probability);
          setCreditClass(riskData.credit_score);
        }
        if (benchmarkData) {
          const mExpensesRef = benchmarkData.benchmark_spending || 7200;
          setCashflow({
            income: Math.round(mIncome),
            expenses: Math.round(mExpensesRef),
            net: Math.round(mIncome - mExpensesRef),
          });
        }
      }).catch(err => {
        console.warn("Background onboarding fetches failed:", err);
      });
    } else {
      // Offline local risk score update immediately based on onboarding parameters
      const dti = profileData.income > 0 ? (profileData.debt / profileData.income) : 0.15;
      let defProb = 0.05;
      if (dti > 0.4) defProb += 0.25;
      else if (dti > 0.2) defProb += 0.1;
      if (profileData.income < 50000) defProb += 0.15;
      if (profileData.age > 60 || profileData.age < 22) defProb += 0.05;
      defProb = Math.max(0.01, Math.min(0.95, defProb));
      const score = Math.max(10, Math.min(100, Math.round((1 - defProb) * 100)));
      setHealthScore(score);
      setDefaultProbability(defProb);
      setCreditClass(defProb > 0.25 ? 'Low' : (defProb > 0.08 ? 'Average' : 'High'));
    }

    // Transition instantly to the dashboard view
    setOnboardLoading(false);
    setCurrentView('dashboard');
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

  // Modals: Add Expense Submit Handler
  const handleModalExpenseSubmit = async (e) => {
    e.preventDefault();
    const amountVal = parseFloat(expenseForm.amount);
    if (isNaN(amountVal) || amountVal <= 0 || !expenseForm.category) {
      alert("Please provide a valid amount and select a category.");
      return;
    }

    const payload = {
      amount: amountVal,
      category: expenseForm.category,
      date: expenseForm.date,
      note: expenseForm.note,
      type: 'Expense'
    };

    try {
      await apiService.addTransaction(payload);
    } catch (err) {
      console.error("Failed to post transaction:", err);
    }

    // Update Cash Balance (Subtract expense)
    setTotalBalance(prev => Math.max(0, prev - amountVal));

    // Append to Transaction History list
    const newTx = {
      id: Date.now(),
      description: expenseForm.note.trim() || `${expenseForm.category} Expense`,
      amount: amountVal,
      category: expenseForm.category,
      type: 'Expense',
      date: expenseForm.date
    };
    setTransactions(prev => [newTx, ...prev]);

    // Update Budget Tracker Spent amounts
    setBudgets(prev => prev.map(b => {
      if (b.category.toLowerCase() === expenseForm.category.toLowerCase()) {
        return { ...b, spent: b.spent + amountVal };
      }
      return b;
    }));

    // Reset Form & Close Modal
    setExpenseForm({
      amount: '',
      category: '',
      date: new Date().toISOString().split('T')[0],
      note: ''
    });
    setActiveModal(null);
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

  // View 2: Data Coach -> Smart Expense Tracker
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseText.trim()) return;

    setExpenseLoading(true);
    setExpenseResult(null);

    const runCategorize = async () => {
      try {
        let result;
        if (isLiveMode) {
          result = await apiService.categorize(expenseText);
        } else {
          const desc = expenseText.toLowerCase();
          let category = 'Other';
          let confidence = 0.72;
          if (desc.includes('coffee') || desc.includes('starbucks') || desc.includes('food') || desc.includes('al-baik') || desc.includes('lunch')) {
            category = 'Food & Dining';
            confidence = 0.95;
          } else if (desc.includes('uber') || desc.includes('taxi') || desc.includes('transport')) {
            category = 'Travel & Transport';
            confidence = 0.92;
          } else if (desc.includes('rent') || desc.includes('apartment')) {
            category = 'Rent & Housing';
            confidence = 0.98;
          } else if (desc.includes('stc') || desc.includes('internet') || desc.includes('bill')) {
            category = 'Utilities';
            confidence = 0.97;
          }
          result = { category, confidence };
        }
        
        setExpenseResult(result);

        const regex = /(\d+)\s*(?:sar|riyal|usd|\$)?/i;
        const match = expenseText.match(regex);
        const amount = match ? parseFloat(match[1]) : 50;

        const newTransaction = {
          id: Date.now(),
          description: expenseText,
          amount: amount,
          category: result.category,
          type: 'Expense'
        };

        setTransactions(prev => [newTransaction, ...prev]);
        setTotalBalance(prev => Math.max(0, prev - amount));
      } catch (err) {
        console.error('Error adding transaction:', err);
      } finally {
        setExpenseLoading(false);
      }
    };

    if (isLiveMode) {
      setTimeout(runCategorize, 800);
    } else {
      runCategorize();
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

  // Apply simulated loan to actual liabilities card
  const applySimulatedLoan = () => {
    if (!simResult) return;
    
    // Update Liabilities Card state variables
    setLiabilities(prev => ({
      totalDebt: simResult.newDebtTotal,
      monthlyPayment: prev.monthlyPayment + simResult.monthlyPayment,
    }));

    // Update profile debt state to sync risk recalculations
    setUserProfile(prev => ({ ...prev, debt: simResult.newDebtTotal }));

    // Add loan principal to cash balance (Total Balance increases dynamically!)
    setTotalBalance(prev => prev + parseFloat(simulateAmount));

    // Clear simulation results
    setSimResult(null);
    setSimulateAmount('45000');
  };

  // Sign out handler
  const handleSignOut = () => {
    setFormData({
      name: '',
      age: '28',
      income: '120000',
      debt: '60000',
      education: "Bachelor's",
      city: 'Riyadh',
    });
    setCurrentView('onboarding');
  };

  // Radial circle details
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (healthScore / 100) * circumference;

  const radialColor = healthScore >= 80 ? '#10B981' : (healthScore >= 55 ? '#EAB308' : '#EF4444');
  const healthLabel = healthScore >= 80 ? 'Healthy' : (healthScore >= 55 ? 'Caution' : 'Critical');
  const healthLabelColor = healthScore >= 80 ? 'text-brand-green' : (healthScore >= 55 ? 'text-yellow-500' : 'text-red-500');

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
              Create Your Financial Profile
            </h2>
            <p className="text-xs text-brand-gray mt-1">
              Provide basic details to initialize your ML credit and demographic benchmarks.
            </p>
          </div>

          <form onSubmit={handleOnboardSubmit} className="space-y-4">
            {/* User Name */}
            <div>
              <label className="text-xs text-brand-gray block mb-1 font-medium">Your Name</label>
              <input 
                type="text" 
                required
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your name..."
                className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white placeholder-brand-gray"
              />
            </div>

            {/* Age & Education Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Age</label>
                <input 
                  type="number" 
                  required
                  min="18" 
                  max="100"
                  value={formData.age}
                  onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                />
              </div>

              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Education Level</label>
                <select 
                  value={formData.education}
                  onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                >
                  <option value="Bachelor's">Bachelor's Degree</option>
                  <option value="Master's">Master's Degree</option>
                  <option value="PhD">Doctorate (PhD)</option>
                  <option value="Secondary education">Secondary School</option>
                </select>
              </div>
            </div>

            {/* Income & Debt Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Annual Income (SAR)</label>
                <input 
                  type="number" 
                  required
                  min="1000"
                  value={formData.income}
                  onChange={(e) => setFormData(prev => ({ ...prev, income: e.target.value }))}
                  placeholder="e.g. 144000"
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                />
              </div>

              <div>
                <label className="text-xs text-brand-gray block mb-1 font-medium">Current Total Debt (SAR)</label>
                <input 
                  type="number" 
                  required
                  min="0"
                  value={formData.debt}
                  onChange={(e) => setFormData(prev => ({ ...prev, debt: e.target.value }))}
                  placeholder="e.g. 60000"
                  className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
                />
              </div>
            </div>

            {/* City/Location */}
            <div>
              <label className="text-xs text-brand-gray block mb-1 font-medium">Location / Administrative City</label>
              <select 
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                className="w-full text-sm px-4 py-2.5 bg-[#0E1326] border border-white/5 rounded-xl focus:outline-none focus:border-brand-cyan transition text-white"
              >
                <option value="Riyadh">Riyadh Region</option>
                <option value="Makkah">Makkah Al-Mukarramah Region</option>
                <option value="Eastern Region">Eastern Region (Al-Sharqiyah)</option>
                <option value="Madinah">Al-Madinah Al-Munawwarah Region</option>
                <option value="Asir">Asir Region</option>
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
                  Generating AI Twin...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 text-[#0E1326]" />
                  Create Profile
                </>
              )}
            </button>
          </form>
        </div>

        {/* Small server connection flag at bottom */}
        <div className="mt-6 flex items-center gap-2 text-xs text-brand-gray bg-white/5 px-3 py-1 rounded-full border border-white/5">
          <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-brand-green animate-pulse' : 'bg-brand-cyan'}`} />
          {backendOnline ? 'FastAPI Backend Online (Live Mode)' : 'FastAPI Backend Offline (Offline Failover Enabled)'}
        </div>
      </div>
    );
  }

  // --- RENDER VIEW 2: MAIN DASHBOARD ---
  return (
    <div className="flex min-h-screen bg-[#1A1A1C] text-white">
      
      {/* Sidebar (Left Navigation) */}
      <aside className="w-64 bg-[#0E1326] border-r border-white/5 flex flex-col justify-between p-6 shrink-0">
        <div>
          {/* Logo Brand Header */}
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-brand-cyan to-brand-green flex items-center justify-center shadow-lg shadow-brand-cyan/20">
              <Activity className="w-5 h-5 text-[#0E1326] stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-bold font-display tracking-tight leading-none bg-gradient-to-r from-white via-white to-brand-cyan bg-clip-text text-transparent">
                Ro'ya Al-Maliya
              </h1>
              <span className="text-[9px] text-brand-gray tracking-wider uppercase font-semibold">AI Digital Twin</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {[
              { name: 'Home', icon: Home },
              { name: 'Budget', icon: PieChart },
              { name: 'Debt Manager', icon: Sliders },
              { name: 'Invest', icon: TrendingUp },
              { name: 'Profile', icon: UserIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.name;
              return (
                <button
                  key={tab.name}
                  onClick={() => setActiveTab(tab.name)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                    isActive 
                      ? 'bg-gradient-to-r from-[#161B30] to-[#1E2540] text-brand-cyan border-l-2 border-brand-cyan shadow-md shadow-brand-cyan/5' 
                      : 'text-brand-gray hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-brand-cyan' : 'text-brand-gray'}`} />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sign Out Button */}
        <div>
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/5 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-400" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        
        {/* Top Header */}
        <header className="flex items-center justify-between px-8 py-5 border-b border-white/5 bg-[#1E2235]/20 backdrop-blur-md sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-bold font-display text-white">Welcome, {userProfile.name}</h2>
            <p className="text-xs text-brand-gray">Ro'ya AI twin for {userProfile.city} demographics.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-brand-gray bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              Region: {userProfile.city}
            </span>
            
            {/* Live Mode Toggle Switch */}
            <button 
              onClick={() => setIsLiveMode(!isLiveMode)}
              className={`px-3 py-1.5 rounded-full border text-[10px] font-bold flex items-center gap-1.5 transition-all duration-300 cursor-pointer ${
                isLiveMode 
                  ? 'bg-brand-cyan/15 border-brand-cyan text-brand-cyan shadow-md shadow-brand-cyan/5' 
                  : 'bg-white/5 border-white/10 text-brand-gray hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              {isLiveMode ? 'Live API Mode' : 'Local Mock Mode'}
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-green/10 text-brand-green text-xs font-semibold border border-brand-green/20">
              <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse" />
              Healthy Status
            </span>
          </div>
        </header>

        {/* Tab Selector Content */}
        {activeTab === 'Home' && (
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
                          <span className="font-semibold text-white">{b.category}</span>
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

        {/* Budget Tab Layout */}
        {activeTab === 'Budget' && (
          <div className="p-8 space-y-6 flex-1 flex flex-col max-w-4xl mx-auto w-full">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <div>
                <h3 className="text-xl font-bold font-display text-white">Monthly Budget Analytics</h3>
                <p className="text-xs text-brand-gray mt-1">Set, track, and optimize category spending limits.</p>
              </div>
              <span className="text-[10px] text-brand-gray bg-white/5 border border-white/10 px-3 py-1 rounded-full">
                Currency: SAR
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
                      <span className="text-xs font-semibold text-brand-gray uppercase tracking-wider block">Total Monthly Budget</span>
                      <h4 className="text-3xl font-extrabold font-display text-white mt-1">
                        SAR {totalSpent.toLocaleString()} <span className="text-sm font-normal text-brand-gray">spent of</span> SAR {totalAllocated.toLocaleString()}
                      </h4>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      isOverOverall ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-brand-green/10 text-brand-green border border-brand-green/20'
                    }`}>
                      {isOverOverall ? 'Over Budget' : 'Within Budget'}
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
                      <span>{ratio.toFixed(0)}% Used</span>
                      <span>100% Limit</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Category Budgets Grid */}
            <div className="glass-card p-6 rounded-3xl space-y-4">
              <div className="border-b border-white/5 pb-2">
                <h4 className="text-sm font-bold font-display text-white">Category Budget Allocations</h4>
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
                          <strong className="text-white text-sm font-display block">{b.category}</strong>
                          {isEditing ? (
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-xs text-brand-gray">SAR</span>
                              <input 
                                type="number" 
                                value={editAllocatedValue}
                                onChange={(e) => setEditAllocatedValue(e.target.value)}
                                className="w-24 px-2 py-1 bg-[#0E1326] border border-white/10 rounded focus:outline-none focus:border-brand-cyan text-white text-xs font-semibold"
                                placeholder="Allocation"
                              />
                              <button 
                                onClick={handleSave}
                                className="px-2 py-1 bg-brand-green hover:bg-[#0E9F6E] text-[#0E1326] text-[10px] font-bold rounded"
                              >
                                Save
                              </button>
                              <button 
                                onClick={handleCancel}
                                className="px-2 py-1 bg-white/5 hover:bg-white/10 text-brand-gray text-[10px] rounded"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-brand-gray">
                                SAR {b.spent.toLocaleString()} spent of <span className="font-semibold text-white">SAR {b.allocated.toLocaleString()}</span>
                              </span>
                              <button 
                                onClick={handleStartEdit}
                                className="text-[10px] text-brand-cyan hover:text-[#00B4D8] underline hover:no-underline transition cursor-pointer font-semibold"
                              >
                                Edit limit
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

        {/* Secondary blank navigations (excluding Home & Budget) */}
        {activeTab !== 'Home' && activeTab !== 'Budget' && (
          <div className="p-8 space-y-6 flex-1 flex flex-col justify-center items-center text-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-brand-cyan animate-pulse" />
            </div>
            <h3 className="text-xl font-bold font-display text-white">{activeTab} View</h3>
            <p className="text-sm text-brand-gray">
              This module represents the full <strong>{activeTab}</strong> page of your Financial Digital Twin.
              Currently, the Home tab handles all demographic twin controllers, loan simulations, and category NLP predictions.
            </p>
            <button 
              onClick={() => setActiveTab('Home')}
              className="mt-4 px-5 py-2 bg-brand-cyan hover:bg-[#00B4D8] text-[#0E1326] text-xs font-bold rounded-lg transition"
            >
              Return to Dashboard Home
            </button>
          </div>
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
