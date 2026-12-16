import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, CheckCircle, XCircle, RefreshCw, BadgeCheck } from 'lucide-react';
import { useApp } from '../AppContext';

const STATUS_COLORS = {
  pending:   'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  paid:      'bg-blue-500/20 text-blue-400 border-blue-500/30',
  active:    'bg-green-500/20 text-green-400 border-green-500/30',
  returned:  'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const CARD_COLORS = {
  pending:   'bg-yellow-500/5 border-yellow-500/20',
  paid:      'bg-blue-500/5 border-blue-500/20',
  active:    'bg-green-500/5 border-green-500/20',
  returned:  'bg-white/5 border-white/10',
  cancelled: 'bg-red-500/5 border-red-500/10',
};

export function BookingsModal({ onClose, onCountChange }) {
  const { API, authHeaders, t } = useApp();
  const b = t.bookings;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    try {
      const r = await axios.get(`${API}/bookings`, { headers: authHeaders });
      setItems(r.data);
      const pending = r.data.filter(i => i.status === 'pending').length;
      if (onCountChange) onCountChange(pending);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const changeStatus = async (id, status) => {
    if (updating) return;
    setUpdating(id + status);
    try {
      await axios.post(`${API}/bookings/${id}/status?status=${status}`, {}, { headers: authHeaders });
      await load();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || err.message));
    }
    setUpdating(null);
  };

  const STATUS_LABELS = {
    pending:   b.statusPending,
    paid:      b.statusPaid,
    active:    b.statusActive,
    returned:  b.statusReturned,
    cancelled: b.statusCancelled,
  };

  const RENTAL_LABELS = {
    lease:         b.typeRent,
    rent:          b.typeLease,
    taxi_monthly:  b.typeTaxi,
  };

  const filtered = filter === 'all' ? items : items.filter(i => i.status === filter);

  const counts = {
    all:       items.length,
    pending:   items.filter(i => i.status === 'pending').length,
    active:    items.filter(i => i.status === 'active').length,
    returned:  items.filter(i => i.status === 'returned').length,
    cancelled: items.filter(i => i.status === 'cancelled').length,
  };

  const filters = [
    { key: 'all',       label: b.all },
    { key: 'pending',   label: b.new },
    { key: 'active',    label: b.active },
    { key: 'returned',  label: b.finished },
    { key: 'cancelled', label: b.cancelled },
  ];

  return (
    <div className="overlay" onClick={onClose} data-testid="bookings-modal">
      <div className="modal-card max-w-4xl p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5">
          <X size={18}/>
        </button>

        <h3 className="font-display text-2xl font-bold gold-gradient">{b.title}</h3>

        {/* Фильтры */}
        <div className="flex gap-2 mt-4 flex-wrap">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition flex items-center gap-1
                ${filter === f.key ? 'gold-bg text-black' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}
            >
              {f.label}
              {counts[f.key] > 0 && (
                <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center
                  ${filter === f.key ? 'bg-black/20 text-black' : 'bg-white/10 text-zinc-300'}`}>
                  {counts[f.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Список */}
        <div className="mt-4 space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {loading && <div className="text-zinc-500 text-sm text-center py-8">{b.loading}</div>}
          {!loading && filtered.length === 0 && (
            <div className="text-zinc-500 text-sm py-8 text-center">{b.noneFound}</div>
          )}

          {filtered.map((item, i) => (
            <div
              key={item.id || i}
              className={`p-4 rounded-xl border text-sm transition ${CARD_COLORS[item.status] || CARD_COLORS.pending}`}
            >
              {/* Шапка */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-zinc-100 text-base">{item.carName || '—'}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_COLORS[item.status] || STATUS_COLORS.pending}`}>
                    {STATUS_LABELS[item.status] || item.status}
                  </span>
                </div>

                {/* Кнопки управления */}
                <div className="flex gap-1.5 flex-shrink-0 flex-wrap justify-end">

                  {/* ОПЛАЧЕНО → Подтвердить / Отменить */}
                  {item.status === 'paid' && (
                    <>
                      <button
                        onClick={() => changeStatus(item.id, 'active')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <CheckCircle size={12}/> {b.confirm}
                      </button>
                      <button
                        onClick={() => changeStatus(item.id, 'cancelled')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <XCircle size={12}/> {b.cancel}
                      </button>
                    </>
                  )}

                  {/* НОВАЯ → Принять / Отменить */}
                  {item.status === 'pending' && (
                    <>
                      <button
                        onClick={() => changeStatus(item.id, 'active')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <CheckCircle size={12}/> {b.accept}
                      </button>
                      <button
                        onClick={() => changeStatus(item.id, 'cancelled')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <XCircle size={12}/> {b.cancel}
                      </button>
                    </>
                  )}

                  {/* АКТИВНА → Завершить / Отменить */}
                  {item.status === 'active' && (
                    <>
                      <button
                        onClick={() => changeStatus(item.id, 'returned')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <BadgeCheck size={12}/> {b.finish}
                      </button>
                      <button
                        onClick={() => changeStatus(item.id, 'cancelled')}
                        disabled={!!updating}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        <XCircle size={12}/> {b.cancel}
                      </button>
                    </>
                  )}

                  {/* ЗАВЕРШЕНА / ОТМЕНЕНА → Восстановить */}
                  {(item.status === 'returned' || item.status === 'cancelled') && (
                    <button
                      onClick={() => changeStatus(item.id, item.status === 'returned' ? 'active' : 'pending')}
                      disabled={!!updating}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-500/20 text-zinc-400 hover:bg-zinc-500/30 text-[11px] font-semibold transition disabled:opacity-50"
                    >
                      <RefreshCw size={12}/> {b.restore}
                    </button>
                  )}

                </div>
              </div>

              {/* Детали */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-zinc-400">
                <div><span className="text-zinc-600">{b.client}:</span> {item.name || '—'}</div>
                <div>
                  <span className="text-zinc-600">{b.phone}:</span>{' '}
                  <a href={`tel:${item.phone}`} className="text-yellow-400 hover:underline">{item.phone || '—'}</a>
                </div>
                <div><span className="text-zinc-600">{b.start}:</span> {item.date || '—'}</div>
                <div><span className="text-zinc-600">{b.returnDate}:</span> {item.returnDate || '—'}</div>
                <div><span className="text-zinc-600">{b.days}:</span> {item.days || '—'}</div>
                <div><span className="text-zinc-600">{b.amount}:</span> <span className="text-yellow-400 font-semibold">{item.total || '—'} {item.currency || ''}</span></div>
                {item.pickup && <div><span className="text-zinc-600">{b.pickup}:</span> {item.pickup}</div>}
                {item.address && <div className="col-span-2"><span className="text-zinc-600">{b.address}:</span> {item.address}</div>}
                {item.rentalType && <div><span className="text-zinc-600">{b.type}:</span> {RENTAL_LABELS[item.rentalType] || item.rentalType}</div>}
                <div><span className="text-zinc-600">{b.payment}:</span>{' '}{item.status === 'paid' || item.status === 'active' || item.paidAt ? <span className="text-green-400 font-semibold">💳 {b.paymentCard}</span> : <span className="text-zinc-400">⏳ {b.paymentPending}</span>}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
