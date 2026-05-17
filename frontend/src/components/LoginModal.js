import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../AppContext';

export default function LoginModal({ onClose }) {
  const { t, login } = useApp();
  const [email, setEmail] = useState('admin@royale.pl');
  const [password, setPassword] = useState('admin');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      await login(email, password);
      onClose();
    } catch (e) {
      setErr(e.response?.data?.detail || 'Invalid credentials');
    } finally { setLoading(false); }
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="login-modal">
      <div className="modal-card max-w-sm p-6 relative" onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18}/></button>
        <h3 className="font-display text-2xl font-bold gold-gradient">{t.auth.login}</h3>
        <p className="text-xs text-zinc-500 mt-1">{t.auth.demo}</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div><label className="text-xs text-zinc-400">{t.auth.email}</label><input data-testid="login-email" required type="email" className="input-dark" value={email} onChange={e=>setEmail(e.target.value)}/></div>
          <div><label className="text-xs text-zinc-400">{t.auth.password}</label><input data-testid="login-password" required type="password" className="input-dark" value={password} onChange={e=>setPassword(e.target.value)}/></div>
          {err && <div className="text-red-400 text-sm" data-testid="login-error">{err}</div>}
          <button type="submit" disabled={loading} className="btn-gold w-full" data-testid="login-submit">{loading ? '...' : t.auth.login}</button>
        </form>
      </div>
    </div>
  );
}
