import React, { useState } from 'react';
import { X, UserPlus, LogIn } from 'lucide-react';
import { useApp } from '../AppContext';

export default function AuthModal({ onClose, defaultTab = 'login' }) {
  const { t, login, register } = useApp();
  const [tab, setTab] = useState(defaultTab);
  const [email, setEmail] = useState(defaultTab === 'login' ? 'admin@royale.pl' : '');
  const [password, setPassword] = useState(defaultTab === 'login' ? 'admin' : '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register(email, password, name, phone);
      }
      onClose();
    } catch (e) {
      const d = e.response?.data?.detail;
      setErr(typeof d === 'string' ? d : t.auth.error);
    } finally { setLoading(false); }
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="auth-modal">
      <div className="modal-card max-w-sm p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5" data-testid="auth-close"><X size={18} /></button>

        <div className="flex gap-1 p-1 rounded-full bg-white/5 mb-5">
          <button onClick={() => setTab('login')} data-testid="auth-tab-login"
            className={`flex-1 py-2 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 ${tab === 'login' ? 'gold-bg text-black' : 'text-zinc-400'}`}>
            <LogIn size={14} />{t.auth.tabLogin}
          </button>
          <button onClick={() => setTab('register')} data-testid="auth-tab-register"
            className={`flex-1 py-2 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 ${tab === 'register' ? 'gold-bg text-black' : 'text-zinc-400'}`}>
            <UserPlus size={14} />{t.auth.tabRegister}
          </button>
        </div>

        {tab === 'login' ? (
          <p className="text-xs text-zinc-500 -mt-2 mb-3">{t.auth.demo}</p>
        ) : (
          <p className="text-xs text-yellow-500/80 -mt-2 mb-3">{t.auth.bonus}</p>
        )}

        <form onSubmit={submit} className="space-y-3">
          {tab === 'register' && (
            <>
              <div><label className="text-xs text-zinc-400">{t.auth.name}</label><input data-testid="auth-name" required className="input-dark" value={name} onChange={e => setName(e.target.value)} /></div>
              <div><label className="text-xs text-zinc-400">{t.auth.phone}</label><input data-testid="auth-phone" className="input-dark" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+48 ..." /></div>
            </>
          )}
          <div><label className="text-xs text-zinc-400">{t.auth.email}</label><input data-testid="auth-email" required type="email" className="input-dark" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{t.auth.password}</label><input data-testid="auth-password" required type="password" minLength={4} className="input-dark" value={password} onChange={e => setPassword(e.target.value)} /></div>
          {err && <div className="text-red-400 text-sm" data-testid="auth-error">{err}</div>}
          <button type="submit" disabled={loading} className="btn-gold w-full" data-testid="auth-submit">
            {loading ? '...' : (tab === 'login' ? t.auth.login : t.auth.createAccount)}
          </button>
        </form>
      </div>
    </div>
  );
}