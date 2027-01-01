import { NextRequest, NextResponse } from "next/server";
import { videoId } from "@/lib/transcript";

/**
 * The title and channel of a video, from YouTube's public oEmbed address.
 * YouTube does not give captions to servers, so there is never a transcript here: people bring it themselves on /youtube-to-md.
 * The empty fields stay because the browser extension reads them.
 */
export async function GET(req: NextRequest) {
  const id = videoId(req.nextUrl.searchParams.get("url") ?? "");
  if (!id) return NextResponse.json({ error: "That doesn't look like a YouTube video link." }, { status: 400 });

  let title = "", author = "";
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, { signal: AbortSignal.timeout(6000) });
    if (r.status === 404 || r.status === 400) return NextResponse.json({ error: "YouTube doesn't know this video. Check the link." }, { status: 404 });
    if (r.ok) {
      const o = await r.json();
      title = String(o.title ?? "");
      author = String(o.author_name ?? "");
    }
  } catch {}
  return NextResponse.json({ videoId: id, title, author, description: "", lengthSeconds: 0, publishDate: "", transcript: [], hasTranscript: false });
}
