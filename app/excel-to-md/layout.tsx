import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert Excel and CSV to Markdown Tables | ILoveMD",
  description: "Turn XLSX, XLS and CSV files into clean Markdown tables, one per sheet. Free, and your file stays in your browser.",
  canonical: "/excel-to-md",
  keywords: ["Excel to Markdown", "CSV to Markdown", "XLSX to Markdown table"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
