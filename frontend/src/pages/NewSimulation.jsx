import React, { useState } from 'react';
import { Music, CreditCard, Car, Home, TrendingUp, BookOpen, MoreHorizontal, ChevronRight } from 'lucide-react';

const SIM_TYPES = [
  { id: 'Entertainment', label: 'Entertainment',     icon: Music,      color: '#8b5cf6', bg: '#8b5cf615', desc: 'Budget for events & subscriptions' },
  { id: 'Loan',          label: 'Loan',              icon: CreditCard, color: '#3b82f6', bg: '#3b82f615', desc: 'Simulate personal or business loan impact' },
  { id: 'CarPurchase',   label: 'Car Purchase',      icon: Car,        color: '#f59e0b', bg: '#f59e0b15', desc: 'Analyze car financing & monthly payments' },
  { id: 'HomePurchase',  label: 'Home Purchase',     icon: Home,       color: '#0abfb8', bg: '#0abfb815', desc: 'Plan your home purchase & mortgage' },
  { id: 'Investment',    label: 'Investment',        icon: TrendingUp, color: '#10b981', bg: '#10b98115', desc: 'Project portfolio growth & returns' },
  { id: 'Education',     label: 'Education',         icon: BookOpen,   color: '#ef4444', bg: '#ef444415', desc: 'Budget for tuition & education costs' },
];

export default function NewSimulation({
  onSelectHomePurchase,
  onSelectLoan,
  onSelectCarPurchase,
  onSelectInvestment,
  onSelectEducation,
  onSelectEntertainment,
}) {
  const [toast, setToast] = useState('');

  const HANDLERS = {
    HomePurchase:  onSelectHomePurchase,
    Loan:          onSelectLoan,
    CarPurchase:   onSelectCarPurchase,
    Investment:    onSelectInvestment,
    Education:     onSelectEducation,
    Entertainment: onSelectEntertainment,
  };

  const handleSelect = (id) => {
    const handler = HANDLERS[id];
    if (handler) { handler(); }
    else { setToast('This simulation type is coming soon!'); setTimeout(() => setToast(''), 3000); }
  };

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-[#0abfb8] text-[#07111d] font-semibold text-sm px-5 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">New Simulation</h1>
          <p className="text-white/40 text-sm mt-1">Select a simulation type to model your financial scenario</p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-3 gap-5">
          {SIM_TYPES.map(({ id, label, icon: Icon, color, bg, desc }) => (
            <button
              key={id}
              onClick={() => handleSelect(id)}
              className="bg-[#0d1e2e] rounded-2xl border border-white/10 shadow-sm p-6 text-left hover:border-white/20 hover:bg-[#0d2535] transition-all duration-200 group relative cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: bg }}>
                <Icon className="w-6 h-6" style={{ color }} />
              </div>
              <h3 className="font-semibold text-white mb-1 flex items-center justify-between">
                {label}
                <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/50 transition" />
              </h3>
              <p className="text-xs text-white/40 leading-relaxed">{desc}</p>
              {id === 'HomePurchase' && (
                <span className="inline-block mt-3 text-[10px] font-bold uppercase tracking-wider text-[#0abfb8] bg-[#0abfb8]/10 px-2.5 py-1 rounded-full border border-[#0abfb8]/20">
                  Available Now
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Other types */}
        <div className="mt-6">
          <button className="flex items-center gap-2 text-sm text-white/30 hover:text-white/60 transition cursor-pointer">
            <MoreHorizontal className="w-4 h-4" />
            Other Types
          </button>
        </div>
      </div>
    </div>
  );
}
