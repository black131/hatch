import { ImageResponse } from "next/og";
import appConfig from "@/app.config";

/** Link preview for WhatsApp, LinkedIn and the like. */
export const alt = `${appConfig.name} — ${appConfig.tagline.tr}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, color: "white", background: "linear-gradient(135deg, #4f46e5, #312e81)" }}>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 700 }}>{appConfig.name}</div>
        <div style={{ display: "flex", fontSize: 72, lineHeight: 1.15, maxWidth: 980 }}>{appConfig.tagline.tr}</div>
        <div style={{ display: "flex", fontSize: 32, opacity: 0.85 }}>{appConfig.domain}</div>
      </div>
    ),
    size,
  );
}
