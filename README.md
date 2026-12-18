# 🏨 Grand Hotel — 5-Star Enterprise Hotel Management System (PMS + POS + HR + ERP)

An enterprise-grade, security-hardened **5-Star Hotel Management System** built with **Django 6.1 (DRF + Channels + Celery)**, **Next.js 16 (App Router + React 19 + Redux Toolkit / RTK Query)**, **PostgreSQL**, **Redis**, and **Nginx**.

Designed with a **Zero-Trust Security Architecture** covering **38 relational tables across 5 core domains**: Property Management (PMS), Point of Sale (POS) & Banquet, Guest Folios & Finance, HR & Payroll (with 10% Service Charge distribution), and Supply Chain Inventory & Audit Compliance.

---

## ✨ Key Features & Modules

### 🌐 Public Luxury Portal (`(common)` & `(guest)`)
- **Cinematic Landing Page (`/`):** Animated luxury hero with live date availability checker and real-time suite showcase.
- **Suites & Rooms Catalog (`/rooms`, `/rooms/[id]`):** Redis-cached room catalog with amenities, photo galleries, rate plans, and live vacancy counts.
- **Dining & Spa (`/dining-spa`):** Live menu items and spa packages grouped by active hotel outlets.
- **Banquet Halls (`/banquet`) & Concierge (`/concierge`):** Capacity, slot rates, and digital concierge service overview.
- **Guest Stay Portal (`/guest/bookings`):** Authenticated guests can reserve rooms online, apply promo codes, track booking status, and cancel pending/confirmed reservations.

### 🖥️ Role-Based Enterprise ERP Dashboard (`(dashboard)`)
- **Executive Command Center (`/dashboard`):** Live PostgreSQL-aggregated KPIs (Total Revenue Collected, Occupancy %, POS Sales, Active Staff, Low Stock Alerts), 12-Month Interactive Revenue Bar Chart, Revenue Mix breakdown, Recent Reservations, Security Audit Feed, and TOTP 2FA QR Setup.
- **Front Desk & PMS (`/front-desk/*`):**
  - **Live Room Rack (`/front-desk/room-rack`):** Color-coded floor grid showing `Vacant / Occupied / OOO` and `Dirty / Cleaning / Clean / Inspected` statuses.
  - **Reservations (`/front-desk/bookings`, `/bookings/[id]`):** Offset-paginated booking table, availability search, Walk-in/OTA/Corporate booking creation, lifecycle transitions (`Pending → Confirm → Check In → Check Out / No-Show / Cancel`), and encrypted **Co-Guest Police Compliance (`staying_guests`)**.
  - **Guests CRM (`/front-desk/guests`):** VIP tiers, masked NID/Passport display (`****1234`), and **Audit-Logged `Reveal PII`**.
  - **Concierge Desk (`/front-desk/concierge`):** Cursor-paginated responsive table for Airport Pickups, Butler requests, Extra Beds, and Wake-up Calls.
- **Housekeeping & Engineering (`/housekeeping/*`):** Auto-generated checkout cleaning tasks synced with Room Rack, plus Maintenance Tickets with optional Room `OOO` lock.
- **POS, Kitchen KOT & Banquet (`/pos/*`):**
  - **POS Terminal (`/pos/terminal`):** Redux-managed cart (`posCartSlice`) with live VAT & Service Charge preview, server-authoritative pricing, and **Bill-to-Room (`folio_id`)** posting.
  - **Kitchen Display (`/pos/kitchen`):** Live KOT workflow (`Open → Preparing → Paid`).
  - **Banquet Events (`/pos/banquet`):** Time-slot overlap & hall capacity validation with automatic Event Folio creation.
- **Finance & Folios (`/finance/*`):**
  - **Guest Folios (`/finance/folios`, `/folios/[id]`):** Itemized charges, idempotent payments (`Cash`, `Card_Token`, `MFS`, `Bank_Transfer`, `Corporate`), and **2FA-Protected Manager Void**.
  - **Financial Reports (`/finance/reports`):** Net Revenue, Receivables, POS Sales, and Open Folios.
