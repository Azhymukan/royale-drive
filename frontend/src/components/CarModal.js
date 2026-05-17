import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../AppContext';
import BookingModal from './BookingModal';

function computeRentTotal(car, rentalType, days, forTaxi) {
  // forTaxi only applies to taxi-eligible cars
  let basePerDay = car.pricePerDay;
  if (forTaxi && car.forTaxi) basePerDay = basePerDay * 1.2;
  const baseTotal = basePerDay * days;

  let discount = 0;
  if (rentalType === 'lease') {
    if (days === 1) discount = 0;
    else if (days === 2) discount = 0.05;
    else if (days >= 3 && days <= 6) discount = 0.10;
  } else {
    if (days >= 7 && days <= 29) discount = 0.15;
    else if (days >= 30) discount = 0.20;
  }
  const discounted = baseTotal * (1 - discount);
  return { baseTotal, discount, discounted };
}

function Buyout({ car }) {
  const { t, fmt } = useApp();
  const [downPct, setDownPct] = useState(20);
  const [months, setMonths] = useState(24);
  const annualRate = 0.20;

  const down = car.buyoutPrice * (downPct / 100);
  const loan = car.buyoutPrice - down;
  // simple interest
  const totalInterest = loan * annualRate * (months / 12);
  const totalPay = loan + totalInterest;
  const monthly = totalPay / months;

  return (
    <div className="mt-6 p-5 rounded-2xl border border-yellow-700/30 bg-yellow-500/5" data-testid="buyout-block">
      <h4 className="font-display text-xl font-bold gold-gradient">{t.modal.buyout}</h4>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-zinc-400">{t.modal.firstPayment}</label>
          <div className="flex gap-1 mt-1">
            {[10, 20, 30].map(p => (
              <button key={p} onClick={() => setDownPct(p)} data-testid={`buyout-down-${p}`}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${downPct === p ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'}`}>{p}%</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-zinc-400">{t.modal.period}</label>
          <div className="flex gap-1 mt-1">
            {[12, 24, 36].map(m => (
              <button key={m} onClick={() => setMonths(m)} data-testid={`buyout-months-${m}`}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${months === m ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'}`}>{m} {t.modal.months}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="text-[11px] text-zinc-500 mt-2">{t.modal.rate}</div>
      <div className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-zinc-400">{t.modal.carPrice}</span><span className="font-semibold">{fmt(car.buyoutPrice)}</span></div>
        <div className="flex justify-between"><span className="text-zinc-400">{t.modal.firstPayment}</span><span>{fmt(down)}</span></div>
        <div className="flex justify-between"><span className="text-zinc-400">{t.modal.loanAmount}</span><span>{fmt(loan)}</span></div>
        <div className="flex justify-between"><span className="text-zinc-400">{t.modal.interest}</span><span>{fmt(totalInterest)}</span></div>
        <div className="flex justify-between text-yellow-400 font-bold"><span>{t.modal.monthly}</span><span data-testid="buyout-monthly">{fmt(monthly)}</span></div>
        <div className="flex justify-between text-xs text-zinc-500"><span>{t.modal.totalPay}</span><span>{fmt(totalPay)}</span></div>
      </div>
    </div>
  );
}

export default function CarModal({ car, onClose }) {
  const { t, fmt } = useApp();
  const [imgIdx, setImgIdx] = useState(0);
  const [rentalType, setRentalType] = useState('lease');
  const [days, setDays] = useState(1);
  const [forTaxi, setForTaxi] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    if (!car?.images?.length) return;
    const t = setInterval(() => setImgIdx(i => (i + 1) % car.images.length), 3500);
    return () => clearInterval(t);
  }, [car]);

  useEffect(() => {
    if (forTaxi) {
      setRentalType('rent');
      setDays(30);
    } else {
      setDays(rentalType === 'lease' ? 1 : 7);
    }
  }, [rentalType, forTaxi]);

  if (!car) return null;
  const calc = computeRentTotal(car, rentalType, days, forTaxi);
  const deliveryFee = 150;
  const total = calc.discounted + deliveryFee;
  const weeklyPayment = forTaxi ? total / Math.max(1, Math.floor(days / 7)) : null;

  const minDays = forTaxi ? 30 : (rentalType === 'lease' ? 1 : 7);
  const maxDays = forTaxi ? 365 : (rentalType === 'lease' ? 6 : 90);

  const quickButtons = forTaxi
    ? [{l:'1м', d:30}, {l:'3м', d:90}, {l:'6м', d:180}, {l:'1г', d:365}]
    : rentalType === 'lease'
    ? [{l:'1d', d:1}, {l:'2d', d:2}, {l:'3d', d:3}, {l:'5d', d:5}, {l:'6d', d:6}]
    : [{l:'1н', d:7}, {l:'2н', d:14}, {l:'3н', d:21}, {l:'1м', d:30}, {l:'2м', d:60}, {l:'3м', d:90}];

  return (
    <>
    <div className="overlay" onClick={onClose} data-testid="car-modal">
      <div className="modal-card relative" onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 hover:bg-yellow-500/30" data-testid="close-modal"><X size={18}/></button>

        <div className="grid md:grid-cols-2 gap-0">
          <div className="relative h-80 md:h-full bg-black">
            <img src={car.images?.[imgIdx]} alt="" className="w-full h-full object-cover"/>
            {car.images?.length > 1 && (
              <>
                <button onClick={()=>setImgIdx((imgIdx-1+car.images.length)%car.images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60"><ChevronLeft size={18}/></button>
                <button onClick={()=>setImgIdx((imgIdx+1)%car.images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60"><ChevronRight size={18}/></button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {car.images.map((_, i) => <span key={i} className={`w-2 h-2 rounded-full ${i===imgIdx ? 'bg-yellow-400' : 'bg-white/30'}`}/>)}
                </div>
              </>
            )}
          </div>

          <div className="p-6">
            <h2 className="font-display text-3xl font-bold">{car.name}</h2>
            <div className="text-zinc-400 text-sm mt-1">{car.year} • {car.transmission} • {car.fuel}</div>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setRentalType('lease')} disabled={forTaxi} data-testid="rental-lease"
                className={`flex-1 py-2 rounded-xl text-sm font-semibold ${rentalType === 'lease' && !forTaxi ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'} ${forTaxi ? 'opacity-40 cursor-not-allowed' : ''}`}>{t.modal.lease}</button>
              <button onClick={() => setRentalType('rent')} disabled={forTaxi} data-testid="rental-rent"
                className={`flex-1 py-2 rounded-xl text-sm font-semibold ${rentalType === 'rent' || forTaxi ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'} ${forTaxi ? 'opacity-100' : ''}`}>{forTaxi ? 'Долгосрочно (от 1 мес)' : t.modal.rent}</button>
            </div>

            {car.forTaxi && (
              <label className="flex items-center gap-2 mt-4 text-sm cursor-pointer" data-testid="for-taxi-toggle">
                <input type="checkbox" checked={forTaxi} onChange={e=>setForTaxi(e.target.checked)} className="accent-yellow-500"/>
                <span>{t.modal.forTaxi}</span>
              </label>
            )}

            {car.forTaxi && forTaxi && (
              <div className="mt-3 p-3 rounded-xl border border-green-500/40 bg-green-500/10 flex items-start gap-2" data-testid="taxi-license-info">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5"><path d="M12 2L4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-5z"/><path d="M9 12l2 2 4-4"/></svg>
                <div className="text-xs">
                  <div className="font-semibold text-green-300">Лицензия таксомоторных перевозок — Варшава</div>
                  <div className="text-zinc-400 mt-0.5">Минимальная аренда — <b>1 месяц</b>. Оплата еженедельная. В стоимость включены: страховка пассажиров, лицензионная наклейка, taxi-табло. Цена +20% такси-надбавка.</div>
                </div>
              </div>
            )}

            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">{days} {t.modal.days}</span>
                <span className="text-yellow-400 font-semibold">{fmt(total)}</span>
              </div>
              <input type="range" min={minDays} max={maxDays} value={days} onChange={e=>setDays(parseInt(e.target.value))}
                data-testid="days-slider"
                className="w-full mt-2 accent-yellow-500"/>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {quickButtons.map(b => (
                  <button key={b.l} onClick={()=>setDays(b.d)} className={`px-3 py-1 rounded-full text-xs ${days===b.d ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300'}`}>{b.l}</button>
                ))}
              </div>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-sm" data-testid="price-breakdown">
              <div className="flex justify-between"><span className="text-zinc-400">{t.modal.base}</span><span>{fmt(calc.baseTotal)}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">{t.modal.discount}</span><span className="text-green-400">-{Math.round(calc.discount*100)}%</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">{t.modal.delivery}</span><span>{fmt(deliveryFee)}</span></div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t border-white/10"><span>{t.modal.total}</span><span className="gold-gradient" data-testid="total-price">{fmt(total)}</span></div>
              {forTaxi && weeklyPayment && (
                <div className="mt-2 pt-2 border-t border-yellow-700/30 flex justify-between text-sm">
                  <span className="text-yellow-300">💼 Еженедельный платёж</span>
                  <span className="text-yellow-300 font-bold" data-testid="taxi-weekly">{fmt(weeklyPayment)}</span>
                </div>
              )}
            </div>

            <button onClick={()=>setBookingOpen(true)} className="btn-gold w-full mt-4" data-testid="open-booking">{t.modal.book}</button>

            <Buyout car={car}/>
          </div>
        </div>
      </div>
    </div>
    {bookingOpen && <BookingModal car={car} rentalType={rentalType} days={days} forTaxi={forTaxi} total={total} onClose={()=>setBookingOpen(false)} onSuccess={() => { setBookingOpen(false); onClose(); }}/>}
    </>
  );
}
