-- ============================================================
-- MONEY TRACKER — SCHEMA V3 (Transactions -> Accounts)
-- Run this in the Supabase SQL Editor
-- ============================================================

ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON public.transactions(account_id);
