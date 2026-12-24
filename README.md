# Gluco-Track-

**Sweety** is a full-stack web application where diabetes patients record up to 4 blood glucose readings per day across fixed time slots and review Daily, Month-to-date, and Previous Month reports with interactive monthly trend charts. It also includes a **Doctor Portal** with explicit RBAC where doctors can assign patients by email and review their read-only reports.

## Tech Stack

- **Backend:** Node.js 22, Express 5 (JavaScript ESM), Zod validation, `bcrypt`, `jsonwebtoken` (`Authorization: Bearer`)
- **Database:** PostgreSQL 16 via `pg` + plain SQL migrations
- **Frontend:** React 19, Vite, React Router, Tailwind CSS v4, shadcn/ui components, Recharts
- **Testing:** Vitest + Supertest (backend unit & API integration tests)
- **Containers:** Docker Compose (`postgres` + `backend` + `frontend` behind Nginx)

## Quick Start (Docker Compose)

1. Copy `.env.example` to `.env` (already pre-configured for local development):
   ```bash
   cp .env.example .env
   ```
2. Build and start the full stack:
   ```bash
   docker compose up --build -d
   ```
3. Open the app:
   - **Frontend:** http://localhost:3000
   - **Backend Health:** http://localhost:4000/api/v1/health (also proxied at http://localhost:3000/api/v1/health)

On startup, the backend automatically applies SQL migrations (`001_init.sql`, `002_doctor_role.sql`) and runs the idempotent seed script when `SEED_ON_START=true`.

## Demo Credentials (Seeded)

| Role | Name | Email | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Doctor | Dr. Priya Nair | `doctor@glucotrack.local` | `Doctor@123` | Assigned to Ananya & Rohan |
| Patient | Ananya Sharma | `ananya@glucotrack.local` | `Patient@123` | ~45 days of readings (today has After dinner open) |
| Patient | Rohan Verma | `rohan@glucotrack.local` | `Patient@123` | 12 recent days of readings |
| Patient | Meera Iyer | `meera@glucotrack.local` | `Patient@123` | **Unassigned** (use to test 403 isolation & assign-by-email) |

## Local Development (Without Running App Containers)

```bash
# Start PostgreSQL only
docker compose up -d postgres

# Backend (terminal 1)
cd backend
npm install
npm run migrate
npm run seed
npm run dev

# Frontend (terminal 2)
cd frontend
npm install
npm run dev
```

Vite runs on http://localhost:5173 and proxies `/api` requests to http://localhost:4000.

## Running Backend Tests

```bash
docker compose up -d postgres
cd backend
npm test
```

Tests automatically create and migrate the isolated `glucotrack_test` database and truncate tables between test cases.

## Running Frontend Tests

```bash
cd frontend
npm install
npm test
```

Frontend tests cover required-value validation, decimal rejection, and valid reading submission.

## Screenshots

![Sweety sign-in screen](docs/screenshots/login.png)

![Patient dashboard](docs/screenshots/dashboard.png)

![Reports and monthly trend](docs/screenshots/reports.png)

## Implemented Features

### Required
- **Authentication & Isolation:** Register (patient role), login, bcrypt password hashing (cost 10), Bearer JWT (`24h`), strict per-user isolation.
- **Readings CRUD:** Add, view, edit, and delete readings across the 4 slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
- **Exact Validation Rules (client + server + DB constraints):**
  - Value required → `"Please enter a glucose value."` (`422`)
  - Whole number 40–600 → `"Value must be between 40 and 600 mg/dl."` (`422`)
  - Max 4 readings per day → `"You can add only 4 readings per day."` (`409`)
  - One reading per slot per day → `"You already have an After lunch reading for this date."` (`409`)
  - Future date blocked → `"Date cannot be in the future."` (`422`)
- **Reports:** Daily (with slot-ordered reading list), Month-to-date, and Previous Month summaries with highest, lowest, average (rounded to 1 decimal), reading count, and friendly empty states.

