import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, RotateCcw } from 'lucide-react';
import { useApp } from '../AppContext';

export default function ArchiveModal({ onClose, onChanged }) {
  const { t, API, authHeaders } = useApp();
  const [cars, setCars] = useState([]);

  const load = async () => {
    const r = await axios.get(`${API}/cars?archived=true`);
    setCars(r.data);
  };
  useEffect(() => { load(); }, []);

  const restore = async (id) => {
    await axios.post(`${API}/cars/${id}/restore`, {}, { headers: authHeaders });
    await load(); onChanged?.();
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="archive-modal">
      <div className="modal-card max-w-3xl p-6 relative" onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18}/></button>
        <h3 className="font-display text-2xl font-bold gold-gradient">{t.admin.archiveTitle}</h3>
        <div className="mt-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {cars.length === 0 && <div className="text-zinc-500 text-sm py-8 text-center">—</div>}
          {cars.map(c => (
            <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10" data-testid={`archived-${c.id}`}>
              <img src={c.images?.[0]} alt="" className="w-16 h-12 object-cover rounded-lg"/>
              <div className="flex-1">
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-zinc-400">{c.year} • {c.transmission}</div>
              </div>
              <button onClick={()=>restore(c.id)} className="btn-ghost flex items-center gap-1.5 text-sm" data-testid={`restore-${c.id}`}><RotateCcw size={14}/>{t.admin.restore}</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
