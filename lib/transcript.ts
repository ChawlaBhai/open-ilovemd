export interface TranscriptLine { start: number; text: string }

const CLOCK = /^\[?\(?((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[.,]\d{1,3})?\)?\]?/;
const seconds = (s: string) => s.split(":").reduce((n, p) => n * 60 + Number(p), 0);

/** Reads what people copy from YouTube's "Show transcript" panel, and .srt or .vtt subtitle files. */
export function readTranscript(raw: string): TranscriptLine[] {
  const out: TranscriptLine[] = [];
  let now = 0;
  for (const full of raw.replace(/\r/g, "").split("\n")) {
    let line = full.trim();
    if (!line || /^WEBVTT/.test(line) || /^(NOTE|Kind:|Language:)/.test(line) || /^\d+$/.test(line)) continue;
    const m = CLOCK.exec(line);
    if (m) {
      now = seconds(m[1]);
      line = line.slice(m[0].length).replace(/^\s*-->\s*[\d:.,]+.*$/, "").replace(/^\s*[-–]?\s*/, "");
    }
    // The panel also carries the time in words for screen readers.
    line = line.replace(/^(\d+ (hours?|minutes?|seconds?),? ?)+/i, "").replace(/<[^>]+>/g, "").trim();
    if (!line) continue;
    const last = out[out.length - 1];
    if (last && last.text === line) continue;
    if (last && last.start === now) last.text += " " + line;
    else out.push({ start: now, text: line });
  }
  return out;
}

export const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(Math.floor(s % 60))}` : `${p(m)}:${p(Math.floor(s % 60))}`;
};

export function transcriptMarkdown(lines: TranscriptLine[], about: { title: string; author?: string; url?: string }): string {
  let md = `# ${about.title}\n\n`;
  if (about.author) md += `- **Channel**: ${about.author}\n`;
  if (about.url) md += `- **Video**: ${about.url}\n`;
  md += `\n## Transcript\n`;
  let minute = -1;
  for (const l of lines) {
    const m = Math.floor(l.start / 60);
    if (m !== minute) { minute = m; md += `\n\n### [${clock(m * 60)}]\n\n`; } else md += " ";
    md += l.text;
  }
  return md.replace(/\n{3,}/g, "\n\n") + "\n";
}

/** The id of the video in a YouTube link, or null. */
export function videoId(link: string): string | null {
  const address = `https://${/youtu(?:\.be|be\.com)\/\S+/.exec(link)?.[0]}`;
  if (!URL.canParse(address)) return null;
  const { hostname, pathname, searchParams } = new URL(address);
  const id = pathname === "/watch" ? searchParams.get("v") : (hostname === "youtu.be" ? /^\/([^/]+)/ : /^\/(?:embed|shorts|live|v)\/([^/]+)/).exec(pathname)?.[1];
  return /^[\w-]{11}/.exec(id ?? "")?.[0] ?? null;
}
