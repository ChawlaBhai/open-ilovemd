import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Chrome Extension: Web Page to Markdown | ILoveMD",
  description: "Turn the page you are reading, a selection or a local file into Markdown from your browser toolbar.",
  canonical: "/extension",
  keywords: ["Markdown Chrome extension", "web page to Markdown extension", "save page as Markdown"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
