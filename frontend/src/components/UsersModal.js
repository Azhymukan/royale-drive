import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, Trash2, Lock, Unlock, Edit2, Check, ChevronDown, ChevronUp, Shield, User } from 'lucide-react';
import { useApp } from '../AppContext';

const LABELS = {
  ru: {
    title: 'Пользователи', name: 'Имя', email: 'Email', phone: 'Телефон',
    role: 'Роль', registered: 'Зарегистрирован', bookings: 'Брони',
    block: 'Заблокировать', unblock: 'Разблокировать', delete: 'Удалить',
    makeAdmin: 'Сделать админом', makeUser: 'Сделать пользователем',
    newPassword: 'Новый пароль', save: 'Сохранить', cancel: 'Отмена',
    blocked: 'Заблокирован', noBookings: 'Броней нет',
    deleteConfirm: 'Удалить пользователя навсегда?',
    blockConfirm: 'Заблокировать пользователя?',
    showBookings: 'Показать брони', hideBookings: 'Скрыть брони',
    noUsers: 'Пользователей нет', passwordPlaceholder: 'Оставьте пустым чтобы не менять',
  },
  en: {
    title: 'Users', name: 'Name', email: 'Email', phone: 'Phone',
    role: 'Role', registered: 'Registered', bookings: 'Bookings',
    block: 'Block', unblock: 'Unblock', delete: 'Delete',
    makeAdmin: 'Make admin', makeUser: 'Make user',
    newPassword: 'New password', save: 'Save', cancel: 'Cancel',
    blocked: 'Blocked', noBookings: 'No bookings',
    deleteConfirm: 'Delete user permanently?',
    blockConfirm: 'Block this user?',
    showBookings: 'Show bookings', hideBookings: 'Hide bookings',
    noUsers: 'No users', passwordPlaceholder: 'Leave empty to keep current',
  },
  pl: {
    title: 'Użytkownicy', name: 'Imię', email: 'Email', phone: 'Telefon',
    role: 'Rola', registered: 'Zarejestrowany', bookings: 'Rezerwacje',
    block: 'Zablokuj', unblock: 'Odblokuj', delete: 'Usuń',
    makeAdmin: 'Zrób adminem', makeUser: 'Zrób użytkownikiem',
    newPassword: 'Nowe hasło', save: 'Zapisz', cancel: 'Anuluj',
    blocked: 'Zablokowany', noBookings: 'Brak rezerwacji',
    deleteConfirm: 'Usunąć użytkownika na zawsze?',
    blockConfirm: 'Zablokować tego użytkownika?',
    showBookings: 'Pokaż rezerwacje', hideBookings: 'Ukryj rezerwacje',
    noUsers: 'Brak użytkowników', passwordPlaceholder: 'Zostaw puste aby nie zmieniać',
  },
};

const STATUS_COLORS = {
  admin: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  user: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  blocked: 'bg-red-500/20 text-red-400 border-red-500/30',
};

function EditForm({ user, onSave, onCancel, l }) {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [password, setPassword] = useState('');

  return (
    <div className="mt-3 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-zinc-500">{l.name}</label>
          <input className="input-dark text-sm" value={name} onChange={e => setName(e.target.value)}/>
        </div>
        <div>
          <label className="text-xs text-zinc-500">{l.phone}</label>
          <input className="input-dark text-sm" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+48..."/>
        </div>
      </div>
      <div>
        <label className="text-xs text-zinc-500">{l.newPassword}</label>
        <input className="input-dark text-sm" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={l.passwordPlaceholder}/>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={() => onSave({ name, phone, new_password: password || undefined })} className="btn-gold text-xs px-3 py-1.5 flex items-center gap-1"><Check size={12}/>{l.save}</button>
        <button onClick={onCancel} className="btn-ghost text-xs px-3 py-1.5">{l.cancel}</button>
      </div>
    </div>
  );
}

