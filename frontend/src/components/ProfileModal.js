import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { X, Car, CreditCard, MessageCircle, Award, Send, Calendar, Trash2 } from 'lucide-react';
import { useApp } from '../AppContext';

function getSupportSessionId(userId) { return `support_${userId}`; }

const PL = {
  ru: {
    myBookings: 'Мои брони', payments: 'Платежи', cards: 'Карты', support: 'Поддержка',
    points: 'баллов', logout: 'Выйти',
    loading: 'Загрузка...', noBookings: 'У вас пока нет бронирований',
    start: 'Старт', returnDate: 'Вернуть', days: 'дней',
    office: 'Офис', airport: 'Аэропорт', delivery: 'Доставка',
    taxiWeekly: '💼 Еженедельный платёж за такси', toPay: 'К оплате', until: 'до',
    today: 'сегодня', inDays: 'через', daysShort: 'д.', overdue: 'просрочено!',
    payWeek: 'Оплатить неделю', pay: 'Оплатить', firstWeek: 'Первая неделя', extend: 'Продлить',
    statusPending: 'Ожидает оплаты', statusPaid: 'Оплачено', statusActive: 'В аренде',
    statusReturned: 'Возвращено', statusCancelled: 'Отменено',
    noPayments: 'Платежей пока нет', card: 'Карта',
    noCards: 'Сохранённых карт пока нет.\nКарта будет сохранена после первого платежа.',
    deleteCard: 'Удалить карту?', deleteBtn: 'Удалить',
    supportDesc: 'Опишите проблему с машиной, и наш менеджер ответит вам.',
    noMessages: 'Сообщений пока нет', msgPlaceholder: 'Опишите проблему...',
    extendTitle: 'Продлить аренду', extraDays: 'Дополнительно дней',
    extendDiscount: '💡 При продлении действует скидка 15% на доплату',
    extendBtn: 'Продлить', extendDone: 'Аренда продлена!',
    newReturn: 'Новая дата возврата', extraCost: 'Доплата', total: 'Итого', done: 'Готово',
    extendError: 'Ошибка',
  },
  en: {
    myBookings: 'My bookings', payments: 'Payments', cards: 'Cards', support: 'Support',
    points: 'points', logout: 'Sign out',
    loading: 'Loading...', noBookings: 'You have no bookings yet',
    start: 'Start', returnDate: 'Return', days: 'days',
    office: 'Office', airport: 'Airport', delivery: 'Delivery',
    taxiWeekly: '💼 Weekly taxi payment', toPay: 'Amount', until: 'until',
    today: 'today', inDays: 'in', daysShort: 'd.', overdue: 'overdue!',
    payWeek: 'Pay week', pay: 'Pay', firstWeek: 'First week', extend: 'Extend',
    statusPending: 'Awaiting payment', statusPaid: 'Paid', statusActive: 'Active',
    statusReturned: 'Returned', statusCancelled: 'Cancelled',
    noPayments: 'No payments yet', card: 'Card',
    noCards: 'No saved cards yet.\nA card will be saved after your first payment.',
    deleteCard: 'Delete card?', deleteBtn: 'Delete',
    supportDesc: 'Describe your issue and our manager will respond.',
    noMessages: 'No messages yet', msgPlaceholder: 'Describe your issue...',
    extendTitle: 'Extend rental', extraDays: 'Additional days',
    extendDiscount: '💡 15% discount applies on extension',
    extendBtn: 'Extend', extendDone: 'Rental extended!',
    newReturn: 'New return date', extraCost: 'Extra cost', total: 'Total', done: 'Done',
    extendError: 'Error',
  },
  pl: {
    myBookings: 'Moje rezerwacje', payments: 'Płatności', cards: 'Karty', support: 'Wsparcie',
    points: 'punktów', logout: 'Wyloguj',
    loading: 'Ładowanie...', noBookings: 'Nie masz jeszcze rezerwacji',
    start: 'Start', returnDate: 'Zwrot', days: 'dni',
    office: 'Biuro', airport: 'Lotnisko', delivery: 'Dostawa',
    taxiWeekly: '💼 Tygodniowa opłata taxi', toPay: 'Do zapłaty', until: 'do',
    today: 'dzisiaj', inDays: 'za', daysShort: 'dni', overdue: 'zaległy!',
    payWeek: 'Zapłać tydzień', pay: 'Zapłać', firstWeek: 'Pierwszy tydzień', extend: 'Przedłuż',
    statusPending: 'Oczekuje płatności', statusPaid: 'Opłacona', statusActive: 'Aktywna',
    statusReturned: 'Zwrócona', statusCancelled: 'Anulowana',
    noPayments: 'Brak płatności', card: 'Karta',
    noCards: 'Brak zapisanych kart.\nKarta zostanie zapisana po pierwszej płatności.',
    deleteCard: 'Usunąć kartę?', deleteBtn: 'Usuń',
    supportDesc: 'Opisz problem, a nasz menedżer odpowie.',
    noMessages: 'Brak wiadomości', msgPlaceholder: 'Opisz problem...',
    extendTitle: 'Przedłuż wynajem', extraDays: 'Dodatkowe dni',
    extendDiscount: '💡 15% rabat przy przedłużeniu',
    extendBtn: 'Przedłuż', extendDone: 'Wynajem przedłużony!',
    newReturn: 'Nowa data zwrotu', extraCost: 'Dopłata', total: 'Razem', done: 'Gotowe',
    extendError: 'Błąd',
  },
};

