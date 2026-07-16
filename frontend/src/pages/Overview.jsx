import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { ChevronDown, TrendingUp, Sparkles, AlertCircle, CheckCircle2, BrainCircuit } from 'lucide-react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const PIE_COLORS = ['#0abfb8', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

// ── Radial financial-score gauge ──────────────────────────────────────────────
function ScoreGauge({ score }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  return (
    <svg width="90" height="90" viewBox="0 0 90 90">
      <circle cx="45" cy="45" r={r} fill="none" stroke="#ffffff15" strokeWidth="7" />
      <circle
        cx="45" cy="45" r={r}
        fill="none" stroke="#0abfb8" strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 45 45)"
      />
      <text x="45" y="43" textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight="bold" fill="#ffffff">{score}</text>
      <text x="45" y="58" textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="#ffffff60">/100</text>
    </svg>
  );
}

// ── Recharts tooltip ──────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0d1e2e] border border-white/10 rounded-xl shadow-lg p-3 text-xs">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {Number(p.value).toLocaleString()} SAR
        </p>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function Overview({
  userProfile,
  healthScore,
  defaultProbability,
  creditClass,
  cashflow,
  transactions,
  budgets,
  aiBudget,
  liabilities,
  expenseText,
  setExpenseText,
  expenseLoading,
  expenseResult,
  handleAddExpense,
  setActiveModal,
}) {
  const monthlyIncome   = cashflow.income    || 0;
  const monthlyExpenses = cashflow.expenses  || 0;
  const monthlySavings  = monthlyIncome - monthlyExpenses;

  // Risk classification
  const riskLevel = healthScore >= 75 ? 'Low' : healthScore >= 50 ? 'Medium' : 'High';
  const riskBg    = healthScore >= 75
    ? 'bg-green-500/15 text-green-400 border-green-500/30'
    : healthScore >= 50
      ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
      : 'bg-red-500/15 text-red-400 border-red-500/30';

  // Debt-to-income ratio (against annual income)
  const annualIncome = Number(userProfile.income) || 1;
  const totalDebt    = Number(userProfile.debt)   || 0;
  const debtRatio    = Math.min(99, Math.round((totalDebt / annualIncome) * 100));

  // Projected 12-month savings
  const expectedSaving12m = aiBudget
    ? Math.round(aiBudget.savings_limit_20 * 12)
    : Math.round(Math.max(0, monthlySavings) * 12);

  // AI insight — rule-based
  const aiInsight = (() => {
    if (healthScore < 40) return 'Focus on reducing debt and building an emergency fund before major purchases.';
    if (healthScore >= 75) return 'Based on your financial profile, buying a home is recommended.';
    if (debtRatio > 40)   return 'Consider increasing your monthly debt payments to improve your debt ratio.';
    return 'Your financial health is good. Consider increasing your savings rate by 5%.';
  })();

  // 6-month forecast data
  const forecastData = useMemo(() => MONTHS.map((month, i) => ({
    month,
    income:   Math.round(monthlyIncome   * (1 + i * 0.018)),
    expenses: Math.round(monthlyExpenses * (1 + i * 0.009)),
    savings:  Math.round(Math.max(0, monthlySavings) * (1 + i * 0.012)),
  })), [monthlyIncome, monthlyExpenses, monthlySavings]);

  // Spending-categories donut
  const spendingCategories = useMemo(() => {
    const cats = budgets
      .filter(b => b.spent > 0)
      .map((b, i) => ({ name: b.category, value: b.spent, color: PIE_COLORS[i % PIE_COLORS.length] }));

    if (cats.length === 0 && monthlyExpenses > 0) {
      const base = monthlyExpenses;
      return [
        { name: 'Food',      value: Math.round(base * 0.20), color: PIE_COLORS[0] },
        { name: 'Transport', value: Math.round(base * 0.56), color: PIE_COLORS[1] },
        { name: 'Shopping',  value: Math.round(base * 0.17), color: PIE_COLORS[2] },
        { name: 'Health',    value: Math.round(base * 0.07), color: PIE_COLORS[3] },
      ];
    }
    return cats;
  }, [budgets, monthlyExpenses]);

  const totalSpending = spendingCategories.reduce((s, c) => s + c.value, 0);

  return (
    <div className="p-6 space-y-5 bg-[#07111d] min-h-full">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[#0abfb8] text-sm font-medium">Welcome, {userProfile.name || 'User'}</p>
          <h1 className="text-2xl font-bold text-white leading-tight">Overview</h1>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/60 hover:bg-white/10 transition shadow-sm">
          Select <ChevronDown size={15} />
        </button>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4">

        {/* Total Income */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#0abfb8]/15 border border-[#0abfb8]/20 flex items-center justify-center">
              <TrendingUp size={15} className="text-[#0abfb8]" />
            </div>
            <span className="text-sm font-semibold text-white/70">Total Income</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-[22px] font-bold text-white leading-none">
              {monthlyIncome.toLocaleString()} SAR
            </span>
            <span className="text-sm font-semibold text-green-400 pb-0.5">+15.4%</span>
          </div>
        </div>

        {/* Savings Rate */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#0abfb8]/15 border border-[#0abfb8]/20 flex items-center justify-center">
              <span className="text-[#0abfb8] font-bold text-[10px]">SAR</span>
            </div>
            <span className="text-sm font-semibold text-white/70">Savings Rate</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-[22px] font-bold text-white leading-none">
              {Math.abs(monthlySavings).toLocaleString()} SAR
            </span>
            <span className={`text-sm font-semibold pb-0.5 ${monthlySavings >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {monthlySavings >= 0 ? '+' : '-'}8.7%
            </span>
          </div>
        </div>

        {/* Financial Health */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#0abfb8]/15 border border-[#0abfb8]/20 flex items-center justify-center text-sm">
              🏅
            </div>
            <span className="text-sm font-semibold text-white/70">Financial Health</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-[22px] font-bold text-white leading-none">{healthScore}/100</span>
            <span className="text-sm font-semibold text-[#0abfb8] pb-0.5">
              {healthScore >= 80 ? 'Excellent' : healthScore >= 60 ? 'Good' : healthScore >= 40 ? 'Fair' : 'Poor'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Financial Forecasts + right-side metrics ────────────────────────── */}
      <div className="grid grid-cols-3 gap-5">

        {/* Chart card */}
        <div className="col-span-2 bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <h2 className="font-semibold text-white text-sm mb-0.5">Financial Forecasts</h2>
          <p className="text-xs text-white/40 mb-3">Project financial performance based on your current profile</p>

          <div className="flex items-center gap-4 mb-3 text-[11px] text-white/50">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400" />Income forecasts</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-400" />Expenses forecasts</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-400" />Saving forecasts</span>
          </div>

          <ResponsiveContainer width="100%" height={170}>
            <LineChart data={forecastData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#ffffff50' }} axisLine={false} tickLine={false}
                tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                width={32} />
              <Tooltip content={<ChartTooltip />} />
              <Line type="monotone" dataKey="income"   name="Income"   stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#22c55e" strokeWidth={2} dot={{ r: 3, fill: '#22c55e' }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="savings"  name="Savings"  stroke="#fb923c" strokeWidth={2} dot={{ r: 3, fill: '#fb923c' }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>

          {/* AI Insight banner */}
          <div className="mt-4 bg-[#0abfb8]/10 border border-[#0abfb8]/20 text-white rounded-xl px-4 py-3 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-[#0abfb8] mb-0.5">AI insight</p>
              <p className="text-xs text-white/70 leading-relaxed">{aiInsight}</p>
            </div>
            <div className="w-7 h-7 rounded-full bg-[#0abfb8]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Sparkles size={13} className="text-[#0abfb8]" />
            </div>
          </div>
        </div>

        {/* Right metrics column */}
        <div className="space-y-3">

          {/* Financial Score */}
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-4 flex flex-col items-center">
            <p className="text-xs font-semibold text-white/60 mb-1 self-start">Financial Score</p>
            <ScoreGauge score={healthScore} />
          </div>

          {/* Risk Level */}
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-4">
            <p className="text-xs font-semibold text-white/60 mb-2">Risk Level</p>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold ${riskBg}`}>
              <AlertCircle size={13} />
              {riskLevel}
            </div>
            <p className="text-[10px] text-white/40 mt-1.5">
              {riskLevel === 'Low' ? 'You are in a safe zone'
                : riskLevel === 'Medium' ? 'Moderate risk exposure'
                : 'High risk — take action'}
            </p>
          </div>

          {/* Expected Saving */}
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-4">
            <p className="text-xs font-semibold text-white/60 mb-1">Expected Saving</p>
            <p className="text-[18px] font-bold text-white leading-tight">
              {expectedSaving12m.toLocaleString()} SAR
            </p>
            <p className="text-[10px] text-white/40 mt-0.5">In next 12 months</p>
          </div>

          {/* Debt Ratio */}
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-4">
            <p className="text-xs font-semibold text-white/60 mb-1">Debt Ratio</p>
            <p className="text-2xl font-bold text-white leading-tight">{debtRatio}%</p>
            <p className={`text-[10px] font-semibold mt-0.5 ${
              debtRatio < 30 ? 'text-green-400' : debtRatio < 50 ? 'text-yellow-400' : 'text-red-400'
            }`}>
              {debtRatio < 30 ? 'Good' : debtRatio < 50 ? 'Moderate' : 'High'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Spending Trend + Spending Categories ────────────────────────────── */}
      <div className="grid grid-cols-2 gap-5">

        {/* Spending Trend */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-white text-sm">Spending Trend</h2>
            <div className="flex items-center gap-3 text-[11px] text-white/50">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400" />Income</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400" />Expenses</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={155}>
            <LineChart data={forecastData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: '#ffffff50' }} axisLine={false} tickLine={false}
                tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                width={28} />
              <Tooltip content={<ChartTooltip />} />
              <Line type="monotone" dataKey="income"   name="Income"   stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#fb923c" strokeWidth={2} dot={{ r: 3, fill: '#fb923c' }} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Spending Categories */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
          <h2 className="font-semibold text-white text-sm mb-3">Spending Categories</h2>
          {totalSpending > 0 ? (
            <div className="flex items-center gap-4">
              {/* Donut */}
              <div className="relative w-[130px] h-[130px] flex-shrink-0">
                <PieChart width={130} height={130}>
                  <Pie data={spendingCategories} cx={60} cy={60} innerRadius={35} outerRadius={58}
                    dataKey="value" paddingAngle={2} startAngle={90} endAngle={-270}>
                    {spendingCategories.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                </PieChart>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-bold text-white leading-none">
                    {(totalSpending / 1000).toFixed(0)}k
                  </span>
                </div>
              </div>
              {/* Legend */}
              <div className="space-y-2 flex-1">
                {spendingCategories.slice(0, 4).map((c, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-white/60">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
                      {c.name}
                    </span>
                    <span className="font-semibold text-white">
                      {c.value >= 1000 ? `${(c.value / 1000).toFixed(1)}k` : c.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <p className="text-white/40 text-sm">No expense data yet</p>
              <p className="text-white/25 text-xs mt-1">Add expenses to see breakdown</p>
              <button
                onClick={() => setActiveModal?.('expense')}
                className="mt-3 px-4 py-1.5 bg-[#0abfb8]/15 text-[#0abfb8] border border-[#0abfb8]/30 rounded-lg text-xs font-medium hover:bg-[#0abfb8]/25 transition"
              >
                + Add Expense
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Smart Expense Tracker ────────────────────────────────────────────── */}
      <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Smart Expense Tracker</h2>
            <p className="text-xs text-white/40 mt-0.5">Describe an expense — AI will categorize it automatically</p>
          </div>
          <BrainCircuit size={16} className="text-[#0abfb8]" />
        </div>
        <form onSubmit={handleAddExpense} className="flex gap-3">
          <input
            type="text"
            value={expenseText}
            onChange={e => setExpenseText(e.target.value)}
            placeholder="e.g. Paid 250 SAR for restaurant dinner"
            className="flex-1 px-4 py-2.5 border border-white/10 rounded-xl text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#0abfb8]/50 bg-white/5 transition"
          />
          <button
            type="submit"
            disabled={expenseLoading}
            className="px-4 py-2.5 bg-[#0abfb8] text-[#07111d] text-sm font-semibold rounded-xl hover:bg-[#08aaa4] transition disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
          >
            {expenseLoading
              ? <><span className="w-3.5 h-3.5 border-2 border-[#07111d]/30 border-t-[#07111d] rounded-full animate-spin" /> Analyzing...</>
              : 'Analyze & Add'}
          </button>
        </form>
        {expenseResult && (
          <div className="mt-3 flex items-center gap-2.5 text-xs bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-xl px-4 py-2.5">
            <CheckCircle2 size={13} className="text-[#0abfb8] flex-shrink-0" />
            <span className="text-[#0abfb8]">
              Categorized as <strong>{expenseResult.category}</strong> ({Math.round(Number(expenseResult.confidence) * 100)}% confidence)
            </span>
          </div>
        )}
      </div>

    </div>
  );
}
