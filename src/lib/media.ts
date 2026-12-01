import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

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
  if (host.includes("behance")) return "Behance";
  if (host.includes("supabase.co")) return "صورة";
  return "لينك";
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export async function thumbnailOf(url: string): Promise<string | null> {
  if (url.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`)) return url;
  const drive = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/)?.[1];
  if (drive) return `https://drive.google.com/thumbnail?id=${drive}&sz=w640`;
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
  return pageImage(url);
}

// Any other public page (Canva, Behance, a personal site…): its preview image (og:image), when it has one.
// The address is typed by users, so only public https hosts are fetched, with a short timeout and a size cap.
const PRIVATE_HOST = /^(localhost|.*\.(local|internal|localhost)|\d+\.\d+\.\d+\.\d+|\[.*\])$/i;

// Every address the name points to must be on the public internet (no loopback, private, link-local or carrier ranges).
function privateIp(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/i, "");
  if (isIP(v4) === 4) {
    const [a, b] = v4.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const v6 = ip.toLowerCase();
  return v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("::ffff:");
}

async function publicHost(host: string): Promise<boolean> {
  try {
    const addrs = await lookup(host.replace(/\.$/, ""), { all: true });
    return addrs.length > 0 && !addrs.some((a) => privateIp(a.address));
  } catch {
    return false;
  }
}

async function pageImage(url: string): Promise<string | null> {
  try {
    let target = new URL(url);
    for (let hop = 0; hop < 3; hop++) {
      if (target.protocol !== "https:" || PRIVATE_HOST.test(target.hostname.replace(/\.$/, "")) || !(await publicHost(target.hostname))) return null;
      const res = await fetch(target, {
        redirect: "manual",
        headers: { "user-agent": "Mozilla/5.0 (compatible; UGCCreatorzBot/1.0; +https://ugccreatorz.com)", accept: "text/html" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(3000),
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        target = new URL(res.headers.get("location")!, target);
        continue;
      }
      if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html") || !res.body) return null;
      // The preview tags sit in the page head: read at most the first 300 KB.
      const reader = res.body.getReader();
      let html = "";
      const decoder = new TextDecoder();
      while (html.length < 300_000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += decoder.decode(value, { stream: true });
        if (html.includes("</head>")) break;
      }
      reader.cancel().catch(() => {});
      const tag = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*>/i)?.[0];
      const content = tag?.match(/content=["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g, "&");
      if (!content) return null;
      const img = new URL(content, target);
      return img.protocol === "https:" ? img.href : null;
    }
  } catch {}
  return null;
}

const TINTS = ["#2a2a2a", "#7b61ff", "#3a3a35", "#c6f432"];
export const tintFor = (seed: string) => TINTS[[...seed].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
