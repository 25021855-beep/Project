"use client";

import { useState } from "react";
import {
  BarChart3,
  BookText,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Gamepad2,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PreviewTab = "reading" | "vocab" | "progress";

const SAMPLE_OPTIONS = [
  { key: "A", text: "Trước ngày 15 tháng 3" },
  { key: "B", text: "Sau buổi họp tổng kết quý" },
  { key: "C", text: "Vào đầu tuần tới" },
  { key: "D", text: "Ngay trong ngày hôm nay" },
];

export function LandingPreviewTabs() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("reading");
  const [selectedOption, setSelectedOption] = useState<string>("A");
  const [cardFlipped, setCardFlipped] = useState(false);

  const tabs: { id: PreviewTab; label: string; icon: typeof FileText }[] = [
    { id: "reading", label: "Phòng thi Reading 2 cột", icon: FileText },
    { id: "vocab", label: "Flashcard & Từ vựng", icon: BookText },
    { id: "progress", label: "Thống kê & Làm lại câu sai", icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Xem trước giao diện học tập"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300 cursor-pointer",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-md scale-[1.03]"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground hover:-translate-y-0.5"
              )}
            >
              <Icon className="size-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-lg transition-shadow duration-300 hover:shadow-xl">
        {/* Mock window chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-rose-400" />
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="size-2.5 rounded-full bg-emerald-400" />
            <span className="ml-2 font-medium text-muted-foreground">
              Bản minh họa giao diện sau khi đăng nhập
            </span>
          </div>
          <Badge variant="secondary" className="text-[11px] transition-all duration-300">
            {activeTab === "reading"
              ? "Đang xem: /attempts/[id]"
              : activeTab === "vocab"
                ? "Đang xem: /vocab"
                : "Đang xem: /history"}
          </Badge>
        </div>

        <div key={activeTab} className="animate-panel-enter">
          {activeTab === "reading" && (
            <div className="grid lg:grid-cols-12">
              <div className="border-b p-5 sm:p-6 lg:col-span-7 lg:border-b-0 lg:border-r bg-slate-50/70 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">Part 7 · Đoạn văn minh họa</Badge>
                  <span className="text-xs text-muted-foreground">
                    Cuộn độc lập trên máy tính
                  </span>
                </div>
                <div className="rounded-xl border bg-white p-4 sm:p-5 text-sm leading-relaxed text-slate-700 space-y-3 shadow-xs">
                  <div className="border-b pb-2.5 text-xs space-y-1 text-slate-600">
                    <div>
                      <strong className="text-slate-900">From:</strong> Operations Team &lt;ops@northstar.example&gt;
                    </div>
                    <div>
                      <strong className="text-slate-900">To:</strong> All Branch Managers
                    </div>
                    <div>
                      <strong className="text-slate-900">Subject:</strong> Q1 Inventory Report Submission
                    </div>
                  </div>
                  <p>Dear Managers,</p>
                  <p>
                    Please note that all regional branches must submit their finalized first-quarter
                    inventory spreadsheets <strong>no later than March 15</strong>. Reports received
                    after this date will delay the consolidated budget review scheduled for the following week.
                  </p>
                  <p>
                    If you need access to the updated template, kindly download it from the internal portal
                    or reply to this message before Friday afternoon.
                  </p>
                  <p className="text-slate-600">
                    Best regards,
                    <br />
                    Minh Tran · Operations Coordinator
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <Clock className="size-3.5 animate-pulse" />
                      62:14 còn lại
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-amber-700">
                      <Flag className="size-3.5" />
                      Đánh dấu xem lại
                    </span>
                  </div>
                  <p className="font-semibold text-sm leading-snug">
                    Câu 54. Khi nào các chi nhánh phải gửi báo cáo tồn kho quý 1?
                  </p>
                  <div className="space-y-2">
                    {SAMPLE_OPTIONS.map((opt) => {
                      const selected = selectedOption === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setSelectedOption(opt.key)}
                          className={cn(
                            "w-full flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-all duration-200 cursor-pointer",
                            selected
                              ? "border-primary bg-primary/5 text-foreground shadow-xs translate-x-1"
                              : "border-border hover:bg-muted/60 hover:translate-x-0.5 text-muted-foreground"
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all duration-200",
                              selected
                                ? "border-primary bg-primary text-primary-foreground scale-105"
                                : "border-border bg-background text-foreground"
                            )}
                          >
                            {opt.key}
                          </span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border bg-muted/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-primary" />
                    Hỗ trợ đánh dấu xem lại &amp; chọn đáp án nhanh
                  </span>
                  <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                    <CheckCircle2 className="size-3.5" />
                    Đã tự lưu
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "vocab" && (
            <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Nhấn vào thẻ để lật 3D (mẫu minh họa)</span>
                  <Badge variant="outline">Chủ đề: Kinh doanh &amp; Quản trị</Badge>
                </div>

                <div className="flip-scene">
                  <button
                    type="button"
                    onClick={() => setCardFlipped((v) => !v)}
                    aria-label="Lật thẻ từ vựng minh họa negotiate"
                    className={cn(
                      "flip-card relative w-full h-[230px] cursor-pointer text-center",
                      cardFlipped && "is-flipped"
                    )}
                  >
                    {/* Front Face */}
                    <div className="flip-face absolute inset-0 rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 p-6 sm:p-8 flex flex-col items-center justify-center gap-3 shadow-xs hover:border-primary/50 transition-colors">
                      <Badge variant="secondary" className="text-[11px]">
                        Động từ (v.) · Mặt trước
                      </Badge>
                      <div className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                        negotiate
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-sm text-primary font-medium">
                        <Volume2 className="size-4" />
                        /nɪˈɡoʊ.ʃi.eɪt/
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Chạm để lật 3D xem nghĩa, dạng từ &amp; ví dụ
                      </p>
                    </div>

                    {/* Back Face */}
                    <div className="flip-face flip-face-back absolute inset-0 rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 p-6 sm:p-8 flex flex-col items-center justify-center gap-3 shadow-xs">
                      <Badge variant="default" className="bg-emerald-600 text-white text-[11px]">
                        Nghĩa tiếng Việt · Mặt sau
                      </Badge>
                      <div className="text-2xl sm:text-3xl font-bold text-emerald-950">
                        đàm phán, thương lượng
                      </div>
                      <div className="text-xs text-emerald-800 bg-white/90 rounded-lg border border-emerald-200 px-3 py-1.5">
                        Dạng từ: <strong>negotiated · negotiating · negotiation (n.)</strong>
                      </div>
                      <p className="text-sm text-slate-700 italic max-w-md">
                        &ldquo;Our team will negotiate the final delivery terms tomorrow morning.&rdquo;
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-md border bg-muted/40 px-2.5 py-1">Lật thẻ 3D mượt</span>
                  <span className="rounded-md border bg-muted/40 px-2.5 py-1">Phát âm chuẩn Anh–Mỹ</span>
                  <span className="rounded-md border bg-muted/40 px-2.5 py-1">Ôn tập ngắt quãng SM-2</span>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-xl border p-4 space-y-1.5 bg-muted/20 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <CheckCircle2 className="size-4 text-primary" />
                    Kiểm tra kiểu Quizlet (6 chế độ)
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Anh → Việt, Việt → Anh, Đúng/Sai, Gõ từ có gợi ý, Nghe &amp; gõ (Dictation) và Trộn lẫn.
                  </p>
                </div>
                <div className="rounded-xl border p-4 space-y-1.5 bg-muted/20 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Gamepad2 className="size-4 text-emerald-600" />
                    4 Trò chơi tương tác
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Ghép thẻ, Phản xạ nhanh (3 tim · combo ×3), Điền chữ cái ẩn và Bắt gà 🐔 mang nghĩa đúng.
                  </p>
                </div>
                <div className="rounded-xl border p-4 space-y-1.5 bg-muted/20 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-xs">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <FileText className="size-4 text-indigo-600" />
                    Quét từ từ PDF giáo viên
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Tải PDF/TXT/CSV để tự động trích xuất từ vựng, chỉnh sửa trước khi lưu và xóa sau khi thuộc.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "progress" && (
            <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border bg-primary/5 p-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="text-xs text-muted-foreground">Reading ước tính</div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold text-primary">~415/495</div>
                  </div>
                  <div className="rounded-xl border bg-emerald-50/70 p-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="text-xs text-muted-foreground">Độ chính xác</div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold text-emerald-700">84%</div>
                  </div>
                  <div className="rounded-xl border bg-amber-50/70 p-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="text-xs text-muted-foreground">Từ đã thuộc</div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold text-amber-700">420</div>
                  </div>
                </div>

                <div className="rounded-xl border bg-slate-50/60 p-4 space-y-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Phân tích độ chính xác theo từng Part (minh họa)
                  </div>
                  {[
                    { label: "Part 5 · Chọn đáp án đúng", value: 88, color: "bg-primary", delay: "60ms" },
                    { label: "Part 6 · Điền đoạn văn", value: 82, color: "bg-indigo-500", delay: "180ms" },
                    { label: "Part 7 · Đọc hiểu đoạn văn", value: 79, color: "bg-emerald-600", delay: "300ms" },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{bar.label}</span>
                        <span className="text-muted-foreground font-semibold">{bar.value}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={cn("h-full rounded-full animate-bar-grow", bar.color)}
                          style={{ width: `${bar.value}%`, animationDelay: bar.delay }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border bg-rose-50/60 border-rose-200 p-4 space-y-2.5 transition-transform duration-200 hover:-translate-y-0.5">
                  <div className="flex items-center gap-2 font-semibold text-sm text-rose-900">
                    <RotateCcw className="size-4 text-rose-600" />
                    Tự động gom câu sai để ôn lại
                  </div>
                  <p className="text-xs text-rose-800/90 leading-relaxed">
                    Mỗi khi bạn nộp bài, hệ thống tự thống kê những câu trả lời sai gần nhất và cho phép tạo đề ôn tập riêng chỉ bằng một cú nhấp chuột.
                  </p>
                </div>
                <div className="rounded-xl border p-4 space-y-2 transition-transform duration-200 hover:-translate-y-0.5">
                  <div className="text-sm font-semibold">Biểu đồ tiến bộ theo thời gian</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Mọi lần nộp bài đều được lưu lịch sử, giúp bạn theo dõi xu hướng tăng điểm Reading qua từng tuần và biết rõ Part nào cần ưu tiên.
                  </p>
                  <div className="pt-1">
                    <Button variant="outline" size="sm" className="pointer-events-none">
                      Số liệu trên là minh họa · Đăng nhập để xem dữ liệu của bạn
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
