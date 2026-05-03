# 💰 Money Tracker — Full-Stack Web Application

A production-ready personal finance tracker built with Angular 18, Express.js, and Supabase.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 18 (standalone) + Angular Material |
| Charts | Chart.js + ng2-charts |
| Backend | Node.js + Express.js (TypeScript) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth + JWT |

---

## 📋 Prerequisites

- Node.js v20+ (v20.18+ works)
- npm v8+
- A [Supabase](https://supabase.com) account (free tier is fine)

---

## 🗄️ Step 1 — Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready
3. Open the **SQL Editor** (left sidebar)
4. Paste the entire contents of `supabase/schema.sql` and click **Run**
5. Go to **Project Settings → API** and note:
   - `Project URL` → your `SUPABASE_URL`
   - `anon` key → your `SUPABASE_ANON_KEY`
   - `service_role` key → your `SUPABASE_SERVICE_ROLE_KEY`

---

## ⚙️ Step 2 — Configure Backend

```bash
cd backend

# Copy env file
copy .env.example .env
```

Edit `.env` with your Supabase credentials:

```env
PORT=3000
NODE_ENV=development
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
JWT_SECRET=change-this-to-a-long-random-string
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:4200
```

Install dependencies and start:

```bash
npm install
npm run dev
```

Backend will run at **http://localhost:3000**. Test it: `http://localhost:3000/health`

---

## 🅰️ Step 3 — Configure Frontend

```bash
cd frontend
```

The environment is already configured to point to `http://localhost:3000/api` in development.

If you change the backend port, update:
`src/environments/environment.development.ts`

Install and run:

```bash
npm install
npm run start
```

Frontend runs at **http://localhost:4200**

---

## 🚀 Running Both Together

Open two terminal windows:

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run start
```

---

## 📁 Project Structure

```
money-tracker/
├── supabase/
│   └── schema.sql              ← Run this in Supabase SQL Editor
├── backend/
│   ├── src/
│   │   ├── controllers/        ← Business logic
│   │   ├── routes/             ← API routes
│   │   ├── middleware/         ← JWT auth, error handling
│   │   ├── services/           ← Supabase client
│   │   ├── types/              ← TypeScript interfaces
│   │   └── app.ts              ← Express entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    └── src/
        ├── app/
        │   ├── core/
        │   │   ├── guards/     ← Auth + guest guards
        │   │   ├── interceptors/ ← JWT interceptor
        │   │   ├── models/     ← TypeScript interfaces
        │   │   └── services/   ← All API services
        │   ├── features/
        │   │   ├── auth/       ← Login + Register
        │   │   ├── dashboard/  ← Summary + charts
        │   │   ├── transactions/ ← CRUD + filter + CSV
        │   │   ├── categories/ ← Manage categories
        │   │   ├── reports/    ← Pie + bar charts
        │   │   └── budget/     ← Budget tracking
        │   └── shared/
        │       ├── components/ ← Sidebar, topbar, stat-card, forms
        │       └── pipes/      ← Currency format pipe
        └── environments/       ← API URL config
```

---

## ✨ Features

| Feature | Status |
|---------|--------|
| JWT Authentication | ✅ |
| Register / Login | ✅ |
| Dashboard with charts | ✅ |
| Transaction CRUD | ✅ |
| Filter + Search + Pagination | ✅ |
| CSV Export | ✅ |
| Categories (system + custom) | ✅ |
| Monthly + Yearly Reports | ✅ |
| Pie chart (category spending) | ✅ |
| Bar chart (monthly trend) | ✅ |
| Budget tracking | ✅ |
| Budget progress bar + alerts | ✅ |
| Dark mode toggle | ✅ |
| Toast notifications | ✅ |
| Responsive design (mobile) | ✅ |
| Row Level Security (RLS) | ✅ |

---

## 🔐 Security

- **RLS enabled** on all Supabase tables — users only access their own data
- **Service role key** only used in backend — never exposed to frontend
- **JWT interceptor** auto-attaches tokens to all API requests
- **Rate limiting** on Express (200 req/15min, 10 auth req/15min)
- **Helmet.js** for HTTP security headers
- **CORS** restricted to Angular origin only

---

## 🛠️ API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login user |
| GET | `/api/auth/me` | Yes | Get current user |
| GET | `/api/transactions` | Yes | List with filters/pagination |
| POST | `/api/transactions` | Yes | Create transaction |
| PUT | `/api/transactions/:id` | Yes | Update transaction |
| DELETE | `/api/transactions/:id` | Yes | Delete transaction |
| GET | `/api/categories` | Yes | List categories |
| POST | `/api/categories` | Yes | Create custom category |
| DELETE | `/api/categories/:id` | Yes | Delete custom category |
| GET | `/api/reports/monthly` | Yes | Monthly summary |
| GET | `/api/reports/yearly` | Yes | Yearly summary |
| GET | `/api/reports/summary` | Yes | Dashboard summary |
| GET | `/api/budgets` | Yes | Get budget status |
| POST | `/api/budgets` | Yes | Set budget |
| DELETE | `/api/budgets/:id` | Yes | Remove budget |
