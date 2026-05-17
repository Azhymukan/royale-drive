# ROYALE DRIVE — PRD

## Original Problem Statement
Создание сайта премиальной аренды авто в Варшаве ROYALE DRIVE на базе шаблона `https://warszawa-drive-d71x.arcada.app/`. Аналог исходника, переписан с нуля.

## Tech Stack
- Frontend: React (CRA) + Tailwind CSS + Framer Motion + Lucide icons
- Backend: FastAPI + Motor (async MongoDB)
- DB: MongoDB
- Auth: JWT (PyJWT + bcrypt)

## Implemented (2026-01)
- Тёмная премиум-тема (#050507) с золотой палитрой (#d4af37/#f9e076/#b8860b), Playfair Display + Inter
- Hero с плавающими категориями (Framer Motion + parallax по скроллу)
- Каталог: 12 авто (BMW 420i/X5, Toyota Corolla/Camry, Mercedes S500, Audi A4, VW Golf, Tesla Model 3, Porsche 911, Range Rover Velar, Skoda Octavia, Hyundai i30)
- Фильтры: Все / Эконом / Премиум / Бизнес / Такси
- Карточки с рейтингом, ценой, расходом, фичами, бейдж TAXI для машин такси
- Модалка авто: галерея с авто-переключением, переключатель Прокат(1-6д)/Аренда(7-90д), чекбокс «для такси» (+20%), ползунок дней, быстрые кнопки, расчёт цены (скидки 5/10/15/20%) + доставка 150 zł
- Блок выкупа в рассрочку: первый взнос 10/20/30%, срок 12/24/36 мес, 20% годовых
- Форма бронирования: дата/время/место получения (офис/аэропорт/доставка с адресом и временем)/имя/телефон
- Админка: вход admin@royale.pl/admin, кнопки «Добавить авто» / «Архив» / «Брони» / «Заявки», edit/archive на карточках, restore из архива
- Загрузка фото на бэк (multipart → base64 data URL, до 5MB)
- Чат-виджет (сохраняется в БД, 5-сек поллинг)
- Мультиязычность RU/EN/PL (полные переводы)
- 4 валюты (PLN/EUR/USD/GBP) с реальными курсами через open.er-api.com (с фоллбэком)
- Футер: контакты, оплата, соцсети, форма «Оставить заявку»

## Backend Endpoints
- POST `/api/auth/login`, GET `/api/auth/me`
- GET/POST/PUT/DELETE `/api/cars`, POST `/api/cars/{id}/restore`
- POST `/api/upload` (admin)
- POST/GET `/api/bookings`
- POST/GET `/api/leads`
- POST `/api/chat`, GET `/api/chat/{sessionId}`, GET `/api/chat`, POST `/api/chat/reply`
- GET `/api/currency/rates`

## Testing
- Iteration 1: backend 19/19 PASSED, frontend ~90% — исправлены: 1 битый Unsplash URL (Range Rover), контраст плавающих категорий в Hero.

## Backlog / Next Steps
- Telegram bot уведомления о новых заявках (готово место в коде, нужны токены)
- Расширенная админка для просмотра/ответа в чат-сессиях
- Email уведомления (Resend/SendGrid)
- Stripe оплата онлайн
- SEO мета-теги и Open Graph
- Светлая тема (переключатель)
