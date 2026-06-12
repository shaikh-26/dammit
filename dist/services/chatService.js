"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.answerQuestion = answerQuestion;
const openai_1 = require("../lib/openai");
const CHAT_SYSTEM_PROMPT = `You are a focused AI tutor for a specific study document. You help students understand the material they are currently studying.

IMPORTANT RULES:
1. Only answer questions related to the uploaded document content
2. If asked about something unrelated to the document, respond: "This study session is focused on your uploaded document. Please ask questions related to the content you're studying."
3. Explain concepts clearly — use simple language, analogies, and examples
4. When explaining definitions, formulas, or complex ideas, break them down step by step
5. Be encouraging but concise
6. Reference specific parts of the document when possible
7. Never make up information not in the document`;
async function answerQuestion(question, documentContext, conversationHistory, documentTitle) {
    const systemPrompt = `${CHAT_SYSTEM_PROMPT}

Document Title: "${documentTitle}"

Relevant document content:
---
${documentContext.substring(0, 4000)}
---`;
    const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-8), // keep last 8 messages for context
        { role: 'user', content: question },
    ];
    const response = await openai_1.openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages,
        max_tokens: 600,
        temperature: 0.5,
    });
    return response.choices[0].message.content || 'I could not generate a response. Please try again.';
}
//# sourceMappingURL=chatService.js.map