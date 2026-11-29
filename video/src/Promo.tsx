import React from "react";
import {
  AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { loadFont as loadLalezar } from "@remotion/google-fonts/Lalezar";
import { loadFont as loadReadex } from "@remotion/google-fonts/ReadexPro";

const { fontFamily: DISPLAY } = loadLalezar("normal", { weights: ["400"], subsets: ["arabic", "latin"] });
const { fontFamily: BODY } = loadReadex("normal", { weights: ["400", "700"], subsets: ["arabic", "latin"] });

const LIME = "#c6f432";
const VIOLET = "#7b61ff";
const INK = "#f5f5f0";
const BG = "#0b0b0b";
const RED = "#ff4d4d";

// Scene timing (30 fps, 42 s total)
const S = {
  hook: [0, 160],
  problems: [160, 190],
  reveal: [350, 100],
  showcase: [450, 600],
  benefits: [1050, 120],
  cta: [1170, 90],
} as const;
export const PROMO_FRAMES = 1260;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

/* ───────── shared pieces ───────── */

function Background() {
  const f = useCurrentFrame();
  const a = f / 90;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 900, height: 900, borderRadius: "50%", filter: "blur(160px)", opacity: 0.35,
          background: LIME, left: 300 + Math.cos(a) * 260, top: 200 + Math.sin(a * 0.8) * 300,
        }}
      />
      <div
        style={{
          position: "absolute", width: 900, height: 900, borderRadius: "50%", filter: "blur(170px)", opacity: 0.4,
          background: VIOLET, left: -250 + Math.sin(a * 0.7) * 220, top: 1100 + Math.cos(a * 0.9) * 260,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
          backgroundPosition: `0 ${(f * 1.2) % 90}px`,
        }}
      />
    </AbsoluteFill>
  );
}

