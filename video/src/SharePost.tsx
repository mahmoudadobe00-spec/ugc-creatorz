import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const VIOLET = "#7b61ff";
const INK = "#f5f5f0";
const BG = "#0b0b0b";

// The link preview a profile gets on WhatsApp, drawn with a placeholder person ("اسمك هنا").
function PreviewCard() {
  const chip = (t: string, bg = "#1c1c1c", color = INK) => (
    <span style={{ background: bg, color, fontFamily: DISPLAY, fontSize: 17, padding: "4px 12px", borderRadius: 999 }}>{t}</span>
  );
  return (
    <div style={{ position: "relative", width: 524, height: 275, background: "#0e0e0e", overflow: "hidden", direction: "rtl" }}>
      <div style={{ position: "absolute", left: -55, top: -75, width: 200, height: 200, borderRadius: "50%", background: VIOLET }} />
      <div style={{ position: "absolute", right: -50, bottom: -85, width: 140, height: 140, borderRadius: "50%", background: LIME }} />
      <div style={{ position: "absolute", left: 30, top: 58, width: 150, height: 150, borderRadius: "50%", border: `5px solid ${LIME}`, background: "#1a1a1a", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 47, top: 28, width: 56, height: 56, borderRadius: "50%", background: "#3a3a3a" }} />
        <div style={{ position: "absolute", left: 22, top: 92, width: 106, height: 90, borderRadius: "50% 50% 0 0", background: "#3a3a3a" }} />
      </div>
      <div style={{ position: "absolute", right: 28, top: 44, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, width: 300 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {chip("صانع محتوى")}
          {chip("موثّق", LIME, "#0e0e0e")}
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: 46, color: INK, lineHeight: 1.1 }}>اسمك هنا</div>
        <div style={{ display: "flex", gap: 6 }}>
          {chip("تجميل", "#1c1c1c", "#b9b9b0")}
          {chip("ريفيو", "#1c1c1c", "#b9b9b0")}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {chip("القاهرة")}
          {chip("يبدأ من 1500 جنيه", VIOLET, "#fff")}
        </div>
      </div>
      <div style={{ position: "absolute", left: 30, bottom: 16, fontFamily: DISPLAY, fontSize: 18, color: INK, direction: "ltr" }}>
        UGC <span style={{ color: LIME }}>CREATORZ</span>
      </div>
    </div>
  );
}

// A WhatsApp-style outgoing message carrying the profile link.
function ChatBubble() {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, transform: "rotate(-4deg)", width: 540 }}>
      <div
        style={{
          background: "#005c4b", borderRadius: 26, borderTopRightRadius: 6, padding: 8, direction: "rtl",
          boxShadow: `0 40px 90px rgba(0,0,0,0.7), 0 0 110px ${LIME}26`,
        }}
      >
        <div style={{ borderRadius: 18, overflow: "hidden", background: "#0b3d33" }}>
          <PreviewCard />
          <div style={{ padding: "14px 18px 16px", fontFamily: BODY }}>
            <div style={{ fontWeight: 700, fontSize: 22, color: INK }}>اسمك هنا · صانع محتوى UGC في القاهرة</div>
            <div style={{ fontSize: 18, color: "#9fc9bf", marginTop: 4, direction: "ltr", textAlign: "right" }}>ugc-creatorz.vercel.app</div>
          </div>
        </div>
        <div style={{ padding: "12px 12px 30px", fontFamily: BODY, fontSize: 23, color: INK, lineHeight: 1.6 }}>
          ده بروفايلي على UGC Creatorz، فيه شغلي وأسعاري 👇
          <div style={{ color: "#53bdeb", direction: "ltr", textAlign: "right" }}>ugc-creatorz.vercel.app/u/…</div>
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: -20, bottom: -48, background: VIOLET, color: "#fff", fontFamily: BODY, fontWeight: 700,
          fontSize: 28, padding: "16px 30px", borderRadius: 999, transform: "rotate(4deg)", boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
        }}
      >
        شارك بروفايلك ↗
      </div>
    </div>
  );
}

export const SharePost = () => {
  const points = ["زرار واحد من بروفايلك", "صورتك وأسعارك بتظهر مع اللينك", "ابعته واتساب أو فيسبوك"];
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", filter: "blur(150px)", opacity: 0.35, background: LIME, right: -200, top: -250 }} />
      <div style={{ position: "absolute", width: 700, height: 700, borderRadius: "50%", filter: "blur(150px)", opacity: 0.45, background: VIOLET, left: -250, bottom: -300 }} />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div style={{ position: "absolute", left: 60, right: 60, top: 64, direction: "rtl", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span style={{ background: LIME, color: "#0e0e0e", fontFamily: BODY, fontWeight: 700, fontSize: 26, padding: "10px 24px", borderRadius: 999 }}>
            جديد على الموقع ✨
          </span>
          <div style={{ fontFamily: DISPLAY, fontSize: 112, lineHeight: 1.02, color: INK, marginTop: 30 }}>
            شغلك كله في <span style={{ color: LIME }}>لينك</span>
          </div>
        </div>
      </div>

      <ChatBubble />

      <div style={{ position: "absolute", right: 60, top: 400, width: 380, direction: "rtl", display: "flex", flexDirection: "column", gap: 24 }}>
        {points.map((pt) => (
          <div key={pt} style={{ display: "flex", alignItems: "flex-start", gap: 16, fontFamily: BODY, fontWeight: 700, fontSize: 31, color: INK, lineHeight: 1.35 }}>
            <span style={{ width: 44, height: 44, borderRadius: 22, background: LIME, color: "#0e0e0e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0, marginTop: 2 }}>
              ✓
            </span>
            {pt}
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", right: 60, bottom: 64, direction: "rtl", display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 52, color: INK, direction: "ltr" }}>
          UGC <span style={{ color: LIME }}>CREATORZ</span>
        </div>
        <span style={{ background: "#ffffff14", border: "2px solid #ffffff22", color: INK, fontFamily: BODY, fontWeight: 700, fontSize: 28, padding: "10px 24px", borderRadius: 999, direction: "ltr" }}>
          ugc-creatorz.vercel.app
        </span>
      </div>
    </AbsoluteFill>
  );
};
