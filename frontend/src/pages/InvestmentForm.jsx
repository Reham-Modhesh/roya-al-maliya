import React, { useState } from 'react';
import { ArrowLeft, Loader2, TrendingUp, CheckCircle } from 'lucide-react';
import { apiService } from '../services/api';

const HORIZONS = [
  { label: '3 years',  years: 3  },
  { label: '5 years',  years: 5  },
  { label: '10 years', years: 10 },
  { label: '15 years', years: 15 },
  { label: '20 years', years: 20 },
];

const RISK_OPTS = [
  { value: 'conservative', label: 'Conservative', desc: 'Capital preservation, low volatility' },
  { value: 'moderate',     label: 'Moderate',     desc: 'Balanced growth and stability'       },
  { value: 'aggressive',   label: 'Aggressive',   desc: 'High growth, accepts market swings'  },
];

const CREDIT_MAP = { High: 780, Average: 710, Low: 610 };

function ScoreRing({ score }) {
  const pct   = Math.min(100, Math.max(0, score));
  const color = pct >= 70 ? '#0abfb8' : pct >= 40 ? '#f59e0b' : '#ef4444';
  const r = 36, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="90" height="90" className="-rotate-90">
      <circle cx="45" cy="45" r={r} fill="none" stroke="#ffffff15" strokeWidth="8" />
      <circle cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray .5s' }} />
      <text x="45" y="45" textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 16, fontWeight: 700, fill: color, transform: 'rotate(90deg)', transformOrigin: '45px 45px' }}>
        {Math.round(pct)}
      </text>
    </svg>
  );
}

const inputCls  = 'w-full border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white bg-white/5 focus:outline-none focus:border-[#0abfb8]/50 placeholder-white/20 transition';
const labelCls  = 'block text-xs font-semibold text-white/50 mb-1.5';

export default function InvestmentForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const monthlyIncome   = cashflow.income  || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;
  const age             = Number(userProfile.age) || 30;
  const fhs             = typeof healthScore === 'number' ? healthScore : parseFloat(healthScore) || 0;
  const suggestedMonthly = Math.round(monthlyIncome * 0.20);

  const [form, setForm]       = useState({ monthlyAmount: suggestedMonthly.toString(), horizon: 10, riskTolerance: 'moderate' });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [result,  setResult]  = useState(null);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    const amount = parseFloat(form.monthlyAmount);
    if (!amount || amount <= 0) { setError('Please enter a monthly investment amount.'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await apiService.analyzeInvestment({
        monthly_income:         monthlyIncome,
        monthly_expenses:       monthlyExpenses,
        current_savings:        savings,
        current_debt:           Number(userProfile.debt) || 0,
        monthly_debt_payments:  liabilities.monthlyPayment || 0,
        credit_score:           CREDIT_MAP[creditClass] || 680,
        age, financial_health_score: fhs,
      });
      const r = res.result || res;
      setResult(r);
      onSimulationComplete && onSimulationComplete({ result: r, status: 'success' }, {
        type: 'Investment', monthlyAmount: amount,
        horizonYears: form.horizon, riskTolerance: form.riskTolerance,
      });
    } catch (err) {
      setError('Analysis failed: ' + (err.message || 'Please try again.'));
    } finally { setLoading(false); }
  };

  const riskColor = result
    ? (result.risk_profile === 'Conservative' ? '#0abfb8' : result.risk_profile === 'Moderate' ? '#f59e0b' : '#ef4444')
    : '#0abfb8';
  const alloc = result?.asset_allocation || {};
  const allocEntries = Object.entries(alloc);

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-2xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-white/40 hover:text-white mb-6 text-sm cursor-pointer transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">Investment Analysis</h1>
          <p className="text-white/40 text-sm mt-1">Discover how much you can safely invest and what your best strategy is</p>
        </div>

        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 space-y-5 mb-5">
          <div>
            <label className={labelCls}>Monthly Investment Amount (SAR)</label>
            <input type="number" placeholder={suggestedMonthly.toString()} value={form.monthlyAmount}
              onChange={e => set('monthlyAmount', e.target.value)} className={inputCls} />
            <p className="text-xs text-white/30 mt-1">Suggested: SAR {suggestedMonthly.toLocaleString()} / mo (20% of income)</p>
          </div>

          <div>
            <label className={labelCls}>Investment Horizon</label>
            <div className="flex gap-2 flex-wrap">
              {HORIZONS.map(h => (
                <button key={h.years} onClick={() => set('horizon', h.years)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    form.horizon === h.years
                      ? 'bg-[#0abfb8] text-[#07111d]'
                      : 'bg-white/5 text-white/50 hover:bg-white/10 border border-white/10'
                  }`}>
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Risk Tolerance</label>
            <div className="space-y-2">
              {RISK_OPTS.map(opt => (
                <button key={opt.value} onClick={() => set('riskTolerance', opt.value)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition cursor-pointer ${
                    form.riskTolerance === opt.value
                      ? 'border-[#0abfb8] bg-[#0abfb8]/10'
                      : 'border-white/10 hover:border-white/20 hover:bg-white/5'
                  }`}>
                  <span className="text-sm font-semibold text-white block">{opt.label}</span>
                  <span className="text-xs text-white/40">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-[#0abfb8] text-[#07111d] rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#08aaa4] transition cursor-pointer disabled:opacity-50">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Analysing…</> : <><TrendingUp className="w-4 h-4" />Analyse Investment Capacity</>}
          </button>
        </div>

        {/* Inline Results */}
        {result && (
          <div className="space-y-4">
            <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 flex items-center gap-6">
              <ScoreRing score={result.suitability_score} />
              <div>
                <p className="text-xs text-white/40 mb-1">Investment Suitability Score</p>
                <p className="text-2xl font-bold text-white">{Math.round(result.suitability_score)}<span className="text-sm font-normal text-white/40">/100</span></p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: riskColor + '20', color: riskColor }}>
                  {result.risk_profile} Profile
                </span>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-white/40 mb-1">Recommended Monthly</p>
                <p className="text-xl font-bold text-[#0abfb8]">SAR {Math.round(result.recommended_monthly_investment || 0).toLocaleString()}</p>
              </div>
            </div>

            {allocEntries.length > 0 && (
              <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6">
                <h3 className="text-sm font-semibold text-white mb-4">Suggested Asset Allocation</h3>
                <div className="space-y-3">
                  {allocEntries.map(([asset, pct]) => (
                    <div key={asset}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-white/60">{asset}</span>
                        <span className="font-semibold text-white">{Math.round(pct * 100)}%</span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0abfb8] rounded-full" style={{ width: `${pct * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.recommendation && (
              <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6">
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-[#0abfb8] flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-2">AI Recommendation</h3>
                    <p className="text-sm text-white/50 leading-relaxed">{result.recommendation}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
