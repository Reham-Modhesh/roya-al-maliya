import { useState, useEffect } from 'react';
import { Shield, Users, Crown, User, RefreshCw, Search, Trash2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

export default function AdminPanel({ currentUserId }) {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [promoting, setPromoting] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiService.getAdminUsers(currentUserId);
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handlePromote = async (userId, newRole) => {
    setPromoting(userId);
    try {
      await apiService.promoteUser(currentUserId, userId, newRole);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      showToast(`${t('adm_role_updated')} ${newRole}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPromoting(null);
    }
  };

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`${t('adm_confirm1')} "${userName}"? ${t('adm_confirm2')}`)) return;
    setDeleting(userId);
    try {
      await apiService.deleteUser(currentUserId, userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
      showToast(`${t('adm_deleted')} "${userName}" ${t('adm_deleted2')}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalAdmins = users.filter(u => u.role === 'admin').length;
  const totalUsers  = users.filter(u => u.role === 'user').length;

  return (
    <div className="p-8 space-y-6 flex-grow">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand-cyan" />
            {t('adm_title')}
          </h2>
          <p className="text-xs text-brand-gray mt-1">{t('adm_subtitle')}</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-brand-gray hover:text-white hover:bg-white/5 text-xs transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t('adm_refresh')}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: t('adm_total'),    value: users.length,  icon: <Users className="w-4 h-4 text-brand-cyan" />,   color: 'text-white'      },
          { label: t('adm_admins'),  value: totalAdmins,   icon: <Crown className="w-4 h-4 text-yellow-400" />,   color: 'text-yellow-400' },
          { label: t('adm_standard'),value: totalUsers,    icon: <User className="w-4 h-4 text-brand-gray" />,    color: 'text-white'      },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className="glass-card p-5 rounded-2xl">
            <div className="flex items-center gap-2 mb-2">{icon}<span className="text-brand-gray text-xs">{label}</span></div>
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Toast */}
      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-brand-green/10 border border-brand-green/30 text-brand-green text-sm">
          {toast}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-gray" />
        <input
          type="text"
          placeholder={t('adm_search')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/8 rounded-xl text-white text-sm placeholder-brand-gray focus:outline-none focus:border-brand-cyan/50 transition"
        />
      </div>

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-[2fr_2fr_1fr_auto_auto] gap-0 px-5 py-3 border-b border-white/5 text-xs text-brand-gray font-medium uppercase tracking-wide">
          <span>{t('adm_col_name')}</span>
          <span>{t('adm_col_email')}</span>
          <span>{t('adm_col_role')}</span>
          <span className="pr-4">{t('adm_col_promote')}</span>
          <span>{t('adm_col_delete')}</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-brand-gray text-sm gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> {t('adm_loading')}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-brand-gray text-sm">{t('adm_no_users')}</div>
        ) : (
          filtered.map((u, i) => (
            <div
              key={u.id}
              className={`grid grid-cols-[2fr_2fr_1fr_auto_auto] gap-0 items-center px-5 py-4 ${
                i < filtered.length - 1 ? 'border-b border-white/5' : ''
              } hover:bg-white/3 transition`}
            >
              {/* Name */}
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                  u.role === 'admin' ? 'bg-yellow-400/15 text-yellow-400' : 'bg-brand-cyan/10 text-brand-cyan'
                }`}>
                  {u.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">{u.name}</div>
                  <div className="text-brand-gray text-[10px]">{t('adm_id')}{u.id}</div>
                </div>
              </div>

              {/* Email */}
              <div className="text-brand-gray text-sm truncate pr-4">{u.email || '—'}</div>

              {/* Role badge */}
              <div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  u.role === 'admin'
                    ? 'bg-yellow-400/15 text-yellow-400 border border-yellow-400/25'
                    : 'bg-white/8 text-brand-gray border border-white/10'
                }`}>
                  {u.role === 'admin' ? <Crown className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                  {u.role === 'admin' ? t('adm_role_admin') : t('adm_role_user')}
                </span>
              </div>

              {/* Promote / "You" */}
              <div className="pr-4">
                {u.id === currentUserId ? (
                  <span className="text-brand-gray text-xs italic">{t('adm_you')}</span>
                ) : (
                  <button
                    onClick={() => handlePromote(u.id, u.role === 'admin' ? 'user' : 'admin')}
                    disabled={promoting === u.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
                      u.role === 'admin'
                        ? 'border border-red-400/30 text-red-400 hover:bg-red-400/10'
                        : 'border border-brand-cyan/30 text-brand-cyan hover:bg-brand-cyan/10'
                    }`}
                  >
                    {promoting === u.id ? '…' : u.role === 'admin' ? t('adm_revoke') : t('adm_make_admin')}
                  </button>
                )}
              </div>

              {/* Delete */}
              <div>
                {u.id === currentUserId ? (
                  <span className="text-brand-gray text-xs">—</span>
                ) : (
                  <button
                    onClick={() => handleDelete(u.id, u.name)}
                    disabled={deleting === u.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-red-500/25 text-red-400 hover:bg-red-500/10 hover:border-red-500/40 transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    {deleting === u.id ? '…' : t('adm_delete')}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
