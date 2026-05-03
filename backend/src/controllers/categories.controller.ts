import { Request, Response } from 'express';
import { getAuthenticatedClient } from '../services/supabase.service';

// GET /api/categories
export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { type } = req.query;

    let query = supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (type) query = query.eq('type', type);

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('GetCategories error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/categories
export const createCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { name, type, icon, color } = req.body;

    if (!name || !type) {
      res.status(400).json({ success: false, error: 'Name and type are required' });
      return;
    }

    if (!['income', 'expense'].includes(type)) {
      res.status(400).json({ success: false, error: 'Type must be income or expense' });
      return;
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: req.user!.id,
        name,
        type,
        icon: icon || '📦',
        color: color || '#6366f1',
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.status(201).json({ success: true, data, message: 'Category created' });
  } catch (err) {
    console.error('CreateCategory error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// DELETE /api/categories/:id
export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getAuthenticatedClient(req.supabaseToken!);
    const { id } = req.params;

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .not('user_id', 'is', null); // Prevent deleting system categories

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    console.error('DeleteCategory error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