### Included Bonuses
- **Pagination:** `GET /api/v1/readings?date=&from=&to=&slot=&page=1&limit=20` with UI controls.
- **Recharts Monthly Trend Chart:** Daily average line plus 4 toggleable slot series and a shaded `70–180 mg/dl` reference target band.
- **Full-Stack Docker Compose:** One-command `docker compose up --build` serving built React via Nginx with `/api/` reverse proxy.
- **Doctor Role with RBAC:** Doctors can assign/unassign existing patient accounts by email on `/doctor` and inspect read-only reports and trend charts for assigned patients only.

## Key Assumptions & Design Notes

1. **Calendar Dates & Timezone:** Reading dates are stored as PostgreSQL `DATE` (`YYYY-MM-DD`). Future-date validation compares against today in `APP_TIMEZONE` (default `Asia/Kolkata`) on the backend and the browser's local calendar date on the frontend.
2. **Validation Precedence (`POST`):** On a date that already contains 4 readings, submitting a 5th reading checks `count >= 4` first and returns `"You can add only 4 readings per day."`. On days with fewer than 4 readings, duplicate slots return `"You already have a/an <Slot label> reading for this date."`.
3. **Doctor Account Provisioning & RBAC:** Public `/register` always creates `patient` accounts and ignores any client-supplied `role`. Doctor accounts are seeded via `seed.js`. Patients receive `403` on `/api/v1/doctor/*`, doctors receive `403` on `/api/v1/readings*` and `/api/v1/reports*`, and doctors receive `403` when requesting an unassigned patient. Cross-user patient reading IDs return `404` to avoid ID enumeration.
4. **Bearer JWT Storage Tradeoff:** Tokens expire in `24h` and are stored in `localStorage` for SPA persistence with automatic `401` clearing/redirect. For higher-sensitivity production deployments, switching to `httpOnly; SameSite=Lax` cookies with CSRF protection would reduce XSS token exposure.
5. **Report Date Arithmetic:** Previous-month and month-to-date bounds use pure integer year/month math on `YYYY-MM-DD` strings (avoiding JavaScript `Date#setMonth` rollover bugs on dates like March 31 and properly handling January year rollovers and leap-year February).
6. **Deferred Optional Bonuses:** Redis report caching and a BullMQ daily reminder worker were left out to keep the codebase focused and readable.

## API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/health` | Public | API + DB health check |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient account |
| `POST` | `/api/v1/auth/login` | Public | Log in and receive Bearer JWT |
| `POST` | `/api/v1/auth/logout` | Any auth | Stateless logout (`204`) |
| `GET` | `/api/v1/auth/me` | Any auth | Current authenticated user |
| `GET` | `/api/v1/readings` | `patient` | Paginated readings (`date`, `from`, `to`, `slot`, `page`, `limit`) |
| `GET` | `/api/v1/readings/:id` | `patient` | Single reading (owner only) |
| `POST` | `/api/v1/readings` | `patient` | Create reading |
| `PUT` | `/api/v1/readings/:id` | `patient` | Update reading |
| `DELETE` | `/api/v1/readings/:id` | `patient` | Delete reading |
| `GET` | `/api/v1/reports?date=YYYY-MM-DD` | `patient` | Daily, MTD, and Previous Month reports |
| `GET` | `/api/v1/reports/trend?month=YYYY-MM` | `patient` | Daily average + per-slot series for Recharts |
| `GET` | `/api/v1/doctor/patients` | `doctor` | List assigned patients |
| `POST` | `/api/v1/doctor/patients` | `doctor` | Assign patient by email |
| `DELETE` | `/api/v1/doctor/patients/:patientId` | `doctor` | Unassign patient |
| `GET` | `/api/v1/doctor/patients/:patientId/reports` | `doctor` | Read-only reports for assigned patient |
| `GET` | `/api/v1/doctor/patients/:patientId/trend` | `doctor` | Read-only monthly trend for assigned patient |
