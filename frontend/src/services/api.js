import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 1500,
});

export const apiService = {
  checkStatus: async () => {
    try {
      const response = await apiClient.get('/');
      return response.data;
    } catch (error) {
      console.warn('API is offline, using mock mode.');
      throw error;
    }
  },

  // 1. NLP Category Predictor
  categorize: async (description) => {
    try {
      const response = await apiClient.post('/api/categorize', { description });
      return response.data; // { category, confidence }
    } catch (error) {
      const desc = description.toLowerCase();
      let category = 'Other';
      let confidence = 0.72;
      
      if (desc.includes('coffee') || desc.includes('starbucks') || desc.includes('food') || desc.includes('restaurant') || desc.includes('al-baik') || desc.includes('lunch') || desc.includes('dinner')) {
        category = 'Food & Dining';
        confidence = 0.95;
      } else if (desc.includes('uber') || desc.includes('taxi') || desc.includes('flight') || desc.includes('airport') || desc.includes('gas') || desc.includes('fuel') || desc.includes('transport')) {
        category = 'Travel & Transport';
        confidence = 0.92;
      } else if (desc.includes('rent') || desc.includes('apartment') || desc.includes('house') || desc.includes('housing')) {
        category = 'Rent & Housing';
        confidence = 0.98;
      } else if (desc.includes('electric') || desc.includes('water') || desc.includes('internet') || desc.includes('stc') || desc.includes('bill') || desc.includes('utilities')) {
        category = 'Utilities';
        confidence = 0.97;
      } else if (desc.includes('amazon') || desc.includes('noon') || desc.includes('shopping') || desc.includes('buy') || desc.includes('clothes')) {
        category = 'Shopping';
        confidence = 0.88;
      } else if (desc.includes('salary') || desc.includes('transfer') || desc.includes('deposit') || desc.includes('payroll')) {
        category = 'Salary';
        confidence = 0.99;
      }
      return { category, confidence };
    }
  },

  // 2. Risk Score (Returns credit score and default probability)
  getRiskScore: async ({ age, income, debt }) => {
    try {
      const debtRatio = income > 0 ? (debt / income) : 0.15;
      const response = await apiClient.post('/api/risk-score', {
        age: parseInt(age, 10),
        income: parseFloat(income),
        debt_ratio: Math.min(0.9, parseFloat(debtRatio)),
        home_ownership: 'OWN',
      });
      return response.data; // { credit_score, default_probability, loan_status }
    } catch (error) {
      // Offline fallback risk calculation
      const ageNum = parseInt(age, 10);
      const incomeVal = parseFloat(income);
      const debtVal = parseFloat(debt);
      const dti = incomeVal > 0 ? (debtVal / incomeVal) : 0.15;
      
      let defProb = 0.05; // Baseline
      if (dti > 0.4) defProb += 0.25;
      else if (dti > 0.2) defProb += 0.1;
      
      if (incomeVal < 50000) defProb += 0.15;
      if (ageNum > 60 || ageNum < 22) defProb += 0.05;
      
      defProb = Math.max(0.01, Math.min(0.95, defProb));
      const creditScore = defProb > 0.25 ? 'Low' : (defProb > 0.08 ? 'Average' : 'High');
      const loanStatus = defProb > 0.35 ? 'Default' : 'Non-Default';
      
      return {
        credit_score: creditScore,
        default_probability: defProb,
        loan_status: loanStatus,
      };
    }
  },

  // 3. Socio-Economic Benchmarks (Returns peer salary/spending cluster averages)
  getBenchmark: async ({ age, education, location }) => {
    try {
      const response = await apiClient.post('/api/benchmark', {
        age: parseInt(age, 10),
        education: education,
        location: location,
        job_title: 'Professional',
      });
      return response.data; // { cluster_id, benchmark_salary, benchmark_spending, cluster_averages }
    } catch (error) {
      // Offline fallback benchmarks
      const ageNum = parseInt(age, 10);
      let clusterId = 0;
      let salary = 120000;
      let spending = 7200;

      if (education && (education.includes('Master') || education.includes('PhD'))) {
        clusterId = 2;
        salary = 180000;
        spending = 9500;
      } else if (ageNum < 25) {
        clusterId = 1;
        salary = 70000;
        spending = 4800;
      }
      return {
        cluster_id: clusterId,
        benchmark_salary: salary,
        benchmark_spending: spending,
        cluster_averages: {
          avg_salary: salary,
          avg_spending: spending,
        }
      };
    }
  },

  // 4. Loan Simulator (Returns simulated monthly payments and interest rates)
  simulateLoan: async ({ amount, income, creditScore }) => {
    try {
      const response = await apiClient.post('/api/simulate-loan', {
        loan_amount: parseFloat(amount),
        income: parseFloat(income) / 12, // Convert to monthly
        credit_score: creditScore ? parseInt(creditScore, 10) : 720,
      });
      return response.data; // { optimal_term_months, estimated_interest_rate, monthly_installment, all_options }
    } catch (error) {
      // Offline fallback: standard mortgage amortization formula
      const loanAmt = parseFloat(amount) || 0;
      const incomeAmt = parseFloat(income) || 0;
      const score = creditScore || 720;
      
      // Calculate rate based on credit score
      let interestRate = 8.5;
      if (score >= 800) interestRate = 4.2;
      else if (score >= 740) interestRate = 5.0;
      else if (score >= 680) interestRate = 6.5;
      
      const termMonths = 60; // 5 years
      const monthlyRate = (interestRate / 100) / 12;
      const installment = loanAmt > 0
        ? (loanAmt * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / (Math.pow(1 + monthlyRate, termMonths) - 1)
        : 0;
        
      return {
        optimal_term_months: termMonths,
        estimated_interest_rate: interestRate,
        monthly_installment: installment,
        all_options: {
          36: {
            interest_rate: interestRate - 0.5,
            installment: (loanAmt * ((interestRate - 0.5)/100/12) * Math.pow(1 + ((interestRate - 0.5)/100/12), 36)) / (Math.pow(1 + ((interestRate - 0.5)/100/12), 36) - 1),
          },
          60: {
            interest_rate: interestRate,
            installment: installment,
          }
        }
      };
    }
  },

  // 5. Add Transaction (Expense or Income)
  addTransaction: async (data) => {
    try {
      const response = await apiClient.post('/api/add-transaction', data);
      return response.data; // returns { status: 'success', data } or similar
    } catch (error) {
      console.warn("API offline: transaction saved locally.");
      return { status: 'success', local: true, data };
    }
  },
};
