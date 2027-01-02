"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Brain,
  FileUp,
  Gamepad2,
  Loader2,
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
  | { kind: "SPEED"; words: VocabWordClient[] };

export function VocabHub({
  systemDecks,
  userDecks,
  totalSystemWords,
  masteredTotal,
}: {
  systemDecks: DeckSummary[];
  userDecks: DeckSummary[];
  totalSystemWords: number;
  masteredTotal: number;
}) {
  const router = useRouter();
  const [active, setActive] = useState<ActiveMode>({ kind: "HUB" });
  const [deckId, setDeckId] = useState("");
  const [wordType, setWordType] = useState("");
  const [limit, setLimit] = useState(20);
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [quizType, setQuizType] = useState<QuizQuestionType>("MIXED");
  const [loadingMode, setLoadingMode] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deletingDeckId, setDeletingDeckId] = useState<string | null>(null);

  async function launch(
    kind: "FLASHCARD" | "QUIZ" | "MATCH" | "SPEED",
    overrideDeckId?: string
  ) {
    const safeLimit = Math.min(MAX_VOCAB_SESSION_WORDS, Math.max(1, Math.floor(limit || 20)));
    setLimit(safeLimit);
    setLoadingMode(kind);
    try {
      const qs = new URLSearchParams();
      qs.set("limit", String(safeLimit));
      const targetDeck = overrideDeckId ?? deckId;
      if (targetDeck) qs.set("deckId", targetDeck);
      if (wordType && !overrideDeckId) qs.set("wordType", wordType);
      if (onlyUnmastered) qs.set("onlyUnmastered", "1");

      const res = await fetch(`/api/vocab/session?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không tải được danh sách từ vựng.");
        return;
      }

      const words: VocabWordClient[] = json.words || [];
      if (words.length === 0) {
        toast.warning("Không có từ nào phù hợp bộ lọc (có thể bạn đã thuộc hết!).");
        return;
      }
      if (kind === "QUIZ" && words.length < 2 && quizType !== "WRITING") {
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

  async function handleDeleteUserDeck(deck: DeckSummary) {
    if (
      !window.confirm(
        `Bạn đã học thuộc và muốn xóa bộ từ "${deck.title}" (${deck.wordCount} từ)? Hành động này không thể hoàn tác.`
      )
    ) {
      return;
    }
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
      <FlashcardMode
        initialWords={active.words}
        onExit={() => setActive({ kind: "HUB" })}
        onProgressSynced={syncRefresh}
      />
    );
  }
  if (active.kind === "QUIZ") {
    return (
      <QuizMode
        words={active.words}
        quizType={active.quizType}
        onExit={() => setActive({ kind: "HUB" })}
        onProgressSynced={syncRefresh}
      />
    );
  }
  if (active.kind === "MATCH") {
    return (
      <MatchGameMode
        words={active.words}
        onExit={() => setActive({ kind: "HUB" })}
        onProgressSynced={syncRefresh}
      />
    );
  }
  if (active.kind === "SPEED") {
    return (
      <SpeedQuizGameMode
        words={active.words}
        onExit={() => setActive({ kind: "HUB" })}
        onProgressSynced={syncRefresh}
      />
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
            Học thẻ Flashcard, kiểm tra nhiều dạng, chơi game phản xạ với <strong>{totalSystemWords.toLocaleString("vi-VN")}</strong> từ, động từ &amp; từ ghép theo chủ đề hoặc tự quét file PDF của giáo viên.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <FileUp className="size-4" />
          Tải PDF quét từ mới
        </Button>
      </div>

      {/* Thống kê */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Kho từ vựng hệ thống
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            {totalSystemWords.toLocaleString("vi-VN")}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Từ bạn đã thuộc
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {masteredTotal.toLocaleString("vi-VN")}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Chủ đề hệ thống
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {systemDecks.length}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              File PDF của bạn
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {userDecks.length}
          </CardContent>
        </Card>
      </div>

      {/* Cấu hình phiên học / kiểm tra / game */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chọn nguồn từ &amp; số lượng mỗi lượt (tối đa 200 từ)</CardTitle>
          <CardDescription>
            Áp dụng chung cho cả Flashcard, Kiểm tra và 2 Trò chơi từ vựng
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Nguồn từ / Chủ đề</Label>
              <NativeSelect value={deckId} onChange={(e) => setDeckId(e.target.value)}>
                <option value="">Tất cả (hệ thống + PDF)</option>
                {userDecks.length > 0 && (
                  <optgroup label="File PDF của bạn">
                    {userDecks.map((d) => (
                      <option key={d.id} value={d.id}>
                        [PDF] {d.title} ({d.wordCount})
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

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyUnmastered}
              onChange={(e) => setOnlyUnmastered(e.target.checked)}
              className="size-4 accent-primary"
            />
            Chỉ lấy các từ tôi <strong>chưa thuộc</strong>
          </label>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2">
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
              <span className="text-[11px] font-normal opacity-85">Lật thẻ &amp; phát âm</span>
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
              <span className="text-[11px] font-normal text-muted-foreground">Trắc nghiệm / Đ-S / Gõ từ</span>
            </Button>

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
          </div>
        </CardContent>
      </Card>

      {/* Bộ từ PDF cá nhân */}
      {userDecks.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold">File PDF từ vựng bạn đã tải lên ({userDecks.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {userDecks.map((d) => (
              <Card key={d.id} className="py-4 gap-3 justify-between">
                <CardHeader className="px-5 pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="warning">PDF cá nhân</Badge>
                    <span className="text-xs font-semibold text-primary">
                      {d.wordCount} từ
                    </span>
                  </div>
                  <CardTitle className="text-sm leading-snug">{d.title}</CardTitle>
                  <CardDescription className="text-xs truncate">
                    File: {d.fileName || "tai-lieu.pdf"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-5 flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => launch("FLASHCARD", d.id)}
                    disabled={loadingMode !== null}
                  >
                    Học ngay
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => launch("QUIZ", d.id)}
                    disabled={loadingMode !== null}
                  >
                    Kiểm tra
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-auto size-8 text-muted-foreground hover:text-destructive"
                    disabled={deletingDeckId === d.id}
                    onClick={() => handleDeleteUserDeck(d)}
                    title="Xóa file PDF sau khi đã thuộc"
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {systemDecks.map((d) => (
            <Card key={d.id} className="py-4 gap-3 justify-between hover:border-primary/40 transition-colors">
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
                  onClick={() => launch("FLASHCARD", d.id)}
                  disabled={loadingMode !== null}
                >
                  Flashcard
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => launch("QUIZ", d.id)}
                  disabled={loadingMode !== null}
                >
                  Kiểm tra
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => launch("MATCH", d.id)}
                  disabled={loadingMode !== null}
                >
                  Ghép thẻ
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <PdfUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onSaved={(newId) => {
          setDeckId(newId);
          router.refresh();
        }}
      />
    </div>
  );
}
