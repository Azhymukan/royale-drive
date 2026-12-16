import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { X, Send, ArrowLeft, MessageCircle, Trash2 } from 'lucide-react';
import { useApp } from '../AppContext';

const LABELS = {
  ru: { title: 'Чат с клиентами', loading: 'Загрузка...', noMessages: 'Пока нет сообщений', guest: 'Гость', reply: 'Ответ клиенту...', deleteConfirm: 'Удалить эту сессию навсегда?', deleteError: 'Ошибка удаления', deleteTitle: 'Удалить сессию' },
  en: { title: 'Chat with clients', loading: 'Loading...', noMessages: 'No messages yet', guest: 'Guest', reply: 'Reply to client...', deleteConfirm: 'Delete this session permanently?', deleteError: 'Delete error', deleteTitle: 'Delete session' },
  pl: { title: 'Czat z klientami', loading: 'Ładowanie...', noMessages: 'Brak wiadomości', guest: 'Gość', reply: 'Odpowiedź do klienta...', deleteConfirm: 'Usunąć tę sesję na zawsze?', deleteError: 'Błąd usuwania', deleteTitle: 'Usuń sesję' },
};

export default function ChatAdminModal({ onClose }) {
  const { API, authHeaders, t, lang } = useApp();
  const l = LABELS[lang] || LABELS.ru;
  const [sessions, setSessions] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const loadSessions = async () => {
    try {
      const r = await axios.get(`${API}/chat`, { headers: authHeaders });
      setSessions(r.data);
    } finally { setLoading(false); }
  };

  const loadMessages = async (sid) => {
    const r = await axios.get(`${API}/chat/${sid}`);
    setMessages(r.data);
  };

  const markRead = async (sid) => {
    try { await axios.post(`${API}/chat/${sid}/read`, {}, { headers: authHeaders }); } catch {}
  };

  const deleteSession = async (sid, e) => {
    e?.stopPropagation();
    if (!window.confirm(l.deleteConfirm)) return;
    try {
      await axios.delete(`${API}/chat/${sid}`, { headers: authHeaders });
      if (active === sid) { setActive(null); setMessages([]); }
      await loadSessions();
    } catch { alert(l.deleteError); }
  };

  useEffect(() => { loadSessions(); }, []);

  useEffect(() => {
    if (!active) return;
    loadMessages(active);
    markRead(active).then(loadSessions);
    const it = setInterval(() => loadMessages(active), 4000);
    return () => clearInterval(it);
  }, [active]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    if (!reply.trim() || !active) return;
    setSending(true);
    try {
      await axios.post(`${API}/chat/reply`, {
        sessionId: active, sender: 'admin', name: 'Admin', message: reply.trim(),
      }, { headers: authHeaders });
      setReply('');
      await loadMessages(active);
      await loadSessions();
    } finally { setSending(false); }
  };

  const formatTime = (iso) => {
    try {
      const loc = lang === 'ru' ? 'ru-RU' : lang === 'pl' ? 'pl-PL' : 'en-GB';
      return new Date(iso).toLocaleString(loc, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  return (
    <div className="overlay" onClick={onClose} data-testid="chat-admin-modal">
      <div className="modal-card max-w-4xl p-0 relative overflow-hidden" onClick={e => e.stopPropagation()} style={{ height: '80vh', display: 'flex', flexDirection: 'column' }}>

        {/* Шапка */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-yellow-700/20 gold-bg">
          <div className="flex items-center gap-2 text-black">
            {active && (
              <button onClick={() => { setActive(null); setMessages([]); }} className="p-1 rounded-full hover:bg-black/10" data-testid="chat-admin-back">
                <ArrowLeft size={18} />
              </button>
            )}
            <MessageCircle size={18} />
            <span className="font-display font-bold">{l.title}</span>
          </div>
          <div className="flex items-center gap-1">
            {active && (
              <button onClick={() => deleteSession(active)} className="p-2 rounded-full hover:bg-black/10 text-black" data-testid="chat-admin-delete-active" title={l.deleteTitle}>
                <Trash2 size={16} />
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-full hover:bg-black/10 text-black" data-testid="chat-admin-close"><X size={18} /></button>
          </div>
        </div>

        {/* Список сессий */}
        {!active ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2" data-testid="chat-sessions-list">
            {loading && <div className="text-zinc-500 text-sm">{l.loading}</div>}
            {!loading && sessions.length === 0 && (
              <div className="text-zinc-500 text-sm py-12 text-center">{l.noMessages}</div>
            )}
            {sessions.map(s => (
              <div key={s.sessionId} className="group relative">
                <button onClick={() => setActive(s.sessionId)}
                  data-testid={`chat-session-${s.sessionId}`}
                  className="w-full text-left p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-yellow-700/40 hover:bg-yellow-500/5 transition">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative flex-shrink-0">
                        <div className="w-10 h-10 rounded-full gold-bg flex items-center justify-center text-black font-bold">
                          {(s.name || l.guest)[0].toUpperCase()}
                        </div>
                        {s.unread > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center" data-testid={`session-unread-${s.sessionId}`}>
                            {s.unread}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`truncate ${s.unread > 0 ? 'font-bold text-yellow-300' : 'font-semibold'}`}>{s.name || l.guest}</div>
                        <div className="text-xs text-zinc-400 truncate">{s.lastMessage}</div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 flex items-center gap-2">
                      <div>
                        <div className="text-xs text-zinc-500">{formatTime(s.lastAt)}</div>
                        <div className="inline-block mt-1 px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400 text-[10px] font-semibold">{s.count}</div>
                      </div>
                      <button onClick={(e) => deleteSession(s.sessionId, e)} className="p-2 rounded-full hover:bg-red-500/20 opacity-0 group-hover:opacity-100 transition" data-testid={`delete-session-${s.sessionId}`} title={l.deleteTitle}>
                        <Trash2 size={14} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-black/30" data-testid="chat-thread">
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                  <div className="max-w-[75%]">
                    {m.sender === 'user' && <div className="text-[10px] text-zinc-500 mb-0.5 px-1">{m.name || l.guest}</div>}
                    <div className={`px-3 py-2 rounded-2xl text-sm ${m.sender === 'admin' ? 'gold-bg text-black' : 'bg-white/10 text-zinc-100'}`}>
                      {m.message}
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-0.5 px-1">{formatTime(m.created_at)}</div>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <div className="flex gap-2 p-3 border-t border-white/10 bg-black/60">
              <input className="input-dark flex-1" placeholder={l.reply}
                value={reply} onChange={e => setReply(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                data-testid="chat-admin-reply-input" />
              <button onClick={send} disabled={sending || !reply.trim()} className="btn-gold px-4" data-testid="chat-admin-reply-send"><Send size={16} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
