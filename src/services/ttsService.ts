import axios from 'axios';

const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';
const DEFAULT_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

function getElevenLabsApiKey() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('Missing ELEVENLABS_API_KEY environment variable');
  }

  return apiKey;
}

export interface TTSOptions {
  voiceId?: string;
  stability?: number;
  similarityBoost?: number;
  modelId?: string;
}

export async function generateSpeech(
  text: string,
  options: TTSOptions = {}
): Promise<Buffer> {
  const {
    voiceId = DEFAULT_VOICE_ID,
    stability = 0.5,
    similarityBoost = 0.75,
    modelId = 'eleven_monolingual_v1',
  } = options;

  // ElevenLabs has a 2500 char limit per request
  const truncatedText = text.substring(0, 2500);

  const response = await axios.post(
    `${ELEVENLABS_BASE}/text-to-speech/${voiceId}`,
    {
      text: truncatedText,
      model_id: modelId,
      voice_settings: {
        stability,
        similarity_boost: similarityBoost,
      },
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': getElevenLabsApiKey(),
        Accept: 'audio/mpeg',
      },
      responseType: 'arraybuffer',
    }
  );

  return Buffer.from(response.data);
}

export async function getAvailableVoices() {
  const response = await axios.get(`${ELEVENLABS_BASE}/voices`, {
    headers: { 'xi-api-key': getElevenLabsApiKey() },
  });
  return response.data.voices;
}
