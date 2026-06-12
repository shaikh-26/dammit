import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { supabase } from '../lib/supabase';
import { answerQuestion } from '../services/chatService';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Send a chat message
router.post('/message', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { documentId, sessionId, message, currentChunk } = req.body;

    if (!documentId || !sessionId || !message) {
      return res.status(400).json({ error: 'documentId, sessionId, and message are required' });
    }

    // Verify doc ownership
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('title')
      .eq('id', documentId)
      .eq('user_id', req.user!.id)
      .maybeSingle();

    if (docError) throw docError;

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Get surrounding chunks for context
    const startChunk = Math.max(0, (currentChunk || 0) - 1);
    const { data: chunks } = await supabase
      .from('document_chunks')
      .select('raw_text, chunk_index')
      .eq('document_id', documentId)
      .gte('chunk_index', startChunk)
      .lte('chunk_index', startChunk + 5)
      .order('chunk_index');

    const context = chunks?.map(c => c.raw_text).join('\n\n') || '';

    // Get conversation history
    const { data: history } = await supabase
      .from('messages')
      .select('role, content')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(10);

    const conversationHistory = (history || []) as Array<{ role: 'user' | 'assistant'; content: string }>;

    // Generate AI answer
    const answer = await answerQuestion(message, context, conversationHistory, doc.title);

    // Save both messages
    await supabase.from('messages').insert([
      {
        id: uuidv4(),
        session_id: sessionId,
        role: 'user',
        content: message,
      },
      {
        id: uuidv4(),
        session_id: sessionId,
        role: 'assistant',
        content: answer,
      },
    ]);

    res.json({ answer });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to process message' });
  }
});

// Get chat history for a session
router.get('/history/:sessionId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('session_id', req.params.sessionId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

export default router;
