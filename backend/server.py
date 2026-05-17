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

class Booking(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    carId: str
    carName: str
    name: str
    phone: str
    date: str
    time: str
    pickup: str  # office | airport | delivery
    address: Optional[str] = None
    deliveryTime: Optional[str] = None
    rentalType: str  # lease | rent
    days: int
    forTaxi: bool = False
    total: float
    currency: str = 'PLN'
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

# ---------- Auth endpoints ----------
@api.post("/auth/login")
async def login(req: LoginReq):
    email = req.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_pw(req.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = create_token(user["id"], user["email"], user["role"])
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "role": user["role"], "name": user.get("name", "Admin")}}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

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
async def create_booking(payload: BookingCreate):
    b = Booking(**payload.model_dump())
    await db.bookings.insert_one(b.model_dump())
    return {"ok": True, "id": b.id}

@api.get("/bookings", dependencies=[Depends(require_admin)])
async def list_bookings():
    docs = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs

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

# ---------- Chat ----------
@api.post("/chat")
async def send_message(payload: ChatMessageCreate):
    msg = ChatMessage(**payload.model_dump())
    # admin messages are pre-read; user messages are unread until viewed
    msg.readByAdmin = (msg.sender == 'admin')
    await db.chat.insert_one(msg.model_dump())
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
