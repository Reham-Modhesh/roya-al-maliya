import React, { useState, useMemo } from 'react';
import { ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';

const DEGREES    = ["Bachelor's Degree", "Master's Degree", "Diploma / Certificate", "PhD", "Professional Course", "Other"];
const DURATIONS  = [1, 2, 3, 4, 5, 6];
const CREDIT_MAP = { High: 780, Average: 710, Low: 610 };

const inputCls  = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 placeholder-white/20 transition';
const selectCls = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-[#0d1e2e] focus:outline-none focus:border-[#0abfb8]/50 transition cursor-pointer [color-scheme:dark]';
const labelCls  = 'block text-xs font-semibold text-white/50 mb-1.5';

export default function EducationForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const [form, setForm] = useState({
    degree: "Bachelor's Degree", institution: '',
    tuitionPerYear: '', durationYears: 4, interestRate: '4.0',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const tuitionPerYear = parseFloat(form.tuitionPerYear) || 0;
  const totalCost      = useMemo(() => tuitionPerYear * form.durationYears, [tuitionPerYear, form.durationYears]);

  const monthlyIncome   = cashflow.income  || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;
  const age             = Number(userProfile.age) || 25;

  const profile = {
    monthly_income: monthlyIncome, monthly_expenses: monthlyExpenses,
    current_savings: savings, current_debt: Number(userProfile.debt) || 0,
    monthly_debt_payments: liabilities.monthlyPayment || 0,
    credit_score: CREDIT_MAP[creditClass] || 680, age, home_ownership: 1, dependents: 0,
  };

  const handleSubmit = async () => {
    if (!tuitionPerYear || tuitionPerYear <= 0) { setError('Please enter annual tuition cost.'); return; }
    if (totalCost <= 0)                         { setError('Total program cost must be greater than 0.'); return; }
    setLoading(true); setError('');
    try {
      const fullLoan    = Math.round(totalCost);
      const halfLoan    = Math.round(totalCost * 0.5);
      const perYearLoan = Math.round(tuitionPerYear);
      const amounts     = [...new Set([fullLoan, halfLoan, perYearLoan].filter(a => a > 0))];
      const durationMonths = form.durationYears * 12;
      const result = await apiService.compareLoanScenarios({
        profile, amounts,
        durations_months: amounts.map(() => durationMonths),
        interest_rate: parseFloat(form.interestRate) / 100,
        decision_purpose: 'education_financing',
      });
      onSimulationComplete(result, {
        type: 'Education', degree: form.degree,
        institution: form.institution, tuitionPerYear, durationYears: form.durationYears,
        scenarios: [
          { label: 'Full Education Loan', amount: fullLoan    },
          { label: 'Half Funded (50%)',   amount: halfLoan    },
          { label: 'Year-by-Year Loan',   amount: perYearLoan },
        ],
      });
    } catch (err) {
      setError('Simulation failed: ' + (err.message || 'Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-white/40 hover:text-white mb-6 text-sm cursor-pointer transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">Education Financing Simulation</h1>
          <p className="text-white/40 text-sm mt-1">Compare education funding strategies and their long-term financial impact</p>
        </div>

        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5">
          <div>
            <label className={labelCls}>Degree / Program Type</label>
            <select value={form.degree} onChange={e => set('degree', e.target.value)} className={selectCls}>
              {DEGREES.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>Institution Name (optional)</label>
            <input type="text" placeholder="e.g. King Abdulaziz University" value={form.institution}
              onChange={e => set('institution', e.target.value)} className={inputCls} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Tuition per Year (SAR)</label>
              <input type="number" placeholder="e.g. 20,000" value={form.tuitionPerYear}
                onChange={e => set('tuitionPerYear', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Program Duration</label>
              <select value={form.durationYears} onChange={e => set('durationYears', parseInt(e.target.value))} className={selectCls}>
                {DURATIONS.map(y => <option key={y} value={y}>{y} year{y > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-xl px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-white/50 text-xs font-medium">Total Program Cost</span>
              <span className="font-bold text-[#0abfb8]">SAR {totalCost.toLocaleString()}</span>
            </div>
          </div>

          <div>
            <label className={labelCls}>Education Loan Interest Rate (%)</label>
            <input type="number" step="0.1" min="0" value={form.interestRate}
              onChange={e => set('interestRate', e.target.value)} className={inputCls} />
          </div>

          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-[#0abfb8] text-[#07111d] rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#08aaa4] transition cursor-pointer disabled:opacity-50">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Simulating…</> : <>Run Simulation <ChevronRight className="w-4 h-4" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
