import React, { useState } from 'react';
import axios from 'axios';
import { MapPin, Phone, Mail, Instagram, Facebook, Send } from 'lucide-react';
import { useApp } from '../AppContext';

export default function Footer() {
  const { t, API } = useApp();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/leads`, form);
      setSent(true);
      setForm({ name: '', phone: '', message: '' });
      setTimeout(() => setSent(false), 4000);
    } catch (err) { alert('Error'); }
  };

  return (
    <footer className="mt-20 border-t border-yellow-700/20 pt-16 pb-10" data-testid="footer">
      <div className="max-w-7xl mx-auto px-5 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <h4 className="font-display text-lg font-bold gold-gradient mb-3">{t.footer.office}</h4>
          <div className="text-sm text-zinc-300 space-y-1">
            <div className="flex gap-2"><MapPin size={14} className="text-yellow-500 mt-0.5"/><span>ul. Marszałkowska 128<br/>00-102 Warszawa, Polska</span></div>
            <div className="text-zinc-500 text-xs mt-2">{t.footer.work247}</div>
          </div>
        </div>
        <div>
          <h4 className="font-display text-lg font-bold gold-gradient mb-3">{t.footer.contacts}</h4>
          <div className="text-sm text-zinc-300 space-y-1.5">
            <div className="flex gap-2"><Phone size={14} className="text-yellow-500"/>+48 22 123 45 67</div>
            <div className="flex gap-2"><Phone size={14} className="text-yellow-500"/>+48 500 000 000</div>
            <div className="flex gap-2"><Mail size={14} className="text-yellow-500"/>info@royaledrive.pl</div>
          </div>
        </div>
        <div>
          <h4 className="font-display text-lg font-bold gold-gradient mb-3">{t.footer.payment}</h4>
          <div className="text-sm text-zinc-300 space-y-1.5">
            <div className="flex gap-2 flex-wrap">
              <span className="chip">PLN</span><span className="chip">EUR</span><span className="chip">USD</span><span className="chip">GBP</span>
            </div>
            <div className="text-xs text-zinc-400 mt-2">• {t.footer.card}</div>
            <div className="text-xs text-zinc-400">• {t.footer.cash}</div>
            <div className="text-xs text-zinc-400">• {t.footer.bank}</div>
          </div>
        </div>
        <div>
          <h4 className="font-display text-lg font-bold gold-gradient mb-3">{t.footer.social}</h4>
          <div className="flex gap-2 mb-4">
            <a href="#" className="p-2 rounded-full bg-white/5 border border-yellow-700/30 hover:bg-yellow-500/10 transition"><Instagram size={16}/></a>
            <a href="#" className="p-2 rounded-full bg-white/5 border border-yellow-700/30 hover:bg-yellow-500/10 transition"><Facebook size={16}/></a>
            <a href="#" className="p-2 rounded-full bg-white/5 border border-yellow-700/30 hover:bg-yellow-500/10 transition"><Send size={16}/></a>
          </div>
          <form onSubmit={submit} className="space-y-2" data-testid="lead-form">
            <input required className="input-dark text-xs py-2" placeholder={t.booking.name} value={form.name} onChange={e=>setForm(f=>({...f, name:e.target.value}))} data-testid="lead-name"/>
            <input required className="input-dark text-xs py-2" placeholder={t.booking.phone} value={form.phone} onChange={e=>setForm(f=>({...f, phone:e.target.value}))} data-testid="lead-phone"/>
            <textarea required className="input-dark text-xs py-2" rows="2" placeholder={t.footer.message} value={form.message} onChange={e=>setForm(f=>({...f, message:e.target.value}))} data-testid="lead-message"/>
            <button type="submit" className="btn-gold w-full text-sm" data-testid="lead-submit">{sent ? '✓' : t.footer.leadBtn}</button>
          </form>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-5 mt-10 pt-6 border-t border-white/5 text-center text-xs text-zinc-500">
        © {new Date().getFullYear()} ROYALE DRIVE • Warszawa
      </div>
    </footer>
  );
}
