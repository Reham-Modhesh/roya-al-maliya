import React, { useState, useMemo } from 'react';
import { ArrowLeft, ChevronRight, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

const CREDIT_MAP = { High: 780, Average: 710, Low: 610 };

const inputCls  = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 placeholder-white/20 transition';
const selectCls = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-[#0d1e2e] focus:outline-none focus:border-[#0abfb8]/50 transition cursor-pointer [color-scheme:dark]';
const labelCls  = 'block text-xs font-semibold text-white/50 mb-1.5';

export default function EducationForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const { t } = useLanguage();

  const DEGREES = [
    { key: 'edu_deg_bachelor', value: "Bachelor's Degree" },
    { key: 'edu_deg_master',   value: "Master's Degree"   },
    { key: 'edu_deg_diploma',  value: 'Diploma / Certificate' },
    { key: 'edu_deg_phd',      value: 'PhD'               },
    { key: 'edu_deg_professional', value: 'Professional Course' },
    { key: 'edu_deg_other',    value: 'Other'              },
  ];
  const DURATIONS = [1, 2, 3, 4, 5, 6];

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
    if (!tuitionPerYear || tuitionPerYear <= 0) { setError(t('edu_err_tuition')); return; }
    if (totalCost <= 0)                         { setError(t('edu_err_total'));   return; }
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

  const durLabel = (y) => y === 1 ? `1 ${t('edu_yr')}` : `${y} ${t('edu_yrs')}`;

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-white/40 hover:text-white mb-6 text-sm cursor-pointer transition">
          <ArrowLeft className="w-4 h-4" /> {t('edu_back')}
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">{t('edu_title')}</h1>
          <p className="text-white/40 text-sm mt-1">{t('edu_subtitle')}</p>
        </div>

        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5">
          <div>
            <label className={labelCls}>{t('edu_degree_label')}</label>
            <select value={form.degree} onChange={e => set('degree', e.target.value)} className={selectCls}>
              {DEGREES.map(d => <option key={d.value} value={d.value}>{t(d.key)}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>{t('edu_institution_label')}</label>
            <input type="text" placeholder={t('edu_institution_ph')} value={form.institution}
              onChange={e => set('institution', e.target.value)} className={inputCls} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{t('edu_tuition_label')}</label>
              <input type="number" placeholder={t('edu_tuition_ph')} value={form.tuitionPerYear}
                onChange={e => set('tuitionPerYear', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('edu_duration_label')}</label>
              <select value={form.durationYears} onChange={e => set('durationYears', parseInt(e.target.value))} className={selectCls}>
                {DURATIONS.map(y => <option key={y} value={y}>{durLabel(y)}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-xl px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-white/50 text-xs font-medium">{t('edu_total_cost')}</span>
              <span className="font-bold text-[#0abfb8]">SAR {totalCost.toLocaleString()}</span>
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('edu_rate_label')}</label>
            <input type="number" step="0.1" min="0" value={form.interestRate}
              onChange={e => set('interestRate', e.target.value)} className={inputCls} />
          </div>

          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-[#0abfb8] text-[#07111d] rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#08aaa4] transition cursor-pointer disabled:opacity-50">
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin" />{t('edu_simulate')}</>
              : <>{t('edu_run')} <ChevronRight className="w-4 h-4" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
