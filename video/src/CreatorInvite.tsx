import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const PAPER = "#f3efe6";
const INK = "#1d1d1b";
const MUTED = "#6f6a60";
const OLIVE = "#5a6b12";
const LIME = "#c6f432";

const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

const POINTS = [
  { b: <>مجاني و<span style={{ unicodeBidi: "isolate", direction: "ltr" }}>0%</span> عمولة</>, t: "فلوس الشغل كلها ليك." },
  { b: "البراندات بتكلمك مباشرة", t: "محادثة وعروض وتفاوض جوه الموقع." },
  { b: "عضوية VIP للأوائل", t: "أولوية في الظهور والترويج والعروض الجاية." },
];

// Personal WhatsApp invite for creators the owner knows: a calm 4:5 card in the same paper style as the story.
export const CreatorInvite = () => (
  <AbsoluteFill style={{ background: PAPER, direction: "rtl", overflow: "hidden", fontFamily: BODY, color: INK }}>
    <AbsoluteFill style={{ backgroundImage: GRAIN, opacity: 0.18, mixBlendMode: "multiply" }} />
    <div style={{ position: "absolute", width: 640, height: 640, borderRadius: "50%", border: `2px solid ${INK}14`, left: -260, top: -220 }} />
    <div style={{ position: "absolute", width: 520, height: 520, borderRadius: "50%", border: `2px solid ${INK}14`, right: -200, bottom: -160 }} />

    <div style={{ position: "absolute", top: 80, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontSize: 36, direction: "ltr", letterSpacing: 1 }}>
      UGC <span style={{ color: OLIVE }}>CREATORZ</span>
    </div>

    <div style={{ position: "absolute", top: 170, left: 80, right: 80, textAlign: "center" }}>
      <div style={{ fontFamily: DISPLAY, fontSize: 112, lineHeight: 1.08 }}>
        شغلك يستاهل
        <br />
        <span style={{ position: "relative", display: "inline-block" }}>
          <span style={{ position: "absolute", left: -10, right: -10, bottom: 16, height: 36, background: LIME, borderRadius: 8 }} />
          <span style={{ position: "relative" }}>يتشاف</span>
        </span>{" "}
        🎬
      </div>
      <div style={{ fontSize: 36, lineHeight: 1.6, marginTop: 26, color: MUTED }}>
        اعمل بروفايلك وارفع أحسن شغلك،
        <br />
        والبراندات تلاقيك وتبعتلك عروض.
      </div>
    </div>

    {/* A sketch of a profile card: no real person, just the idea. */}
    <div
      style={{
        position: "absolute", top: 600, left: 150, right: 150, background: "#fffdf8", borderRadius: 36, padding: "30px 34px",
        border: `2px solid ${INK}1a`, boxShadow: "0 18px 40px rgba(60,50,30,.12)", display: "flex", alignItems: "center", gap: 26,
        transform: "rotate(-1.5deg)",
      }}
    >
      <div style={{ width: 110, height: 110, borderRadius: "50%", background: LIME, border: `5px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54 }}>
        ✨
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 46 }}>اسمك هنا</div>
        <div style={{ fontSize: 26, color: MUTED, marginTop: 2 }}>صانع محتوى UGC · ريفيو · Unboxing</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 22, color: MUTED }}>يبدأ من</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 40 }}>سعرك</div>
      </div>
    </div>

    <div style={{ position: "absolute", top: 830, left: 130, right: 130, display: "flex", flexDirection: "column", gap: 22 }}>
      {POINTS.map((p) => (
        <div key={p.t} style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: INK, color: LIME, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 700, flexShrink: 0 }}>
            ✓
          </div>
          <div style={{ fontSize: 32, lineHeight: 1.35 }}>
            <b>{p.b}</b>
            <span style={{ color: MUTED }}> · {p.t}</span>
          </div>
        </div>
      ))}
    </div>

    <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontWeight: 700, fontSize: 40, color: PAPER, background: INK, padding: "18px 48px", borderRadius: 999, direction: "ltr" }}>
        ugccreatorz.com
      </div>
    </div>
  </AbsoluteFill>
);
