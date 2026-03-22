# 🏦 Bank Asset Management System

> Smart Banking / Smart Office — Bank aktivlarini markazlashtirilgan boshqarish platformasi

---

## 📋 Loyiha haqida

Bu tizim bank IT va ofis aktivlarini (noutbuklar, printerlar, monitorlar, serverlar va boshqalar) to'liq hayot tsikli davomida boshqarish imkonini beradi.

### ✅ Amalga oshirilgan funksiyalar

- **Aktiv boshqaruvi** — qo'shish, tahrirlash, o'chirish, QR kod generatsiya
- **Holat boshqaruvi** — REGISTERED → ASSIGNED → IN_REPAIR → LOST → WRITTEN_OFF
- **Biznes qoidalari** — LOST aktiv qayta tayinlanmaydi, WRITTEN_OFF terminal holat
- **Tayinlash** — xodim, bo'lim yoki filiaga tayinlash, bitta faol egasi
- **Tarix va Audit** — barcha amallar saqlanadi: kim, qachon, nima uchun
- **Analitika** — status, kategoriya, bo'lim bo'yicha statistika + grafik
- **AI integratsiya** — kategoriya tavsiyasi va risk tahlili (Claude AI)
- **QR kod** — aktiv ma'lumotlarini skaner orqali ko'rish

---

## 🚀 Ishga tushirish

### Usul 1: Docker Compose (tavsiya etiladi)

```bash
# 1. Reponi klonlash
git clone <your-repo-url>
cd bank-asset-management

# 2. AI kalitini sozlash (ixtiyoriy)
cp backend/.env.example backend/.env
# .env faylida ANTHROPIC_API_KEY ni qo'shing

# 3. Docker bilan ishga tushirish
docker-compose up --build

# Natija:
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Usul 2: Manual (lokal ishlab chiqish)

#### Backend

```bash
cd backend

# Virtual muhit yaratish
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Paketlarni o'rnatish
pip install -r requirements.txt

# Ishga tushirish
uvicorn main:app --reload --port 8000
```

#### Frontend

```bash
cd frontend

# Bog'liqliklarni o'rnatish
npm install

# .env fayl yaratish
cp .env.example .env
# VITE_API_URL=http://localhost:8000 ekanligini tekshiring

# Ishga tushirish
npm run dev
```

---

## ☁️ Railway.app ga Deploy qilish

### Backend deploy

1. Railway.app da yangi loyiha yarating
2. GitHub reponi ulang
3. **Root directory**: `backend` qilib belgilang
4. Environment variables qo'shing:
   ```
   DATABASE_URL=postgresql://...  (Railway PostgreSQL dan olinadi)
   ANTHROPIC_API_KEY=sk-ant-...
   PORT=8000
   ```
5. Deploy bosing

### Frontend deploy

1. Yangi service qo'shing (Vercel yoki Railway)
2. **Root directory**: `frontend` qilib belgilang
3. Build command: `npm run build`
4. Environment variables:
   ```
   VITE_API_URL=https://your-backend.railway.app
   ```

---

## 🏗️ Loyiha strukturasi

```
bank-asset-management/
├── backend/
│   ├── main.py           # FastAPI ilovasi
│   ├── database.py       # SQLAlchemy konfiguratsiya
│   ├── models.py         # Ma'lumotlar bazasi modellari
│   ├── schemas.py        # Pydantic sxemalar
│   ├── requirements.txt
│   ├── Dockerfile
│   └── routers/
│       ├── assets.py     # Aktivlar CRUD + QR + Status
│       ├── employees.py  # Xodimlar + Tayinlashlar
│       └── analytics.py  # Statistika + AI
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Routing + Layout
│   │   ├── App.css       # Design system
│   │   ├── api/
│   │   │   └── index.js  # API qatlamlari
│   │   └── pages/
│   │       ├── Dashboard.jsx
│   │       ├── Assets.jsx
│   │       ├── AssetDetail.jsx
│   │       ├── Employees.jsx
│   │       ├── Assignments.jsx
│   │       └── History.jsx
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

## 📊 API Endpoints

| Method | URL | Tavsif |
|--------|-----|--------|
| GET | `/assets` | Aktivlar ro'yxati (filter/search) |
| POST | `/assets` | Yangi aktiv qo'shish |
| GET | `/assets/{id}` | Aktiv ma'lumotlari |
| PUT | `/assets/{id}` | Aktiv tahrirlash |
| DELETE | `/assets/{id}` | Aktiv o'chirish |
| PATCH | `/assets/{id}/status` | Status o'zgartirish |
| GET | `/assets/{id}/qr` | QR kod generatsiya |
| GET | `/assets/{id}/history` | Aktiv tarixi |
| GET | `/employees` | Xodimlar ro'yxati |
| POST | `/employees` | Xodim qo'shish |
| POST | `/assignments` | Aktiv tayinlash |
| POST | `/assignments/{id}/return` | Aktiv qaytarish |
| GET | `/analytics/stats` | Umumiy statistika |
| GET | `/analytics/history` | Audit log |
| POST | `/ai/recommend-category` | AI kategoriya tavsiyasi |
| POST | `/ai/risk-analysis` | AI risk tahlili |

To'liq API dokumentatsiya: `http://localhost:8000/docs`

---

## 🔄 Holat diagrammasi

```
REGISTERED ──→ ASSIGNED ──→ IN_REPAIR ──→ REGISTERED (loop)
    │               │              │
    │               ↓              ↓
    └──────→ WRITTEN_OFF ←── LOST (terminal)
```

**Qoidalar:**
- `LOST` aktiv qayta tayinlanmaydi
- `WRITTEN_OFF` — yakuniy holat, o'zgartirib bo'lmaydi
- Bir vaqtda faqat bitta faol egasi bo'lishi mumkin

---

## 🤖 AI Funksiyalar

1. **Kategoriya tavsiyasi** — aktiv nomi va turi bo'yicha avtomatik kategoriya belgilaydi
2. **Risk tahlili** — aktiv tarixi va holatiga qarab risk darajasini aniqlaydi (LOW/MEDIUM/HIGH)

> AI ishlamasa ham tizim `rule-based` fallback bilan ishlaydi.

---

## 👨‍💻 Texnologiyalar

| Qatlam | Texnologiya |
|--------|-------------|
| Backend | Python FastAPI |
| Frontend | React + Vite |
| Database | SQLite (dev) / PostgreSQL (prod) |
| ORM | SQLAlchemy |
| QR Kod | qrcode library |
| Grafik | Recharts |
| AI | Anthropic Claude API |
| Deploy | Docker + Railway.app |