- **HR & Payroll (`/hr/*`):** Department & Staff onboarding, Shift Rosters, Attendance & Overtime tracking, Leave approval workflow, and **Monthly Payroll Generator with 5-Star 10% Service Charge Pool Distribution**.
- **Inventory & Supply Chain (`/inventory/*`):** Low-stock alerts, atomic Stock Movements (`Purchase_In`, `Room_Issue`, `Kitchen_Issue`, `Wastage`), Suppliers, and Purchase Orders (`Draft → Approved → Received`).
- **Administration & Compliance (`/admin/*`):** Rooms/Rates/Amenities setup, Tax Rules & Promo Codes, Outlets/Menus/Banquet Halls, and an immutable **Security Audit Logs Viewer (`/admin/audit-logs`)**.

---

## 🛡️ Enterprise Security Architecture

| Security Layer | Implementation |
| :--- | :--- |
| **Token Storage** | `HttpOnly`, `SameSite=Lax`, `Secure` (Prod) JWT cookies (`access_token`, `refresh_token`). **Zero tokens in `localStorage` or Redux.** |
| **CSRF Protection** | Custom `CookieJWTAuthentication` enforces `X-CSRFToken` on all mutating (`POST/PUT/PATCH/DELETE`) requests. |
| **Token Rotation & Reuse Defense** | `SimpleJWT` rotates refresh tokens and blacklists old tokens on refresh and logout. |
| **Edge Route Guard (`src/proxy.ts`)** | Next.js 16 server-side proxy verifies JWT signatures via `jose` before rendering protected pages. |
| **Two-Factor Auth (2FA)** | TOTP (`pyotp`) with encrypted secret storage, QR code onboarding, and Redis brute-force lockout (5 attempts / 15 min). |
| **Step-Up Authorization** | Financial `Void` operations require manager role (`Admin`/`GM`/`Accountant`) + live 2FA OTP verification. |
| **Field-Level PII Encryption** | `EncryptedTextField` (AES/Fernet) encrypts NID, Passport, Bank Account, and TOTP secrets at rest in PostgreSQL. |
| **PII Masking & Audit Trail** | APIs return masked IDs (`****6789`) by default; revealing full PII logs an immutable `VIEW_PII` record in `audit_logs` with IP & User-Agent. |
| **Double-Booking Prevention** | PostgreSQL `ExclusionConstraint` (`btree_gist`) on `(room, daterange)` + `select_for_update()` row locking. |
| **Payment Idempotency** | Redis `Idempotency-Key` atomic lock prevents duplicate payment charges on double-clicks. |
| **Immutable Ledgers** | `FolioItem`, `Payment`, and `AuditLog` override `.delete()` / `.save()` to prevent tampering. |
| **Hidden Backend Origin** | Browser calls relative `/api/v1/*`; Next.js server (`INTERNAL_BACKEND_URL`) or Nginx proxies secretly to Django. |
| **Rate Limiting & Headers** | Nginx `limit_req` (`5r/m` login brute-force protection), `X-Frame-Options: DENY`, `nosniff`, and private media via `X-Accel-Redirect`. |

---

## 🔄 How the System Works (Request Flow)

```text
Browser (Next.js Client + Redux / RTK Query)
   │  Calls relative "/api/v1/*" with HttpOnly Cookies + X-CSRFToken
   ▼
[Nginx Reverse Proxy] (Prod / Docker)  OR  [Next.js Server Rewrite] (Vercel / Local Dev)
   │  Hides backend origin • Rate limits auth • Routes /ws/ to ASGI
   ▼
[Next.js src/proxy.ts] ──► Verifies JWT signature via `jose` & enforces RBAC routes
   │
   ▼
[Django ASGI Cluster (backend1 / backend2 / backend3)]
   ├── CookieJWTAuthentication + CSRF Check + HasStaffRole Permission
   ├── Services Layer (@transaction.atomic + select_for_update)
   ├── Selectors Layer (select_related / prefetch_related / Redis Cache)
   ├── PostgreSQL 17 (38 Tables + btree_gist ExclusionConstraint)
   └── Redis 7 (Cache, 2FA Lockout, Idempotency Locks, Channels WS, Celery)
```

---

## 👥 Role-Based Access Control (RBAC) Matrix

