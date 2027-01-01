import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { constructMetadata } from "@/lib/seo";

export const metadata = constructMetadata({
  title: "Privacy: your files stay with you | ILoveMD",
  description: "What happens to your files and links, what stays in your browser, and how to check it yourself.",
  canonical: "/privacy",
  keywords: ["ILoveMD privacy", "in-browser conversion"],
});

const parts: { title: string; text: React.ReactNode }[] = [
  { title: "Your files", text: "PDF, Word, Excel, CSV, JSON, XML, HTML and picture files are opened and converted by your browser, in memory. They are not uploaded. A converted file is gone when you close the tab." },
  {
    title: "Check it yourself",
    text: "Press F12 (on a Mac, Cmd+Option+I), open the Network panel and clear it. Now convert a file. The lines that appear are this site fetching its own readers, each with a GET request. Click through them: none carries your file, its name or its text.",
  },
  {
    title: "When something does go out",
    text: (
      <>
        <Link href="/url-to-md" className="underline">Web Page to Markdown</Link> sends the address you type to the server of this site, and that server fetches the page. <Link href="/youtube-to-md" className="underline">YouTube to Markdown</Link> sends the video&apos;s address, to ask YouTube for its title. If a document or your Markdown shows a picture from another website, your browser loads it from there, as it would on any page.
      </>
    ),
  },
  { title: "What stays in this browser", text: "Studio keeps your documents in this browser until you close their tab in Studio or clear the site's data. The choice between light and dark is kept too, and the English data for reading pictures. None of it is sent anywhere." },
  { title: "What is not here", text: "No account, no analytics, no cookies, no ads. Whoever hosts this site can see ordinary request details, such as your IP address." },
  { title: "Before you share", text: "Redact finds emails, phone numbers, tax IDs, card numbers and passwords by their shape. It can miss things. Read the result before you hand it to anybody." },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f9] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="border border-black dark:border-zinc-600 bg-white dark:bg-[#121215] p-6 sm:p-10 space-y-8">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight font-mono text-black dark:text-white">
            Your files <span className="font-serif-editorial italic font-normal">stay with you.</span>
          </h1>
          {parts.map((p) => (
            <section key={p.title} className="space-y-2">
              <h2 className="font-mono font-bold text-sm uppercase text-black dark:text-white">{p.title}</h2>
              <p className="text-sm sm:text-base leading-relaxed text-zinc-700 dark:text-zinc-300">{p.text}</p>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
