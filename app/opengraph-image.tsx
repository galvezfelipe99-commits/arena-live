import { ImageResponse } from "next/og";

export const alt = "ARENA OS — Organiza cualquier competencia. En vivo.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STEPS = ["01 Elige disciplina", "02 Votación live", "03 Llaves auto", "04 Ranking global"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#050608",
          backgroundImage:
            "radial-gradient(circle at 12% 85%, rgba(62,207,142,0.28), transparent 45%), radial-gradient(circle at 90% 10%, rgba(229,184,75,0.28), transparent 45%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 14,
                background: "linear-gradient(135deg, #F6D365, #D4AF37, #B8860B)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 36,
                fontWeight: 800,
                color: "#050608",
              }}
            >
              A
            </div>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>
              ARENA<span style={{ color: "#E5B84B", marginLeft: 12 }}>OS</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 20px",
              borderRadius: 999,
              border: "2px solid rgba(62,207,142,0.5)",
              color: "#3ECF8E",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 3,
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 999, background: "#3ECF8E" }} />
            EN VIVO • SUPABASE REALTIME
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>
            ORGANIZA CUALQUIER
          </div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>
            COMPETENCIA.<span style={{ color: "#E5B84B", marginLeft: 22 }}>EN VIVO.</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {STEPS.map((s, i) => (
            <div
              key={s}
              style={{
                display: "flex",
                padding: "12px 20px",
                borderRadius: 999,
                background: "#131822",
                border: "1px solid rgba(255,255,255,0.12)",
                fontSize: 22,
                fontWeight: 600,
                color: i === 3 ? "#E5B84B" : "#CBD5E1",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
