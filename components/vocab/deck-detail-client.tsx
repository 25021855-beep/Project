"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { VocabWordType } from "@prisma/client";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Check,
  Clock,
  Download,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Search,
  Star,
  Trash2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { VOCAB_WORD_TYPE_LABELS, VOCAB_WORD_TYPE_SHORT } from "@/lib/vocab";
import { cn } from "@/lib/utils";
import {
  FlashcardMode,
  speakEnglish,
  type VocabWordClient,
} from "@/components/vocab/flashcard-mode";
import { QuizMode } from "@/components/vocab/quiz-mode";

type DeckMeta = {
  id: string;
  title: string;
  topic: string;
  description: string;
  sourceType: "SYSTEM" | "PDF" | "MANUAL";
  fileName: string | null;
  wordCount: number;
};

const EMPTY_FORM = {
  term: "",
  wordType: "NOUN" as VocabWordType,
  phonetic: "",
  meaningVi: "",
  exampleEn: "",
  wordForms: "",
};

export function DeckDetailClient({
  deck: initialDeck,
  initialWords,
  canEdit,
}: {
  deck: DeckMeta;
  initialWords: VocabWordClient[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [deck, setDeck] = useState(initialDeck);
  const [words, setWords] = useState(initialWords);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "UNMASTERED" | "STARRED" | "DUE">("ALL");
  const [mode, setMode] = useState<"LIST" | "FLASHCARD" | "QUIZ">("LIST");

  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(deck.title);
  const [savingTitle, setSavingTitle] = useState(false);
  const [renderedAt] = useState(() => Date.now());

  const [wordDialogOpen, setWordDialogOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<VocabWordClient | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingWord, setSavingWord] = useState(false);
  const [deletingWordId, setDeletingWordId] = useState<string | null>(null);
  const [pendingDeleteWord, setPendingDeleteWord] = useState<VocabWordClient | null>(null);
  const [deleteDeckOpen, setDeleteDeckOpen] = useState(false);
  const [deletingDeck, setDeletingDeck] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words.filter((w) => {
      if (filter === "UNMASTERED" && w.mastered) return false;
      if (filter === "STARRED" && !w.isStarred) return false;
      if (filter === "DUE") {
        if (!w.nextReviewAt) return false;
        if (new Date(w.nextReviewAt).getTime() > renderedAt) return false;
      }
      if (!q) return true;
      return (
        w.term.toLowerCase().includes(q) ||
        w.meaningVi.toLowerCase().includes(q)
      );
    });
  }, [filter, renderedAt, search, words]);

  function openAddWord() {
    setEditingWord(null);
    setForm(EMPTY_FORM);
    setWordDialogOpen(true);
  }

  function openEditWord(w: VocabWordClient) {
    setEditingWord(w);
    setForm({
      term: w.term,
      wordType: w.wordType,
      phonetic: w.phonetic,
      meaningVi: w.meaningVi,
      exampleEn: w.exampleEn,
      wordForms: w.wordForms,
    });
    setWordDialogOpen(true);
  }

  async function handleSaveTitle() {
    if (titleDraft.trim().length < 2) return;
    setSavingTitle(true);
    try {
      const res = await fetch(`/api/vocab/decks/${deck.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: titleDraft.trim() }),
      });
      if (!res.ok) {
        toast.error("Không thể đổi tên bộ từ.");
        return;
      }
      setDeck((prev) => ({ ...prev, title: titleDraft.trim() }));
      setRenaming(false);
      toast.success("Đã đổi tên bộ từ.");
      router.refresh();
    } finally {
      setSavingTitle(false);
    }
  }

  async function handleSaveWord(e: React.FormEvent) {
    e.preventDefault();
    if (!form.term.trim() || !form.meaningVi.trim()) {
      toast.error("Vui lòng nhập đủ từ vựng và nghĩa tiếng Việt.");
      return;
    }
    setSavingWord(true);
    try {
      if (editingWord) {
        const res = await fetch(`/api/vocab/words/${editingWord.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Không thể sửa từ.");
          return;
        }
        setWords((prev) =>
          prev.map((w) =>
            w.id === editingWord.id ? { ...w, ...json.word } : w
          )
        );
        toast.success("Đã cập nhật từ vựng.");
      } else {
        const res = await fetch(`/api/vocab/decks/${deck.id}/words`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Không thể thêm từ.");
          return;
        }
        const added: VocabWordClient = {
          ...json.word,
          mastered: false,
          isStarred: false,
          correctCount: 0,
          wrongCount: 0,
        };
        setWords((prev) => [added, ...prev]);
        setDeck((prev) => ({ ...prev, wordCount: prev.wordCount + 1 }));
        toast.success("Đã thêm từ mới vào bộ.");
      }
      setWordDialogOpen(false);
      router.refresh();
    } finally {
      setSavingWord(false);
    }
  }

  function handleDeleteWord(w: VocabWordClient) {
    setPendingDeleteWord(w);
  }

  async function confirmDeleteWord() {
    if (!pendingDeleteWord) return;
    const w = pendingDeleteWord;
    setDeletingWordId(w.id);
    try {
      const res = await fetch(`/api/vocab/words/${w.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Không thể xóa từ.");
        return;
      }
      setWords((prev) => prev.filter((item) => item.id !== w.id));
      setDeck((prev) => ({ ...prev, wordCount: Math.max(0, prev.wordCount - 1) }));
      setPendingDeleteWord(null);
      toast.success("Đã xóa từ.");
      router.refresh();
    } finally {
      setDeletingWordId(null);
    }
  }

  async function handleToggleStar(w: VocabWordClient) {
    const nextStar = !w.isStarred;
    setWords((prev) =>
      prev.map((item) => (item.id === w.id ? { ...item, isStarred: nextStar } : item))
    );
    try {
      const res = await fetch(`/api/vocab/words/${w.id}/star`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: nextStar }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setWords((prev) =>
        prev.map((item) => (item.id === w.id ? { ...item, isStarred: !nextStar } : item))
      );
      toast.error("Không cập nhật được dấu sao.");
    }
  }

  function handleDeleteDeck() {
    setDeleteDeckOpen(true);
  }

  async function confirmDeleteDeck() {
    setDeletingDeck(true);
    try {
      const res = await fetch(`/api/vocab/decks/${deck.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Không thể xóa bộ từ.");
        return;
      }
      setDeleteDeckOpen(false);
      toast.success("Đã xóa bộ từ.");
      router.push("/vocab");
    } finally {
      setDeletingDeck(false);
    }
  }

  if (mode === "FLASHCARD") {
    return (
      <FlashcardMode
        initialWords={filtered.slice(0, 200)}
        onExit={() => setMode("LIST")}
        onProgressSynced={() => router.refresh()}
      />
    );
  }

  if (mode === "QUIZ") {
    return (
      <QuizMode
        words={filtered.slice(0, 200)}
        quizType="MIXED"
        onExit={() => setMode("LIST")}
        onProgressSynced={() => router.refresh()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/vocab"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Quay lại kho từ vựng
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={deck.sourceType === "SYSTEM" ? "secondary" : "warning"}>
              {deck.sourceType === "SYSTEM"
                ? "Hệ thống"
                : deck.sourceType === "PDF"
                  ? "PDF cá nhân"
                  : "Tự tạo"}
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              {deck.wordCount.toLocaleString("vi-VN")} từ · Chủ đề: {deck.topic}
            </span>
          </div>

          {renaming ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="w-72"
              />
              <Button size="sm" onClick={handleSaveTitle} disabled={savingTitle}>
                {savingTitle ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Lưu
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRenaming(false)}>
                Hủy
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{deck.title}</h1>
              {canEdit && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={() => {
                    setTitleDraft(deck.title);
                    setRenaming(true);
                  }}
                  title="Đổi tên bộ từ"
                >
                  <Pencil className="size-4" />
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Button
            onClick={() => setMode("FLASHCARD")}
            disabled={filtered.length === 0}
          >
            <BookOpen className="size-4" />
            Flashcard ({Math.min(200, filtered.length)})
          </Button>
          <Button
            variant="secondary"
            onClick={() => setMode("QUIZ")}
            disabled={filtered.length < 2}
          >
            <Brain className="size-4" />
            Kiểm tra
          </Button>
          <Button variant="outline" asChild>
            <a href={`/api/vocab/decks/${deck.id}/export?format=xlsx`}>
              <Download className="size-4" />
              Excel
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href={`/api/vocab/decks/${deck.id}/export?format=csv`}>
              <Download className="size-4" />
              CSV
            </a>
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" />
            In
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" onClick={openAddWord}>
                <Plus className="size-4" />
                Thêm từ
              </Button>
              <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={handleDeleteDeck}>
                <Trash2 className="size-4" />
                Xóa bộ
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Bộ lọc & tìm kiếm */}
      <Card className="py-4 print:hidden">
        <CardContent className="px-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", `Tất cả (${words.length})`],
                ["UNMASTERED", "Chưa thuộc"],
                ["STARRED", "Gắn sao"],
                ["DUE", "Đến hạn SRS"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant={filter === key ? "default" : "outline"}
                onClick={() => setFilter(key)}
              >
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Danh sách từ */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground space-y-3">
          <p>Không tìm thấy từ vựng phù hợp.</p>
          {canEdit && words.length === 0 && (
            <Button size="sm" onClick={openAddWord}>
              <Plus className="size-4" />
              Thêm từ đầu tiên
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.slice(0, 200).map((w) => (
            <Card key={w.id} className="py-3.5 gap-2">
              <CardHeader className="px-4 pb-0 flex-row items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CardTitle className="text-base">{w.term}</CardTitle>
                    <Badge variant="outline" className="text-[10px]">
                      {VOCAB_WORD_TYPE_SHORT[w.wordType]}
                    </Badge>
                    {w.mastered && (
                      <Badge variant="success" className="text-[10px]">
                        Đã thuộc
                      </Badge>
                    )}
                    {w.intervalDays && w.intervalDays > 0 ? (
                      <Badge variant="outline" className="text-[10px] gap-0.5">
                        <Clock className="size-2.5" />
                        {w.intervalDays}d
                      </Badge>
                    ) : null}
                  </div>
                  {w.phonetic && (
                    <div className="text-xs font-mono text-muted-foreground">{w.phonetic}</div>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    onClick={() => speakEnglish(w.term)}
                    title="Nghe phát âm"
                  >
                    <Volume2 className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    onClick={() => handleToggleStar(w)}
                    title="Gắn sao từ khó"
                  >
                    <Star
                      className={cn(
                        "size-3.5",
                        w.isStarred ? "fill-amber-400 text-amber-500" : "text-muted-foreground"
                      )}
                    />
                  </Button>
                  {canEdit && (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => openEditWord(w)}
                        title="Sửa từ"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        disabled={deletingWordId === w.id}
                        onClick={() => handleDeleteWord(w)}
                        title="Xóa từ"
                      >
                        {deletingWordId === w.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardContent className="px-4 space-y-1 text-sm">
                <div className="font-medium text-primary">{w.meaningVi}</div>
                {w.exampleEn && (
                  <div className="text-xs text-muted-foreground italic">{w.exampleEn}</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {filtered.length > 200 && (
        <p className="text-center text-xs text-muted-foreground">
          Đang hiển thị 200 / {filtered.length} từ đầu tiên — dùng ô tìm kiếm để lọc nhanh hơn.
        </p>
      )}

      {/* Dialog thêm/sửa từ */}
      <Dialog open={wordDialogOpen} onOpenChange={setWordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingWord ? "Sửa từ vựng" : "Thêm từ vựng mới"}</DialogTitle>
            <DialogDescription>
              Lưu trực tiếp vào bộ từ &ldquo;{deck.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveWord} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Từ tiếng Anh *</Label>
                <Input
                  value={form.term}
                  onChange={(e) => setForm((f) => ({ ...f, term: e.target.value }))}
                  placeholder="negotiate"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Loại từ</Label>
                <NativeSelect
                  value={form.wordType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, wordType: e.target.value as VocabWordType }))
                  }
                >
                  {Object.entries(VOCAB_WORD_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Nghĩa tiếng Việt *</Label>
              <Input
                value={form.meaningVi}
                onChange={(e) => setForm((f) => ({ ...f, meaningVi: e.target.value }))}
                placeholder="đàm phán, thương lượng"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phiên âm</Label>
                <Input
                  value={form.phonetic}
                  onChange={(e) => setForm((f) => ({ ...f, phonetic: e.target.value }))}
                  placeholder="/nɪˈɡoʊ.ʃi.eɪt/"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Dạng từ</Label>
                <Input
                  value={form.wordForms}
                  onChange={(e) => setForm((f) => ({ ...f, wordForms: e.target.value }))}
                  placeholder="negotiated, negotiation (n.)"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Câu ví dụ tiếng Anh</Label>
              <Input
                value={form.exampleEn}
                onChange={(e) => setForm((f) => ({ ...f, exampleEn: e.target.value }))}
                placeholder="We will negotiate the contract terms tomorrow."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWordDialogOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={savingWord}>
                {savingWord && <Loader2 className="size-4 animate-spin" />}
                Lưu từ
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDeleteWord)}
        onOpenChange={(next) => !next && setPendingDeleteWord(null)}
        title="Xóa từ vựng?"
        description={`Bạn chắc chắn muốn xóa từ "${pendingDeleteWord?.term ?? ""}" khỏi bộ từ này?`}
        loading={Boolean(deletingWordId)}
        onConfirm={confirmDeleteWord}
      />

      <ConfirmDialog
        open={deleteDeckOpen}
        onOpenChange={setDeleteDeckOpen}
        title="Xóa bộ từ này?"
        description={`Toàn bộ bộ từ "${deck.title}" (${deck.wordCount} từ) sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa bộ từ"
        loading={deletingDeck}
        onConfirm={confirmDeleteDeck}
      />
    </div>
  );
}
