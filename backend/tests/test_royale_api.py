import os
import io
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://recursing-pare-9.preview.emergentagent.com').rstrip('/')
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
