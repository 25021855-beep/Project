import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "42px",
          background: "linear-gradient(135deg, #312e81 0%, #3730a3 55%, #4f46e5 100%)",
          color: "#ffffff",
          fontSize: "84px",
          fontWeight: 800,
          letterSpacing: "-0.04em",
          fontFamily: "sans-serif",
        }}
      >
        TM
      </div>
    ),
    { width: 192, height: 192 }
  );
}
