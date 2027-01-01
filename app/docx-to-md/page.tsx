import { Metadata } from "next";
import { constructMetadata, generateSoftwareAppSchema, generateBreadcrumbSchema } from "@/lib/seo";
import DocxToMdClient from "./DocxToMdClient";

export const metadata: Metadata = constructMetadata({
  title: "Convert Word DOCX to Markdown Online — Free, DOCX to MD | ILoveMD",
  description:
    "Free Word DOCX to Markdown Converter. Transform Microsoft Word documents into clean GFM Markdown headings, list items, bold/italic text, and tables for LLM prompts and RAG vector DBs.",
  canonical: "/docx-to-md",
  keywords: [
    "DOCX to Markdown",
    "Word to Markdown converter",
    "convert DOCX to MD",
    "Word docx to GFM",
    "DOCX to RAG Markdown",
    "ILoveMD",
  ],
});

export default function DocxToMdPage() {
  const appSchema = generateSoftwareAppSchema({
    name: "Word DOCX to Markdown Converter",
    description: "Convert Microsoft Word .docx files into clean GFM Markdown headings, paragraphs, lists, and tables for LLMs and RAG pipelines.",
    url: "/docx-to-md",
  });

  const breadcrumbs = generateBreadcrumbSchema([
    { name: "Home", item: "/" },
    { name: "DOCX to Markdown", item: "/docx-to-md" },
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
      <DocxToMdClient />
    </>
  );
}
