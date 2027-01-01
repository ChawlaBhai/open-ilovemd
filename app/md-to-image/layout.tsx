import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Markdown to PNG Image Card | ILoveMD",
  description: "Turn a Markdown snippet or code block into a PNG card for posts, slides and READMEs.",
  canonical: "/md-to-image",
  keywords: ["Markdown to image", "Markdown to PNG", "code snippet image"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
