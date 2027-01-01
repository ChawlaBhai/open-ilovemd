import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert HTML to Markdown Online | ILoveMD",
  description: "Upload an HTML file or paste HTML code and get clean Markdown, without scripts, styles and clutter. Runs in your browser.",
  canonical: "/html-to-md",
  keywords: ["HTML to Markdown", "convert HTML to MD", "paste HTML to Markdown"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
