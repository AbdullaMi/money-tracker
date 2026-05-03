import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/reports/monthly?month=4&year=2025
export const getMonthlyReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const now = new Date();
    const month = parseInt(String(req.query.month || now.getMonth() + 1), 10);
    const year = parseInt(String(req.query.year || now.getFullYear()), 10);

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    // Use string-based end date to avoid UTC timezone shift (e.g. IST +5:30)
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    let query = supabase
      .from('transactions')
      .select(`*, categories (id, name, type, icon, color)`)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    if (req.query.account_id) {
      query = query.eq('account_id', req.query.account_id);
    }

    const { data: transactions, error } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum: number, t: { amount: number }) => sum + Number(t.amount), 0);

    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum: number, t: { amount: number }) => sum + Number(t.amount), 0);

    // Category breakdown
    interface CategoryBreakdownItem {
      category_id: string | null;
      categories: { name: string; icon: string; color: string } | null;
      type: string;
      amount: number;
    }
    const categoryBreakdown = (transactions as CategoryBreakdownItem[]).reduce(
      (acc: Record<string, { name: string; icon: string; color: string; total: number; type: string }>, t) => {
        const catId = t.category_id || 'uncategorized';
        if (!acc[catId]) {
          acc[catId] = {
            name: t.categories?.name || 'Uncategorized',
            icon: t.categories?.icon || '📦',
            color: t.categories?.color || '#6b7280',
            total: 0,
            type: t.type,
          };
        }
        acc[catId].total += Number(t.amount);
        return acc;
      },
      {}
    );

    // TOTAL BALANCE calculation for the end of the period
    let totalBalance = 0;
    try {
      const { data: accounts, error: accError } = await supabase.from('accounts')
        .select('id, initial_balance');

      if (!accError && accounts) {
        const targetAccounts = req.query.account_id 
          ? accounts.filter(a => a.id === req.query.account_id)
          : accounts;

        // Fetch ALL transactions once to avoid multiple DB calls in loop
        const { data: allTxns } = await supabase.from('transactions')
          .select('amount, type, account_id, to_account_id, date')
          .lte('date', endDate);

        for (const acc of targetAccounts) {
          let accNet = 0;
          const relevantTxns = (allTxns || []).filter(t => t.account_id === acc.id || t.to_account_id === acc.id);
          
          for (const t of relevantTxns) {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income' && t.account_id === acc.id) accNet += amt;
            else if (t.type === 'expense' && t.account_id === acc.id) accNet -= amt;
            else if (t.type === 'transfer') {
              if (t.account_id === acc.id) accNet -= amt;
              if (t.to_account_id === acc.id) accNet += amt;
            }
          }
          totalBalance += ((Number(acc.initial_balance) || 0) + accNet);
        }
      }
    } catch (e) {
      console.error('Monthly balance calc error:', e);
    }

    res.json({
      success: true,
      data: {
        period: { month, year, startDate, endDate },
        summary: { income, expenses, balance: totalBalance },
        categoryBreakdown: Object.values(categoryBreakdown),
        transactions,
      },
    });
  } catch (err) {
    console.error('MonthlyReport error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/reports/yearly?year=2025
export const getYearlyReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const year = parseInt(String(req.query.year || new Date().getFullYear()), 10);

    let query = supabase
      .from('transactions')
      .select('amount, type, date, category_id, categories(name, icon, color)')
      .gte('date', `${year}-01-01`)
      .lte('date', `${year}-12-31`);

    if (req.query.account_id) {
      query = query.eq('account_id', req.query.account_id);
    }

    const { data: transactions, error } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    // Build monthly breakdown
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expenses: 0,
    }));

    interface Transaction {
      type: string;
      amount: number;
      date: string;
    }

    (transactions as Transaction[]).forEach((t) => {
      // Parse date string directly to avoid UTC timezone shift (e.g. IST +5:30)
      const m = parseInt(t.date.substring(5, 7), 10) - 1; // 0-indexed month from 'YYYY-MM-DD'
      if (t.type === 'income') monthlyData[m].income += Number(t.amount);
      else monthlyData[m].expenses += Number(t.amount);
    });

    const totalIncome = monthlyData.reduce((s, m) => s + m.income, 0);
    const totalExpenses = monthlyData.reduce((s, m) => s + m.expenses, 0);

    // TOTAL BALANCE calculation for the end of the year
    let totalBalance = 0;
    try {
      const { data: accounts, error: accError } = await supabase.from('accounts')
        .select('id, initial_balance');

      if (!accError && accounts) {
        const targetAccounts = req.query.account_id 
          ? accounts.filter(a => a.id === req.query.account_id)
          : accounts;

        const endDateYear = `${year}-12-31`;

        const { data: allTxns } = await supabase.from('transactions')
          .select('amount, type, account_id, to_account_id, date')
          .lte('date', endDateYear);

        for (const acc of targetAccounts) {
          let accNet = 0;
          const relevantTxns = (allTxns || []).filter(t => t.account_id === acc.id || t.to_account_id === acc.id);
          
          for (const t of relevantTxns) {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income' && t.account_id === acc.id) accNet += amt;
            else if (t.type === 'expense' && t.account_id === acc.id) accNet -= amt;
            else if (t.type === 'transfer') {
              if (t.account_id === acc.id) accNet -= amt;
              if (t.to_account_id === acc.id) accNet += amt;
            }
          }
          totalBalance += ((Number(acc.initial_balance) || 0) + accNet);
        }
      }
    } catch (e) {
      console.error('Yearly balance calc error:', e);
    }

    res.json({
      success: true,
      data: {
        year,
        summary: { totalIncome, totalExpenses, balance: totalBalance },
        monthlyBreakdown: monthlyData,
      },
    });
  } catch (err) {
    console.error('YearlyReport error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/reports/summary (dashboard summary)
export const getDashboardSummary = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;


    let query = supabase
      .from('transactions')
      .select('amount, type')
      .gte('date', startDate)
      .lte('date', endDate);

    if (req.query.account_id) {
      query = query.eq('account_id', req.query.account_id);
    }

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    interface TxItem { type: string; amount: number; }
    const income = (data as TxItem[]).filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expenses = (data as TxItem[]).filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

    // TOTAL BALANCE calculation
    let totalBalance = 0;
    const { data: accounts, error: accError } = await supabase.from('accounts')
      .select('id, initial_balance')
      .filter('id', req.query.account_id ? 'eq' : 'neq', req.query.account_id || '00000000-0000-0000-0000-000000000000'); // Hacky way to filter or not

    if (accError) {
      res.status(400).json({ success: false, error: accError.message });
      return;
    }

    const targetAccounts = req.query.account_id 
      ? (accounts || []).filter(a => a.id === req.query.account_id)
      : (accounts || []);

    for (const acc of targetAccounts) {
      // Get all transactions where this account is either source or destination
      const { data: txns } = await supabase.from('transactions')
        .select('amount, type, account_id, to_account_id')
        .or(`account_id.eq.${acc.id},to_account_id.eq.${acc.id}`);

      let accNet = 0;
      for (const t of (txns || [])) {
        const amt = Number(t.amount);
        if (t.type === 'income' && t.account_id === acc.id) accNet += amt;
        else if (t.type === 'expense' && t.account_id === acc.id) accNet -= amt;
        else if (t.type === 'transfer') {
          if (t.account_id === acc.id) accNet -= amt; // Outgoing
          if (t.to_account_id === acc.id) accNet += amt; // Incoming
        }
      }
      totalBalance += (Number(acc.initial_balance) + accNet);
    }

    res.json({
      success: true,
      data: {
        month, year,
        income,
        expenses,
        balance: totalBalance,
        monthlyNet: income - expenses,
      },
    });
  } catch (err) {
    console.error('DashboardSummary error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
