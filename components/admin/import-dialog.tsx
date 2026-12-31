"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type PreviewRow = {
  rowNumber: number;
  valid: boolean;
  errors: string[];
  rawSummary: {
    part: string;
    groupKey: string;
    prompt: string;
    correctOption: string;
    status: string;
  };
};

type PreviewResult = {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: PreviewRow[];
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
};

export function ImportDialog({ open, onOpenChange, onImported }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);

  async function handlePreview(selectedFile: File) {
    setFile(selectedFile);
    setPreview(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("mode", "preview");
      const res = await fetch("/api/admin/import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể đọc file.");
        return;
      }
      setPreview(json);
    } catch {
      toast.error("Lỗi phân tích file Excel/CSV.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCommit() {
    if (!file || !preview || preview.invalidCount > 0) return;
    setCommitting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "commit");
      const res = await fetch("/api/admin/import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Nhập dữ liệu thất bại.");
        return;
      }
      toast.success(
        `Đã nhập ${json.totalQuestionsImported} câu (${json.createdSingles} câu đơn, ${json.createdGroups} nhóm).`
      );
      setFile(null);
      setPreview(null);
      onOpenChange(false);
      onImported();
    } catch {
      toast.error("Có lỗi khi lưu dữ liệu vào cơ sở dữ liệu.");
    } finally {
      setCommitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5 text-primary" />
            Nhập câu hỏi hàng loạt từ Excel / CSV
          </DialogTitle>
          <DialogDescription>
            Tải file mẫu để xem đúng tên cột. Với Part 3, 4, 6, 7, hãy dùng chung{" "}
            <code>group_key</code> để hệ thống tự động gom thành nhóm.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/import/template?format=xlsx" download>
                <Download className="size-4" />
                Tải file mẫu (.xlsx)
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/admin/import/template?format=csv" download>
                <Download className="size-4" />
                Tải file mẫu (.csv)
              </a>
            </Button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 p-6 text-center hover:border-primary/60 hover:bg-primary/5 transition-colors">
            {loading ? (
              <Loader2 className="size-7 animate-spin text-primary" />
            ) : (
              <Upload className="size-7 text-muted-foreground" />
            )}
            <div className="text-sm font-medium">
              {file ? file.name : "Chọn file Excel (.xlsx, .xls) hoặc CSV (.csv)"}
            </div>
            <div className="text-xs text-muted-foreground">
              Hệ thống sẽ kiểm tra và xem trước lỗi từng dòng trước khi lưu
            </div>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handlePreview(f);
                e.target.value = "";
              }}
            />
          </label>

          {preview && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">Tổng: {preview.totalRows} dòng</Badge>
                <Badge variant="success">Hợp lệ: {preview.validCount}</Badge>
                {preview.invalidCount > 0 && (
                  <Badge variant="destructive">Lỗi: {preview.invalidCount}</Badge>
                )}
              </div>

              {preview.invalidCount > 0 ? (
                <Alert variant="destructive">
                  <AlertDescription className="flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    Có {preview.invalidCount} dòng chưa hợp lệ. Hãy sửa các lỗi bên dưới trong file rồi tải lại.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="success">
                  <AlertDescription className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0" />
                    Tất cả {preview.validCount} dòng đều hợp lệ! Nhấn &quot;Xác nhận nhập&quot; để lưu vào cơ sở dữ liệu.
                  </AlertDescription>
                </Alert>
              )}

              <div className="max-h-72 overflow-y-auto rounded-lg border custom-scrollbar">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Dòng</TableHead>
                      <TableHead className="w-16">Part</TableHead>
                      <TableHead className="w-28">Nhóm</TableHead>
                      <TableHead>Câu hỏi</TableHead>
                      <TableHead className="w-20">Đáp án</TableHead>
                      <TableHead>Kết quả kiểm tra</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.rows.map((r) => (
                      <TableRow
                        key={r.rowNumber}
                        className={r.valid ? "" : "bg-red-50/70"}
                      >
                        <TableCell className="font-mono text-xs">
                          #{r.rowNumber}
                        </TableCell>
                        <TableCell>{r.rawSummary.part || "—"}</TableCell>
                        <TableCell className="text-xs font-mono">
                          {r.rawSummary.groupKey || "—"}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs">
                          {r.rawSummary.prompt || "—"}
                        </TableCell>
                        <TableCell className="font-semibold text-xs">
                          {r.rawSummary.correctOption || "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {r.valid ? (
                            <span className="text-emerald-700 font-medium">
                              Hợp lệ ({r.rawSummary.status})
                            </span>
                          ) : (
                            <ul className="list-disc pl-4 text-red-700 space-y-0.5">
                              {r.errors.map((err, i) => (
                                <li key={i}>{err}</li>
                              ))}
                            </ul>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button
            type="button"
            disabled={!preview || preview.invalidCount > 0 || committing}
            onClick={handleCommit}
          >
            {committing && <Loader2 className="size-4 animate-spin" />}
            Xác nhận nhập ({preview?.validCount ?? 0} dòng)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
