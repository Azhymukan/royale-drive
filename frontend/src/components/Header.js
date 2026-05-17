import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Crown, Globe, Coins, User, LogOut, Plus, Archive, Inbox, Mail, MessageCircle, UserCircle } from 'lucide-react';
import { useApp } from '../AppContext';
import { CURRENCIES } from '../i18n';

// short notification beep (sine wave generated via WebAudio)
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    o.start();
    o.stop(ctx.currentTime + 0.32);
    setTimeout(() => ctx.close(), 500);
  } catch {}
}

export default function Header({ onLogin, onRegister, onAddCar, onArchive, onLeads, onBookings, onChats, onProfile }) {
  const { t, lang, setLang, currency, setCurrency, user, logout, token, API } = useApp();
  const [unread, setUnread] = useState(0);
  const prevUnread = useRef(0);

  useEffect(() => {
    if (!token || user?.role !== 'admin') { setUnread(0); return; }
    const fetchUnread = async () => {
      try {
        const r = await axios.get(`${API}/chat/unread/total`, { headers: { Authorization: `Bearer ${token}` } });
        const n = r.data.unread || 0;
        if (n > prevUnread.current && prevUnread.current >= 0) {
          // only beep after first load
          if (prevUnread.current !== -1) playBeep();
        }
        prevUnread.current = n;
        setUnread(n);
      } catch {}
    };
    prevUnread.current = -1; // skip beep on first load
    fetchUnread();
    const it = setInterval(fetchUnread, 8000);
    return () => clearInterval(it);
  }, [token, user, API]);

  return (
    <header className="sticky top-0 z-50 glass" data-testid="site-header">
      <div className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between gap-4">
        <a href="#" className="flex items-center gap-2.5 group" data-testid="logo-home">
          <div className="w-10 h-10 rounded-xl gold-bg flex items-center justify-center shadow-lg shadow-yellow-500/20">
            <Crown size={20} color="#0a0a0a" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold tracking-wide gold-gradient">ROYALE</span>
            <span className="text-[10px] tracking-[0.4em] text-zinc-400 -mt-0.5">DRIVE</span>
          </div>
        </a>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded-full border border-yellow-700/30 bg-white/5" data-testid="currency-switcher">
            <Coins size={14} className="text-yellow-500 ml-1" />
            {CURRENCIES.map(c => (
              <button key={c} onClick={() => setCurrency(c)}
                data-testid={`currency-${c}`}
                className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${currency === c ? 'gold-bg text-black' : 'text-zinc-300 hover:text-yellow-400'}`}>
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-full border border-yellow-700/30 bg-white/5" data-testid="lang-switcher">
            <Globe size={14} className="text-yellow-500 ml-1" />
            {['ru', 'en', 'pl'].map(l => (
              <button key={l} onClick={() => setLang(l)}
                data-testid={`lang-${l}`}
                className={`px-2 py-1 text-xs font-semibold uppercase rounded-full transition ${lang === l ? 'gold-bg text-black' : 'text-zinc-300 hover:text-yellow-400'}`}>
                {l}
              </button>
            ))}
          </div>

          {user?.role === 'admin' ? (
            <div className="flex items-center gap-2">
              <button onClick={onAddCar} className="btn-ghost flex items-center gap-1.5" data-testid="admin-add-car"><Plus size={14}/>{t.nav.addCar}</button>
              <button onClick={onArchive} className="btn-ghost flex items-center gap-1.5" data-testid="admin-archive"><Archive size={14}/>{t.nav.archive}</button>
              <button onClick={onBookings} className="btn-ghost flex items-center gap-1.5" data-testid="admin-bookings"><Inbox size={14}/>{t.nav.bookings}</button>
              <button onClick={onLeads} className="btn-ghost flex items-center gap-1.5" data-testid="admin-leads"><Mail size={14}/>{t.nav.leads}</button>
              <button onClick={onChats} className="relative btn-ghost flex items-center gap-1.5" data-testid="admin-chats">
                <MessageCircle size={14}/>Чаты
                {unread > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg shadow-red-500/40 animate-pulse" data-testid="unread-badge">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </button>
              <button onClick={logout} className="btn-ghost flex items-center gap-1.5" data-testid="admin-logout"><LogOut size={14}/>{t.nav.logout}</button>
            </div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <button onClick={onProfile} className="btn-gold flex items-center gap-1.5" data-testid="profile-button">
                <UserCircle size={14}/>{user.name?.split(' ')[0] || 'Профиль'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={onRegister} className="btn-ghost flex items-center gap-1.5" data-testid="register-button"><User size={14}/>Регистрация</button>
              <button onClick={onLogin} className="btn-gold flex items-center gap-1.5" data-testid="login-button"><User size={14}/>{t.nav.login}</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
