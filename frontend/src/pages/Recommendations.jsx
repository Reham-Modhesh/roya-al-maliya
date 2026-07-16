import React from 'react';
import { CheckCircle2, AlertCircle, TrendingUp, Shield, DollarSign, BookOpen } from 'lucide-react';

// ── Rule-based recommendation engine ──────────────────────────────────────────
function buildRecommendations(healthScore, creditClass, cashflow, liabilities, userProfile) {
  const recs = [];
  const monthlyIncome = cashflow.income || (Number(userProfile.income) / 12) || 1;
  const dti = monthlyIncome > 0 ? (liabilities.monthlyPayment / monthlyIncome) : 0;
  const savingsRate = monthlyIncome > 0 ? (cashflow.net / monthlyIncome) : 0;

  // 1. Emergency fund
  const emergencyCushion = Number(userProfile.savings) || 0;
  if (emergencyCushion < monthlyIncome * 3) {
    recs.push({
      icon: Shield,
      color: '#ef4444',
      title: 'Build a 3-month emergency fund',
      body: `Your current savings cover less than 3 months of income. Aim for SAR ${Math.round(monthlyIncome * 3).toLocaleString()} as a safety buffer before making major purchases.`,
      priority: 'High',
    });
  } else {
    recs.push({
      icon: Shield,
      color: '#10b981',
      title: 'Maintain your emergency fund',
      body: `Great — you have at least 3 months of income saved. Keep it topped up and consider moving it to a high-yield account to earn passive returns.`,
      priority: 'Low',
    });
  }

  // 2. Debt management
  if (dti > 0.35) {
    recs.push({
      icon: AlertCircle,
      color: '#f59e0b',
      title: 'Reduce your debt-to-income ratio',
      body: `Your monthly debt payments are ${(dti * 100).toFixed(0)}% of income — above the 35% safe threshold. Focus on paying down high-interest debt before taking on new obligations.`,
      priority: 'High',
    });
  } else if (dti > 0) {
    recs.push({
      icon: CheckCircle2,
      color: '#2a9d8f',
      title: 'Your debt load is manageable',
      body: `Your debt-to-income ratio of ${(dti * 100).toFixed(0)}% is within the safe range. Continue making regular payments to improve your credit bracket over time.`,
      priority: 'Medium',
    });
  }

  // 3. Savings rate
  if (savingsRate < 0.10) {
    recs.push({
      icon: DollarSign,
      color: '#8b5cf6',
      title: 'Increase your monthly savings rate',
      body: `You're saving less than 10% of income. Try the 50/30/20 rule — 50% needs, 30% wants, 20% savings — to build long-term financial resilience.`,
      priority: 'High',
    });
  } else {
    recs.push({
      icon: TrendingUp,
      color: '#3b82f6',
      title: 'Consider investment opportunities',
      body: `You're saving ${(savingsRate * 100).toFixed(0)}% of income monthly. Explore diversified investments to grow your wealth beyond a savings account.`,
      priority: 'Medium',
    });
  }

  // 4. Credit score / financial education
  if (creditClass === 'Low' || healthScore < 55) {
    recs.push({
      icon: BookOpen,
      color: '#f59e0b',
      title: 'Improve your financial health score',
      body: `Your financial health score of ${healthScore}/100 signals elevated risk. Review your spending patterns, pay bills on time, and reduce open credit utilization to improve your position.`,
      priority: 'High',
    });
  } else {
    recs.push({
      icon: TrendingUp,
      color: '#10b981',
      title: 'Explore retirement or investment products',
      body: `With a healthy financial score of ${healthScore}/100, you're well-positioned to explore long-term investment vehicles — mutual funds, REITs, or pension contributions.`,
      priority: 'Low',
    });
  }

  return recs.slice(0, 4);
}

