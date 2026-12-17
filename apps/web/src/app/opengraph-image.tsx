import { ImageResponse } from "next/og";

export const alt = "Stream Follows: red social para crear y crecer en todas tus redes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", padding: 90, background: "#ffffff", color: "#0f1419" }}>
        <div style={{ display: "flex", fontSize: 34, color: "#1f4fd8" }}>Stream Follows</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 76, lineHeight: 1.1, letterSpacing: -2 }}>Que nadie juegue ni cree en solitario.</div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 32, color: "#5b6472" }}>Comparte lo que creas, en cualquier red</div>
      </div>
    ),
    size,
  );
}
