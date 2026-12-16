import React, { useState } from 'react';
import axios from 'axios';
import { X, Upload } from 'lucide-react';
import { useApp } from '../AppContext';

const FORM_LABELS = {
  ru: {
    name: 'Название', brand: 'Бренд', model: 'Модель', year: 'Год', category: 'Категория',
    priceDay: 'Цена/день (PLN)', priceWeek: 'Цена/неделя', priceMonth: 'Цена/месяц',
    transmission: 'Трансмиссия', fuel: 'Топливо', consumption: 'Расход', seats: 'Мест',
    buyout: 'Цена выкупа', forTaxi: 'Подходит для такси',
    taxiWeek: 'Такси: цена/неделя', taxiMonth: 'Такси: цена/месяц',
    features: 'Особенности (через запятую)', photo: 'Фото',
    uploading: 'Загрузка...', uploadBtn: 'Загрузить фото', save: 'Сохранить',
    economy: 'Эконом', premium: 'Премиум', business: 'Бизнес', taxi: 'Такси', sport: 'Спорт', electric: 'Электро',
    featuresPlaceholder: 'Кожа, Климат, Bose',
  },
  en: {
    name: 'Name', brand: 'Brand', model: 'Model', year: 'Year', category: 'Category',
    priceDay: 'Price/day (PLN)', priceWeek: 'Price/week', priceMonth: 'Price/month',
    transmission: 'Transmission', fuel: 'Fuel', consumption: 'Consumption', seats: 'Seats',
    buyout: 'Buyout price', forTaxi: 'Suitable for taxi',
    taxiWeek: 'Taxi: price/week', taxiMonth: 'Taxi: price/month',
    features: 'Features (comma separated)', photo: 'Photo',
    uploading: 'Uploading...', uploadBtn: 'Upload photo', save: 'Save',
    economy: 'Economy', premium: 'Premium', business: 'Business', taxi: 'Taxi', sport: 'Sport', electric: 'Electric',
    featuresPlaceholder: 'Leather, Climate, Bose',
  },
  pl: {
    name: 'Nazwa', brand: 'Marka', model: 'Model', year: 'Rok', category: 'Kategoria',
    priceDay: 'Cena/dzień (PLN)', priceWeek: 'Cena/tydzień', priceMonth: 'Cena/miesiąc',
    transmission: 'Skrzynia biegów', fuel: 'Paliwo', consumption: 'Spalanie', seats: 'Miejsca',
    buyout: 'Cena wykupu', forTaxi: 'Nadaje się do taxi',
    taxiWeek: 'Taxi: cena/tydzień', taxiMonth: 'Taxi: cena/miesiąc',
    features: 'Cechy (oddzielone przecinkiem)', photo: 'Zdjęcie',
    uploading: 'Przesyłanie...', uploadBtn: 'Prześlij zdjęcie', save: 'Zapisz',
    economy: 'Ekonomiczny', premium: 'Premium', business: 'Biznes', taxi: 'Taxi', sport: 'Sport', electric: 'Elektryczny',
    featuresPlaceholder: 'Skóra, Klimat, Bose',
  },
};

const empty = {
  name: '', brand: '', model: '', year: 2024, category: 'premium',
  pricePerDay: 0, pricePerWeek: 0, pricePerMonth: 0,
  pricePerWeekTaxi: 0, pricePerMonthTaxi: 0,
  transmission: 'Automatic', fuel: 'Petrol', consumption: '6L', seats: 5,
  rating: 4.8, reviews: 0, features: '', buyoutPrice: 0, forTaxi: false,
  images: [],
};

