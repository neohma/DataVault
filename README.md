# DataVault — PRU Life UK

A full-stack internal data visualization dashboard built for PRU Life UK.
Upload Excel or CSV files, auto-detect columns, generate interactive charts, organize by folders, and export reports.

**Stack:** PostgreSQL · Express · React · Node.js · TypeScript (PERN)

---

## Project Structure

```
DataVault/
│
├── package.json                         ← Root workspace
├── start.sh                             ← Quick-start script
├── .gitignore
├── README.md
│
├── frontend/                            ← React 18 + Vite + TypeScript (port 5173)
│   ├── .env
│   ├── index.html                       ← Entry point (favicon = logo.png)
│   ├── public/
│   │   └── logo.png                     ← PRU Life UK logo
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── context/                     ← AuthContext, ThemeContext
│       ├── pages/                       ← AppLayout, Dashboard, MyCharts,
│       │                                   Reports, Trash, Profile, AuthPage
│       ├── components/                  ← Sidebar, ChartCard, UploadModal,
│       │                                   FolderDropdown, Toast
│       ├── hooks/                       ← useDatasets, useToast
│       ├── utils/                       ← api.ts, chartHelpers.ts, fileParser.ts
│       └── types/                       ← index.ts
│
└── backend/                             ← Express 4 + TypeScript (port 5000)
    ├── .env
    └── src/
        ├── index.ts
        ├── routes/                      ← auth.ts, datasets.ts, folders.ts
        ├── controllers/                 ← authController, datasetController,
        │                                   folderController
        ├── middleware/                  ← auth.ts (JWT), errorHandler.ts
        ├── db/                          ← pool.ts, migrate.ts, seed.ts
        └── types/                       ← index.ts
```

---

## Prerequisites

| Tool | Version | Download |
|---|---|---|
| Node.js | v18+ | https://nodejs.org |
| npm | v9+ | comes with Node |
| PostgreSQL | v14+ | https://www.postgresql.org/download |

---

## Setup Guide

### 1 — Create the PostgreSQL database

Open **pgAdmin** or **psql** and run:

```sql
CREATE DATABASE datavault;
```

---

### 2 — Configure the backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in your credentials:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=datavault
DB_USER=postgres
DB_PASSWORD=your_password_here

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173
```

---

### 3 — Configure the frontend

```bash
cd frontend
cp .env.example .env
```

The default value works as-is:

```env
VITE_API_URL=http://localhost:5000/api
```

---

### 4 — Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

### 5 — Run database migrations and seed

```bash
cd backend
npm run db:migrate    # Creates tables: users, folders, datasets
npm run db:seed       # Inserts default user
```

---

### 6 — Start the servers

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd backend
npm run dev
```

