import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { translations, CURRENCIES, SYMBOLS } from './i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AppContext = createContext(null);

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('rd_lang') || 'ru');
  const [currency, setCurrency] = useState(() => localStorage.getItem('rd_currency') || 'PLN');
  const [rates, setRates] = useState({ PLN: 1, EUR: 0.23, USD: 0.25, GBP: 0.20 });
  const [token, setToken] = useState(() => localStorage.getItem('rd_token') || null);
  const [user, setUser] = useState(null);
  const [cars, setCars] = useState([]);
  const [archivedCars, setArchivedCars] = useState([]);

  const t = translations[lang];

  useEffect(() => { localStorage.setItem('rd_lang', lang); }, [lang]);
  useEffect(() => { localStorage.setItem('rd_currency', currency); }, [currency]);

  useEffect(() => {
    axios.get(`${API}/currency/rates`).then(r => setRates(r.data.rates)).catch(() => {});
  }, []);

  useEffect(() => {
    if (token) {
      axios.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => setUser(r.data))
        .catch(() => { setToken(null); localStorage.removeItem('rd_token'); });
    }
  }, [token]);

  const loadCars = useCallback(async () => {
    const r = await axios.get(`${API}/cars?archived=false`);
    setCars(r.data);
  }, []);

  const loadArchived = useCallback(async () => {
    if (!token) return;
    const r = await axios.get(`${API}/cars?archived=true`);
    setArchivedCars(r.data);
  }, [token]);

  useEffect(() => { loadCars(); }, [loadCars]);

  const login = async (email, password) => {
    const r = await axios.post(`${API}/auth/login`, { email, password });
    setToken(r.data.token);
    setUser(r.data.user);
    localStorage.setItem('rd_token', r.data.token);
    return r.data;
  };

  const register = async (email, password, name, phone) => {
    const r = await axios.post(`${API}/auth/register`, { email, password, name, phone });
    setToken(r.data.token);
    setUser(r.data.user);
    localStorage.setItem('rd_token', r.data.token);
    return r.data;
  };

  const logout = () => {
    setToken(null); setUser(null); localStorage.removeItem('rd_token');
  };

  const convert = (priceInPLN) => {
    const rate = rates[currency] || 1;
    return priceInPLN * rate;
  };
  const fmt = (priceInPLN, opts = {}) => {
    const val = convert(priceInPLN);
    const rounded = opts.precise ? val.toFixed(2) : Math.round(val);
    return `${rounded} ${SYMBOLS[currency]}`;
  };

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  return (
    <AppContext.Provider value={{
      lang, setLang, currency, setCurrency, rates, t,
      token, user, login, register, logout, authHeaders,
      cars, archivedCars, loadCars, loadArchived,
      convert, fmt, API, CURRENCIES, SYMBOLS,
    }}>
      {children}
    </AppContext.Provider>
  );
};
