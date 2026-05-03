import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../services/supabase.service';
import { ApiResponse } from '../types';

const signToken = (userId: string, email: string, supabaseToken: string): string => {
  return jwt.sign(
    { userId, email, supabaseToken },
    process.env.JWT_SECRET as string,
    { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any }
  );
};

// POST /api/auth/register
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, full_name } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required' });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ success: false, error: 'Password must be at least 8 characters' });
      return;
    }

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      user_metadata: { full_name },
      email_confirm: true,
    });

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    // Sign in to get a session token
    const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !signInData.session) {
      res.status(500).json({ success: false, error: 'Account created but could not sign in' });
      return;
    }

    const token = signToken(
      data.user!.id,
      data.user!.email!,
      signInData.session.access_token
    );

    const response: ApiResponse = {
      success: true,
      data: {
        token,
        user: {
          id: data.user!.id,
          email: data.user!.email,
          full_name: data.user!.user_metadata?.full_name || '',
        },
      },
      message: 'Account created successfully',
    };

    res.status(201).json(response);
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required' });
      return;
    }

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });

    if (error || !data.session) {
      res.status(401).json({ success: false, error: 'Invalid email or password' });
      return;
    }

    const token = signToken(
      data.user.id,
      data.user.email!,
      data.session.access_token
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: data.user.id,
          email: data.user.email,
          full_name: data.user.user_metadata?.full_name || '',
        },
      },
      message: 'Login successful',
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// GET /api/auth/me
export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', req.user!.id)
      .single();

    if (error) {
      res.status(404).json({ success: false, error: 'Profile not found' });
      return;
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('GetMe error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /api/auth/verify-password
export const verifyPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { password } = req.body;
    if (!password) {
      res.status(400).json({ success: false, error: 'Password is required' });
      return;
    }

    const { error } = await supabaseAdmin.auth.signInWithPassword({
      email: req.user!.email,
      password,
    });

    if (error) {
      res.status(401).json({ success: false, error: 'Incorrect password' });
      return;
    }

    res.json({ success: true, message: 'Password verified' });
  } catch (err) {
    console.error('VerifyPassword error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
