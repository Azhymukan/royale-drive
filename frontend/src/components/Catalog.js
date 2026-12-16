import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Fuel, Gauge, Users, Edit, Trash2, Search, X, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../AppContext';

const CATEGORY_FILTERS = [
  { id: 'all',      key: 'all' },
  { id: 'economy',  key: 'economy' },
  { id: 'premium',  key: 'premium' },
  { id: 'business', key: 'business' },
  { id: 'taxi',     key: 'taxi' },
  { id: 'sport',    key: 'sport' },
  { id: 'electric', key: 'electric' },
];

// Словарь перевода характеристик из базы
const TRANS_MAP = {
  ru: { 'Automatic': 'Автомат', 'Manual': 'Механика', 'Petrol': 'Бензин', 'Diesel': 'Дизель', 'Electric': 'Электро', 'Hybrid': 'Гибрид', 'Автомат': 'Автомат', 'Механика': 'Механика', 'Бензин': 'Бензин', 'Дизель': 'Дизель', 'Электро': 'Электро', 'Гибрид': 'Гибрид' },
  en: { 'Automatic': 'Automatic', 'Manual': 'Manual', 'Petrol': 'Petrol', 'Diesel': 'Diesel', 'Electric': 'Electric', 'Hybrid': 'Hybrid', 'Автомат': 'Automatic', 'Механика': 'Manual', 'Бензин': 'Petrol', 'Дизель': 'Diesel', 'Электро': 'Electric', 'Гибрид': 'Hybrid' },
  pl: { 'Automatic': 'Automat', 'Manual': 'Manualna', 'Petrol': 'Benzyna', 'Diesel': 'Diesel', 'Electric': 'Elektryczny', 'Hybrid': 'Hybryda', 'Автомат': 'Automat', 'Механика': 'Manualna', 'Бензин': 'Benzyna', 'Дизель': 'Diesel', 'Электро': 'Elektryczny', 'Гибрид': 'Hybryda' },
};

function tr(value, lang) {
  return TRANS_MAP[lang]?.[value] || value;
}

