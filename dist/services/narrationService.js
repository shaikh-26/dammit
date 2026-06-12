"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateNarration = generateNarration;
exports.generateChunkSummary = generateChunkSummary;
const openai_1 = require("../lib/openai");
const NARRATION_SYSTEM_PROMPT = `You are a warm, natural study narrator — like a knowledgeable teacher reading and explaining study material aloud.

Your job is to transform raw PDF text into a natural narration script that students will listen to.

Rules:
- Sound like a real teacher, not a text-to-speech robot
- Reference chapter/section headings naturally when you detect them: "In this section, the author introduces..."
- Flag important concepts naturally: "Pay close attention here — this is a key concept..."
- Flag definitions: "The document defines X as..."
- Flag formulas or technical terms with brief explanation
- Be faithful to the source — don't add content not in the text
- Keep a conversational, educational tone
- 3-6 sentences per chunk on average
- Don't start with filler phrases like "So today we'll learn..." — get into content directly
- Don't say "the PDF says" or "the document reads" — just narrate as a teacher would`;
async function generateNarration(rawChunk, chunkIndex, totalChunks, prevChunkSummary) {
    const contextNote = prevChunkSummary
        ? `\n\nPrevious section was about: ${prevChunkSummary}`
        : '';
    const userMessage = `Transform this into natural study narration (section ${chunkIndex + 1} of ${totalChunks}):${contextNote}

---
${rawChunk}
---

Write only the narration text, no labels or metadata.`;
    const response = await openai_1.openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [
            { role: 'system', content: NARRATION_SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
        ],
        max_tokens: 700,
        temperature: 0.7,
    });
    return response.choices[0].message.content || rawChunk;
}
async function generateChunkSummary(text) {
    const response = await openai_1.openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [
            {
                role: 'user',
                content: `Summarize this text in one sentence (max 20 words): ${text.substring(0, 500)}`,
            },
        ],
        max_tokens: 50,
    });
    return response.choices[0].message.content || '';
}
//# sourceMappingURL=narrationService.js.map