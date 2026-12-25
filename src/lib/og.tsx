// Images shown when a public page is shared, plus the home-screen icon.
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const Mark = ({ size, radius }: { size: number; radius: number }) => (
  <div style={{ width: size, height: size, borderRadius: radius, background: "#163c3a", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="#f7f5ec" strokeWidth="2" strokeLinecap="round">
      <path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3" />
    </svg>
  </div>
);

export const appIcon = (size: number) => new ImageResponse(<Mark size={size} radius={0} />, { width: size, height: size });

export const ogImage = (title: string, outputs: string) =>
  new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#f5f3eb", color: "#163c3a" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 44 }}>
          <Mark size={76} radius={19} />
          RecordCraft
        </div>
        <div style={{ display: "flex", fontSize: 84, lineHeight: 1.1, letterSpacing: "-0.03em", maxWidth: 980 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 32, color: "#6b7770" }}>{outputs}</div>
      </div>
    ),
    OG_SIZE,
  );
