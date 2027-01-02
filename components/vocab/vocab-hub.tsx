"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Brain,
  Clock,
  FileUp,
  FolderPlus,
  Gamepad2,
  ListChecks,
  Loader2,
  SpellCheck2,
  Star,
  Target,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Textarea } from "@/components/ui/textarea";
import { MAX_VOCAB_SESSION_WORDS, VOCAB_WORD_TYPE_LABELS } from "@/lib/vocab";
import {
  FlashcardMode,
  type VocabWordClient,
} from "@/components/vocab/flashcard-mode";
import { QuizMode, type QuizQuestionType } from "@/components/vocab/quiz-mode";
import {
  MatchGameMode,
  SpeedQuizGameMode,
} from "@/components/vocab/games-mode";
import {
  CatchChickenGameMode,
  FillLettersGameMode,
} from "@/components/vocab/extra-games-mode";
import { PdfUploadDialog } from "@/components/vocab/pdf-upload-dialog";

export type DeckSummary = {
  id: string;
  title: string;
  topic: string;
  description: string;
  sourceType: "SYSTEM" | "PDF" | "MANUAL";
  fileName: string | null;
  wordCount: number;
  createdAtIso: string;
};

type ActiveMode =
  | { kind: "HUB" }
  | { kind: "FLASHCARD"; words: VocabWordClient[] }
  | { kind: "QUIZ"; words: VocabWordClient[]; quizType: QuizQuestionType }
  | { kind: "MATCH"; words: VocabWordClient[] }
  | { kind: "SPEED"; words: VocabWordClient[] }
  | { kind: "FILL"; words: VocabWordClient[] }
  | { kind: "CHICKEN"; words: VocabWordClient[] };