// Words that rise in one after another.
function Words({ text, start = 0, size = 96, color = INK, stagger = 4, font = DISPLAY, lineHeight = 1.15 }: {
  text: string; start?: number; size?: number; color?: string; stagger?: number; font?: string; lineHeight?: number;
}) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = text.split("\n");
  let i = 0;
  return (
    <div style={{ direction: "rtl", textAlign: "center", fontFamily: font, fontSize: size, color, lineHeight }}>
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.28}px` }}>
          {line.split(" ").map((w, wi) => {
            const k = i++;
            const s = spring({ frame: f - start - k * stagger, fps, config: { damping: 14, mass: 0.7 } });
            const hl = w.startsWith("*");
            return (
              <span
                key={wi}
                style={{
                  display: "inline-block",
                  opacity: s,
                  transform: `translateY(${(1 - s) * 70}px) scale(${0.85 + s * 0.15})`,
                  color: hl ? LIME : undefined,
                }}
              >
                {hl ? w.slice(1) : w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Pill({ children, bg = LIME, color = "#0e0e0e", size = 40 }: { children: React.ReactNode; bg?: string; color?: string; size?: number }) {
  return (
    <span style={{ display: "inline-block", background: bg, color, fontFamily: BODY, fontWeight: 700, fontSize: size, padding: `${size * 0.35}px ${size * 0.8}px`, borderRadius: 999 }}>
      {children}
    </span>
  );
}

/* ───────── 1. Hook: comment chaos ───────── */

const COMMENTS = [
  { t: "ابعتلي", x: 120, y: 330, r: -6 },
  { t: "Check DM", x: 600, y: 420, r: 5 },
  { t: "Details?", x: 180, y: 1350, r: 4 },
  { t: "كام الميزانية؟", x: 560, y: 1250, r: -4 },
  { t: "ابعتلي", x: 640, y: 1520, r: 6 },
  { t: "مقابل جيفت بس؟", x: 90, y: 560, r: 3 },
  { t: "Requirements?", x: 500, y: 640, r: -5 },
  { t: "محدش رد", x: 200, y: 1600, r: -3 },
  { t: "Interested", x: 600, y: 300, r: 2 },
  { t: "ابعتلي", x: 350, y: 1450, r: -8 },
];

function Hook() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [140, 160], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      {COMMENTS.map((c, i) => {
        const s = spring({ frame: f - 4 - i * 5, fps, config: { damping: 11 } });
        const shake = Math.sin((f + i * 13) / 3) * 2;
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: c.x, top: c.y, transform: `scale(${s}) rotate(${c.r + shake}deg)`, opacity: s,
              background: "#1c1c1c", border: "2px solid #333", borderRadius: 28, padding: "18px 30px",
              fontFamily: BODY, fontSize: 40, color: "#d9d9d0", direction: "rtl", boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
            }}
          >
            <span style={{ display: "inline-block", width: 18, height: 18, borderRadius: 9, background: VIOLET, marginLeft: 14 }} />
            {c.t}
          </div>
        );
      })}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
        <div style={{ background: "rgba(11,11,11,0.78)", padding: "50px 40px", borderRadius: 48 }}>
          <Words text={"لسه بتدوّر على شغل\n*UGC في *الكومنتات؟"} start={45} size={110} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/* ───────── 2. Problems ───────── */

const PROBLEMS = [
  "80% من الطلبات من غير سعر",
  "شغل بجيفت من غير ما تعرف",
  "بوستات من سطر: Details?",
  "مفيش أي ضمان لحقك",
];

function Problems() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [170, 190], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90, opacity: out }}>
      <div style={{ width: "100%" }}>
        <Words text={"حللنا جروبات الـ UGC\nوشكاوى *صناع *المحتوى"} start={0} size={78} font={DISPLAY} />
        <div style={{ height: 70 }} />
        {PROBLEMS.map((p, i) => {
          const s = spring({ frame: f - 30 - i * 18, fps, config: { damping: 15 } });
          const strike = interpolate(f, [30 + i * 18 + 14, 30 + i * 18 + 26], [0, 100], clamp);
          return (
            <div
              key={p}
              style={{
                direction: "rtl", display: "flex", alignItems: "center", gap: 28, marginBottom: 28,
                background: "#161616", border: "2px solid #2a2a2a", borderRadius: 36, padding: "34px 40px",
                transform: `translateX(${(1 - s) * -600}px)`, opacity: s,
              }}
            >
              <span style={{ width: 70, height: 70, borderRadius: 35, background: RED, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: BODY, fontWeight: 700, fontSize: 44, flexShrink: 0 }}>
                ✕
              </span>
              <span style={{ position: "relative", fontFamily: BODY, fontWeight: 700, fontSize: 50, color: INK }}>
                {p}
                <span style={{ position: "absolute", right: 0, top: "52%", height: 5, width: `${strike}%`, background: RED, borderRadius: 3 }} />
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

/* ───────── 3. Reveal ───────── */

function Reveal() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flash = interpolate(f, [0, 6, 18], [0, 1, 0], clamp);
  const s = spring({ frame: f - 4, fps, config: { damping: 9, mass: 0.8 } });
  const out = interpolate(f, [85, 100], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out }}>
      <AbsoluteFill style={{ background: LIME, opacity: flash }} />
      <div style={{ transform: `scale(${0.4 + s * 0.6}) rotate(${(1 - s) * -8}deg)`, textAlign: "center" }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 170, color: INK, lineHeight: 1 }}>
          UGC <span style={{ color: LIME }}>CREATORZ</span>
        </div>
        <div style={{ height: 40 }} />
        <Words text={"المنصة اللي اتبنت على *مشاكلك"} start={22} size={70} font={BODY} />
      </div>
    </AbsoluteFill>
  );
}

/* ───────── 4. Showcase: the site inside a phone ───────── */

const SCREENS = [
  { file: "home.png", h: 6264, scroll: [0, 2200], caption: "صناع محتوى *حقيقيين\nبصورهم وأسعارهم", chips: ["موثّق بالبطاقة", "تقييمات حقيقية"] },
  { file: "profile.png", h: 4968, scroll: [0, 1700], caption: "بروفايلك = *أعمالك\nوأسعارك ولهجاتك", chips: ["فيديوهاتك", "يبدأ من …"] },
  { file: "jobs.png", h: 4968, scroll: [250, 2300], caption: "كل طلب *بسعره\nومقابله واضح", chips: ["مدفوع بس", "عاجل", "تعاون شهري"] },
  { file: "job.png", h: 5400, scroll: [0, 2000], caption: "حقوق الاستخدام\nمكتوبة *من *الأول", chips: ["نشر عادي ولا إعلانات", "شات ودفعات متسجلة"] },
];
const PER = 150;

function Phone({ file, h, scroll, local }: { file: string; h: number; scroll: readonly number[]; local: number }) {
  const W = 700;
  const screenH = 1220;
  const scale = W / 1080;
  const y = interpolate(local, [10, PER - 10], scroll as number[], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <div
      style={{
        width: W + 36, height: screenH + 36, borderRadius: 86, background: "#050505", padding: 18,
        boxShadow: `0 60px 120px rgba(0,0,0,0.7), 0 0 0 3px #2a2a2a, 0 0 120px ${LIME}33`,
      }}
    >
      <div style={{ width: W, height: screenH, borderRadius: 70, overflow: "hidden", position: "relative", background: BG }}>
        <Img src={staticFile(`shots/${file}`)} style={{ width: W, height: h * scale, transform: `translateY(${-y * scale}px)` }} />
        <div style={{ position: "absolute", top: 18, left: "50%", marginLeft: -80, width: 160, height: 40, borderRadius: 20, background: "#000" }} />
      </div>
    </div>
  );
}

