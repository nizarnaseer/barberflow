import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface SearchResult {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
  url: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();

  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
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
    const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
    if (!match) {
      return NextResponse.json({ results: [] });
    }

    const data = JSON.parse(match[1]);
    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents ?? [];

    const results: SearchResult[] = [];
    for (const sec of sections) {
      const items = sec?.itemSectionRenderer?.contents ?? [];
      for (const item of items) {
        const v = item?.videoRenderer;
        if (!v?.videoId) continue;

        const title =
          v.title?.runs?.map((r: { text: string }) => r.text).join("") ??
          "Untitled";
        const channel =
          v.ownerText?.runs?.map((r: { text: string }) => r.text).join("") ??
          "YouTube";
        const duration = v.lengthText?.simpleText ?? "LIVE";
        const thumbnail =
          v.thumbnail?.thumbnails?.[0]?.url ??
          `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

        results.push({
          videoId: v.videoId,
          title,
          channel,
          duration,
          thumbnail,
          url: `https://www.youtube.com/watch?v=${v.videoId}`,
        });

        if (results.length >= 6) break;
      }
      if (results.length >= 6) break;
    }

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