// ── Robot SVG illustration ─────────────────────────────────────────────────────
function RobotIllustration() {
  return (
    <svg viewBox="0 0 180 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Body */}
      <rect x="40" y="90" width="100" height="90" rx="16" fill="#1a4a56" />
      {/* Head */}
      <rect x="50" y="30" width="80" height="65" rx="14" fill="#2a9d8f" />
      {/* Antenna */}
      <line x1="90" y1="30" x2="90" y2="12" stroke="#1a4a56" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="90" cy="9" r="5" fill="#2a9d8f" />
      {/* Eyes */}
      <rect x="62" y="50" width="22" height="14" rx="7" fill="white" />
      <rect x="96" y="50" width="22" height="14" rx="7" fill="white" />
      <circle cx="73" cy="57" r="5" fill="#1a4a56" />
      <circle cx="107" cy="57" r="5" fill="#1a4a56" />
      <circle cx="75" cy="55" r="2" fill="white" />
      <circle cx="109" cy="55" r="2" fill="white" />
      {/* Mouth */}
      <rect x="68" y="76" width="44" height="8" rx="4" fill="white" opacity="0.3" />
      {/* Screen / chest panel */}
      <rect x="55" y="105" width="70" height="45" rx="10" fill="#163d47" />
      <line x1="68" y1="118" x2="122" y2="118" stroke="#2a9d8f" strokeWidth="2" strokeLinecap="round"/>
      <line x1="68" y1="128" x2="108" y2="128" stroke="#2a9d8f" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
      <line x1="68" y1="138" x2="115" y2="138" stroke="#2a9d8f" strokeWidth="2" strokeLinecap="round" opacity="0.4"/>
      {/* Arms */}
      <rect x="14" y="95" width="26" height="55" rx="12" fill="#2a9d8f" />
      <rect x="140" y="95" width="26" height="55" rx="12" fill="#2a9d8f" />
      {/* Legs */}
      <rect x="54" y="175" width="30" height="38" rx="10" fill="#1a4a56" />
      <rect x="96" y="175" width="30" height="38" rx="10" fill="#1a4a56" />
      {/* Feet */}
      <rect x="48" y="206" width="42" height="12" rx="6" fill="#2a9d8f" />
      <rect x="90" y="206" width="42" height="12" rx="6" fill="#2a9d8f" />
    </svg>
  );
}

const PRIORITY_STYLE = {
  High:   'bg-red-50 text-red-500 border-red-200',
  Medium: 'bg-yellow-50 text-yellow-600 border-yellow-200',
  Low:    'bg-green-50 text-green-600 border-green-200',
};

export default function Recommendations({ userProfile, healthScore, creditClass, cashflow, liabilities }) {
  const recs = buildRecommendations(healthScore, creditClass, cashflow, liabilities, userProfile);

  return (
    <div className="flex-1 bg-[#f6f8fa] p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Smart Recommendations</h1>
          <p className="text-gray-400 text-sm mt-1">AI-powered insights based on your financial profile</p>
        </div>

        <div className="grid grid-cols-5 gap-8 items-start">
          {/* Robot illustration */}
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center">
            <div className="w-40 h-48 mb-4">
              <RobotIllustration />
            </div>
            <p className="text-center text-sm font-semibold text-gray-700">Your AI Financial Advisor</p>
            <p className="text-center text-xs text-gray-400 mt-1">Personalized guidance for your situation</p>
            <div className="mt-4 px-4 py-2 rounded-full bg-teal-50 border border-teal-100 text-xs font-bold text-[#2a9d8f]">
              Health Score: {healthScore}/100
            </div>
          </div>

          {/* Recommendations list */}
          <div className="col-span-3 space-y-4">
            {recs.map((rec, i) => {
              const Icon = rec.icon;
              return (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                         style={{ backgroundColor: rec.color + '15' }}>
                      <Icon className="w-5 h-5" style={{ color: rec.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-800 text-sm">{rec.title}</h3>
                        <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${PRIORITY_STYLE[rec.priority]}`}>
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">{rec.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
