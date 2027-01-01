/**
 * ILoveMD Client-Side Redaction Engine
 * PII / Sensitive Data Detection & Selective Masking
 */

export interface SensitiveItemMatch {
  id: string;
  type: "email" | "phone" | "taxId" | "bankAccount" | "secret" | "patientId" | "custom";
  typeLabel: string;
  value: string;
  line: number;
  selected: boolean;
}

export interface RedactionOptions {
  redactEmails?: boolean;
  redactPhones?: boolean;
  redactTaxIds?: boolean;
  redactBankAccounts?: boolean;
  redactSecrets?: boolean;
  redactPatientIds?: boolean;
  customWords?: string[];
  style?: "label" | "block" | "asterisk";
}

export interface RedactionDetectionResult {
  total: number;
  breakdown: {
    emails: number;
    phones: number;
    taxIds: number;
    bankAccounts: number;
    secrets: number;
    patientIds: number;
    custom: number;
  };
  items: SensitiveItemMatch[];
}

export interface RedactionProcessResult extends RedactionDetectionResult {
  redactedText: string;
}

// Detection Regular Expression Patterns
const PATTERNS = {
  email: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/gi,
  phone: /(?:(?<!\d)(?:\+?91[-.\s]?|0)?[6-9]\d{4}[-.\s]?\d{5}|(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4})\b/g,
  taxId: /\b(?:\d{3}-\d{2}-\d{4}|[A-Z]{5}[0-9]{4}[A-Z]{1}|\d{4}\s?\d{4}\s?\d{4}|\bTax\s*ID\s*:\s*[A-Z0-9-]+)\b/gi,
  // a card or long account number, however it is grouped: 4111 1111 1111 1111
  longNumber: /(?<![+\d])\d(?:[ -]?\d){12,18}(?!\d)/g,
  bankAccount: /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11}|[A-Z]{2}\d{2}[A-Z0-9]{11,30}|\bAcc(?:ount)?\s*#?\s*:?\s*\d{6,18}\b)\b/gi,
  secret: /\b(?:bearer\s+[a-zA-Z0-9_.-]{16,}|password\s*[:=]\s*\S+|sk-[a-zA-Z0-9]{24,}|api[_-]?key\s*[:=]\s*\S+)\b/gi,
  patientId: /\b(?:MRN\s*#?\s*:?\s*[A-Z0-9-]+|Patient\s*ID\s*#?\s*:?\s*[A-Z0-9-]+|DOB\s*:\s*\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi,
};

export function formatReplacement(typeLabel: string, style: "label" | "block" | "asterisk", matchText: string): string {
  if (style === "block") {
    return "█".repeat(Math.max(6, Math.min(matchText.length, 16)));
  }
  if (style === "asterisk") {
    return "*".repeat(Math.max(6, Math.min(matchText.length, 12)));
  }
  return `[REDACTED ${typeLabel.toUpperCase()}]`;
}

