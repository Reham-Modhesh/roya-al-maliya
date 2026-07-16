import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { ChevronLeft, AlertCircle, TrendingUp, DollarSign, BarChart2 } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────
const RISK_STYLE = {
  LOW:    { label: 'Low',    cls: 'bg-green-500/15 text-green-400 border-green-500/30'   },
  MEDIUM: { label: 'Medium', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  HIGH:   { label: 'High',   cls: 'bg-red-500/15 text-red-400 border-red-500/30'         },
};

function riskStyle(level = '') {
  return RISK_STYLE[level.toUpperCase()] || RISK_STYLE.MEDIUM;
}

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

// ── Main component ─────────────────────────────────────────────────────────────
export default function SimulationResults({
  simResult,
  simFormData,
  userProfile,
  cashflow,
  onCompareScenarios,
  onBack,
}) {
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
        <p className="text-white/40">No simulation data available.</p>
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

  const chartData = useMemo(() => {
    const months = ['Now','Mo 1','Mo 2','Mo 3','Mo 4','Mo 5','Mo 6','Mo 7','Mo 8','Mo 9','Mo 10','Mo 11','Mo 12'];
    return months.map((m, i) => ({
      month: m,
      'With Mortgage':    Math.max(0, Math.round(currentSavings + monthlyCashflow * i)),
      'Without Mortgage': Math.round(currentSavings + monthlyNetNoLoan * i),
    }));
  }, [currentSavings, monthlyCashflow, monthlyNetNoLoan]);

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
          Back to simulations
        </button>

        {/* Page title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Simulation Results</h1>
            <p className="text-white/40 text-sm mt-0.5">
              {simFormData?.propertyType} in {simFormData?.city} — SAR {fmt(simFormData?.homePrice)}
            </p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${risk.cls}`}>
            {risk.label} Risk
          </span>
        </div>

        {/* ── Stat cards ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-5">
          {[
            {
              icon: AlertCircle, iconColor: '#ef4444',
              label: 'Risk Level', value: risk.label,
              sub: `Financial score: ${Math.round(bestScenario.scenario_score ?? 0)}/100`,
            },
            {
              icon: DollarSign, iconColor: '#0abfb8',
              label: 'Expected Monthly Balance', value: `SAR ${fmt(monthlyCashflow)}`,
              sub: 'After mortgage & expenses',
            },
            {
              icon: TrendingUp, iconColor: '#3b82f6',
              label: 'Expected Monthly Savings', value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
              sub: 'Estimated monthly surplus',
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

          {/* ── Predicted Financial Balance chart ──────────────────────── */}
          <div className="col-span-3 bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
            <h3 className="font-semibold text-white text-sm mb-4">Predicted Financial Balance</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#ffffff80' }} />
                <Line type="monotone" dataKey="With Mortgage"    stroke="#0abfb8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Without Mortgage" stroke="#3b82f6" strokeWidth={2} dot={false} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* ── Digital Twin widget ───────────────────────────────────── */}
          <div className="col-span-2 bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart2 className="w-4 h-4 text-[#0abfb8]" />
              <h3 className="font-semibold text-sm text-white">Digital Twin</h3>
            </div>

            {[
              {
                label: 'Available for Savings',
                value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
                pct: Math.min(100, Math.max(0, savingsCapacity)),
                color: '#0abfb8',
              },
              {
                label: 'Debt-to-Income Ratio',
                value: `${Math.min(100, dti).toFixed(1)}%`,
                pct: Math.min(100, dti),
                color: dti > 35 ? '#ef4444' : '#f59e0b',
              },
              {
                label: 'Savings Capacity',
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

        {/* ── Quick Summary + Compare button ──────────────────────────── */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <h3 className="font-semibold text-white text-sm mb-4">Quick Summary</h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {[
              { label: 'Monthly Mortgage Payment', value: `SAR ${fmt(monthlyPayment)}` },
              { label: 'Total Interest Paid',      value: `SAR ${fmt(totalInterest)}` },
              { label: 'Total Amount Payable',     value: `SAR ${fmt(totalPayable)}` },
              { label: 'Remaining Monthly Income', value: `SAR ${fmt(monthlyCashflow)}` },
              { label: 'Loan Amount',              value: `SAR ${fmt(simFormData?.loanAmount)}` },
              { label: 'Loan Term',                value: `${simFormData?.loanTerm ?? '—'} years` },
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
            Compare Scenarios
          </button>
        </div>

      </div>
    </div>
  );
}
