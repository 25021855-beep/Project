import { ImageResponse } from "next/og";

export const alt = "TOEIC Master VN — Luyện thi TOEIC Reading & 15.000 Từ vựng";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          background:
            "linear-gradient(135deg, #1e2a78 0%, #3142c4 52%, #4f46e5 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: "28px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "rgba(255,255,255,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
              }}
            >
              TM
            </div>
            TOEIC Master VN
          </div>
          <div
            style={{
              fontSize: "20px",
              background: "rgba(255,255,255,0.16)",
              padding: "10px 20px",
              borderRadius: "999px",
            }}
          >
            toeic-master-vn.vercel.app
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.12,
              maxWidth: "960px",
            }}
          >
            Luyện thi TOEIC Reading & 15.000 từ vựng kiểu Quizlet
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "rgba(255,255,255,0.88)",
              maxWidth: "900px",
            }}
          >
            5.000 câu hỏi Part 5, 6, 7 · Flashcard SM-2 · Game · Quét PDF giáo viên
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px" }}>
          {[
            { num: "5.000", label: "Câu Reading đã duyệt" },
            { num: "15.000", label: "Từ vựng 15 chủ đề" },
            { num: "5 + 2", label: "Kiểm tra & Trò chơi" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                display: "flex",
                flexDirection: "column",
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.22)",
                borderRadius: "16px",
                padding: "18px 28px",
              }}
            >
              <div style={{ fontSize: "34px", fontWeight: 800 }}>{stat.num}</div>
              <div style={{ fontSize: "18px", color: "rgba(255,255,255,0.82)" }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
