import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X } from 'lucide-react';
import { useApp } from '../AppContext';

export function AdminListModal({ title, endpoint, fields, onClose, testid }) {
  const { API, authHeaders } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}${endpoint}`, { headers: authHeaders })
      .then(r => setItems(r.data))
      .finally(() => setLoading(false));
  }, [endpoint]);

  return (
    <div className="overlay" onClick={onClose} data-testid={testid}>
      <div className="modal-card max-w-3xl p-6 relative" onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-white/5"><X size={18}/></button>
        <h3 className="font-display text-2xl font-bold gold-gradient">{title}</h3>
        <div className="mt-4 space-y-2 max-h-[65vh] overflow-y-auto">
          {loading && <div className="text-zinc-500 text-sm">...</div>}
          {!loading && items.length === 0 && <div className="text-zinc-500 text-sm py-8 text-center">—</div>}
          {items.map((it, i) => (
            <div key={it.id || i} className="p-3 rounded-xl bg-white/5 border border-white/10 text-sm">
              {fields.map(f => (
                <div key={f.key} className="flex gap-2 py-0.5">
                  <span className="text-zinc-500 min-w-[100px]">{f.label}:</span>
                  <span className="text-zinc-200">{String(it[f.key] ?? '—')}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
