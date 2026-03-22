"""
API integratsiya testlari
Ishlatish: python test_api.py
Backend avval ishga tushirilgan bo'lishi kerak: uvicorn main:app --port 8000
"""
import requests
import json
import sys

BASE = "http://localhost:8000"
PASS = 0
FAIL = 0

def check(name, condition, detail=""):
    global PASS, FAIL
    if condition:
        print(f"  ✅ {name}")
        PASS += 1
    else:
        print(f"  ❌ {name}: {detail}")
        FAIL += 1

def run_tests():
    print("\n" + "="*55)
    print("   BANK ASSET MANAGEMENT — API TESTLARI")
    print("="*55)

    # ── 1. Health Check ──────────────────────────────────────
    print("\n📡 1. Server holati")
    r = requests.get(f"{BASE}/health")
    check("Health endpoint 200", r.status_code == 200)
    check("Status: ok", r.json().get("status") == "ok")

    # ── 2. Employee CRUD ─────────────────────────────────────
    print("\n👥 2. Xodim boshqaruvi")
    r = requests.post(f"{BASE}/employees", json={
        "full_name": "Test Xodim", "employee_id": "TST-999",
        "department": "IT", "branch": "Test filiali",
        "email": "test@bank.uz", "phone": "+998990000000"
    })
    check("Xodim yaratish (201/200)", r.status_code in [200, 201])
    emp_id = r.json().get("id")
    check("Xodim ID qaytdi", emp_id is not None)

    r = requests.get(f"{BASE}/employees")
    check("Xodimlar ro'yxati", r.status_code == 200 and len(r.json()) > 0)

    r = requests.get(f"{BASE}/employees/{emp_id}")
    check("Xodim ID bo'yicha", r.status_code == 200 and r.json()["employee_id"] == "TST-999")

    # ── 3. Asset CRUD ────────────────────────────────────────
    print("\n💻 3. Aktiv boshqaruvi")
    r = requests.post(f"{BASE}/assets", json={
        "name": "Test Laptop", "asset_type": "Laptop",
        "category": "IT", "serial_number": "TEST-SN-9999",
        "description": "Test uchun"
    })
    check("Aktiv yaratish", r.status_code in [200, 201])
    asset_id = r.json().get("id")
    check("Aktiv ID qaytdi", asset_id is not None)
    check("Boshlang'ich status REGISTERED", r.json().get("status") == "REGISTERED")

    r = requests.get(f"{BASE}/assets")
    check("Aktivlar ro'yxati", r.status_code == 200 and len(r.json()) > 0)

    r = requests.get(f"{BASE}/assets?search=Test")
    check("Qidiruv ishlaydi", r.status_code == 200)

    r = requests.get(f"{BASE}/assets?status=REGISTERED")
    check("Status filtri", r.status_code == 200)

    r = requests.get(f"{BASE}/assets/{asset_id}")
    check("Aktiv ID bo'yicha", r.status_code == 200)

    r = requests.put(f"{BASE}/assets/{asset_id}", json={"description": "Yangilangan tavsif"})
    check("Aktiv tahrirlash", r.status_code == 200)

    # ── 4. Duplicate serial number ───────────────────────────
    print("\n🔒 4. Biznes qoidalari — takroriy seriya")
    r = requests.post(f"{BASE}/assets", json={
        "name": "Boshqa laptop", "asset_type": "Laptop",
        "category": "IT", "serial_number": "TEST-SN-9999"
    })
    check("Takroriy SN rad etiladi (400)", r.status_code == 400)

    # ── 5. Status transitions ────────────────────────────────
    print("\n🔄 5. Status o'tishlar")

    # REGISTERED → ASSIGNED
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "ASSIGNED", "reason": "Test tayinlash", "changed_by": "tester"
    })
    check("REGISTERED → ASSIGNED", r.status_code == 200 and r.json()["status"] == "ASSIGNED")

    # ASSIGNED → IN_REPAIR
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "IN_REPAIR", "reason": "Singan ekran", "changed_by": "tester"
    })
    check("ASSIGNED → IN_REPAIR", r.status_code == 200)

    # IN_REPAIR → REGISTERED
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "REGISTERED", "reason": "Ta'mirlandi", "changed_by": "tester"
    })
    check("IN_REPAIR → REGISTERED", r.status_code == 200)

    # REGISTERED → LOST (ruxsatsiz o'tish)
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "LOST", "reason": "Test", "changed_by": "tester"
    })
    check("REGISTERED → LOST rad etiladi (400)", r.status_code == 400)

    # REGISTERED → WRITTEN_OFF
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "WRITTEN_OFF", "reason": "Hisobdan chiqarildi", "changed_by": "tester"
    })
    check("REGISTERED → WRITTEN_OFF", r.status_code == 200)

    # WRITTEN_OFF → REGISTERED (terminal holat)
    r = requests.patch(f"{BASE}/assets/{asset_id}/status", json={
        "status": "REGISTERED", "reason": "Test", "changed_by": "tester"
    })
    check("WRITTEN_OFF o'zgartirib bo'lmaydi (400)", r.status_code == 400)

    # ── 6. LOST aktiv qayta tayinlanmaydi ────────────────────
    print("\n⚠️  6. LOST aktiv qoidasi")
    r2 = requests.post(f"{BASE}/assets", json={
        "name": "Lost Test Asset", "asset_type": "Telefon",
        "category": "OFFICE", "serial_number": "LOST-TEST-001"
    })
    lost_id = r2.json()["id"]

    # REGISTERED → ASSIGNED → LOST
    requests.patch(f"{BASE}/assets/{lost_id}/status", json={"status": "ASSIGNED", "changed_by": "tester"})
    requests.patch(f"{BASE}/assets/{lost_id}/status", json={"status": "LOST", "changed_by": "tester"})

    r = requests.post(f"{BASE}/assignments", json={
        "asset_id": lost_id, "employee_id": emp_id, "department": "IT"
    })
    check("LOST aktiv tayinlanmaydi (400)", r.status_code == 400)

    # ── 7. Assignment ────────────────────────────────────────
    print("\n🔗 7. Tayinlash")
    r3 = requests.post(f"{BASE}/assets", json={
        "name": "Assign Test Laptop", "asset_type": "Laptop",
        "category": "IT", "serial_number": "ASSIGN-TEST-001"
    })
    assign_asset_id = r3.json()["id"]

    r = requests.post(f"{BASE}/assignments", json={
        "asset_id": assign_asset_id, "employee_id": emp_id,
        "department": "IT", "branch": "Toshkent",
        "notes": "Test tayinlash"
    })
    check("Aktiv tayinlash", r.status_code in [200, 201])
    assignment_id = r.json().get("id")
    check("Tayinlash ID qaytdi", assignment_id is not None)

    # Asset status ASSIGNED bo'lishi kerak
    r = requests.get(f"{BASE}/assets/{assign_asset_id}")
    check("Tayinlashdan so'ng ASSIGNED", r.json()["status"] == "ASSIGNED")

    # Faol tayinlashlar ro'yxati
    r = requests.get(f"{BASE}/assignments?active_only=true")
    check("Faol tayinlashlar ro'yxati", r.status_code == 200)

    # Qaytarish
    r = requests.post(f"{BASE}/assignments/{assignment_id}/return", json={
        "reason": "Qaytarildi", "changed_by": "tester"
    })
    check("Aktiv qaytarish", r.status_code == 200)

    # Qaytarilgandan so'ng REGISTERED
    r = requests.get(f"{BASE}/assets/{assign_asset_id}")
    check("Qaytarilgandan so'ng REGISTERED", r.json()["status"] == "REGISTERED")

    # ── 8. QR Kod ────────────────────────────────────────────
    print("\n📱 8. QR Kod")
    r = requests.get(f"{BASE}/assets/{assign_asset_id}/qr")
    check("QR kod yaratildi", r.status_code == 200)
    check("QR base64 mavjud", "qr_base64" in r.json())
    check("QR ma'lumotlar mavjud", "asset" in r.json())

    # ── 9. Asset History ─────────────────────────────────────
    print("\n📋 9. Aktiv tarixi")
    r = requests.get(f"{BASE}/assets/{assign_asset_id}/history")
    check("Tarix ro'yxati", r.status_code == 200)
    check("Tarix bo'sh emas", len(r.json()) > 0)

    # ── 10. Analytics ────────────────────────────────────────
    print("\n📊 10. Analitika")
    r = requests.get(f"{BASE}/analytics/stats")
    check("Statistika", r.status_code == 200)
    data = r.json()
    check("total_assets mavjud", "total_assets" in data)
    check("by_status mavjud",    "by_status" in data)
    check("by_category mavjud",  "by_category" in data)

    r = requests.get(f"{BASE}/analytics/history")
    check("Umumiy tarix", r.status_code == 200)

    r = requests.get(f"{BASE}/analytics/aging")
    check("Eskirgan aktivlar", r.status_code == 200)

    # ── 11. AI (rule-based fallback) ─────────────────────────
    print("\n🤖 11. AI (fallback)")
    r = requests.post(f"{BASE}/ai/recommend-category", json={
        "name": "Dell Laptop", "asset_type": "Laptop", "description": "kompyuter"
    })
    check("AI kategoriya tavsiyasi", r.status_code == 200)
    check("Kategoriya qaytdi", "category" in r.json())

    # ── 12. Cleanup ──────────────────────────────────────────
    print("\n🧹 12. Test ma'lumotlarini tozalash")
    r = requests.delete(f"{BASE}/assets/{asset_id}")
    check("Aktiv o'chirish", r.status_code == 200)
    r = requests.delete(f"{BASE}/employees/{emp_id}")
    check("Xodim o'chirish", r.status_code == 200)

    # ── NATIJA ───────────────────────────────────────────────
    total = PASS + FAIL
    print("\n" + "="*55)
    print(f"   NATIJA: {PASS}/{total} test muvaffaqiyatli")
    if FAIL == 0:
        print("   🎉 BARCHA TESTLAR O'TDI!")
    else:
        print(f"   ⚠️  {FAIL} ta test muvaffaqiyatsiz")
    print("="*55 + "\n")

    return FAIL == 0

if __name__ == "__main__":
    try:
        success = run_tests()
        sys.exit(0 if success else 1)
    except requests.exceptions.ConnectionError:
        print("\n❌ Backend ulanmadi! Avval serverni ishga tushiring:")
        print("   cd backend && uvicorn main:app --reload")
        sys.exit(1)
