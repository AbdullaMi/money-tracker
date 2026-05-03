export interface AuthUser {
  id: string;
  email: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  supabaseToken: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category_id: string | null;
  account_id: string | null;
  to_account_id: string | null;
  note: string | null;
  date: string;
  created_at: string;
  updated_at: string;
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

export interface Budget {
  id: string;
  user_id: string;
  month: number;
  year: number;
  limit_amount: number;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface TransactionFilters extends PaginationQuery {
  type?: 'income' | 'expense' | 'transfer';
  category_id?: string;
  date?: string;
  search?: string;
}

// Extend Express Request to carry authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      supabaseToken?: string;
    }
  }
}
