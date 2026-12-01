import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import { isIP, type LookupFunction } from "node:net";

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

// The connection itself goes only to an address that was checked as public,
// so a name that resolves differently later (DNS rebinding) still can't reach an internal one.
const safeLookup: LookupFunction = (host, options, callback) => {
  dnsLookup(host, { ...options, all: true }, (err, addrs: LookupAddress[]) => {
    if (err) return callback(err, "", 4);
    const list = addrs ?? [];
    if (!list.length || list.some((a) => privateIp(a.address))) return callback(new Error("private address"), "", 4);
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

// GET a public https page through safeLookup; resolves with status, headers and up to `max` bytes of body.
function getPinned(url: URL, max: number): Promise<{ status: number; location: string | null; type: string; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        headers: { "user-agent": "Mozilla/5.0 (compatible; UGCCreatorzBot/1.0; +https://ugccreatorz.com)", accept: "text/html" },
        timeout: 3000,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : null;
        const type = String(res.headers["content-type"] ?? "");
        if (status >= 300 || !type.includes("text/html")) {
          res.destroy();
          return resolve({ status, location, type, body: "" });
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          body += chunk;
          if (body.length >= max || body.includes("</head>")) res.destroy();
        });
        res.on("close", () => resolve({ status, location, type, body }));
        res.on("error", () => resolve({ status, location, type, body }));
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

async function pageImage(url: string): Promise<string | null> {
  try {
    let target = new URL(url);
    for (let hop = 0; hop < 3; hop++) {
      // Addresses typed as numbers skip the DNS lookup, so they're checked here too.
      const host = target.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
      if (target.protocol !== "https:" || PRIVATE_HOST.test(host) || (isIP(host) && privateIp(host))) return null;
      const res = await getPinned(target, 300_000);
      if (res.status >= 300 && res.status < 400 && res.location) {
        target = new URL(res.location, target);
        continue;
      }
      if (res.status !== 200 || !res.type.includes("text/html")) return null;
      const html = res.body;
      const tag = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*>/i)?.[0];
      const content = tag?.match(/content=["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g, "&");
      if (!content) return null;
      const img = new URL(content, target);
      return img.protocol === "https:" ? img.href : null;
    }
  } catch {}
  return null;
}

const TINTS = ["#2e2e36", "#e0294f", "#3a3a35", "#f3d32a"];
export const tintFor = (seed: string) => TINTS[[...seed].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
