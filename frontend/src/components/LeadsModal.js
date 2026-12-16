import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, Trash2, Check, ChevronDown, ChevronUp, User } from 'lucide-react';
import { useApp } from '../AppContext';

const LEAD_LABELS = {
  ru: { title: 'Заявки', date: 'Дата', name: 'Имя', phone: 'Телефон', message: 'Сообщение', delete: 'Удалить', deleteConfirm: 'Удалить заявку?', noLeads: 'Заявок нет', done: 'Обработано', profile: 'Профиль', noUser: 'Пользователь не найден', bookings: 'Брони', role: 'Роль', email: 'Email' },
  en: { title: 'Leads', date: 'Date', name: 'Name', phone: 'Phone', message: 'Message', delete: 'Delete', deleteConfirm: 'Delete lead?', noLeads: 'No leads', done: 'Done', profile: 'Profile', noUser: 'User not found', bookings: 'Bookings', role: 'Role', email: 'Email' },
  pl: { title: 'Zapytania', date: 'Data', name: 'Imię', phone: 'Telefon', message: 'Wiadomość', delete: 'Usuń', deleteConfirm: 'Usunąć zapytanie?', noLeads: 'Brak zapytań', done: 'Gotowe', profile: 'Profil', noUser: 'Użytkownik nie znaleziony', bookings: 'Rezerwacje', role: 'Rola', email: 'Email' },
};

function UserProfile({ phone, API, authHeaders, l }) {
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const find = async () => {
      try {
        const r = await axios.get(`${API}/users`, { headers: authHeaders });
        const found = r.data.find(u => u.phone === phone || u.phone === phone.replace(/\s/g, ''));
        setUser(found || null);
        if (found) {
          const rb = await axios.get(`${API}/users/${found.id}/bookings`, { headers: authHeaders });
          setBookings(rb.data);
        }
      } catch { }
      setLoading(false);
    };
    find();
  }, [phone, API, authHeaders]);

  if (loading) return <div className="text-zinc-500 text-xs py-2">...</div>;
  if (!user) return <div className="text-zinc-500 text-xs py-2">{l.noUser}</div>;

  return (
    <div className="mt-3 p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1.5">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
          <User size={14} className="text-yellow-400" />
        </div>
        <div>
          <div className="font-semibold text-zinc-100">{user.name}</div>
          <div className="text-zinc-500">{user.email}</div>
        </div>
        <span className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold border ${user.role === 'admin' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30'}`}>
          {user.role}
        </span>
      </div>
      {bookings.length > 0 && (
        <div className="space-y-1">
          <div className="text-zinc-500 font-semibold">{l.bookings}: {bookings.length}</div>
          {bookings.slice(0, 3).map(b => (
            <div key={b.id} className="flex justify-between text-zinc-400 border-t border-white/5 pt-1">
              <span>{b.carName}</span>
              <span className="text-yellow-400">{b.total} {b.currency}</span>
              <span className="text-zinc-600">{b.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function LeadsModal({ onClose }) {
  const { API, authHeaders, lang } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(new Set());
  const [showProfile, setShowProfile] = useState(null);

  const l = LEAD_LABELS[lang] || LEAD_LABELS.ru;

  const load = async () => {
    try {
      const r = await axios.get(`${API}/leads`, { headers: authHeaders });
      setItems(r.data);
    } catch { }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const deleteLead = async (id) => {
    if (!window.confirm(l.deleteConfirm)) return;
    try {
      await axios.delete(`${API}/leads/${id}`, { headers: authHeaders });
      setItems(prev => prev.filter(i => i.id !== id));
    } catch { }
  };

  const toggleDone = (id) => {
    setDone(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="leads-modal">
      <div className="modal-card max-w-3xl p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18} /></button>
        <h3 className="font-display text-2xl font-bold gold-gradient mb-4">{l.title}</h3>
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {loading && <div className="text-zinc-500 text-sm">...</div>}
          {!loading && items.length === 0 && <div className="text-zinc-500 text-sm py-8 text-center">{l.noLeads}</div>}
          {items.map((item, i) => (
            <div key={item.id || i} className={`p-4 rounded-xl border text-sm transition ${done.has(item.id) ? 'bg-green-500/5 border-green-500/20 opacity-60' : 'bg-white/5 border-white/10'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <button onClick={() => setShowProfile(showProfile === item.id ? null : item.id)}
                      className="font-semibold text-zinc-100 hover:text-yellow-400 transition flex items-center gap-1">
                      {item.name || '—'}
                      {showProfile === item.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                    <span className="text-zinc-500 text-xs">{item.created_at?.slice(0, 10)}</span>
                    {done.has(item.id) && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-500/20 text-green-400 border border-green-500/30">{l.done}</span>
                    )}
                  </div>
                  <div className="text-zinc-400 text-xs mb-1">{item.phone}</div>
                  {item.message && <div className="text-zinc-300 text-sm">{item.message}</div>}
                  {showProfile === item.id && (
                    <UserProfile phone={item.phone} API={API} authHeaders={authHeaders} l={l} />
                  )}
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => toggleDone(item.id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition ${done.has(item.id) ? 'bg-zinc-500/20 text-zinc-400 hover:bg-zinc-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'}`}>
                    <Check size={11} /> {l.done}
                  </button>
                  <button onClick={() => deleteLead(item.id)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-semibold transition">
                    <Trash2 size={11} /> {l.delete}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}