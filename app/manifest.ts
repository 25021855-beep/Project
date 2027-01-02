import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TOEIC Master VN — Luyện thi TOEIC Reading & Từ vựng",
    short_name: "TOEIC Master",
    description:
      "5.000 câu hỏi Reading (Part 5, 6, 7), 15.000 từ vựng kiểu Quizlet (Flashcard, SM-2, Quiz, Game) và quét PDF tài liệu giáo viên.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#3142c4",
    lang: "vi",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
