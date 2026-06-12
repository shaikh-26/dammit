"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const auth_1 = require("../middleware/auth");
const supabase_1 = require("../lib/supabase");
const pdfService_1 = require("../services/pdfService");
const uuid_1 = require("uuid");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '20')) * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        }
        else {
            cb(new Error('Only PDF files are allowed'));
        }
    },
});
// List user's documents
router.get('/', auth_1.requireAuth, async (req, res) => {
    try {
        const { data, error } = await supabase_1.supabase
            .from('documents')
            .select('*')
            .eq('user_id', req.user.id)
            .order('uploaded_at', { ascending: false });
        if (error)
            throw error;
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch documents' });
    }
});
// Upload and process a PDF
router.post('/upload', auth_1.requireAuth, upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No PDF file provided' });
        }
        // Check free plan daily limit
        if (req.user.plan === 'free') {
            const today = new Date().toISOString().split('T')[0];
            const { count } = await supabase_1.supabase
                .from('documents')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', req.user.id)
                .gte('uploaded_at', `${today}T00:00:00`);
            if ((count || 0) >= 3) {
                return res.status(403).json({
                    error: 'Daily upload limit reached. Upgrade to Premium for unlimited uploads.',
                    upgrade: true,
                });
            }
        }
        const docId = (0, uuid_1.v4)();
        const fileName = `${req.user.id}/${docId}.pdf`;
        // Upload PDF to Supabase Storage
        const { error: storageError } = await supabase_1.supabase.storage
            .from('documents')
            .upload(fileName, req.file.buffer, {
            contentType: 'application/pdf',
            upsert: false,
        });
        if (storageError)
            throw storageError;
        const { data: urlData } = supabase_1.supabase.storage
            .from('documents')
            .getPublicUrl(fileName);
        // Process the PDF
        const processed = await (0, pdfService_1.processPDF)(req.file.buffer);
        // Enforce page limit for free users
        if (req.user.plan === 'free' && processed.pageCount > parseInt(process.env.MAX_PAGES || '200')) {
            return res.status(403).json({
                error: `This PDF has ${processed.pageCount} pages. Free plan supports up to 200 pages.`,
                upgrade: true,
            });
        }
        // Save document record
        const { data: doc, error: docError } = await supabase_1.supabase
            .from('documents')
            .insert({
            id: docId,
            user_id: req.user.id,
            title: processed.title,
            file_url: urlData.publicUrl,
            page_count: processed.pageCount,
            chunk_count: processed.chunks.length,
            status: 'processing',
        })
            .select()
            .single();
        if (docError)
            throw docError;
        // Save chunks
        const chunkRows = processed.chunks.map((chunk, idx) => ({
            id: (0, uuid_1.v4)(),
            document_id: docId,
            chunk_index: idx,
            raw_text: chunk,
            narration_text: null,
        }));
        const { error: chunksError } = await supabase_1.supabase
            .from('document_chunks')
            .insert(chunkRows);
        if (chunksError)
            throw chunksError;
        // Mark as ready
        await supabase_1.supabase
            .from('documents')
            .update({ status: 'ready' })
            .eq('id', docId);
        // Create initial session
        const { data: session } = await supabase_1.supabase
            .from('sessions')
            .insert({
            id: (0, uuid_1.v4)(),
            user_id: req.user.id,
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
    }
    catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: err.message || 'Failed to process PDF' });
    }
});
// Get document details + chunks
router.get('/:id', auth_1.requireAuth, async (req, res) => {
    try {
        const { data: doc, error } = await supabase_1.supabase
            .from('documents')
            .select('*')
            .eq('id', req.params.id)
            .eq('user_id', req.user.id)
            .single();
        if (error || !doc) {
            return res.status(404).json({ error: 'Document not found' });
        }
        const { data: chunks } = await supabase_1.supabase
            .from('document_chunks')
            .select('chunk_index, raw_text, narration_text')
            .eq('document_id', req.params.id)
            .order('chunk_index');
        res.json({ document: doc, chunks });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch document' });
    }
});
// Delete document
router.delete('/:id', auth_1.requireAuth, async (req, res) => {
    try {
        const { data: doc, error: docError } = await supabase_1.supabase
            .from('documents')
            .select('file_url, user_id')
            .eq('id', req.params.id)
            .maybeSingle();
        if (docError)
            throw docError;
        if (!doc || doc.user_id !== req.user.id) {
            return res.status(404).json({ error: 'Document not found' });
        }
        // Delete from storage
        const fileName = `${req.user.id}/${req.params.id}.pdf`;
        await supabase_1.supabase.storage.from('documents').remove([fileName]);
        // Delete from DB (cascades to chunks, sessions, messages)
        await supabase_1.supabase.from('documents').delete().eq('id', req.params.id);
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to delete document' });
    }
});
exports.default = router;
//# sourceMappingURL=documents.js.map