export function detectSensitiveData(text: string, customWords: string[] = []): RedactionDetectionResult {
  if (!text) {
    return {
      total: 0,
      breakdown: { emails: 0, phones: 0, taxIds: 0, bankAccounts: 0, secrets: 0, patientIds: 0, custom: 0 },
      items: [],
    };
  }

  const items: SensitiveItemMatch[] = [];
  const lines = text.split("\n");

  lines.forEach((lineText, lineIdx) => {
    const lineNum = lineIdx + 1;

    // 1. Email matches
    const emailMatches = Array.from(lineText.matchAll(PATTERNS.email));
    emailMatches.forEach((m, idx) => {
      items.push({
        id: `email_${lineNum}_${idx}_${m[0]}`,
        type: "email",
        typeLabel: "EMAIL",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    // 2. Phone matches
    const phoneMatches = Array.from(lineText.matchAll(PATTERNS.phone));
    phoneMatches.forEach((m, idx) => {
      items.push({
        id: `phone_${lineNum}_${idx}_${m[0]}`,
        type: "phone",
        typeLabel: "PHONE",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    // 3. Tax ID matches
    const taxMatches = Array.from(lineText.matchAll(PATTERNS.taxId));
    taxMatches.forEach((m, idx) => {
      items.push({
        id: `tax_${lineNum}_${idx}_${m[0]}`,
        type: "taxId",
        typeLabel: "TAX ID",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    // 4. Bank Account matches
    const bankMatches = Array.from(lineText.matchAll(PATTERNS.bankAccount));
    bankMatches.forEach((m, idx) => {
      items.push({
        id: `bank_${lineNum}_${idx}_${m[0]}`,
        type: "bankAccount",
        typeLabel: "BANK ACCOUNT",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    Array.from(lineText.matchAll(PATTERNS.longNumber)).forEach((m, idx) => {
      items.push({ id: `long_${lineNum}_${idx}_${m[0]}`, type: "bankAccount", typeLabel: "BANK ACCOUNT", value: m[0], line: lineNum, selected: true });
    });

    // 5. Secret matches
    const secretMatches = Array.from(lineText.matchAll(PATTERNS.secret));
    secretMatches.forEach((m, idx) => {
      items.push({
        id: `secret_${lineNum}_${idx}_${m[0]}`,
        type: "secret",
        typeLabel: "SECRET",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    // 6. Patient ID matches
    const patientMatches = Array.from(lineText.matchAll(PATTERNS.patientId));
    patientMatches.forEach((m, idx) => {
      items.push({
        id: `patient_${lineNum}_${idx}_${m[0]}`,
        type: "patientId",
        typeLabel: "PATIENT ID",
        value: m[0],
        line: lineNum,
        selected: true,
      });
    });

    // 7. Custom Words
    customWords.forEach((word) => {
      if (word && word.trim().length > 1) {
        const escaped = word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        // \b only knows English letters: it never matched a Hindi name, or one that ends in a dot like "Acme Inc."
        const regex = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_])${escaped}(?![\\p{L}\\p{M}\\p{N}_])`, "giu");
        const customMatches = Array.from(lineText.matchAll(regex));
        customMatches.forEach((m, idx) => {
          items.push({
            id: `custom_${lineNum}_${idx}_${m[0]}`,
            type: "custom",
            typeLabel: word.trim().toUpperCase(),
            value: m[0],
            line: lineNum,
            selected: true,
          });
        });
      }
    });
  });

  // One stretch of text is one item. A phone found inside a card number used to leave the card's last digits behind.
  const whole = items.filter((a, i) => !items.some((b, k) => k !== i && a.type !== "custom" && b.line === a.line && b.value.includes(a.value) && (b.value.length > a.value.length || k < i)));
  items.splice(0, items.length, ...whole);

  const emails = items.filter((i) => i.type === "email").length;
  const phones = items.filter((i) => i.type === "phone").length;
  const taxIds = items.filter((i) => i.type === "taxId").length;
  const bankAccounts = items.filter((i) => i.type === "bankAccount").length;
  const secrets = items.filter((i) => i.type === "secret").length;
  const patientIds = items.filter((i) => i.type === "patientId").length;
  const custom = items.filter((i) => i.type === "custom").length;

  return {
    total: items.length,
    breakdown: { emails, phones, taxIds, bankAccounts, secrets, patientIds, custom },
    items,
  };
}

export function redactSelectedItems(
  text: string,
  selectedItems: SensitiveItemMatch[],
  style: "label" | "block" | "asterisk" = "label"
): string {
  if (!text || !selectedItems || selectedItems.length === 0) return text;

  let result = text;
  // Sort items by length descending so longer phrases match before substrings
  const sorted = [...selectedItems].sort((a, b) => b.value.length - a.value.length);

  sorted.forEach((item) => {
    if (item.selected && item.value) {
      const escaped = item.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "g");
      result = result.replace(regex, (m) => formatReplacement(item.typeLabel, style, m));
    }
  });

  return result;
}

export function redactSensitiveData(
  text: string,
  options: RedactionOptions = {}
): RedactionProcessResult {
  const { customWords = [], style = "label" } = options;
  const detection = detectSensitiveData(text, customWords);
  const redactedText = redactSelectedItems(text, detection.items, style);

  return {
    ...detection,
    redactedText,
  };
}

export function autoCleanMarkdown(text: string, docTitle: string = "document"): string {
  if (!text) return "";
  let clean = text;

  // 1. Remove inline HTML tags and noise
  clean = clean
    .replace(/<script[\s\S]*?<\/script[^>]*>/gi, "")
    .replace(/<style[\s\S]*?<\/style[^>]*>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[ \t]+$/gm, "");

  // 2. Fix headings
  const lines = clean.split("\n");
  clean = lines
    .map((l) => {
      if (/^#+\s+/.test(l)) {
        return l.trim();
      }
      return l;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // 3. Inject YAML frontmatter if missing
  if (!/^---[\s\S]*?---/.test(clean)) {
    const tokens = Math.ceil(clean.length / 3.8);
    const dateStr = new Date().toISOString().split("T")[0];
    const titleSlug = docTitle.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_\- ]/g, "").trim() || "Document";
    const frontmatter = `---\ntitle: "${titleSlug}"\ndate: ${dateStr}\ntokens_estimated: ${tokens}\ntags: ["cleaned-markdown", "rag-ready"]\n---\n\n`;
    clean = frontmatter + clean;
  }

  return clean;
}
