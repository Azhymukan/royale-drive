import React, { useState } from 'react';
import axios from 'axios';
import { X } from 'lucide-react';
import { useApp } from '../AppContext';
import PaymentModal from './PaymentModal';

const LABELS = {
  ru: {
    created: 'Бронь создана!',
    payNow: 'Оплатите сейчас, чтобы подтвердить',
    payCard: 'Оплатить картой',
    later: 'Позже',
    loginNote: 'Войдите или зарегистрируйтесь, чтобы оплатить онлайн и отслеживать бронь в личном кабинете',
    ok: 'Понятно',
    agree1: 'Я согласен с ',
    agreeLink1: 'условиями аренды',
    agree2: ' и ',
    agreeLink2: 'политикой конфиденциальности',
  },
  en: {
    created: 'Booking created!',
    payNow: 'Pay now to confirm',
    payCard: 'Pay by card',
    later: 'Later',
    loginNote: 'Sign in or register to pay online and track your booking in your profile',
    ok: 'Got it',
    agree1: 'I agree to the ',
    agreeLink1: 'rental terms',
    agree2: ' and ',
    agreeLink2: 'privacy policy',
  },
  pl: {
    created: 'Rezerwacja utworzona!',
    payNow: 'Zapłać teraz, aby potwierdzić',
    payCard: 'Zapłać kartą',
    later: 'Później',
    loginNote: 'Zaloguj się lub zarejestruj, aby płacić online i śledzić rezerwację w profilu',
    ok: 'Rozumiem',
    agree1: 'Zgadzam się z ',
    agreeLink1: 'warunkami wynajmu',
    agree2: ' i ',
    agreeLink2: 'polityką prywatności',
  },
};

export default function BookingModal({ car, rentalType, days, forTaxi, total, withDelivery, onClose, onSuccess }) {
  const { t, API, currency, fmt, authHeaders, user, lang } = useApp();
  const l = LABELS[lang] || LABELS.ru;
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', date: '', time: '', pickup: withDelivery ? 'delivery' : 'office', address: '', deliveryTime: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [showPay, setShowPay] = useState(false);

  const change = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await axios.post(`${API}/bookings`, {
        carId: car.id, carName: car.name,
        name: form.name, phone: form.phone, date: form.date, time: form.time,
        pickup: form.pickup, address: form.pickup === 'delivery' ? form.address : null,
        deliveryTime: form.pickup === 'delivery' ? form.deliveryTime : null,
        rentalType, days, forTaxi, total, currency,
      }, { headers: authHeaders });
      setBookingId(r.data.id);
      setDone(true);
    } catch (err) {
      alert('Error: ' + (err.response?.data?.detail || err.message));
    } finally { setLoading(false); }
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="booking-modal">
      <div className="modal-card max-w-md p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18} /></button>
        <h3 className="font-display text-2xl font-bold gold-gradient">{t.booking.title}</h3>
        <div className="text-sm text-zinc-400 mt-1">{car.name} • {days} {t.modal.days} • <span className="text-yellow-400 font-semibold">{fmt(total)}</span></div>

        {done ? (
          <div className="mt-6 text-center py-6" data-testid="booking-success">
            <div className="text-5xl mb-3">✓</div>
            <div className="text-green-400 font-semibold">{l.created}</div>
            {user ? (
              <>
                <div className="text-xs text-zinc-400 mt-2">{l.payNow}</div>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => setShowPay(true)} className="btn-gold flex-1" data-testid="proceed-to-pay">{l.payCard}</button>
                  <button onClick={() => onSuccess?.()} className="btn-ghost flex-1">{l.later}</button>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs text-zinc-400 mt-2">{l.loginNote}</div>
                <button onClick={() => onSuccess?.()} className="btn-gold mt-4 w-full">{l.ok}</button>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-zinc-400">{t.booking.date}</label><input data-testid="booking-date" required type="date" className="input-dark" value={form.date} onChange={e => change('date', e.target.value)} /></div>
              <div><label className="text-xs text-zinc-400">{t.booking.time}</label><input data-testid="booking-time" required type="time" className="input-dark" value={form.time} onChange={e => change('time', e.target.value)} /></div>
            </div>
            <div>
              <label className="text-xs text-zinc-400">{t.booking.pickup}</label>
              <select className="input-dark" value={form.pickup} onChange={e => change('pickup', e.target.value)} data-testid="booking-pickup">
                <option value="office">{t.booking.office}</option>
                <option value="airport">{t.booking.airport}</option>
                <option value="delivery">{t.booking.delivery} (+150 zł)</option>
              </select>
            </div>
            {form.pickup === 'delivery' && (
              <>
                <div><label className="text-xs text-zinc-400">{t.booking.address}</label><input data-testid="booking-address" required className="input-dark" value={form.address} onChange={e => change('address', e.target.value)} placeholder="ul. Marszałkowska 128, Warszawa" /></div>
                <div><label className="text-xs text-zinc-400">{t.booking.deliveryTime}</label><input data-testid="booking-delivery-time" required type="time" className="input-dark" value={form.deliveryTime} onChange={e => change('deliveryTime', e.target.value)} /></div>
              </>
            )}
            <div><label className="text-xs text-zinc-400">{t.booking.name}</label><input data-testid="booking-name" required className="input-dark" value={form.name} onChange={e => change('name', e.target.value)} /></div>
            <div><label className="text-xs text-zinc-400">{t.booking.phone}</label><input data-testid="booking-phone" required className="input-dark" value={form.phone} onChange={e => change('phone', e.target.value)} placeholder="+48 ..." /></div>
            <label className="flex items-start gap-2 cursor-pointer mt-1">
              <input type="checkbox" required className="accent-yellow-500 mt-0.5 flex-shrink-0" data-testid="booking-agree" />
              <span className="text-xs text-zinc-400">
                {l.agree1}
                <a href="#" className="text-yellow-400 underline" onClick={e => e.preventDefault()}>{l.agreeLink1}</a>
                {l.agree2}
                <a href="#" className="text-yellow-400 underline" onClick={e => e.preventDefault()}>{l.agreeLink2}</a>
              </span>
            </label>
            <button type="submit" disabled={loading} className="btn-gold w-full mt-2" data-testid="booking-submit">{loading ? '...' : t.booking.submit}</button>
          </form>
        )}
      </div>
      {showPay && bookingId && (
        <PaymentModal bookingId={bookingId} amount={Math.round(total)} currency={currency}
          onClose={() => setShowPay(false)}
          onPaid={() => { setShowPay(false); onSuccess?.(); }} />
      )}
    </div>
  );
}
