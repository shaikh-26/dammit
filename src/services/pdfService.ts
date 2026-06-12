import pdfParse from 'pdf-parse';

export interface ProcessedPDF {
  rawText: string;
  cleanText: string;
  chunks: string[];
  pageCount: number;
  title: string;
}

export async function processPDF(buffer: Buffer): Promise<ProcessedPDF> {
  const data = await pdfParse(buffer);

  const rawText = data.text;
  const pageCount = data.numpages;

  // Extract a title from first meaningful line
  const firstLines = rawText.split('\n').filter(l => l.trim().length > 5).slice(0, 3);
  const title = firstLines[0]?.trim().substring(0, 100) || 'Untitled Document';

  const cleanedText = cleanText(rawText);
  const chunks = chunkText(cleanedText);

  return {
    rawText,
    cleanText: cleanedText,
    chunks,
    pageCount,
    title,
  };
}

function cleanText(text: string): string {
  return text
    // Remove standalone page numbers
    .replace(/^\s*\d+\s*$/gm, '')
    // Remove URLs
    .replace(/https?:\/\/[^\s]+/g, '')
    // Remove citation brackets like [1], [23]
    .replace(/\[\d+\]/g, '')
    // Remove DOI patterns
    .replace(/DOI:\s*\S+/gi, '')
    // Collapse 3+ blank lines to 2
    .replace(/\n{3,}/g, '\n\n')
    // Collapse multiple spaces
    .replace(/[ \t]{2,}/g, ' ')
    // Remove repeated header/footer patterns (same line appearing 3+ times)
    .replace(/^(.{10,})\n(?:.*\n)*?\1\n/gm, '$1\n')
    .trim();
}

function chunkText(text: string): string[] {
  const paragraphs = text.split(/\n\n+/);
  const chunks: string[] = [];
  let current = '';
  const TARGET_CHUNK_SIZE = 1500;
  const MAX_CHUNK_SIZE = 2000;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed || trimmed.length < 20) continue;

    if (current.length + trimmed.length > MAX_CHUNK_SIZE && current.length > 300) {
      chunks.push(current.trim());
      current = trimmed;
    } else {
      current += (current ? '\n\n' : '') + trimmed;
      if (current.length >= TARGET_CHUNK_SIZE) {
        chunks.push(current.trim());
        current = '';
      }
    }
  }

  if (current.trim().length > 50) {
    chunks.push(current.trim());
  }

  return chunks.filter(c => c.length > 50);
}
