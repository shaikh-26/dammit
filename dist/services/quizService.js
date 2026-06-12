"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateQuiz = generateQuiz;
const openai_1 = require("../lib/openai");
async function generateQuiz(documentContent, documentTitle, questionCount = 5) {
    const prompt = `You are a quiz generator. Based on this document content, create ${questionCount} quiz questions.

Document: "${documentTitle}"

Content:
${documentContent.substring(0, 4000)}

Generate a mix of:
- Multiple choice questions (mcq) 
- True/False questions (truefalse)

Return ONLY a valid JSON array, no markdown, no explanation:
[
  {
    "type": "mcq",
    "question": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "answer": 0,
    "explanation": "..."
  },
  {
    "type": "truefalse",
    "question": "...",
    "answer": true,
    "explanation": "..."
  }
]

Rules:
- Questions must be answerable from the document content
- MCQ answer is the index (0-3) of the correct option
- Make questions test understanding, not just recall
- Explanations should reference the document`;
    const response = await openai_1.openai.chat.completions.create({
        model: 'openai/gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1500,
        temperature: 0.5,
    });
    const raw = response.choices[0].message.content || '[]';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    try {
        return JSON.parse(cleaned);
    }
    catch {
        return [];
    }
}
//# sourceMappingURL=quizService.js.map