import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const videoId = (searchParams.get("v") ?? "").trim();

  if (!videoId) {
    return NextResponse.json({ related: [] });
  }

  try {
    const res = await fetch(
      `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        cache: "no-store",
      }
    );

    const html = await res.text();
    const ids = new Set<string>();
    const regex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(html)) !== null) {
      if (m[1] && m[1] !== videoId) {
        ids.add(m[1]);
      }
      if (ids.size >= 15) break;
    }

    return NextResponse.json({ related: Array.from(ids) });
  } catch {
    return NextResponse.json({ related: [] });
  }
}
