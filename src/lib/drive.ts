// Reads a public Google Drive folder ("anyone with the link") without an API key,
// through Drive's embedded folder view. Goes one level into subfolders.

export type DriveFile = { id: string; name: string; folder: string; kind: "image" | "video" | "other"; thumb: string | null };

const ID = /^[A-Za-z0-9_-]{10,100}$/;

export function driveFolderId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/|open\?id=|embeddedfolderview\?id=)([A-Za-z0-9_-]+)/);
  return m && ID.test(m[1]) ? m[1] : null;
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const VIDEO = /\.(mp4|mov|m4v|avi|mkv|webm|3gp)$/i;
const IMAGE = /\.(jpe?g|png|webp|heic|heif|gif)$/i;

async function readFolder(id: string) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, {
    headers: { "user-agent": "Mozilla/5.0", "accept-language": "en" },
    redirect: "follow",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const html = (await res.text()).slice(0, 2_000_000);
  return html.split('<div class="flip-entry"').slice(1).map((entry) => {
    const href = entry.match(/href="(https:\/\/drive\.google\.com\/[^"]+)"/)?.[1] ?? "";
    const name = decode(entry.match(/flip-entry-title">([^<]+)/)?.[1] ?? "").trim();
    const type = entry.match(/\/type\/([a-z]+\/[^"/]+)"/)?.[1] ?? "";
    const thumb = entry.match(/<img src="(https:\/\/lh3\.googleusercontent\.com\/[^"]+)"/)?.[1] ?? null;
    const folder = href.match(/\/folders\/([A-Za-z0-9_-]+)/)?.[1];
    const file = href.match(/\/file\/d\/([A-Za-z0-9_-]+)/)?.[1];
    return { folder, file, name, type, thumb };
  });
}

// Up to 60 files, from the folder and up to 12 of its subfolders. Null when the folder can't be read (private or wrong link).
export async function listDriveFolder(rootId: string): Promise<DriveFile[] | null> {
  const root = await readFolder(rootId);
  if (!root) return null;
  const files: DriveFile[] = [];
  const add = (e: { file?: string; name: string; type: string; thumb: string | null }, folder: string) => {
    if (!e.file || files.length >= 60) return;
    const kind = e.type.startsWith("video/") || VIDEO.test(e.name) ? "video" : e.type.startsWith("image/") || IMAGE.test(e.name) ? "image" : "other";
    files.push({ id: e.file, name: e.name, folder, kind, thumb: e.thumb });
  };
  root.forEach((e) => add(e, ""));
  const subfolders = root.filter((e) => e.folder).slice(0, 12);
  const inner = await Promise.all(subfolders.map((f) => readFolder(f.folder!).catch(() => null)));
  inner.forEach((list, i) => list?.forEach((e) => add(e, subfolders[i].name)));
  return files;
}

export const driveFileUrl = (id: string) => `https://drive.google.com/file/d/${id}/view`;
