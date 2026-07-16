import React, { useState, useMemo } from 'react';
import { ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';

const CAR_TYPES  = ['Sedan', 'SUV', 'Pickup Truck', 'Hatchback', 'Luxury', 'Electric / Hybrid'];
const CITIES     = ['Riyadh', 'Jeddah', 'Dammam', 'Mecca', 'Medina', 'Khobar', 'Tabuk', 'Abha', 'Other'];
const TERMS      = [{ label: '36 months (3 yrs)', months: 36 }, { label: '48 months (4 yrs)', months: 48 }, { label: '60 months (5 yrs)', months: 60 }];
const CREDIT_MAP = { High: 780, Average: 710, Low: 610 };

const inputCls  = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 placeholder-white/20 transition';
const selectCls = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-[#0d1e2e] focus:outline-none focus:border-[#0abfb8]/50 transition cursor-pointer [color-scheme:dark]';
const labelCls  = 'block text-xs font-semibold text-white/50 mb-1.5';

export default function CarPurchaseForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const [form, setForm] = useState({
    carType: 'SUV', city: userProfile.city || 'Riyadh',
    carPrice: '', downPayment: '', loanTermMonths: 60, interestRate: '5.5',
  });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const carPrice   = parseFloat(form.carPrice)   || 0;
  const downPay    = parseFloat(form.downPayment) || 0;
  const loanAmount = useMemo(() => Math.max(0, carPrice - downPay), [carPrice, downPay]);

  const monthlyIncome   = cashflow.income  || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;
  const age             = Number(userProfile.age) || 30;

  const profile = {
    monthly_income: monthlyIncome, monthly_expenses: monthlyExpenses,
    current_savings: savings, current_debt: Number(userProfile.debt) || 0,
    monthly_debt_payments: liabilities.monthlyPayment || 0,
    credit_score: CREDIT_MAP[creditClass] || 680, age, home_ownership: 1, dependents: 0,
  };

  const handleSubmit = async () => {
    if (!carPrice || carPrice <= 0)              { setError('Please enter the car price.'); return; }
    if (downPay < 0 || downPay >= carPrice)      { setError('Down payment must be between 0 and the car price.'); return; }
    if (loanAmount <= 0)                         { setError('Loan amount must be greater than 0.'); return; }
    setLoading(true); setError('');
    try {
      const a1 = Math.round(loanAmount);
      const a2 = Math.round(Math.max(0, carPrice - downPay - carPrice * 0.15));
      const a3 = Math.round(Math.max(0, carPrice * 0.70));
      const amounts = [...new Set([a1, a2, a3].filter(a => a > 0))];
      const result = await apiService.compareLoanScenarios({
        profile, amounts,
        durations_months: amounts.map(() => form.loanTermMonths),
        interest_rate: parseFloat(form.interestRate) / 100,
        decision_purpose: 'car_purchase',
      });
      onSimulationComplete(result, {
        type: 'Car Purchase', carType: form.carType, city: form.city,
        carPrice, downPayment: downPay, loanTermMonths: form.loanTermMonths,
        scenarios: [
          { label: 'Buy Now',             amount: a1 },
          { label: 'Save 15% More First', amount: a2 },
          { label: '30% Down Payment',    amount: a3 },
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
          <h1 className="text-2xl font-bold text-white">Car Purchase Simulation</h1>
          <p className="text-white/40 text-sm mt-1">Compare financing strategies and find the safest path to your new car</p>
        </div>

        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Car Type</label>
              <select value={form.carType} onChange={e => set('carType', e.target.value)} className={selectCls}>
                {CAR_TYPES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>City</label>
              <select value={form.city} onChange={e => set('city', e.target.value)} className={selectCls}>
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Car Price (SAR)</label>
            <input type="number" placeholder="e.g. 120,000" value={form.carPrice}
              onChange={e => set('carPrice', e.target.value)} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Down Payment (SAR)</label>
            <input type="number" placeholder="e.g. 24,000" value={form.downPayment}
              onChange={e => set('downPayment', e.target.value)} className={inputCls} />
          </div>

          <div className="bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-xl px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-white/50 text-xs font-medium">Required Loan Amount</span>
              <span className="font-bold text-[#0abfb8]">SAR {loanAmount.toLocaleString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Loan Term</label>
              <select value={form.loanTermMonths} onChange={e => set('loanTermMonths', parseInt(e.target.value))} className={selectCls}>
                {TERMS.map(t => <option key={t.months} value={t.months}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Interest Rate (%)</label>
              <input type="number" step="0.1" min="0" value={form.interestRate}
                onChange={e => set('interestRate', e.target.value)} className={inputCls} />
            </div>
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
