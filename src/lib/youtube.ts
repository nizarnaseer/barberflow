export const DEFAULT_JAZZ_URL = "https://www.youtube.com/watch?v=Dx5qFachd3A";

export function extractYouTubeVideoId(rawUrl: string): string {
  const input = (rawUrl || DEFAULT_JAZZ_URL).trim();
  try {
    const u = new URL(input);
    const v = u.searchParams.get("v");
    if (v) return v;
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace(/^\//, "").split("/")[0] || "Dx5qFachd3A";
    }
    if (u.pathname.startsWith("/live/")) {
      return u.pathname.replace("/live/", "").split("/")[0] || "Dx5qFachd3A";
    }
    if (u.pathname.startsWith("/embed/")) {
      return u.pathname.replace("/embed/", "").split("/")[0] || "Dx5qFachd3A";
    }
  } catch {
    // Fallback
  }
  return "Dx5qFachd3A";
}

export function toYouTubeEmbedUrl(rawUrl: string, muted = true): string {
  const input = (rawUrl || DEFAULT_JAZZ_URL).trim();
  const muteFlag = muted ? "1" : "0";

  try {
    const u = new URL(input);
    const listId = u.searchParams.get("list");
    const videoId = u.searchParams.get("v");

    if (listId && !videoId) {
      return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1&mute=${muteFlag}&rel=1`;
    }

    let id = videoId;
    if (!id && u.hostname.includes("youtu.be")) {
      id = u.pathname.replace(/^\//, "").split("/")[0] || null;
    } else if (!id && u.pathname.startsWith("/live/")) {
      id = u.pathname.replace("/live/", "").split("/")[0] || null;
    } else if (!id && u.pathname.startsWith("/embed/")) {
      id = u.pathname.replace("/embed/", "").split("/")[0] || null;
    }

    if (id) {
      // If user didn't pass a specific playlist, use YouTube's RD<id> Mix so it auto-plays the next related song
      const effectiveList = listId ? listId : `RD${id}`;
      return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=${muteFlag}&list=${encodeURIComponent(effectiveList)}&rel=1`;
    }
  } catch {
    // Fallback to default jazz mix
  }

  return `https://www.youtube.com/embed/Dx5qFachd3A?autoplay=1&mute=${muteFlag}&list=RDDx5qFachd3A&rel=1`;
}
