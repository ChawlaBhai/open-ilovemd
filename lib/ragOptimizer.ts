export interface RAGMetrics {
  characterCount: number;
  wordCount: number;
  estimatedTokensGpt: number;
  estimatedTokensClaude: number;
  estimatedTokensLlama: number;
  readingTimeMinutes: number;
  headingCount: number;
  tableCount: number;
  codeBlockCount: number;
}

export function calculateRAGMetrics(markdownText: string): RAGMetrics {
  const cleanText = markdownText.trim();
  const characterCount = cleanText.length;
  
  const words = cleanText.length > 0 ? cleanText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const estimatedTokensGpt = Math.ceil(characterCount / 3.8);
  const estimatedTokensClaude = Math.ceil(characterCount / 3.6);
  const estimatedTokensLlama = Math.ceil(characterCount / 3.9);

  const readingTimeMinutes = Math.ceil(wordCount / 200) || 1;

  const headingCount = (cleanText.match(/^#{1,6}\s+/gm) || []).length;
  const tableCount = (cleanText.match(/\|---/g) || []).length;
  const codeBlockCount = (cleanText.match(/```[\s\S]*?```/g) || []).length;

  return {
    characterCount,
    wordCount,
    estimatedTokensGpt,
    estimatedTokensClaude,
    estimatedTokensLlama,
    readingTimeMinutes,
    headingCount,
    tableCount,
    codeBlockCount,
  };
}