function UserBookings({ userId, API, authHeaders, l }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/users/${userId}/bookings`, { headers: authHeaders })
      .then(r => setBookings(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-xs text-zinc-500 py-2">...</div>;
  if (!bookings.length) return <div className="text-xs text-zinc-500 py-2">{l.noBookings}</div>;

  return (
    <div className="mt-2 space-y-1.5">
      {bookings.map(b => (
        <div key={b.id} className="p-2 rounded-lg bg-white/5 text-xs text-zinc-400 flex justify-between">
          <span>{b.carName}</span>
          <span>{b.date} — {b.returnDate}</span>
          <span className="text-yellow-400">{b.total} {b.currency}</span>
          <span className="text-zinc-500">{b.status}</span>
        </div>
      ))}
    </div>
  );
}

export function UsersModal({ onClose }) {
  const { API, authHeaders, lang } = useApp();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [showBookings, setShowBookings] = useState(null);
  const [search, setSearch] = useState('');

  const l = LABELS[lang] || LABELS.ru;

  const load = async () => {
    try {
      const r = await axios.get(`${API}/users`, { headers: authHeaders });
      setUsers(r.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const update = async (id, data) => {
    await axios.put(`${API}/users/${id}`, data, { headers: authHeaders });
    setEditing(null);
    await load();
  };

  const deleteUser = async (id) => {
    if (!window.confirm(l.deleteConfirm)) return;
    await axios.delete(`${API}/users/${id}`, { headers: authHeaders });
    await load();
  };

  const toggleBlock = async (user) => {
    if (!user.blocked && !window.confirm(l.blockConfirm)) return;
    await update(user.id, { blocked: !user.blocked });
  };

  const toggleRole = async (user) => {
    await update(user.id, { role: user.role === 'admin' ? 'user' : 'admin' });
  };

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.includes(search)
  );

  return (
    <div className="overlay" onClick={onClose} data-testid="users-modal">
      <div className="modal-card max-w-4xl p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18}/></button>
        <h3 className="font-display text-2xl font-bold gold-gradient mb-4">{l.title}</h3>

        <input
          className="input-dark text-sm mb-4 w-full"
          placeholder="🔍 Search..."
          value={search} onChange={e => setSearch(e.target.value)}
        />

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {loading && <div className="text-zinc-500 text-sm">...</div>}
          {!loading && filtered.length === 0 && <div className="text-zinc-500 text-sm py-8 text-center">{l.noUsers}</div>}

          {filtered.map(u => (
            <div key={u.id} className={`p-4 rounded-xl border text-sm ${u.blocked ? 'bg-red-500/5 border-red-500/20' : 'bg-white/5 border-white/10'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-zinc-100">{u.name || '—'}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${u.blocked ? STATUS_COLORS.blocked : STATUS_COLORS[u.role] || STATUS_COLORS.user}`}>
                      {u.blocked ? l.blocked : u.role}
                    </span>
                  </div>
                  <div className="text-zinc-500 text-xs mt-0.5">{u.email}</div>
                  {u.phone && <div className="text-zinc-500 text-xs">{u.phone}</div>}
                </div>

                <div className="flex gap-1.5 flex-shrink-0 flex-wrap justify-end">
                  <button onClick={() => setEditing(editing === u.id ? null : u.id)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-[11px] font-semibold transition">
                    <Edit2 size={11}/> {l.name}
                  </button>
                  <button onClick={() => toggleRole(u)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 text-[11px] font-semibold transition">
                    {u.role === 'admin' ? <User size={11}/> : <Shield size={11}/>}
                    {u.role === 'admin' ? l.makeUser : l.makeAdmin}
                  </button>
                  <button onClick={() => toggleBlock(u)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition ${u.blocked ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'}`}>
                    {u.blocked ? <Unlock size={11}/> : <Lock size={11}/>}
                    {u.blocked ? l.unblock : l.block}
                  </button>
                  <button onClick={() => setShowBookings(showBookings === u.id ? null : u.id)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-500/20 text-zinc-400 hover:bg-zinc-500/30 text-[11px] font-semibold transition">
                    {showBookings === u.id ? <ChevronUp size={11}/> : <ChevronDown size={11}/>}
                    {l.bookings}
                  </button>
                  <button onClick={() => deleteUser(u.id)}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-semibold transition">
                    <Trash2 size={11}/> {l.delete}
                  </button>
                </div>
              </div>

              {editing === u.id && (
                <EditForm user={u} l={l} onSave={(data) => update(u.id, data)} onCancel={() => setEditing(null)}/>
              )}

              {showBookings === u.id && (
                <UserBookings userId={u.id} API={API} authHeaders={authHeaders} l={l}/>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
