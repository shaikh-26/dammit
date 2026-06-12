"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSpeech = generateSpeech;
exports.getAvailableVoices = getAvailableVoices;
const axios_1 = __importDefault(require("axios"));
const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';
const DEFAULT_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
function getElevenLabsApiKey() {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
        throw new Error('Missing ELEVENLABS_API_KEY environment variable');
    }
    return apiKey;
}
async function generateSpeech(text, options = {}) {
    const { voiceId = DEFAULT_VOICE_ID, stability = 0.5, similarityBoost = 0.75, modelId = 'eleven_monolingual_v1', } = options;
    // ElevenLabs has a 2500 char limit per request
    const truncatedText = text.substring(0, 2500);
    const response = await axios_1.default.post(`${ELEVENLABS_BASE}/text-to-speech/${voiceId}`, {
        text: truncatedText,
        model_id: modelId,
        voice_settings: {
            stability,
            similarity_boost: similarityBoost,
        },
    }, {
        headers: {
            'Content-Type': 'application/json',
            'xi-api-key': getElevenLabsApiKey(),
            Accept: 'audio/mpeg',
        },
        responseType: 'arraybuffer',
    });
    return Buffer.from(response.data);
}
async function getAvailableVoices() {
    const response = await axios_1.default.get(`${ELEVENLABS_BASE}/voices`, {
        headers: { 'xi-api-key': getElevenLabsApiKey() },
    });
    return response.data.voices;
}
//# sourceMappingURL=ttsService.js.map