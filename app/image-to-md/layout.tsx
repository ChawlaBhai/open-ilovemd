import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Image to Markdown with OCR | ILoveMD",
  description: "Read the text in a PNG, JPG or WebP picture and get it as Markdown. The picture is read in your browser.",
  canonical: "/image-to-md",
  keywords: ["image to Markdown", "OCR to Markdown", "screenshot to text"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
