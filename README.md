# DataVault — PRU Life UK Analytics System

Full-stack TypeScript analytics platform for investment data.

## Stack
| Layer    | Technology                              |
|----------|-----------------------------------------|
| Backend  | Node.js · Express · TypeScript · Prisma |
| Database | PostgreSQL                              |
| Frontend | Next.js 14 · React · TypeScript         |
| Styling  | Tailwind CSS + CSS variables            |
| State    | Zustand                                 |
| Charts   | Chart.js                                |
| Auth     | JWT (bcrypt hashed passwords)           |

---

## Quick Start

```bash
# 1. Install everything
npm install && npm run install:all

# 2. Create PostgreSQL database
psql -U postgres -c "CREATE DATABASE datavault;"

# 3. Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Edit backend/.env — set your DATABASE_URL password

# 4. Migrate + seed
npm run db:migrate
npm run db:seed

# 5. Copy logo
cp /path/to/logo.png frontend/public/logo.png

# 6. Run (starts both :4000 and :3000)
npm run dev
```

Open http://localhost:3000
Default login: staff@prulifeuk.com / staff123

---

## Environment Variables

### backend/.env
```
DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/datavault"
JWT_SECRET="change-me-to-long-random-string"
PORT=4000
CLIENT_URL="http://localhost:3000"
```

### frontend/.env.local
```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

## API Reference
```
POST   /api/auth/login
GET    /api/auth/me
PATCH  /api/auth/profile
POST   /api/auth/reset-password

GET    /api/stats

GET    /api/datasets               (ALL datasets, folder = metadata tag)
POST   /api/datasets
PATCH  /api/datasets/:id
DELETE /api/datasets/:id           (moves to trash)

GET    /api/datasets/trash/list
POST   /api/datasets/trash/:id/restore
DELETE /api/datasets/trash/:id     (permanent)

GET    /api/folders
POST   /api/folders
DELETE /api/folders/:id
```

---

## Key Design Notes
- **All Charts always shows all datasets** — folders are filter tags only, not containers.
- **Trash with 30-day expiry** — auto-purged on each list call.
- **No Supabase** — local PostgreSQL only. Supabase migration = just update DATABASE_URL.
- **Dark mode** — CSS variables + `dark` class on `<html>`, toggled from sidebar.
