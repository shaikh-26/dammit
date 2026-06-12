export interface TTSOptions {
    voiceId?: string;
    stability?: number;
    similarityBoost?: number;
    modelId?: string;
}
export declare function generateSpeech(text: string, options?: TTSOptions): Promise<Buffer>;
export declare function getAvailableVoices(): Promise<any>;
//# sourceMappingURL=ttsService.d.ts.map