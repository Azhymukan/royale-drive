
import os
import io
import uuid
import pytest
import requests

_DEFAULT_URL = None
try:
    from dotenv import load_dotenv
    load_dotenv('/app/frontend/.env')
except Exception:
    pass
BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": "admin@royale.pl", "password": "admin"})
    assert r.status_code == 200, f"Login failed: {r.text}"
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


# Cars
class TestCars:
    def test_list_12_cars(self):
        r = requests.get(f"{API}/cars")
        assert r.status_code == 200
        cars = r.json()
        assert len(cars) >= 12, f"Expected >=12 cars, got {len(cars)}"
        assert "_id" not in cars[0]

    def test_get_single_car(self):
        cars = requests.get(f"{API}/cars").json()
        cid = cars[0]["id"]
        r = requests.get(f"{API}/cars/{cid}")
        assert r.status_code == 200
        assert r.json()["id"] == cid

    def test_get_car_404(self):
        r = requests.get(f"{API}/cars/nonexistent-id-xyz")
        assert r.status_code == 404

    def test_archived_filter(self):
        r = requests.get(f"{API}/cars?archived=true")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_create_car_requires_auth(self):
        r = requests.post(f"{API}/cars", json={"name": "X"})
        assert r.status_code == 401

    def test_admin_create_update_archive_restore(self, admin_headers):
        payload = {
            "name": f"TEST_CAR_{uuid.uuid4().hex[:6]}",
            "brand": "Test", "model": "T1", "year": 2024, "category": "economy",
            "images": [], "pricePerDay": 100, "pricePerWeek": 600, "pricePerMonth": 2400,
            "transmission": "Auto", "fuel": "Petrol", "consumption": "5l", "seats": 5,
            "features": [], "buyoutPrice": 50000, "forTaxi": False,
        }
        r = requests.post(f"{API}/cars", json=payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        car = r.json()
        cid = car["id"]
        assert car["name"] == payload["name"]

        # Verify GET persistence
        g = requests.get(f"{API}/cars/{cid}")
        assert g.status_code == 200
        assert g.json()["name"] == payload["name"]

        # Update
        payload["pricePerDay"] = 150
        u = requests.put(f"{API}/cars/{cid}", json=payload, headers=admin_headers)
        assert u.status_code == 200
        assert u.json()["pricePerDay"] == 150

        # Archive (DELETE)
        d = requests.delete(f"{API}/cars/{cid}", headers=admin_headers)
        assert d.status_code == 200
        # should now appear in archived
        arch = requests.get(f"{API}/cars?archived=true").json()
        assert any(c["id"] == cid for c in arch)

        # Restore
        rs = requests.post(f"{API}/cars/{cid}/restore", headers=admin_headers)
        assert rs.status_code == 200
        active = requests.get(f"{API}/cars").json()
        assert any(c["id"] == cid for c in active)

        # Clean up: archive again
        requests.delete(f"{API}/cars/{cid}", headers=admin_headers)


# Auth
class TestAuth:
    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": "admin@royale.pl", "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_token(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, admin_headers):
        r = requests.get(f"{API}/auth/me", headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["role"] == "admin"
        assert r.json()["email"] == "admin@royale.pl"


# Upload
class TestUpload:
    def test_upload_requires_admin(self):
        files = {"file": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")}
        r = requests.post(f"{API}/upload", files=files)
        assert r.status_code == 401

    def test_upload_admin(self, admin_token):
        files = {"file": ("a.png", b"\x89PNG\r\n\x1a\n0000", "image/png")}
        headers = {"Authorization": f"Bearer {admin_token}"}
        r = requests.post(f"{API}/upload", files=files, headers=headers)
        assert r.status_code == 200
        assert r.json()["url"].startswith("data:image/png;base64,")


# Bookings
class TestBookings:
    def test_create_booking_no_auth(self):
        cars = requests.get(f"{API}/cars").json()
        car = cars[0]
        payload = {
            "carId": car["id"], "carName": car["name"], "name": "TEST_John",
            "phone": "+48123456789", "date": "2026-02-01", "time": "10:00",
            "pickup": "office", "rentalType": "lease", "days": 3, "total": 1000, "currency": "PLN"
        }
        r = requests.post(f"{API}/bookings", json=payload)
        assert r.status_code == 200
        assert r.json()["ok"] is True

    def test_list_bookings_admin(self, admin_headers):
        r = requests.get(f"{API}/bookings", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_list_bookings_no_auth(self):
        assert requests.get(f"{API}/bookings").status_code == 401


# Leads
class TestLeads:
    def test_create_lead(self):
        r = requests.post(f"{API}/leads", json={"name": "TEST_Lead", "phone": "+48000", "message": "hello"})
        assert r.status_code == 200

    def test_list_leads_admin(self, admin_headers):
        r = requests.get(f"{API}/leads", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_list_leads_no_auth(self):
        assert requests.get(f"{API}/leads").status_code == 401


# Chat
class TestChat:
    def test_send_and_get(self):
        sid = f"TEST_sess_{uuid.uuid4().hex[:6]}"
        r = requests.post(f"{API}/chat", json={"sessionId": sid, "sender": "user", "name": "T", "message": "hi"})
        assert r.status_code == 200
        g = requests.get(f"{API}/chat/{sid}")
        assert g.status_code == 200
        msgs = g.json()
        assert len(msgs) == 1 and msgs[0]["message"] == "hi"


# Currency
class TestCurrency:
    def test_rates(self):
        r = requests.get(f"{API}/currency/rates")
        assert r.status_code == 200
        data = r.json()
        assert data["base"] == "PLN"
        for k in ["PLN", "EUR", "USD", "GBP"]:
            assert k in data["rates"]
        assert data["rates"]["PLN"] == 1.0


# ---------- New tests: Registration, profile, payments, extend ----------

def _unique_email():
    return f"test_{uuid.uuid4().hex[:10]}@example.com"


@pytest.fixture(scope="module")
def user_account():
    """Register a fresh user and return token + user dict + session."""
    email = _unique_email()
    payload = {"email": email, "password": "Pass1234!", "name": "TEST_User", "phone": "+48999999999"}
    r = requests.post(f"{API}/auth/register", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["token"], "user": data["user"], "email": email, "password": payload["password"]}


@pytest.fixture
def user_headers(user_account):
    return {"Authorization": f"Bearer {user_account['token']}"}


class TestRegistration:
    def test_register_returns_token_and_loyalty(self, user_account):
        u = user_account["user"]
        assert u["loyaltyPoints"] == 100
        assert u["role"] == "user"
        assert u["email"].startswith("test_")
        assert isinstance(user_account["token"], str) and len(user_account["token"]) > 20

    def test_login_after_register(self, user_account):
        r = requests.post(f"{API}/auth/login", json={"email": user_account["email"], "password": user_account["password"]})
        assert r.status_code == 200
        assert r.json()["user"]["email"] == user_account["email"]

    def test_duplicate_email_returns_400(self, user_account):
        r = requests.post(f"{API}/auth/register", json={
            "email": user_account["email"], "password": "x", "name": "dup"
        })
        assert r.status_code == 400


class TestCarsCount:
    def test_at_least_30_cars(self):
        cars = requests.get(f"{API}/cars").json()
        assert len(cars) >= 30, f"Expected >=30, got {len(cars)}"


def _make_booking(headers=None, days=3, total=900):
    cars = requests.get(f"{API}/cars").json()
    car = cars[0]
    payload = {
        "carId": car["id"], "carName": car["name"], "name": "TEST_BookUser",
        "phone": "+48111", "date": "2026-03-10", "time": "10:00",
        "pickup": "office", "rentalType": "lease", "days": days,
        "total": total, "currency": "PLN",
    }
    r = requests.post(f"{API}/bookings", json=payload, headers=headers or {})
    assert r.status_code == 200, r.text
    return r.json(), car


class TestUserBookingsAndPayments:
    def test_create_booking_with_user_returns_returnDate(self, user_headers):
        res, _ = _make_booking(headers=user_headers, days=5)
        assert res["ok"]
        assert res["returnDate"] is not None
        # date 2026-03-10 + 5 days = 2026-03-15
        assert res["returnDate"] == "2026-03-15"

    def test_me_bookings_returns_only_my(self, user_headers, user_account):
        # ensure at least one
        _make_booking(headers=user_headers)
        r = requests.get(f"{API}/me/bookings", headers=user_headers)
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list) and len(rows) >= 1
        for b in rows:
            assert b.get("userId") == user_account["user"]["id"]

    def test_me_bookings_requires_auth(self):
        assert requests.get(f"{API}/me/bookings").status_code == 401

    def test_pay_booking_short_card_400(self, user_headers):
        res, _ = _make_booking(headers=user_headers)
        bid = res["id"]
        pay = {"bookingId": bid, "cardNumber": "4111 1111", "cardName": "T U", "expiry": "12/30", "cvv": "123"}
        r = requests.post(f"{API}/bookings/{bid}/pay", json=pay, headers=user_headers)
        assert r.status_code == 400

    def test_pay_booking_success_creates_payment_and_card_and_loyalty(self, user_headers, user_account):
        # booking with total 900 -> 90 loyalty (10pts per 100 PLN)
        res, _ = _make_booking(headers=user_headers, total=900)
        bid = res["id"]
        pay = {
            "bookingId": bid, "cardNumber": "4111 1111 1111 1111",
            "cardName": "TEST USER", "expiry": "12/30", "cvv": "123",
        }
        r = requests.post(f"{API}/bookings/{bid}/pay", json=pay, headers=user_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "paid"
        assert data["loyaltyEarned"] == 90

        # verify in my bookings - status paid
        rows = requests.get(f"{API}/me/bookings", headers=user_headers).json()
        target = next((b for b in rows if b["id"] == bid), None)
        assert target is not None and target["status"] == "paid"
        assert target["paidAt"]

        # verify payments endpoint
        pays = requests.get(f"{API}/me/payments", headers=user_headers).json()
        assert any(p["bookingId"] == bid and p["cardLast4"] == "1111" for p in pays)

        # verify cards endpoint hides full number
        cards = requests.get(f"{API}/me/cards", headers=user_headers).json()
        assert any(c.get("last4") == "1111" for c in cards)
        for c in cards:
            assert "fullNumber" not in c
            assert "cardNumber" not in c or len(str(c.get("cardNumber", ""))) <= 4

    def test_extend_booking_recomputes(self, user_headers):
        res, car = _make_booking(headers=user_headers, days=3, total=600)
        bid = res["id"]
        orig_return = res["returnDate"]  # 2026-03-13
        r = requests.post(f"{API}/bookings/{bid}/extend", json={"extraDays": 2}, headers=user_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["newDays"] == 5
        # extension cost = car pricePerDay * 2 * 0.85
        expected_extra = car["pricePerDay"] * 2 * 0.85
        assert abs(data["extraCost"] - expected_extra) < 0.01
        assert data["newReturnDate"] == "2026-03-15"
        assert data["newReturnDate"] != orig_return

    def test_extend_others_booking_forbidden(self, user_headers):
        # create booking under user A
        res, _ = _make_booking(headers=user_headers)
        bid = res["id"]
        # register user B
        emailB = _unique_email()
        rb = requests.post(f"{API}/auth/register", json={"email": emailB, "password": "x", "name": "B"})
        tokenB = rb.json()["token"]
        r = requests.post(f"{API}/bookings/{bid}/extend", json={"extraDays": 1},
                          headers={"Authorization": f"Bearer {tokenB}"})
        assert r.status_code == 403


class TestAdminBookingStatus:
    def test_update_status(self, admin_headers, user_headers):
        res, _ = _make_booking(headers=user_headers)
        bid = res["id"]
        r = requests.post(f"{API}/bookings/{bid}/status?status=active", headers=admin_headers)
        assert r.status_code == 200
        # verify via admin list
        rows = requests.get(f"{API}/bookings", headers=admin_headers).json()
        target = next((b for b in rows if b["id"] == bid), None)
        assert target and target["status"] == "active"

    def test_update_status_bad_value(self, admin_headers, user_headers):
        res, _ = _make_booking(headers=user_headers)
        bid = res["id"]
        r = requests.post(f"{API}/bookings/{bid}/status?status=garbage", headers=admin_headers)
        assert r.status_code == 400


class TestChatRegression:
    def test_unread_total_admin(self, admin_headers):
        sid = f"TEST_unread_{uuid.uuid4().hex[:6]}"
        requests.post(f"{API}/chat", json={"sessionId": sid, "sender": "user", "name": "T", "message": "hi"})
        r = requests.get(f"{API}/chat/unread/total", headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["unread"] >= 1
        # mark read
        rr = requests.post(f"{API}/chat/{sid}/read", headers=admin_headers)
        assert rr.status_code == 200 and rr.json()["updated"] >= 1
        # delete session
        d = requests.delete(f"{API}/chat/{sid}", headers=admin_headers)
        assert d.status_code == 200 and d.json()["deleted"] >= 1

