-- ============================================================
-- MONEY TRACKER — SUPABASE SCHEMA
-- Run this in the Supabase SQL Editor
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. EXTENSIONS
-- ──────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ──────────────────────────────────────────────────────────
-- 2. PROFILES (extends Supabase auth.users)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ──────────────────────────────────────────────────────────
-- 3. CATEGORIES
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.categories (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- NULL = default/system category
  name       TEXT NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon       TEXT DEFAULT '💰',
  color      TEXT DEFAULT '#6366f1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ──────────────────────────────────────────────────────────
-- 4. TRANSACTIONS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.transactions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  type        TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  note        TEXT,
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS transactions_updated_at ON public.transactions;
CREATE TRIGGER transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ──────────────────────────────────────────────────────────
-- 5. BUDGETS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.budgets (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month        INT NOT NULL CHECK (month BETWEEN 1 AND 12),
  year         INT NOT NULL CHECK (year >= 2000),
  limit_amount NUMERIC(12, 2) NOT NULL CHECK (limit_amount > 0),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, month, year)
);

DROP TRIGGER IF EXISTS budgets_updated_at ON public.budgets;
CREATE TRIGGER budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ──────────────────────────────────────────────────────────
-- 6. ROW LEVEL SECURITY
-- ──────────────────────────────────────────────────────────

-- PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- CATEGORIES (users see their own + system defaults where user_id is null)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view categories" ON public.categories;
CREATE POLICY "Users can view categories"
  ON public.categories FOR SELECT
  USING (user_id IS NULL OR user_id = auth.uid());
DROP POLICY IF EXISTS "Users can manage own categories" ON public.categories;
CREATE POLICY "Users can manage own categories"
  ON public.categories FOR ALL
  USING (user_id = auth.uid());

-- TRANSACTIONS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own transactions" ON public.transactions;
CREATE POLICY "Users can manage own transactions"
  ON public.transactions FOR ALL
  USING (user_id = auth.uid());

-- BUDGETS
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own budgets" ON public.budgets;
CREATE POLICY "Users can manage own budgets"
  ON public.budgets FOR ALL
  USING (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- 7. INDEXES
-- ──────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON public.transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user_month_year ON public.budgets(user_id, month, year);

-- ──────────────────────────────────────────────────────────
-- 8. SEED DEFAULT CATEGORIES (system-wide, user_id = NULL)
-- ──────────────────────────────────────────────────────────
INSERT INTO public.categories (id, user_id, name, type, icon, color) VALUES
  ('a1000000-0000-0000-0000-000000000001', NULL, 'Salary',     'income',  '💼', '#10b981'),
  ('a1000000-0000-0000-0000-000000000002', NULL, 'Freelance',  'income',  '💻', '#06b6d4'),
  ('a1000000-0000-0000-0000-000000000003', NULL, 'Investment', 'income',  '📈', '#8b5cf6'),
  ('a1000000-0000-0000-0000-000000000004', NULL, 'Gift',       'income',  '🎁', '#f59e0b'),
  ('a1000000-0000-0000-0000-000000000005', NULL, 'Other Income','income', '💰', '#6366f1'),
  ('a1000000-0000-0000-0000-000000000006', NULL, 'Food',       'expense', '🍔', '#ef4444'),
  ('a1000000-0000-0000-0000-000000000007', NULL, 'Rent',       'expense', '🏠', '#f97316'),
  ('a1000000-0000-0000-0000-000000000008', NULL, 'Travel',     'expense', '✈️', '#3b82f6'),
  ('a1000000-0000-0000-0000-000000000009', NULL, 'Shopping',   'expense', '🛍️', '#ec4899'),
  ('a1000000-0000-0000-0000-000000000010', NULL, 'Health',     'expense', '💊', '#14b8a6'),
  ('a1000000-0000-0000-0000-000000000011', NULL, 'Education',  'expense', '📚', '#8b5cf6'),
  ('a1000000-0000-0000-0000-000000000012', NULL, 'Bills',      'expense', '⚡', '#f59e0b'),
  ('a1000000-0000-0000-0000-000000000013', NULL, 'Entertainment','expense','🎬', '#6366f1'),
  ('a1000000-0000-0000-0000-000000000014', NULL, 'Other',      'expense', '📦', '#6b7280')
ON CONFLICT (id) DO NOTHING;
