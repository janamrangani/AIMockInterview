import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The icon a phone shows when someone saves the site to their home screen.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "#050810" }}>
        {[98, 26, 52, 26, 98].map((height, i) => (
          <div key={i} style={{ width: 13, height, borderRadius: 7, background: "#4da3ff" }} />
        ))}
      </div>
    ),
    size,
  );
}
