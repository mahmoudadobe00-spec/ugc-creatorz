import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const VIOLET = "#7b61ff";
const INK = "#f5f5f0";

// 9:16 story inviting UGC creators, with a real profile's share card. Text stays clear of the
// top and bottom ~220px that Instagram covers.
export const CreatorStory = () => (
  <AbsoluteFill style={{ background: "#0b0b0b", overflow: "hidden", direction: "rtl" }}>
    <div style={{ position: "absolute", width: 900, height: 900, borderRadius: "50%", filter: "blur(170px)", opacity: 0.35, background: LIME, right: -300, top: -250 }} />
    <div style={{ position: "absolute", width: 900, height: 900, borderRadius: "50%", filter: "blur(170px)", opacity: 0.45, background: VIOLET, left: -350, bottom: -200 }} />
    <AbsoluteFill
      style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
      }}
    />

    <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontSize: 52, color: INK, direction: "ltr" }}>
      UGC <span style={{ color: LIME }}>CREATORZ</span>
    </div>

    <div style={{ position: "absolute", top: 330, left: 70, right: 70, textAlign: "center" }}>
      <span style={{ display: "inline-block", transform: "rotate(-3deg)", background: VIOLET, color: "#fff", fontFamily: BODY, fontWeight: 700, fontSize: 30, padding: "10px 28px", borderRadius: 999 }}>
        يا صانع محتوى UGC 👋
      </span>
      <div style={{ fontFamily: DISPLAY, fontSize: 150, lineHeight: 1.02, color: INK, marginTop: 28 }}>
        شغلك يستاهل
        <br />
        <span style={{ color: LIME }}>يتشاف</span>
      </div>
    </div>

    {/* Real accounts on the site: creators and brands, as their own share cards. */}
    <div style={{ position: "absolute", top: 830, left: 70, width: 940 }}>
      <div style={{ textAlign: "center", marginBottom: 22 }}>
        <span style={{ background: LIME, color: "#0e0e0e", fontFamily: BODY, fontWeight: 700, fontSize: 26, padding: "10px 26px", borderRadius: 999 }}>
          صناع محتوى وبراندات حقيقيين على المنصة ✓
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {["toqa-card.png", "rio-card.png", "shrouk-card.png", "youssef-card.png"].map((f, i) => (
          <div
            key={f}
            style={{
              borderRadius: 22, overflow: "hidden", border: `3px solid ${i === 0 ? LIME : "#ffffff30"}`,
              boxShadow: "0 24px 50px rgba(0,0,0,.6)", transform: `rotate(${i % 2 === 0 ? -1.5 : 1.5}deg)`,
            }}
          >
            <Img src={staticFile(`story/${f}`)} style={{ width: "100%", display: "block" }} />
          </div>
        ))}
      </div>
    </div>

    <div style={{ position: "absolute", top: 1420, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 16 }}>
      {["ارفع شغلك", "حط سعرك", "البراندات توصلك"].map((t) => (
        <span key={t} style={{ fontFamily: BODY, fontWeight: 700, fontSize: 30, color: INK, background: "#ffffff14", border: "2px solid #ffffff26", padding: "12px 24px", borderRadius: 999 }}>
          {t}
        </span>
      ))}
    </div>

    <div style={{ position: "absolute", top: 1530, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 32, color: INK }}>
        مجاني · <span style={{ color: LIME }}><span style={{ direction: "ltr", unicodeBidi: "isolate" }}>0%</span> عمولة</span> · كل مصر
      </div>
      <div
        style={{
          fontFamily: BODY, fontWeight: 700, fontSize: 42, color: "#0e0e0e", background: LIME, padding: "16px 44px", borderRadius: 999,
          direction: "ltr", boxShadow: `0 16px 40px rgba(0,0,0,.5), 0 0 60px ${LIME}55`,
        }}
      >
        ugccreatorz.com ←
      </div>
    </div>
  </AbsoluteFill>
);
