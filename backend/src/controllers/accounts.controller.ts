import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/accounts
export const getAccounts = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);

    const { data: accounts, error } = await supabase
      .from('accounts')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }

    // For each account compute balance: initial_balance + income - expenses from linked transactions
    const accountsWithBalance = await Promise.all(
      (accounts || []).map(async (acc) => {
        const { data: txns } = await supabase
          .from('transactions')
          .select('amount, type')
          .eq('account_id', acc.id);

        const income  = (txns || []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const expense = (txns || []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        const balance = Number(acc.initial_balance) + income - expense;

        return { ...acc, balance };
      })
    );

    res.json({ success: true, data: accountsWithBalance });
  } catch (err) {
    console.error('GetAccounts error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/accounts
export const createAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { name, type, icon, color, initial_balance } = req.body;

    if (!name || !type) {
      res.status(400).json({ success: false, error: 'Name and type are required' });
      return;
    }

    const { data, error } = await supabase
      .from('accounts')
      .insert({ user_id: req.user!.id, name, type, icon: icon || '🏦', color: color || '#f5c518', initial_balance: initial_balance || 0 })
      .select()
      .single();

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('CreateAccount error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// PUT /api/accounts/:id
export const updateAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { name, type, icon, color, initial_balance } = req.body;

    const { data, error } = await supabase
      .from('accounts')
      .update({ name, type, icon, color, initial_balance })
      .eq('id', id)
      .select()
      .single();

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, data });
  } catch (err) {
    console.error('UpdateAccount error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/accounts/:id
export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { error } = await supabase.from('accounts').delete().eq('id', id);
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, message: 'Account deleted' });
  } catch (err) {
    console.error('DeleteAccount error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
