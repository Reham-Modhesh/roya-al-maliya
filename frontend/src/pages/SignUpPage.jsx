import { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function SignUpPage({ onSuccess, onGoSignIn, onBack }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordStrength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ['', t('signup_pw_weak'), t('signup_pw_fair'), t('signup_pw_good'), t('signup_pw_strong')][passwordStrength];
  const strengthColor = ['', 'bg-red-500', 'bg-yellow-500', 'bg-blue-400', 'bg-[#0abfb8]'][passwordStrength];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError(t('signup_err_name')); return; }
    if (!form.email) { setError(t('signup_err_email')); return; }
    if (form.password.length < 8) { setError(t('signup_err_pw_len')); return; }
    if (form.password !== form.confirm) { setError(t('signup_err_pw_match')); return; }

    setLoading(true);
    try {
      await onSuccess(form.name.trim(), form.email, form.password);
    } catch (err) {
      setError(err.message || t('signup_err_generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07111d] text-white flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="absolute top-1/4 right-1/3 w-[500px] h-[500px] bg-[#0abfb8]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 left-1/4 w-[400px] h-[400px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand */}
        <div className="text-center mb-8">
          <button onClick={onBack} className="inline-flex items-center gap-2 mb-6 text-white/40 hover:text-white/70 text-sm transition-colors">
            ← {t('back_home')}
          </button>
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="flex items-end gap-0.5 h-7">
              {[3,5,7,6,8].map((h,i) => (
                <div key={i} className="w-1.5 rounded-sm bg-[#0abfb8]" style={{ height: `${h*3.5}px`, opacity: 0.7+i*0.06 }} />
              ))}
            </div>
            <span className="text-white font-bold text-2xl">{t('brand_name')}</span>
          </div>
          <p className="text-white/40 text-sm">{t('brand_tagline')}</p>
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#0d1e2e] to-[#091520] p-8 shadow-2xl">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-white mb-1">{t('signup_title')}</h1>
            <p className="text-white/45 text-sm">{t('signup_subtitle')}</p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
              <AlertCircle size={15} className="flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signup_name_label')}</label>
              <div className="relative">
                <User size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder={t('signup_name_ph')}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-[#0abfb8]/60 focus:outline-none text-white text-sm placeholder-white/25 transition-colors"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signup_email_label')}</label>
              <div className="relative">
                <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder={t('signin_email_ph')}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-[#0abfb8]/60 focus:outline-none text-white text-sm placeholder-white/25 transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signup_password_label')}</label>
              <div className="relative">
                <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder={t('signup_password_ph')}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-[#0abfb8]/60 focus:outline-none text-white text-sm placeholder-white/25 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4].map(n => (
                      <div key={n} className={`h-1 flex-1 rounded-full transition-all duration-300 ${passwordStrength >= n ? strengthColor : 'bg-white/10'}`} />
                    ))}
                  </div>
                  <p className="text-xs text-white/40">{strengthLabel} {t('signup_pw_suffix')}</p>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signup_confirm_label')}</label>
              <div className="relative">
                <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type="password"
                  required
                  value={form.confirm}
                  onChange={e => setForm(p => ({ ...p, confirm: e.target.value }))}
                  placeholder={t('signup_confirm_ph')}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-[#0abfb8]/60 focus:outline-none text-white text-sm placeholder-white/25 transition-colors"
                />
                {form.confirm && form.password === form.confirm && (
                  <CheckCircle size={15} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0abfb8]" />
                )}
              </div>
            </div>

            {/* Role notice */}
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#0abfb8]/8 border border-[#0abfb8]/20 text-white/50 text-xs">
              <CheckCircle size={13} className="text-[#0abfb8] flex-shrink-0 mt-0.5" />
              {t('signup_role_notice')}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 mt-2 rounded-xl bg-[#0abfb8] hover:bg-[#08aaa4] disabled:opacity-60 text-white font-semibold text-sm transition-all duration-200 shadow-[0_0_24px_rgba(10,191,184,0.3)]"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('signup_creating')}
                </span>
              ) : (
                <>{t('signup_btn')} <ArrowRight size={15} /></>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-white/40">
            {t('signup_have_account')}{' '}
            <button onClick={onGoSignIn} className="text-[#0abfb8] hover:text-[#08aaa4] font-medium transition-colors">
              {t('signup_signin')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
