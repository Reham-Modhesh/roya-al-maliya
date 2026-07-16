import { useState } from 'react';
import { Mail, Lock, ArrowRight, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function SignInPage({ onSuccess, onGoSignUp, onBack }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) {
      setError(t('signin_err_fields'));
      return;
    }
    setLoading(true);
    try {
      await onSuccess(form.email, form.password);
    } catch (err) {
      setError(err.message || t('signin_err_invalid'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07111d] text-white flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-[#0abfb8]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-[400px] h-[400px] bg-[#0abfb8]/4 rounded-full blur-3xl pointer-events-none" />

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
            <h1 className="text-2xl font-bold text-white mb-1">{t('signin_welcome')}</h1>
            <p className="text-white/45 text-sm">{t('signin_subtitle')}</p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
              <AlertCircle size={15} className="flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signin_email_label')}</label>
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
              <label className="block text-white/60 text-xs font-medium mb-1.5">{t('signin_password_label')}</label>
              <div className="relative">
                <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder={t('signin_password_ph')}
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
                  {t('signin_signing')}
                </span>
              ) : (
                <>{t('signin_btn')} <ArrowRight size={15} /></>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-white/40">
            {t('signin_no_account')}{' '}
            <button onClick={onGoSignUp} className="text-[#0abfb8] hover:text-[#08aaa4] font-medium transition-colors">
              {t('signin_create')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
