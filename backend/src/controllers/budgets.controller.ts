import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/budgets?month=4&year=2025
export const getBudget = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const now = new Date();
    const month = parseInt(String(req.query.month || now.getMonth() + 1), 10);
    const year = parseInt(String(req.query.year || now.getFullYear()), 10);

    const { data: budget, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    // Calculate current spending
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    // Spending calculation is now global, ignoring account_id filter
    let query = supabase
      .from('transactions')
      .select('amount, type')
      .eq('type', 'expense')
      .gte('date', startDate)
      .lte('date', endDate);

    const { data: transactions } = await query;

    const spent = (transactions || []).reduce((s: number, t: { amount: number }) => s + Number(t.amount), 0);

    res.json({
      success: true,
      data: {
        budget,
        spent,
        remaining: budget ? budget.limit_amount - spent : null,
        percentage: budget ? Math.min((spent / budget.limit_amount) * 100, 100) : null,
        exceeded: budget ? spent > budget.limit_amount : false,
      },
    });
  } catch (err) {
    console.error('GetBudget error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/budgets (create or update)
export const setBudget = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { month, year, limit_amount } = req.body;

    if (!month || !year || !limit_amount) {
      res.status(400).json({ success: false, error: 'Month, year, and limit_amount are required' });
      return;
    }

    const { data, error } = await supabase
      .from('budgets')
      .upsert(
        {
          user_id: req.user!.id,
          month: parseInt(month, 10),
          year: parseInt(year, 10),
          limit_amount: parseFloat(limit_amount),
        },
        { onConflict: 'user_id,month,year' }
      )
      .select()
      .single();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, data, message: 'Budget set successfully' });
  } catch (err) {
    console.error('SetBudget error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/budgets/:id
export const deleteBudget = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;

    const { error } = await supabase.from('budgets').delete().eq('id', id);

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) {
    console.error('DeleteBudget error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
