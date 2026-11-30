import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const PANEL = 384;
const BAND = 128;
const topOf = (i: number) => i * (PANEL + BAND);
const shadow = "0 3px 0 rgba(0,0,0,.55), 0 0 24px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.9)";

// Four real screens of the site stacked like film stills, with credit-style captions in the black bands between them.
const PANELS = [
  { src: "hero.png", pos: "center" },
  { src: "creators.png", pos: "center 40%" },
  { src: "toqa.png", pos: "center 30%" },
  { src: "steps.png", pos: "center" },
];

function Seam({ band, children }: { band: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "absolute", top: topOf(band) + PANEL, left: 0, right: 0, height: BAND, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 4, textShadow: shadow,
      }}
    >
      {children}
    </div>
  );
}

export const Story = () => (
  <AbsoluteFill style={{ background: "#0b0b0b" }}>
    {PANELS.map((p, i) => (
      <div key={p.src} style={{ position: "absolute", top: topOf(i), left: 0, width: 1080, height: PANEL, overflow: "hidden" }}>
        <Img src={staticFile(`story/${p.src}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: p.pos }} />
        {/* Darken the edges so the captions on the seams stay readable. */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 78%, rgba(0,0,0,.45) 100%)" }} />
      </div>
    ))}

    <Seam band={0}>
      <div style={{ fontFamily: DISPLAY, fontSize: 74, lineHeight: 1, color: "#fff", direction: "ltr" }}>
        UGC <span style={{ color: LIME }}>CREATORZ</span>
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 24, color: "#fff", direction: "rtl" }}>أول منصة تجمع صناع محتوى UGC في مصر</div>
    </Seam>

    <Seam band={1}>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 22, color: "#fff", letterSpacing: 1, direction: "rtl" }}>بروفايلات حقيقية · أسعار واضحة · كل مصر</div>
      <div style={{ fontFamily: DISPLAY, fontSize: 66, lineHeight: 1.05, color: "#fff", direction: "rtl" }}>
        ارفع شغلك <span style={{ color: LIME }}>واتشاف</span>
      </div>
    </Seam>

    <Seam band={2}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, direction: "rtl" }}>
      <div style={{ fontFamily: DISPLAY, fontSize: 60, lineHeight: 1.05, color: "#fff", direction: "rtl", display: "flex", alignItems: "center", gap: 22 }}>
        <span style={{ color: LIME }}>0%</span> عمولة · مجاني
      </div>
      <div
        style={{
          fontFamily: BODY, fontWeight: 700, fontSize: 30, color: "#0e0e0e", background: LIME, padding: "8px 26px", borderRadius: 999,
          direction: "ltr", textShadow: "none", boxShadow: "0 8px 30px rgba(0,0,0,.6)",
        }}
      >
        ugccreatorz.com
      </div>
      </div>
    </Seam>
  </AbsoluteFill>
);
