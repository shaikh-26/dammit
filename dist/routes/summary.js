"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const supabase_1 = require("../lib/supabase");
const summaryService_1 = require("../services/summaryService");
const router = (0, express_1.Router)();
router.post('/generate', auth_1.requireAuth, async (req, res) => {
    try {
        const { documentId } = req.body;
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
        const { data: chunks } = await supabase_1.supabase
            .from('document_chunks')
            .select('raw_text')
            .eq('document_id', documentId)
            .order('chunk_index')
            .limit(12);
        const content = chunks?.map(c => c.raw_text).join('\n\n') || '';
        const summary = await (0, summaryService_1.generateSummary)(content, doc.title);
        res.json(summary);
    }
    catch (err) {
        res.status(500).json({ error: err.message || 'Failed to generate summary' });
    }
});
exports.default = router;
//# sourceMappingURL=summary.js.map