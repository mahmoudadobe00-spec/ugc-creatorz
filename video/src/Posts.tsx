import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const VIOLET = "#7b61ff";
const INK = "#f5f5f0";
const BG = "#0b0b0b";

type Post = { kicker: string; title: string[]; points: string[]; shot: string; y: number; accent: string };

export const POSTS: Post[] = [
  {
    kicker: "للصناع والمصورين",
    title: ["كل طلب", "*بسعره"],
    points: ["الميزانية مكتوبة قدامك", "فلوس ولا جيفت؟ واضح", "فلتر: مدفوع بس"],
    shot: "jobs.png", y: 250, accent: LIME,
  },
  {
    kicker: "بروفايلك",
    title: ["شغلك", "*بيتكلم"],
    points: ["كل أعمالك في مكان واحد", "أسعارك بأي عملة", "لهجاتك وتوثيق بالبطاقة"],
    shot: "profile.png", y: 270, accent: VIOLET,
  },
  {
    kicker: "للبراندات والعملاء",
    title: ["حقك", "*محفوظ"],
    points: ["حقوق الاستخدام مكتوبة", "شات ودفعات متسجلة", "تقييمات بعد كل شغل"],
    shot: "job-open.png", y: 1150, accent: LIME,
  },
  {
    kicker: "مجاني بالكامل",
    title: ["0%", "*عمولة"],
    points: ["ارفع شغلك", "اعمل بروفايلك", "وسيبه… والشغل هيجيلك"],
    shot: "home.png", y: 270, accent: VIOLET,
  },
];

function Phone({ shot, y }: { shot: string; y: number }) {
  const W = 430;
  const scale = W / 1080;
  return (
    <div
      style={{
        position: "absolute", left: 70, top: 150, width: W + 28, height: 1000, borderRadius: 70, background: "#050505",
        padding: 14, transform: "rotate(-6deg)",
        boxShadow: `0 50px 100px rgba(0,0,0,0.7), 0 0 0 3px #2a2a2a, 0 0 120px ${LIME}2a`,
      }}
    >
      <div style={{ width: W, height: 972, borderRadius: 58, overflow: "hidden", position: "relative", background: BG }}>
        <Img src={staticFile(`shots/${shot}`)} style={{ width: W, transform: `translateY(${-y * scale}px)` }} />
        <div style={{ position: "absolute", top: 14, left: "50%", marginLeft: -60, width: 120, height: 32, borderRadius: 16, background: "#000" }} />
      </div>
    </div>
  );
}

export const FeaturePost = ({ index }: { index: number }) => {
  const p = POSTS[index];
  const accentText = p.accent === LIME ? "#0e0e0e" : "#fff";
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

      <Phone shot={p.shot} y={p.y} />

      <div style={{ position: "absolute", right: 70, top: 70, width: 470, direction: "rtl" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ background: p.accent, color: accentText, fontFamily: BODY, fontWeight: 700, fontSize: 26, padding: "10px 24px", borderRadius: 999 }}>
            {p.kicker}
          </span>
          <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 26, color: "#8a8a82" }}>0{index + 1} / 04</span>
        </div>

        <div style={{ fontFamily: DISPLAY, fontSize: 150, lineHeight: 1.02, color: INK, marginTop: 40 }}>
          {p.title.map((t) => (
            <div key={t} style={{ color: t.startsWith("*") ? LIME : INK }}>{t.replace("*", "")}</div>
          ))}
        </div>

        <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 20 }}>
          {p.points.map((pt) => (
            <div key={pt} style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: BODY, fontWeight: 700, fontSize: 32, color: INK }}>
              <span style={{ width: 44, height: 44, borderRadius: 22, background: LIME, color: "#0e0e0e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0 }}>
                ✓
              </span>
              {pt}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: "absolute", right: 70, bottom: 64, width: 470, direction: "rtl", display: "flex", flexDirection: "column", gap: 14,
          alignItems: "flex-start",
        }}
      >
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