export default function CarForm({ initial, onClose, onSaved }) {
  const { t, lang, API, authHeaders } = useApp();
  const [data, setData] = useState(initial ? { ...initial, features: (initial.features || []).join(', ') } : empty);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const l = lang || 'ru';
  const fl = FORM_LABELS[l] || FORM_LABELS.ru;

  const change = (k, v) => setData(d => ({ ...d, [k]: v }));

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    setUploading(true);
    try {
      const urls = [];
      for (const f of files) {
        const fd = new FormData();
        fd.append('file', f);
        const r = await axios.post(`${API}/upload`, fd, { headers: { ...authHeaders } });
        urls.push(r.data.url);
      }
      change('images', [...(data.images || []), ...urls]);
    } catch (err) {
      alert('Upload error: ' + (err.response?.data?.detail || err.message));
    } finally { setUploading(false); }
  };

  const removeImg = (i) => change('images', data.images.filter((_, idx) => idx !== i));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...data,
        year: parseInt(data.year),
        seats: parseInt(data.seats),
        pricePerDay: parseFloat(data.pricePerDay),
        pricePerWeek: parseFloat(data.pricePerWeek),
        pricePerMonth: parseFloat(data.pricePerMonth),
        pricePerWeekTaxi: data.forTaxi ? parseFloat(data.pricePerWeekTaxi) : null,
        pricePerMonthTaxi: data.forTaxi ? parseFloat(data.pricePerMonthTaxi) : null,
        buyoutPrice: parseFloat(data.buyoutPrice),
        rating: parseFloat(data.rating),
        reviews: parseInt(data.reviews),
        features: data.features.split(',').map(s => s.trim()).filter(Boolean),
      };
      if (initial?.id) {
        await axios.put(`${API}/cars/${initial.id}`, payload, { headers: authHeaders });
      } else {
        await axios.post(`${API}/cars`, payload, { headers: authHeaders });
      }
      onSaved();
    } catch (err) {
      alert('Save error: ' + (err.response?.data?.detail || err.message));
    } finally { setSaving(false); }
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="car-form">
      <div className="modal-card max-w-2xl p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18} /></button>
        <h3 className="font-display text-2xl font-bold gold-gradient">{initial ? t.admin.editCarTitle : t.admin.addCarTitle}</h3>

        <form onSubmit={submit} className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="col-span-2"><label className="text-xs text-zinc-400">{fl.name}</label><input required className="input-dark" value={data.name} onChange={e => change('name', e.target.value)} data-testid="cf-name" /></div>
          <div><label className="text-xs text-zinc-400">{fl.brand}</label><input required className="input-dark" value={data.brand} onChange={e => change('brand', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.model}</label><input required className="input-dark" value={data.model} onChange={e => change('model', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.year}</label><input type="number" required className="input-dark" value={data.year} onChange={e => change('year', e.target.value)} /></div>
          <div>
            <label className="text-xs text-zinc-400">{fl.category}</label>
            <select className="input-dark" value={data.category} onChange={e => change('category', e.target.value)}>
              <option value="economy">{fl.economy}</option>
              <option value="premium">{fl.premium}</option>
              <option value="business">{fl.business}</option>
              <option value="taxi">{fl.taxi}</option>
              <option value="sport">{fl.sport}</option>
              <option value="electric">{fl.electric}</option>
            </select>
          </div>
          <div><label className="text-xs text-zinc-400">{fl.priceDay}</label><input type="number" required className="input-dark" value={data.pricePerDay} onChange={e => change('pricePerDay', e.target.value)} data-testid="cf-price-day" /></div>
          <div><label className="text-xs text-zinc-400">{fl.priceWeek}</label><input type="number" required className="input-dark" value={data.pricePerWeek} onChange={e => change('pricePerWeek', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.priceMonth}</label><input type="number" required className="input-dark" value={data.pricePerMonth} onChange={e => change('pricePerMonth', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.transmission}</label><input className="input-dark" value={data.transmission} onChange={e => change('transmission', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.fuel}</label><input className="input-dark" value={data.fuel} onChange={e => change('fuel', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.consumption}</label><input className="input-dark" value={data.consumption} onChange={e => change('consumption', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.seats}</label><input type="number" className="input-dark" value={data.seats} onChange={e => change('seats', e.target.value)} /></div>
          <div><label className="text-xs text-zinc-400">{fl.buyout}</label><input type="number" required className="input-dark" value={data.buyoutPrice} onChange={e => change('buyoutPrice', e.target.value)} /></div>

          <label className="col-span-2 flex items-center gap-2 text-sm cursor-pointer mt-1">
            <input type="checkbox" checked={data.forTaxi} onChange={e => change('forTaxi', e.target.checked)} className="accent-yellow-500" data-testid="cf-for-taxi" />
            <span>{fl.forTaxi}</span>
          </label>
          {data.forTaxi && (
            <>
              <div><label className="text-xs text-zinc-400">{fl.taxiWeek}</label><input type="number" className="input-dark" value={data.pricePerWeekTaxi} onChange={e => change('pricePerWeekTaxi', e.target.value)} /></div>
              <div><label className="text-xs text-zinc-400">{fl.taxiMonth}</label><input type="number" className="input-dark" value={data.pricePerMonthTaxi} onChange={e => change('pricePerMonthTaxi', e.target.value)} /></div>
            </>
          )}
          <div className="col-span-2"><label className="text-xs text-zinc-400">{fl.features}</label><input className="input-dark" value={data.features} onChange={e => change('features', e.target.value)} placeholder={fl.featuresPlaceholder} /></div>

          <div className="col-span-2">
            <label className="text-xs text-zinc-400 flex items-center gap-2 mb-1">{fl.photo}</label>
            <label className="flex items-center gap-2 cursor-pointer btn-ghost w-fit">
              <Upload size={14} />{uploading ? fl.uploading : fl.uploadBtn}
              <input type="file" accept="image/*" multiple hidden onChange={handleUpload} data-testid="cf-upload" />
            </label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {data.images?.map((url, i) => (
                <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-white/10">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImg(i)} className="absolute top-0.5 right-0.5 bg-black/80 rounded-full p-0.5"><X size={12} /></button>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-gold col-span-2 mt-2" data-testid="cf-submit">{saving ? '...' : fl.save}</button>
        </form>
      </div>
    </div>
  );
}