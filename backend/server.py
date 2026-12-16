from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import base64
import httpx
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File, Form
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

# ---------- DB ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ---------- App ----------
app = FastAPI(title="ROYALE DRIVE API")
api = APIRouter(prefix="/api")

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = "HS256"

# ---------- Models ----------
class Car(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    brand: str
    model: str
    year: int
    category: Literal['economy', 'premium', 'business', 'taxi', 'sport', 'electric']
    images: List[str] = []
    pricePerDay: float
    pricePerWeek: float
    pricePerMonth: float
    pricePerWeekTaxi: Optional[float] = None
    pricePerMonthTaxi: Optional[float] = None
    transmission: str
    fuel: str
    consumption: str
    seats: int
    rating: float = 4.5
    reviews: int = 0
    features: List[str] = []
    rentalTypes: List[str] = ['lease', 'rent']
    buyoutPrice: float
    forTaxi: bool = False
    archived: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarCreate(BaseModel):
    name: str
    brand: str
    model: str
    year: int
    category: str
    images: List[str] = []
    pricePerDay: float
    pricePerWeek: float
    pricePerMonth: float
    pricePerWeekTaxi: Optional[float] = None
    pricePerMonthTaxi: Optional[float] = None
    transmission: str
    fuel: str
    consumption: str
    seats: int = 5
    rating: float = 4.5
    reviews: int = 0
    features: List[str] = []
    buyoutPrice: float
    forTaxi: bool = False

class LoginReq(BaseModel):
    email: str
    password: str

class RegisterReq(BaseModel):
    email: str
    password: str
    name: str
    phone: Optional[str] = None

class CardPayReq(BaseModel):
    bookingId: str
    cardNumber: str
    cardName: str
    expiry: str
    cvv: str

class ExtendReq(BaseModel):
    extraDays: int

class SupportMessageCreate(BaseModel):
    message: str
    bookingId: Optional[str] = None

class Booking(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    userId: Optional[str] = None
    carId: str
    carName: str
    name: str
    phone: str
    date: str
    time: str
    pickup: str  # office | airport | delivery
    address: Optional[str] = None
    deliveryTime: Optional[str] = None
    rentalType: str  # lease | rent | taxi_monthly
    days: int
    forTaxi: bool = False
    weeklyPayment: Optional[float] = None  # for taxi: weekly amount to pay
    nextPaymentDate: Optional[str] = None  # next weekly due date
    total: float
    currency: str = 'PLN'
    status: str = 'pending'  # pending | paid | active | returned | cancelled
    paidAt: Optional[str] = None
    returnDate: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BookingCreate(BaseModel):
    carId: str
    carName: str
    name: str
    phone: str
    date: str
    time: str
    pickup: str
    address: Optional[str] = None
    deliveryTime: Optional[str] = None
    rentalType: str
    days: int
    forTaxi: bool = False
    total: float
    currency: str = 'PLN'

class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    message: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class LeadCreate(BaseModel):
    name: str
    phone: str
    message: str

class ReviewCreate(BaseModel):
    car_id: str
    rating: int  # 1-5
    comment: str = ""

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sessionId: str
    sender: str  # user | admin
    name: Optional[str] = None
    message: str
    readByAdmin: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ChatMessageCreate(BaseModel):
    sessionId: str
    sender: str = 'user'
    name: Optional[str] = None
    message: str

# ---------- Auth helpers ----------
def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_pw(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)

async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401, "Not authenticated")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user

async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    return user

# ---------- Telegram ----------
async def send_telegram(text: str):
    bot = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not bot or not chat:
        return  # not configured
    try:
        async with httpx.AsyncClient(timeout=5.0) as cli:
            await cli.post(
                f"https://api.telegram.org/bot{bot}/sendMessage",
                json={"chat_id": chat, "text": text, "parse_mode": "HTML"},
            )
    except Exception as e:
        logging.warning(f"Telegram failed: {e}")

# ---------- Auth endpoints ----------
@api.post("/auth/login")
async def login(req: LoginReq):
    email = req.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_pw(req.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    if user.get("blocked"):
        raise HTTPException(403, "Account blocked")
    token = create_token(user["id"], user["email"], user["role"])
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "role": user["role"], "name": user.get("name", "User"), "phone": user.get("phone")}}

