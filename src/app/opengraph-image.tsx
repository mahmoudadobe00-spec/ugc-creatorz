import { ImageResponse } from "next/og";

// The picture shown when the site link is shared on WhatsApp, Facebook, etc.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "UGC Creatorz";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0e0e0e",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          color: "#f5f5f0",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 110, fontWeight: 800, letterSpacing: -2 }}>
          UGC&nbsp;<span style={{ color: "#c6f432" }}>CREATORZ</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 40, color: "#b9b9b0" }}>
          UGC creators &amp; photographers across Egypt
        </div>
        <div style={{ display: "flex", marginTop: 48, gap: 16 }}>
          <div style={{ display: "flex", background: "#c6f432", color: "#0e0e0e", padding: "14px 28px", borderRadius: 999, fontSize: 32, fontWeight: 700 }}>
            0% commission
          </div>
          <div style={{ display: "flex", background: "#7b61ff", color: "#ffffff", padding: "14px 28px", borderRadius: 999, fontSize: 32, fontWeight: 700 }}>
            27 governorates
          </div>
        </div>
      </div>
    ),
    size,
  );
}
