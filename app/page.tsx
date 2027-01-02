import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  BookText,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Gamepad2,
  Headphones,
  Keyboard,
  Layers,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  UserCheck,
  Volume2,
  Zap,
} from "lucide-react";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingPreviewTabs } from "@/components/landing/landing-preview-tabs";
import { LandingFaq } from "@/components/landing/landing-faq";
import { ScrollReveal } from "@/components/landing/scroll-reveal";
import { AnimatedCounter } from "@/components/landing/animated-counter";
import { SectionDivider } from "@/components/landing/section-divider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getOrCreateProfile } from "@/lib/auth";
import { ACTIVE_PARTS, LISTENING_ENABLED, PART_INFO } from "@/lib/toeic";
import {
  MAX_VOCAB_SESSION_WORDS,
  VOCAB_SYSTEM_TOPICS,
  VOCAB_WORD_TYPE_LABELS,
} from "@/lib/vocab";

const PART_BANK_META: Record<
  number,
  { bankCount: string; timeGuide: string; highlights: string[] }
> = {
  5: {
    bankCount: "1.668 câu đã duyệt",
    timeGuide: "Gợi ý: 10–12 phút / 30 câu",
    highlights: [
      "Từ loại, thì, bị động, mệnh đề quan hệ",
      "Giới từ, liên từ và câu điều kiện",
      "Từ vựng thương mại & collocation TOEIC",
    ],
  },
  6: {
    bankCount: "1.668 câu đã duyệt",
    timeGuide: "Gợi ý: 8–10 phút / 16 câu",
    highlights: [
      "4 đoạn văn × 4 câu hỏi mỗi đề chuẩn",
      "Điền từ, cụm từ và câu phù hợp mạch văn",
      "Giữ nguyên nhóm câu hỏi khi tự động tạo đề",
    ],
  },
  7: {
    bankCount: "1.664 câu đã duyệt",
    timeGuide: "Gợi ý: 50–55 phút / 54 câu",
    highlights: [
      "Email, thông báo, lịch trình, bài báo, đoạn văn đôi",
      "Hiển thị 2 cột cuộn độc lập trên máy tính",
      "Hỏi ý chính, chi tiết, suy luận và từ đồng nghĩa",
    ],
  },
};

