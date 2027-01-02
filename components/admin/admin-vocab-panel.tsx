"use client";

import { useEffect, useState } from "react";
import type { VocabWordType } from "@prisma/client";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { VOCAB_WORD_TYPE_LABELS, VOCAB_WORD_TYPE_SHORT } from "@/lib/vocab";

type SystemDeck = {
  id: string;
  title: string;
  topic: string;
  wordCount: number;
};

type AdminWord = {
  id: string;
  deckId: string;
  term: string;
  wordType: VocabWordType;
  phonetic: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  wordForms: string;
  topic: string;
};

const EMPTY_FORM = {
  deckId: "",
  term: "",
  wordType: "NOUN" as VocabWordType,
  phonetic: "",
  meaningVi: "",
  exampleEn: "",
  wordForms: "",
};

export function AdminVocabPanel() {
  const [decks, setDecks] = useState<SystemDeck[]>([]);
  const [words, setWords] = useState<AdminWord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [deckId, setDeckId] = useState("");
  const [wordType, setWordType] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminWord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteWord, setPendingDeleteWord] = useState<AdminWord | null>(null);
  const [deletingWord, setDeletingWord] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("pageSize", "20");
      if (deckId) qs.set("deckId", deckId);
      if (wordType) qs.set("wordType", wordType);
      if (search.trim()) qs.set("search", search.trim());

      fetch(`/api/admin/vocab?${qs.toString()}`)
        .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
        .then(({ ok, json }) => {
          if (!active) return;
          if (!ok) {
            toast.error(json.error || "Không tải được kho từ vựng.");
            return;
          }
          setDecks(json.decks || []);
          setWords(json.words || []);
          setTotal(json.total || 0);
        })
        .catch(() => {
          if (active) toast.error("Lỗi tải dữ liệu từ vựng.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [deckId, page, refreshTick, search, wordType]);

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, deckId: deckId || decks[0]?.id || "" });
    setDialogOpen(true);
  }

  function openEdit(w: AdminWord) {
    setEditing(w);
    setForm({
      deckId: w.deckId,
      term: w.term,
      wordType: w.wordType,
      phonetic: w.phonetic,
      meaningVi: w.meaningVi,
      exampleEn: w.exampleEn,
      wordForms: w.wordForms,
    });
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.term.trim() || !form.meaningVi.trim()) {
      toast.error("Cần nhập đủ từ và nghĩa.");
      return;
    }
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/vocab/words/${editing.id}`
        : "/api/admin/vocab/words";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Lưu thất bại.");
        return;
      }
      toast.success(editing ? "Đã cập nhật từ hệ thống." : "Đã thêm từ mới.");
      setDialogOpen(false);
      setRefreshTick((t) => t + 1);
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(w: AdminWord) {
    setPendingDeleteWord(w);
  }

  async function confirmDeleteWord() {
    if (!pendingDeleteWord) return;
    setDeletingWord(true);
    try {
      const res = await fetch(`/api/admin/vocab/words/${pendingDeleteWord.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Xóa thất bại.");
        return;
      }
      setPendingDeleteWord(null);
      toast.success("Đã xóa từ.");
      setRefreshTick((t) => t + 1);
    } finally {
      setDeletingWord(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Kho từ vựng hệ thống</h2>
          <p className="text-xs text-muted-foreground">
            {total.toLocaleString("vi-VN")} mục từ khớp bộ lọc · {decks.length} chủ đề
          </p>
        </div>
        <Button size="sm" onClick={openAdd} disabled={decks.length === 0}>
          <Plus className="size-4" />
          Thêm từ hệ thống
        </Button>
      </div>

      <Card className="py-4">
        <CardContent className="px-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm từ hoặc nghĩa..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <NativeSelect
            value={deckId}
            onChange={(e) => {
              setPage(1);
              setDeckId(e.target.value);
            }}
          >
            <option value="">Tất cả chủ đề</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.topic} ({d.wordCount})
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            value={wordType}
            onChange={(e) => {
              setPage(1);
              setWordType(e.target.value);
            }}
          >
            <option value="">Tất cả loại từ</option>
            {Object.entries(VOCAB_WORD_TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </CardContent>
      </Card>

      <Card className="py-2">
        <CardHeader className="px-5 py-2">
          <CardTitle className="text-sm flex items-center gap-2">
            Danh sách từ (trang {page}/{totalPages})
            {loading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Từ vựng</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Nghĩa tiếng Việt</TableHead>
                <TableHead>Chủ đề</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {words.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Không có từ phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                words.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">
                      <div>{w.term}</div>
                      {w.phonetic && (
                        <div className="text-[11px] font-mono text-muted-foreground">{w.phonetic}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {VOCAB_WORD_TYPE_SHORT[w.wordType]}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate">{w.meaningVi}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{w.topic}</TableCell>
                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => openEdit(w)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-destructive"
                        onClick={() => handleDelete(w)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          Trang trước
        </Button>
        <span className="text-xs text-muted-foreground">
          {page} / {totalPages}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Trang sau
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa từ hệ thống" : "Thêm từ hệ thống"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            {!editing && (
              <div className="space-y-1">
                <Label>Chủ đề *</Label>
                <NativeSelect
                  value={form.deckId}
                  onChange={(e) => setForm((f) => ({ ...f, deckId: e.target.value }))}
                  required
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.topic}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Từ *</Label>
                <Input
                  value={form.term}
                  onChange={(e) => setForm((f) => ({ ...f, term: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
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
            <div className="space-y-1">
              <Label>Nghĩa tiếng Việt *</Label>
              <Input
                value={form.meaningVi}
                onChange={(e) => setForm((f) => ({ ...f, meaningVi: e.target.value }))}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Phiên âm</Label>
                <Input
                  value={form.phonetic}
                  onChange={(e) => setForm((f) => ({ ...f, phonetic: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Dạng từ</Label>
                <Input
                  value={form.wordForms}
                  onChange={(e) => setForm((f) => ({ ...f, wordForms: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Câu ví dụ</Label>
              <Input
                value={form.exampleEn}
                onChange={(e) => setForm((f) => ({ ...f, exampleEn: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />}
                Lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDeleteWord)}
        onOpenChange={(next) => !next && setPendingDeleteWord(null)}
        title="Xóa từ hệ thống?"
        description={`Bạn chắc chắn muốn xóa từ "${pendingDeleteWord?.term ?? ""}" khỏi kho hệ thống?`}
        loading={deletingWord}
        onConfirm={confirmDeleteWord}
      />
    </div>
  );
}
