import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { generateSpeech } from '../services/ttsService';

const router = Router();

router.post('/synthesize', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { text, voiceId } = req.body;

    if (!text) return res.status(400).json({ error: 'text is required' });
    if (text.length > 3000) return res.status(400).json({ error: 'Text too long (max 3000 chars)' });

    const audioBuffer = await generateSpeech(text, { voiceId });

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'public, max-age=86400',
    });

    res.send(audioBuffer);
  } catch (err: any) {
    console.error('TTS error:', err);
    res.status(500).json({ error: err.message || 'Failed to synthesize speech' });
  }
});

export default router;
