import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Toaster } from "sonner";
import { getSiteUrl } from "@/lib/utils";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "TOEIC Master VN — Luyện thi TOEIC Reading & Từ vựng trực tuyến",
    template: "%s | TOEIC Master VN",
  },
  description:
    "Nền tảng luyện thi TOEIC trực tuyến giao diện tiếng Việt với 5.000 câu hỏi Reading (Part 5, 6, 7), 15.000 từ vựng kiểu Quizlet (Flashcard, Quiz, Game, quét PDF), chấm điểm ước tính và biểu đồ tiến bộ.",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "TOEIC Master VN",
    title: "TOEIC Master VN — Luyện thi TOEIC Reading & Từ vựng trực tuyến",
    description:
      "5.000 câu hỏi Reading (Part 5, 6, 7), 15.000 từ vựng với Flashcard, 5 chế độ kiểm tra, trò chơi & scan PDF giáo viên.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} scroll-smooth`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("toeic-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme:dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground">
        {children}
        <Toaster position="top-right" richColors closeButton />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
