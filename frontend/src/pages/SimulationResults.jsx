import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { ChevronLeft, AlertCircle, TrendingUp, DollarSign, BarChart2 } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────
const RISK_STYLE = {
  LOW:    { label: 'Low',    cls: 'bg-green-50  text-green-600  border-green-200'  },
  MEDIUM: { label: 'Medium', cls: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  HIGH:   { label: 'High',   cls: 'bg-red-50    text-red-600    border-red-200'    },
};

function riskStyle(level = '') {
  return RISK_STYLE[level.toUpperCase()] || RISK_STYLE.MEDIUM;
}

function fmt(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow p-3 text-xs">
      <p className="font-semibold text-gray-600 mb-1">{label}</p>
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
  // Find the "Buy Now" scenario (closest amount to primary loan)
  const allScenarios = simResult?.result?.ranked_scenarios ?? [];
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
      <div className="flex-1 flex items-center justify-center bg-[#f6f8fa]">
        <p className="text-gray-400">No simulation data available.</p>
      </div>
    );
  }

  const monthlyPayment  = bestScenario.monthly_payment  ?? 0;
  const totalInterest   = bestScenario.total_interest_cost ?? 0;
  const monthlyCashflow = bestScenario.monthly_cash_flow  ?? 0;
  const risk            = riskStyle(bestScenario.risk_level);

  const currentSavings = Number(userProfile.savings) || 0;
  const monthlyIncBase = cashflow.income || (Number(userProfile.income) / 12) || 0;
  const monthlyNetNoLoan = cashflow.net || 0;

  // 12-month projected balance chart
  const chartData = useMemo(() => {
    const months = ['Now', 'Mo 1','Mo 2','Mo 3','Mo 4','Mo 5','Mo 6','Mo 7','Mo 8','Mo 9','Mo 10','Mo 11','Mo 12'];
    return months.map((m, i) => ({
      month: m,
      'With Mortgage': Math.max(0, Math.round(currentSavings + monthlyCashflow * i)),
      'Without Mortgage': Math.round(currentSavings + monthlyNetNoLoan * i),
    }));
  }, [currentSavings, monthlyCashflow, monthlyNetNoLoan]);

  // Digital Twin metrics
  const dti = monthlyIncBase > 0
    ? (((bestScenario.monthly_debt_payments ?? 0) + monthlyPayment) / monthlyIncBase * 100)
    : 0;
  const savingsCapacity = monthlyIncBase > 0 ? (monthlyCashflow / monthlyIncBase * 100) : 0;
  const totalPayable = (simFormData?.loanAmount ?? 0) + totalInterest;

  return (
    <div className="flex-1 bg-[#f6f8fa] p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Back */}
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-700 transition cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
          Back to simulations
        </button>

        {/* Page title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Simulation Results</h1>
            <p className="text-gray-400 text-sm mt-0.5">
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
              icon: DollarSign, iconColor: '#2a9d8f',
              label: 'Expected Monthly Balance', value: `SAR ${fmt(monthlyCashflow)}`,
              sub: 'After mortgage & expenses',
            },
            {
              icon: TrendingUp, iconColor: '#3b82f6',
              label: 'Expected Monthly Savings', value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
              sub: 'Estimated monthly surplus',
            },
          ].map(({ icon: Icon, iconColor, label, value, sub }) => (
            <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: iconColor + '15' }}>
                  <Icon className="w-4 h-4" style={{ color: iconColor }} />
                </div>
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</span>
              </div>
              <p className="text-xl font-bold text-gray-800">{value}</p>
              <p className="text-xs text-gray-400 mt-1">{sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-5">

          {/* ── Predicted Financial Balance chart ─────────────────────── */}
          <div className="col-span-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-700 text-sm mb-4">Predicted Financial Balance</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="With Mortgage"    stroke="#2a9d8f" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Without Mortgage" stroke="#3b82f6" strokeWidth={2} dot={false} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* ── Digital Twin widget ───────────────────────────────────── */}
          <div className="col-span-2 bg-[#1a4a56] rounded-2xl p-5 text-white space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart2 className="w-4 h-4 text-white/60" />
              <h3 className="font-semibold text-sm text-white/90">Digital Twin</h3>
            </div>

            {[
              {
                label: 'Available for Savings',
                value: `SAR ${fmt(Math.max(0, monthlyCashflow))}`,
                pct: Math.min(100, Math.max(0, savingsCapacity)),
                color: '#2a9d8f',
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

        {/* ── Quick Summary + Compare button ─────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-700 text-sm mb-4">Quick Summary</h3>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {[
              { label: 'Monthly Mortgage Payment',   value: `SAR ${fmt(monthlyPayment)}` },
              { label: 'Total Interest Paid',        value: `SAR ${fmt(totalInterest)}` },
              { label: 'Total Amount Payable',       value: `SAR ${fmt(totalPayable)}` },
              { label: 'Remaining Monthly Income',   value: `SAR ${fmt(monthlyCashflow)}` },
              { label: 'Loan Amount',                value: `SAR ${fmt(simFormData?.loanAmount)}` },
              { label: 'Loan Term',                  value: `${simFormData?.loanTerm ?? '—'} years` },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between border-b border-gray-50 pb-2">
                <span className="text-xs text-gray-400">{label}</span>
                <span className="text-xs font-semibold text-gray-700">{value}</span>
              </div>
            ))}
          </div>

          <button
            onClick={onCompareScenarios}
            className="mt-5 w-full py-3 rounded-xl bg-[#1a4a56] text-white text-sm font-semibold hover:bg-[#163d47] transition cursor-pointer"
          >
            Compare Scenarios
          </button>
        </div>

      </div>
    </div>
  );
}
