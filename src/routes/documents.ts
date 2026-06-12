import { Router, Response } from 'express';
import multer from 'multer';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { supabase } from '../lib/supabase';
import { processPDF } from '../services/pdfService';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '20')) * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// List user's documents
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('uploaded_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Upload and process a PDF
router.post('/upload', requireAuth, upload.single('pdf'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file provided' });
    }

    // Check free plan daily limit
    if (req.user!.plan === 'free') {
      const today = new Date().toISOString().split('T')[0];
      const { count } = await supabase
        .from('documents')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', req.user!.id)
        .gte('uploaded_at', `${today}T00:00:00`);

      if ((count || 0) >= 3) {
        return res.status(403).json({
          error: 'Daily upload limit reached. Upgrade to Premium for unlimited uploads.',
          upgrade: true,
        });
      }
    }

    const docId = uuidv4();
    const fileName = `${req.user!.id}/${docId}.pdf`;

    // Upload PDF to Supabase Storage
    const { error: storageError } = await supabase.storage
      .from('documents')
      .upload(fileName, req.file.buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (storageError) throw storageError;

    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName);

    // Process the PDF
    const processed = await processPDF(req.file.buffer);

    // Enforce page limit for free users
    if (req.user!.plan === 'free' && processed.pageCount > parseInt(process.env.MAX_PAGES || '200')) {
      return res.status(403).json({
        error: `This PDF has ${processed.pageCount} pages. Free plan supports up to 200 pages.`,
        upgrade: true,
      });
    }

    // Save document record
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        id: docId,
        user_id: req.user!.id,
        title: processed.title,
        file_url: urlData.publicUrl,
        page_count: processed.pageCount,
        chunk_count: processed.chunks.length,
        status: 'processing',
      })
      .select()
      .single();

    if (docError) throw docError;

    // Save chunks
    const chunkRows = processed.chunks.map((chunk, idx) => ({
      id: uuidv4(),
      document_id: docId,
      chunk_index: idx,
      raw_text: chunk,
      narration_text: null,
    }));

    const { error: chunksError } = await supabase
      .from('document_chunks')
      .insert(chunkRows);

    if (chunksError) throw chunksError;

    // Mark as ready
    await supabase
      .from('documents')
      .update({ status: 'ready' })
      .eq('id', docId);

    // Create initial session
    const { data: session } = await supabase
      .from('sessions')
      .insert({
        id: uuidv4(),
        user_id: req.user!.id,
        document_id: docId,
        current_chunk: 0,
      })
      .select()
      .single();

    res.status(201).json({
      document: { ...doc, status: 'ready' },
      session,
      chunkCount: processed.chunks.length,
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to process PDF' });
  }
});

// Get document details + chunks
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data: doc, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .single();

    if (error || !doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const { data: chunks } = await supabase
      .from('document_chunks')
      .select('chunk_index, raw_text, narration_text')
      .eq('document_id', req.params.id)
      .order('chunk_index');

    res.json({ document: doc, chunks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch document' });
  }
});

// Delete document
router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('file_url, user_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (docError) throw docError;

    if (!doc || doc.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete from storage
    const fileName = `${req.user!.id}/${req.params.id}.pdf`;
    await supabase.storage.from('documents').remove([fileName]);

    // Delete from DB (cascades to chunks, sessions, messages)
    await supabase.from('documents').delete().eq('id', req.params.id);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

export default router;
