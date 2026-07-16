import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || '';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// ── Token helpers ─────────────────────────────────────────────
const TOKEN_KEY = 'roya_auth_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * Decode the JWT payload without signature verification (client-side only).
 * Returns the payload object, or null if the token is missing / malformed.
 * Do NOT use this for security decisions — only for UX optimisation
 * (e.g. restoring a session view before the server responds).
 */
export const decodeTokenPayload = (token) => {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    // Base64URL → Base64 → JSON
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const getErrorMessage = (error) => {
  if (error.response?.data?.detail) {
    return typeof error.response.data.detail === 'string'
      ? error.response.data.detail
      : JSON.stringify(error.response.data.detail);
  }

  if (error.code === 'ECONNABORTED') {
    return 'The server took too long to respond.';
  }

  if (error.request) {
    return 'Could not connect to the backend server.';
  }

  return error.message || 'An unexpected error occurred.';
};

export const apiService = {
  // =========================================================
  // AUTH
  // =========================================================
  register: async ({ name, email, password }) => {
    try {
      const response = await apiClient.post('/api/auth/register', { name, email, password });
      const data = response.data;
      if (data.access_token) tokenStorage.set(data.access_token);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  login: async ({ email, password }) => {
    try {
      const response = await apiClient.post('/api/auth/login', { email, password });
      const data = response.data;
      if (data.access_token) tokenStorage.set(data.access_token);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  /** Verify the stored JWT and fetch the current user's profile. */
  getMe: async () => {
    const token = tokenStorage.get();
    if (!token) throw new Error('No session token found.');
    try {
      const response = await apiClient.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      // Preserve the HTTP status so callers can distinguish auth failures
      // (401) from transient network errors without stripping axios details.
      const status = error.response?.status;
      const message = getErrorMessage(error);
      const enriched = new Error(message);
      enriched.status = status;
      throw enriched;
    }
  },

  getAdminUsers: async (adminUserId) => {
    try {
      const response = await apiClient.get('/api/admin/users', {
        params: { requesting_user_id: adminUserId },
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  promoteUser: async (adminUserId, targetUserId, role) => {
    try {
      const response = await apiClient.post('/api/admin/promote-user', {
        target_user_id: targetUserId,
        role,
      }, {
        params: { requesting_user_id: adminUserId },
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  deleteUser: async (adminUserId, targetUserId) => {
    try {
      const response = await apiClient.delete(`/api/admin/delete-user/${targetUserId}`, {
        params: { requesting_user_id: adminUserId },
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  updateUserIncome: async (userId, annualIncome) => {
    try {
      const response = await apiClient.patch(`/api/users/${userId}`, { annual_income: annualIncome });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  // =========================================================
  // 1. CHECK BACKEND STATUS
  // =========================================================
  checkStatus: async () => {
    try {
      const response = await apiClient.get('/api/health');
      return response.data;
    } catch (error) {
      console.error('Backend status check failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

  getUser: async (userId) => {
  try {
    const response = await apiClient.get(`/api/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error("Get user request failed:", error);
    throw new Error(getErrorMessage(error));
  }
},

saveExpense: async (expenseData) => {
  try {
    const response = await apiClient.post("/api/expenses", expenseData);
    return response.data;
  } catch (error) {
    console.error("Save expense request failed:", error);
    throw new Error(getErrorMessage(error));
  }
},

getUserExpenses: async (userId) => {
  try {
    const response = await apiClient.get(
      `/api/users/${userId}/expenses`
    );

    return response.data;
  } catch (error) {
    console.error("Get user expenses request failed:", error);
    throw new Error(getErrorMessage(error));
  }
},

  // =========================================================
  // 2. ONBOARD USER
  // =========================================================
  onboardUser: async ({
  name,
  age,
  annualIncome,
  totalDebt,
  educationLevel,
  location,
  currentSavings,
  monthlyDebtPayments,
  creditScore,
  existingUserId,
}) => {
  try {
    const response = await apiClient.post('/api/onboard-user', {
      name: name,
      age: Number(age),
      annual_income: Number(annualIncome),
      total_debt: Number(totalDebt),
      education_level: educationLevel,
      location: location,
      current_savings: Number(currentSavings || 0),
      monthly_debt_payments: Number(monthlyDebtPayments || 0),
      credit_score: Number(creditScore || 650),
      existing_user_id: existingUserId || null,
    });

    const data = response.data;
    // Persist the refreshed token (now carries has_income=true) so the next
    // page load can restore the session without a server round-trip.
    if (data.access_token) tokenStorage.set(data.access_token);
    return data;
  } catch (error) {
    console.error('Onboarding request failed:', error);
    throw new Error(getErrorMessage(error));
  }
},
  // =========================================================
// 3. Categorize Expense
// AI Expense Categorization Model
// =========================================================
categorize: async (description) => {
  try {
    const response = await apiClient.post('/api/categorize', {
      description: description,
    });

    return response.data;

  } catch (error) {
    console.error('Expense categorization request failed:', error);

    throw new Error(getErrorMessage(error));
  }
},

  // =========================================================
  // 3. COMPARE LOAN SCENARIOS
  // Receives the final FastAPI payload directly from App.jsx
  // =========================================================
  compareLoanScenarios: async (data) => {
    try {
      const response = await apiClient.post(
        '/api/compare-loan-scenarios',
        data
      );

      return response.data;
    } catch (error) {
      console.error('Scenario comparison request failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

  // =========================================================
  // 4. ADD TRANSACTION
  // Used by Home expense/income modals
  // =========================================================
  addTransaction: async (data) => {
    try {
      const response = await apiClient.post('/api/add-transaction', data);
      return response.data;
    } catch (error) {
      console.warn(
        'Add transaction endpoint unavailable. Updating frontend locally.',
        error
      );

      return {
        status: 'success',
        local: true,
        data,
      };
    }
  },

  // =========================================================
  // 5. RISK SCORE
  // Used by Home sliders and existing simulation logic
  // =========================================================
  getRiskScore: async ({ age, income, debt }) => {
    try {
      const debtRatio = Number(income) > 0
        ? Number(debt) / Number(income)
        : 0;

      const response = await apiClient.post('/api/risk-score', {
        age: Number(age),
        income: Number(income),
        debt_ratio: debtRatio,
        home_ownership: 'OWN',
      });

      return response.data;
    } catch (error) {
      console.error('Risk score request failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

  // =========================================================
  // 6. CATEGORIZE TRANSACTION
  // Used by Smart Expense Tracker
  // =========================================================
  categorize: async (description) => {
    try {
      const response = await apiClient.post('/api/categorize', {
        description,
      });

      return response.data;
    } catch (error) {
      console.error('Categorization request failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

  // =========================================================
  // 7. SIMULATE LOAN
  // Used by the old AI Debt Simulator logic in App.jsx
  // =========================================================
  simulateLoan: async ({ amount, income, creditScore }) => {
    try {
      const response = await apiClient.post('/api/simulate-loan', {
        loan_amount: Number(amount),
        income: Number(income) / 12,
        credit_score: Number(creditScore),
      });

      return response.data;
    } catch (error) {
      console.error('Loan simulation request failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

    // =========================================================
  // 8. ANALYZE INVESTMENT
  // Used by Investment Suitability Engine
  // =========================================================
  analyzeInvestment: async (profileData) => {
    try {
      const response = await apiClient.post(
        '/api/analyze-investment',
        profileData
      );

      return response.data;

    } catch (error) {
      console.error('Investment analysis request failed:', error);
      throw new Error(getErrorMessage(error));
    }
  },

  // =========================================================
  // 9. SIMULATION HISTORY (server-side persistence)
  // =========================================================
  saveSimulation: async (userId, { simType, riskLevel, result, formData }) => {
    try {
      const response = await apiClient.post(`/api/users/${userId}/simulations`, {
        sim_type:    simType,
        risk_level:  riskLevel || null,
        result_json: JSON.stringify(result),
        form_json:   formData ? JSON.stringify(formData) : null,
      });
      return response.data;
    } catch (error) {
      // Non-fatal — caller should handle gracefully
      console.warn('saveSimulation failed:', getErrorMessage(error));
      throw new Error(getErrorMessage(error));
    }
  },

  getSimulations: async (userId, limit = 20) => {
    try {
      const response = await apiClient.get(`/api/users/${userId}/simulations`, { params: { limit } });
      return response.data; // array of history entries
    } catch (error) {
      console.warn('getSimulations failed:', getErrorMessage(error));
      return [];
    }
  },
};

export default apiClient;