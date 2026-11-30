import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const VIOLET = "#6a4ff0";
const BLACK = "#0e0e0e";

// Paper-like grain so the flat lime reads as print, not a screen fill.
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

// 9:16 poster-style story inviting UGC creators, showing the real accounts on the site.
// Text stays clear of the top and bottom ~220px that Instagram covers.
export const CreatorStory = () => (
  <AbsoluteFill style={{ background: LIME, overflow: "hidden", direction: "rtl" }}>
    {/* Giant outlined "UGC" running behind everything, like a street poster. */}
    <div
      style={{
        position: "absolute", top: 520, left: -60, fontFamily: DISPLAY, fontSize: 760, lineHeight: 0.8, color: "transparent",
        WebkitTextStroke: `4px ${BLACK}`, opacity: 0.12, transform: "rotate(-90deg) translateX(-40px)", transformOrigin: "left top", direction: "ltr",
      }}
    >
      UGC
    </div>
    {/* Black tape strips. */}
    <div style={{ position: "absolute", top: 150, left: -40, right: -40, height: 64, background: BLACK, transform: "rotate(-4deg)", display: "flex", alignItems: "center", overflow: "hidden" }}>
      <span style={{ whiteSpace: "nowrap", fontFamily: DISPLAY, fontSize: 40, color: LIME, direction: "ltr", letterSpacing: 2 }}>
        {"UGC CREATORZ  ✦  ".repeat(8)}
      </span>
    </div>
    <AbsoluteFill style={{ backgroundImage: GRAIN, opacity: 0.35, mixBlendMode: "multiply" }} />

    <div style={{ position: "absolute", top: 300, left: 70, right: 70, textAlign: "center" }}>
      <span style={{ display: "inline-block", transform: "rotate(-3deg)", background: BLACK, color: LIME, fontFamily: BODY, fontWeight: 700, fontSize: 30, padding: "10px 28px", borderRadius: 999 }}>
        يا صانع محتوى UGC 👋
      </span>
      <div style={{ fontFamily: DISPLAY, fontSize: 150, lineHeight: 1.02, color: BLACK, marginTop: 28 }}>
        شغلك يستاهل
        <br />
        <span style={{ background: BLACK, color: LIME, padding: "0 30px", borderRadius: 18, display: "inline-block", transform: "rotate(2deg)", marginTop: 10 }}>يتشاف</span>
      </div>
    </div>

    {/* Real accounts on the site: creators and brands, as their own share cards. */}
    <div style={{ position: "absolute", top: 830, left: 70, width: 940 }}>
      <div style={{ textAlign: "center", marginBottom: 22 }}>
        <span style={{ background: VIOLET, color: "#fff", fontFamily: BODY, fontWeight: 700, fontSize: 26, padding: "10px 26px", borderRadius: 999 }}>
          صناع محتوى وبراندات حقيقيين على المنصة ✓
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {["toqa-card.png", "rio-card.png", "shrouk-card.png", "youssef-card.png"].map((f, i) => (
          <div
            key={f}
            style={{
              borderRadius: 22, overflow: "hidden", border: `4px solid ${BLACK}`,
              boxShadow: `10px 10px 0 ${BLACK}`, transform: `rotate(${i % 2 === 0 ? -1.5 : 1.5}deg)`,
            }}
          >
            <Img src={staticFile(`story/${f}`)} style={{ width: "100%", display: "block" }} />
          </div>
        ))}
      </div>
    </div>

    <div style={{ position: "absolute", top: 1425, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 16 }}>
      {["ارفع شغلك", "حط سعرك", "البراندات توصلك"].map((t) => (
        <span key={t} style={{ fontFamily: BODY, fontWeight: 700, fontSize: 30, color: BLACK, background: "transparent", border: `3px solid ${BLACK}`, padding: "10px 24px", borderRadius: 999 }}>
          {t}
        </span>
      ))}
    </div>

    <div style={{ position: "absolute", top: 1530, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 32, color: BLACK }}>
        مجاني · <span style={{ direction: "ltr", unicodeBidi: "isolate" }}>0%</span> عمولة · كل مصر
      </div>
      <div
        style={{
          fontFamily: BODY, fontWeight: 700, fontSize: 42, color: LIME, background: BLACK, padding: "16px 44px", borderRadius: 999,
          direction: "ltr", boxShadow: `8px 8px 0 ${VIOLET}`,
        }}
      >
        ugccreatorz.com ←
      </div>
    </div>
  </AbsoluteFill>
);
