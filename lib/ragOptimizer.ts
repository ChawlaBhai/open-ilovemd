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

/**
 * Normalizes heading levels:
 * 1. Ensures uniform progression (# -> ## -> ###)
 * 2. Formats spacing around headings
 * 3. Removes inline HTML or trailing noise from headings
 */
export function normalizeHeadingLevels(markdownText: string): string {
  const lines = markdownText.split("\n");
  let lastHeadingLevel = 0;
  
  const processedLines: string[] = [];

  lines.forEach((line) => {
    const headingMatch = line.match(/^([#]+)\s*(.*)$/);
    if (headingMatch) {
      const origLevel = headingMatch[1].length;
      const title = headingMatch[2].replace(/<[^>]+>/g, "").trim();

      if (!title) return;

      let newLevel = origLevel;
      if (lastHeadingLevel === 0) {
        newLevel = 1;
      } else if (origLevel > lastHeadingLevel + 1) {
        newLevel = lastHeadingLevel + 1;
      }

      lastHeadingLevel = newLevel;

      // Add a blank line before heading if not at the start
      if (processedLines.length > 0 && processedLines[processedLines.length - 1].trim() !== "") {
        processedLines.push("");
      }

      processedLines.push(`${"#".repeat(newLevel)} ${title}`);
      processedLines.push("");
    } else {
      processedLines.push(line);
    }
  });

  return processedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function generateYAMLFrontmatter(
  markdownText: string,
  options: { title?: string; tags?: string[]; author?: string; summary?: string } = {}
): string {
  const metrics = calculateRAGMetrics(markdownText);
  const dateStr = new Date().toISOString().split("T")[0];

  const frontmatterObj = {
    title: options.title || "Untitled Document",
    date: dateStr,
    tags: options.tags && options.tags.length > 0 ? options.tags : ["markdown", "rag-ingest"],
    tokens_gpt4: metrics.estimatedTokensGpt,
    author: options.author || "User",
    summary: options.summary || "Converted document tuned for LLM vector DB ingestion.",
  };

  const yamlLines = [
    "---",
    `title: "${frontmatterObj.title.replace(/"/g, '\\"')}"`,
    `date: ${frontmatterObj.date}`,
    `tags: [${frontmatterObj.tags.map(t => `"${t}"`).join(", ")}]`,
    `tokens_estimated: ${frontmatterObj.tokens_gpt4}`,
    `author: "${frontmatterObj.author}"`,
    `summary: "${frontmatterObj.summary.replace(/"/g, '\\"')}"`,
    "---",
    "",
  ];

  const existingStripped = markdownText.replace(/^---[\s\S]*?---\n*/, "");
  return yamlLines.join("\n") + existingStripped;
}

/**
 * Aggressively cleans noise for LLM ingestion:
 * 1. Removes all raw HTML tags (div, span, p, br, font, style, etc.) except table tags
 * 2. Replaces non-breaking spaces & zero-width characters
 * 3. Normalizes blank lines and trailing line spaces
 */
export function stripNoiseForLLM(markdownText: string): string {
  return markdownText
    // Remove HTML comments
    .replace(/<!--[\s\S]*?-->/g, "")
    // Remove inline HTML tags (except standard table markdown HTML)
    .replace(/<(?!\/?(table|tr|th|td)\b)[^>]+>/gi, "")
    // Replace HTML entities like &nbsp;, &amp;, &lt;, &gt;
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    // Remove zero-width characters & control bytes
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    // Trim trailing whitespace per line
    .replace(/[ \t]+$/gm, "")
    // Collapse 3+ consecutive line breaks into double newline
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
