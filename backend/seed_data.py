"""
Demo ma'lumotlar yuklash skripti.
Ishlatish: python seed_data.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, engine, Base
import models

def seed():
    # Jadvallarni yaratish
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Avvalgi ma'lumotlarni tozalash
    db.query(models.AssetHistory).delete()
    db.query(models.Assignment).delete()
    db.query(models.Asset).delete()
    db.query(models.Employee).delete()
    db.commit()

    print("📋 Xodimlar qo'shilmoqda...")
    employees = [
        models.Employee(full_name="Alisher Karimov",   employee_id="EMP-001", department="IT",                  branch="Toshkent filiali",   email="a.karimov@bank.uz",   phone="+998901234567"),
        models.Employee(full_name="Zulfiya Rahimova",  employee_id="EMP-002", department="Moliya",              branch="Toshkent filiali",   email="z.rahimova@bank.uz",  phone="+998901234568"),
        models.Employee(full_name="Bobur Yusupov",     employee_id="EMP-003", department="Buxgalteriya",        branch="Samarqand filiali",  email="b.yusupov@bank.uz",   phone="+998901234569"),
        models.Employee(full_name="Nilufar Hasanova",  employee_id="EMP-004", department="HR",                  branch="Toshkent filiali",   email="n.hasanova@bank.uz",  phone="+998901234570"),
        models.Employee(full_name="Sherzod Mirzayev", employee_id="EMP-005", department="Xavfsizlik",          branch="Buxoro filiali",     email="sh.mirzayev@bank.uz", phone="+998901234571"),
        models.Employee(full_name="Dilnoza Tosheva",  employee_id="EMP-006", department="Mijozlar xizmati",    branch="Toshkent filiali",   email="d.tosheva@bank.uz",   phone="+998901234572"),
    ]
    for emp in employees:
        db.add(emp)
    db.commit()
    print(f"   ✅ {len(employees)} ta xodim qo'shildi")

    print("💻 Aktivlar qo'shilmoqda...")
    assets_data = [
        # IT Kategoriya
        {"name": "Dell Laptop XPS 15",        "asset_type": "Laptop",    "category": "IT",       "serial_number": "SN-LAP-001", "description": "Intel Core i7, 16GB RAM, 512GB SSD", "status": "ASSIGNED"},
        {"name": "HP EliteBook 840",           "asset_type": "Laptop",    "category": "IT",       "serial_number": "SN-LAP-002", "description": "Intel Core i5, 8GB RAM, 256GB SSD",  "status": "ASSIGNED"},
        {"name": "Lenovo ThinkPad E15",        "asset_type": "Laptop",    "category": "IT",       "serial_number": "SN-LAP-003", "description": "AMD Ryzen 5, 8GB RAM, 512GB SSD",    "status": "REGISTERED"},
        {"name": "Dell UltraSharp Monitor 24", "asset_type": "Monitor",   "category": "IT",       "serial_number": "SN-MON-001", "description": "24 dyuym, Full HD, IPS panel",       "status": "ASSIGNED"},
        {"name": "HP LaserJet Pro M404",       "asset_type": "Printer",   "category": "IT",       "serial_number": "SN-PRT-001", "description": "Monoxrom printer, A4 format",        "status": "ASSIGNED"},
        {"name": "Cisco Catalyst Switch",      "asset_type": "Switch",    "category": "IT",       "serial_number": "SN-NET-001", "description": "24 port, Gigabit Ethernet",          "status": "ASSIGNED"},
        {"name": "UPS APC 1500VA",             "asset_type": "UPS",       "category": "IT",       "serial_number": "SN-UPS-001", "description": "1500VA, 230V",                       "status": "REGISTERED"},
        {"name": "Server Dell PowerEdge R740", "asset_type": "Server",    "category": "IT",       "serial_number": "SN-SRV-001", "description": "2x Xeon, 64GB RAM, 4TB RAID",       "status": "ASSIGNED"},

        # Office Kategoriya
        {"name": "Ofis stoli (L-shaklida)",    "asset_type": "Mebel",     "category": "OFFICE",   "serial_number": "SN-FRN-001", "description": "120x80 sm, qora rang",              "status": "ASSIGNED"},
        {"name": "Ofis kursisi (ergonomik)",   "asset_type": "Mebel",     "category": "OFFICE",   "serial_number": "SN-FRN-002", "description": "Aylanuvchi, bel tayanchi bilan",     "status": "ASSIGNED"},
        {"name": "Proyektor Epson EB-X51",     "asset_type": "Proyektor", "category": "OFFICE",   "serial_number": "SN-PRJ-001", "description": "3600 lumen, HDMI/VGA",               "status": "REGISTERED"},
        {"name": "Telefon Yealink T42S",       "asset_type": "IP Telefon","category": "OFFICE",   "serial_number": "SN-TEL-001", "description": "IP telefon, 2 liniya",               "status": "ASSIGNED"},

        # Security Kategoriya
        {"name": "IP Kamera Hikvision",        "asset_type": "Kamera",    "category": "SECURITY", "serial_number": "SN-CAM-001", "description": "4MP, gechedan kunadigan, IP67",      "status": "ASSIGNED"},
        {"name": "Kartali o'quvchi HID",       "asset_type": "SKUD",      "category": "SECURITY", "serial_number": "SN-ACC-001", "description": "RFID karta o'quvchi, 125kHz",        "status": "ASSIGNED"},
        {"name": "Yong'in sensori Bosch",      "asset_type": "Sensor",    "category": "SECURITY", "serial_number": "SN-SNS-001", "description": "Tutun sensori, avtomatik signal",    "status": "REGISTERED"},

        # Muammoli aktivlar (demo uchun)
        {"name": "HP Laptop (eski model)",     "asset_type": "Laptop",    "category": "IT",       "serial_number": "SN-LAP-OLD", "description": "Eskirgan, 2018 yil",                "status": "IN_REPAIR"},
        {"name": "Canon Printer MF445",        "asset_type": "Printer",   "category": "IT",       "serial_number": "SN-PRT-002", "description": "Yo'qolgan - inventarizatsiyada",     "status": "LOST"},
        {"name": "UPS Powercom 600VA",         "asset_type": "UPS",       "category": "IT",       "serial_number": "SN-UPS-OLD", "description": "Batareya ishlamaydi, hisobdan chiq", "status": "WRITTEN_OFF"},
    ]

    asset_objects = []
    for a in assets_data:
        obj = models.Asset(**a)
        db.add(obj)
        asset_objects.append(obj)
    db.commit()

    # Refresh to get IDs
    for obj in asset_objects:
        db.refresh(obj)
    print(f"   ✅ {len(assets_data)} ta aktiv qo'shildi")

    print("🔗 Tayinlashlar qo'shilmoqda...")
    from datetime import datetime

    # ASSIGNED statusdagi aktivlarni xodimlarga ulash
    assignments_map = [
        (0, 0),  # Dell Laptop → Alisher Karimov
        (1, 1),  # HP Laptop   → Zulfiya Rahimova
        (3, 0),  # Monitor     → Alisher Karimov
        (4, 3),  # Printer     → Nilufar Hasanova
        (5, 0),  # Switch      → IT bo'limi (Alisher)
        (7, 0),  # Server      → IT bo'limi
        (8, 1),  # Stol        → Zulfiya
        (9, 2),  # Kursiy      → Bobur
        (11, 5), # Telefon     → Dilnoza
        (12, 4), # Kamera      → Sherzod (Xavfsizlik)
        (13, 4), # SKUD        → Sherzod
    ]

    for asset_idx, emp_idx in assignments_map:
        asset_obj = asset_objects[asset_idx]
        emp_obj = employees[emp_idx]
        if asset_obj.status == "ASSIGNED":
            assignment = models.Assignment(
                asset_id=asset_obj.id,
                employee_id=emp_obj.id,
                department=emp_obj.department,
                branch=emp_obj.branch,
                is_active=1,
                notes="Dastlabki tayinlash"
            )
            db.add(assignment)

    db.commit()
    print(f"   ✅ {len(assignments_map)} ta tayinlash qo'shildi")

    print("📋 Tarix yozuvlari qo'shilmoqda...")
    history_entries = []
    for asset_obj in asset_objects:
        # Barcha aktivlar uchun CREATED yozuvi
        history_entries.append(models.AssetHistory(
            asset_id=asset_obj.id,
            action="CREATED",
            new_status="REGISTERED",
            changed_by="admin",
            details=f"'{asset_obj.name}' aktivni ro'yxatga olindi"
        ))

        # ASSIGNED bo'lganlar uchun STATUS_CHANGED
        if asset_obj.status == "ASSIGNED":
            history_entries.append(models.AssetHistory(
                asset_id=asset_obj.id,
                action="ASSIGNED",
                old_status="REGISTERED",
                new_status="ASSIGNED",
                changed_by="admin",
                details="Xodimga tayinlandi"
            ))

        elif asset_obj.status == "IN_REPAIR":
            history_entries.append(models.AssetHistory(
                asset_id=asset_obj.id,
                action="STATUS_CHANGED",
                old_status="ASSIGNED",
                new_status="IN_REPAIR",
                changed_by="admin",
                reason="Ekrani singan, ta'mirlashga yuborildi"
            ))

        elif asset_obj.status == "LOST":
            history_entries.append(models.AssetHistory(
                asset_id=asset_obj.id,
                action="STATUS_CHANGED",
                old_status="ASSIGNED",
                new_status="LOST",
                changed_by="admin",
                reason="Inventarizatsiyada topilmadi"
            ))

        elif asset_obj.status == "WRITTEN_OFF":
            history_entries.append(models.AssetHistory(
                asset_id=asset_obj.id,
                action="STATUS_CHANGED",
                old_status="IN_REPAIR",
                new_status="WRITTEN_OFF",
                changed_by="admin",
                reason="Ta'mirlash iqtisodiy jihatdan maqsadga muvofiq emas"
            ))

    for entry in history_entries:
        db.add(entry)
    db.commit()
    print(f"   ✅ {len(history_entries)} ta tarix yozuvi qo'shildi")

    db.close()

    print("\n" + "="*50)
    print("🎉 DEMO MA'LUMOTLAR MUVAFFAQIYATLI YUKLANDI!")
    print("="*50)
    print(f"👥 Xodimlar: {len(employees)}")
    print(f"💻 Aktivlar: {len(assets_data)}")
    print(f"🔗 Tayinlashlar: {len(assignments_map)}")
    print(f"📋 Tarix: {len(history_entries)}")
    print("\n🌐 API: http://localhost:8000")
    print("📖 Docs: http://localhost:8000/docs")

if __name__ == "__main__":
    seed()
