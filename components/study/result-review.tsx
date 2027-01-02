"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, FileText, Headphones, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

export type ResultQuestionItem = {
  questionNumber: number;
  id: string;
  part: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string | null;
  correctOption: string;
  selectedOption: string | null;
  isCorrect: boolean;
  isFlagged: boolean;
  explanation: string;
  audioScript: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
  passage: string | null;
  passage2: string | null;
  passage3: string | null;
  groupTitle: string | null;
};

const PAGE_SIZE = 20;

export function ResultReview({ items }: { items: ResultQuestionItem[] }) {
  const [filter, setFilter] = useState<"all" | "wrong" | "correct" | "flagged">("all");
  const [partFilter, setPartFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  const availableParts = useMemo(
    () => Array.from(new Set(items.map((i) => i.part))).sort((a, b) => a - b),
    [items]
  );

  const wrongCount = useMemo(() => items.filter((i) => !i.isCorrect).length, [items]);
  const correctCount = useMemo(() => items.filter((i) => i.isCorrect).length, [items]);
  const flaggedCount = useMemo(() => items.filter((i) => i.isFlagged).length, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (partFilter && item.part !== Number(partFilter)) return false;
      if (filter === "wrong") return !item.isCorrect;
      if (filter === "correct") return item.isCorrect;
      if (filter === "flagged") return item.isFlagged;
      return true;
    });
  }, [items, filter, partFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Xem lại đáp án &amp; giải thích</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "all", label: `Tất cả (${items.length})` },
                { key: "wrong", label: `Sai (${wrongCount})` },
                { key: "correct", label: `Đúng (${correctCount})` },
                { key: "flagged", label: `Đánh dấu (${flaggedCount})` },
              ] as const
            ).map((btn) => (
              <Button
                key={btn.key}
                type="button"
                size="sm"
                variant={filter === btn.key ? "default" : "outline"}
                onClick={() => {
                  setFilter(btn.key);
                  setPage(1);
                }}
              >
                {btn.label}
              </Button>
            ))}
          </div>

          <NativeSelect
            className="w-32"
            value={partFilter}
            onChange={(e) => {
              setPartFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Mọi Part</option>
            {availableParts.map((p) => (
              <option key={p} value={String(p)}>
                Part {p}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="py-10 text-center text-sm text-muted-foreground">
          Không có câu hỏi nào khớp bộ lọc.
        </Card>
      ) : (
        <div
          key={`${filter}-${partFilter}-${safePage}`}
          className="space-y-4 animate-panel-enter"
        >
          {paged.map((q) => {
            const opts = [
              { key: "A", text: q.optionA },
              { key: "B", text: q.optionB },
              { key: "C", text: q.optionC },
              ...(q.part !== 2 && q.optionD ? [{ key: "D", text: q.optionD }] : []),
            ];

            return (
              <Card
                key={q.id}
                className={cn(
                  "gap-3 py-4 hover:shadow-md",
                  q.isCorrect
                    ? "border-emerald-200 bg-emerald-50/20"
                    : "border-rose-200 bg-rose-50/20"
                )}
              >
                <CardHeader className="px-5 pb-0 flex-row items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm">Câu {q.questionNumber}</span>
                      <Badge variant="outline">Part {q.part}</Badge>
                      {q.isCorrect ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="size-3" /> Đúng
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <XCircle className="size-3" />{" "}
                          {q.selectedOption ? "Sai" : "Chưa làm"}
                        </Badge>
                      )}
                      {q.isFlagged && <Badge variant="warning">Đã đánh dấu</Badge>}
                    </div>
                    {q.groupTitle && (
                      <CardTitle className="text-xs font-normal text-muted-foreground">
                        Nhóm: {q.groupTitle}
                      </CardTitle>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0">
                    Đáp án đúng:{" "}
                    <strong className="text-emerald-700">{q.correctOption}</strong>
                  </div>
                </CardHeader>

                <CardContent className="px-5 space-y-3">
                  {q.audioUrl && (
                    <div className="flex items-center gap-2 rounded-lg border bg-card p-2">
                      <Headphones className="size-4 text-primary shrink-0" />
                      <audio controls src={q.audioUrl} className="w-full h-8" />
                    </div>
                  )}

                  {q.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={q.imageUrl}
                      alt={`Câu ${q.questionNumber}`}
                      className="max-h-56 rounded-lg border bg-white object-contain"
                    />
                  )}

                  {(q.passage || q.passage2 || q.passage3) && (
                    <details className="rounded-lg border bg-card p-3 text-xs">
                      <summary className="cursor-pointer font-medium flex items-center gap-1.5">
                        <FileText className="size-3.5 text-primary" />
                        Xem lại đoạn văn
                        {(q.passage2 || q.passage3) && " (đa đoạn)"}
                      </summary>
                      <div className="mt-2 space-y-3 whitespace-pre-line leading-relaxed text-slate-700">
                        {q.passage && (
                          <div>
                            {(q.passage2 || q.passage3) && (
                              <div className="mb-1 font-semibold text-slate-900">
                                Đoạn văn 1
                              </div>
                            )}
                            <div>{q.passage}</div>
                          </div>
                        )}
                        {q.passage2 && (
                          <div className="border-t pt-2">
                            <div className="mb-1 font-semibold text-slate-900">
                              Đoạn văn 2
                            </div>
                            <div>{q.passage2}</div>
                          </div>
                        )}
                        {q.passage3 && (
                          <div className="border-t pt-2">
                            <div className="mb-1 font-semibold text-slate-900">
                              Đoạn văn 3
                            </div>
                            <div>{q.passage3}</div>
                          </div>
                        )}
                      </div>
                    </details>
                  )}

                  <p className="text-sm font-medium whitespace-pre-line">{q.prompt}</p>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {opts.map((opt) => {
                      const isCorrectOpt = opt.key === q.correctOption;
                      const isSelectedOpt = opt.key === q.selectedOption;
                      return (
                        <div
                          key={opt.key}
                          className={cn(
                            "rounded-md border px-3 py-2 text-xs flex items-start gap-2",
                            isCorrectOpt
                              ? "border-emerald-400 bg-emerald-50 text-emerald-900 font-medium"
                              : isSelectedOpt && !isCorrectOpt
                                ? "border-rose-400 bg-rose-50 text-rose-900"
                                : "bg-card"
                          )}
                        >
                          <span className="font-bold">{opt.key}.</span>
                          <span>{opt.text}</span>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="rounded-lg bg-indigo-50/80 border border-indigo-200 p-3 text-xs leading-relaxed text-slate-800">
                      <strong className="text-primary">Giải thích:</strong> {q.explanation}
                    </div>
                  )}

                  {q.audioScript && (
                    <div className="rounded-lg bg-slate-50 border p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                      <strong className="text-slate-900">Audio Script:</strong>
                      {"\n"}
                      {q.audioScript}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm text-muted-foreground">
              <span>
                Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} / {filtered.length} câu ·
                Trang {safePage}/{totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 320, behavior: "smooth" });
                  }}
                >
                  Trang trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 320, behavior: "smooth" });
                  }}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
