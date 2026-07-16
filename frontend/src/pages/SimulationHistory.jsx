import React from 'react';
import { Clock, Eye, AlertCircle } from 'lucide-react';

const RISK_STYLE = {
  Low:    'bg-green-50  text-green-600  border-green-200',
  Medium: 'bg-yellow-50 text-yellow-600 border-yellow-200',
  High:   'bg-red-50    text-red-600    border-red-200',
};

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return '—';
  }
}

export default function SimulationHistory({ simHistory, onShowResult }) {
  return (
    <div className="flex-1 bg-[#f6f8fa] p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Simulation History</h1>
          <p className="text-gray-400 text-sm mt-1">Review and reload your previous financial simulations</p>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 px-6 py-4 border-b border-gray-50 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <span>Type of simulation</span>
            <span>Risk level</span>
            <span>Time</span>
            <span>Action</span>
          </div>

          {/* Rows */}
          {simHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
                <Clock className="w-5 h-5 text-gray-300" />
              </div>
              <p className="text-gray-400 text-sm font-medium">No simulations yet</p>
              <p className="text-gray-300 text-xs mt-1">Run a simulation to see it here</p>
            </div>
          ) : (
            simHistory.map((item, i) => (
              <div
                key={item.id}
                className={`grid grid-cols-[2fr_1fr_1fr_auto] gap-4 items-center px-6 py-4 ${
                  i < simHistory.length - 1 ? 'border-b border-gray-50' : ''
                } hover:bg-gray-50/50 transition`}
              >
                {/* Type */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-teal-50 rounded-xl flex items-center justify-center">
                    <AlertCircle className="w-4 h-4 text-[#2a9d8f]" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{item.type}</span>
                </div>

                {/* Risk */}
                <div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    RISK_STYLE[item.riskLevel] || RISK_STYLE.Medium
                  }`}>
                    {item.riskLevel}
                  </span>
                </div>

                {/* Date */}
                <span className="text-sm text-gray-400">{formatDate(item.date)}</span>

                {/* Action */}
                <button
                  onClick={() => onShowResult(item)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a9d8f] text-white text-xs font-medium hover:bg-[#238a7d] transition cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  Show Result
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
