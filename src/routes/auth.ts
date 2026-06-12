import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

// Get current user profile
router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user!.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'User profile not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create or update user profile after signup
router.post('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    const { data, error } = await supabase
      .from('users')
      .upsert({
        id: req.user!.id,
        email: req.user!.email,
        name: name || null,
        plan: 'free',
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(500).json({ error: 'Failed to update profile' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
