import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert JSON and XML to Markdown | ILoveMD",
  description: "Turn JSON lists into Markdown tables, and other JSON or XML into tidy code blocks for AI prompts.",
  canonical: "/json-to-md",
  keywords: ["JSON to Markdown", "XML to Markdown", "JSON to Markdown table"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
