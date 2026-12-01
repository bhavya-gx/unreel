export type ReelProvider = "instagram" | "youtube" | "tiktok";
export type ReelLink = { provider: ReelProvider; id: string; url: string; key: string };

/** Identity, not tracking parameters or case-folded paths, defines a video. */
export function parseReelUrl(input: string): ReelLink {
  if (input.length > 2048) throw new Error("That link is too long.");
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    throw new Error("Paste a full public Instagram, TikTok or YouTube video link.");
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port)
    throw new Error("Use a secure https:// video link without login details.");
  const host = u.hostname.toLowerCase();
  let id: string | undefined;
  if (
    ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"].includes(host)
  ) {
    id = host.endsWith("youtu.be")
      ? u.pathname.slice(1)
      : u.pathname === "/watch"
        ? (u.searchParams.get("v") ?? undefined)
        : u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)\/?$/)?.[1];
    if (id && /^[\w-]{11}$/.test(id))
      return {
        provider: "youtube",
        id,
        url: `https://www.youtube.com/watch?v=${id}`,
        key: `v2:youtube:${id}`,
      };
  }
  if (["instagram.com", "www.instagram.com", "m.instagram.com"].includes(host)) {
    const m = u.pathname.match(/^\/(reel|reels|p)\/([A-Za-z0-9_-]{5,64})\/?$/);
    if (m) {
      id = m[2]!;
      return {
        provider: "instagram",
        id,
        url: `https://www.instagram.com/${m[1] === "p" ? "p" : "reel"}/${id}/`,
        key: `v2:instagram:${id}`,
      };
    }
  }
  if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) {
    const m = u.pathname.match(/^\/@([A-Za-z0-9._-]{1,64})\/video\/(\d{10,30})\/?$/);
    if (m) {
      id = m[2]!;
      return {
        provider: "tiktok",
        id,
        url: `https://www.tiktok.com/@${m[1]}/video/${id}`,
        key: `v2:tiktok:${id}`,
      };
    }
  }
  if (["vm.tiktok.com", "vt.tiktok.com"].includes(host))
    throw new Error(
      "Open the TikTok short link first, then copy the full @creator/video link from your browser.",
    );
  throw new Error("Use a public Instagram post/reel, YouTube video or full TikTok video link.");
}

export function safeReelEmbed(input: string): string | null {
  try {
    const r = parseReelUrl(input);
    if (r.provider === "youtube") return `https://www.youtube-nocookie.com/embed/${r.id}`;
    if (r.provider === "instagram") return `${r.url}embed`;
    return null;
  } catch {
    return null;
  }
}

export function safeReelLink(input: string): string | null {
  try {
    return parseReelUrl(input).url;
  } catch {
    return null;
  }
}
