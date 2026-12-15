import { ImageResponse } from "next/og";

// The card shown when the site's link is shared (LinkedIn, Slack, iMessage...). Static: built once at deploy.
export const alt = "Daily Market Brief: Macro & Equity Research Dashboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const bars = [38, 52, 44, 61, 57, 72, 66, 84, 78, 96];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(160deg, #0d1626 0%, #080d17 60%)",
          color: "#e7edf6",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "rgba(106,165,255,0.16)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="36" height="36" viewBox="0 0 32 32">
              <path d="M5 23 12 15l5 4L27 8" fill="none" stroke="#6aa5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>Daily Market Brief</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
            <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }}>
              Macro & equity research, every morning.
            </div>
            <div style={{ fontSize: 26, color: "#a2afc3", marginTop: 24, lineHeight: 1.4 }}>
              Economic regime · recession odds · sector rotation · one graded stock call per sector each day
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 220 }}>
            {bars.map((h, i) => (
              <div
                key={i}
                style={{
                  width: 18,
                  height: `${h}%`,
                  borderRadius: 4,
                  background: i === bars.length - 1 ? "#6aa5ff" : "rgba(106,165,255,0.28)",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