| Role | Accessible Modules |
| :--- | :--- |
| **`Admin` / `GM`** | Full Access: Executive Dashboard, Rooms/Taxes/Outlets Setup, Audit Logs, HR, Finance, Front Desk, POS, Inventory |
| **`FrontDesk`** | Room Rack, Bookings (Confirm/Check-In/Check-Out), Guests CRM (Reveal PII), Concierge, POS Terminal, Banquet |
| **`HK` (Housekeeping)** | Room Rack (HK Status only), Cleaning Tasks, Engineering Maintenance Tickets, Inventory Stock |
| **`Chef`** | POS Terminal, Kitchen Display (KOT), Inventory Stock |
| **`Accountant`** | Guest Folios, Payments & 2FA Voids, Finance Reports, Inventory & PO Approval, Payroll Payouts |
| **`HR`** | Departments & Staff Onboarding, Shifts, Rosters, Attendance, Leave Approvals, Payroll Generation |
| **`Guest`** | Public Website (`/`, `/rooms`, `/dining-spa`, `/banquet`, `/concierge`) + Personal Portal (`/guest/bookings`) |

---

## 🗄️ Database Architecture (38 Tables Across 5 Domains)

1. **`accounts_hr` (8 Tables):** `users`, `departments`, `employee_profiles`, `shifts`, `rosters`, `attendances`, `leave_requests`, `payrolls`
2. **`pms_rooms` (6 Tables):** `room_types`, `amenities`, `room_type_amenities`, `room_images`, `rate_plans`, `rooms`
3. **`bookings` (6 Tables):** `guests`, `promo_codes`, `bookings`, `booking_rooms`, `staying_guests`, `guest_requests`
4. **`pos_finance` (10 Tables):** `outlets`, `menu_items`, `pos_orders`, `pos_order_items`, `banquet_halls`, `event_bookings`, `tax_rules`, `folios`, `folio_items`, `payments`
5. **`operations` (8 Tables):** `housekeeping_tasks`, `maintenance_tickets`, `suppliers`, `inventory_items`, `purchase_orders`, `purchase_order_items`, `stock_movements`, `audit_logs`

---

## 📂 Project Structure

```text
hotel_management/
├── backend/
│   ├── apps/
│   │   ├── core/            # Encryption, CookieJWTAuth, Permissions, Pagination, Throttles, Healthcheck
│   │   ├── accounts_hr/     # Auth (Register, Login, 2FA, Refresh, Logout) + HR & 10% SC Payroll
│   │   ├── pms_rooms/       # Room Types, Amenities, Images, Rate Plans, Room Rack
│   │   ├── bookings/        # Guests CRM, Double-Booking Lock, Check-In/Out, Concierge
│   │   ├── pos_finance/     # POS Orders, Kitchen KOT, Banquet, Taxes, Folios, Payments, 2FA Void
│   │   └── operations/      # Housekeeping, Maintenance, Inventory, POs, Audit Logs, WebSockets
│   ├── backend/
│   │   ├── settings/        # base.py, dev.py, prod.py (Auto-switched via APP_ENV)
│   │   ├── asgi.py          # HTTP + Channels WebSocket CookieMiddleware
│   │   ├── celery.py        # Scheduled Night Audit & Async Tasks
│   │   └── urls.py          # /api/v1/ + Hidden Admin URL
│   ├── Dockerfile           # Multi-stage (development & production non-root)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/      # /login, /register, /2fa (React Hook Form + Zod)
│   │   │   ├── (common)/    # /, /rooms, /rooms/[id], /dining-spa, /banquet, /concierge, /unauthorized
│   │   │   ├── (guest)/     # /guest/bookings
│   │   │   └── (dashboard)/ # /dashboard, /admin/*, /front-desk/*, /housekeeping/*, /pos/*, /finance/*, /hr/*, /inventory/*
│   │   ├── components/      # AuthInitializer, RoleGuard, DashboardSidebar, DashboardTopbar, PublicNavbar, WS Listener
│   │   ├── redux/
│   │   │   ├── api/         # baseApi.ts (Mutex reauth + CSRF), authApi, hrApi, roomsApi, bookingsApi, posFinanceApi, operationsApi
│   │   │   └── features/    # authSlice.ts, posCartSlice.ts
│   │   └── proxy.ts         # Next.js 16 Server Edge JWT & RBAC Guard
│   ├── Dockerfile
│   └── next.config.ts       # Hidden backend rewrites via INTERNAL_BACKEND_URL
├── nginx/
│   └── nginx.conf           # Reverse proxy, 3x backend load balancer, rate limits, X-Accel-Redirect
├── docker-compose.yml       # Full isolated stack (Nginx + Next.js + 3x Django + Postgres + Redis + Celery)
└── .env.example
```

---

## 🚀 Quick Start & Setup

