import React, { useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Catalog from './components/Catalog';
import CarModal from './components/CarModal';
import LoginModal from './components/LoginModal';
import CarForm from './components/CarForm';
import ArchiveModal from './components/ArchiveModal';
import ChatWidget from './components/ChatWidget';
import ChatAdminModal from './components/ChatAdminModal';
import Footer from './components/Footer';
import { AdminListModal } from './components/AdminListModal';
import './App.css';

function Shell() {
  const { loadCars, t } = useApp();
  const [selectedCar, setSelectedCar] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCar, setEditingCar] = useState(null);
  const [showArchive, setShowArchive] = useState(false);
  const [showBookings, setShowBookings] = useState(false);
  const [showLeads, setShowLeads] = useState(false);
  const [showChats, setShowChats] = useState(false);

  const archiveCar = async (car) => {
    if (!window.confirm(`Архивировать ${car.name}?`)) return;
    const token = localStorage.getItem('rd_token');
    await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/cars/${car.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    await loadCars();
  };

  return (
    <div className="min-h-screen">
      <Header
        onLogin={() => setShowLogin(true)}
        onAddCar={() => { setEditingCar(null); setShowForm(true); }}
        onArchive={() => setShowArchive(true)}
        onBookings={() => setShowBookings(true)}
        onLeads={() => setShowLeads(true)}
        onChats={() => setShowChats(true)}
      />
      <Hero/>
      <Catalog
        onOpenCar={setSelectedCar}
        onEditCar={(c) => { setEditingCar(c); setShowForm(true); }}
        onArchiveCar={archiveCar}
      />
      <Footer/>
      <ChatWidget/>

      {selectedCar && <CarModal car={selectedCar} onClose={() => setSelectedCar(null)}/>}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)}/>}
      {showForm && <CarForm initial={editingCar} onClose={() => setShowForm(false)} onSaved={async () => { setShowForm(false); await loadCars(); }}/>}
      {showArchive && <ArchiveModal onClose={() => setShowArchive(false)} onChanged={loadCars}/>}
      {showBookings && (
        <AdminListModal title={t.nav.bookings} endpoint="/bookings" testid="bookings-modal"
          fields={[
            {key: 'created_at', label: 'Дата'},
            {key: 'carName', label: 'Авто'},
            {key: 'name', label: 'Клиент'},
            {key: 'phone', label: 'Телефон'},
            {key: 'days', label: 'Дней'},
            {key: 'total', label: 'Сумма'},
            {key: 'currency', label: 'Валюта'},
            {key: 'pickup', label: 'Получение'},
          ]} onClose={() => setShowBookings(false)}/>
      )}
      {showLeads && (
        <AdminListModal title={t.nav.leads} endpoint="/leads" testid="leads-modal"
          fields={[
            {key: 'created_at', label: 'Дата'},
            {key: 'name', label: 'Имя'},
            {key: 'phone', label: 'Телефон'},
            {key: 'message', label: 'Сообщение'},
          ]} onClose={() => setShowLeads(false)}/>
      )}
      {showChats && <ChatAdminModal onClose={() => setShowChats(false)}/>}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell/>
    </AppProvider>
  );
}
