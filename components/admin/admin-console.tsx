"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookText,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Headphones,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  QuestionFormDialog,
  type SingleQuestionRecord,
} from "@/components/admin/question-form-dialog";
import {
  GroupFormDialog,
  type GroupRecord,
} from "@/components/admin/group-form-dialog";
import { ImportDialog } from "@/components/admin/import-dialog";
import { AdminVocabPanel } from "@/components/admin/admin-vocab-panel";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ACTIVE_PARTS, DIFFICULTY_LABELS, LISTENING_ENABLED, PART_INFO, STATUS_LABELS } from "@/lib/toeic";

export type BankItem = {
  kind: "single" | "group";
  id: string;
  part: number;
  title: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  status: "DRAFT" | "APPROVED";
  questionCount: number;
  hasAudio: boolean;
  hasImage: boolean;
  createdAt?: string;
  data: SingleQuestionRecord | GroupRecord;
};

type AdminConsoleProps = {
  stats: {
    totalQuestions: number;
    approvedQuestions: number;
    draftQuestions: number;
    byPart: Record<number, { approved: number; draft: number }>;
  };
  initialItems: BankItem[];
  initialTotal: number;
};

export function AdminConsole({
  stats,
  initialItems,
  initialTotal,
}: AdminConsoleProps) {
  const router = useRouter();
  const [items, setItems] = useState<BankItem[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const isFirstRender = useRef(true);

  const [part, setPart] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [status, setStatus] = useState("");
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");

  const [singleOpen, setSingleOpen] = useState(false);
  const [editingSingle, setEditingSingle] = useState<SingleQuestionRecord | null>(null);
  const [groupOpen, setGroupOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [adminSection, setAdminSection] = useState<"questions" | "vocab">("questions");
  const [pendingDelete, setPendingDelete] = useState<BankItem | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    // Bỏ qua fetch thừa ở lần mount đầu tiên vì đã có dữ liệu SSR từ server
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("pageSize", "20");
      if (part) qs.set("part", part);
      if (difficulty) qs.set("difficulty", difficulty);
      if (status) qs.set("status", status);
      if (topic.trim()) qs.set("topic", topic.trim());
      if (search.trim()) qs.set("search", search.trim());

      fetch(`/api/admin/questions?${qs.toString()}`)
        .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
        .then(({ ok, json }) => {
          if (!active) return;
          if (!ok) {
            toast.error(json.error || "Không thể tải danh sách.");
            return;
          }
          setItems(json.items);
          setTotal(json.total);
        })
        .catch(() => {
          if (active) toast.error("Lỗi tải dữ liệu.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search || topic ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, part, difficulty, status, topic, search, refreshTick]);

  const refreshAll = useCallback(() => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
    router.refresh();
  }, [router]);

  async function toggleStatus(item: BankItem) {
    const nextStatus = item.status === "APPROVED" ? "DRAFT" : "APPROVED";
    const url =
      item.kind === "single"
        ? `/api/admin/questions/${item.id}`
        : `/api/admin/groups/${item.id}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      toast.error("Không thể cập nhật trạng thái.");
      return;
    }
    toast.success(`Đã chuyển sang "${STATUS_LABELS[nextStatus]}".`);
    refreshAll();
  }

  function handleDelete(item: BankItem) {
    setPendingDelete(item);
  }

  async function confirmDeleteItem() {
    if (!pendingDelete) return;
    setDeletingItem(true);
    try {
      const url =
        pendingDelete.kind === "single"
          ? `/api/admin/questions/${pendingDelete.id}`
          : `/api/admin/groups/${pendingDelete.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Xóa thất bại.");
        return;
      }
      setPendingDelete(null);
      toast.success("Đã xóa thành công.");
      refreshAll();
    } finally {
      setDeletingItem(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Button
          size="sm"
          variant={adminSection === "questions" ? "default" : "outline"}
          onClick={() => setAdminSection("questions")}
        >
          <ClipboardList className="size-4" />
          Ngân hàng câu hỏi ({stats.totalQuestions.toLocaleString("vi-VN")})
        </Button>
        <Button
          size="sm"
          variant={adminSection === "vocab" ? "default" : "outline"}
          onClick={() => setAdminSection("vocab")}
        >
          <BookText className="size-4" />
          Kho từ vựng hệ thống
        </Button>
      </div>

      {adminSection === "vocab" ? (
        <AdminVocabPanel />
      ) : (
        <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Quản trị ngân hàng câu hỏi
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {LISTENING_ENABLED
              ? "Quản lý đủ 7 Part (câu đơn & nhóm), upload ảnh/MP3 riêng tư và nhập Excel/CSV."
              : "Quản lý câu hỏi Reading (Part 5: chọn đáp án đúng; Part 6 & 7: đọc đoạn văn). Phần Listening tạm ẩn và sẽ bổ sung sau."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
          >
            <FileSpreadsheet className="size-4" />
            Nhập Excel/CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setEditingGroup(null);
              setGroupOpen(true);
            }}
          >
            <Layers className="size-4" />
            {LISTENING_ENABLED ? "Thêm nhóm (P3,4,6,7)" : "Thêm đoạn văn (P6, P7)"}
          </Button>
          <Button
            onClick={() => {
              setEditingSingle(null);
              setSingleOpen(true);
            }}
          >
            <Plus className="size-4" />
            {LISTENING_ENABLED ? "Thêm câu đơn (P1,2,5)" : "Thêm câu đơn (P5)"}
          </Button>
        </div>
      </div>

      {/* Thống kê */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Tổng số câu hỏi
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {stats.totalQuestions}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Đã duyệt (đưa vào tạo đề)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {stats.approvedQuestions}
          </CardContent>
        </Card>
        <Card className="py-4 gap-1">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Bản nháp
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-700">
            {stats.draftQuestions}
          </CardContent>
        </Card>
      </div>

      <div className={LISTENING_ENABLED ? "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2" : "grid grid-cols-1 sm:grid-cols-3 gap-3"}>
        {ACTIVE_PARTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setPart((prev) => (prev === String(p) ? "" : String(p)));
              setPage(1);
            }}
            className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
              part === String(p)
                ? "border-primary bg-primary/5"
                : "bg-card hover:bg-muted/50"
            }`}
          >
            <div className="text-xs font-semibold">{PART_INFO[p]?.name ?? `Part ${p}`}</div>
            <div className="text-xs text-emerald-700 font-medium mt-1">
              Duyệt: {(stats.byPart[p]?.approved ?? 0).toLocaleString("vi-VN")}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Nháp: {(stats.byPart[p]?.draft ?? 0).toLocaleString("vi-VN")}
            </div>
          </button>
        ))}
      </div>

      {/* Bộ lọc */}
      <Card className="py-4">
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
            <Input
              className="pl-9"
              placeholder="Tìm nội dung câu hỏi, tiêu đề, chủ đề..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <NativeSelect
            value={part}
            onChange={(e) => {
              setPart(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả Part</option>
            {ACTIVE_PARTS.map((p) => (
              <option key={p} value={String(p)}>
                Part {p}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Mọi độ khó</option>
            <option value="EASY">Dễ</option>
            <option value="MEDIUM">Trung bình</option>
            <option value="HARD">Khó</option>
          </NativeSelect>
          <NativeSelect
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Mọi trạng thái</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="DRAFT">Nháp</option>
          </NativeSelect>
          <Input
            placeholder="Lọc theo chủ đề..."
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(1);
            }}
            className="lg:col-span-2"
          />
        </CardContent>
      </Card>

      {/* Bảng dữ liệu */}
      <Card className="py-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
            <Loader2 className="size-4 animate-spin" />
            Đang tải ngân hàng câu hỏi...
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Không tìm thấy câu hỏi nào phù hợp bộ lọc.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Part</TableHead>
                <TableHead className="w-24">Loại</TableHead>
                <TableHead>Nội dung / Tiêu đề</TableHead>
                <TableHead className="w-36">Chủ đề</TableHead>
                <TableHead className="w-28">Độ khó</TableHead>
                <TableHead className="w-28">Trạng thái</TableHead>
                <TableHead className="w-36 text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={`${item.kind}-${item.id}`}>
                  <TableCell className="font-semibold">P{item.part}</TableCell>
                  <TableCell>
                    {item.kind === "group" ? (
                      <Badge variant="secondary">
                        Nhóm ({item.questionCount})
                      </Badge>
                    ) : (
                      <Badge variant="outline">Câu đơn</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="max-w-md truncate font-medium text-sm">
                      {item.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {item.hasAudio && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Headphones className="size-3" /> Audio
                        </span>
                      )}
                      {item.hasImage && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <ImageIcon className="size-3" /> Ảnh
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {item.topic}
                  </TableCell>
                  <TableCell className="text-xs">
                    <Badge
                      variant={
                        item.difficulty === "EASY"
                          ? "success"
                          : item.difficulty === "HARD"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {DIFFICULTY_LABELS[item.difficulty]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => toggleStatus(item)}
                      className="cursor-pointer"
                      title="Nhấn để chuyển đổi Nháp / Đã duyệt"
                    >
                      <Badge
                        variant={
                          item.status === "APPROVED" ? "success" : "outline"
                        }
                        className="gap-1"
                      >
                        <CheckCircle2 className="size-3" />
                        {STATUS_LABELS[item.status]}
                      </Badge>
                    </button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (item.kind === "single") {
                            setEditingSingle(item.data as SingleQuestionRecord);
                            setSingleOpen(true);
                          } else {
                            setEditingGroup(item.data as GroupRecord);
                            setGroupOpen(true);
                          }
                        }}
                        title="Sửa"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(item)}
                        title="Xóa"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Tổng: <strong>{total}</strong> mục · Trang {page}/{totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Trang trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Trang sau
          </Button>
        </div>
      </div>

      <QuestionFormDialog
        key={singleOpen ? `single-${editingSingle?.id ?? "new"}` : "single-closed"}
        open={singleOpen}
        onOpenChange={setSingleOpen}
        initial={editingSingle}
        onSaved={refreshAll}
      />
      <GroupFormDialog
        key={groupOpen ? `group-${editingGroup?.id ?? "new"}` : "group-closed"}
        open={groupOpen}
        onOpenChange={setGroupOpen}
        initial={editingGroup}
        onSaved={refreshAll}
      />
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={refreshAll}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(next) => !next && setPendingDelete(null)}
        title="Xác nhận xóa"
        description={
          pendingDelete?.kind === "group"
            ? `Bạn chắc chắn muốn xóa nhóm câu hỏi này (${pendingDelete.questionCount} câu con)? Hành động này không thể hoàn tác.`
            : "Bạn chắc chắn muốn xóa câu hỏi này? Hành động này không thể hoàn tác."
        }
        loading={deletingItem}
        onConfirm={confirmDeleteItem}
      />
        </>
      )}
    </div>
  );
}
