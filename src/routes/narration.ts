import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { supabase } from '../lib/supabase';
import { generateNarration } from '../services/narrationService';

const router = Router();

// Generate narration for a specific chunk
router.post('/generate', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { documentId, chunkIndex } = req.body;

    if (documentId === undefined || chunkIndex === undefined) {
      return res.status(400).json({ error: 'documentId and chunkIndex are required' });
    }

    // Verify document ownership
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('title, chunk_count')
      .eq('id', documentId)
      .eq('user_id', req.user!.id)
      .maybeSingle();

    if (docError) throw docError;

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Check if narration already exists
    const { data: chunk, error: chunkError } = await supabase
      .from('document_chunks')
      .select('raw_text, narration_text')
      .eq('document_id', documentId)
      .eq('chunk_index', chunkIndex)
      .maybeSingle();

    if (chunkError) throw chunkError;

    if (!chunk) return res.status(404).json({ error: 'Chunk not found' });

    if (chunk.narration_text) {
      return res.json({ narration: chunk.narration_text, cached: true });
    }

    // Generate narration
    const narration = await generateNarration(
      chunk.raw_text,
      chunkIndex,
      doc.chunk_count
    );

    // Save to DB
    await supabase
      .from('document_chunks')
      .update({ narration_text: narration })
      .eq('document_id', documentId)
      .eq('chunk_index', chunkIndex);

    res.json({ narration, cached: false });
  } catch (err: any) {
    console.error('Narration error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate narration' });
  }
});

// Get narration for a chunk (cached)
router.get('/:documentId/:chunkIndex', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { documentId, chunkIndex } = req.params;

    const { data: chunk, error: chunkError } = await supabase
      .from('document_chunks')
      .select('narration_text, raw_text')
      .eq('document_id', documentId)
      .eq('chunk_index', parseInt(chunkIndex))
      .maybeSingle();

    if (chunkError) throw chunkError;

    if (!chunk) return res.status(404).json({ error: 'Chunk not found' });

    res.json({
      narration: chunk.narration_text || null,
      raw: chunk.raw_text,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch narration' });
  }
});

export default router;
