import { Metadata } from "next";
import { constructMetadata, generateSoftwareAppSchema, generateBreadcrumbSchema } from "@/lib/seo";
import PdfToMdClient from "./PdfToMdClient";

export const metadata: Metadata = constructMetadata({
  title: "Convert PDF to Markdown Online — Free, PDF to MD | ILoveMD",
  description:
    "Free PDF to Markdown Converter. Extract PDF document text, headings, lists, and tables into clean GFM Markdown optimized for LLMs, RAG vector DBs, and AI Agents. Your file is read in your browser.",
  canonical: "/pdf-to-md",
  keywords: [
    "PDF to Markdown",
    "PDF to MD converter",
    "convert PDF to Markdown",
    "extract PDF text to Markdown",
    "PDF to GFM",
    "PDF to LLM prompt",
    "PDF to RAG Markdown",
    "ILoveMD",
  ],
});

export default function PdfToMdPage() {
  const appSchema = generateSoftwareAppSchema({
    name: "PDF to Markdown Converter",
    description: "Extract document structure, headings, page boundaries, and tables from PDF files into clean Markdown for LLMs and RAG vector DBs.",
    url: "/pdf-to-md",
  });

  const breadcrumbs = generateBreadcrumbSchema([
    { name: "Home", item: "/" },
    { name: "PDF to Markdown", item: "/pdf-to-md" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <PdfToMdClient />
    </>
  );
}