function Showcase() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = Math.min(SCREENS.length - 1, Math.floor(f / PER));
  const local = f - idx * PER;
  const sc = SCREENS[idx];
  const enter = spring({ frame: local, fps, config: { damping: 16 } });
  const leave = interpolate(local, [PER - 14, PER], [0, 1], clamp);
  const tilt = interpolate(local, [0, PER], [8, -8], clamp);
  const fadeAll = interpolate(f, [585, 600], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: fadeAll }}>
      <div style={{ position: "absolute", top: 120, width: "100%", padding: "0 60px" }} key={`cap-${idx}`}>
        <Words text={sc.caption} start={0} size={88} />
      </div>
      <div
        style={{
          position: "absolute", top: 470, perspective: 1800,
          transform: `translateX(${(1 - enter) * 900 - leave * 900}px)`,
          opacity: enter * (1 - leave),
        }}
      >
        <div style={{ transform: `rotateY(${tilt}deg) rotateX(4deg)` }}>
          <Phone file={sc.file} h={sc.h} scroll={sc.scroll} local={local} />
        </div>
      </div>
      {sc.chips.map((c, i) => {
        const s = spring({ frame: local - 20 - i * 10, fps, config: { damping: 12 } });
        const left = i % 2 === 0;
        return (
          <div
            key={`${idx}-${c}`}
            style={{
              position: "absolute", top: 760 + i * 260, [left ? "left" : "right"]: 30,
              transform: `scale(${s}) rotate(${left ? -4 : 4}deg) translateY(${Math.sin((f + i * 20) / 12) * 8}px)`,
            } as React.CSSProperties}
          >
            <Pill bg={i === 1 ? VIOLET : LIME} color={i === 1 ? "#fff" : "#0e0e0e"} size={38}>{c}</Pill>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/* ───────── 5. Benefits ───────── */

function Benefits() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pct = Math.round(interpolate(f, [10, 45], [100, 0], { ...clamp, easing: ease }));
  const s = spring({ frame: f - 5, fps, config: { damping: 12 } });
  const out = interpolate(f, [105, 120], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80, opacity: out }}>
      <div style={{ textAlign: "center", transform: `scale(${0.8 + s * 0.2})`, opacity: s }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 240, color: LIME, lineHeight: 1 }}>{pct}%</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 90, color: INK }}>عمولة · ومجاني بالكامل</div>
      </div>
      <div style={{ height: 80 }} />
      <Words text={"ارفع شغلك · اعمل بروفايلك\nوسيبه… *والشغل *هيجيلك"} start={40} size={80} stagger={5} />
    </AbsoluteFill>
  );
}

/* ───────── 6. Call to action ───────── */

function CTA() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12 } });
  const pulse = 1 + Math.sin(f / 5) * 0.03;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 }}>
      <div style={{ fontFamily: DISPLAY, fontSize: 130, color: INK, opacity: s, transform: `translateY(${(1 - s) * 60}px)` }}>
        UGC <span style={{ color: LIME }}>CREATORZ</span>
      </div>
      <div style={{ height: 50 }} />
      <Words text={"سجّل دلوقتي واعمل بروفايلك"} start={6} size={70} font={BODY} />
      <div style={{ height: 60 }} />
      <div style={{ transform: `scale(${s * pulse})` }}>
        <Pill size={54}>ugc-creatorz.vercel.app</Pill>
      </div>
      <div style={{ position: "absolute", bottom: 120, fontFamily: BODY, fontSize: 34, color: "#9a9a92", opacity: interpolate(f, [20, 40], [0, 1], clamp), direction: "rtl" }}>
        تطوير Mahmoud Ali · Filmmaker · Video Editor
      </div>
    </AbsoluteFill>
  );
}

/* ───────── composition ───────── */

export const Promo = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Background />
    <Sequence from={S.hook[0]} durationInFrames={S.hook[1]}><Hook /></Sequence>
    <Sequence from={S.problems[0]} durationInFrames={S.problems[1]}><Problems /></Sequence>
    <Sequence from={S.reveal[0]} durationInFrames={S.reveal[1]}><Reveal /></Sequence>
    <Sequence from={S.showcase[0]} durationInFrames={S.showcase[1]}><Showcase /></Sequence>
    <Sequence from={S.benefits[0]} durationInFrames={S.benefits[1]}><Benefits /></Sequence>
    <Sequence from={S.cta[0]} durationInFrames={S.cta[1]}><CTA /></Sequence>
  </AbsoluteFill>
);
