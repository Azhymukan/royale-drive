# ROYALE DRIVE — PRD

## Original Problem Statement
Создание сайта премиальной аренды авто в Варшаве ROYALE DRIVE на базе шаблона `https://warszawa-drive-d71x.arcada.app/`. Аналог исходника, переписан с нуля.

## Tech Stack
- Frontend: React (CRA) + Tailwind CSS + Framer Motion + Lucide icons
- Backend: FastAPI + Motor (async MongoDB) + httpx (для Telegram)
- DB: MongoDB
- Auth: JWT (PyJWT + bcrypt)

## Implemented

### Phase 1 (initial MVP)
- Тёмная премиум-тема (золото на чёрном), Playfair Display + Inter
- Hero с плавающими категориями
- 12 авто, фильтры, карточки, модалка с расчётом цен
- Бронирование, лиды, чат-виджет, мультиязычность RU/EN/PL, 4 валюты с реальными курсами
- Админка: вход admin@royale.pl/admin, добавление/редактирование/архив авто

### Phase 2 (chat module)
- Раздел чат-сессий в админке (ChatAdminModal)
- Звуковые уведомления + красный пульсирующий индикатор непрочитанных в Header
- Mark-read при открытии сессии; удаление сессий
- Поиск/фильтр по сессиям (заложено в UI; работают только сортировка по lastAt)
- Авто-приветствие от менеджера при первом открытии чата клиентом (RU/EN/PL)

### Phase 3 (user accounts + payments + extended fleet)
- **Регистрация** пользователей (`POST /api/auth/register`), +100 баллов лояльности при создании
- **AuthModal** с табами Login/Register
- **Личный кабинет** (ProfileModal):
  - Мои брони с цветными статусами (pending/paid/active/returned/cancelled)
  - Платежи (история, last4 карты)
  - Сохранённые карты (без полного номера)
  - Чат поддержки (отдельный support_<userId> session)
  - Бейдж баллов лояльности
- **Имитация оплаты картой** (PaymentModal):
  - Реалистичная форма с превью карты (номер, имя, срок, CVV)
  - Анимация «Обработка...» → «Оплачено»
  - Backend `POST /api/bookings/{id}/pay` обновляет статус, создаёт payment, сохраняет карту (last4 only), начисляет 10 баллов/100 PLN
- **Продление аренды** (`POST /api/bookings/{id}/extend`): скидка 15%, пересчёт даты возврата
- **Возврат даты** (returnDate) автоматически считается из date + days
- **Hero** теперь с крутящимися премиум-фото авто в фоне (parallax по скроллу), индикатор-точки
- **Каталог расширен до 39 авто**: + BMW 320d/530e/i4, Mercedes C220d/E300/EQS, Audi Q5/Q7/RS6, Porsche Cayenne, Tesla Model Y/S Plaid, VW Passat/Polo, Kia Ceed, Renault Megane, Ford Focus, Opel Insignia, Mazda CX-5, Lexus ES, MINI Cooper SE, Nissan Leaf, Dacia Duster, Citroen C5 Aircross, Skoda Superb, Toyota RAV4
- **Лицензия Варшава** — отображается бейдж в CarModal при включении опции «для работы в такси»
- **Telegram-уведомления**: при новом бронировании, оплате и user-сообщении в чате (нужны `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` в `.env`)
- **Админка броней** расширена: даты, returnDate, status, paidAt, адрес доставки, forTaxi флаг

## Backend Endpoints (актуальный список)
**Auth:** `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`
**User profile:** `GET /api/me/bookings`, `GET /api/me/payments`, `GET /api/me/cards`
**Cars:** GET/POST/PUT/DELETE `/api/cars`, POST `/api/cars/{id}/restore`
**Bookings:** POST `/api/bookings`, POST `/api/bookings/{id}/pay`, POST `/api/bookings/{id}/extend`, GET `/api/bookings` (admin), POST `/api/bookings/{id}/status` (admin)
**Leads:** POST `/api/leads`, GET `/api/leads` (admin)
**Chat:** POST/GET `/api/chat`, GET `/api/chat/{sid}`, POST `/api/chat/{sid}/read`, DELETE `/api/chat/{sid}`, GET `/api/chat/unread/total`, POST `/api/chat/reply`, POST `/api/chat/greet`
**Currency:** GET `/api/currency/rates`
**Upload:** POST `/api/upload`

## Testing
- Iteration 1: backend 19/19 PASSED
- Iteration 2: backend **33/33 PASSED** (auth/register/duplicate, /me/bookings|payments|cards, pay flow с last4 + лояльностью, extend +15%, cross-user 403, статус брони, chat unread/read/delete; полная регрессия)

## Backlog / Next Steps
- Получить от пользователя `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` и протестировать реальную доставку
- Поиск/фильтр сессий в админ-чате (UI заготовка есть)
- Browser desktop notifications (Notification API)
- SEO мета-теги
- Stripe для реальной оплаты (вместо мока)
- Промокоды и реферальная программа
