import React, { useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Catalog from './components/Catalog';
import CarModal from './components/CarModal';
import AuthModal from './components/AuthModal';
import CarForm from './components/CarForm';
import ArchiveModal from './components/ArchiveModal';
import ChatWidget from './components/ChatWidget';
import ChatAdminModal from './components/ChatAdminModal';
import ProfileModal from './components/ProfileModal';
import PaymentModal from './components/PaymentModal';
import Footer from './components/Footer';
import { AdminListModal } from './components/AdminListModal';
import { BookingsModal } from './components/BookingsModal';
import { UsersModal } from './components/UsersModal';
import { LeadsModal } from './components/LeadsModal';
import './App.css';

function Shell() {
  const { loadCars, t, user, currency } = useApp();
  const [selectedCar, setSelectedCar] = useState(null);
  const [authMode, setAuthMode] = useState(null); // 'login' | 'register' | null
  const [showForm, setShowForm] = useState(false);
  const [editingCar, setEditingCar] = useState(null);
  const [showArchive, setShowArchive] = useState(false);
  const [showBookings, setShowBookings] = useState(false);
  const [showLeads, setShowLeads] = useState(false);
  const [showChats, setShowChats] = useState(false);
  const [showUsers, setShowUsers] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [payBooking, setPayBooking] = useState(null); // {id, total, currency}

  const archiveCar = async (car) => {
    if (!window.confirm(`Архивировать ${car.name}?`)) return;
    const token = localStorage.getItem('rd_token');
    await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/cars/${car.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    await loadCars();
  };

  return (
    <div className="min-h-screen">
      <Header
        onLogin={() => setAuthMode('login')}
        onRegister={() => setAuthMode('register')}
        onProfile={() => setShowProfile(true)}
        onAddCar={() => { setEditingCar(null); setShowForm(true); }}
        onArchive={() => setShowArchive(true)}
        onBookings={() => setShowBookings(true)}
        onLeads={() => setShowLeads(true)}
        onChats={() => setShowChats(true)}
        onUsers={() => setShowUsers(true)}
      />
      <Hero />
      <Catalog
        onOpenCar={setSelectedCar}
        onEditCar={(c) => { setEditingCar(c); setShowForm(true); }}
        onArchiveCar={archiveCar}
      />
      <Footer />
      <ChatWidget />

      {selectedCar && <CarModal car={selectedCar} onClose={() => setSelectedCar(null)} />}
      {authMode && <AuthModal defaultTab={authMode} onClose={() => setAuthMode(null)} />}
      {showProfile && user && (
        <ProfileModal
          onClose={() => setShowProfile(false)}
          onPay={(b) => setPayBooking({ id: b.id, total: Math.round(b.total), currency: b.currency })}
        />
      )}
      {payBooking && (
        <PaymentModal
          bookingId={payBooking.id}
          amount={payBooking.total}
          currency={payBooking.currency}
          onClose={() => setPayBooking(null)}
          onPaid={() => { setPayBooking(null); /* profile auto-reloads on open */ }}
        />
      )}
      {showForm && <CarForm initial={editingCar} onClose={() => setShowForm(false)} onSaved={async () => { setShowForm(false); await loadCars(); }} />}
      {showArchive && <ArchiveModal onClose={() => setShowArchive(false)} onChanged={loadCars} />}
      {showBookings && (
        <BookingsModal onClose={() => setShowBookings(false)} onCountChange={(n) => { }} />
      )}
      {showLeads && <LeadsModal onClose={() => setShowLeads(false)} />}
      {showChats && <ChatAdminModal onClose={() => setShowChats(false)} />}
      {showUsers && <UsersModal onClose={() => setShowUsers(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}