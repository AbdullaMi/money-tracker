import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/investments
export const getInvestments = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);

    const { data: investments, error } = await supabase
      .from('investments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }

    const list = investments || [];
    const totalInvested    = list.reduce((s, i) => s + Number(i.invested_amount), 0);
    const totalCurrentValue= list.reduce((s, i) => s + Number(i.current_value), 0);
    const totalGainLoss    = totalCurrentValue - totalInvested;
    const gainLossPct      = totalInvested > 0 ? (totalGainLoss / totalInvested) * 100 : 0;

    res.json({
      success: true,
      data: {
        investments: list,
        summary: { totalInvested, totalCurrentValue, totalGainLoss, gainLossPct },
      },
    });
  } catch (err) {
    console.error('GetInvestments error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/investments
export const createInvestment = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { name, type, invested_amount, current_value, start_date, notes } = req.body;

    if (!name || !type || invested_amount === undefined) {
      res.status(400).json({ success: false, error: 'Name, type and invested_amount are required' });
      return;
    }

    const { data, error } = await supabase
      .from('investments')
      .insert({
        user_id: req.user!.id,
        name, type,
        invested_amount: parseFloat(invested_amount),
        current_value: parseFloat(current_value || invested_amount),
        start_date: start_date || null,
        notes: notes || null,
        last_updated: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('CreateInvestment error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// PUT /api/investments/:id
export const updateInvestment = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { name, type, invested_amount, current_value, start_date, notes } = req.body;

    const updateData: Record<string, unknown> = { last_updated: new Date().toISOString() };
    if (name !== undefined)            updateData.name = name;
    if (type !== undefined)            updateData.type = type;
    if (invested_amount !== undefined) updateData.invested_amount = parseFloat(invested_amount);
    if (current_value !== undefined)   updateData.current_value   = parseFloat(current_value);
    if (start_date !== undefined)      updateData.start_date      = start_date;
    if (notes !== undefined)           updateData.notes           = notes;

    const { data, error } = await supabase
      .from('investments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, data });
  } catch (err) {
    console.error('UpdateInvestment error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/investments/:id
export const deleteInvestment = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;
    const { error } = await supabase.from('investments').delete().eq('id', id);
    if (error) { res.status(400).json({ success: false, error: error.message }); return; }
    res.json({ success: true, message: 'Investment deleted' });
  } catch (err) {
    console.error('DeleteInvestment error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