function BookingsTab({ onPay, onExtend }) {
  const { API, authHeaders, fmt, currency, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await axios.get(`${API}/me/bookings`, { headers: authHeaders });
      setItems(r.data);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const statusColors = {
    pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    paid: 'bg-green-500/20 text-green-300 border-green-500/30',
    active: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    returned: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
    cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
  };

  const statusLabels = {
    pending: l.statusPending, paid: l.statusPaid, active: l.statusActive,
    returned: l.statusReturned, cancelled: l.statusCancelled,
  };

  const pickupLabel = (p) => ({ office: l.office, airport: l.airport, delivery: l.delivery }[p] || p);

  if (loading) return <div className="text-zinc-500 text-sm py-8 text-center">{l.loading}</div>;
  if (!items.length) return <div className="text-zinc-500 text-sm py-12 text-center">{l.noBookings}</div>;

  return (
    <div className="space-y-3" data-testid="my-bookings-list">
      {items.map(b => {
        const isTaxi = b.forTaxi;
        const today = new Date();
        const nextDate = b.nextPaymentDate ? new Date(b.nextPaymentDate) : null;
        const daysToNext = nextDate ? Math.ceil((nextDate - today) / (1000 * 60 * 60 * 24)) : null;
        const overdueOrSoon = daysToNext !== null && daysToNext <= 3;
        return (
          <div key={b.id} className="p-4 rounded-2xl bg-white/5 border border-white/10" data-testid={`my-booking-${b.id}`}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Car size={14} className="text-yellow-500" />
                  <span className="font-display text-lg font-bold">{b.carName}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusColors[b.status] || statusColors.pending}`} data-testid={`booking-status-${b.id}`}>
                    {statusLabels[b.status] || b.status}
                  </span>
                  {isTaxi && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-500/20 text-green-300 border border-green-500/30">TAXI</span>}
                </div>
                <div className="text-xs text-zinc-400 mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                  <span className="flex items-center gap-1.5"><Calendar size={12} className="text-yellow-500" />{l.start}: {b.date} в {b.time}</span>
                  <span className="flex items-center gap-1.5"><Calendar size={12} className="text-yellow-500" />{l.returnDate}: <b className="text-yellow-300">{b.returnDate}</b></span>
                  <span>📅 {b.days} {l.days}</span>
                  <span>📍 {pickupLabel(b.pickup)}{b.address ? ` (${b.address})` : ''}</span>
                </div>
                {isTaxi && b.weeklyPayment && (
                  <div className={`mt-3 p-2.5 rounded-xl border ${overdueOrSoon ? 'bg-red-500/10 border-red-500/40 animate-pulse' : 'bg-yellow-500/10 border-yellow-700/40'}`} data-testid={`taxi-payment-${b.id}`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="text-xs">
                        <div className="font-semibold text-yellow-300">{l.taxiWeekly}</div>
                        <div className="text-zinc-400 mt-0.5">
                          {l.toPay}: <b className="text-yellow-300">{b.weeklyPayment} {b.currency}</b>
                          {b.nextPaymentDate && (
                            <> • {l.until} <b className={overdueOrSoon ? 'text-red-300' : 'text-yellow-300'}>{b.nextPaymentDate}</b>
                              {daysToNext !== null && daysToNext >= 0 && <> ({daysToNext === 0 ? l.today : `${l.inDays} ${daysToNext} ${l.daysShort}`})</>}
                              {daysToNext !== null && daysToNext < 0 && <span className="text-red-400 font-bold"> · {l.overdue}</span>}
                            </>
                          )}
                        </div>
                      </div>
                      <button onClick={() => onPay({ ...b, total: b.weeklyPayment })} className="btn-gold text-xs px-3 py-1.5" data-testid={`pay-weekly-${b.id}`}>{l.payWeek}</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="font-display text-xl font-bold gold-gradient">{b.total} {b.currency}</div>
                <div className="flex gap-2 mt-2 justify-end">
                  {b.status === 'pending' && !isTaxi && (
                    <button onClick={() => onPay(b)} className="btn-gold text-xs px-3 py-1.5" data-testid={`pay-booking-${b.id}`}>{l.pay}</button>
                  )}
                  {b.status === 'pending' && isTaxi && (
                    <button onClick={() => onPay({ ...b, total: b.weeklyPayment })} className="btn-gold text-xs px-3 py-1.5" data-testid={`pay-first-week-${b.id}`}>{l.firstWeek}</button>
                  )}
                  {(b.status === 'paid' || b.status === 'active') && !isTaxi && (
                    <button onClick={() => onExtend(b, load)} className="btn-ghost text-xs px-3 py-1.5" data-testid={`extend-booking-${b.id}`}>{l.extend}</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PaymentsTab() {
  const { API, authHeaders, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const [items, setItems] = useState([]);
  useEffect(() => {
    axios.get(`${API}/me/payments`, { headers: authHeaders }).then(r => setItems(r.data)).catch(() => {});
  }, []);
  if (!items.length) return <div className="text-zinc-500 text-sm py-12 text-center">{l.noPayments}</div>;
  return (
    <div className="space-y-2" data-testid="my-payments-list">
      {items.map(p => (
        <div key={p.id} className="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/10">
          <div>
            <div className="text-sm font-semibold">{l.card} •••• {p.cardLast4}</div>
            <div className="text-xs text-zinc-500">{new Date(p.created_at).toLocaleString(lang === 'ru' ? 'ru-RU' : lang === 'pl' ? 'pl-PL' : 'en-GB')}</div>
          </div>
          <div className="text-yellow-400 font-bold">{p.amount} {p.currency}</div>
        </div>
      ))}
    </div>
  );
}

function CardsTab() {
  const { API, authHeaders, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const [items, setItems] = useState([]);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    axios.get(`${API}/me/cards`, { headers: authHeaders }).then(r => setItems(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const deleteCard = async (card) => {
    if (!window.confirm(l.deleteCard)) return;
    setDeleting(card.id);
    try {
      await axios.delete(`${API}/me/cards/${card.id}`, { headers: authHeaders });
      load();
    } catch {}
    setDeleting(null);
  };

  if (!items.length) return (
    <div className="text-zinc-500 text-sm py-12 text-center whitespace-pre-line">{l.noCards}</div>
  );

  return (
    <div className="space-y-4" data-testid="my-cards-list">
      {items.map((c, i) => (
        <div key={c.id || i} className="relative group">
          <div className="relative h-44 rounded-2xl p-5 overflow-hidden shadow-2xl select-none"
            style={{ background: 'linear-gradient(135deg, #0f0f0f 0%, #1c1400 40%, #3d2f00 70%, #d4af37 150%)' }}>
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full" style={{ background: 'rgba(212,175,55,0.12)' }} />
            <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full" style={{ background: 'rgba(212,175,55,0.07)' }} />
            <div className="flex justify-between items-start relative z-10">
              <div className="text-[10px] tracking-widest font-bold text-yellow-400 opacity-80">ROYALE DRIVE</div>
              <div className="flex gap-1">
                <div className="w-7 h-7 rounded-full" style={{ background: 'rgba(212,175,55,0.6)' }} />
                <div className="w-7 h-7 rounded-full -ml-3" style={{ background: 'rgba(212,175,55,0.4)' }} />
              </div>
            </div>
            <div className="mt-4 w-10 h-7 rounded-md relative z-10" style={{ background: 'linear-gradient(135deg, #d4af37, #a08020)' }} />
            <div className="mt-3 text-lg tracking-[0.25em] font-mono text-white relative z-10">•••• •••• •••• {c.last4}</div>
            <div className="mt-2 flex justify-between items-end relative z-10">
              <div>
                <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Card Holder</div>
                <div className="text-xs text-zinc-200 uppercase tracking-wider font-semibold">{c.name}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Expires</div>
                <div className="text-xs text-zinc-200 font-semibold">{c.expiry}</div>
              </div>
            </div>
          </div>
          <button onClick={() => deleteCard(c)} disabled={deleting === c.id}
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/80 hover:bg-red-500 text-white text-xs font-semibold backdrop-blur-sm shadow-lg">
            <Trash2 size={12} />
            {deleting === c.id ? '...' : l.deleteBtn}
          </button>
        </div>
      ))}
    </div>
  );
}

function SupportChatTab() {
  const { API, user, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const sessionId = getSupportSessionId(user.id);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const endRef = useRef(null);

  const load = async () => {
    const r = await axios.get(`${API}/chat/${sessionId}`);
    setMsgs(r.data);
  };
  useEffect(() => {
    load();
    const it = setInterval(load, 5000);
    return () => clearInterval(it);
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = async () => {
    if (!text.trim()) return;
    await axios.post(`${API}/chat`, { sessionId, sender: 'user', name: user.name, message: `[Поддержка] ${text.trim()}` });
    setText('');
    await load();
  };

  return (
    <div className="flex flex-col" style={{ height: '50vh' }}>
      <div className="text-xs text-zinc-400 mb-2">{l.supportDesc}</div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-black/30 rounded-xl" data-testid="support-chat-thread">
        {!msgs.length && <div className="text-zinc-500 text-sm py-6 text-center">{l.noMessages}</div>}
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${m.sender === 'user' ? 'gold-bg text-black' : 'bg-white/10 text-zinc-100'}`}>
              {m.message.replace(/^\[Поддержка\]\s*/, '')}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="flex gap-2 mt-2">
        <input className="input-dark flex-1" placeholder={l.msgPlaceholder} value={text}
          onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} data-testid="support-input" />
        <button onClick={send} className="btn-gold px-4" data-testid="support-send"><Send size={16} /></button>
      </div>
    </div>
  );
}

export default function ProfileModal({ onClose, onPay }) {
  const { user, logout, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const [tab, setTab] = useState('bookings');
  const [extendFor, setExtendFor] = useState(null);

  const tabs = [
    { id: 'bookings', label: l.myBookings, icon: Car },
    { id: 'payments', label: l.payments, icon: CreditCard },
    { id: 'cards', label: l.cards, icon: CreditCard },
    { id: 'support', label: l.support, icon: MessageCircle },
  ];

  return (
    <div className="overlay" onClick={onClose} data-testid="profile-modal">
      <div className="modal-card max-w-3xl p-0 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/5"><X size={18} /></button>

        <div className="px-6 py-5 border-b border-yellow-700/20 flex items-center gap-4 flex-wrap">
          <div className="w-14 h-14 rounded-full gold-bg flex items-center justify-center text-black text-2xl font-bold">
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display text-2xl font-bold">{user.name}</div>
            <div className="text-xs text-zinc-400 truncate">{user.email}{user.phone ? ` • ${user.phone}` : ''}</div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-yellow-700/40 bg-yellow-500/10" data-testid="loyalty-badge">
            <Award size={14} className="text-yellow-400" />
            <span className="font-bold text-yellow-300">{user.loyaltyPoints || 0}</span>
            <span className="text-xs text-zinc-400">{l.points}</span>
          </div>
          <button onClick={() => { logout(); onClose(); }} className="btn-ghost text-sm" data-testid="profile-logout">{l.logout}</button>
        </div>

        <div className="px-6 pt-4 flex gap-1 flex-wrap border-b border-white/5">
          {tabs.map(tt => {
            const Icon = tt.icon;
            return (
              <button key={tt.id} onClick={() => setTab(tt.id)}
                data-testid={`profile-tab-${tt.id}`}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 flex items-center gap-1.5 transition ${tab === tt.id ? 'border-yellow-500 text-yellow-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}>
                <Icon size={14} />{tt.label}
              </button>
            );
          })}
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {tab === 'bookings' && <BookingsTab onPay={onPay} onExtend={(b, reload) => setExtendFor({ b, reload })} />}
          {tab === 'payments' && <PaymentsTab />}
          {tab === 'cards' && <CardsTab />}
          {tab === 'support' && <SupportChatTab />}
        </div>
      </div>
      {extendFor && <ExtendModal booking={extendFor.b} reload={extendFor.reload} onClose={() => setExtendFor(null)} />}
    </div>
  );
}

function ExtendModal({ booking, reload, onClose }) {
  const { API, authHeaders, lang } = useApp();
  const l = PL[lang] || PL.ru;
  const [extra, setExtra] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async () => {
    setLoading(true);
    try {
      const r = await axios.post(`${API}/bookings/${booking.id}/extend`, { extraDays: extra }, { headers: authHeaders });
      setResult(r.data);
      await reload();
    } catch { alert(l.extendError); }
    finally { setLoading(false); }
  };

  return (
    <div className="overlay" onClick={onClose} style={{ zIndex: 90 }} data-testid="extend-modal">
      <div className="modal-card max-w-sm p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18} /></button>
        <h3 className="font-display text-xl font-bold gold-gradient">{l.extendTitle}</h3>
        <div className="text-sm text-zinc-400 mt-1">{booking.carName}</div>
        {!result ? (
          <>
            <div className="mt-5">
              <label className="text-xs text-zinc-400">{l.extraDays}</label>
              <div className="flex gap-2 mt-1">
                {[1, 3, 7, 14, 30].map(d => (
                  <button key={d} onClick={() => setExtra(d)} className={`flex-1 py-2 rounded-lg text-xs font-bold ${extra === d ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'}`} data-testid={`extend-days-${d}`}>+{d}</button>
                ))}
              </div>
            </div>
            <div className="mt-4 p-3 rounded-xl bg-yellow-500/5 border border-yellow-700/20 text-xs text-zinc-400">{l.extendDiscount}</div>
            <button onClick={submit} disabled={loading} className="btn-gold w-full mt-4" data-testid="extend-submit">{loading ? '...' : l.extendBtn}</button>
          </>
        ) : (
          <div className="mt-6 text-center" data-testid="extend-success">
            <div className="text-4xl">✓</div>
            <div className="text-green-400 font-semibold mt-2">{l.extendDone}</div>
            <div className="text-sm text-zinc-300 mt-3 space-y-1">
              <div>{l.newReturn}: <b className="text-yellow-300">{result.newReturnDate}</b></div>
              <div>{l.extraCost}: <b>{Math.round(result.extraCost)} PLN</b></div>
              <div>{l.total}: <b>{Math.round(result.newTotal)} PLN</b></div>
            </div>
            <button onClick={onClose} className="btn-gold w-full mt-4">{l.done}</button>
          </div>
        )}
      </div>
    </div>
  );
}
