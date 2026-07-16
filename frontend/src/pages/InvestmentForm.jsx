import React, { useState } from 'react';
import { ArrowLeft, Loader2, TrendingUp, ShieldCheck, AlertTriangle, CheckCircle } from 'lucide-react';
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
  const pct = Math.min(100, Math.max(0, score));
  const color = pct >= 70 ? '#2a9d8f' : pct >= 40 ? '#f59e0b' : '#ef4444';
  const r = 36, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="90" height="90" className="-rotate-90">
      <circle cx="45" cy="45" r={r} fill="none" stroke="#f0f0f0" strokeWidth="8" />
      <circle cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray .5s' }} />
      <text x="45" y="45" textAnchor="middle" dominantBaseline="middle"
        className="rotate-90" style={{ fontSize: 16, fontWeight: 700, fill: color, transform: 'rotate(90deg)', transformOrigin: '45px 45px' }}>
        {Math.round(pct)}
      </text>
    </svg>
  );
}

export default function InvestmentForm({ userProfile, cashflow, liabilities, healthScore, creditClass, onSimulationComplete, onBack }) {
  const monthlyIncome   = cashflow.income  || (Number(userProfile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const savings         = Number(userProfile.savings) || 0;
  const age             = Number(userProfile.age) || 30;
  const fhs             = typeof healthScore === 'number' ? healthScore : parseFloat(healthScore) || 0;

  // Suggest 20% of income as starting point
  const suggestedMonthly = Math.round(monthlyIncome * 0.20);

  const [form, setForm]     = useState({ monthlyAmount: suggestedMonthly.toString(), horizon: 10, riskTolerance: 'moderate' });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [result, setResult] = useState(null);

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
        age,
        financial_health_score: fhs,
      });
      const r = res.result || res;
      setResult(r);
      // Save to simulation history
      onSimulationComplete && onSimulationComplete({ result: r, status: 'success' }, {
        type: 'Investment', monthlyAmount: amount,
        horizonYears: form.horizon, riskTolerance: form.riskTolerance,
      });
    } catch (err) {
      setError('Analysis failed: ' + (err.message || 'Please try again.'));
    } finally { setLoading(false); }
  };

  const riskColor = result ? (result.risk_profile === 'Conservative' ? '#2a9d8f' : result.risk_profile === 'Moderate' ? '#f59e0b' : '#ef4444') : '#2a9d8f';

  const alloc = result?.asset_allocation || {};
  const allocEntries = Object.entries(alloc);

  return (
    <div className="flex-1 bg-[#f6f8fa] p-8">
      <div className="max-w-2xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 mb-6 text-sm cursor-pointer transition">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-gray-800">Investment Analysis</h1>
          <p className="text-gray-400 text-sm mt-1">Discover how much you can safely invest and what your best strategy is</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5 mb-5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Monthly Investment Amount (SAR)</label>
            <input type="number" placeholder={suggestedMonthly.toString()} value={form.monthlyAmount}
              onChange={e => set('monthlyAmount', e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#2a9d8f]" />
            <p className="text-xs text-gray-400 mt-1">Suggested: SAR {suggestedMonthly.toLocaleString()} / mo (20% of income)</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2">Investment Horizon</label>
            <div className="flex gap-2 flex-wrap">
              {HORIZONS.map(h => (
                <button key={h.years} onClick={() => set('horizon', h.years)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${form.horizon === h.years ? 'bg-[#1a4a56] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2">Risk Tolerance</label>
            <div className="space-y-2">
              {RISK_OPTS.map(opt => (
                <button key={opt.value} onClick={() => set('riskTolerance', opt.value)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition cursor-pointer ${form.riskTolerance === opt.value ? 'border-[#2a9d8f] bg-teal-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <span className="text-sm font-semibold text-gray-800 block">{opt.label}</span>
                  <span className="text-xs text-gray-400">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-[#1a4a56] text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#2a9d8f] transition cursor-pointer disabled:opacity-50">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Analysing…</> : <><TrendingUp className="w-4 h-4" />Analyse Investment Capacity</>}
          </button>
        </div>

        {/* Inline Results */}
        {result && (
          <div className="space-y-4">
            {/* Score + risk */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-6">
              <ScoreRing score={result.suitability_score} />
              <div>
                <p className="text-xs text-gray-400 mb-1">Investment Suitability Score</p>
                <p className="text-2xl font-bold text-gray-800">{Math.round(result.suitability_score)}<span className="text-sm font-normal text-gray-400">/100</span></p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: riskColor + '20', color: riskColor }}>
                  {result.risk_profile} Profile
                </span>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-gray-400 mb-1">Recommended Monthly</p>
                <p className="text-xl font-bold text-[#1a4a56]">SAR {Math.round(result.recommended_monthly_investment || 0).toLocaleString()}</p>
              </div>
            </div>

            {/* Asset allocation */}
            {allocEntries.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">Suggested Asset Allocation</h3>
                <div className="space-y-3">
                  {allocEntries.map(([asset, pct]) => (
                    <div key={asset}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600">{asset}</span>
                        <span className="font-semibold text-gray-800">{Math.round(pct * 100)}%</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#2a9d8f] rounded-full" style={{ width: `${pct * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendation */}
            {result.recommendation && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-[#2a9d8f] flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">AI Recommendation</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">{result.recommendation}</p>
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
