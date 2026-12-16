# RoyaleDrive — car rental platform for Warsaw

A full-stack web platform for renting cars in Warsaw — for personal use, for ride-hailing work (Uber / Bolt), or as **rent-to-own**, where weekly payments go towards buying the car.

Built as my Bachelor's thesis in Computer Science (Vistula University, Warsaw, 2026). The idea comes from my own experience as a ride-hailing driver in Warsaw.

**Stack:** Python · FastAPI · MongoDB Atlas (Motor) · React 19 · Tailwind CSS · JWT · Telegram Bot API · pytest

## Features

**For customers**
- Car catalogue with filters, photos, specs and reviews
- Booking flow: choose dates → price calculation → card payment (simulated, only the last 4 digits are stored)
- Taxi mode: minimum 30-day rental with weekly payments; rent-to-own with a buyout price
- Extending a rental (15% discount) with automatic return-date calculation
- User accounts: my bookings, payment history, saved cards, loyalty points (+100 on sign-up, +10 per 100 PLN)
- Live support chat with the manager
- Interface in **3 languages** (EN / PL / RU) and prices in **4 currencies** (PLN / EUR / USD / GBP) with live exchange rates

**For the admin**
- Add, edit, archive and restore cars; image upload
- Manage bookings, statuses, users and leads
- Chat inbox with unread counter and sound notifications
- Telegram notifications for new bookings, payments and chat messages

**Backend**
- REST API with 40 endpoints, JWT authentication with user and admin roles, bcrypt password hashing
- Automated API tests with pytest (`backend/tests`)

## Project structure

```
backend/
  server.py            FastAPI app: models, endpoints, auth, Telegram, seed data
  requirements.txt
  tests/               pytest API tests
  .env.example
frontend/
  src/
    App.js, AppContext.js   app shell and API/state layer
    i18n.js                 EN / PL / RU translations
    components/             Catalog, CarModal, BookingModal, PaymentModal, ProfileModal, ChatWidget, admin modals…
  .env.example
```

## Run locally

You need Python 3.11+, Node.js 18+ and a MongoDB database (a free MongoDB Atlas cluster works).

**Backend**
```bash
cd backend
cp .env.example .env          # fill in MONGO_URL, JWT_SECRET, ADMIN_PASSWORD
pip install -r requirements.txt
python -m uvicorn server:app --reload --port 8000
```

**Frontend**
```bash
cd frontend
cp .env.example .env          # REACT_APP_BACKEND_URL=http://localhost:8000
npm install --legacy-peer-deps
npm start
```

The site opens at http://localhost:3000. On first start the backend creates the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and fills the catalogue with demo cars.

**Tests**
```bash
cd backend
pytest
```

## Notes
- Payments are simulated: no real money is charged and full card numbers are never stored.
- Car photos in the demo catalogue come from Unsplash.
