"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Difficulty, ExamMode, ExamType } from "@prisma/client";
import { Clock, FileText, Loader2, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { DeleteExamButton } from "@/components/exams/delete-exam-button";
import { DIFFICULTY_LABELS, EXAM_MODE_LABELS, EXAM_TYPE_LABELS } from "@/lib/toeic";
import { formatDateTimeVN } from "@/lib/utils";

export type SavedExamCardItem = {
  id: string;
  title: string;
  type: ExamType;
  mode: ExamMode;
  difficultyFilter: Difficulty | null;
  partFilters: number[];
  durationMinutes: number;
  totalQuestions: number;
  createdAtIso: string;
  attemptsCount: number;
  latestAttempt: {
    id: string;
    status: "IN_PROGRESS" | "SUBMITTED";
    isActive: boolean;
    estimatedTotalScore: number | null;
    readingScore: number | null;
    readingTotal: number;
    totalCorrect: number | null;
  } | null;
};

export function ExamsBrowser({ exams }: { exams: SavedExamCardItem[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [renaming, setRenaming] = useState<SavedExamCardItem | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((exam) => {
      if (typeFilter && exam.type !== typeFilter) return false;
      if (q && !exam.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exams, search, typeFilter]);

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (!renaming) return;
    const trimmed = newTitle.trim();
    if (trimmed.length < 2) {
      toast.error("Tên đề tối thiểu 2 ký tự.");
      return;
    }

    setSavingTitle(true);
    try {
      const res = await fetch(`/api/exams/${renaming.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể đổi tên đề.");
        return;
      }
      toast.success("Đã đổi tên đề thi!");
      setRenaming(null);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối.");
    } finally {
      setSavingTitle(false);
    }
  }

  if (exams.length === 0) {
    return (
      <Card className="py-12 text-center">
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm">
            Bạn chưa tạo đề thi nào. Hãy bắt đầu tạo đề Reading 100 câu, Mini Reading hoặc luyện theo Part 5, 6, 7.
          </p>
          <Button asChild>
            <Link href="/exams/new">Tạo đề Reading ngay</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            className="pl-9"
            placeholder="Tìm đề thi theo tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">Tất cả loại đề ({exams.length})</option>
          <option value="FULL_TEST">Reading tổng hợp (100 câu)</option>
          <option value="MINI_TEST">Mini Reading</option>
          <option value="PART_PRACTICE">Luyện theo Part</option>
          <option value="WRONG_RETRY">Làm lại câu sai</option>
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-10 text-center text-sm text-muted-foreground">
          Không tìm thấy đề thi nào phù hợp bộ lọc.
        </Card>
      ) : (
        <div
          key={typeFilter || "all"}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 card-stagger"
        >
          {filtered.map((exam) => {
            const latest = exam.latestAttempt;
            const isInProgress = Boolean(latest && latest.isActive);

            return (
              <Card
                key={exam.id}
                className="justify-between hover:-translate-y-1 hover:border-primary/35 hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <Badge variant="default">
                      {EXAM_TYPE_LABELS[exam.type]}
                    </Badge>
                    <Badge variant="outline">
                      {EXAM_MODE_LABELS[exam.mode]}
                    </Badge>
                    {exam.difficultyFilter && (
                      <Badge variant="secondary">
                        {DIFFICULTY_LABELS[exam.difficultyFilter]}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-snug">{exam.title}</CardTitle>
                    <button
                      type="button"
                      onClick={() => {
                        setRenaming(exam);
                        setNewTitle(exam.title);
                      }}
                      className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 cursor-pointer"
                      title="Đổi tên đề"
                      aria-label="Đổi tên đề"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </div>
                  <CardDescription>
                    Tạo lúc {formatDateTimeVN(exam.createdAtIso)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <FileText className="size-3.5" />
                      {exam.totalQuestions} câu
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {exam.durationMinutes} phút
                    </span>
                  </div>
                  <div>
                    Part: {exam.partFilters.map((p) => `P${p}`).join(", ")} ·{" "}
                    {exam.attemptsCount} lượt làm
                  </div>
                  {latest?.status === "SUBMITTED" && (
                    <div className="font-medium text-primary">
                      Lần gần nhất:{" "}
                      {latest.estimatedTotalScore
                        ? `~${latest.estimatedTotalScore}/990`
                        : latest.readingScore !== null && latest.readingTotal > 0
                          ? `~${latest.readingScore}/495 (Reading)`
                          : `${latest.totalCorrect ?? 0}/${exam.totalQuestions} câu`}
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex flex-wrap gap-2">
                  {isInProgress && latest ? (
                    <Button size="sm" asChild>
                      <Link href={`/attempts/${latest.id}`}>Tiếp tục làm</Link>
                    </Button>
                  ) : (
                    <StartExamButton
                      examId={exam.id}
                      mode={exam.mode}
                      forceNew
                      label={exam.attemptsCount > 0 ? "Làm lại" : "Bắt đầu làm"}
                    />
                  )}
                  {latest?.status === "SUBMITTED" && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/attempts/${latest.id}/result`}>
                        Xem kết quả
                      </Link>
                    </Button>
                  )}
                  <DeleteExamButton examId={exam.id} examTitle={exam.title} />
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(renaming)} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Đổi tên đề thi</DialogTitle>
            <DialogDescription>
              Đặt tên dễ nhớ để tiện phân biệt và ôn lại sau.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRename} className="space-y-4">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={150}
              autoFocus
              required
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
                Hủy
              </Button>
              <Button type="submit" disabled={savingTitle}>
                {savingTitle && <Loader2 className="size-4 animate-spin" />}
                Lưu tên mới
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
