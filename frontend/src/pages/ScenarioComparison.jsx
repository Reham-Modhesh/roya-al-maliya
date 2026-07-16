import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { ChevronLeft, Star, TrendingUp } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────
function fmt(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }); }
function pct(n) { return `${Number(n || 0).toFixed(1)}%`; }

const RISK_STYLE = {
  LOW:    { label: 'Low',    cls: 'bg-green-500/15 text-green-400 border-green-500/30'    },
  MEDIUM: { label: 'Medium', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  HIGH:   { label: 'High',   cls: 'bg-red-500/15 text-red-400 border-red-500/30'          },
};
function rs(level = '') { return RISK_STYLE[(level || '').toUpperCase()] ?? RISK_STYLE.MEDIUM; }

function buildRecommendation(scenarios, formData) {
  if (!scenarios?.length) return 'No data available.';
  const best  = scenarios[0];
  const risk  = (best?.risk_level || '').toUpperCase();
  const label = best?._label || 'the recommended scenario';
  if (risk === 'LOW')
    return `Based on your financial profile, "${label}" is the optimal choice. It carries the lowest risk with a strong cash-flow buffer of SAR ${fmt(best?.monthly_cash_flow)} per month. Proceeding now is financially sound.`;
  if (risk === 'MEDIUM')
    return `"${label}" offers a balanced trade-off. Your monthly obligations are manageable, but consider building a 2-month buffer before finalising. Monitor your spending closely after purchase.`;
  return `All scenarios carry elevated financial stress. "${label}" is the least risky option, but a monthly surplus of SAR ${fmt(best?.monthly_cash_flow)} leaves limited safety margin. Consider waiting until income or savings increase.`;
}

function ScenarioCard({ scenario, isRecommended, monthlyInc }) {
  const risk  = rs(scenario.risk_level);
  const mp    = scenario.monthly_payment   ?? 0;
  const mcf   = scenario.monthly_cash_flow ?? 0;
  const dti   = monthlyInc > 0 ? ((mp / monthlyInc) * 100) : 0;
  const score = scenario.scenario_score    ?? 0;

  return (
    <div className={`bg-[#0d1e2e] rounded-2xl border shadow-sm p-5 relative ${
      isRecommended ? 'border-[#0abfb8] shadow-[#0abfb8]/10 shadow-md' : 'border-white/10'
    }`}>
      {isRecommended && (
        <div className="absolute -top-3 left-5 flex items-center gap-1 bg-[#0abfb8] text-[#07111d] text-[10px] font-bold px-2.5 py-1 rounded-full">
          <Star className="w-2.5 h-2.5" /> AI Pick
        </div>
      )}
      <h3 className="font-bold text-white text-sm mb-1">{scenario._label}</h3>
      <p className="text-xs text-white/40 mb-3">Loan: SAR {fmt(scenario.amount)}</p>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-white/40">Monthly Payment</span>
          <span className="font-semibold text-white">SAR {fmt(mp)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/40">Remaining Salary</span>
          <span className={`font-semibold ${mcf >= 0 ? 'text-green-400' : 'text-red-400'}`}>SAR {fmt(mcf)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/40">DTI Ratio</span>
          <span className="font-semibold text-white">{pct(dti)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/40">Risk Level</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${risk.cls}`}>{risk.label}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/40">Financial Score</span>
          <span className="font-semibold text-white">{Math.round(score)}/100</span>
        </div>
      </div>
    </div>
  );
}

export default function ScenarioComparison({ simResult, simFormData, userProfile, cashflow, onBack }) {
  const allScenarios = simResult?.result?.ranked_scenarios ?? [];

  const labeledScenarios = useMemo(() => {
    if (!allScenarios.length) return [];
    const { buyNowLoan, waitOneYearLoan, thirtyPctLoan } = simFormData?.scenarios ?? {};
    const LABELS = [
      { amount: buyNowLoan,      label: 'Buy the House Now' },
      { amount: waitOneYearLoan, label: 'Wait One Year' },
      { amount: thirtyPctLoan,   label: 'Increase Down Payment to 30%' },
    ];
    const used = new Set();
    return LABELS.map(({ amount, label }) => {
      const match = allScenarios
        .filter(s => !used.has(s.scenario_id))
        .reduce((best, s) =>
          Math.abs((s.amount ?? 0) - amount) < Math.abs((best.amount ?? 0) - amount) ? s : best,
          allScenarios.find(s => !used.has(s.scenario_id)) ?? allScenarios[0]);
      used.add(match?.scenario_id);
      return match ? { ...match, _label: label } : null;
    }).filter(Boolean);
  }, [allScenarios, simFormData]);

  const monthlyInc = cashflow.income || (Number(userProfile.income) / 12) || 1;
  const bestId     = allScenarios[0]?.scenario_id;

  const barData = labeledScenarios.map(s => ({
    name: s._label.replace('Increase Down Payment to ', '+DP '),
    'Financial Stability': Math.round(s.stability_score ?? 0),
    'Savings Growth':      Math.max(0, Math.round(s.monthly_cash_flow ?? 0)),
  }));

  const metricsRows = [
    { label: 'Monthly Payment (SAR)',  key: s => fmt(s.monthly_payment) },
    { label: 'Monthly Cash Flow (SAR)', key: s => fmt(s.monthly_cash_flow) },
    { label: 'Total Interest (SAR)',   key: s => fmt(s.total_interest_cost) },
    { label: 'Risk Level',             key: s => rs(s.risk_level).label },
    { label: 'Stability Score',        key: s => `${(s.stability_score ?? 0).toFixed(1)}` },
    { label: 'Financial Score',        key: s => `${Math.round(s.scenario_score ?? 0)}/100` },
  ];

  if (!labeledScenarios.length) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#07111d]">
        <p className="text-white/40">No comparison data available.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#07111d] p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">

        {onBack && (
          <button onClick={onBack} className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
            Back to results
          </button>
        )}

        <div>
          <h1 className="text-2xl font-bold text-white">Scenario Comparison</h1>
          <p className="text-white/40 text-sm mt-0.5">Three purchase strategies modelled side-by-side</p>
        </div>

        {/* 3 cards */}
        <div className="grid grid-cols-3 gap-5">
          {labeledScenarios.map(s => (
            <ScenarioCard key={s.scenario_id} scenario={s} isRecommended={s.scenario_id === bestId} monthlyInc={monthlyInc} />
          ))}
        </div>

        {/* Metrics table */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8">
            <h3 className="font-semibold text-white text-sm">Key Metrics Comparison</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-white/3">
                  <th className="text-left px-5 py-3 text-white/40 font-semibold uppercase tracking-wide">Metric</th>
                  {labeledScenarios.map(s => (
                    <th key={s.scenario_id} className="text-right px-5 py-3 text-white/70 font-semibold">
                      {s._label}
                      {s.scenario_id === bestId && <span className="ml-1 text-[#0abfb8]">★</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metricsRows.map(({ label, key }) => (
                  <tr key={label} className="border-t border-white/5 hover:bg-white/3 transition">
                    <td className="px-5 py-3 text-white/40">{label}</td>
                    {labeledScenarios.map(s => (
                      <td key={s.scenario_id} className="px-5 py-3 text-right font-semibold text-white">{key(s)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bar charts */}
        {barData.length > 0 && (
          <div className="grid grid-cols-2 gap-5">
            {['Financial Stability', 'Savings Growth'].map(metric => (
              <div key={metric} className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
                <h3 className="font-semibold text-white text-sm mb-4">Scenario Impact: {metric}</h3>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={barData} margin={{ top: 4, right: 4, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#ffffff50' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#0d1e2e', color: '#fff' }} />
                    <Bar dataKey={metric} radius={[6, 6, 0, 0]}>
                      {barData.map((_, i) => (
                        <Cell key={i} fill={i === 0 ? '#0abfb8' : i === 1 ? '#3b82f6' : '#8b5cf6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>
        )}

        {/* AI Recommendation */}
        <div className="bg-[#0abfb8]/10 border border-[#0abfb8]/20 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-[#0abfb8]/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-[#0abfb8]" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0abfb8] uppercase tracking-wide mb-1">AI Recommendation</p>
              <p className="text-sm text-white/80 leading-relaxed">
                {buildRecommendation(labeledScenarios, simFormData)}
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
