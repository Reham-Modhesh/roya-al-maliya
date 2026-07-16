import React from 'react';
import { Clock, Eye, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const RISK_STYLE = {
  Low:    'bg-green-500/15 text-green-400 border-green-500/30',
  Medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  High:   'bg-red-500/15 text-red-400 border-red-500/30',
};

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return '—';
  }
}

export default function SimulationHistory({ simHistory, onShowResult }) {
  const { t } = useLanguage();
  return (
    <div className="flex-1 bg-[#07111d] p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">{t('hist_title')}</h1>
          <p className="text-white/40 text-sm mt-1">{t('hist_subtitle')}</p>
        </div>

        {/* Table */}
        <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 px-6 py-4 border-b border-white/8 text-xs font-semibold text-white/40 uppercase tracking-wide">
            <span>{t('hist_type')}</span>
            <span>{t('hist_risk')}</span>
            <span>{t('hist_time')}</span>
            <span>{t('hist_action')}</span>
          </div>

          {/* Rows */}
          {simHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
                <Clock className="w-5 h-5 text-white/25" />
              </div>
              <p className="text-white/40 text-sm font-medium">{t('hist_empty')}</p>
              <p className="text-white/25 text-xs mt-1">{t('hist_empty2')}</p>
            </div>
          ) : (
            simHistory.map((item, i) => (
              <div
                key={item.id}
                className={`grid grid-cols-[2fr_1fr_1fr_auto] gap-4 items-center px-6 py-4 ${
                  i < simHistory.length - 1 ? 'border-b border-white/8' : ''
                } hover:bg-white/3 transition`}
              >
                {/* Type */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#0abfb8]/15 rounded-xl flex items-center justify-center">
                    <AlertCircle className="w-4 h-4 text-[#0abfb8]" />
                  </div>
                  <span className="text-sm font-medium text-white">
                    {t(`sim_type_${item.type}`) || item.type}
                  </span>
                </div>

                {/* Risk */}
                <div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    RISK_STYLE[item.riskLevel] || RISK_STYLE.Medium
                  }`}>
                    {t(`hist_risk_${item.riskLevel}`) || item.riskLevel}
                  </span>
                </div>

                {/* Date */}
                <span className="text-sm text-white/40">{formatDate(item.date)}</span>

                {/* Action */}
                <button
                  onClick={() => onShowResult(item)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0abfb8] text-[#07111d] text-xs font-semibold hover:bg-[#08aaa4] transition cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  {t('hist_show')}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
