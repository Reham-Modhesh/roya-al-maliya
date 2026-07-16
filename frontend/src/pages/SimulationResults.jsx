import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { ChevronLeft, AlertCircle, TrendingUp, DollarSign, BarChart2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

function fmt(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0d1e2e] border border-white/10 rounded-xl shadow p-3 text-xs">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: SAR {fmt(p.value)}</p>
      ))}
    </div>
  );
}

export default function SimulationResults({
  simResult,
  simFormData,
  userProfile,
  cashflow,
  onCompareScenarios,
  onBack,
}) {
  const { t } = useLanguage();

  const RISK_STYLE = {
    LOW:    { label: t('res_risk_low'),    cls: 'bg-green-500/15 text-green-400 border-green-500/30'   },
    MEDIUM: { label: t('res_risk_medium'), cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
    HIGH:   { label: t('res_risk_high'),   cls: 'bg-red-500/15 text-red-400 border-red-500/30'         },
  };

  function riskStyle(level = '') {
    return RISK_STYLE[level.toUpperCase()] || RISK_STYLE.MEDIUM;
  }

  const allScenarios  = simResult?.result?.ranked_scenarios ?? [];
  const primaryAmount = simFormData?.scenarios?.buyNowLoan ?? simFormData?.loanAmount ?? 0;

  const bestScenario = useMemo(() => {
    if (!allScenarios.length) return null;
    return allScenarios.reduce((best, s) => {
      const diff     = Math.abs((s.amount ?? 0) - primaryAmount);
      const bestDiff = Math.abs((best.amount ?? 0) - primaryAmount);
      return diff < bestDiff ? s : best;
    }, allScenarios[0]);
  }, [allScenarios, primaryAmount]);

  if (!bestScenario) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#07111d]">
        <p className="text-white/40">{t('res_no_data')}</p>
      </div>
    );
  }

  const monthlyPayment  = bestScenario.monthly_payment     ?? 0;
  const totalInterest   = bestScenario.total_interest_cost ?? 0;
  const monthlyCashflow = bestScenario.monthly_cash_flow   ?? 0;
  const risk            = riskStyle(bestScenario.risk_level);

  const currentSavings   = Number(userProfile.savings) || 0;
  const monthlyIncBase   = cashflow.income || (Number(userProfile.income) / 12) || 0;
  const monthlyNetNoLoan = cashflow.net || 0;

  const withMortgageKey    = t('res_with_mortgage');
  const withoutMortgageKey = t('res_without_mortgage');

  const chartData = useMemo(() => {
    const months = ['Now','Mo 1','Mo 2','Mo 3','Mo 4','Mo 5','Mo 6','Mo 7','Mo 8','Mo 9','Mo 10','Mo 11','Mo 12'];
    return months.map((m, i) => ({
      month: m,
      [withMortgageKey]:    Math.max(0, Math.round(currentSavings + monthlyCashflow * i)),
      [withoutMortgageKey]: Math.round(currentSavings + monthlyNetNoLoan * i),
    }));
  }, [currentSavings, monthlyCashflow, monthlyNetNoLoan, withMortgageKey, withoutMortgageKey]);

  const dti = monthlyIncBase > 0
    ? (((bestScenario.monthly_debt_payments ?? 0) + monthlyPayment) / monthlyIncBase * 100)
    : 0;
  const savingsCapacity = monthlyIncBase > 0 ? (monthlyCashflow / monthlyIncBase * 100) : 0;
  const totalPayable    = (simFormData?.loanAmount ?? 0) + totalInterest;

  return (
    <div className="flex-1 bg-[#07111d] p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Back */}
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
          {t('res_back')}
        </button>

        {/* Page title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{t('res_title')}</h1>
            <p className="text-white/40 text-sm mt-0.5">
              {simFormData?.propertyType} in {simFormData?.city} — SAR {fmt(simFormData?.homePrice)}
            </p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${risk.cls}`}>
            {risk.label} {t('res_risk_suffix')}
          </span>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-5">
          {[
            {
              icon: AlertCircle, iconColor: '#ef4444',
              label: t('res_stat_risk'), value: risk.label,
              sub: `${t('res_fin_score')}: ${Math.round(bestScenario.scenario_score ?? 0)}/100`,
            },
            {
              icon: DollarSign, iconColor: '#0abfb8',
              label: t('res_stat_balance'), value: `SAR ${fmt(monthlyCashflow)}`,
              sub: t('res_stat_balance_sub'),
            },
            {
              icon: TrendingUp, iconColor: '#3b82f6',
              label: t('res_stat_savings'), value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
              sub: t('res_stat_savings_sub'),
            },
          ].map(({ icon: Icon, iconColor, label, value, sub }) => (
            <div key={label} className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: iconColor + '20' }}>
                  <Icon className="w-4 h-4" style={{ color: iconColor }} />
                </div>
                <span className="text-xs font-semibold text-white/40 uppercase tracking-wide">{label}</span>
              </div>
              <p className="text-xl font-bold text-white">{value}</p>
              <p className="text-xs text-white/40 mt-1">{sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-5">

          {/* Predicted Financial Balance chart */}
          <div className="col-span-3 bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
            <h3 className="font-semibold text-white text-sm mb-4">{t('res_chart_title')}</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#ffffff80' }} />
                <Line type="monotone" dataKey={withMortgageKey}    stroke="#0abfb8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey={withoutMortgageKey} stroke="#3b82f6" strokeWidth={2} dot={false} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Digital Twin widget */}
          <div className="col-span-2 bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart2 className="w-4 h-4 text-[#0abfb8]" />
              <h3 className="font-semibold text-sm text-white">{t('res_twin_title')}</h3>
            </div>

            {[
              {
                label: t('res_avail_savings'),
                value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
                pct: Math.min(100, Math.max(0, savingsCapacity)),
                color: '#0abfb8',
              },
              {
                label: t('res_dti'),
                value: `${Math.min(100, dti).toFixed(1)}%`,
                pct: Math.min(100, dti),
                color: dti > 35 ? '#ef4444' : '#f59e0b',
              },
              {
                label: t('res_savings_cap'),
                value: `${Math.max(0, savingsCapacity).toFixed(1)}%`,
                pct: Math.min(100, Math.max(0, savingsCapacity)),
                color: '#3b82f6',
              },
            ].map(({ label, value, pct, color }) => (
              <div key={label}>
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-white/60">{label}</span>
                  <span className="text-xs font-bold text-white">{value}</span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Summary + Compare button */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <h3 className="font-semibold text-white text-sm mb-4">{t('res_summary_title')}</h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {[
              { label: t('res_monthly_payment'), value: `SAR ${fmt(monthlyPayment)}` },
              { label: t('res_total_interest'),  value: `SAR ${fmt(totalInterest)}` },
              { label: t('res_total_payable'),   value: `SAR ${fmt(totalPayable)}` },
              { label: t('res_remaining_income'),value: `SAR ${fmt(monthlyCashflow)}` },
              { label: t('res_loan_amount'),     value: `SAR ${fmt(simFormData?.loanAmount)}` },
              { label: t('res_loan_term'),       value: `${simFormData?.loanTerm ?? '—'} ${t('res_years')}` },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between border-b border-white/8 pb-2">
                <span className="text-xs text-white/40">{label}</span>
                <span className="text-xs font-semibold text-white">{value}</span>
              </div>
            ))}
          </div>

          <button
            onClick={onCompareScenarios}
            className="mt-5 w-full py-3 rounded-xl bg-[#0abfb8] text-[#07111d] text-sm font-semibold hover:bg-[#08aaa4] transition cursor-pointer"
          >
            {t('res_compare')}
          </button>
        </div>

      </div>
    </div>
  );
}
