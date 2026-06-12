import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    plan: 'free' | 'premium';
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Fetch user profile for plan info
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('plan')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError) {
    return res.status(500).json({ error: 'Failed to load user profile' });
  }

  req.user = {
    id: data.user.id,
    email: data.user.email!,
    plan: profile?.plan || 'free',
  };

  next();
}

export function requirePremium(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.plan !== 'premium') {
    return res.status(403).json({
      error: 'Premium subscription required',
      upgrade: true,
    });
  }
  next();
}
