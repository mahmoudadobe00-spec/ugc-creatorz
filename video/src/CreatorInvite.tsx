import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: FONT } = loadReadex("normal", { weights: ["400", "500", "700"], subsets: ["arabic", "latin"] });

const PAPER = "#f4f1ea";
const CARD = "#fffdf9";
const INK = "#191917";
const MUTED = "#76716a";
const LINE = "#191917";
const OLIVE = "#56650f";
const BLUE = "#0095F6";

// The site's blue check for accounts the admins marked as trusted.
const BlueCheck = ({ size = 30 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} style={{ flexShrink: 0 }}>
    <path
      fill={BLUE}
      d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
    />
    <path d="m8.5 12.2 2.4 2.4 4.6-4.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Two real creators from the site (both carry the blue check), shown with their consent.
const CREATORS = [
  { photo: "invite/toqa.webp", name: "تقي اسامة", place: "القاهرة", tags: ["تجميل", "عناية بالبشرة", "موضة"], price: "يبدأ من 800 ج.م" },
  { photo: "invite/tarek.webp", name: "Tarek Ali", place: "المنصورة", tags: ["أكل ومطاعم", "تكنولوجيا", "رياضة"], price: "السعر حسب الطلب" },
];

const FACTS = [
  { k: "0%", v: "عمولة على شغلك" },
  { k: "مباشر", v: "تواصل وعروض من البراندات" },
  { k: "أولوية", v: "للأعضاء الأوائل في الظهور" },
];

// Personal WhatsApp invite for creators the owner knows. Calm 4:5 card, no emoji.
export const CreatorInvite = () => (
  <AbsoluteFill style={{ background: PAPER, direction: "rtl", fontFamily: FONT, color: INK }}>
    <div style={{ position: "absolute", inset: 56, border: `1.5px solid ${LINE}22`, borderRadius: 28 }} />

    <div style={{ position: "absolute", top: 104, left: 112, right: 112, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 22, fontWeight: 500, color: MUTED, letterSpacing: 0.5 }}>دعوة خاصة</span>
      <span style={{ fontSize: 24, fontWeight: 700, direction: "ltr", letterSpacing: 2 }}>
        UGC <span style={{ color: OLIVE }}>CREATORZ</span>
      </span>
    </div>

    <div style={{ position: "absolute", top: 180, left: 112, right: 112 }}>
      <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.22, letterSpacing: -0.5 }}>
        البراندات بتدوّر
        <br />
        على صناع محتوى زيك.
      </div>
      <div style={{ fontSize: 29, lineHeight: 1.6, marginTop: 18, color: MUTED, maxWidth: 780 }}>
        اعمل بروفايلك على UGC Creatorz، وخلّي شغلك وأسعارك قدام البراندات مباشرة.
      </div>
    </div>

    <div style={{ position: "absolute", top: 478, left: 112, right: 112, display: "flex", gap: 32 }}>
      {CREATORS.map((c) => (
        <div key={c.name} style={{ flex: 1, background: CARD, borderRadius: 26, overflow: "hidden", border: `1.5px solid ${LINE}14`, boxShadow: "0 14px 34px rgba(40,34,20,.08)" }}>
          <div style={{ height: 300, overflow: "hidden" }}>
            <Img src={staticFile(c.photo)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%" }} />
          </div>
          <div style={{ padding: "22px 26px 26px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 32, fontWeight: 700 }}>{c.name}</span>
              <BlueCheck />
            </div>
            <div style={{ fontSize: 22, color: MUTED, marginTop: 4 }}>صانع محتوى UGC · {c.place}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
              {c.tags.map((t) => (
                <span key={t} style={{ fontSize: 19, padding: "5px 14px", borderRadius: 999, border: `1.5px solid ${LINE}1f` }}>
                  {t}
                </span>
              ))}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 18 }}>{c.price}</div>
          </div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", top: 1040, left: 112, right: 112, display: "flex", borderTop: `1.5px solid ${LINE}1f`, paddingTop: 30 }}>
      {FACTS.map((f, i) => (
        <div key={f.v} style={{ flex: 1, paddingInlineStart: i ? 26 : 0, borderInlineStart: i ? `1.5px solid ${LINE}1f` : "none" }}>
          <div style={{ fontSize: 36, fontWeight: 700, direction: f.k === "0%" ? "ltr" : "rtl", textAlign: "right" }}>{f.k}</div>
          <div style={{ fontSize: 21, color: MUTED, marginTop: 4, lineHeight: 1.45 }}>{f.v}</div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", bottom: 100, left: 112, right: 112, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 22, color: MUTED }}>مجاني بالكامل · من أي مكان</span>
      <span style={{ fontSize: 30, fontWeight: 700, direction: "ltr" }}>ugccreatorz.com</span>
    </div>
  </AbsoluteFill>
);
