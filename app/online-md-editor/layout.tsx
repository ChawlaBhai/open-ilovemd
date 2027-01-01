import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Online Markdown Editor & RAG Studio | ILoveMD",
  description: "Edit Markdown in tabs with a live preview, token estimates, clean-up, redaction and export to PDF, Word and Excel. Saved in your browser.",
  canonical: "/online-md-editor",
  keywords: ["online Markdown editor", "RAG Studio", "Markdown token estimate", "Markdown redaction"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
