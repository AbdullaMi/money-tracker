import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/networth  — aggregated net worth summary
export const getNetWorth = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const userId = req.user!.id;

    // 1. Accounts
    const { data: accounts } = await supabase.from('accounts').select('*').eq('user_id', userId);
    const accountsWithBalance = await Promise.all(
      (accounts || []).map(async (acc) => {
        const { data: txns } = await supabase
          .from('transactions')
          .select('amount, type')
          .eq('account_id', acc.id);
        const income  = (txns || []).filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const expense = (txns || []).filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        return { ...acc, balance: Number(acc.initial_balance) + income - expense };
      })
    );
    const totalAccountBalance = accountsWithBalance.reduce((s, a) => s + a.balance, 0);

    // 2. Investments (current value)
    const { data: investments } = await supabase.from('investments').select('*').eq('user_id', userId);
    const totalInvestmentValue = (investments || []).reduce((s, i) => s + Number(i.current_value), 0);
    const totalInvested        = (investments || []).reduce((s, i) => s + Number(i.invested_amount), 0);

    // 3. Manual assets
    const { data: assets } = await supabase.from('net_worth_assets').select('*').eq('user_id', userId);
    const totalAssets = (assets || []).reduce((s, a) => s + Number(a.value), 0);

    const totalNetWorth = totalAccountBalance + totalInvestmentValue + totalAssets;

    res.json({
      success: true,
      data: {
        totalNetWorth,
        accounts: { items: accountsWithBalance, total: totalAccountBalance },
        investments: { items: investments || [], total: totalInvestmentValue, totalInvested },
        assets: { items: assets || [], total: totalAssets },
      },
    });
  } catch (err) {
    console.error('GetNetWorth error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/networth/assets
export const getAssets = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { data, error } = await supabase
      .from('net_worth_assets')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, data });
  } catch (err) {
    console.error('GetAssets error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/networth/assets
export const createAsset = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { name, category, value, notes } = req.body;
    if (!name || !category || value === undefined) {
      res.status(400).json({ success: false, error: 'Name, category and value are required' });
      return;
    }
    const { data, error } = await supabase
      .from('net_worth_assets')
      .insert({ user_id: req.user!.id, name, category, value: parseFloat(value), notes: notes || null })
      .select()
      .single();
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('CreateAsset error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// PUT /api/networth/assets/:id
export const updateAsset = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { name, category, value, notes } = req.body;
    const { data, error } = await supabase
      .from('net_worth_assets')
      .update({ name, category, value: parseFloat(value), notes })
      .eq('id', id)
      .select()
      .single();
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, data });
  } catch (err) {
    console.error('UpdateAsset error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/networth/assets/:id
export const deleteAsset = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { error } = await supabase.from('net_worth_assets').delete().eq('id', id);
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, message: 'Asset deleted' });
  } catch (err) {
    console.error('DeleteAsset error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
