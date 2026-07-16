import React, { useState, useMemo } from 'react';
import { Home, ChevronLeft, Loader, AlertCircle } from 'lucide-react';
import { apiService } from '../services/api';

const SAUDI_CITIES = [
  'Riyadh', 'Jeddah', 'Makkah', 'Madinah', 'Dammam',
  'Khobar', 'Dhahran', 'Taif', 'Tabuk', 'Abha', 'Hail', 'Qassim',
];

const PROPERTY_TYPES = ['Apartment', 'Villa', 'Townhouse', 'Duplex', 'Studio', 'Commercial'];
const LOAN_TERMS    = [10, 15, 20, 25, 30];

function LabeledField({ label, required, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 bg-white focus:outline-none focus:border-[#2a9d8f] focus:ring-2 focus:ring-[#2a9d8f]/10 transition placeholder-gray-300';

const selectCls = inputCls + ' appearance-none cursor-pointer';

export default function HomePurchaseForm({
  userProfile,
  cashflow,
  liabilities,
  healthScore,
  creditClass,
  onSimulationComplete,
  onBack,
}) {
  const [form, setForm] = useState({
    propertyType: 'Apartment',
    homePrice:    '',
    city:         userProfile.city || 'Riyadh',
    downPayment:  '',
    loanTerm:     20,
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const upd = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const homePrice    = parseFloat(form.homePrice)    || 0;
  const downPayment  = parseFloat(form.downPayment)  || 0;
  const loanAmount   = useMemo(() => Math.max(0, homePrice - downPayment), [homePrice, downPayment]);
  const downPct      = homePrice > 0 ? ((downPayment / homePrice) * 100).toFixed(1) : '0.0';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!homePrice || !downPayment || loanAmount <= 0) {
      setError('Please enter a valid home price and down payment.');
      return;
    }
    if (downPayment >= homePrice) {
      setError('Down payment cannot exceed the home price.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const termMonths   = Number(form.loanTerm) * 12;
      const monthlySave  = Math.max(0, cashflow.net || 0);
      const creditScore  = creditClass === 'High' ? 780 : creditClass === 'Average' ? 710 : 610;
      const monthlyInc   = cashflow.income || (Number(userProfile.income) / 12) || 1;

      // 3 named scenarios submitted together
      const buyNowLoan       = loanAmount;
      const waitOneYearLoan  = Math.max(1000, loanAmount - monthlySave * 12);
      const thirtyPctLoan    = Math.max(1000, homePrice * 0.70);

      // Deduplicate if values are too close (avoid near-identical amounts)
      const amounts = [...new Set([buyNowLoan, waitOneYearLoan, thirtyPctLoan].map(a => Math.round(a)))];

      const payload = {
        profile: {
          monthly_income:        Math.max(1, monthlyInc),
          monthly_expenses:      cashflow.expenses || 0,
          current_savings:       Number(userProfile.savings) || 0,
          current_debt:          Number(userProfile.debt) || 0,
          monthly_debt_payments: liabilities.monthlyPayment || 0,
          credit_score:          creditScore,
          age:                   Number(userProfile.age) || 30,
          home_ownership:        0,
          dependents:            0,
        },
        amounts,
        durations_months: [termMonths],
        interest_rate:    5.5,
        decision_purpose: 'home_purchase',
      };

      const result = await apiService.compareLoanScenarios(payload);

      const formData = {
        propertyType:  form.propertyType,
        homePrice,
        city:          form.city,
        downPayment,
        loanAmount:    buyNowLoan,
        loanTerm:      Number(form.loanTerm),
        scenarios: {
          buyNowLoan,
          waitOneYearLoan,
          thirtyPctLoan,
        },
      };

      onSimulationComplete(result, formData);
    } catch (err) {
      setError(err.message || 'Simulation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-[#f6f8fa] p-8">
      <div className="max-w-2xl mx-auto">

        {/* Back */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-700 mb-6 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to simulations
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-teal-50 rounded-2xl flex items-center justify-center">
            <Home className="w-6 h-6 text-[#2a9d8f]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Home Purchase Simulation</h1>
            <p className="text-gray-400 text-sm mt-0.5">Enter your property details to model 3 purchase scenarios</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">

            <div className="grid grid-cols-2 gap-5">
              {/* Property Type */}
              <LabeledField label="Property Type" required>
                <select value={form.propertyType} onChange={upd('propertyType')} className={selectCls}>
                  {PROPERTY_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </LabeledField>

              {/* City */}
              <LabeledField label="City" required>
                <select value={form.city} onChange={upd('city')} className={selectCls}>
                  {SAUDI_CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </LabeledField>
            </div>

            {/* Home Price */}
            <LabeledField label="Home Price (SAR)" required>
              <input
                type="number" min="0" placeholder="e.g. 1,200,000"
                value={form.homePrice} onChange={upd('homePrice')}
                className={inputCls}
                required
              />
            </LabeledField>

            {/* Down Payment */}
            <LabeledField label="Down Payment (SAR)" required>
              <div className="relative">
                <input
                  type="number" min="0" placeholder="e.g. 240,000"
                  value={form.downPayment} onChange={upd('downPayment')}
                  className={inputCls + ' pr-20'}
                  required
                />
                {homePrice > 0 && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2a9d8f]">
                    {downPct}%
                  </span>
                )}
              </div>
            </LabeledField>

            {/* Required Loan (auto) */}
            <LabeledField label="Required Loan Amount (SAR)">
              <div className="px-4 py-3 rounded-xl bg-gray-50 border border-gray-100 text-sm font-semibold text-gray-700">
                {loanAmount > 0 ? `SAR ${loanAmount.toLocaleString()}` : '—'}
                {loanAmount > 0 && <span className="ml-2 text-xs font-normal text-gray-400">(auto-calculated)</span>}
              </div>
            </LabeledField>

            {/* Loan Term */}
            <LabeledField label="Loan Term (years)" required>
              <select value={form.loanTerm} onChange={upd('loanTerm')} className={selectCls}>
                {LOAN_TERMS.map(t => <option key={t} value={t}>{t} years</option>)}
              </select>
            </LabeledField>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-red-500 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Summary preview */}
          {loanAmount > 0 && (
            <div className="mt-4 bg-teal-50 border border-teal-100 rounded-2xl px-6 py-4">
              <p className="text-xs font-semibold text-[#2a9d8f] uppercase tracking-wide mb-2">Simulation preview</p>
              <div className="grid grid-cols-3 gap-4 text-center">
                {[
                  { label: 'Buy Now', value: `SAR ${loanAmount.toLocaleString()}` },
                  { label: 'Wait 1 Year', value: `SAR ${Math.max(0, loanAmount - (cashflow.net || 0) * 12).toLocaleString()}` },
                  { label: '30% Down', value: `SAR ${Math.round(homePrice * 0.70).toLocaleString()}` },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-[10px] text-teal-600/70 font-medium mb-0.5">{label}</p>
                    <p className="text-sm font-bold text-[#1a4a56]">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || loanAmount <= 0}
            className="mt-5 w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#1a4a56] text-white font-semibold text-sm hover:bg-[#163d47] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {loading ? (
              <>
                <Loader className="w-4 h-4 animate-spin" />
                Running simulation…
              </>
            ) : (
              'Run Simulation'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
