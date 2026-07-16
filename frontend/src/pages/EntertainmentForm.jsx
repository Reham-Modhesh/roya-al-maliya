import React, { useState, useMemo } from 'react';
import { ArrowLeft, TrendingDown, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';

const CATEGORIES = [
  { key: 'dining',        label: 'Dining & Restaurants', color: '#f59e0b', default: 0 },
  { key: 'travel',        label: 'Travel & Holidays',    color: '#3b82f6', default: 0 },
  { key: 'sports',        label: 'Sports & Fitness',     color: '#10b981', default: 0 },
  { key: 'subscriptions', label: 'Subscriptions',        color: '#8b5cf6', default: 0 },
  { key: 'shopping',      label: 'Shopping & Retail',    color: '#ef4444', default: 0 },
  { key: 'events',        label: 'Events & Outings',     color: '#f97316', default: 0 },
];

export default function EntertainmentForm({ userProfile, cashflow, onBack }) {
  const [allocations, setAllocations] = useState(() =>
    Object.fromEntries(CATEGORIES.map(c => [c.key, c.default]))
  );

  const monthlyIncome   = cashflow.income  || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;

  const currentNet  = monthlyIncome - monthlyExpenses;
  const totalBudget = useMemo(() => Object.values(allocations).reduce((s, v) => s + (parseFloat(v) || 0), 0), [allocations]);
  const newNet      = currentNet - totalBudget;
  const pctOfIncome = monthlyIncome > 0 ? ((totalBudget / monthlyIncome) * 100).toFixed(1) : '0.0';
  const monthsToZero = newNet < 0 ? (savings / Math.abs(newNet)).toFixed(1) : null;
  const isSafe      = newNet >= 0;

  const set = (key, val) => setAllocations(p => ({ ...p, [key]: val }));

  const bgColor    = isSafe ? '#0abfb8' : '#ef4444';
  const BudgetIcon = isSafe ? TrendingUp : TrendingDown;

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-white/40 hover:text-white mb-6 text-sm cursor-pointer transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">Entertainment Budget Planner</h1>
          <p className="text-white/40 text-sm mt-1">Enter how much you plan to spend per category and see the cashflow impact</p>
        </div>

        {/* Live summary */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5 mb-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: bgColor + '20' }}>
              <BudgetIcon className="w-6 h-6" style={{ color: bgColor }} />
            </div>
            <div className="flex-1">
              <p className="text-xs text-white/40 mb-0.5">Total Entertainment Budget</p>
              <p className="text-2xl font-bold text-white">SAR {totalBudget.toLocaleString()}<span className="text-sm font-normal text-white/40 ml-1">/ mo</span></p>
              <p className="text-xs mt-0.5" style={{ color: bgColor }}>{pctOfIncome}% of monthly income</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/40 mb-0.5">Net After Entertainment</p>
              <p className="text-lg font-bold" style={{ color: bgColor }}>
                {newNet >= 0 ? '+' : ''}SAR {Math.round(newNet).toLocaleString()}
              </p>
              {monthsToZero && (
                <p className="text-xs text-red-400 mt-0.5">⚠ Savings last {monthsToZero} mo</p>
              )}
            </div>
          </div>
        </div>

        {/* Category inputs */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-4">
          {CATEGORIES.map(cat => {
            const val    = parseFloat(allocations[cat.key]) || 0;
            const barPct = monthlyIncome > 0 ? Math.min(100, (val / monthlyIncome) * 100) : 0;
            return (
              <div key={cat.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-white/50">{cat.label}</label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-white/30">SAR</span>
                    <input type="number" min="0" value={allocations[cat.key]}
                      onChange={e => set(cat.key, e.target.value)}
                      className="w-24 text-right text-sm font-semibold border border-white/10 rounded-lg px-2 py-1 bg-white/5 text-white focus:outline-none focus:border-[#0abfb8]/50" />
                  </div>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${barPct}%`, backgroundColor: cat.color }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Insight */}
        <div className={`mt-4 rounded-2xl p-4 flex gap-3 border ${isSafe ? 'bg-[#0abfb8]/10 border-[#0abfb8]/20' : 'bg-red-500/10 border-red-500/20'}`}>
          {isSafe
            ? <CheckCircle className="w-5 h-5 text-[#0abfb8] flex-shrink-0 mt-0.5" />
            : <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
          <p className="text-sm leading-relaxed" style={{ color: isSafe ? '#0abfb8' : '#f87171' }}>
            {isSafe
              ? `Your entertainment budget leaves you SAR ${Math.round(newNet).toLocaleString()} in the green each month. That's ${pctOfIncome}% of income — within healthy limits if under 30%.`
              : `This budget exceeds your monthly surplus by SAR ${Math.round(Math.abs(newNet)).toLocaleString()}. At this rate your savings would run out in about ${monthsToZero} months. Consider reducing allocations above.`}
          </p>
        </div>
      </div>
    </div>
  );
}
