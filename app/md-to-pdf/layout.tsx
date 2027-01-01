import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert Markdown to PDF | ILoveMD",
  description: "Write or paste Markdown and download a PDF with real text, tables and links. Works with Hindi and other scripts.",
  canonical: "/md-to-pdf",
  keywords: ["Markdown to PDF", "MD to PDF converter", "export Markdown PDF"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
