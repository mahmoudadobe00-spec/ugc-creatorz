// Turns a portfolio link into a platform name and, when possible, a thumbnail image.

export function platformOf(url: string): string {
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  if (host.includes("tiktok")) return "TikTok";
  if (host.includes("instagram")) return "Instagram";
  if (host.includes("youtube") || host === "youtu.be") return "YouTube";
  if (host.includes("facebook") || host === "fb.watch") return "Facebook";
  if (host.includes("drive.google")) return "Drive";
  return "لينك";
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export async function thumbnailOf(url: string): Promise<string | null> {
  const yt = youtubeId(url);
  if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;

  if (platformOf(url) === "TikTok") {
    try {
      const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { thumbnail_url?: string };
      return data.thumbnail_url?.startsWith("https://") ? data.thumbnail_url : null;
    } catch {
      return null;
    }
  }
  return null;
}

const TINTS = ["#2a2a2a", "#7b61ff", "#3a3a35", "#c6f432"];
export const tintFor = (seed: string) => TINTS[[...seed].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
