"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const ttsService_1 = require("../services/ttsService");
const router = (0, express_1.Router)();
router.post('/synthesize', auth_1.requireAuth, async (req, res) => {
    try {
        const { text, voiceId } = req.body;
        if (!text)
            return res.status(400).json({ error: 'text is required' });
        if (text.length > 3000)
            return res.status(400).json({ error: 'Text too long (max 3000 chars)' });
        const audioBuffer = await (0, ttsService_1.generateSpeech)(text, { voiceId });
        res.set({
            'Content-Type': 'audio/mpeg',
            'Content-Length': audioBuffer.length,
            'Cache-Control': 'public, max-age=86400',
        });
        res.send(audioBuffer);
    }
    catch (err) {
        console.error('TTS error:', err);
        res.status(500).json({ error: err.message || 'Failed to synthesize speech' });
    }
});
exports.default = router;
//# sourceMappingURL=tts.js.map