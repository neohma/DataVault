# DataVault — PRU Life UK

A full-stack data visualization dashboard built with the **PERN Stack** (PostgreSQL · Express · React · Node.js) and **TypeScript** throughout.

---

## 📁 Project Structure

```
datavault/
├── backend/                  # Express + TypeScript API
│   ├── src/
│   │   ├── controllers/      # Route handler logic
│   │   │   ├── authController.ts
│   │   │   ├── datasetController.ts
│   │   │   └── folderController.ts
│   │   ├── db/
│   │   │   ├── pool.ts       # PostgreSQL connection pool
│   │   │   ├── migrate.ts    # Create all DB tables
│   │   │   └── seed.ts       # Insert default user
│   │   ├── middleware/
│   │   │   ├── auth.ts       # JWT verification
│   │   │   └── errorHandler.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── datasets.ts
│   │   │   └── folders.ts
│   │   ├── types/
│   │   │   └── index.ts      # Shared TypeScript interfaces
│   │   └── index.ts          # Express app entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/                 # React + Vite + TypeScript
    ├── src/
    │   ├── components/
    │   │   ├── ChartCard.tsx  # Reusable chart card (all 8 chart types)
    │   │   ├── Sidebar.tsx    # Navigation sidebar
    │   │   ├── Toast.tsx      # Notification toast
    │   │   └── UploadModal.tsx# File upload + chart config modal
    │   ├── context/
    │   │   ├── AuthContext.tsx # JWT auth state
    │   │   └── ThemeContext.tsx# Dark/light mode
    │   ├── hooks/
    │   │   ├── useDatasets.ts  # All dataset CRUD operations
    │   │   └── useToast.ts
    │   ├── pages/
    │   │   ├── AppLayout.tsx   # Main app shell
    │   │   ├── AuthPage.tsx    # Sign in + forgot password
    │   │   ├── Dashboard.tsx   # KPI cards + latest chart
    │   │   ├── MyCharts.tsx    # All charts with folder tabs
    │   │   ├── ProfileSettings.tsx
    │   │   ├── Reports.tsx     # Dataset log + CSV export
    │   │   └── Trash.tsx       # 30-day soft delete bin
    │   ├── types/
    │   │   └── index.ts
    │   ├── utils/
    │   │   ├── api.ts          # Axios client with JWT interceptor
    │   │   ├── chartHelpers.ts # Chart.js config builders
    │   │   └── fileParser.ts   # XLSX/CSV parser + column detection
    │   ├── App.tsx
    │   ├── main.tsx
    │   └── index.css
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── tsconfig.json
    └── vite.config.ts
```

---

## 🛠️ Prerequisites

Make sure these are installed on your laptop:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18+ | https://nodejs.org |
| npm | v9+ | comes with Node |
| PostgreSQL | v14+ | https://www.postgresql.org/download |

---

## 🚀 Setup Guide (Step by Step)

### Step 1 — Create the PostgreSQL Database

Open **pgAdmin** or **psql** and run:

```sql
CREATE DATABASE datavault;
```

---

### Step 2 — Configure the Backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in your PostgreSQL credentials:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=datavault
DB_USER=postgres
DB_PASSWORD=your_actual_password_here

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173
```

---

### Step 3 — Install Backend Dependencies

```bash
cd backend
npm install
```

---

### Step 4 — Run Database Migrations & Seed

```bash
# Creates tables: users, folders, datasets
npm run db:migrate

# Seeds default user: staff@prulifeuk.com / staff123
npm run db:seed
```

---

### Step 5 — Start the Backend

```bash
npm run dev
```

You should see:
```
🚀 DataVault backend running on http://localhost:5000
✅ Connected to PostgreSQL
```

---

### Step 6 — Configure the Frontend

Open a **new terminal**:

```bash
cd frontend
cp .env.example .env
```

The default `VITE_API_URL=http://localhost:5000/api` should work as-is.

---

### Step 7 — Install Frontend Dependencies

```bash
cd frontend
npm install
```

---

### Step 8 — Start the Frontend

```bash
npm run dev
```

Open your browser at **http://localhost:5173**

---

## 🔑 Default Login

| Field | Value |
|-------|-------|
| Email | `staff@prulifeuk.com` |
| Password | `staff123` |

---

## 📊 Supported File Formats

| Format | Extension |
|--------|-----------|
| Excel  | `.xlsx`, `.xls` |
| CSV    | `.csv` |

**Auto-detection features:**
- Skips title row if Row 1 looks like a title (e.g. "July 2025 Investment Records")
- Detects column types: Numeric, Percent, Text, Date, Category
- Auto-selects label column from columns containing: `name`, `agent`, `investor`, `branch`, etc.
- Strips ₱, $, commas from numeric values automatically

---

## 🎨 Chart Types

| Type | Best For |
|------|----------|
| Bar | Comparisons |
| Line | Trends over time |
| Pie | Share/proportion |
| Doughnut | Breakdown with total |
| Radar | Multi-axis comparison |
| Polar Area | Area-based proportions |
| Scatter | Correlation |
| Bubble | 3-variable data |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signin` | Sign in |
| POST | `/api/auth/forgot-password` | Send reset code |
| POST | `/api/auth/reset-password` | Reset password |
| GET  | `/api/auth/profile` | Get current user |
| PUT  | `/api/auth/profile` | Update profile |

### Datasets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/datasets` | List all (active) |
| POST   | `/api/datasets` | Create new |
| PATCH  | `/api/datasets/:id` | Update chart type, color, folder |
| DELETE | `/api/datasets/:id` | Soft delete → trash |
| GET    | `/api/datasets/trash` | List trash |
| POST   | `/api/datasets/trash/:id/restore` | Restore |
| DELETE | `/api/datasets/trash/:id` | Permanent delete |
| DELETE | `/api/datasets/trash` | Empty trash |

### Folders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/folders` | List folders |
| POST   | `/api/folders` | Create folder |
| DELETE | `/api/folders/:id` | Delete folder |

---

## 🔧 Common Issues

**PostgreSQL connection refused**
- Make sure PostgreSQL service is running
- Check `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` in `backend/.env`

**"relation does not exist" error**
- Run `npm run db:migrate` first

**Frontend can't reach backend**
- Make sure backend is running on port 5000
- Check `VITE_API_URL` in `frontend/.env`
- The Vite proxy in `vite.config.ts` forwards `/api` → `http://localhost:5000`

**TypeScript errors**
- Run `npm install` again in the failing folder
- Make sure Node.js v18+ is installed: `node --version`

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Charts | Chart.js 4, react-chartjs-2 |
| HTTP Client | Axios |
| File Parsing | SheetJS (xlsx) |
| Backend | Node.js, Express 4, TypeScript |
| Database | PostgreSQL 14+ |
| Auth | JWT (jsonwebtoken), bcryptjs |
| ORM | Raw SQL via `pg` pool |

---

## 🔒 Security Notes

- Passwords are hashed with bcrypt (10 rounds)
- JWT tokens expire in 7 days
- All dataset routes require a valid JWT token
- `JWT_SECRET` must be changed before any production use

