import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';
import { TransactionFilters } from '../types';

// GET /api/transactions
export const getTransactions = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const {
      page = 1,
      limit = 10,
      type,
      category_id,
      account_id,
      date,
      search,
    } = req.query as TransactionFilters & { [key: string]: string };

    const pageNum = parseInt(String(page), 10);
    const limitNum = parseInt(String(limit), 10);
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    let query = supabase
      .from('transactions')
      .select(`
        *,
        categories (id, name, type, icon, color),
        accounts (id, name, type, icon, color)
      `, { count: 'exact' })
      .order('date', { ascending: false })
      .range(from, to);

    if (type) query = query.eq('type', type);
    if (category_id) query = query.eq('category_id', category_id);
    if (account_id) query = query.eq('account_id', account_id);
    if (date) query = query.eq('date', date);           // exact day match
    if (search) query = query.ilike('note', `%${search}%`);

    const { data, error, count } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({
      success: true,
      data,
      pagination: {
        total: count || 0,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (err) {
    console.error('GetTransactions error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/transactions/recent
export const getRecentTransactions = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    let query = supabase
      .from('transactions')
      .select(`*, categories (id, name, type, icon, color), accounts (id, name, type, icon, color)`)
      .order('date', { ascending: false })
      .limit(5);

    if (req.query.account_id) {
      query = query.eq('account_id', req.query.account_id);
    }

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('GetRecentTransactions error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/transactions
export const createTransaction = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { amount, type, category_id, account_id, note, date } = req.body;

    if (!amount || !type || !date) {
      res.status(400).json({ success: false, error: 'Amount, type, and date are required' });
      return;
    }

    if (!['income', 'expense', 'transfer'].includes(type)) {
      res.status(400).json({ success: false, error: 'Type must be income, expense, or transfer' });
      return;
    }

    if (type === 'transfer' && (!account_id || !req.body.to_account_id)) {
      res.status(400).json({ success: false, error: 'Source and destination accounts are required for transfers' });
      return;
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user!.id,
        amount: parseFloat(amount),
        type,
        category_id: category_id || null,
        account_id: account_id || null,
        to_account_id: req.body.to_account_id || null,
        note: note || null,
        date,
      })
      .select(`*, categories (id, name, type, icon, color), accounts (id, name, type, icon, color)`)
      .single();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.status(201).json({ success: true, data, message: 'Transaction created' });
  } catch (err) {
    console.error('CreateTransaction error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// PUT /api/transactions/:id
export const updateTransaction = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { amount, type, category_id, account_id, note, date } = req.body;

    const updateData: Record<string, unknown> = {};
    if (amount !== undefined) updateData.amount = parseFloat(amount);
    if (type !== undefined) updateData.type = type;
    if (category_id !== undefined) updateData.category_id = category_id;
    if (account_id !== undefined) updateData.account_id = account_id;
    if (req.body.to_account_id !== undefined) updateData.to_account_id = req.body.to_account_id;
    if (note !== undefined) updateData.note = note;
    if (date !== undefined) updateData.date = date;

    const { data, error } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .select(`*, categories (id, name, type, icon, color), accounts (id, name, type, icon, color)`)
      .single();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    if (!data) {
      res.status(404).json({ success: false, error: 'Transaction not found' });
      return;
    }

    res.json({ success: true, data, message: 'Transaction updated' });
  } catch (err) {
    console.error('UpdateTransaction error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/transactions/:id
export const deleteTransaction = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    console.error('DeleteTransaction error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
