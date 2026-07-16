import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Edit3, Check, X, DollarSign, Home, CreditCard, Calendar, ShoppingBag, Target } from 'lucide-react';
import { apiService } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

const CITIES = [
  { value: 'Riyadh', key: 'city_riyadh' }, { value: 'Jeddah',  key: 'city_jeddah'  },
  { value: 'Dammam', key: 'city_dammam' }, { value: 'Mecca',   key: 'city_mecca'   },
  { value: 'Medina', key: 'city_medina' }, { value: 'Khobar',  key: 'city_khobar'  },
  { value: 'Tabuk',  key: 'city_tabuk'  }, { value: 'Abha',    key: 'city_abha'    },
  { value: 'Hail',   key: 'city_hail'   }, { value: 'Najran',  key: 'city_najran'  },
  { value: 'Other',  key: 'city_other'  },
];
const EDUCATIONS  = ["High School", "Diploma", "Bachelor's", "Master's", "PhD", "Other"];

// ── Helper: calculate age from date string ─────────────────────────────────────
function calcAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (isNaN(birth)) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

function Section({ title, icon: Icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-[#0d1e2e] rounded-2xl border border-white/10 overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-white/5 transition cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#0abfb8]/15 rounded-xl flex items-center justify-center">
            <Icon className="w-4 h-4 text-[#0abfb8]" />
          </div>
          <span className="font-semibold text-white text-sm">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-white/30" /> : <ChevronDown className="w-4 h-4 text-white/30" />}
      </button>
      {open && (
        <div className="px-6 pb-5 border-t border-white/8">
          <div className="pt-4 space-y-3">{children}</div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, unit = 'SAR', suffix = '' }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/8 last:border-0">
      <span className="text-xs text-white/40 font-medium">{label}</span>
      <span className="text-sm font-semibold text-white">
        {unit && <span className="text-white/35 font-normal mr-1">{unit}</span>}
        {typeof value === 'number' ? value.toLocaleString() : value}
        {suffix && <span className="text-white/35 font-normal ml-1">{suffix}</span>}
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
    <div className="flex items-center justify-between py-2 border-b border-white/8 last:border-0">
      <span className="text-xs text-white/40 font-medium">{label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <input type="number" value={draft} onChange={e => setDraft(e.target.value)}
            className="w-32 text-right text-sm border border-white/20 rounded-lg px-2 py-1 bg-white/10 text-white focus:outline-none focus:border-[#0abfb8]/60" autoFocus />
          <button onClick={handleSave} disabled={saving}
            className="w-6 h-6 flex items-center justify-center text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setEditing(false); setDraft(value?.toString() || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/30 hover:bg-white/10 rounded transition cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">
            {unit && <span className="text-white/35 font-normal mr-1">{unit}</span>}
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
          <button onClick={() => { setEditing(true); setDraft(value?.toString() || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/20 hover:text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Edit3 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// Editable select field — options can be strings OR {value, label} objects
function EditableSelectField({ label, value, options, unit = '', onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(value || '');
  const [saving, setSaving]   = useState(false);

  const isObj = options.length > 0 && typeof options[0] === 'object';
  const displayLabel = isObj
    ? (options.find(o => o.value === value)?.label ?? value)
    : value;

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(draft); setEditing(false); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-white/8 last:border-0">
      <span className="text-xs text-white/40 font-medium">{label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <select value={draft} onChange={e => setDraft(e.target.value)}
            className="text-sm border border-white/20 rounded-lg px-2 py-1 bg-[#0d1e2e] text-white focus:outline-none focus:border-[#0abfb8]/60 cursor-pointer">
            {isObj
              ? options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)
              : options.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <button onClick={handleSave} disabled={saving}
            className="w-6 h-6 flex items-center justify-center text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setEditing(false); setDraft(value || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/30 hover:bg-white/10 rounded transition cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">
            {unit && <span className="text-white/35 font-normal mr-1">{unit}</span>}
            {displayLabel}
          </span>
          <button onClick={() => { setEditing(true); setDraft(value || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/20 hover:text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Edit3 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// Editable date-of-birth field — auto-calculates and shows age
function EditableDOBField({ dob, onSave, labelText, notSetText }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(dob || '');
  const [saving, setSaving]   = useState(false);

  const age = calcAge(dob);

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(draft); setEditing(false); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-white/8 last:border-0">
      <span className="text-xs text-white/40 font-medium">{labelText}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <input type="date" value={draft} onChange={e => setDraft(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="text-sm border border-white/20 rounded-lg px-2 py-1 bg-[#0d1e2e] text-white focus:outline-none focus:border-[#0abfb8]/60 [color-scheme:dark]" autoFocus />
          <button onClick={handleSave} disabled={saving}
            className="w-6 h-6 flex items-center justify-center text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => { setEditing(false); setDraft(dob || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/30 hover:bg-white/10 rounded transition cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">
            {dob
              ? <>{dob} <span className="text-[#0abfb8] font-normal">({age} yrs)</span></>
              : <span className="text-white/30 font-normal">{notSetText}</span>}
          </span>
          <button onClick={() => { setEditing(true); setDraft(dob || ''); }}
            className="w-6 h-6 flex items-center justify-center text-white/20 hover:text-[#0abfb8] hover:bg-[#0abfb8]/10 rounded transition cursor-pointer">
            <Edit3 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

// User-scoped keys
const storageKey = (suffix) => {
  const uid = localStorage.getItem('roya_user_id');
  return uid ? `roya_${suffix}_${uid}` : `roya_${suffix}_guest`;
};

export default function FinancialInfo({ userProfile, cashflow, liabilities, transactions }) {
  const { t } = useLanguage();
  const [profile, setProfile]       = useState(userProfile);
  const [toast, setToast]           = useState('');

  const SECTION_ICONS = {
    [t('fi_tab_income')]:      DollarSign,
    [t('fi_tab_housing')]:     Home,
    [t('fi_tab_loans')]:       CreditCard,
    [t('fi_tab_commitments')]: Calendar,
    [t('fi_tab_expenses')]:    ShoppingBag,
    [t('fi_tab_goals')]:       Target,
  };

  // Date of birth — stored in localStorage; age computed from it
  const [dob, setDob] = useState(() => {
    try { return localStorage.getItem(storageKey('dob')) || ''; } catch { return ''; }
  });

  // Housing cost — stored in localStorage
  const [housingCost, setHousingCost] = useState(() => {
    try { return parseFloat(localStorage.getItem(storageKey('housing_cost')) || '0') || 0; }
    catch { return 0; }
  });

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const monthlyIncome   = cashflow.income  || (Number(profile.income) / 12) || 0;
  const monthlyExpenses = cashflow.expenses || 0;
  const annualIncome    = Number(profile.income) || 0;
  const totalDebt       = Number(profile.debt)   || 0;
  const savings         = Number(profile.savings) || 0;

  // Age is always derived from DOB (auto-updates each year)
  const computedAge = calcAge(dob) ?? (Number(profile.age) || 30);

  const buildPayload = (overrides = {}) => ({
    name:                profile.name,
    age:                 overrides.age ?? computedAge,
    annualIncome:        Number(overrides.income ?? annualIncome)                     || 0,
    totalDebt:           Number(overrides.debt  ?? totalDebt)                          || 0,
    educationLevel:      overrides.education ?? profile.education ?? "Bachelor's",
    location:            overrides.city      ?? profile.city      ?? 'Riyadh',
    currentSavings:      Number(overrides.savings ?? savings)                           || 0,
    monthlyDebtPayments: Number(overrides.monthlyDebtPayments ?? liabilities.monthlyPayment) || 0,
    creditScore:         Number(profile.creditScore) || 650,
    existingUserId:      parseInt(localStorage.getItem('roya_user_id') || '0', 10) || undefined,
  });

  const handleUpdate = async (field, newVal) => {
    const userId = localStorage.getItem('roya_user_id');
    if (!userId) { showToast(t('fi_not_logged')); return; }
    try {
      await apiService.onboardUser(buildPayload({ [field]: newVal }));
      setProfile(p => ({ ...p, [field]: newVal }));
      showToast(t('fi_saved'));
    } catch (err) {
      showToast('Save failed: ' + err.message);
    }
  };

  const handleDOBSave = async (newDob) => {
    localStorage.setItem(storageKey('dob'), newDob);
    setDob(newDob);
    const newAge = calcAge(newDob);
    if (newAge !== null) {
      // Sync calculated age to backend
      await handleUpdate('age', newAge);
    } else {
      showToast(t('fi_dob_saved'));
    }
  };

  const handleHousingCostSave = async (val) => {
    localStorage.setItem(storageKey('housing_cost'), val.toString());
    setHousingCost(val);
    showToast(t('fi_housing_saved'));
  };

  const expenseByCategory = useMemo(() => {
    const map = {};
    transactions.filter(tx => tx.type === 'Expense').forEach(tx => {
      map[tx.category] = (map[tx.category] || 0) + Number(tx.amount);
    });
    return map;
  }, [transactions]);

  const topExpenses = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const totalMonthlyCommitments = (liabilities.monthlyPayment || 0) + housingCost;

  return (
    <div className="flex-1 bg-[#07111d] p-8">
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-[#0abfb8] text-[#07111d] font-semibold text-sm px-5 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">{t('fi_title')}</h1>
          <p className="text-white/40 text-sm mt-1">{t('fi_subtitle')}</p>
        </div>

        <div className="space-y-3">
          {/* Monthly Income */}
          <Section title={t('fi_tab_income')} icon={SECTION_ICONS[t('fi_tab_income')] || DollarSign} defaultOpen>
            <EditableField label={t('fi_annual_income')} value={annualIncome}
              onSave={v => handleUpdate('income', v)} />
            <Field label={t('fi_monthly_gross')}         value={Math.round(monthlyIncome)} />
            <Field label={t('fi_monthly_net')} value={Math.round(cashflow.net || 0)} />
            <EditableDOBField dob={dob} onSave={handleDOBSave} labelText={t('fi_dob')} notSetText={t('fi_dob_not_set')} />
            <Field label={t('fi_age')} value={computedAge} unit="" suffix=" yrs" />
            <EditableSelectField label={t('fi_education')} value={profile.education || "Bachelor's"}
              options={EDUCATIONS} unit=""
              onSave={v => handleUpdate('education', v)} />
          </Section>

          {/* Housing & Rent */}
          <Section title={t('fi_tab_housing')} icon={SECTION_ICONS[t('fi_tab_housing')] || Home}>
            <EditableSelectField label={t('fi_city')} value={profile.city || 'Riyadh'}
              options={CITIES.map(c => ({ value: c.value, label: t(c.key) }))} unit=""
              onSave={v => handleUpdate('city', v)} />
            <EditableField label={t('fi_housing')}
              value={housingCost || Math.round(monthlyIncome * 0.25)}
              onSave={handleHousingCostSave} />
            <Field label={t('fi_housing_pct')}
              value={monthlyIncome > 0
                ? (((housingCost || monthlyIncome * 0.25) / monthlyIncome) * 100).toFixed(1)
                : '0.0'}
              unit="" suffix="%" />
          </Section>

          {/* Loans & Debts */}
          <Section title={t('fi_tab_loans')} icon={SECTION_ICONS[t('fi_tab_loans')] || CreditCard}>
            <EditableField label={t('fi_total_debt')} value={totalDebt}
              onSave={v => handleUpdate('debt', v)} />
            <EditableField label={t('fi_monthly_debt')}
              value={Math.round(liabilities.monthlyPayment || 0)}
              onSave={v => handleUpdate('monthlyDebtPayments', v)} />
            <Field label={t('fi_dti')}
              value={monthlyIncome > 0 ? ((liabilities.monthlyPayment / monthlyIncome) * 100).toFixed(1) : '0.0'}
              unit="" suffix="%" />
          </Section>

          {/* Monthly Commitments */}
          <Section title={t('fi_tab_commitments')} icon={SECTION_ICONS[t('fi_tab_commitments')] || Calendar}>
            <Field label={t('fi_monthly_debt')}       value={Math.round(liabilities.monthlyPayment || 0)} />
            <Field label={t('fi_housing')}             value={housingCost || Math.round(monthlyIncome * 0.25)} />
            <Field label={t('fi_monthly_commit')}      value={Math.round(totalMonthlyCommitments)} />
            <Field label={t('fi_commit_pct')}
              value={monthlyIncome > 0 ? ((totalMonthlyCommitments / monthlyIncome) * 100).toFixed(1) : '0.0'}
              unit="" suffix="%" />
          </Section>

          {/* Monthly Expenses */}
          <Section title={t('fi_tab_expenses')} icon={SECTION_ICONS[t('fi_tab_expenses')] || ShoppingBag}>
            {topExpenses.length > 0 ? topExpenses.map(([cat, amt]) => (
              <Field key={cat} label={cat} value={Math.round(amt)} />
            )) : (
              <p className="text-xs text-white/30 py-2">{t('fi_no_expense')}</p>
            )}
            {monthlyExpenses > 0 && <Field label={t('fi_total_expenses')} value={Math.round(monthlyExpenses)} />}
          </Section>

          {/* Financial Goals */}
          <Section title={t('fi_tab_goals')} icon={SECTION_ICONS[t('fi_tab_goals')] || Target}>
            <EditableField label={t('fi_savings')}    value={savings}
              onSave={v => handleUpdate('savings', v)} />
            <Field label={t('fi_savings_goal')}       value={Math.round(Math.max(0, cashflow.net || 0) * 6)} />
            <Field label={t('fi_emergency')} value={Math.round(monthlyIncome * 3)} />
          </Section>
        </div>
      </div>
    </div>
  );
}
