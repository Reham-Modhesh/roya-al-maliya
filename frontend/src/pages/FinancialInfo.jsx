import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Edit3, Check, X, DollarSign, Home, CreditCard, Calendar, ShoppingBag, Target } from 'lucide-react';
import { apiService } from '../services/api';

const SECTION_ICONS = {
  'Monthly Income':       DollarSign,
  'Housing & Rent':       Home,
  'Loans & Debts':        CreditCard,
  'Monthly Commitments':  Calendar,
  'Monthly Expenses':     ShoppingBag,
  'Financial Goals':      Target,
};

const CITIES = ['Riyadh', 'Jeddah', 'Dammam', 'Mecca', 'Medina', 'Khobar', 'Tabuk', 'Abha', 'Hail', 'Najran', 'Other'];
const EDUCATIONS = ["High School", "Diploma", "Bachelor's", "Master's", "PhD", "Other"];

function Section({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = SECTION_ICONS[title] || DollarSign;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-teal-50 rounded-xl flex items-center justify-center">
            <Icon className="w-4 h-4 text-[#2a9d8f]" />
          </div>
          <span className="font-semibold text-gray-800 text-sm">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {open && (
        <div className="px-6 pb-5 border-t border-gray-50">
          <div className="pt-4 space-y-3">{children}</div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, unit = 'SAR', suffix = '' }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium">{label}</span>
      <span className="text-sm font-semibold text-gray-700">
        {unit && <span className="text-gray-400 font-normal mr-1">{unit}</span>}
        {typeof value === 'number' ? value.toLocaleString() : value}
        {suffix && <span className="text-gray-400 font-normal ml-1">{suffix}</span>}
      </span>
    </div>
  );
}

// Editable numeric field
function EditableField({ label, value, unit = 'SAR', onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(value?.toString() || '');
  const [saving, setSaving]   = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(parseFloat(draft) || 0); setEditing(false); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium">{label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <input type="number" value={draft} onChange={e => setDraft(e.target.value)}
            className="w-32 text-right text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#2a9d8f]" autoFocus />
          <button onClick={handleSave} disabled={saving}
            className="w-6 h-6 flex items-center justify-center text-green-500 hover:bg-green-50 rounded transition cursor-pointer">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setEditing(false); setDraft(value?.toString() || ''); }}
            className="w-6 h-6 flex items-center justify-center text-gray-400 hover:bg-gray-50 rounded transition cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">
            {unit && <span className="text-gray-400 font-normal mr-1">{unit}</span>}
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
          <button onClick={() => { setEditing(true); setDraft(value?.toString() || ''); }}
            className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-[#2a9d8f] hover:bg-teal-50 rounded transition cursor-pointer">
            <Edit3 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// Editable select field (for dropdowns like City, Education)
function EditableSelectField({ label, value, options, unit = '', onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(value || '');
  const [saving, setSaving]   = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(draft); setEditing(false); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-400 font-medium">{label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <select value={draft} onChange={e => setDraft(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#2a9d8f] bg-white cursor-pointer">
            {options.map(o => <option key={o}>{o}</option>)}
          </select>
          <button onClick={handleSave} disabled={saving}
            className="w-6 h-6 flex items-center justify-center text-green-500 hover:bg-green-50 rounded transition cursor-pointer">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setEditing(false); setDraft(value || ''); }}
            className="w-6 h-6 flex items-center justify-center text-gray-400 hover:bg-gray-50 rounded transition cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">
            {unit && <span className="text-gray-400 font-normal mr-1">{unit}</span>}
            {value || '—'}
          </span>
          <button onClick={() => { setEditing(true); setDraft(value || options[0]); }}
            className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-[#2a9d8f] hover:bg-teal-50 rounded transition cursor-pointer">
            <Edit3 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// User-scoped housing cost key
const housingKey = () => {
  const uid = localStorage.getItem('roya_user_id');
  return uid ? `roya_housing_cost_${uid}` : 'roya_housing_cost_guest';
};

export default function FinancialInfo({ userProfile, cashflow, liabilities, transactions }) {
  const [profile, setProfile] = useState(userProfile);
  const [toast, setToast]     = useState('');

  // Housing cost: stored in localStorage (no dedicated backend field)
  const [housingCost, setHousingCost] = useState(() => {
    try { return parseFloat(localStorage.getItem(housingKey()) || '0') || 0; }
    catch { return 0; }
  });

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const monthlyIncome   = cashflow.income  || (Number(profile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const annualIncome    = Number(profile.income) || 0;
  const totalDebt       = Number(profile.debt)   || 0;
  const savings         = Number(profile.savings) || 0;

  const buildPayload = (overrides = {}) => ({
    name:                profile.name,
    age:                 Number(overrides.age  ?? profile.age)       || 30,
    annualIncome:        Number(overrides.income ?? annualIncome)     || 0,
    totalDebt:           Number(overrides.debt  ?? totalDebt)         || 0,
    educationLevel:      overrides.education ?? profile.education ?? "Bachelor's",
    location:            overrides.city      ?? profile.city      ?? 'Riyadh',
    currentSavings:      Number(overrides.savings ?? savings)         || 0,
    monthlyDebtPayments: Number(overrides.monthlyDebtPayments ?? liabilities.monthlyPayment) || 0,
    creditScore:         Number(profile.creditScore) || 650,
    existingUserId:      parseInt(localStorage.getItem('roya_user_id') || '0', 10) || undefined,
  });

  const handleUpdate = async (field, newVal) => {
    const userId = localStorage.getItem('roya_user_id');
    if (!userId) { showToast('Not logged in'); return; }
    try {
      await apiService.onboardUser(buildPayload({ [field]: newVal }));
      setProfile(p => ({ ...p, [field]: newVal }));
      showToast('Saved successfully!');
    } catch (err) {
      showToast('Save failed: ' + err.message);
    }
  };

  const handleHousingCostSave = async (val) => {
    localStorage.setItem(housingKey(), val.toString());
    setHousingCost(val);
    showToast('Housing cost saved!');
  };

  const expenseByCategory = useMemo(() => {
    const map = {};
    transactions.filter(t => t.type === 'Expense').forEach(t => {
      map[t.category] = (map[t.category] || 0) + Number(t.amount);
    });
    return map;
  }, [transactions]);

  const topExpenses = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="flex-1 bg-[#f6f8fa] p-8">
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-[#1a4a56] text-white text-sm px-5 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Financial Information</h1>
          <p className="text-gray-400 text-sm mt-1">Your stored financial profile — tap the edit icon on any field to update</p>
        </div>

        <div className="space-y-3">
          {/* Monthly Income */}
          <Section title="Monthly Income" defaultOpen>
            <EditableField label="Annual Income" value={annualIncome}
              onSave={v => handleUpdate('income', v)} />
            <Field label="Monthly Gross Income"       value={Math.round(monthlyIncome)} />
            <Field label="Monthly Net (after expenses)" value={Math.round(cashflow.net || 0)} />
            <EditableField label="Age"     value={Number(profile.age) || 30} unit=""
              onSave={v => handleUpdate('age', Math.round(v))} />
            <EditableSelectField label="Education Level" value={profile.education || "Bachelor's"}
              options={EDUCATIONS} unit=""
              onSave={v => handleUpdate('education', v)} />
          </Section>

          {/* Housing & Rent */}
          <Section title="Housing & Rent">
            <EditableSelectField label="City" value={profile.city || 'Riyadh'}
              options={CITIES} unit=""
              onSave={v => handleUpdate('city', v)} />
            <EditableField label="Monthly Housing Cost (Rent / Mortgage)"
              value={housingCost || Math.round(monthlyIncome * 0.25)}
              onSave={handleHousingCostSave} />
            <Field label="Housing as % of Income"
              value={monthlyIncome > 0
                ? ((( housingCost || monthlyIncome * 0.25) / monthlyIncome) * 100).toFixed(1)
                : '0.0'}
              unit="" suffix="%" />
          </Section>

          {/* Loans & Debts */}
          <Section title="Loans & Debts">
            <EditableField label="Total Outstanding Debt" value={totalDebt}
              onSave={v => handleUpdate('debt', v)} />
            <EditableField label="Monthly Debt Payments"  value={liabilities.monthlyPayment}
              onSave={v => handleUpdate('monthlyDebtPayments', v)} />
            <Field label="Debt-to-Income Ratio"
              value={monthlyIncome > 0 ? ((liabilities.monthlyPayment / monthlyIncome) * 100).toFixed(1) : '0.0'}
              unit="" suffix="%" />
          </Section>

          {/* Monthly Commitments */}
          <Section title="Monthly Commitments">
            <Field label="Debt Repayments"             value={liabilities.monthlyPayment} />
            <Field label="Housing"                     value={housingCost || Math.round(monthlyIncome * 0.25)} />
            <Field label="Total Fixed Commitments"
              value={(liabilities.monthlyPayment || 0) + (housingCost || Math.round(monthlyIncome * 0.25))} />
            <Field label="Remaining After Commitments"
              value={Math.round(monthlyIncome - (liabilities.monthlyPayment || 0) - (housingCost || monthlyIncome * 0.25))} />
          </Section>

          {/* Monthly Expenses */}
          <Section title="Monthly Expenses">
            {topExpenses.length > 0 ? (
              topExpenses.map(([cat, amt]) => (
                <Field key={cat} label={cat} value={Math.round(amt)} />
              ))
            ) : (
              <p className="text-xs text-gray-400 py-2">No expense data yet. Use the Smart Expense Tracker on the Overview page.</p>
            )}
            <div className="pt-2 border-t border-gray-100 mt-2">
              <Field label="Total Monthly Expenses" value={Math.round(monthlyExpenses)} />
            </div>
          </Section>

          {/* Financial Goals */}
          <Section title="Financial Goals">
            <EditableField label="Current Savings" value={savings}
              onSave={v => handleUpdate('savings', v)} />
            <Field label="3-Month Emergency Target"    value={Math.round(monthlyIncome * 3)} />
            <Field label="Progress to Emergency Fund"
              value={monthlyIncome * 3 > 0 ? Math.min(100, Math.round((savings / (monthlyIncome * 3)) * 100)) : 0}
              unit="" suffix="%" />
          </Section>
        </div>
      </div>
    </div>
  );
}