function CarCard({ car, onOpen, onEdit, onArchive, isAdmin, t, fmt, lang }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="glass card-hover rounded-2xl overflow-hidden flex flex-col"
      data-testid={`car-card-${car.id}`}
    >
      <div className="relative h-[200px] overflow-hidden">
        <img src={car.images?.[0]} alt={car.name} className="w-full h-full object-cover" loading="lazy" />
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

        <div className="text-xs text-zinc-400">{car.year} • {tr(car.transmission, lang)}</div>

        <div className="flex flex-wrap gap-3 text-xs text-zinc-300">
          <span className="flex items-center gap-1"><Fuel size={12} className="text-yellow-500" />{tr(car.fuel, lang)}</span>
          <span className="flex items-center gap-1"><Gauge size={12} className="text-yellow-500" />{car.consumption}</span>
          <span className="flex items-center gap-1"><Users size={12} className="text-yellow-500" />{car.seats}</span>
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
                <button onClick={() => onEdit(car)} className="p-2 rounded-full bg-white/5 hover:bg-yellow-500/20 transition" data-testid={`edit-car-${car.id}`}><Edit size={14} /></button>
                <button onClick={() => onArchive(car)} className="p-2 rounded-full bg-white/5 hover:bg-red-500/20 transition" data-testid={`archive-car-${car.id}`}><Trash2 size={14} /></button>
              </>
            )}
            <button onClick={() => onOpen(car)} className="btn-gold text-sm" data-testid={`details-${car.id}`}>{t.card.details}</button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function SidebarFilters({ cars, filters, setFilters, l }) {

  // Уникальные марки из каталога
  const brands = useMemo(() => {
    const b = [...new Set(cars.map(c => c.brand).filter(Boolean))].sort();
    return b;
  }, [cars]);

  const transmissions = useMemo(() => {
    return [...new Set(cars.map(c => c.transmission).filter(Boolean))];
  }, [cars]);

  const fuels = useMemo(() => {
    return [...new Set(cars.map(c => c.fuel).filter(Boolean))];
  }, [cars]);

  const reset = () => setFilters({ search: '', priceFrom: '', priceTo: '', yearFrom: '', yearTo: '', brand: '', transmission: '', fuel: '' });

  const hasActive = Object.values(filters).some(v => v !== '');

  return (
    <div className="glass rounded-2xl p-5 space-y-5 sticky top-24" style={{ minWidth: '240px' }}>
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-bold gold-gradient flex items-center gap-2">
          <SlidersHorizontal size={16} /> {l.filters}
        </span>
        {hasActive && (
          <button onClick={reset} className="text-xs text-zinc-400 hover:text-yellow-400 transition flex items-center gap-1">
            <X size={12} /> {l.reset}
          </button>
        )}
      </div>

      {/* Поиск */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          className="input-dark pl-9 text-sm w-full"
          placeholder={l.search}
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
        />
        {filters.search && (
          <button onClick={() => setFilters(f => ({ ...f, search: '' }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">
            <X size={12} />
          </button>
        )}
      </div>

      {/* Цена */}
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">{l.priceFrom} — {l.priceTo}</label>
        <div className="flex gap-2">
          <input type="number" className="input-dark text-sm w-full" placeholder="0"
            value={filters.priceFrom} onChange={e => setFilters(f => ({ ...f, priceFrom: e.target.value }))} />
          <input type="number" className="input-dark text-sm w-full" placeholder="∞"
            value={filters.priceTo} onChange={e => setFilters(f => ({ ...f, priceTo: e.target.value }))} />
        </div>
      </div>

      {/* Год */}
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">{l.yearFrom} — {l.yearTo}</label>
        <div className="flex gap-2">
          <input type="number" className="input-dark text-sm w-full" placeholder="2000"
            value={filters.yearFrom} onChange={e => setFilters(f => ({ ...f, yearFrom: e.target.value }))} />
          <input type="number" className="input-dark text-sm w-full" placeholder="2025"
            value={filters.yearTo} onChange={e => setFilters(f => ({ ...f, yearTo: e.target.value }))} />
        </div>
      </div>

      {/* Марка */}
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">{l.brand}</label>
        <select className="input-dark text-sm w-full" value={filters.brand}
          onChange={e => setFilters(f => ({ ...f, brand: e.target.value }))}>
          <option value="">{l.allBrands}</option>
          {brands.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* Трансмиссия */}
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">{l.transmission}</label>
        <select className="input-dark text-sm w-full" value={filters.transmission}
          onChange={e => setFilters(f => ({ ...f, transmission: e.target.value }))}>
          <option value="">{l.allTrans}</option>
          {transmissions.map(tr => <option key={tr} value={tr}>{tr}</option>)}
        </select>
      </div>

      {/* Топливо */}
      <div>
        <label className="text-xs text-zinc-400 mb-2 block">{l.fuel}</label>
        <select className="input-dark text-sm w-full" value={filters.fuel}
          onChange={e => setFilters(f => ({ ...f, fuel: e.target.value }))}>
          <option value="">{l.allFuel}</option>
          {fuels.map(fu => <option key={fu} value={fu}>{fu}</option>)}
        </select>
      </div>
    </div>
  );
}

export default function Catalog({ onOpenCar, onEditCar, onArchiveCar }) {
  const { cars, user, t, fmt, lang } = useApp();
  const l = t.catalog;
  const [category, setCategory] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [filters, setFilters] = useState({ search: '', priceFrom: '', priceTo: '', yearFrom: '', yearTo: '', brand: '', transmission: '', fuel: '' });
  const isAdmin = user?.role === 'admin';

  const filtered = useMemo(() => {
    let result = cars;

    // Категория
    if (category === 'taxi') result = result.filter(c => c.forTaxi || c.category === 'taxi');
    else if (category !== 'all') result = result.filter(c => c.category === category);

    // Поиск
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(c =>
        c.name?.toLowerCase().includes(q) ||
        c.brand?.toLowerCase().includes(q) ||
        c.model?.toLowerCase().includes(q)
      );
    }

    // Цена
    if (filters.priceFrom) result = result.filter(c => c.pricePerDay >= parseFloat(filters.priceFrom));
    if (filters.priceTo)   result = result.filter(c => c.pricePerDay <= parseFloat(filters.priceTo));

    // Год
    if (filters.yearFrom) result = result.filter(c => c.year >= parseInt(filters.yearFrom));
    if (filters.yearTo)   result = result.filter(c => c.year <= parseInt(filters.yearTo));

    // Марка
    if (filters.brand) result = result.filter(c => c.brand === filters.brand);

    // Трансмиссия
    if (filters.transmission) result = result.filter(c => c.transmission === filters.transmission);

    // Топливо
    if (filters.fuel) result = result.filter(c => c.fuel === filters.fuel);

    return result;
  }, [cars, category, filters]);

  const hasFilters = Object.values(filters).some(v => v !== '');

  return (
    <section className="max-w-7xl mx-auto px-5 py-16" id="catalog" data-testid="catalog">

      {/* Заголовок + кнопка фильтров */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <h2 className="font-display text-4xl font-bold">{l.title}</h2>
          <span className="text-sm text-zinc-500">{l.found}: <span className="text-yellow-400 font-semibold">{filtered.length}</span> {l.cars}</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${sidebarOpen ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}
          >
            <SlidersHorizontal size={14} /> {l.filters}
            {hasFilters && <span className="w-2 h-2 rounded-full bg-yellow-400" />}
          </button>
        </div>
      </div>

      {/* Категории */}
      <div className="flex gap-2 flex-wrap mb-8" data-testid="catalog-filters">
        {CATEGORY_FILTERS.map(f => (
          <button key={f.id} onClick={() => setCategory(f.id)}
            data-testid={`filter-${f.id}`}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${category === f.id ? 'gold-bg text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}>
            {t.filters[f.key]}
          </button>
        ))}
      </div>

      {/* Основной layout */}
      <div className="flex gap-6 items-start">

        {/* Боковая панель */}
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            style={{ width: '260px', flexShrink: 0 }}
          >
            <SidebarFilters
              cars={cars}
              filters={filters}
              setFilters={setFilters}
              l={l}
            />
          </motion.div>
        )}

        {/* Сетка машин */}
        <div className="flex-1">
          {filtered.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <div className="text-zinc-400 font-semibold text-lg">{l.noResults}</div>
              <div className="text-zinc-600 text-sm mt-1">{l.noResultsSub}</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="cars-grid">
              {filtered.map(car => (
                <CarCard key={car.id} car={car} onOpen={onOpenCar} onEdit={onEditCar} onArchive={onArchiveCar} isAdmin={isAdmin} t={t} fmt={fmt} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
