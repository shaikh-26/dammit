import { openai } from '../lib/openai';

export interface DocumentSummary {
  title: string;
  brief: string;
  keyPoints: string[];
  importantConcepts: string[];
  examTips: string[];
  estimatedReadTime: string;
}

export async function generateSummary(
  documentContent: string,
  documentTitle: string
): Promise<DocumentSummary> {
  const prompt = `Analyze this document and generate a comprehensive study summary.

Document: "${documentTitle}"

Content:
${documentContent.substring(0, 5000)}

Return ONLY valid JSON, no markdown:
{
  "title": "cleaned document title",
  "brief": "2-3 sentence overview of the entire document",
  "keyPoints": ["5-7 most important points from the document"],
  "importantConcepts": ["key terms and concepts that appear in the document"],
  "examTips": ["3-5 tips about what concepts are most important to remember"],
  "estimatedReadTime": "X minutes"
}`;

  const response = await openai.chat.completions.create({
    model: 'openai/gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 1000,
    temperature: 0.3,
  });

  const raw = response.choices[0].message.content || '{}';
  const cleaned = raw.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(cleaned) as DocumentSummary;
  } catch {
    return {
      title: documentTitle,
      brief: 'Unable to generate summary.',
      keyPoints: [],
      importantConcepts: [],
      examTips: [],
      estimatedReadTime: 'Unknown',
    };
  }
}
