"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const supabase_1 = require("../lib/supabase");
const uuid_1 = require("uuid");
const router = (0, express_1.Router)();
// Create or get session for a document
router.post('/', auth_1.requireAuth, async (req, res) => {
    try {
        const { documentId } = req.body;
        if (!documentId)
            return res.status(400).json({ error: 'documentId required' });
        // Check if session already exists
        const { data: existing, error: existingError } = await supabase_1.supabase
            .from('sessions')
            .select('*')
            .eq('user_id', req.user.id)
            .eq('document_id', documentId)
            .order('last_accessed', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (existingError)
            throw existingError;
        if (existing) {
            // Update last_accessed
            await supabase_1.supabase.from('sessions').update({ last_accessed: new Date().toISOString() }).eq('id', existing.id);
            return res.json(existing);
        }
        // Create new session
        const { data, error } = await supabase_1.supabase
            .from('sessions')
            .insert({ id: (0, uuid_1.v4)(), user_id: req.user.id, document_id: documentId, current_chunk: 0 })
            .select()
            .maybeSingle();
        if (error)
            throw error;
        if (!data)
            return res.status(500).json({ error: 'Failed to create session' });
        res.status(201).json(data);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Update session progress
router.patch('/:id', auth_1.requireAuth, async (req, res) => {
    try {
        const { currentChunk } = req.body;
        const { data, error } = await supabase_1.supabase
            .from('sessions')
            .update({ current_chunk: currentChunk, last_accessed: new Date().toISOString() })
            .eq('id', req.params.id)
            .eq('user_id', req.user.id)
            .select()
            .maybeSingle();
        if (error)
            throw error;
        if (!data)
            return res.status(404).json({ error: 'Session not found' });
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=sessions.js.map