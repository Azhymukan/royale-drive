import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Fuel, Cog, Gauge, Users, Edit, Trash2 } from 'lucide-react';
import { useApp } from '../AppContext';

const FILTERS = [
  { id: 'all', key: 'all' },
  { id: 'economy', key: 'economy' },
  { id: 'premium', key: 'premium' },
  { id: 'business', key: 'business' },
  { id: 'taxi', key: 'taxi' },
];

function CarCard({ car, onOpen, onEdit, onArchive, isAdmin, t, fmt }) {
  return (
    <motion.div initial={{opacity:0, y:16}} whileInView={{opacity:1, y:0}} viewport={{once:true}} transition={{duration:0.4}}
      className="glass card-hover rounded-2xl overflow-hidden flex flex-col" data-testid={`car-card-${car.id}`}>
      <div className="relative h-[200px] overflow-hidden">
        <img src={car.images?.[0]} alt={car.name} className="w-full h-full object-cover" loading="lazy"/>
        {car.forTaxi && <span className="absolute top-3 right-3 chip taxi-badge" data-testid="taxi-badge">{t.card.taxi}</span>}
        <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 text-xs text-yellow-300 font-semibold">
          <Star size={12} fill="currentColor" /> {car.rating}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-lg font-bold">{car.name}</h3>
          <div className="text-right">
            <div className="font-display text-2xl font-bold gold-gradient leading-none">{fmt(car.pricePerDay)}</div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider">{t.card.day}</div>
          </div>
        </div>

        <div className="text-xs text-zinc-400">{car.year} • {car.transmission}</div>

        <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
          <span className="flex items-center gap-1"><Fuel size={12} className="text-yellow-500"/>{car.fuel}</span>
          <span className="flex items-center gap-1"><Gauge size={12} className="text-yellow-500"/>{car.consumption}</span>
          <span className="flex items-center gap-1"><Users size={12} className="text-yellow-500"/>{car.seats}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {car.features?.slice(0, 3).map((f, i) => (
            <span key={i} className="text-[10px] text-zinc-400 bg-white/5 border border-white/10 rounded-full px-2 py-0.5">{f}</span>
          ))}
        </div>

        <div className="flex items-end justify-between mt-auto pt-2 border-t border-white/5">
          <div className="text-xs text-zinc-400">
            <div>{t.card.week}: <span className="text-yellow-400 font-semibold">{fmt(car.pricePerWeek)}</span></div>
            <div>{t.card.month}: <span className="text-yellow-400 font-semibold">{fmt(car.pricePerMonth)}</span></div>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <>
                <button onClick={() => onEdit(car)} className="p-2 rounded-full bg-white/5 hover:bg-yellow-500/20 transition" data-testid={`edit-car-${car.id}`}><Edit size={14}/></button>
                <button onClick={() => onArchive(car)} className="p-2 rounded-full bg-white/5 hover:bg-red-500/20 transition" data-testid={`archive-car-${car.id}`}><Trash2 size={14}/></button>
              </>
            )}
            <button onClick={() => onOpen(car)} className="btn-gold text-sm" data-testid={`details-${car.id}`}>{t.card.details}</button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Catalog({ onOpenCar, onEditCar, onArchiveCar }) {
  const { cars, user, t, fmt } = useApp();
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return cars;
    if (filter === 'taxi') return cars.filter(c => c.forTaxi || c.category === 'taxi');
    return cars.filter(c => c.category === filter);
  }, [cars, filter]);

  const isAdmin = user?.role === 'admin';

  return (
    <section className="max-w-7xl mx-auto px-5 py-16" id="catalog" data-testid="catalog">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <h2 className="font-display text-4xl font-bold">Каталог</h2>
        <div className="flex gap-2 flex-wrap" data-testid="catalog-filters">
          {FILTERS.map(f => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              data-testid={`filter-${f.id}`}
              className={`px-4 py-2 rounded-full text-sm font-medium transition ${filter === f.id ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}>
              {t.filters[f.key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="cars-grid">
        {filtered.map(car => (
          <CarCard key={car.id} car={car} onOpen={onOpenCar} onEdit={onEditCar} onArchive={onArchiveCar} isAdmin={isAdmin} t={t} fmt={fmt}/>
        ))}
      </div>
    </section>
  );
}
