import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Create or get session for a document
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { documentId } = req.body;
    if (!documentId) return res.status(400).json({ error: 'documentId required' });

    // Check if session already exists
    const { data: existing, error: existingError } = await supabase
      .from('sessions')
      .select('*')
      .eq('user_id', req.user!.id)
      .eq('document_id', documentId)
      .order('last_accessed', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing) {
      // Update last_accessed
      await supabase.from('sessions').update({ last_accessed: new Date().toISOString() }).eq('id', existing.id);
      return res.json(existing);
    }

    // Create new session
    const { data, error } = await supabase
      .from('sessions')
      .insert({ id: uuidv4(), user_id: req.user!.id, document_id: documentId, current_chunk: 0 })
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(500).json({ error: 'Failed to create session' });
    res.status(201).json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update session progress
router.patch('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { currentChunk } = req.body;
    const { data, error } = await supabase
      .from('sessions')
      .update({ current_chunk: currentChunk, last_accessed: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Session not found' });
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
