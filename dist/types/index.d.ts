export interface User {
    id: string;
    email: string;
    name?: string;
    plan: 'free' | 'premium';
    created_at: string;
}
export interface Document {
    id: string;
    user_id: string;
    title: string;
    file_url: string;
    page_count: number;
    chunk_count: number;
    status: 'processing' | 'ready' | 'error';
    uploaded_at: string;
}
export interface DocumentChunk {
    id: string;
    document_id: string;
    chunk_index: number;
    raw_text: string;
    narration_text?: string;
    embedding?: number[];
}
export interface Session {
    id: string;
    user_id: string;
    document_id: string;
    current_chunk: number;
    last_accessed: string;
}
export interface Message {
    id: string;
    session_id: string;
    role: 'user' | 'assistant';
    content: string;
    created_at: string;
}
export interface AuthenticatedRequest extends Express.Request {
    user?: User;
}
export interface NarrationRequest {
    documentId: string;
    chunkIndex: number;
}
export interface ChatRequest {
    documentId: string;
    sessionId: string;
    message: string;
    currentChunk: number;
}
export interface QuizRequest {
    documentId: string;
    chunkRange?: {
        start: number;
        end: number;
    };
}
export interface SummaryRequest {
    documentId: string;
}
export interface TTSRequest {
    text: string;
    voiceId?: string;
}
//# sourceMappingURL=index.d.ts.map