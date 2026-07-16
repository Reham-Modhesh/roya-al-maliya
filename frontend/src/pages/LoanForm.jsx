import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

const CREDIT_MAP = { High: 780, Average: 710, Low: 610 };

const inputCls  = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 placeholder-white/20 transition';
const selectCls = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-[#0d1e2e] focus:outline-none focus:border-[#0abfb8]/50 transition cursor-pointer [color-scheme:dark]';
const labelCls  = 'block text-xs font-semibold text-white/50 mb-1.5';

export default function LoanForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const { t } = useLanguage();

  const PURPOSES = [
    { key: 'loan_purpose_personal',    en: 'Personal Finance'  },
    { key: 'loan_purpose_medical',     en: 'Medical Expenses'  },
    { key: 'loan_purpose_renovation',  en: 'Home Renovation'   },
    { key: 'loan_purpose_wedding',     en: 'Wedding'           },
    { key: 'loan_purpose_travel',      en: 'Travel'            },
    { key: 'loan_purpose_electronics', en: 'Electronics'       },
    { key: 'loan_purpose_business',    en: 'Business'          },
    { key: 'loan_purpose_other',       en: 'Other'             },
  ];

  const TERMS = [
    { key: 'loan_term_12', months: 12 },
    { key: 'loan_term_24', months: 24 },
    { key: 'loan_term_36', months: 36 },
    { key: 'loan_term_48', months: 48 },
    { key: 'loan_term_60', months: 60 },
  ];

  const [form, setForm] = useState({ purpose: 'Personal Finance', loanAmount: '', loanTermMonths: 36, interestRate: '7.5' });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const monthlyIncome   = cashflow.income   || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;
  const debt            = Number(userProfile.debt)    || 0;
  const age             = Number(userProfile.age)     || 30;

  const profile = {
    monthly_income: monthlyIncome, monthly_expenses: monthlyExpenses,
    current_savings: savings, current_debt: debt,
    monthly_debt_payments: liabilities.monthlyPayment || 0,
    credit_score: CREDIT_MAP[creditClass] || 680, age, home_ownership: 1, dependents: 0,
  };

  const handleSubmit = async () => {
    const amount = parseFloat(form.loanAmount);
    if (!amount || amount <= 0) { setError(t('loan_err_amount')); return; }
    setLoading(true); setError('');
    try {
      const a1 = Math.round(amount), a2 = Math.round(amount * 0.75), a3 = Math.round(amount * 1.25);
      const amounts = [...new Set([a1, a2, a3])];
      const result = await apiService.compareLoanScenarios({
        profile, amounts,
        durations_months: amounts.map(() => form.loanTermMonths),
        interest_rate: parseFloat(form.interestRate) / 100,
        decision_purpose: 'personal_loan',
      });
      onSimulationComplete(result, {
        type: 'Loan', purpose: form.purpose, loanAmount: amount, loanTermMonths: form.loanTermMonths,
        scenarios: [
          { label: 'Requested Amount', amount: a1 },
          { label: '75% of Amount',    amount: a2 },
          { label: '125% of Amount',   amount: a3 },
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
          <ArrowLeft className="w-4 h-4" /> {t('car_back')}
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">{t('loan_title')}</h1>
          <p className="text-white/40 text-sm mt-1">{t('loan_subtitle')}</p>
        </div>

        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5">
          <div>
            <label className={labelCls}>{t('loan_purpose_label')}</label>
            <select value={form.purpose} onChange={e => set('purpose', e.target.value)} className={selectCls}>
              {PURPOSES.map(p => <option key={p.en} value={p.en}>{t(p.key)}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>{t('loan_amount_label')}</label>
            <input type="number" placeholder={t('loan_amount_ph')} value={form.loanAmount}
              onChange={e => set('loanAmount', e.target.value)} className={inputCls} />
            <p className="text-xs text-white/30 mt-1">{t('loan_amount_note')}</p>
          </div>

          <div>
            <label className={labelCls}>{t('loan_term_label')}</label>
            <select value={form.loanTermMonths} onChange={e => set('loanTermMonths', parseInt(e.target.value))} className={selectCls}>
              {TERMS.map(tm => <option key={tm.months} value={tm.months}>{t(tm.key)}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>{t('loan_rate_label')}</label>
            <input type="number" step="0.1" min="0" max="30" value={form.interestRate}
              onChange={e => set('interestRate', e.target.value)} className={inputCls} />
          </div>

          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-[#0abfb8] text-[#07111d] rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#08aaa4] transition cursor-pointer disabled:opacity-50">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />{t('loan_simulate')}</> : <>{t('loan_run')} <ChevronRight className="w-4 h-4" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