### 1. Generate Security Keys
Run this Python one-liner to generate cryptographically secure keys for `.env`:
```bash
python -c "import secrets; from cryptography.fernet import Fernet; print('DJANGO_SECRET_KEY=' + secrets.token_urlsafe(50)); print('JWT_SIGNING_KEY=' + secrets.token_urlsafe(50)); print('FIELD_ENCRYPTION_KEY=' + Fernet.generate_key().decode())"
```

### 2. Option A: Run Entire Stack with Docker Compose (Recommended)
Copy `.env.example` to `.env`, fill in your keys and passwords (avoid `$` in Compose passwords), and ensure `POSTGRES_HOST=postgres`, `REDIS_HOST=redis`, `USE_NGINX=true`:
```bash
docker compose up -d --build
docker compose ps
docker compose exec backend1 python manage.py createsuperuser
```
Access the full system behind Nginx at **`http://localhost`**.
- For live hot-reload in dev: `docker compose watch`
- To enable Celery workers: uncomment `COMPOSE_PROFILES=async` in `.env`

### 3. Option B: Local Manual Setup (Without Docker Compose)
**Backend:**
```bash
cd backend
pip install -r requirements.txt
# Set POSTGRES_HOST=localhost, REDIS_HOST=localhost, USE_NGINX=false in root .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

**Frontend:**
```bash
cd frontend
npm install
# Create frontend/.env.local with INTERNAL_BACKEND_URL=http://127.0.0.1:8000, USE_NGINX=false, and matching JWT_SIGNING_KEY
npm run dev
```
Access the app at **`http://localhost:3000`**.

---

## ☁️ Cloud Deployment (Render + Vercel)

1. **Backend on Render:**
   - Provision **PostgreSQL** and **Redis (Key Value)** on Render.
   - Create a Web Service with Root Directory `backend`:
     - **Build:** `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --noinput`
     - **Start:** `gunicorn backend.asgi:application -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT --workers 2`
   - Configure `APP_ENV=production`, `DJANGO_DEBUG=False`, `REDIS_URL`, `POSTGRES_*`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`.
2. **Frontend on Vercel:**
   - Import repository with Root Directory `frontend`.
   - Set Environment Variables:
     - `INTERNAL_BACKEND_URL=https://your-backend.onrender.com`
     - `USE_NGINX=false`
     - `NEXT_PUBLIC_API_URL=/api/v1`
     - `NEXT_PUBLIC_ENABLE_WS=false`
     - `JWT_SIGNING_KEY=<same key as Render>`

---

## 📡 Core API Endpoints (`/api/v1/`)

- **Health:** `GET /health/`
- **Auth:** `POST /auth/register/`, `POST /auth/login/`, `POST /auth/2fa/verify/`, `POST /auth/2fa/setup/`, `POST /auth/2fa/enable/`, `POST /auth/refresh/`, `GET /auth/me/`, `POST /auth/logout/`
- **HR & Payroll:** `/hr/departments/`, `/hr/employees/`, `/hr/shifts/`, `/hr/rosters/`, `/hr/attendances/`, `/hr/leaves/`, `/hr/payrolls/`
- **PMS Rooms:** `/rooms/public/catalog/`, `/rooms/types/`, `/rooms/amenities/`, `/rooms/rate-plans/`, `/rooms/rack/`, `/rooms/<id>/status/`
- **Bookings & CRM:** `/bookings/availability/`, `/bookings/guests/`, `/bookings/guests/<id>/reveal-pii/`, `/bookings/`, `/bookings/<id>/confirm/`, `/bookings/<id>/check-in/`, `/bookings/<id>/check-out/`, `/bookings/<id>/cancel/`, `/bookings/requests/`
- **POS, Banquet & Finance:** `/pos-finance/public/dining-spa/`, `/pos-finance/public/banquet-halls/`, `/pos-finance/outlets/`, `/pos-finance/menu-items/`, `/pos-finance/orders/`, `/pos-finance/taxes/`, `/pos-finance/folios/`, `/pos-finance/folios/<id>/payments/`, `/pos-finance/folio-items/<id>/void/`, `/pos-finance/banquet/events/`, `/pos-finance/reports/executive/`
- **Operations & Audit:** `/operations/housekeeping/`, `/operations/maintenance/`, `/operations/suppliers/`, `/operations/inventory/`, `/operations/stock-movements/`, `/operations/purchase-orders/`, `/operations/audit-logs/`

---

## 📄 License
This project is proprietary/educational enterprise software developed for luxury hospitality operations.
