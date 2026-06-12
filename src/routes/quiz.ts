import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { supabase } from '../lib/supabase';
import { generateQuiz } from '../services/quizService';

const router = Router();

router.post('/generate', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { documentId, questionCount = 5 } = req.body;

    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('title')
      .eq('id', documentId)
      .eq('user_id', req.user!.id)
      .maybeSingle();

    if (docError) throw docError;

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const { data: chunks } = await supabase
      .from('document_chunks')
      .select('raw_text')
      .eq('document_id', documentId)
      .order('chunk_index')
      .limit(10);

    const content = chunks?.map(c => c.raw_text).join('\n\n') || '';
    const questions = await generateQuiz(content, doc.title, questionCount);

    res.json({ questions });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to generate quiz' });
  }
});

export default router;
