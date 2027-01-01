import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert Markdown to Word DOCX | ILoveMD",
  description: "Write or paste Markdown and download a real Word file with headings, tables, lists and pictures.",
  canonical: "/md-to-docx",
  keywords: ["Markdown to Word", "Markdown to DOCX", "MD to DOCX converter"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