```bash
# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open your browser at **http://localhost:5173**

---

## Default Login

| Field | Value |
|---|---|
| Email | `staff@prulifeuk.com` |
| Password | `staff123` |

---

## Features

- **Upload datasets** — drag and drop `.xlsx`, `.xls`, or `.csv` files
- **Auto column detection** — numeric, percent, text, date, and category types
- **8 chart types** — Bar, Line, Pie, Doughnut, Radar, Polar Area, Scatter, Bubble
- **Folder organization** — create folders and organize charts
- **Top 10 toggle** — show only the top 10 values per chart
- **Edit datasets** — change chart type, color, columns, and folder
- **Soft delete + trash bin** — deleted datasets recoverable within 30 days
- **Export** — PDF report (chart + data table), PNG, and JPEG
- **Dark / Natural mode** — persistent theme toggle
- **Profile settings** — update name, role, email, and password

---

## Supported File Formats

| Format | Extensions |
|---|---|
| Excel | `.xlsx`, `.xls` |
| CSV | `.csv` |

**Auto-detection features:**
- Skips title row if Row 1 looks like a title (e.g. `"July 2025 Investment Records"`)
- Strips `₱`, `$`, and commas from numeric columns automatically
- Auto-selects label column from headers containing: `name`, `agent`, `investor`, `branch`, `employee`, `client`

---

## API Endpoints

### Auth — `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/signin` | Sign in with email + password |
| GET | `/profile` | Get current user profile |
| PUT | `/profile` | Update name, role, email, password |
| POST | `/forgot-password` | Generate reset code |
| POST | `/reset-password` | Reset password with code |

### Datasets — `/api/datasets`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List all active datasets |
| POST | `/` | Create new dataset |
| PATCH | `/:id` | Update chart type, color, folder, name |
| DELETE | `/:id` | Soft delete → moves to trash |
| GET | `/trash` | List trashed datasets |
| POST | `/trash/:id/restore` | Restore from trash |
| DELETE | `/trash/:id` | Permanently delete |
| DELETE | `/trash` | Empty entire trash |

### Folders — `/api/folders`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List all folders |
| POST | `/` | Create new folder |
| DELETE | `/:id` | Delete folder |

---

## Database Tables

### `users`
| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| name | VARCHAR | |
| role | VARCHAR | Default: `'Staff'` |
| email | VARCHAR | Unique |
| password | VARCHAR | bcrypt hashed |
| created_at | TIMESTAMPTZ | |
| updated_at | TIMESTAMPTZ | |

### `folders`
| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| user_id | INTEGER FK | References `users` |
| name | VARCHAR | |
| created_at | TIMESTAMPTZ | |

### `datasets`
| Column | Type | Notes |
|---|---|---|
| id | SERIAL PK | |
| user_id | INTEGER FK | References `users` |
| folder_id | INTEGER FK | References `folders` (nullable) |
| name | VARCHAR | Display name |
| filename | VARCHAR | Original file name |
| file_title | VARCHAR | Detected title row |
| row_count | INTEGER | |
| col1 | VARCHAR | Value column 1 name |
| col2 | VARCHAR | Value column 2 name |
| chart_type | VARCHAR | bar, line, pie, doughnut, etc. |
| color | VARCHAR | red, blue, teal, etc. |
| top10 | BOOLEAN | Show top 10 only |
| labels | JSONB | Label array |
| values1 | JSONB | Value 1 array |
| values2 | JSONB | Value 2 array |
| all_headers | JSONB | All original column names |
| all_types | JSONB | Detected column types |
| all_samples | JSONB | Sample values per column |
| is_deleted | BOOLEAN | Soft delete flag |
| deleted_at | TIMESTAMPTZ | When moved to trash |
| uploaded_at | TIMESTAMPTZ | |
| created_at | TIMESTAMPTZ | |

---

## Common Issues

**PostgreSQL connection refused**
- Make sure PostgreSQL is running
- Check `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` in `backend/.env`

**"relation does not exist" error**
- Run `npm run db:migrate` first before starting the server

**Frontend can't reach backend**
- Make sure backend is running on port 5000
- Check `VITE_API_URL` in `frontend/.env`

**node_modules missing / module not found errors**
- Run `npm install` inside both `backend/` and `frontend/` folders
- Never use `\npm` — always just `npm` (no backslash)

**Page goes directly to dashboard without login**
- Your JWT token from a previous session is still saved in the browser
- The system validates the token on startup — if expired it will log you out automatically
- To force logout: open DevTools → Application → Local Storage → delete `dv_token` and `dv_user`

---

## Security Notes

- Passwords are hashed with **bcrypt** (10 rounds)
- JWT tokens expire in **7 days**
- All dataset and folder routes require a valid JWT token
- `JWT_SECRET` must be changed before any production deployment
- File contents are parsed **client-side only** — raw files are never uploaded to the server

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Charts | Chart.js 4, react-chartjs-2 |
| HTTP Client | Axios |
| File Parsing | SheetJS (xlsx) — client-side only |
| Backend | Node.js, Express 4, TypeScript |
| Database | PostgreSQL 14+ |
| Auth | JWT (jsonwebtoken), bcryptjs |
| DB Client | Raw SQL via `pg` connection pool |

---