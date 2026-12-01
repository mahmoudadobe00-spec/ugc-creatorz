/* eslint-disable @next/next/no-img-element */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";
import { currencyName, isProviderRole } from "@/lib/constants";

// The card shown when someone shares a profile link on WhatsApp, Facebook, etc.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "بروفايل على UGC Creatorz";

const BRAND = "#e0294f";
const MAX_PHOTO = 5 * 1024 * 1024;

// The renderer lays words out left to right, so Arabic lines are built word by word from the right.
// Text with no Arabic in it (an English name) keeps its normal left-to-right order.
function Rtl({ text, gap = 12 }: { text: string; gap?: number }) {
  const arabic = /[؀-ۿ]/.test(text);
  return (
    <div style={{ display: "flex", flexDirection: arabic ? "row-reverse" : "row", flexWrap: "wrap", justifyContent: arabic ? "flex-start" : "flex-end", columnGap: gap }}>
      {text.split(/\s+/).filter(Boolean).map((w, i) => (
        <span key={i}>{w}</span>
      ))}
    </div>
  );
}

const ROLE_TEXT: Record<string, string> = {
  creator: "صانع محتوى", photographer: "مصور", client: "براند", guardian: "ولي أمر",
  scriptwriter: "كاتب سكريبت", copywriter: "كوبي رايتر", editor: "مونتير", voiceover: "فويس أوفر", designer: "مصمم جرافيك",
};
const ACCENT = "#f3d32a";

// The profile photo from our own storage, as a small PNG: the image renderer can't read WebP.
async function photo(url: string | null) {
  if (!url) return null;
  try {
    // Only our own storage: the column can be edited directly, so never fetch an arbitrary address.
    const u = new URL(url);
    if (u.protocol !== "https:" || u.hostname !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname) return null;
    if (!u.pathname.startsWith("/storage/v1/object/public/media/")) return null;
    const res = await fetch(u, { redirect: "error" });
    // Plain photos only (no SVG), at most 5 MB, and a pixel cap so a crafted file can't eat the memory.
    if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(res.headers.get("content-type") ?? "")) return null;
    if (Number(res.headers.get("content-length") ?? 0) > MAX_PHOTO) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_PHOTO) return null;
    const png = await sharp(buf, { limitInputPixels: 4096 * 4096, failOn: "error" }).resize(330, 330, { fit: "cover" }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function ProfileImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: p }, { count: works }, font] = await Promise.all([
    supabase
      .from("profiles")
      .select("role, full_name, brand_name, avatar_url, governorate, verification, trusted, starting_price, price_currency, skills, creator_details(niches), photographer_details(services)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("owner_id", id).is("child_id", null),
    readFile(join(process.cwd(), "src/assets/Lalezar-Regular.ttf")),
  ]);

  const name = p?.brand_name || p?.full_name || "UGC Creatorz";
  const isProvider = isProviderRole(p?.role);
  const pick = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v);
  const tags: string[] = (pick(p?.creator_details)?.niches ?? pick(p?.photographer_details)?.services ?? p?.skills ?? []).slice(0, 3);
  const avatar = await photo(p?.avatar_url ?? null);
  const pill = (text: string, bg: string, color: string) => (
    <div style={{ display: "flex", background: bg, color, padding: "10px 26px", borderRadius: 999, fontSize: 30 }}>
      <Rtl text={text} gap={9} />
    </div>
  );

  return new ImageResponse(
    (
      <div
        dir="rtl"
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#18181c",
          color: "#f4f2ee",
          fontFamily: "Lalezar",
          padding: 64,
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", left: -120, top: -160, width: 460, height: 460, borderRadius: 999, background: BRAND, display: "flex" }} />
        <div style={{ position: "absolute", right: -110, bottom: -190, width: 300, height: 300, borderRadius: 999, background: ACCENT, display: "flex" }} />

        <div style={{ display: "flex", flexDirection: "row-reverse", alignItems: "center", gap: 56, width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flex: 1, gap: 18 }}>
            <div style={{ display: "flex", flexDirection: "row-reverse", gap: 14 }}>
              {p?.role && ROLE_TEXT[p.role] && pill(ROLE_TEXT[p.role], "#222228", "#f4f2ee")}
              {p?.verification === "verified" && pill("هوية موثّقة", BRAND, "#ffffff")}
              {p?.trusted === "approved" && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#0095F6", color: "#fff", padding: "10px 22px", borderRadius: 999, fontSize: 30 }}>
                  <Rtl text="حساب موثوق" gap={9} />
                  <svg width="30" height="30" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="11" fill="#fff" />
                    <path d="m7.5 12.2 3 3 6-6.2" fill="none" stroke="#0095F6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </div>
            <div style={{ display: "flex", fontSize: name.length > 18 ? 76 : 96, lineHeight: 1.1 }}>
              <Rtl text={name} gap={name.length > 18 ? 20 : 26} />
            </div>
            {tags.length > 0 && (
              <div style={{ display: "flex", flexDirection: "row-reverse", gap: 12, fontSize: 30, color: "#a8a5ae" }}>
                {tags.map((t) => (
                  <div key={t} style={{ display: "flex", border: "2px solid #2e2e36", borderRadius: 999, padding: "6px 20px" }}>
                    <Rtl text={t} gap={8} />
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "row-reverse", gap: 14, marginTop: 10 }}>
              {p?.governorate && pill(p.governorate, "#222228", "#f4f2ee")}
              {isProvider && (works ?? 0) > 0 && pill(`${works} ${works === 1 ? "عمل" : "أعمال"}`, "#222228", "#f4f2ee")}
              {isProvider && p?.starting_price && pill(`يبدأ من ${Number(p.starting_price).toLocaleString("en-US")} ${currencyName(p.price_currency)}`, ACCENT, "#18181c")}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              width: 330,
              height: 330,
              borderRadius: 999,
              border: `10px solid ${BRAND}`,
              background: "#222228",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              fontSize: 170,
              color: BRAND,
            }}
          >
            {avatar ? <img src={avatar} alt="" width={330} height={330} style={{ objectFit: "cover" }} /> : name.trim().charAt(0)}
          </div>
        </div>

        <div style={{ position: "absolute", left: 64, bottom: 44, display: "flex", fontSize: 40 }}>
          UGC&nbsp;<span style={{ color: "#ff4d63" }}>creatorz</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Lalezar", data: font, style: "normal", weight: 400 }] },
  );
}