export default async function HomePage() {
  const profile = await getOrCreateProfile().catch(() => null);
  const isAuthenticated = Boolean(profile);
  const activePartList = ACTIVE_PARTS.map((p) => PART_INFO[p]);
  const wordTypeLabels = Object.values(VOCAB_WORD_TYPE_LABELS);

  const stats: {
    counterTarget?: number;
    staticValue?: string;
    label: string;
    detail: string;
    icon: typeof BookOpenCheck;
  }[] = [
    {
      counterTarget: 5000,
      label: "Câu hỏi Reading đã duyệt",
      detail: "P5: 1.668 · P6: 1.668 · P7: 1.664",
      icon: BookOpenCheck,
    },
    {
      counterTarget: 15000,
      label: "Từ vựng hệ thống",
      detail: `${VOCAB_SYSTEM_TOPICS.length} chủ đề · đầy đủ dạng từ & từ ghép`,
      icon: BookText,
    },
    {
      staticValue: "6 + 4",
      label: "Kiểm tra & Trò chơi từ vựng",
      detail: "6 chế độ quiz (gồm Dictation) · Ghép thẻ, Phản xạ, Điền chữ, Bắt gà",
      icon: Gamepad2,
    },
    {
      counterTarget: MAX_VOCAB_SESSION_WORDS,
      label: "Từ tối đa mỗi lượt học",
      detail: "Tự điều chỉnh số lượng theo thời gian rảnh",
      icon: Zap,
    },
  ];

  const coreFeatures = [
    {
      icon: Layers,
      title: "Tự động tạo đề Reading thông minh",
      desc: "Chọn nhanh đề chuẩn 100 câu (75 phút), Mini Test 40/50 câu hoặc luyện theo từng Part, độ khó và chủ đề. Luôn ưu tiên câu chưa làm và không tách nhóm.",
    },
    {
      icon: FileText,
      title: "Giao diện đọc 2 cột & phím tắt tốc độ",
      desc: "Part 6 & 7 chia 2 cột cuộn riêng biệt trên máy tính và xếp dọc mượt trên điện thoại. Hỗ trợ phím tắt A/B/C/D, 1–4, F (đánh dấu), ←/→.",
    },
    {
      icon: Clock,
      title: "Đồng bộ giờ server & tự lưu liên tục",
      desc: "Đồng hồ đếm ngược bám theo giờ server, tự lưu song song lên database và bản nháp cục bộ, đánh dấu câu xem lại và tự động nộp khi hết giờ.",
    },
    {
      icon: BarChart3,
      title: "Chấm điểm server & phân tích tiến bộ",
      desc: "Xem ngay đúng/sai theo từng Part, điểm Reading ước tính (5–495), biểu đồ tiến bộ theo thời gian và nút gom toàn bộ câu sai để làm lại.",
    },
    {
      icon: FileUp,
      title: "Từ vựng kiểu Quizlet & quét PDF giáo viên",
      desc: "Flashcard 3D + SM-2, gắn sao từ khó, 6 kiểu kiểm tra (có Dictation), 4 trò chơi (Ghép thẻ, Phản xạ, Điền chữ, Bắt gà), tạo/xuất bộ từ Excel/CSV & quét PDF.",
    },
    {
      icon: ShieldCheck,
      title: "Bảo mật tài khoản & đáp án tuyệt đối",
      desc: "Không gian học chỉ mở sau khi đăng nhập. Đáp án và giải thích không bao giờ gửi xuống trình duyệt trước khi nộp bài; mọi bảng đều bật RLS.",
    },
  ];

  const vocabMethods = [
    {
      icon: BookText,
      title: "Flashcard & phát âm",
      desc: "Lật thẻ mượt, hiện dạng từ (verb forms), phát âm Web Speech, xáo trộn thẻ và phím tắt Space / ← / → / 1 / 2.",
      badge: "Đồng bộ tiến độ",
    },
    {
      icon: Target,
      title: "Kiểm tra 6 chế độ Quizlet",
      desc: "Anh → Việt, Việt → Anh, Đúng/Sai, Gõ từ (gợi ý), Nghe & gõ chính tả (Dictation) và Trộn lẫn. Xong bài ôn lại ngay từ sai.",
      badge: "1–200 từ/lượt",
    },
    {
      icon: Gamepad2,
      title: "4 Trò chơi ghi nhớ nhanh",
      desc: "Ghép thẻ tính giờ, Phản xạ nhanh (3 tim · combo ×3), Điền chữ cái bị ẩn và Bắt gà 🐔 mang nghĩa đúng — đồng bộ SM-2.",
      badge: "Phản xạ từ vựng",
    },
    {
      icon: FileUp,
      title: "Upload & tự quét file PDF",
      desc: "Hỗ trợ PDF có văn bản, TXT và CSV (tối đa 10 MB). Xem trước, chỉnh sửa, xóa dòng nhiễu trước khi lưu và xóa bộ sau khi thuộc.",
      badge: "Tài liệu giáo viên",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Đăng ký & xác nhận email",
      desc: "Tạo tài khoản miễn phí bằng email để hệ thống khởi tạo hồ sơ học tập riêng tư.",
    },
    {
      num: "02",
      title: "Đăng nhập vào giao diện học",
      desc: "Sau khi đăng nhập, bạn được đưa thẳng vào bảng điều khiển (Dashboard) cá nhân.",
    },
    {
      num: "03",
      title: "Luyện đề & học từ vựng",
      desc: "Tạo đề Reading theo Part/độ khó hoặc học từ vựng qua Flashcard, Quiz, Game và file PDF.",
    },
    {
      num: "04",
      title: "Đọc giải thích & bứt phá",
      desc: "Theo dõi biểu đồ tiến bộ, thống kê từng Part và ôn lại câu sai để tăng điểm bền vững.",
    },
  ];

  const primaryCtaHref = isAuthenticated ? "/dashboard" : "/register";
  const primaryCtaLabel = isAuthenticated
    ? "Vào giao diện học tập"
    : "Đăng ký học miễn phí";

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-clip">
      <LandingHeader
        isAuthenticated={isAuthenticated}
        userName={profile?.fullName}
      />

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/90 via-white to-slate-100/80">
          {/* Ambient background decorations */}
          <div aria-hidden="true" className="landing-dot-grid absolute inset-0 opacity-60" />
          <div
            aria-hidden="true"
            className="animate-float-slow pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-primary/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="animate-float-reverse pointer-events-none absolute -bottom-16 right-8 size-96 rounded-full bg-emerald-400/12 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-10 sm:px-6 lg:pt-20 lg:pb-14">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="animate-hero-up" style={{ animationDelay: "40ms" }}>
                  <Badge variant="secondary" className="px-3 py-1 text-xs font-medium shadow-xs">
                    <Sparkles className="size-3.5 text-primary" />
                    {LISTENING_ENABLED
                      ? "TOEIC Listening & Reading + 15.000 từ vựng Quizlet"
                      : "TOEIC Reading (5.000 câu) + 15.000 từ vựng kiểu Quizlet"}
                  </Badge>
                </div>

                <h1
                  className="animate-hero-up text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.15]"
                  style={{ animationDelay: "120ms" }}
                >
                  Nền tảng luyện thi{" "}
                  <span className="animate-gradient-pan bg-gradient-to-r from-primary via-indigo-500 to-violet-600 bg-clip-text text-transparent">
                    TOEIC Master VN
                  </span>{" "}
                  toàn diện cho người Việt
                </h1>

                <p
                  className="animate-hero-up text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl"
                  style={{ animationDelay: "200ms" }}
                >
                  Tự học hiệu quả với <strong>5.000 câu hỏi Reading</strong> (Part 5, 6, 7) có giải
                  thích tiếng Việt chi tiết cùng kho <strong>15.000 từ vựng</strong> học qua Flashcard,
                  kiểm tra kiểu Quizlet, trò chơi tương tác và quét file PDF tài liệu giáo viên.
                </p>

                <div
                  className="animate-hero-up flex flex-wrap items-center gap-3 pt-1"
                  style={{ animationDelay: "280ms" }}
                >
                  <Button
                    size="lg"
                    className="group shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
                    asChild
                  >
                    <Link href={primaryCtaHref}>
                      {primaryCtaLabel}
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </Button>
                  {isAuthenticated ? (
                    <Button
                      size="lg"
                      variant="outline"
                      className="bg-white/80 backdrop-blur transition-all duration-200 hover:-translate-y-0.5"
                      asChild
                    >
                      <a href="#trai-nghiem">Xem trước tính năng</a>
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      className="bg-white/80 backdrop-blur transition-all duration-200 hover:-translate-y-0.5"
                      asChild
                    >
                      <Link href="/login">Đăng nhập để vào học</Link>
                    </Button>
                  )}
                </div>

                <div
                  className="animate-hero-up flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground"
                  style={{ animationDelay: "360ms" }}
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="size-3.5 text-primary" />
                    Chỉ vào giao diện người dùng sau khi đăng nhập
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                    Miễn phí tạo tài khoản
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="size-3.5 text-emerald-600" />
                    Mượt trên máy tính &amp; điện thoại
                  </span>
                </div>
              </div>

              {/* Hero Right Mockup Card */}
              <div
                className="animate-hero-up lg:col-span-5"
                style={{ animationDelay: "220ms" }}
              >
                <div className="animate-float-card relative rounded-2xl border bg-card/95 backdrop-blur p-5 sm:p-6 shadow-xl space-y-5 transition-shadow duration-300 hover:shadow-2xl">
                  <div className="flex items-center justify-between gap-2 border-b pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Award className="size-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold">Không gian học cá nhân</div>
                        <div className="text-xs text-muted-foreground">
                          Mở sau khi đăng nhập tài khoản
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[11px]">
                      Minh họa
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border bg-primary/5 p-3.5 transition-transform duration-200 hover:-translate-y-0.5">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        Điểm Reading ước tính
                      </div>
                      <div className="mt-1 text-2xl font-bold text-primary">~420/495</div>
                    </div>
                    <div className="rounded-xl border bg-emerald-50/70 p-3.5 transition-transform duration-200 hover:-translate-y-0.5">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        Từ vựng đã thuộc
                      </div>
                      <div className="mt-1 text-2xl font-bold text-emerald-700">680 từ</div>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border bg-slate-50/80 p-3.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>Tiến độ luyện đề Reading</span>
                      <span className="text-primary">84%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="animate-bar-grow h-full w-[84%] rounded-full bg-gradient-to-r from-primary to-indigo-500"
                        style={{ animationDelay: "500ms" }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-muted-foreground">
                      <span>P5: 88%</span>
                      <span>P6: 82%</span>
                      <span>P7: 79%</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      { icon: BookOpenCheck, label: "Đề Reading chuẩn 100 câu (75 phút)" },
                      { icon: Volume2, label: "Flashcard 3D SM-2 & 6 kiểu kiểm tra (có Dictation)" },
                      { icon: Gamepad2, label: "4 game: Ghép thẻ, Phản xạ, Điền chữ & Bắt gà" },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <div
                          key={row.label}
                          className="flex items-center gap-2.5 rounded-lg border bg-background px-3 py-2 text-slate-700 transition-all duration-200 hover:border-primary/30 hover:translate-x-0.5"
                        >
                          <Icon className="size-4 shrink-0 text-primary" />
                          <span>{row.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <SectionDivider variant="wave" bottomClassName="fill-card" />
        </section>

        {/* STATS STRIP */}
        <section className="bg-card">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <ScrollReveal key={stat.label} variant="up" delay={idx * 80}>
                    <div className="group h-full flex items-start gap-3.5 rounded-xl border bg-background/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold tracking-tight text-slate-900">
                          {stat.counterTarget !== undefined ? (
                            <AnimatedCounter target={stat.counterTarget} />
                          ) : (
                            stat.staticValue
                          )}
                        </div>
                        <div className="text-sm font-medium">{stat.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {stat.detail}
                        </div>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        <SectionDivider variant="curve" topClassName="bg-card" bottomClassName="fill-background" />

        {/* CORE FEATURES */}
        <section id="tinh-nang" className="scroll-mt-20 bg-background">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Tính năng chi tiết
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Mọi công cụ cần thiết để tự học TOEIC hiệu quả
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
                Từ tạo đề tự động, làm bài chống gián đoạn đến hệ thống từ vựng và phân tích điểm số.
              </p>
            </ScrollReveal>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {coreFeatures.map((f, idx) => {
                const Icon = f.icon;
                return (
                  <ScrollReveal key={f.title} variant="up" delay={(idx % 3) * 90}>
                    <Card className="group h-full gap-3 transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-lg">
                      <CardHeader>
                        <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="size-5" />
                        </div>
                        <CardTitle className="text-base">{f.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-muted-foreground leading-relaxed">
                        {f.desc}
                      </CardContent>
                    </Card>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        <SectionDivider variant="wave" topClassName="bg-background" bottomClassName="fill-muted/30" flip />

        {/* INTERACTIVE PREVIEW */}
        <section id="trai-nghiem" className="scroll-mt-20 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3 bg-card">
                Xem trước trực quan
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Khám phá giao diện học tập trước khi đăng nhập
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
                Chuyển giữa các tab bên dưới để xem phòng thi 2 cột, lật thử flashcard 3D và bảng phân tích kết quả.
              </p>
            </ScrollReveal>
            <ScrollReveal variant="scale" delay={120}>
              <LandingPreviewTabs />
            </ScrollReveal>
          </div>
        </section>

        <SectionDivider variant="tilt" topClassName="bg-muted/30" bottomClassName="fill-background" />

        {/* READING STRUCTURE */}
        <section id="cau-truc-de" className="scroll-mt-20 bg-background">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Ngân hàng 5.000 câu hỏi
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Cấu trúc phần luyện Reading đang mở
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-muted-foreground">
                {LISTENING_ENABLED
                  ? "Đầy đủ 7 Part: Listening ~45 phút (100 câu) và Reading 75 phút (100 câu)."
                  : "Đề Reading chuẩn gồm 100 câu (75 phút), kèm Mini Test 40/50 câu và luyện riêng từng Part."}
              </p>
            </ScrollReveal>

            <div className="grid gap-5 lg:grid-cols-3">
              {activePartList.map((p, idx) => {
                const meta = PART_BANK_META[p.part];
                return (
                  <ScrollReveal key={p.part} variant="up" delay={idx * 100}>
                    <div className="group h-full rounded-2xl border bg-card p-6 shadow-xs flex flex-col gap-4 transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-lg">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary">Reading</Badge>
                        <span className="text-xs font-semibold text-primary">
                          {p.fullTestCount} câu / đề chuẩn
                        </span>
                      </div>
                      <div>
                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                          {p.name}
                        </h3>
                        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                          {p.description}
                        </p>
                      </div>
                      {meta && (
                        <div className="mt-auto space-y-3 border-t pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-emerald-700">{meta.bankCount}</span>
                            <span className="text-muted-foreground">{meta.timeGuide}</span>
                          </div>
                          <ul className="space-y-1.5 text-xs text-muted-foreground">
                            {meta.highlights.map((h) => (
                              <li key={h} className="flex items-start gap-2">
                                <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 mt-0.5" />
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>

            {!LISTENING_ENABLED && (
              <ScrollReveal variant="fade" delay={200} className="mt-8">
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-indigo-50">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Headphones className="size-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-slate-900">
                        Lộ trình mở rộng phần Listening (Part 1–4)
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                        Cấu trúc cơ sở dữ liệu, trình phát audio cố định và phân quyền bảo mật đã sẵn sàng để kích hoạt phần Nghe ở bản cập nhật tới.
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="w-fit shrink-0 bg-white">
                    Sắp bổ sung
                  </Badge>
                </div>
              </ScrollReveal>
            )}
          </div>
        </section>

        <SectionDivider variant="wave" topClassName="bg-background" bottomClassName="fill-card" />

        {/* VOCABULARY SECTION */}
        <section id="tu-vung" className="scroll-mt-20 bg-card">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <ScrollReveal variant="left" className="space-y-6 lg:col-span-5">
                <div>
                  <Badge variant="secondary" className="mb-3">
                    Hệ thống từ vựng kiểu Quizlet
                  </Badge>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    15.000 từ vựng phân bố theo {VOCAB_SYSTEM_TOPICS.length} chủ đề
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Bao gồm đầy đủ danh từ, động từ kèm biến thể, tính từ, trạng từ, cụm động từ,
                    collocation, từ ghép và cụm giao tiếp thực tế trong môi trường công sở TOEIC.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Các loại từ trong kho dữ liệu
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {wordTypeLabels.map((label) => (
                      <Badge
                        key={label}
                        variant="outline"
                        className="bg-background font-normal transition-all duration-200 hover:border-primary/40 hover:-translate-y-0.5"
                      >
                        {label}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {VOCAB_SYSTEM_TOPICS.length} chủ đề (1.000 mục / chủ đề)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VOCAB_SYSTEM_TOPICS.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-muted px-2.5 py-1 text-xs text-slate-700 transition-all duration-200 hover:bg-primary/10 hover:text-primary hover:-translate-y-0.5"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {vocabMethods.map((m, idx) => {
                  const Icon = m.icon;
                  return (
                    <ScrollReveal key={m.title} variant="right" delay={idx * 85}>
                      <Card className="group h-full gap-3 bg-background/60 transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg">
                        <CardHeader>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                              <Icon className="size-5" />
                            </div>
                            <Badge variant="secondary" className="text-[11px]">
                              {m.badge}
                            </Badge>
                          </div>
                          <CardTitle className="text-base pt-2">{m.title}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground leading-relaxed">
                          {m.desc}
                        </CardContent>
                      </Card>
                    </ScrollReveal>
                  );
                })}
                <ScrollReveal variant="up" delay={260} className="sm:col-span-2">
                  <div className="rounded-xl border border-dashed bg-muted/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5">
                    <span className="inline-flex items-center gap-2">
                      <Keyboard className="size-4 text-primary" />
                      Tự chọn từ <strong>1 đến {MAX_VOCAB_SESSION_WORDS} từ</strong> cho mỗi lượt học, kiểm tra hoặc chơi game.
                    </span>
                    <span className="font-medium text-foreground">
                      Học lại ngay những từ chưa thuộc
                    </span>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        <SectionDivider variant="curve" topClassName="bg-card" bottomClassName="fill-background" />

        {/* HOW IT WORKS + ACCESS GATE */}
        <section id="cach-hoat-dong" className="scroll-mt-20 bg-background">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 space-y-14">
            <div>
              <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center">
                <Badge variant="outline" className="mb-3">
                  Quy trình bắt đầu
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  4 bước từ trang giới thiệu đến không gian học tập
                </h2>
              </ScrollReveal>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((s, idx) => (
                  <ScrollReveal key={s.num} variant="up" delay={idx * 95}>
                    <div className="group h-full rounded-2xl border bg-card p-5 shadow-xs space-y-2.5 transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/35 hover:shadow-lg">
                      <div className="inline-flex items-center rounded-md bg-primary/10 px-2.5 py-1 text-xs font-bold tracking-widest text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        BƯỚC {s.num}
                      </div>
                      <h3 className="font-semibold text-base pt-1">{s.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {s.desc}
                      </p>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>

            {/* Public vs Logged-in Comparison */}
            <div className="grid gap-5 md:grid-cols-2">
              <ScrollReveal variant="left">
                <div className="h-full rounded-2xl border bg-card p-6 space-y-4 transition-all duration-300 hover:shadow-md">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-slate-700">
                      <BookOpen className="size-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">Trước khi đăng nhập</h3>
                      <p className="text-xs text-muted-foreground">Trang giới thiệu công khai</p>
                    </div>
                  </div>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-slate-400 mt-0.5" />
                      <span>Xem đầy đủ thông tin tính năng, cấu trúc đề và kho từ vựng</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-slate-400 mt-0.5" />
                      <span>Trải nghiệm bản minh họa giao diện đọc, flashcard 3D và thống kê</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Lock className="size-4 shrink-0 text-amber-600 mt-0.5" />
                      <span>Chưa truy cập được Dashboard, đề thi, từ vựng và dữ liệu cá nhân</span>
                    </li>
                  </ul>
                </div>
              </ScrollReveal>

              <ScrollReveal variant="right" delay={100}>
                <div className="h-full rounded-2xl border border-primary/30 bg-primary/5 p-6 space-y-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <UserCheck className="size-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-base text-slate-900">
                        Sau khi đăng nhập tài khoản
                      </h3>
                      <p className="text-xs text-primary font-medium">
                        Mở khóa toàn bộ giao diện người dùng
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>Truy cập Dashboard cá nhân, quản lý đề thi đã lưu và lịch sử làm bài</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>Làm bài trong 5.000 câu Reading, nhận chấm điểm &amp; làm lại câu sai</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
                      <span>Học 15.000 từ vựng, chơi game, quét PDF giáo viên &amp; lưu tiến độ riêng</span>
                    </li>
                  </ul>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        <SectionDivider variant="wave" topClassName="bg-background" bottomClassName="fill-muted/30" flip />

        {/* FAQ */}
        <section id="hoi-dap" className="scroll-mt-20 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <ScrollReveal className="mx-auto mb-10 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3 bg-card">
                Câu hỏi thường gặp
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Giải đáp nhanh về TOEIC Master VN
              </h2>
            </ScrollReveal>
            <ScrollReveal variant="up" delay={100}>
              <LandingFaq />
            </ScrollReveal>
          </div>
        </section>

        <SectionDivider variant="curve" topClassName="bg-muted/30" bottomClassName="fill-background" />

        {/* FINAL CTA */}
        <section className="bg-background mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <ScrollReveal variant="scale">
            <div className="animate-gradient-pan relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-indigo-700 to-violet-800 px-6 py-12 sm:px-12 sm:py-16 text-center text-primary-foreground shadow-xl space-y-6">
              <div
                aria-hidden="true"
                className="animate-float-slow pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="animate-float-reverse pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-emerald-300/15 blur-2xl"
              />
              <div className="relative space-y-6">
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-2xl mx-auto">
                  Sẵn sàng bước vào không gian luyện thi TOEIC của riêng bạn?
                </h2>
                <p className="text-sm sm:text-base text-primary-foreground/85 max-w-xl mx-auto leading-relaxed">
                  Đăng ký miễn phí hoặc đăng nhập ngay để vào giao diện học tập, luyện 5.000 câu Reading
                  và làm chủ kho 15.000 từ vựng mỗi ngày.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="group shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    asChild
                  >
                    <Link href={primaryCtaHref}>
                      {primaryCtaLabel}
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </Button>
                  {!isAuthenticated && (
                    <Button
                      size="lg"
                      variant="outline"
                      className="bg-transparent border-primary-foreground/40 text-primary-foreground transition-all duration-200 hover:bg-primary-foreground/10 hover:text-primary-foreground hover:-translate-y-0.5"
                      asChild
                    >
                      <Link href="/login">Đã có tài khoản? Đăng nhập</Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t bg-card">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3 sm:col-span-2">
              <div className="flex items-center gap-2.5 font-bold text-lg text-primary">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpen className="size-4" />
                </span>
                TOEIC Master VN
              </div>
              <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                Hệ thống tự học TOEIC Reading &amp; Từ vựng trực tuyến bằng tiếng Việt.
                Điểm số quy đổi mang tính chất ước tính tham khảo để hỗ trợ theo dõi tiến bộ cá nhân.
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="font-semibold">Khám phá</div>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <a href="#tinh-nang" className="hover:text-foreground transition-colors">
                    Tính năng nổi bật
                  </a>
                </li>
                <li>
                  <a href="#trai-nghiem" className="hover:text-foreground transition-colors">
                    Xem trước giao diện
                  </a>
                </li>
                <li>
                  <a href="#cau-truc-de" className="hover:text-foreground transition-colors">
                    Cấu trúc đề Reading
                  </a>
                </li>
                <li>
                  <a href="#tu-vung" className="hover:text-foreground transition-colors">
                    Kho 15.000 từ vựng
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="font-semibold">Tài khoản học viên</div>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <Link href="/login" className="hover:text-foreground transition-colors">
                    Đăng nhập
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-foreground transition-colors">
                    Đăng ký miễn phí
                  </Link>
                </li>
                <li>
                  <Link href="/forgot-password" className="hover:text-foreground transition-colors">
                    Quên mật khẩu
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-foreground transition-colors">
                    Vào giao diện học tập
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t pt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} TOEIC Master VN. Giao diện luyện thi tiếng Việt.</span>
            <span>Listening (Part 1–4) sẽ được bổ sung ở bản cập nhật sau.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
