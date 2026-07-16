import React, { useState, useMemo } from 'react';
import { Home, ChevronLeft, Loader, AlertCircle } from 'lucide-react';
import { apiService } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

const SAUDI_CITIES = [
  { value: 'Riyadh',  key: 'city_riyadh'  },
  { value: 'Jeddah',  key: 'city_jeddah'  },
  { value: 'Makkah',  key: 'city_makkah'  },
  { value: 'Madinah', key: 'city_madinah' },
  { value: 'Dammam',  key: 'city_dammam'  },
  { value: 'Khobar',  key: 'city_khobar'  },
  { value: 'Dhahran', key: 'city_dhahran' },
  { value: 'Taif',    key: 'city_taif'    },
  { value: 'Tabuk',   key: 'city_tabuk'   },
  { value: 'Abha',    key: 'city_abha'    },
  { value: 'Hail',    key: 'city_hail'    },
  { value: 'Qassim',  key: 'city_qassim'  },
];

const LOAN_TERMS = [10, 15, 20, 25, 30];

function LabeledField({ label, required, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-white/50 uppercase tracking-wide">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full px-4 py-3 rounded-xl border border-white/10 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 focus:ring-2 focus:ring-[#0abfb8]/10 transition placeholder-white/20';

const selectCls = 'w-full px-4 py-3 rounded-xl border border-white/10 text-sm text-white bg-[#0d1e2e] focus:outline-none focus:border-[#0abfb8]/50 focus:ring-2 focus:ring-[#0abfb8]/10 transition appearance-none cursor-pointer [color-scheme:dark]';

export default function HomePurchaseForm({
  userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack,
}) {
  const { t } = useLanguage();

  const PROPERTY_TYPES = [
    { key: 'home_type_apartment', en: 'Apartment'   },
    { key: 'home_type_villa',     en: 'Villa'        },
    { key: 'home_type_townhouse', en: 'Townhouse'    },
    { key: 'home_type_duplex',    en: 'Duplex'       },
    { key: 'home_type_studio',    en: 'Studio'       },
    { key: 'home_type_commercial',en: 'Commercial'   },
  ];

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

  const homePrice   = parseFloat(form.homePrice)   || 0;
  const downPayment = parseFloat(form.downPayment) || 0;
  const loanAmount  = useMemo(() => Math.max(0, homePrice - downPayment), [homePrice, downPayment]);
  const downPct     = homePrice > 0 ? ((downPayment / homePrice) * 100).toFixed(1) : '0.0';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!homePrice || !downPayment || loanAmount <= 0) { setError('Please enter a valid home price and down payment.'); return; }
    if (downPayment >= homePrice)                       { setError('Down payment cannot exceed the home price.');        return; }
    setLoading(true); setError('');
    try {
      const termMonths  = Number(form.loanTerm) * 12;
      const monthlySave = Math.max(0, cashflow.net || 0);
      const creditScore = creditClass === 'High' ? 780 : creditClass === 'Average' ? 710 : 610;
      const monthlyInc  = cashflow.income || (Number(userProfile.income) / 12) || 1;

      const buyNowLoan      = loanAmount;
      const waitOneYearLoan = Math.max(1000, loanAmount - monthlySave * 12);
      const thirtyPctLoan   = Math.max(1000, homePrice * 0.70);
      const amounts = [...new Set([buyNowLoan, waitOneYearLoan, thirtyPctLoan].map(a => Math.round(a)))];

      const payload = {
        profile: {
          monthly_income: Math.max(1, monthlyInc), monthly_expenses: cashflow.expenses || 0,
          current_savings: Number(userProfile.savings) || 0, current_debt: Number(userProfile.debt) || 0,
          monthly_debt_payments: liabilities.monthlyPayment || 0, credit_score: creditScore,
          age: Number(userProfile.age) || 30, home_ownership: 0, dependents: 0,
        },
        amounts, durations_months: [termMonths], interest_rate: 5.5, decision_purpose: 'home_purchase',
      };

      const result = await apiService.compareLoanScenarios(payload);
      onSimulationComplete(result, {
        type: 'Home Purchase', propertyType: form.propertyType, homePrice,
        city: form.city, downPayment, loanAmount: buyNowLoan, loanTerm: Number(form.loanTerm),
        scenarios: { buyNowLoan, waitOneYearLoan, thirtyPctLoan },
      });
    } catch (err) {
      setError(err.message || 'Simulation failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-2xl mx-auto">

        <button onClick={onBack} className="flex items-center gap-2 text-sm text-white/40 hover:text-white mb-6 transition cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
          {t('home_back')}
        </button>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-[#0abfb8]/15 rounded-2xl flex items-center justify-center">
            <Home className="w-6 h-6 text-[#0abfb8]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{t('home_title')}</h1>
            <p className="text-white/40 text-sm mt-0.5">{t('home_subtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5">

            <div className="grid grid-cols-2 gap-5">
              <LabeledField label={t('home_prop_type_label')} required>
                <select value={form.propertyType} onChange={upd('propertyType')} className={selectCls}>
                  {PROPERTY_TYPES.map(pt => <option key={pt.en} value={pt.en}>{t(pt.key)}</option>)}
                </select>
              </LabeledField>
              <LabeledField label={t('home_city_label')} required>
                <select value={form.city} onChange={upd('city')} className={selectCls}>
                  {SAUDI_CITIES.map(c => <option key={c.value} value={c.value}>{t(c.key)}</option>)}
                </select>
              </LabeledField>
            </div>

            <LabeledField label={t('home_price_label')} required>
              <input type="number" min="0" placeholder={t('home_price_ph')}
                value={form.homePrice} onChange={upd('homePrice')} className={inputCls} required />
            </LabeledField>

            <LabeledField label={t('home_down_label')} required>
              <div className="relative">
                <input type="number" min="0" placeholder={t('home_down_ph')}
                  value={form.downPayment} onChange={upd('downPayment')} className={inputCls + ' pr-20'} required />
                {homePrice > 0 && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0abfb8]">
                    {downPct}%
                  </span>
                )}
              </div>
            </LabeledField>

            <LabeledField label={t('home_loan_label')}>
              <div className="px-4 py-3 rounded-xl bg-white/5 border border-white/8 text-sm font-semibold text-white">
                {loanAmount > 0 ? `SAR ${loanAmount.toLocaleString()}` : '—'}
                {loanAmount > 0 && <span className="ml-2 text-xs font-normal text-white/40">({t('home_auto_calc')})</span>}
              </div>
            </LabeledField>

            <LabeledField label={t('home_term_label')} required>
              <select value={form.loanTerm} onChange={upd('loanTerm')} className={selectCls}>
                {LOAN_TERMS.map(tm => <option key={tm} value={tm}>{tm} {t('home_years')}</option>)}
              </select>
            </LabeledField>

            {error && (
              <div className="flex items-center gap-2 text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>

          {loanAmount > 0 && (
            <div className="mt-4 bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-2xl px-6 py-4">
              <p className="text-xs font-semibold text-[#0abfb8] uppercase tracking-wide mb-2">{t('home_preview_label')}</p>
              <div className="grid grid-cols-3 gap-4 text-center">
                {[
                  { label: t('home_buy_now'),   value: `SAR ${loanAmount.toLocaleString()}` },
                  { label: t('home_wait_year'), value: `SAR ${Math.max(0, loanAmount - (cashflow.net || 0) * 12).toLocaleString()}` },
                  { label: t('home_pct_down'),  value: `SAR ${Math.round(homePrice * 0.70).toLocaleString()}` },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-[10px] text-[#0abfb8]/70 font-medium mb-0.5">{label}</p>
                    <p className="text-sm font-bold text-white">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="submit" disabled={loading || loanAmount <= 0}
            className="mt-5 w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#0abfb8] text-[#07111d] font-semibold text-sm hover:bg-[#08aaa4] disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer">
            {loading ? <><Loader className="w-4 h-4 animate-spin" />{t('home_running')}</> : t('home_run')}
          </button>
        </form>
      </div>
    </div>
  );
}
