import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ACTIVE_PARTS, LISTENING_ENABLED, PART_INFO } from "@/lib/toeic";

export default function HomePage() {
  const activePartList = ACTIVE_PARTS.map((p) => PART_INFO[p]);

  const features = [
    {
      icon: BookOpenCheck,
      title: "Chọn đáp án đúng (Part 5)",
      desc: "Hơn 1.660 câu trắc nghiệm ngữ pháp, từ loại, đại từ quan hệ, điều kiện, giới từ, liên từ và từ vựng thương mại kèm giải thích chi tiết.",
    },
    {
      icon: FileText,
      title: "Đọc đoạn văn & chọn đáp án (Part 6 & 7)",
      desc: "Giao diện chia 2 cột cuộn độc lập trên máy tính (xếp dọc trên điện thoại). Không bao giờ tách nhóm câu hỏi.",
    },
    {
      icon: Layers,
      title: "Tự động tạo đề thông minh",
      desc: "Đề Reading tổng hợp 100 câu (75 phút), Mini Reading 40/50 câu hoặc luyện riêng từng Part, ưu tiên câu chưa làm.",
    },
    {
      icon: Clock,
      title: "Đồng bộ thời gian server & tự lưu",
      desc: "Đồng hồ đếm ngược bám theo giờ server, tự lưu liên tục, đánh dấu câu xem lại và tự động nộp khi hết giờ.",
    },
    {
      icon: BarChart3,
      title: "Chấm server & theo dõi tiến bộ",
      desc: "Chấm điểm trên server, quy đổi điểm Reading ước tính (5–495), vẽ biểu đồ tiến bộ và tạo đề làm lại câu sai.",
    },
    {
      icon: ShieldCheck,
      title: "Bảo mật đáp án tuyệt đối",
      desc: "Đáp án và giải thích không bao giờ gửi về trình duyệt trước khi nộp bài. Mọi bảng PostgreSQL đều bật RLS.",
    },
  ];

  return (
    <AppShell>
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-indigo-50 via-white to-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <Badge variant="secondary" className="px-3 py-1 text-xs">
              {LISTENING_ENABLED
                ? "Nền tảng luyện thi TOEIC Listening & Reading"
                : "Luyện thi TOEIC Reading · 5.000 câu hỏi (Listening sẽ bổ sung sau)"}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-tight">
              Luyện <span className="text-primary">Reading TOEIC</span> thực chiến với 5.000 câu hỏi
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              Tập trung vào <strong>Chọn đáp án đúng (Part 5)</strong> và{" "}
              <strong>Đọc đoạn văn &amp; chọn đáp án đúng (Part 6 &amp; Part 7)</strong>{" "}
              với giải thích tiếng Việt chi tiết và giao diện đọc 2 cột chuyên nghiệp.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button size="lg" asChild>
                <Link href="/exams/new">
                  Bắt đầu tạo đề Reading
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/register">Tạo tài khoản miễn phí</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Đề Reading chuẩn 100 câu (75 phút)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                5.000 câu đã duyệt phân bố đều P5–P7
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Tương thích máy tính &amp; điện thoại
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight">Tính năng nổi bật</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Thiết kế tối ưu cho việc tự học phần Đọc hiểu và trắc nghiệm ngữ pháp TOEIC.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="gap-3">
                <CardHeader>
                  <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="text-base">{f.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground leading-relaxed">
                  {f.desc}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="border-t bg-card/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight">
              Cấu trúc các phần đang mở luyện tập
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {LISTENING_ENABLED
                ? "Listening ~45 phút (100 câu) · Reading 75 phút (100 câu)"
                : "Reading 75 phút (100 câu) · Phần Nghe (Listening) sẽ được mở rộng ở bản cập nhật sau."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {activePartList.map((p) => (
              <div
                key={p.part}
                className="rounded-xl border bg-card p-5 shadow-xs flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">Reading</Badge>
                  <span className="text-xs font-semibold text-primary">
                    {p.fullTestCount} câu / đề chuẩn
                  </span>
                </div>
                <h3 className="font-semibold text-base">{p.name}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
          {!LISTENING_ENABLED && (
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" />
              <span>Cơ sở dữ liệu và giao diện đã thiết kế sẵn sàng để bổ sung phần Nghe (Part 1–4) sau.</span>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
