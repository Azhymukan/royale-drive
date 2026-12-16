import React, { useState } from 'react';
import axios from 'axios';
import { X, CreditCard, Loader2, Check } from 'lucide-react';
import { useApp } from '../AppContext';

const LABELS = {
  ru: {
    title: 'Оплата картой', toPay: 'К оплате', cardNumber: 'Номер карты', cardName: 'Имя на карте',
    expiry: 'Срок', cvv: 'CVV', pay: 'Оплатить', demo: '🔒 Демо-режим — реальные деньги не списываются',
    processing: 'Обработка платежа...', processingNote: 'Не закрывайте окно',
    done: 'Оплачено!', doneNote: 'Бронь подтверждена. Скоро вы увидите её в личном кабинете.',
    error: 'Ошибка платежа', retry: 'Попробовать снова', payError: 'Ошибка платежа',
  },
  en: {
    title: 'Card payment', toPay: 'Amount', cardNumber: 'Card number', cardName: 'Cardholder name',
    expiry: 'Expiry', cvv: 'CVV', pay: 'Pay', demo: '🔒 Demo mode — no real charges',
    processing: 'Processing payment...', processingNote: 'Do not close the window',
    done: 'Paid!', doneNote: 'Booking confirmed. You will see it in your profile soon.',
    error: 'Payment error', retry: 'Try again', payError: 'Payment error',
  },
  pl: {
    title: 'Płatność kartą', toPay: 'Do zapłaty', cardNumber: 'Numer karty', cardName: 'Imię na karcie',
    expiry: 'Ważność', cvv: 'CVV', pay: 'Zapłać', demo: '🔒 Tryb demo — brak rzeczywistych opłat',
    processing: 'Przetwarzanie płatności...', processingNote: 'Nie zamykaj okna',
    done: 'Opłacono!', doneNote: 'Rezerwacja potwierdzona. Wkrótce zobaczysz ją w profilu.',
    error: 'Błąd płatności', retry: 'Spróbuj ponownie', payError: 'Błąd płatności',
  },
};

function maskCardNumber(v) {
  return v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function maskExpiry(v) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export default function PaymentModal({ bookingId, amount, currency, onClose, onPaid }) {
  const { API, authHeaders, lang } = useApp();
  const l = LABELS[lang] || LABELS.ru;
  const [card, setCard] = useState({ number: '4111 1111 1111 1111', name: '', expiry: '12/27', cvv: '' });
  const [stage, setStage] = useState('form');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setStage('processing');
    setErr('');
    try {
      await new Promise(r => setTimeout(r, 1600));
      const r = await axios.post(`${API}/bookings/${bookingId}/pay`, {
        bookingId, cardNumber: card.number, cardName: card.name, expiry: card.expiry, cvv: card.cvv,
      }, { headers: authHeaders });
      setStage('done');
      setTimeout(() => onPaid?.(r.data), 1500);
    } catch (e) {
      setStage('error');
      setErr(e.response?.data?.detail || l.payError);
    }
  };

  return (
    <div className="overlay" onClick={stage === 'processing' ? undefined : onClose} data-testid="payment-modal">
      <div className="modal-card max-w-md p-6 relative" onClick={e => e.stopPropagation()}>
        {stage !== 'processing' && stage !== 'done' && (
          <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18} /></button>
        )}

        <div className="flex items-center gap-2">
          <CreditCard className="text-yellow-500" size={22} />
          <h3 className="font-display text-2xl font-bold gold-gradient">{l.title}</h3>
        </div>
        <div className="text-sm text-zinc-400 mt-1">{l.toPay}: <span className="text-yellow-400 font-bold">{amount} {currency}</span></div>

        {stage === 'form' && (
          <>
            {/* Card preview */}
            <div className="mt-5 relative h-48 rounded-2xl p-5 overflow-hidden shadow-2xl" style={{ background: 'linear-gradient(135deg, #1a1a1a 0%, #3a2a00 60%, #d4af37 130%)' }}>
              <div className="text-xs text-yellow-300 tracking-widest font-semibold">ROYALE DRIVE</div>
              <div className="absolute top-5 right-5 w-12 h-8 rounded-md gold-bg opacity-90" />
              <div className="absolute bottom-16 left-5 text-lg tracking-[0.2em] font-mono">{card.number || '•••• •••• •••• ••••'}</div>
              <div className="absolute bottom-5 left-5 right-5 flex justify-between text-xs">
                <div>
                  <div className="text-yellow-200/60 text-[10px]">CARDHOLDER</div>
                  <div className="uppercase">{card.name || 'YOUR NAME'}</div>
                </div>
                <div className="text-right">
                  <div className="text-yellow-200/60 text-[10px]">EXPIRES</div>
                  <div>{card.expiry || 'MM/YY'}</div>
                </div>
              </div>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-3">
              <div>
                <label className="text-xs text-zinc-400">{l.cardNumber}</label>
                <input data-testid="pay-card-number" required className="input-dark font-mono" value={card.number}
                  onChange={e => setCard(c => ({ ...c, number: maskCardNumber(e.target.value) }))} placeholder="4111 1111 1111 1111" />
              </div>
              <div>
                <label className="text-xs text-zinc-400">{l.cardName}</label>
                <input data-testid="pay-card-name" required className="input-dark uppercase" value={card.name}
                  onChange={e => setCard(c => ({ ...c, name: e.target.value }))} placeholder="JAN KOWALSKI" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400">{l.expiry}</label>
                  <input data-testid="pay-card-expiry" required className="input-dark font-mono" value={card.expiry}
                    onChange={e => setCard(c => ({ ...c, expiry: maskExpiry(e.target.value) }))} placeholder="12/27" />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">{l.cvv}</label>
                  <input data-testid="pay-card-cvv" required type="password" maxLength={4} className="input-dark font-mono" value={card.cvv}
                    onChange={e => setCard(c => ({ ...c, cvv: e.target.value.replace(/\D/g, '') }))} placeholder="•••" />
                </div>
              </div>
              {err && <div className="text-red-400 text-sm" data-testid="pay-error">{err}</div>}
              <button type="submit" className="btn-gold w-full" data-testid="pay-submit">{l.pay} {amount} {currency}</button>
              <div className="text-[10px] text-zinc-500 text-center">{l.demo}</div>
            </form>
          </>
        )}

        {stage === 'processing' && (
          <div className="py-12 text-center" data-testid="pay-processing">
            <Loader2 className="animate-spin mx-auto text-yellow-500" size={48} />
            <div className="mt-4 text-zinc-300 font-semibold">{l.processing}</div>
            <div className="text-xs text-zinc-500 mt-1">{l.processingNote}</div>
          </div>
        )}

        {stage === 'done' && (
          <div className="py-12 text-center" data-testid="pay-success">
            <div className="w-20 h-20 rounded-full gold-bg mx-auto flex items-center justify-center shadow-2xl shadow-yellow-500/40">
              <Check size={40} color="#0a0a0a" strokeWidth={3} />
            </div>
            <div className="mt-4 text-green-400 font-bold text-lg">{l.done}</div>
            <div className="text-xs text-zinc-500 mt-1">{l.doneNote}</div>
          </div>
        )}

        {stage === 'error' && (
          <div className="py-8 text-center">
            <div className="text-red-400 font-semibold">{l.error}</div>
            <div className="text-xs text-zinc-500 mt-1">{err}</div>
            <button onClick={() => setStage('form')} className="btn-ghost mt-4">{l.retry}</button>
          </div>
        )}
      </div>
    </div>
  );
}
