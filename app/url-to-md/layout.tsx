import { constructMetadata } from "@/lib/seo";

// The page itself runs in the browser and can't carry its own title.
export const metadata = constructMetadata({
  title: "Convert a Web Page URL to Markdown | ILoveMD",
  description: "Paste a web address and get the page's main text as clean Markdown, without menus, ads and footers.",
  canonical: "/url-to-md",
  keywords: ["URL to Markdown", "website to Markdown", "web page to MD"],
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
