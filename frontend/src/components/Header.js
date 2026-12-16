import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Crown, Globe, Coins, User, LogOut, Plus, Archive, Inbox, Mail, MessageCircle, UserCircle, Users, Menu, X } from 'lucide-react';
import { useApp } from '../AppContext';
import { CURRENCIES } from '../i18n';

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
    o.start(); o.stop(ctx.currentTime + 0.32);
    setTimeout(() => ctx.close(), 500);
  } catch { }
}

export default function Header({ onLogin, onRegister, onAddCar, onArchive, onLeads, onBookings, onChats, onProfile, onUsers }) {
  const { t, lang, setLang, currency, setCurrency, user, logout, token, API } = useApp();
  const [unread, setUnread] = useState(0);
  const [newBookings, setNewBookings] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const prevUnread = useRef(0);

  const close = () => setMenuOpen(false);

  useEffect(() => {
    if (!token || user?.role !== 'admin') { setUnread(0); return; }
    const fetchUnread = async () => {
      try {
        const r = await axios.get(`${API}/chat/unread/total`, { headers: { Authorization: `Bearer ${token}` } });
        const n = r.data.unread || 0;
        if (n > prevUnread.current && prevUnread.current >= 0) {
          if (prevUnread.current !== -1) playBeep();
        }
        prevUnread.current = n;
        setUnread(n);
      } catch { }
    };
    prevUnread.current = -1;
    fetchUnread();
    const it = setInterval(fetchUnread, 8000);
    return () => clearInterval(it);
  }, [token, user, API]);

  useEffect(() => {
    if (!token || user?.role !== 'admin') { setNewBookings(0); return; }
    const fetchBookings = async () => {
      try {
        const r = await axios.get(`${API}/bookings/new/count`, { headers: { Authorization: `Bearer ${token}` } });
        setNewBookings(r.data.count || 0);
      } catch { }
    };
    fetchBookings();
    const it = setInterval(fetchBookings, 15000);
    return () => clearInterval(it);
  }, [token, user, API]);

  // Закрывать меню при клике вне
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => {
      if (!e.target.closest('[data-mobile-menu]')) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const adminButtons = (
    <>
      <button onClick={() => { onAddCar(); close(); }} className="btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-add-car"><Plus size={14} />{t.nav.addCar}</button>
      <button onClick={() => { onArchive(); close(); }} className="btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-archive"><Archive size={14} />{t.nav.archive}</button>
      <button onClick={() => { onBookings(); close(); }} className="relative btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-bookings">
        <Inbox size={14} />{t.nav.bookings}
        {newBookings > 0 && <span className="ml-auto min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">{newBookings > 99 ? '99+' : newBookings}</span>}
      </button>
      <button onClick={() => { onLeads(); close(); }} className="btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-leads"><Mail size={14} />{t.nav.leads}</button>
      <button onClick={() => { onUsers(); close(); }} className="btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-users"><Users size={14} />{t.nav.users}</button>
      <button onClick={() => { onChats(); close(); }} className="relative btn-ghost flex items-center gap-2 w-full text-left" data-testid="admin-chats">
        <MessageCircle size={14} />{t.nav.chats || 'Чаты'}
        {unread > 0 && <span className="ml-auto min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse" data-testid="unread-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>
      <button onClick={() => { logout(); close(); }} className="btn-ghost flex items-center gap-2 w-full text-left text-red-400" data-testid="admin-logout"><LogOut size={14} />{t.nav.logout}</button>
    </>
  );

  const userButtons = user ? (
    <button onClick={() => { onProfile(); close(); }} className="btn-gold flex items-center gap-2 w-full justify-center" data-testid="profile-button">
      <UserCircle size={14} />{user.name?.split(' ')[0] || 'Профиль'}
    </button>
  ) : (
    <>
      <button onClick={() => { onRegister(); close(); }} className="btn-ghost flex items-center gap-2 w-full justify-center" data-testid="register-button"><User size={14} />{'ru' === lang ? 'Регистрация' : 'en' === lang ? 'Register' : 'Rejestracja'}</button>
      <button onClick={() => { onLogin(); close(); }} className="btn-gold flex items-center gap-2 w-full justify-center" data-testid="login-button"><User size={14} />{t.nav.login}</button>
    </>
  );

  return (
    <header className="sticky top-0 z-50 glass" data-testid="site-header">
      <div className="max-w-7xl mx-auto px-5 py-3 flex items-center justify-between gap-4">
        {/* Лого */}
        <a href="#" className="flex items-center gap-2.5 group flex-shrink-0" data-testid="logo-home">
          <div className="w-10 h-10 rounded-xl gold-bg flex items-center justify-center shadow-lg shadow-yellow-500/20">
            <Crown size={20} color="#0a0a0a" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold tracking-wide gold-gradient">ROYALE</span>
            <span className="text-[10px] tracking-[0.4em] text-zinc-400 -mt-0.5">DRIVE</span>
          </div>
        </a>

        {/* Десктоп навигация */}
        <div className="hidden md:flex items-center gap-2 flex-wrap justify-end">
          {/* Валюта */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-full border border-yellow-700/30 bg-white/5" data-testid="currency-switcher">
            <Coins size={14} className="text-yellow-500 ml-1" />
            {CURRENCIES.map(c => (
              <button key={c} onClick={() => setCurrency(c)} data-testid={`currency-${c}`}
                className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${currency === c ? 'gold-bg text-black' : 'text-zinc-300 hover:text-yellow-400'}`}>{c}</button>
            ))}
          </div>
          {/* Язык */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-full border border-yellow-700/30 bg-white/5" data-testid="lang-switcher">
            <Globe size={14} className="text-yellow-500 ml-1" />
            {['ru', 'en', 'pl'].map(l => (
              <button key={l} onClick={() => setLang(l)} data-testid={`lang-${l}`}
                className={`px-2 py-1 text-xs font-semibold uppercase rounded-full transition ${lang === l ? 'gold-bg text-black' : 'text-zinc-300 hover:text-yellow-400'}`}>{l}</button>
            ))}
          </div>

          {user?.role === 'admin' ? (
            <div className="flex items-center gap-2">
              <button onClick={onAddCar} className="btn-ghost flex items-center gap-1.5" data-testid="admin-add-car"><Plus size={14} />{t.nav.addCar}</button>
              <button onClick={onArchive} className="btn-ghost flex items-center gap-1.5" data-testid="admin-archive"><Archive size={14} />{t.nav.archive}</button>
              <button onClick={onBookings} className="relative btn-ghost flex items-center gap-1.5" data-testid="admin-bookings">
                <Inbox size={14} />{t.nav.bookings}
                {newBookings > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg shadow-red-500/40 animate-pulse">{newBookings > 99 ? '99+' : newBookings}</span>}
              </button>
              <button onClick={onLeads} className="btn-ghost flex items-center gap-1.5" data-testid="admin-leads"><Mail size={14} />{t.nav.leads}</button>
              <button onClick={onUsers} className="btn-ghost flex items-center gap-1.5" data-testid="admin-users"><Users size={14} />{t.nav.users}</button>
              <button onClick={onChats} className="relative btn-ghost flex items-center gap-1.5" data-testid="admin-chats">
                <MessageCircle size={14} />{t.nav.chats || 'Чаты'}
                {unread > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-lg shadow-red-500/40 animate-pulse" data-testid="unread-badge">{unread > 99 ? '99+' : unread}</span>}
              </button>
              <button onClick={logout} className="btn-ghost flex items-center gap-1.5" data-testid="admin-logout"><LogOut size={14} />{t.nav.logout}</button>
            </div>
          ) : user ? (
            <button onClick={onProfile} className="btn-gold flex items-center gap-1.5" data-testid="profile-button">
              <UserCircle size={14} />{user.name?.split(' ')[0] || 'Профиль'}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={onRegister} className="btn-ghost flex items-center gap-1.5" data-testid="register-button"><User size={14} />{'ru' === lang ? 'Регистрация' : 'en' === lang ? 'Register' : 'Rejestracja'}</button>
              <button onClick={onLogin} className="btn-gold flex items-center gap-1.5" data-testid="login-button"><User size={14} />{t.nav.login}</button>
            </div>
          )}
        </div>

        {/* Мобильный бургер */}
        <div className="flex md:hidden items-center gap-2" data-mobile-menu>
          {/* Язык на мобильном */}
          <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-full border border-yellow-700/30 bg-white/5">
            {['ru', 'en', 'pl'].map(l => (
              <button key={l} onClick={() => setLang(l)}
                className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded-full transition ${lang === l ? 'gold-bg text-black' : 'text-zinc-400'}`}>{l}</button>
            ))}
          </div>

          {/* Бургер кнопка */}
          <button onClick={() => setMenuOpen(v => !v)} className="p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Дропдаун меню */}
          {menuOpen && (
            <div className="absolute top-full right-0 left-0 z-50 border-b border-white/10 shadow-2xl px-5 py-4 space-y-2" style={{ background: "#080810" }} data-mobile-menu>
              {/* Валюта */}
              <div className="flex items-center gap-1 pb-3 border-b border-white/10">
                <Coins size={12} className="text-yellow-500" />
                <span className="text-xs text-zinc-500 mr-2">Валюта:</span>
                {CURRENCIES.map(c => (
                  <button key={c} onClick={() => setCurrency(c)}
                    className={`px-2 py-1 text-xs font-semibold rounded-full transition ${currency === c ? 'gold-bg text-black' : 'text-zinc-300 bg-white/5'}`}>{c}</button>
                ))}
              </div>

              {user?.role === 'admin' ? adminButtons : userButtons}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}