export function VocabHub({
  systemDecks,
  userDecks,
  totalSystemWords,
  masteredTotal,
  dueCount,
  starredCount,
}: {
  systemDecks: DeckSummary[];
  userDecks: DeckSummary[];
  totalSystemWords: number;
  masteredTotal: number;
  dueCount: number;
  starredCount: number;
}) {
  const router = useRouter();
  const [active, setActive] = useState<ActiveMode>({ kind: "HUB" });
  const [deckId, setDeckId] = useState("");
  const [wordType, setWordType] = useState("");
  const [limit, setLimit] = useState(20);
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [onlyDue, setOnlyDue] = useState(false);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [quizType, setQuizType] = useState<QuizQuestionType>("MIXED");
  const [loadingMode, setLoadingMode] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTopic, setNewTopic] = useState("Từ vựng tự tạo");
  const [newDesc, setNewDesc] = useState("");
  const [creatingDeck, setCreatingDeck] = useState(false);
  const [deletingDeckId, setDeletingDeckId] = useState<string | null>(null);
  const [pendingDeleteDeck, setPendingDeleteDeck] = useState<DeckSummary | null>(null);

  async function launch(
    kind: "FLASHCARD" | "QUIZ" | "MATCH" | "SPEED" | "FILL" | "CHICKEN",
    opts?: { deckId?: string; onlyDue?: boolean; onlyStarred?: boolean; tag?: string }
  ) {
    const safeLimit = Math.min(MAX_VOCAB_SESSION_WORDS, Math.max(1, Math.floor(limit || 20)));
    setLimit(safeLimit);
    setLoadingMode(opts?.tag || kind);
    try {
      const qs = new URLSearchParams();
      qs.set("limit", String(safeLimit));
      const targetDeck = opts?.deckId ?? deckId;
      if (targetDeck && !opts?.onlyDue && !opts?.onlyStarred) qs.set("deckId", targetDeck);
      if (wordType && !opts?.deckId && !opts?.onlyDue && !opts?.onlyStarred) {
        qs.set("wordType", wordType);
      }
      if (onlyUnmastered && !opts?.onlyDue && !opts?.onlyStarred) qs.set("onlyUnmastered", "1");
      if (opts?.onlyDue ?? onlyDue) qs.set("onlyDue", "1");
      if (opts?.onlyStarred ?? onlyStarred) qs.set("onlyStarred", "1");

      const res = await fetch(`/api/vocab/session?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không tải được danh sách từ vựng.");
        return;
      }

      const words: VocabWordClient[] = json.words || [];
      if (words.length === 0) {
        toast.warning("Không có từ nào phù hợp bộ lọc hiện tại.");
        return;
      }
      if (
        kind === "QUIZ" &&
        words.length < 2 &&
        quizType !== "WRITING" &&
        quizType !== "DICTATION"
      ) {
        toast.warning("Cần ít nhất 2 từ để tạo bài kiểm tra trắc nghiệm.");
        return;
      }
      if (kind === "MATCH" && words.length < 2) {
        toast.warning("Cần ít nhất 2 từ để chơi game Ghép thẻ.");
        return;
      }

      if (kind === "QUIZ") {
        setActive({ kind: "QUIZ", words, quizType });
      } else {
        setActive({ kind, words });
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoadingMode(null);
    }
  }

  async function handleCreateManualDeck(e: React.FormEvent) {
    e.preventDefault();
    if (newTitle.trim().length < 2) {
      toast.error("Vui lòng nhập tên bộ từ tối thiểu 2 ký tự.");
      return;
    }
    setCreatingDeck(true);
    try {
      const res = await fetch("/api/vocab/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          topic: newTopic.trim() || "Từ vựng tự tạo",
          description: newDesc.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể tạo bộ từ.");
        return;
      }
      toast.success("Đã tạo bộ từ mới!");
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      router.push(`/vocab/${json.deck.id}`);
    } catch {
      toast.error("Lỗi kết nối.");
    } finally {
      setCreatingDeck(false);
    }
  }

  function handleDeleteUserDeck(deck: DeckSummary) {
    setPendingDeleteDeck(deck);
  }

  async function confirmDeleteUserDeck() {
    if (!pendingDeleteDeck) return;
    const deck = pendingDeleteDeck;
    setDeletingDeckId(deck.id);
    try {
      const res = await fetch(`/api/vocab/decks/${deck.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể xóa bộ từ.");
        return;
      }
      if (deckId === deck.id) setDeckId("");
      setPendingDeleteDeck(null);
      toast.success(`Đã xóa bộ từ "${deck.title}".`);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối.");
    } finally {
      setDeletingDeckId(null);
    }
  }

  const syncRefresh = () => router.refresh();

  if (active.kind === "FLASHCARD") {
    return (
      <div className="animate-panel-enter">
        <FlashcardMode
          initialWords={active.words}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }
  if (active.kind === "QUIZ") {
    return (
      <div className="animate-panel-enter">
        <QuizMode
          words={active.words}
          quizType={active.quizType}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }
  if (active.kind === "MATCH") {
    return (
      <div className="animate-panel-enter">
        <MatchGameMode
          words={active.words}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }
  if (active.kind === "SPEED") {
    return (
      <div className="animate-panel-enter">
        <SpeedQuizGameMode
          words={active.words}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }
  if (active.kind === "FILL") {
    return (
      <div className="animate-panel-enter">
        <FillLettersGameMode
          words={active.words}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }
  if (active.kind === "CHICKEN") {
    return (
      <div className="animate-panel-enter">
        <CatchChickenGameMode
          words={active.words}
          onExit={() => setActive({ kind: "HUB" })}
          onProgressSynced={syncRefresh}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Học từ vựng &amp; Trò chơi (kiểu Quizlet)
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Lấy ngẫu nhiên trên đủ <strong>{totalSystemWords.toLocaleString("vi-VN")}</strong> từ hệ thống, hỗ trợ lặp lại ngắt quãng (SM-2), gắn sao từ khó, tự tạo bộ từ và quét file PDF giáo viên.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            <FolderPlus className="size-4" />
            Tạo bộ từ mới
          </Button>
          <Button onClick={() => setUploadOpen(true)}>
            <FileUp className="size-4" />
            Tải PDF quét từ mới
          </Button>
        </div>
      </div>

      {/* Thống kê & lối tắt SRS / Gắn sao */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 card-stagger">
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Kho từ vựng hệ thống
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            {totalSystemWords.toLocaleString("vi-VN")}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Từ bạn đã thuộc
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {masteredTotal.toLocaleString("vi-VN")}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1.5 border-amber-200/80 bg-amber-50/40 hover:-translate-y-0.5 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-amber-800">
              Cần ôn hôm nay (SRS)
            </CardTitle>
            <Clock className="size-4 text-amber-600" />
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2">
            <span className="text-2xl font-bold text-amber-700">{dueCount}</span>
            {dueCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs bg-white"
                disabled={loadingMode !== null}
                onClick={() => launch("FLASHCARD", { onlyDue: true, tag: "DUE" })}
              >
                {loadingMode === "DUE" ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  "Ôn ngay"
                )}
              </Button>
            )}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1.5 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0 flex-row items-center justify-between">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Từ đã gắn sao
            </CardTitle>
            <Star className="size-4 text-amber-500 fill-amber-400" />
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-2">
            <span className="text-2xl font-bold">{starredCount}</span>
            {starredCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                disabled={loadingMode !== null}
                onClick={() => launch("FLASHCARD", { onlyStarred: true, tag: "STAR" })}
              >
                {loadingMode === "STAR" ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  "Học từ sao"
                )}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cấu hình phiên học / kiểm tra / game */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chọn nguồn từ &amp; số lượng mỗi lượt (tối đa 200 từ)</CardTitle>
          <CardDescription>
            Áp dụng chung cho cả Flashcard, Kiểm tra và 4 Trò chơi từ vựng
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Nguồn từ / Chủ đề</Label>
              <NativeSelect value={deckId} onChange={(e) => setDeckId(e.target.value)}>
                <option value="">Tất cả (hệ thống + cá nhân)</option>
                {userDecks.length > 0 && (
                  <optgroup label="Bộ từ cá nhân của bạn">
                    {userDecks.map((d) => (
                      <option key={d.id} value={d.id}>
                        [{d.sourceType}] {d.title} ({d.wordCount})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Chủ đề hệ thống">
                  {systemDecks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.topic} ({d.wordCount.toLocaleString("vi-VN")})
                    </option>
                  ))}
                </optgroup>
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label>Loại từ / Dạng từ</Label>
              <NativeSelect value={wordType} onChange={(e) => setWordType(e.target.value)}>
                <option value="">Tất cả loại từ</option>
                {Object.entries(VOCAB_WORD_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label>Kiểu câu hỏi (chế độ Kiểm tra)</Label>
              <NativeSelect
                value={quizType}
                onChange={(e) => setQuizType(e.target.value as QuizQuestionType)}
              >
                <option value="MIXED">Hỗn hợp (tất cả dạng)</option>
                <option value="MCQ_EN_VI">Trắc nghiệm (Anh → Việt)</option>
                <option value="MCQ_VI_EN">Trắc nghiệm (Việt → Anh)</option>
                <option value="TRUE_FALSE">Đúng / Sai</option>
                <option value="WRITING">Tự luận gõ từ</option>
                <option value="DICTATION">Nghe &amp; gõ chính tả (Dictation)</option>
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vocab-limit">Số từ mỗi lượt (1–200)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="vocab-limit"
                  type="number"
                  min={1}
                  max={MAX_VOCAB_SESSION_WORDS}
                  value={limit}
                  onChange={(e) =>
                    setLimit(
                      Math.min(MAX_VOCAB_SESSION_WORDS, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                />
              </div>
              <input
                type="range"
                min={5}
                max={MAX_VOCAB_SESSION_WORDS}
                step={5}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
                aria-label="Điều chỉnh số từ mỗi lượt"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyUnmastered}
                onChange={(e) => setOnlyUnmastered(e.target.checked)}
                className="size-4 accent-primary"
              />
              Chỉ lấy từ <strong>chưa thuộc</strong>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyDue}
                onChange={(e) => setOnlyDue(e.target.checked)}
                className="size-4 accent-amber-500"
              />
              Chỉ từ <strong>đến hạn ôn SRS</strong>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyStarred}
                onChange={(e) => setOnlyStarred(e.target.checked)}
                className="size-4 accent-amber-500"
              />
              Chỉ từ <strong>đã gắn sao</strong>
            </label>
          </div>

          <div className="space-y-3 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                size="lg"
                className="h-auto py-3.5 flex-col gap-1"
                disabled={loadingMode !== null}
                onClick={() => launch("FLASHCARD")}
              >
                {loadingMode === "FLASHCARD" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <BookOpen className="size-5" />
                )}
                <span>Học Flashcard</span>
                <span className="text-[11px] font-normal opacity-85">Thẻ lật 3D · SM-2 · gắn sao · phát âm</span>
              </Button>

              <Button
                size="lg"
                variant="secondary"
                className="h-auto py-3.5 flex-col gap-1"
                disabled={loadingMode !== null}
                onClick={() => launch("QUIZ")}
              >
                {loadingMode === "QUIZ" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Brain className="size-5" />
                )}
                <span>Kiểm tra từ mới</span>
                <span className="text-[11px] font-normal text-muted-foreground">Trắc nghiệm · Đ/S · Gõ từ · Dictation</span>
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Button
                size="lg"
                variant="outline"
                className="h-auto py-3.5 flex-col gap-1"
                disabled={loadingMode !== null}
                onClick={() => launch("MATCH")}
              >
                {loadingMode === "MATCH" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Gamepad2 className="size-5 text-primary" />
                )}
                <span>Game Ghép thẻ</span>
                <span className="text-[11px] font-normal text-muted-foreground">Đua tốc độ ghép cặp</span>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="h-auto py-3.5 flex-col gap-1"
                disabled={loadingMode !== null}
                onClick={() => launch("SPEED")}
              >
                {loadingMode === "SPEED" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Zap className="size-5 text-amber-500" />
                )}
                <span>Game Phản xạ nhanh</span>
                <span className="text-[11px] font-normal text-muted-foreground">3 tim · combo điểm</span>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="h-auto py-3.5 flex-col gap-1 border-indigo-200 hover:border-indigo-400"
                disabled={loadingMode !== null}
                onClick={() => launch("FILL")}
              >
                {loadingMode === "FILL" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <SpellCheck2 className="size-5 text-indigo-600" />
                )}
                <span>Game Điền chữ</span>
                <span className="text-[11px] font-normal text-muted-foreground">Điền chữ cái bị ẩn</span>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="h-auto py-3.5 flex-col gap-1 border-emerald-200 hover:border-emerald-400"
                disabled={loadingMode !== null}
                onClick={() => launch("CHICKEN")}
              >
                {loadingMode === "CHICKEN" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Target className="size-5 text-emerald-600" />
                )}
                <span>Game Bắt gà 🐔</span>
                <span className="text-[11px] font-normal text-muted-foreground">Bắt gà mang nghĩa đúng</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bộ từ cá nhân (PDF & tự tạo) */}
      {userDecks.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold">Bộ từ cá nhân của bạn ({userDecks.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 card-stagger">
            {userDecks.map((d) => (
              <Card key={d.id} className="py-4 gap-3 justify-between hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
                <CardHeader className="px-5 pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={d.sourceType === "PDF" ? "warning" : "secondary"}>
                      {d.sourceType === "PDF" ? "PDF cá nhân" : "Tự tạo"}
                    </Badge>
                    <span className="text-xs font-semibold text-primary">
                      {d.wordCount} từ
                    </span>
                  </div>
                  <CardTitle className="text-sm leading-snug">{d.title}</CardTitle>
                  <CardDescription className="text-xs truncate">
                    {d.sourceType === "PDF"
                      ? `File: ${d.fileName || "tai-lieu.pdf"}`
                      : d.description || d.topic}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-5 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => launch("FLASHCARD", { deckId: d.id })}
                    disabled={loadingMode !== null || d.wordCount === 0}
                  >
                    Học ngay
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/vocab/${d.id}`}>
                      <ListChecks className="size-3.5" />
                      Chi tiết / Sửa
                    </Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-auto size-8 text-muted-foreground hover:text-destructive"
                    disabled={deletingDeckId === d.id}
                    onClick={() => handleDeleteUserDeck(d)}
                    title="Xóa bộ từ cá nhân"
                  >
                    {deletingDeckId === d.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 15 bộ từ chủ đề hệ thống */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">
          Kho chủ đề hệ thống ({systemDecks.length} chủ đề)
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 card-stagger">
          {systemDecks.map((d) => (
            <Card key={d.id} className="py-4 gap-3 justify-between hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
              <CardHeader className="px-5 pb-0">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">Hệ thống</Badge>
                  <span className="text-xs font-semibold text-primary">
                    {d.wordCount.toLocaleString("vi-VN")} từ
                  </span>
                </div>
                <CardTitle className="text-base">{d.topic}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {d.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-5 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => launch("FLASHCARD", { deckId: d.id })}
                  disabled={loadingMode !== null}
                >
                  Flashcard
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => launch("QUIZ", { deckId: d.id })}
                  disabled={loadingMode !== null}
                >
                  Kiểm tra
                </Button>
                <Button size="sm" variant="ghost" asChild>
                  <Link href={`/vocab/${d.id}`}>Xem từ</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Dialog tạo bộ từ thủ công */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo bộ từ mới</DialogTitle>
            <DialogDescription>
              Tạo danh sách từ vựng cá nhân để tự thêm, sửa, xóa từng từ và học bằng Flashcard / Quiz / Game.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateManualDeck} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deck-title">Tên bộ từ *</Label>
              <Input
                id="deck-title"
                placeholder="VD: Từ vựng bài 5 thầy Minh"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deck-topic">Chủ đề</Label>
              <Input
                id="deck-topic"
                placeholder="Từ vựng tự tạo"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deck-desc">Mô tả ngắn</Label>
              <Textarea
                id="deck-desc"
                placeholder="Ghi chú thêm (tùy chọn)..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                rows={2}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={creatingDeck}>
                {creatingDeck && <Loader2 className="size-4 animate-spin" />}
                Tạo &amp; mở bộ từ
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <PdfUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onSaved={(newId) => {
          setDeckId(newId);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteDeck)}
        onOpenChange={(next) => !next && setPendingDeleteDeck(null)}
        title="Xóa bộ từ cá nhân?"
        description={`Bạn đã học thuộc và muốn xóa bộ từ "${pendingDeleteDeck?.title ?? ""}" (${pendingDeleteDeck?.wordCount ?? 0} từ)? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa bộ từ"
        loading={Boolean(deletingDeckId)}
        onConfirm={confirmDeleteUserDeck}
      />
    </div>
  );
}
