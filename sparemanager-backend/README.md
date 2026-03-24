# SpareManager Pro v2.0

Maintenance Store Management System — Next.js 14 frontend + Express.js backend with SQLite.

---

## Project Structure

```
sparemanager-backend/       ← Express API server (port 4000)
├── server.js               ← Entry point
├── routes/
│   ├── auth.js             ← Login / logout / me
│   ├── master.js           ← Material master CRUD
│   ├── transactions.js     ← Stock IN / OUT
│   └── export.js           ← CSV downloads
├── middleware/
│   ├── auth.js             ← JWT sign/verify, requireAuth, requireRole
│   ├── validate.js         ← Joi schema validation
│   └── errorHandler.js     ← Global error handler
├── lib/
│   ├── database.js         ← better-sqlite3 init + schema
│   └── seed.js             ← Demo data seeder
└── db/                     ← SQLite file lives here (auto-created)

sparemanager-frontend/      ← Next.js 14 app (port 3000)
├── app/
│   ├── layout.tsx          ← Root layout (AuthProvider + Toaster)
│   ├── page.tsx            ← Redirects to /dashboard
│   ├── login/page.tsx      ← Login page
│   └── (app)/              ← Protected route group
│       ├── layout.tsx      ← Auth guard + Topbar + MobileNav
│       ├── dashboard/      ← Master list overview + stats
│       ├── master/         ← Add / edit parts form
│       ├── transactions/   ← Stock IN/OUT scanner panel
│       └── history/        ← Paginated audit log
├── components/
│   ├── Topbar.tsx          ← Nav + alarm bell + export + logout
│   ├── AlarmPanel.tsx      ← Low-stock dropdown panel
│   ├── MobileNav.tsx       ← Bottom tab bar for mobile
│   ├── ConfirmModal.tsx    ← Delete confirmation dialog
│   └── ui/index.tsx        ← StatCard, Badge, Btn, FormField, Card…
├── hooks/
│   └── useAlarms.ts        ← Polls /api/master/alerts, plays beep
└── lib/
    ├── api.ts              ← Axios instance + typed API helpers
    └── auth-context.tsx    ← AuthContext + useAuth() hook
```

---

## Quick Start

### 1. Backend

```bash
cd sparemanager-backend

# Install dependencies
npm install

# Copy env file and edit if needed
cp .env.example .env

# Seed the database with demo data + default users
node lib/seed.js

# Start development server
npm run dev
# → API running at http://localhost:4000
```

### 2. Frontend

```bash
cd sparemanager-frontend

# Install dependencies
npm install

# Copy env and set the API URL
cp .env.local.example .env.local
# Contents: NEXT_PUBLIC_API_URL=http://localhost:4000

# Start dev server
npm run dev
# → App running at http://localhost:3000
```

---

## Default Accounts

| Username   | Password   | Role     |
|------------|------------|----------|
| admin      | spare123   | admin    |
| operator   | op456      | operator |
| viewer     | view789    | viewer   |

**Roles:**
- `admin`    — full access: create, edit, delete, export
- `operator` — create & edit parts, process transactions
- `viewer`   — read-only: view dashboard and history

---

## API Endpoints

### Auth
| Method | Path              | Description          |
|--------|-------------------|----------------------|
| POST   | /api/auth/login   | Login → returns JWT  |
| GET    | /api/auth/me      | Verify current token |
| POST   | /api/auth/logout  | Logout (stateless)   |

### Master
| Method | Path                    | Description               |
|--------|-------------------------|---------------------------|
| GET    | /api/master             | List all parts + stats    |
| GET    | /api/master/alerts      | Low-stock items only      |
| GET    | /api/master/:partNo     | Get single part           |
| POST   | /api/master             | Create new part           |
| PUT    | /api/master/:partNo     | Update part metadata      |
| DELETE | /api/master/:partNo     | Delete part (admin only)  |

Query params for GET /api/master: `search`, `abc`, `vde`, `lowStock=true`

### Transactions
| Method | Path                    | Description               |
|--------|-------------------------|---------------------------|
| POST   | /api/transactions       | Stock IN / OUT / ADJUST   |
| GET    | /api/transactions       | List with pagination      |
| GET    | /api/transactions/:id   | Single transaction        |

Query params for list: `partNo`, `type`, `from`, `to`, `page`, `limit`

### Export (returns CSV download)
| Method | Path                        | Description              |
|--------|-----------------------------|--------------------------|
| GET    | /api/export/transactions    | Full audit log CSV       |
| GET    | /api/export/master          | Master list CSV          |

---

## Features

- **JWT Authentication** — 8h tokens, role-based access (admin/operator/viewer)
- **Rate limiting** — 500 req/15min globally, 10 login attempts/15min per IP
- **SQLite + better-sqlite3** — WAL mode, foreign keys, generated columns
- **Low-stock alarm** — bell icon with badge count, Web Audio API beep, polls every 60s
- **Live part preview** — shows current stock when typing part number in transactions
- **Full audit log** — paginated, filterable by part/type/date range, CSV export
- **Responsive** — desktop nav + mobile bottom tab bar
- **Security headers** — Helmet.js, strict CORS
- **Validation** — Joi schemas on all POST/PUT endpoints

---

## Production Notes

1. Change `JWT_SECRET` in `.env` to a long random string
2. Set `NODE_ENV=production` to disable request logging
3. Set `FRONTEND_URL` to your actual domain for CORS
4. Consider adding a reverse proxy (nginx) in front of both services
5. The SQLite file at `db/sparemanager.sqlite` is your entire database — back it up regularly
