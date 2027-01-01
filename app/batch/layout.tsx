import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Batch Convert Files to Markdown as One ZIP | ILoveMD",
  description: "Convert many PDF, Word, Excel, CSV, JSON and HTML files to Markdown at once and download them in one ZIP. Runs in your browser.",
  canonical: "/batch",
  keywords: ["batch Markdown converter", "bulk PDF to Markdown", "convert many files to Markdown"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
