import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { MessageCircle, X, Send } from 'lucide-react';
import { useApp } from '../AppContext';

function getSessionId() {
  let id = localStorage.getItem('rd_chat_session');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('rd_chat_session', id);
  }
  return id;
}

const GREETINGS = {
  ru: 'Здравствуйте! 👋 Я менеджер ROYALE DRIVE. Подскажите, какое авто вас интересует — мы поможем подобрать и быстро оформим бронь.',
  en: 'Hello! 👋 I am a ROYALE DRIVE manager. Which car are you interested in? We will help you choose and quickly arrange the booking.',
  pl: 'Dzień dobry! 👋 Jestem menedżerem ROYALE DRIVE. Jakie auto Państwa interesuje? Pomożemy dobrać i szybko zarezerwujemy.',
};

export default function ChatWidget() {
  const { t, API, lang } = useApp();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [name, setName] = useState(() => localStorage.getItem('rd_chat_name') || '');
  const sessionId = getSessionId();
  const endRef = useRef(null);

  const load = async () => {
    try {
      const r = await axios.get(`${API}/chat/${sessionId}`);
      setMsgs(r.data);
    } catch {}
  };

  // Приветствие — зависит от языка, отправляется при каждой смене языка
  useEffect(() => {
    if (!open) return;
    const greetKey = `rd_chat_greeted_${sessionId}_${lang}`;
    if (localStorage.getItem(greetKey)) return;
    const greeting = GREETINGS[lang] || GREETINGS.ru;
    axios.post(`${API}/chat/greet`, { sessionId, sender: 'admin', name: 'Менеджер', message: greeting })
      .then(() => { localStorage.setItem(greetKey, '1'); load(); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lang, sessionId]);

  useEffect(() => {
    if (open) {
      load();
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }
  }, [open]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = async () => {
    if (!text.trim()) return;
    const payload = { sessionId, sender: 'user', name: name || 'Гость', message: text.trim() };
    setText('');
    if (name) localStorage.setItem('rd_chat_name', name);
    try {
      await axios.post(`${API}/chat`, payload);
      await load();
    } catch (e) { console.error(e); }
  };

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} data-testid="chat-toggle"
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full gold-bg shadow-2xl shadow-yellow-500/40 flex items-center justify-center hover:scale-110 transition">
          <MessageCircle size={24} color="#0a0a0a"/>
        </button>
      )}
      {open && (
        <div className="fixed bottom-6 right-6 z-40 w-80 sm:w-96 glass rounded-2xl shadow-2xl overflow-hidden" data-testid="chat-window">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 gold-bg">
            <div className="font-display font-bold text-black">{t.chat.title}</div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-full hover:bg-black/10"><X size={18} color="#0a0a0a"/></button>
          </div>
          <div className="h-72 overflow-y-auto p-3 space-y-2 bg-black/40">
            {!name && (
              <input className="input-dark" placeholder={t.chat.yourName} value={name} onChange={e => setName(e.target.value)} data-testid="chat-name"/>
            )}
            {msgs.map(m => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${m.sender === 'user' ? 'gold-bg text-black' : 'bg-white/10 text-zinc-100'}`}>
                  {m.message}
                </div>
              </div>
            ))}
            <div ref={endRef}/>
          </div>
          <div className="flex gap-2 p-2 border-t border-white/10 bg-black/60">
            <input className="input-dark flex-1" placeholder={t.chat.placeholder} value={text}
              onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} data-testid="chat-input"/>
            <button onClick={send} className="btn-gold px-3" data-testid="chat-send"><Send size={16}/></button>
          </div>
        </div>
      )}
    </>
  );
}
