"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const supabase_1 = require("../lib/supabase");
const chatService_1 = require("../services/chatService");
const uuid_1 = require("uuid");
const router = (0, express_1.Router)();
// Send a chat message
router.post('/message', auth_1.requireAuth, async (req, res) => {
    try {
        const { documentId, sessionId, message, currentChunk } = req.body;
        if (!documentId || !sessionId || !message) {
            return res.status(400).json({ error: 'documentId, sessionId, and message are required' });
        }
        // Verify doc ownership
        const { data: doc, error: docError } = await supabase_1.supabase
            .from('documents')
            .select('title')
            .eq('id', documentId)
            .eq('user_id', req.user.id)
            .maybeSingle();
        if (docError)
            throw docError;
        if (!doc)
            return res.status(404).json({ error: 'Document not found' });
        // Get surrounding chunks for context
        const startChunk = Math.max(0, (currentChunk || 0) - 1);
        const { data: chunks } = await supabase_1.supabase
            .from('document_chunks')
            .select('raw_text, chunk_index')
            .eq('document_id', documentId)
            .gte('chunk_index', startChunk)
            .lte('chunk_index', startChunk + 5)
            .order('chunk_index');
        const context = chunks?.map(c => c.raw_text).join('\n\n') || '';
        // Get conversation history
        const { data: history } = await supabase_1.supabase
            .from('messages')
            .select('role, content')
            .eq('session_id', sessionId)
            .order('created_at', { ascending: true })
            .limit(10);
        const conversationHistory = (history || []);
        // Generate AI answer
        const answer = await (0, chatService_1.answerQuestion)(message, context, conversationHistory, doc.title);
        // Save both messages
        await supabase_1.supabase.from('messages').insert([
            {
                id: (0, uuid_1.v4)(),
                session_id: sessionId,
                role: 'user',
                content: message,
            },
            {
                id: (0, uuid_1.v4)(),
                session_id: sessionId,
                role: 'assistant',
                content: answer,
            },
        ]);
        res.json({ answer });
    }
    catch (err) {
        res.status(500).json({ error: err.message || 'Failed to process message' });
    }
});
// Get chat history for a session
router.get('/history/:sessionId', auth_1.requireAuth, async (req, res) => {
    try {
        const { data, error } = await supabase_1.supabase
            .from('messages')
            .select('*')
            .eq('session_id', req.params.sessionId)
            .order('created_at', { ascending: true });
        if (error)
            throw error;
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});
exports.default = router;
//# sourceMappingURL=chat.js.map