"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AlertCircle, BookOpenCheck, Clock, FileText, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ACTIVE_PARTS, FULL_TEST_BLUEPRINT, PART_INFO } from "@/lib/toeic";

type Shortfall = {
  part: number;
  required: number;
  available: number;
  missing: number;
  note?: string;
};

type TopicOption = { name: string; count: number };

function ExamGeneratorInner({
  approvedByPart,
  topics,
}: {
  approvedByPart: Record<number, number>;
  topics: TopicOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultType = searchParams.get("type");
  const defaultTopicParam = searchParams.get("topic")?.trim() || "";
  const matchedTopic = topics.some((t) => t.name === defaultTopicParam)
    ? defaultTopicParam
    : "";
  const initialTab =
    defaultType === "MINI_TEST" || defaultType === "PART_PRACTICE"
      ? defaultType
      : "FULL_TEST";

  const [tab, setTab] = useState<"FULL_TEST" | "MINI_TEST" | "PART_PRACTICE">(
    initialTab
  );
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<"EXAM" | "PRACTICE">("EXAM");
  const [difficulty, setDifficulty] = useState<string>("");
  const [topic, setTopic] = useState<string>(matchedTopic);
  const [miniSize, setMiniSize] = useState<40 | 50>(40);
  const [selectedParts, setSelectedParts] = useState<number[]>([5]);
  const [questionCount, setQuestionCount] = useState(20);
  const [customDuration, setCustomDuration] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shortfalls, setShortfalls] = useState<Shortfall[]>([]);

  function togglePart(p: number) {
    setSelectedParts((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p].sort((a, b) => a - b)
    );
  }

  async function handleGenerate() {
    setErrorMsg(null);
    setShortfalls([]);
    setLoading(true);
    try {
      const payload = {
        title: title.trim() || undefined,
        type: tab,
        mode,
        autoStart: true,
        difficulty: difficulty || null,
        topic: topic || null,
        ...(tab === "MINI_TEST" ? { miniSize } : {}),
        ...(tab === "PART_PRACTICE"
          ? {
              parts: selectedParts,
              questionCount: Number(questionCount),
              durationMinutes: customDuration ? Number(customDuration) : undefined,
            }
          : {}),
      };

      const res = await fetch("/api/exams/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json.error || "Không thể tạo đề.");
        if (Array.isArray(json.shortfalls)) {
          setShortfalls(json.shortfalls);
        }
        return;
      }

      toast.success(`Đã tạo đề (${json.totalQuestions} câu). Đang mở bài làm...`);
      if (json.attemptId) {
        router.push(`/attempts/${json.attemptId}`);
      } else {
        router.push("/exams");
      }
    } catch {
      setErrorMsg("Có lỗi kết nối khi tạo đề.");
    } finally {
      setLoading(false);
    }
  }

  const totalPool = ACTIVE_PARTS.reduce((sum, p) => sum + (approvedByPart[p] ?? 0), 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cấu hình đề thi Reading</CardTitle>
          <CardDescription>
            Ngân hàng sẵn sàng: <strong>{totalPool.toLocaleString("vi-VN")} câu</strong> (
            {ACTIVE_PARTS.map((p) => `P${p}: ${(approvedByPart[p] ?? 0).toLocaleString("vi-VN")}`).join(" · ")})
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTab(v as "FULL_TEST" | "MINI_TEST" | "PART_PRACTICE");
              setShortfalls([]);
              setErrorMsg(null);
            }}
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="FULL_TEST">Reading 100 câu</TabsTrigger>
              <TabsTrigger value="MINI_TEST">Mini Reading</TabsTrigger>
              <TabsTrigger value="PART_PRACTICE">Luyện theo Part</TabsTrigger>
            </TabsList>

            <TabsContent value="FULL_TEST" className="pt-3 space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1.5 font-medium">
                    <BookOpenCheck className="size-4 text-primary" />
                    Tổng cộng: 100 câu Reading
                  </span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="size-4 text-primary" />
                    Thời gian: 75 phút (chuẩn TOEIC Reading)
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {ACTIVE_PARTS.map((p) => {
                    const req = FULL_TEST_BLUEPRINT[p] ?? 0;
                    const avail = approvedByPart[p] ?? 0;
                    const enough = avail >= req;
                    return (
                      <div
                        key={p}
                        className={`rounded-lg border p-3 text-xs space-y-1 ${
                          enough
                            ? "border-emerald-200 bg-emerald-50/70"
                            : "border-amber-200 bg-amber-50/80"
                        }`}
                      >
                        <div className="font-semibold text-sm">{PART_INFO[p].name}</div>
                        <div className="text-muted-foreground">Cần trong đề: <strong>{req} câu</strong></div>
                        <div className={enough ? "text-emerald-700 font-medium" : "text-amber-800 font-medium"}>
                          Ngân hàng hiện có: {avail.toLocaleString("vi-VN")} câu
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="MINI_TEST" className="pt-3 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMiniSize(40)}
                  className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    miniSize === 40
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="font-semibold">Mini Reading 40 câu</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    30 phút · Part 5: 16 câu · Part 6: 8 câu · Part 7: 16 câu
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMiniSize(50)}
                  className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    miniSize === 50
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="font-semibold">Mini Reading 50 câu</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    38 phút · Part 5: 20 câu · Part 6: 8 câu · Part 7: 22 câu
                  </div>
                </button>
              </div>
            </TabsContent>

            <TabsContent value="PART_PRACTICE" className="pt-3 space-y-4">
              <div className="space-y-2">
                <Label>Chọn phần muốn luyện</Label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {ACTIVE_PARTS.map((p) => {
                    const active = selectedParts.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePart(p)}
                        className={`rounded-xl border p-3.5 text-left text-xs transition-colors cursor-pointer space-y-1 ${
                          active
                            ? "border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary"
                            : "bg-card hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm">
                            {p === 5 ? (
                              <BookOpenCheck className="size-4" />
                            ) : (
                              <FileText className="size-4" />
                            )}
                            Part {p}
                          </span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {(approvedByPart[p] ?? 0).toLocaleString("vi-VN")} câu
                          </Badge>
                        </div>
                        <div className="text-[11px] font-normal text-muted-foreground">
                          {PART_INFO[p].name.replace(`Part ${p}: `, "")}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qcount">Tổng số câu muốn luyện</Label>
                  <Input
                    id="qcount"
                    type="number"
                    min={1}
                    max={100}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Gợi ý: Part 6 gồm 4 câu/đoạn (chọn 4, 8, 12, 16...). Part 7 gồm 2–5 câu/đoạn, hệ thống tự ghép nguyên đoạn không tách rời.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="duration">Thời gian làm bài (phút, để trống tự tính)</Label>
                  <Input
                    id="duration"
                    type="number"
                    min={5}
                    max={180}
                    placeholder="Tự động tính"
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t pt-5">
            <div className="space-y-1.5">
              <Label htmlFor="exam-title">Tên đề (tùy chọn)</Label>
              <Input
                id="exam-title"
                placeholder="VD: Luyện Reading buổi tối"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Chế độ làm bài</Label>
              <NativeSelect
                value={mode}
                onChange={(e) => setMode(e.target.value as "EXAM" | "PRACTICE")}
              >
                <option value="EXAM">Chế độ thi (tính giờ nghiêm ngặt)</option>
                <option value="PRACTICE">Chế độ luyện tập</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Độ khó</Label>
              <NativeSelect
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="">Tất cả độ khó</option>
                <option value="EASY">Dễ</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HARD">Khó</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>Chủ đề (tùy chọn)</Label>
              <NativeSelect
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name} ({t.count.toLocaleString("vi-VN")})
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {errorMsg && (
            <Alert variant="destructive" className="space-y-3">
              <AlertTitle className="flex items-center gap-2">
                <AlertCircle className="size-4" />
                {errorMsg}
              </AlertTitle>
              {shortfalls.length > 0 && (
                <AlertDescription>
                  <div className="rounded-md border border-red-200 bg-white overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Part</TableHead>
                          <TableHead>Cần</TableHead>
                          <TableHead>Hiện có (đã duyệt)</TableHead>
                          <TableHead>Thiếu</TableHead>
                          <TableHead>Ghi chú</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {shortfalls.map((s) => (
                          <TableRow key={s.part}>
                            <TableCell className="font-semibold">
                              Part {s.part}
                            </TableCell>
                            <TableCell>{s.required}</TableCell>
                            <TableCell>{s.available}</TableCell>
                            <TableCell className="font-bold text-red-700">
                              {s.missing > 0 ? `Thiếu ${s.missing} câu` : "Lệch kích thước nhóm"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {s.note || "Cần bổ sung và duyệt thêm câu hỏi ở trang Quản trị."}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </AlertDescription>
              )}
            </Alert>
          )}

          <div className="flex justify-end">
            <Button
              size="lg"
              onClick={handleGenerate}
              disabled={loading || (tab === "PART_PRACTICE" && selectedParts.length === 0)}
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              Tạo đề và bắt đầu làm
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function ExamGeneratorForm({
  approvedByPart,
  topics,
}: {
  approvedByPart: Record<number, number>;
  topics: TopicOption[];
}) {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Đang tải...</div>}>
      <ExamGeneratorInner approvedByPart={approvedByPart} topics={topics} />
    </Suspense>
  );
}
