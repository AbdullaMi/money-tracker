export interface User {
  id: string;
  email: string;
  full_name: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number | string;
  type: 'income' | 'expense' | 'transfer';
  category_id?: string;
  categories?: Category;
  account_id?: string;
  to_account_id?: string;
  accounts?: Account;
  note: string | null;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionPayload {
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category_id?: string;
  account_id?: string;
  to_account_id?: string;
  note?: string;
  date: string;
}

export interface TransactionFilters {
  page?: number;
  limit?: number;
  type?: 'income' | 'expense' | 'transfer' | '';
  category_id?: string;
  account_id?: string;
  to_account_id?: string;
  note?: string;
  date?: string;
  search?: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Budget {
  id: string;
  user_id: string;
  month: number;
  year: number;
  limit_amount: number;
  created_at: string;
  updated_at: string;
}

export interface BudgetStatus {
  budget: Budget | null;
  spent: number;
  remaining: number | null;
  percentage: number | null;
  exceeded: boolean;
}

export interface MonthlySummary {
  period: { month: number; year: number; startDate: string; endDate: string };
  summary: { income: number; expenses: number; balance: number };
  categoryBreakdown: CategoryBreakdown[];
  transactions: Transaction[];
}

export interface CategoryBreakdown {
  name: string;
  icon: string;
  color: string;
  total: number;
  type: string;
}

export interface YearlySummary {
  year: number;
  summary: { totalIncome: number; totalExpenses: number; balance: number };
  monthlyBreakdown: MonthlyBreakdown[];
}

export interface MonthlyBreakdown {
  month: number;
  income: number;
  expenses: number;
}

export interface DashboardSummary {
  month: number;
  year: number;
  income: number;
  expenses: number;
  balance: number;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: Pagination;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: 'bank' | 'cash' | 'wallet' | 'credit_card' | 'savings' | 'other';
  icon: string;
  color: string;
  initial_balance: number;
  balance?: number; // Computed balance
  created_at: string;
  updated_at: string;
}

export interface Investment {
  id: string;
  user_id: string;
  name: string;
  type: 'stocks' | 'mutual_fund' | 'sip' | 'fd' | 'ppf' | 'nps' | 'crypto' | 'gold' | 'bonds' | 'real_estate' | 'other';
  invested_amount: number;
  current_value: number;
  start_date: string | null;
  notes: string | null;
  last_updated: string;
  created_at: string;
  updated_at: string;
}

export interface NetWorthAsset {
  id: string;
  user_id: string;
  name: string;
  category: 'property' | 'vehicle' | 'jewelry' | 'fd' | 'demat' | 'ppf' | 'provident_fund' | 'insurance' | 'other';
  value: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NetWorthSummary {
  totalNetWorth: number;
  accounts: { items: Account[]; total: number };
  investments: { items: Investment[]; total: number; totalInvested: number };
  assets: { items: NetWorthAsset[]; total: number };
}
