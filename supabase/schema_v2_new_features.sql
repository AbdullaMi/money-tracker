-- ============================================================
-- MONEY TRACKER — SCHEMA V2 ADDITIONS
-- Run this in the Supabase SQL Editor (after the original schema)
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. ACCOUNTS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.accounts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('bank','cash','wallet','credit_card','savings','other')),
  icon            TEXT DEFAULT '🏦',
  color           TEXT DEFAULT '#f5c518',
  initial_balance NUMERIC(14, 2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS accounts_updated_at ON public.accounts;
CREATE TRIGGER accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own accounts" ON public.accounts;
CREATE POLICY "Users can manage own accounts"
  ON public.accounts FOR ALL
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON public.accounts(user_id);

-- ──────────────────────────────────────────────────────────
-- 2. INVESTMENTS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.investments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('stocks','mutual_fund','sip','fd','ppf','nps','crypto','gold','bonds','real_estate','other')),
  invested_amount NUMERIC(14, 2) NOT NULL CHECK (invested_amount >= 0),
  current_value   NUMERIC(14, 2) NOT NULL DEFAULT 0,
  start_date      DATE,
  notes           TEXT,
  last_updated    TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS investments_updated_at ON public.investments;
CREATE TRIGGER investments_updated_at
  BEFORE UPDATE ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own investments" ON public.investments;
CREATE POLICY "Users can manage own investments"
  ON public.investments FOR ALL
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_investments_user_id ON public.investments(user_id);

-- ──────────────────────────────────────────────────────────
-- 3. NET WORTH ASSETS (manual entries: property, jewelry, etc.)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.net_worth_assets (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('property','vehicle','jewelry','fd','demat','ppf','provident_fund','insurance','other')),
  value      NUMERIC(14, 2) NOT NULL CHECK (value >= 0),
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS net_worth_assets_updated_at ON public.net_worth_assets;
CREATE TRIGGER net_worth_assets_updated_at
  BEFORE UPDATE ON public.net_worth_assets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.net_worth_assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own net worth assets" ON public.net_worth_assets;
CREATE POLICY "Users can manage own net worth assets"
  ON public.net_worth_assets FOR ALL
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_net_worth_assets_user_id ON public.net_worth_assets(user_id);

-- ──────────────────────────────────────────────────────────
-- 4. ADD account_id to transactions (optional FK)
-- ──────────────────────────────────────────────────────────
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS to_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account_id ON public.transactions(to_account_id);

-- Update check constraint for type (if possible, else just keep in mind)
-- In production/Supabase UI, you'd drop and recreate the constraint:
-- ALTER TABLE public.transactions DROP CONSTRAINT transactions_type_check;
-- ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check CHECK (type IN ('income', 'expense', 'transfer'));
