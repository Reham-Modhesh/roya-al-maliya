import React from 'react';
import { ChevronLeft, CheckCircle, TrendingUp, Star, Percent } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

function fmt(n) {
  return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function ScoreRing({ score }) {
  const pct   = Math.min(100, Math.max(0, score));
  const color = pct >= 70 ? '#0abfb8' : pct >= 40 ? '#f59e0b' : '#ef4444';
  const r = 44, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="108" height="108" className="-rotate-90">
      <circle cx="54" cy="54" r={r} fill="none" stroke="#ffffff15" strokeWidth="9" />
      <circle cx="54" cy="54" r={r} fill="none" stroke={color} strokeWidth="9"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray .5s' }} />
      <text x="54" y="54" textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 18, fontWeight: 700, fill: color,
          transform: 'rotate(90deg)', transformOrigin: '54px 54px' }}>
        {Math.round(pct)}
      </text>
    </svg>
  );
}

export default function InvestmentResults({ invResult, invFormData, onBack }) {
  const { t } = useLanguage();

  if (!invResult) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#07111d]">
        <p className="text-white/40">{t('res_no_data')}</p>
      </div>
    );
  }

  const score    = invResult.suitability_score ?? 0;
  const profile  = invResult.risk_profile ?? '—';
  const monthly  = invResult.recommended_monthly_investment ?? 0;
  const rate     = invResult.investment_rate ?? 0;
  const alloc    = invResult.asset_allocation ?? {};
  const rec      = invResult.recommendation ?? '';

  const profileColor =
    profile === 'Conservative' ? '#0abfb8'
    : profile === 'Moderate'  ? '#f59e0b'
    : '#ef4444';

  const allocEntries = Object.entries(alloc);

  return (
    <div className="flex-1 bg-[#07111d] p-8 overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Back */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          {t('res_back')}
        </button>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{t('inv_title')}</h1>
            {invFormData && (
              <p className="text-white/40 text-sm mt-0.5">
                SAR {fmt(invFormData.monthlyAmount)}/mo · {invFormData.horizonYears} {t('res_years')} · {invFormData.riskTolerance}
              </p>
            )}
          </div>
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold border"
            style={{ backgroundColor: profileColor + '20', color: profileColor,
              borderColor: profileColor + '50' }}
          >
            {profile} {t('inv_profile')}
          </span>
        </div>

        {/* Score hero card */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 flex items-center gap-8">
          <ScoreRing score={score} />
          <div className="flex-1">
            <p className="text-xs text-white/40 mb-1">{t('inv_score_label')}</p>
            <p className="text-3xl font-bold text-white">
              {Math.round(score)}<span className="text-base font-normal text-white/40">/100</span>
            </p>
          </div>
          <div className="text-right border-l border-white/10 pl-8">
            <p className="text-xs text-white/40 mb-1">{t('inv_recommended')}</p>
            <p className="text-2xl font-bold text-[#0abfb8]">SAR {fmt(monthly)}</p>
            <p className="text-xs text-white/40 mt-1">{t('res_monthly_payment')}</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { icon: Star,      iconColor: '#0abfb8', label: t('inv_score_label'),   value: `${Math.round(score)}/100` },
            { icon: TrendingUp,iconColor: '#3b82f6', label: t('inv_recommended'),   value: `SAR ${fmt(monthly)}` },
            { icon: Percent,   iconColor: '#f59e0b', label: t('old_inv_rate'),       value: `${(rate * 100).toFixed(0)}%` },
          ].map(({ icon: Icon, iconColor, label, value }) => (
            <div key={label} className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: iconColor + '20' }}>
                  <Icon className="w-4 h-4" style={{ color: iconColor }} />
                </div>
                <span className="text-xs font-semibold text-white/40 uppercase tracking-wide">{label}</span>
              </div>
              <p className="text-xl font-bold text-white">{value}</p>
            </div>
          ))}
        </div>

        {/* Asset allocation */}
        {allocEntries.length > 0 && (
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6">
            <h3 className="text-sm font-semibold text-white mb-5">{t('inv_allocation')}</h3>
            <div className="space-y-4">
              {allocEntries.map(([asset, pct]) => {
                // allocation values may be decimals (0.4) or whole numbers (40)
                const pctDisplay = pct <= 1 ? Math.round(pct * 100) : Math.round(pct);
                return (
                  <div key={asset}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-white/60 capitalize">{asset.replaceAll('_', ' ')}</span>
                      <span className="font-semibold text-white">{pctDisplay}%</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0abfb8] rounded-full"
                        style={{ width: `${pctDisplay}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* AI Recommendation */}
        {rec && (
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6">
            <div className="flex gap-3">
              <CheckCircle className="w-5 h-5 text-[#0abfb8] flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-white mb-2">{t('inv_ai_rec')}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{rec}</p>
              </div>
            </div>
          </div>
        )}

        {/* Input summary */}
        {invFormData && (
          <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6">
            <h3 className="text-sm font-semibold text-white mb-4">{t('res_summary_title')}</h3>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3">
              {[
                { label: t('inv_amount_label'),  value: `SAR ${fmt(invFormData.monthlyAmount)}` },
                { label: t('inv_horizon_label'), value: `${invFormData.horizonYears} ${t('res_years')}` },
                { label: t('inv_risk_label'),    value: invFormData.riskTolerance },
                { label: t('old_inv_rate'),      value: `${(rate * 100).toFixed(0)}%` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between border-b border-white/8 pb-2">
                  <span className="text-xs text-white/40">{label}</span>
                  <span className="text-xs font-semibold text-white capitalize">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
