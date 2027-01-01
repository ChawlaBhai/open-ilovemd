import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "YouTube Transcript to Markdown | ILoveMD",
  description: "Paste a YouTube transcript or a subtitle file and get Markdown with the title, the channel and a heading for every minute.",
  canonical: "/youtube-to-md",
  keywords: ["YouTube to Markdown", "YouTube transcript Markdown", "SRT to Markdown"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