@api.post("/auth/register")
async def register(req: RegisterReq):
    email = req.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = str(uuid.uuid4())
    await db.users.insert_one({
        "id": uid,
        "email": email,
        "password_hash": hash_pw(req.password),
        "name": req.name,
        "phone": req.phone,
        "role": "user",
        "loyaltyPoints": 100,  # welcome bonus
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    token = create_token(uid, email, "user")
    return {"token": token, "user": {"id": uid, "email": email, "role": "user", "name": req.name, "phone": req.phone, "loyaltyPoints": 100}}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ---------- User profile ----------
@api.get("/me/bookings")
async def my_bookings(user: dict = Depends(get_current_user)):
    docs = await db.bookings.find({"userId": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs

@api.get("/me/payments")
async def my_payments(user: dict = Depends(get_current_user)):
    docs = await db.payments.find({"userId": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs

@api.get("/me/cards")
async def my_cards(user: dict = Depends(get_current_user)):
    docs = await db.cards.find({"userId": user["id"]}, {"_id": 0, "fullNumber": 0}).to_list(20)
    return docs

@api.delete("/me/cards/{card_id}")
async def delete_card(card_id: str, user: dict = Depends(get_current_user)):
    res = await db.cards.delete_one({"id": card_id, "userId": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Card not found")
    return {"ok": True}

# ---------- Cars endpoints ----------
@api.get("/cars")
async def list_cars(archived: bool = False):
    cars = await db.cars.find({"archived": archived}, {"_id": 0}).to_list(500)
    return cars

@api.get("/cars/{car_id}")
async def get_car(car_id: str):
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    if not car:
        raise HTTPException(404, "Car not found")
    return car

@api.post("/cars", dependencies=[Depends(require_admin)])
async def create_car(payload: CarCreate):
    car = Car(**payload.model_dump())
    doc = car.model_dump()
    await db.cars.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.put("/cars/{car_id}", dependencies=[Depends(require_admin)])
async def update_car(car_id: str, payload: CarCreate):
    update = payload.model_dump()
    res = await db.cars.update_one({"id": car_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Car not found")
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    return car

@api.delete("/cars/{car_id}", dependencies=[Depends(require_admin)])
async def archive_car(car_id: str):
    res = await db.cars.update_one({"id": car_id}, {"$set": {"archived": True}})
    if res.matched_count == 0:
        raise HTTPException(404, "Car not found")
    return {"ok": True}

@api.delete("/cars/{car_id}/permanent", dependencies=[Depends(require_admin)])
async def delete_car_permanent(car_id: str):
    res = await db.cars.delete_one({"id": car_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Car not found")
    return {"ok": True}

@api.post("/cars/{car_id}/restore", dependencies=[Depends(require_admin)])
async def restore_car(car_id: str):
    res = await db.cars.update_one({"id": car_id}, {"$set": {"archived": False}})
    if res.matched_count == 0:
        raise HTTPException(404, "Car not found")
    return {"ok": True}

# ---------- File upload ----------
@api.post("/upload")
async def upload_image(file: UploadFile = File(...), user: dict = Depends(require_admin)):
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(400, "File too big (max 5MB)")
    b64 = base64.b64encode(content).decode('utf-8')
    mime = file.content_type or 'image/jpeg'
    data_url = f"data:{mime};base64,{b64}"
    return {"url": data_url}

# ---------- Bookings ----------
@api.post("/bookings")
async def create_booking(payload: BookingCreate, request: Request):
    b = Booking(**payload.model_dump())
    # attach user if authenticated
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        try:
            p = jwt.decode(auth[7:], JWT_SECRET, algorithms=[JWT_ALG])
            b.userId = p.get("sub")
        except Exception:
            pass
    # taxi rules: enforce minimum 30 days + weekly payments
    if b.forTaxi:
        if b.days < 30:
            b.days = 30
        weeks = max(1, b.days // 7)
        b.weeklyPayment = round(b.total / weeks, 2)
        try:
            from datetime import datetime as _dt
            start = _dt.fromisoformat(b.date)
            b.nextPaymentDate = (start + timedelta(days=7)).date().isoformat()
        except Exception:
            pass
    # compute return date
    try:
        from datetime import datetime as _dt
        start = _dt.fromisoformat(b.date)
        b.returnDate = (start + timedelta(days=b.days)).date().isoformat()
    except Exception:
        b.returnDate = None
    await db.bookings.insert_one(b.model_dump())
    # Telegram notification
    taxi_info = f"\n🚕 ТАКСИ • еженедельно: {b.weeklyPayment} {b.currency}" if b.forTaxi else ""
    await send_telegram(
        f"<b>🚗 Новое бронирование</b>\nАвто: {b.carName}\nКлиент: {b.name} ({b.phone}){taxi_info}\nДата: {b.date} {b.time}\nДней: {b.days}\nИтого: {b.total} {b.currency}\nID: {b.id[:8]}"
    )
    return {"ok": True, "id": b.id, "status": b.status, "returnDate": b.returnDate, "days": b.days, "weeklyPayment": b.weeklyPayment, "nextPaymentDate": b.nextPaymentDate}

@api.post("/bookings/{booking_id}/pay")
async def pay_booking(booking_id: str, req: CardPayReq, user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(404, "Booking not found")
    is_taxi = booking.get("forTaxi", False)
    # for taxi: pay weekly. For regular: pay once and mark paid.
    if not is_taxi and booking.get("status") == "paid":
        return {"ok": True, "alreadyPaid": True}
    # mock payment: validate basic format
    digits = ''.join(ch for ch in req.cardNumber if ch.isdigit())
    if len(digits) < 12 or len(req.cvv) < 3:
        raise HTTPException(400, "Invalid card data")
    now_iso = datetime.now(timezone.utc).isoformat()
    amount = booking.get("weeklyPayment") if is_taxi else booking["total"]
    if is_taxi:
        # advance next payment date by 7 days
        try:
            from datetime import datetime as _dt
            cur = booking.get("nextPaymentDate") or booking["date"]
            nxt = (_dt.fromisoformat(cur) + timedelta(days=7)).date().isoformat()
        except Exception:
            nxt = None
        await db.bookings.update_one({"id": booking_id}, {"$set": {"status": "active", "nextPaymentDate": nxt, "paidAt": now_iso}})
    else:
        await db.bookings.update_one({"id": booking_id}, {"$set": {"status": "paid", "paidAt": now_iso}})
    # save payment record
    await db.payments.insert_one({
        "id": str(uuid.uuid4()),
        "userId": user["id"],
        "bookingId": booking_id,
        "amount": amount,
        "currency": booking.get("currency", "PLN"),
        "cardLast4": digits[-4:],
        "type": "weekly_taxi" if is_taxi else "full",
        "created_at": now_iso,
    })
    # save card (last4 only)
    await db.cards.update_one(
        {"userId": user["id"], "last4": digits[-4:]},
        {"$set": {"userId": user["id"], "last4": digits[-4:], "name": req.cardName, "expiry": req.expiry, "added_at": now_iso}},
        upsert=True,
    )
    # loyalty points: +10 per 100 PLN spent
    pts = int(amount / 100) * 10
    await db.users.update_one({"id": user["id"]}, {"$inc": {"loyaltyPoints": pts}})
    type_label = "💼 Еженедельный платёж (такси)" if is_taxi else "💰 Оплата"
    await send_telegram(f"<b>{type_label}</b>\nБронь {booking_id[:8]} • {booking['carName']}\nСумма: {amount} {booking.get('currency','PLN')}\nКарта: **** {digits[-4:]}")
    return {"ok": True, "status": "active" if is_taxi else "paid", "paidAt": now_iso, "loyaltyEarned": pts, "amount": amount, "nextPaymentDate": (await db.bookings.find_one({"id": booking_id}, {"_id":0})).get("nextPaymentDate")}

@api.post("/bookings/{booking_id}/extend")
async def extend_booking(booking_id: str, req: ExtendReq, user: dict = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(404, "Booking not found")
    if booking.get("userId") and booking["userId"] != user["id"] and user.get("role") != "admin":
        raise HTTPException(403, "Forbidden")
    car = await db.cars.find_one({"id": booking["carId"]})
    if not car:
        raise HTTPException(404, "Car not found")
    extra_cost = car["pricePerDay"] * req.extraDays * 0.85  # 15% discount on extension
    new_days = booking["days"] + req.extraDays
    new_total = booking["total"] + extra_cost
    new_return = None
    try:
        from datetime import datetime as _dt
        start = _dt.fromisoformat(booking["date"])
        new_return = (start + timedelta(days=new_days)).date().isoformat()
    except Exception:
        pass
    await db.bookings.update_one({"id": booking_id}, {"$set": {"days": new_days, "total": new_total, "returnDate": new_return}})
    return {"ok": True, "extraCost": extra_cost, "newTotal": new_total, "newReturnDate": new_return, "newDays": new_days}

@api.get("/bookings", dependencies=[Depends(require_admin)])
async def list_bookings():
    docs = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs

@api.get("/bookings/new/count", dependencies=[Depends(require_admin)])
async def new_bookings_count():
    count = await db.bookings.count_documents({"status": "pending"})
    return {"count": count}


@api.post("/bookings/{booking_id}/status", dependencies=[Depends(require_admin)])
async def update_status(booking_id: str, status: str):
    if status not in ("pending", "paid", "active", "returned", "cancelled"):
        raise HTTPException(400, "Bad status")
    await db.bookings.update_one({"id": booking_id}, {"$set": {"status": status}})
    return {"ok": True}

@api.delete("/bookings/{booking_id}", dependencies=[Depends(require_admin)])
async def delete_booking(booking_id: str):
    res = await db.bookings.delete_one({"id": booking_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Booking not found")
    return {"ok": True}

# ---------- Leads ----------
@api.post("/leads")
async def create_lead(payload: LeadCreate):
    lead = Lead(**payload.model_dump())
    await db.leads.insert_one(lead.model_dump())
    return {"ok": True}

@api.get("/leads", dependencies=[Depends(require_admin)])
async def list_leads():
    docs = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs

@api.delete("/leads/{lead_id}", dependencies=[Depends(require_admin)])
async def delete_lead(lead_id: str):
    res = await db.leads.delete_one({"id": lead_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Lead not found")
    return {"ok": True}

# ---------- Reviews ----------
@api.post("/reviews", dependencies=[Depends(get_current_user)])
async def create_review(payload: ReviewCreate, user: dict = Depends(get_current_user)):
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(400, "Rating must be 1-5")
    # Проверяем что пользователь брал эту машину
    booking = await db.bookings.find_one({"userId": user["id"], "carId": payload.car_id, "status": {"$in": ["returned", "paid", "active"]}})
    if not booking:
        raise HTTPException(403, "You can only review cars you have rented")
    # Проверяем что ещё не оставлял отзыв
    existing = await db.reviews.find_one({"userId": user["id"], "carId": payload.car_id})
    if existing:
        raise HTTPException(400, "You have already reviewed this car")
    review = {
        "id": str(__import__("uuid").uuid4()),
        "carId": payload.car_id,
        "userId": user["id"],
        "userName": user.get("name", "User"),
        "rating": payload.rating,
        "comment": payload.comment,
        "created_at": __import__("datetime").datetime.utcnow().isoformat(),
    }
    await db.reviews.insert_one(review)
    # Обновляем средний рейтинг машины
    all_reviews = await db.reviews.find({"carId": payload.car_id}, {"_id": 0}).to_list(1000)
    avg = round(sum(r["rating"] for r in all_reviews) / len(all_reviews), 1)
    await db.cars.update_one({"id": payload.car_id}, {"$set": {"rating": avg, "reviews": len(all_reviews)}})
    return {"ok": True}

@api.get("/reviews/{car_id}")
async def get_reviews(car_id: str):
    docs = await db.reviews.find({"carId": car_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return docs

@api.get("/users", dependencies=[Depends(require_admin)])
async def list_users():
    docs = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(1000)
    return docs

class UserUpdateReq(BaseModel):
    name: str | None = None
    phone: str | None = None
    role: str | None = None
    blocked: bool | None = None
    new_password: str | None = None

@api.put("/users/{user_id}", dependencies=[Depends(require_admin)])
async def update_user(user_id: str, req: UserUpdateReq):
    update = {}
    if req.name is not None: update["name"] = req.name
    if req.phone is not None: update["phone"] = req.phone
    if req.role is not None:
        if req.role not in ("user", "admin"):
            raise HTTPException(400, "Invalid role")
        update["role"] = req.role
    if req.blocked is not None: update["blocked"] = req.blocked
    if req.new_password: update["password_hash"] = hash_pw(req.new_password)
    if not update:
        raise HTTPException(400, "Nothing to update")
    res = await db.users.update_one({"id": user_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "User not found")
    return {"ok": True}

@api.delete("/users/{user_id}", dependencies=[Depends(require_admin)])
async def delete_user(user_id: str, current: dict = Depends(require_admin)):
    if user_id == current["id"]:
        raise HTTPException(400, "Cannot delete yourself")
    res = await db.users.delete_one({"id": user_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "User not found")
    return {"ok": True}

@api.get("/users/{user_id}/bookings", dependencies=[Depends(require_admin)])
async def user_bookings(user_id: str):
    docs = await db.bookings.find({"userId": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return docs

# ---------- Chat ----------
@api.post("/chat/greet")
async def chat_greet(payload: ChatMessageCreate):
    """Send an auto-greeting from manager. Only if session has no messages yet."""
    existing = await db.chat.count_documents({"sessionId": payload.sessionId})
    if existing > 0:
        return {"ok": True, "skipped": True}
    msg = ChatMessage(
        sessionId=payload.sessionId,
        sender='admin',
        name='Менеджер',
        message=payload.message,
        readByAdmin=True,
    )
    await db.chat.insert_one(msg.model_dump())
    return msg.model_dump()

@api.post("/chat")
async def send_message(payload: ChatMessageCreate):
    msg = ChatMessage(**payload.model_dump())
    # admin messages are pre-read; user messages are unread until viewed
    msg.readByAdmin = (msg.sender == 'admin')
    await db.chat.insert_one(msg.model_dump())
    # Telegram notify on user messages (not on admin's own replies)
    if msg.sender == 'user':
        await send_telegram(
            f"<b>💬 Новое сообщение в чате</b>\nОт: {msg.name or 'Гость'}\nСессия: {msg.sessionId[:12]}\n\n{msg.message}"
        )
    return msg.model_dump()

@api.get("/chat/{session_id}")
async def get_session(session_id: str):
    docs = await db.chat.find({"sessionId": session_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return docs

@api.get("/chat", dependencies=[Depends(require_admin)])
async def list_sessions():
    pipeline = [
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": "$sessionId",
            "lastMessage": {"$first": "$message"},
            "name": {"$first": "$name"},
            "lastAt": {"$first": "$created_at"},
            "count": {"$sum": 1},
            "unread": {"$sum": {"$cond": [{"$and": [{"$eq": ["$sender", "user"]}, {"$ne": ["$readByAdmin", True]}]}, 1, 0]}},
        }},
        {"$sort": {"lastAt": -1}},
    ]
    sessions = await db.chat.aggregate(pipeline).to_list(200)
    return [{"sessionId": s["_id"], "lastMessage": s["lastMessage"], "name": s.get("name"), "lastAt": s["lastAt"], "count": s["count"], "unread": s.get("unread", 0)} for s in sessions]

@api.get("/chat/unread/total", dependencies=[Depends(require_admin)])
async def unread_total():
    n = await db.chat.count_documents({"sender": "user", "readByAdmin": {"$ne": True}})
    return {"unread": n}

@api.post("/chat/{session_id}/read", dependencies=[Depends(require_admin)])
async def mark_read(session_id: str):
    res = await db.chat.update_many(
        {"sessionId": session_id, "sender": "user", "readByAdmin": {"$ne": True}},
        {"$set": {"readByAdmin": True}}
    )
    return {"ok": True, "updated": res.modified_count}

@api.delete("/chat/{session_id}", dependencies=[Depends(require_admin)])
async def delete_session(session_id: str):
    res = await db.chat.delete_many({"sessionId": session_id})
    return {"ok": True, "deleted": res.deleted_count}

@api.post("/chat/reply", dependencies=[Depends(require_admin)])
async def admin_reply(payload: ChatMessageCreate):
    payload.sender = 'admin'
    msg = ChatMessage(**payload.model_dump())
    msg.readByAdmin = True
    await db.chat.insert_one(msg.model_dump())
    return msg.model_dump()

# ---------- Currency ----------
_rates_cache = {"ts": 0, "data": None}

@api.get("/currency/rates")
async def currency_rates():
    now = datetime.now(timezone.utc).timestamp()
    if _rates_cache["data"] and (now - _rates_cache["ts"] < 3600):
        return _rates_cache["data"]
    try:
        async with httpx.AsyncClient(timeout=8.0) as cli:
            r = await cli.get("https://open.er-api.com/v6/latest/PLN")
            data = r.json()
            rates = data.get("rates", {})
            out = {
                "base": "PLN",
                "rates": {
                    "PLN": 1.0,
                    "EUR": rates.get("EUR", 0.23),
                    "USD": rates.get("USD", 0.25),
                    "GBP": rates.get("GBP", 0.20),
                }
            }
            _rates_cache["data"] = out
            _rates_cache["ts"] = now
            return out
    except Exception:
        return {"base": "PLN", "rates": {"PLN": 1.0, "EUR": 0.23, "USD": 0.25, "GBP": 0.20}}

# ---------- Seed ----------
SEED_CARS = [
    {"name": "BMW 420i Gran Coupe", "brand": "BMW", "model": "420i", "year": 2023, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900", "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900"],
     "pricePerDay": 450, "pricePerWeek": 2678, "pricePerMonth": 10800, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "6.8л", "seats": 5, "rating": 4.9, "reviews": 124, "features": ["Harman Kardon", "Панорама", "Кожа Dakota"], "buyoutPrice": 165000, "forTaxi": False},
    {"name": "Toyota Corolla Hybrid", "brand": "Toyota", "model": "Corolla", "year": 2024, "category": "taxi",
     "images": ["https://images.unsplash.com/photo-1623869675781-80aa31012a5a?w=900", "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900"],
     "pricePerDay": 120, "pricePerWeek": 714, "pricePerMonth": 2880, "pricePerWeekTaxi": 857, "pricePerMonthTaxi": 3456,
     "transmission": "Автомат", "fuel": "Гибрид", "consumption": "4.2л", "seats": 5, "rating": 4.8, "reviews": 210,
     "features": ["Такси лицензия", "Эконом 4.2л", "Toyota Safety"], "buyoutPrice": 95000, "forTaxi": True},
    {"name": "Mercedes-Benz S500", "brand": "Mercedes", "model": "S500", "year": 2023, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1563720223185-11003d516935?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=900"],
     "pricePerDay": 890, "pricePerWeek": 5296, "pricePerMonth": 21360, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "8.5л", "seats": 5, "rating": 5.0, "reviews": 89, "features": ["MBUX", "Массаж", "Burmester 4D"], "buyoutPrice": 420000, "forTaxi": False},
    {"name": "Audi A4 Sportback", "brand": "Audi", "model": "A4", "year": 2023, "category": "business",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900"],
     "pricePerDay": 380, "pricePerWeek": 2261, "pricePerMonth": 9120, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.4л", "seats": 5, "rating": 4.7, "reviews": 156, "features": ["Quattro", "Virtual Cockpit", "Matrix LED"], "buyoutPrice": 145000, "forTaxi": False},
    {"name": "Volkswagen Golf 8", "brand": "Volkswagen", "model": "Golf", "year": 2024, "category": "economy",
     "images": ["https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900"],
     "pricePerDay": 220, "pricePerWeek": 1309, "pricePerMonth": 5280, "transmission": "Механика", "fuel": "Бензин",
     "consumption": "5.8л", "seats": 5, "rating": 4.6, "reviews": 178, "features": ["Digital Cockpit", "Эконом", "Парктроник"], "buyoutPrice": 88000, "forTaxi": False},
    {"name": "Toyota Camry Taxi", "brand": "Toyota", "model": "Camry", "year": 2024, "category": "taxi",
     "images": ["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=900", "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900"],
     "pricePerDay": 140, "pricePerWeek": 833, "pricePerMonth": 3360, "pricePerWeekTaxi": 1000, "pricePerMonthTaxi": 4032,
     "transmission": "Автомат", "fuel": "Гибрид", "consumption": "4.8л", "seats": 5, "rating": 4.9, "reviews": 142,
     "features": ["Такси+", "Комфорт+", "Багажник XL"], "buyoutPrice": 120000, "forTaxi": True},
    {"name": "Tesla Model 3", "brand": "Tesla", "model": "Model 3", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900", "https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900"],
     "pricePerDay": 520, "pricePerWeek": 3094, "pricePerMonth": 12480, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 4.9, "reviews": 201, "features": ["Autopilot", "Электро", "Supercharger"], "buyoutPrice": 195000, "forTaxi": False},
    {"name": "Porsche 911 Carrera", "brand": "Porsche", "model": "911", "year": 2023, "category": "sport",
     "images": ["https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900", "https://images.unsplash.com/photo-1611821064430-0d40291922d2?w=900", "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=900"],
     "pricePerDay": 1200, "pricePerWeek": 7140, "pricePerMonth": 28800, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "9.5л", "seats": 4, "rating": 5.0, "reviews": 67, "features": ["Sport Chrono", "420 л.с.", "Керамика"], "buyoutPrice": 680000, "forTaxi": False},
    {"name": "Range Rover Velar", "brand": "Range Rover", "model": "Velar", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1519440005-d6ce8b00fcc1?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900"],
     "pricePerDay": 750, "pricePerWeek": 4463, "pricePerMonth": 18000, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "7.2л", "seats": 5, "rating": 4.8, "reviews": 98, "features": ["4x4", "Пневма", "Meridian"], "buyoutPrice": 320000, "forTaxi": False},
    {"name": "Skoda Octavia Taxi", "brand": "Skoda", "model": "Octavia", "year": 2024, "category": "taxi",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900"],
     "pricePerDay": 110, "pricePerWeek": 655, "pricePerMonth": 2640, "pricePerWeekTaxi": 786, "pricePerMonthTaxi": 3168,
     "transmission": "Механика", "fuel": "Дизель", "consumption": "4.5л", "seats": 5, "rating": 4.7, "reviews": 188,
     "features": ["Такси", "Эконом", "Багажник 600л"], "buyoutPrice": 78000, "forTaxi": True},
    {"name": "BMW X5 xDrive", "brand": "BMW", "model": "X5", "year": 2023, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 680, "pricePerWeek": 4046, "pricePerMonth": 16320, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "6.9л", "seats": 7, "rating": 4.9, "reviews": 134, "features": ["xDrive", "7 мест", "Пневма"], "buyoutPrice": 295000, "forTaxi": False},
    {"name": "Hyundai i30", "brand": "Hyundai", "model": "i30", "year": 2024, "category": "taxi",
     "images": ["https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 180, "pricePerWeek": 1071, "pricePerMonth": 4320, "pricePerWeekTaxi": 1286, "pricePerMonthTaxi": 5184,
     "transmission": "Механика", "fuel": "Бензин", "consumption": "5.5л", "seats": 5, "rating": 4.5, "reviews": 154,
     "features": ["Эконом", "Гарантия", "Кондиционер"], "buyoutPrice": 68000, "forTaxi": True},
    # ---- Extended fleet ----
    {"name": "BMW 320d", "brand": "BMW", "model": "320d", "year": 2023, "category": "business",
     "images": ["https://images.unsplash.com/photo-1556189250-72ba954cfc2b?w=900", "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900"],
     "pricePerDay": 340, "pricePerWeek": 2023, "pricePerMonth": 8160, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.1л", "seats": 5, "rating": 4.7, "reviews": 142, "features": ["iDrive", "LiveCockpit", "LED"], "buyoutPrice": 135000, "forTaxi": False},
    {"name": "BMW 530e Hybrid", "brand": "BMW", "model": "530e", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900", "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900"],
     "pricePerDay": 560, "pricePerWeek": 3332, "pricePerMonth": 13440, "transmission": "Автомат", "fuel": "Гибрид",
     "consumption": "2.1л", "seats": 5, "rating": 4.9, "reviews": 87, "features": ["Plug-in", "Massage", "Harman/Kardon"], "buyoutPrice": 245000, "forTaxi": False},
    {"name": "BMW i4 eDrive40", "brand": "BMW", "model": "i4", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900", "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900"],
     "pricePerDay": 620, "pricePerWeek": 3689, "pricePerMonth": 14880, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 4.8, "reviews": 76, "features": ["590 км запас", "iDrive 8", "Glass roof"], "buyoutPrice": 280000, "forTaxi": False},
    {"name": "Mercedes-Benz C220d", "brand": "Mercedes", "model": "C220d", "year": 2024, "category": "business",
     "images": ["https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=900", "https://images.unsplash.com/photo-1563720223185-11003d516935?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900"],
     "pricePerDay": 410, "pricePerWeek": 2440, "pricePerMonth": 9840, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.0л", "seats": 5, "rating": 4.8, "reviews": 119, "features": ["MBUX", "Burmester", "LED High"], "buyoutPrice": 175000, "forTaxi": False},
    {"name": "Mercedes-Benz E300", "brand": "Mercedes", "model": "E300", "year": 2023, "category": "business",
     "images": ["https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=900", "https://images.unsplash.com/photo-1563720223185-11003d516935?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900"],
     "pricePerDay": 590, "pricePerWeek": 3510, "pricePerMonth": 14160, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "7.4л", "seats": 5, "rating": 4.9, "reviews": 98, "features": ["AirMatic", "AMG Line", "Comand"], "buyoutPrice": 230000, "forTaxi": False},
    {"name": "Mercedes-Benz EQS 580", "brand": "Mercedes", "model": "EQS", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=900", "https://images.unsplash.com/photo-1563720223185-11003d516935?w=900"],
     "pricePerDay": 1100, "pricePerWeek": 6545, "pricePerMonth": 26400, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 5.0, "reviews": 54, "features": ["Hyperscreen", "780 км", "4Matic"], "buyoutPrice": 595000, "forTaxi": False},
    {"name": "Audi Q5 quattro", "brand": "Audi", "model": "Q5", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900"],
     "pricePerDay": 550, "pricePerWeek": 3272, "pricePerMonth": 13200, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "6.2л", "seats": 5, "rating": 4.8, "reviews": 88, "features": ["Quattro", "Matrix LED", "B&O"], "buyoutPrice": 215000, "forTaxi": False},
    {"name": "Audi Q7 50 TDI", "brand": "Audi", "model": "Q7", "year": 2023, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900"],
     "pricePerDay": 820, "pricePerWeek": 4879, "pricePerMonth": 19680, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "7.1л", "seats": 7, "rating": 4.9, "reviews": 64, "features": ["7 мест", "Air Suspension", "Bang&Olufsen"], "buyoutPrice": 380000, "forTaxi": False},
    {"name": "Audi RS6 Avant", "brand": "Audi", "model": "RS6", "year": 2023, "category": "sport",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900", "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900"],
     "pricePerDay": 1500, "pricePerWeek": 8925, "pricePerMonth": 36000, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "11.4л", "seats": 5, "rating": 5.0, "reviews": 42, "features": ["600 л.с.", "RS Sport", "Dynamic Plus"], "buyoutPrice": 720000, "forTaxi": False},
    {"name": "Porsche Cayenne", "brand": "Porsche", "model": "Cayenne", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1611821064430-0d40291922d2?w=900", "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900", "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?w=900"],
     "pricePerDay": 980, "pricePerWeek": 5831, "pricePerMonth": 23520, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "9.8л", "seats": 5, "rating": 4.9, "reviews": 58, "features": ["PASM", "Sport Chrono", "Bose"], "buyoutPrice": 480000, "forTaxi": False},
    {"name": "Tesla Model Y", "brand": "Tesla", "model": "Model Y", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900", "https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900"],
     "pricePerDay": 560, "pricePerWeek": 3332, "pricePerMonth": 13440, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 4.8, "reviews": 167, "features": ["Autopilot", "AWD", "Glass roof"], "buyoutPrice": 220000, "forTaxi": False},
    {"name": "Tesla Model S Plaid", "brand": "Tesla", "model": "Model S", "year": 2024, "category": "sport",
     "images": ["https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900", "https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900"],
     "pricePerDay": 1300, "pricePerWeek": 7735, "pricePerMonth": 31200, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 5.0, "reviews": 39, "features": ["1020 л.с.", "0-100 за 2.1с", "Plaid Mode"], "buyoutPrice": 580000, "forTaxi": False},
    {"name": "Volkswagen Passat", "brand": "Volkswagen", "model": "Passat", "year": 2023, "category": "business",
     "images": ["https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 280, "pricePerWeek": 1666, "pricePerMonth": 6720, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.3л", "seats": 5, "rating": 4.6, "reviews": 124, "features": ["DSG", "Climatronic", "Travel Assist"], "buyoutPrice": 115000, "forTaxi": False},
    {"name": "Volkswagen Polo", "brand": "Volkswagen", "model": "Polo", "year": 2024, "category": "economy",
     "images": ["https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 150, "pricePerWeek": 892, "pricePerMonth": 3600, "transmission": "Механика", "fuel": "Бензин",
     "consumption": "5.2л", "seats": 5, "rating": 4.5, "reviews": 198, "features": ["Эконом", "Парктроник", "Apple CarPlay"], "buyoutPrice": 62000, "forTaxi": False},
    {"name": "Kia Ceed", "brand": "Kia", "model": "Ceed", "year": 2024, "category": "taxi",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900"],
     "pricePerDay": 160, "pricePerWeek": 952, "pricePerMonth": 3840, "pricePerWeekTaxi": 1142, "pricePerMonthTaxi": 4608,
     "transmission": "Автомат", "fuel": "Бензин", "consumption": "5.7л", "seats": 5, "rating": 4.7, "reviews": 156,
     "features": ["7 лет гарантии", "Apple CarPlay", "Камера 360"], "buyoutPrice": 72000, "forTaxi": True},
    {"name": "Renault Megane E-Tech", "brand": "Renault", "model": "Megane", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900", "https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900"],
     "pricePerDay": 290, "pricePerWeek": 1726, "pricePerMonth": 6960, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 4.6, "reviews": 88, "features": ["470 км", "OpenR Link", "Google"], "buyoutPrice": 125000, "forTaxi": False},
    {"name": "Ford Focus", "brand": "Ford", "model": "Focus", "year": 2023, "category": "economy",
     "images": ["https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 170, "pricePerWeek": 1011, "pricePerMonth": 4080, "transmission": "Механика", "fuel": "Бензин",
     "consumption": "5.6л", "seats": 5, "rating": 4.4, "reviews": 142, "features": ["SYNC 4", "Co-Pilot 360", "EcoBoost"], "buyoutPrice": 68000, "forTaxi": False},
    {"name": "Opel Insignia", "brand": "Opel", "model": "Insignia", "year": 2023, "category": "business",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900"],
     "pricePerDay": 240, "pricePerWeek": 1428, "pricePerMonth": 5760, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.5л", "seats": 5, "rating": 4.5, "reviews": 103, "features": ["AGR-Sitze", "IntelliLux LED", "OPC Line"], "buyoutPrice": 95000, "forTaxi": False},
    {"name": "Mazda CX-5", "brand": "Mazda", "model": "CX-5", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1604705528621-81b2e1d2d2cf?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"],
     "pricePerDay": 380, "pricePerWeek": 2261, "pricePerMonth": 9120, "transmission": "Автомат", "fuel": "Бензин",
     "consumption": "6.8л", "seats": 5, "rating": 4.7, "reviews": 96, "features": ["i-Activsense", "Bose", "Skyactiv-G"], "buyoutPrice": 158000, "forTaxi": False},
    {"name": "Lexus ES 300h", "brand": "Lexus", "model": "ES", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1563720223185-11003d516935?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1617531653332-bd46c24f2068?w=900"],
     "pricePerDay": 670, "pricePerWeek": 3987, "pricePerMonth": 16080, "transmission": "Автомат", "fuel": "Гибрид",
     "consumption": "4.5л", "seats": 5, "rating": 4.9, "reviews": 72, "features": ["Mark Levinson", "Lexus Safety+", "Hybrid"], "buyoutPrice": 275000, "forTaxi": False},
    {"name": "MINI Cooper SE", "brand": "MINI", "model": "Cooper SE", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900", "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900"],
     "pricePerDay": 310, "pricePerWeek": 1844, "pricePerMonth": 7440, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 4, "rating": 4.7, "reviews": 84, "features": ["233 км", "JCW Sport", "Wireless"], "buyoutPrice": 145000, "forTaxi": False},
    {"name": "Nissan Leaf", "brand": "Nissan", "model": "Leaf", "year": 2024, "category": "electric",
     "images": ["https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=900", "https://images.unsplash.com/photo-1617704548623-340376564e68?w=900", "https://images.unsplash.com/photo-1571987502227-9231b837d92a?w=900"],
     "pricePerDay": 240, "pricePerWeek": 1428, "pricePerMonth": 5760, "transmission": "Автомат", "fuel": "Электро",
     "consumption": "0л", "seats": 5, "rating": 4.5, "reviews": 167, "features": ["e-Pedal", "ProPILOT", "385 км"], "buyoutPrice": 105000, "forTaxi": False},
    {"name": "Dacia Duster", "brand": "Dacia", "model": "Duster", "year": 2024, "category": "economy",
     "images": ["https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900", "https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 180, "pricePerWeek": 1071, "pricePerMonth": 4320, "transmission": "Механика", "fuel": "Дизель",
     "consumption": "5.0л", "seats": 5, "rating": 4.3, "reviews": 214, "features": ["4x4", "Эконом", "Багажник 478л"], "buyoutPrice": 65000, "forTaxi": False},
    {"name": "Citroen C5 Aircross", "brand": "Citroen", "model": "C5 Aircross", "year": 2024, "category": "business",
     "images": ["https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900", "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=900"],
     "pricePerDay": 260, "pricePerWeek": 1547, "pricePerMonth": 6240, "transmission": "Автомат", "fuel": "Гибрид",
     "consumption": "1.3л", "seats": 5, "rating": 4.6, "reviews": 89, "features": ["PHEV", "Advanced Comfort", "Grip Control"], "buyoutPrice": 115000, "forTaxi": False},
    {"name": "Skoda Superb", "brand": "Skoda", "model": "Superb", "year": 2024, "category": "business",
     "images": ["https://images.unsplash.com/photo-1542362567-b07e54358753?w=900", "https://images.unsplash.com/photo-1617814065893-00757125efab?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900"],
     "pricePerDay": 320, "pricePerWeek": 1904, "pricePerMonth": 7680, "transmission": "Автомат", "fuel": "Дизель",
     "consumption": "5.2л", "seats": 5, "rating": 4.7, "reviews": 145, "features": ["Canton", "Virtual Cockpit", "Багажник 625л"], "buyoutPrice": 135000, "forTaxi": False},
    {"name": "Toyota RAV4 Hybrid", "brand": "Toyota", "model": "RAV4", "year": 2024, "category": "premium",
     "images": ["https://images.unsplash.com/photo-1623869675781-80aa31012a5a?w=900", "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=900", "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=900"],
     "pricePerDay": 410, "pricePerWeek": 2440, "pricePerMonth": 9840, "transmission": "Автомат", "fuel": "Гибрид",
     "consumption": "4.7л", "seats": 5, "rating": 4.8, "reviews": 178, "features": ["AWD", "Safety Sense 3.0", "Wireless"], "buyoutPrice": 165000, "forTaxi": False},
]

@app.on_event("startup")
async def startup():
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@royale.pl").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_pw(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    elif not verify_pw(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_pw(admin_password)}})

    # Seed cars (idempotent by name)
    for cdata in SEED_CARS:
        exists = await db.cars.find_one({"name": cdata["name"]})
        if not exists:
            car = Car(**cdata)
            await db.cars.insert_one(car.model_dump())

    # Indexes
    await db.users.create_index("email", unique=True)
    await db.cars.create_index("id", unique=True)


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()