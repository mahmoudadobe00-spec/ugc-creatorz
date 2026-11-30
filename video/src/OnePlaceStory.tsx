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

const ROLES = [
  { icon: "🏷️", label: "البراندات" },
  { icon: "🎬", label: "صناع المحتوى" },
  { icon: "📸", label: "المصورين" },
];

// Calm text story for Instagram and Facebook: warm paper, dark ink, one lime accent.
// Everything sits between ~250px from the top and ~250px from the bottom, clear of the app's buttons.
export const OnePlaceStory = () => (
  <AbsoluteFill style={{ background: PAPER, direction: "rtl", overflow: "hidden" }}>
    <AbsoluteFill style={{ backgroundImage: GRAIN, opacity: 0.18, mixBlendMode: "multiply" }} />
    {/* Two quiet circles meeting in the middle: the idea of people meeting in one place. */}
    <div style={{ position: "absolute", width: 760, height: 760, borderRadius: "50%", border: `2px solid ${INK}14`, left: -120, top: 560 }} />
    <div style={{ position: "absolute", width: 760, height: 760, borderRadius: "50%", border: `2px solid ${INK}14`, right: -120, top: 560 }} />

    <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontSize: 40, color: INK, direction: "ltr", letterSpacing: 1 }}>
      UGC <span style={{ color: OLIVE }}>CREATORZ</span>
    </div>

    <div style={{ position: "absolute", top: 380, left: 80, right: 80, textAlign: "center" }}>
      <div style={{ fontFamily: DISPLAY, fontSize: 132, lineHeight: 1.05, color: INK }}>
        مكان واحد
        <br />
        بيجمع{" "}
        <span style={{ position: "relative", display: "inline-block" }}>
          <span style={{ position: "absolute", left: -10, right: -10, bottom: 18, height: 40, background: LIME, borderRadius: 8, zIndex: 0 }} />
          <span style={{ position: "relative" }}>الكل</span>
        </span>{" "}
        🤝
      </div>
    </div>

    <div style={{ position: "absolute", top: 760, left: 90, right: 90, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      {ROLES.map((r, i) => (
        <React.Fragment key={r.label}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 150, height: 150, borderRadius: "50%", background: "#fffdf8", border: `2px solid ${INK}1f`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, boxShadow: "0 12px 30px rgba(60,50,30,.10)",
              }}
            >
              {r.icon}
            </div>
            <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 32, color: INK }}>{r.label}</span>
          </div>
          {i < ROLES.length - 1 && <div style={{ flex: 1, margin: "0 18px 50px", borderTop: `3px dashed ${INK}40` }} />}
        </React.Fragment>
      ))}
    </div>

    <div style={{ position: "absolute", top: 1060, left: 90, right: 90, textAlign: "center", fontFamily: BODY, color: INK }}>
      <div style={{ fontSize: 40, fontWeight: 700 }}>من إسكندرية لأسوان.</div>
      <div style={{ fontSize: 38, lineHeight: 1.65, marginTop: 34, color: INK }}>
        اللي محتاج شغل <b>يلاقيه</b>،
        <br />
        واللي محتاج حد يشتغل <b>يلاقيه</b>.
      </div>
      <div style={{ margin: "40px auto 0", width: 120, borderTop: `3px solid ${INK}` }} />
      <div style={{ fontSize: 36, marginTop: 34, color: MUTED }}>من غير وسيط، ومن غير عمولة.</div>
    </div>

    <div style={{ position: "absolute", top: 1560, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 42, color: PAPER, background: INK, padding: "18px 48px", borderRadius: 999, direction: "ltr" }}>
        ugccreatorz.com
      </div>
    </div>
  </AbsoluteFill>
);
