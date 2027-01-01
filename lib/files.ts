/** The ending of a file name, with the dot, in small letters. */
export const endingOf = (name: string) => (/\.[^./\\]+$/.exec(name)?.[0] ?? "").toLowerCase();

/** Names for a ZIP where every file keeps its own place: report.pdf and report.docx must not both become report.md. */
export function mdNames(names: string[]): string[] {
  const base = (n: string) => n.replace(/\.[^/.]+$/, "") || n;
  const count = new Map<string, number>();
  for (const n of names) { const b = base(n).toLowerCase(); count.set(b, (count.get(b) ?? 0) + 1); }
  const used = new Set<string>();
  return names.map((n) => {
    const b = base(n), end = endingOf(n).slice(1);
    const first = count.get(b.toLowerCase())! > 1 && end ? `${b} (${end})` : b;
    let out = first;
    for (let i = 2; used.has(out.toLowerCase()); i++) out = `${first} ${i}`;
    used.add(out.toLowerCase());
    return `${out}.md`;
  });
}

/** Does this file fit what the tool takes? `accept` is the list from the file picker. */
export const fits = (name: string, accept: string) => accept.split(",").map((x) => x.trim().toLowerCase()).filter((x) => x.startsWith(".")).includes(endingOf(name));
