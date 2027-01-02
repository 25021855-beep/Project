"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookText,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type CommandItem = {
  href: string;
  label: string;
  desc: string;
  icon: typeof LayoutDashboard;
  keywords: string;
};

export function CommandPalette({
  open,
  onOpenChange,
  isAdmin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const items = useMemo<CommandItem[]>(
    () => [
      {
        href: "/dashboard",
        label: "Tổng quan",
        desc: "Kỷ lục, streak học tập và lượt làm bài gần đây",
        icon: LayoutDashboard,
        keywords: "dashboard home tong quan streak",
      },
      {
        href: "/exams/new",
        label: "Tạo đề Reading mới",
        desc: "Đề 100 câu, Mini Test 40/50 câu hoặc luyện theo Part",
        icon: Plus,
        keywords: "tao de new exam reading part 5 6 7",
      },
      {
        href: "/exams",
        label: "Đề thi đã lưu",
        desc: "Tìm kiếm, đổi tên, làm lại hoặc xóa đề",
        icon: ClipboardList,
        keywords: "de thi exams list",
      },
      {
        href: "/review",
        label: "Ôn tập theo chủ đề & đoạn văn",
        desc: "Xem lại câu đã làm, câu sai, dạng Part 5–7 và nguyên đoạn văn",
        icon: GraduationCap,
        keywords: "on tap chu de doan van review topic part 5 6 7 passage sai",
      },
      {
        href: "/vocab",
        label: "Kho từ vựng (15.000 từ)",
        desc: "Flashcard 3D, SM-2, Quiz, Dictation, Game & quét PDF",
        icon: BookText,
        keywords: "tu vung vocab flashcard quiz game pdf srs dictation",
      },
      {
        href: "/history",
        label: "Lịch sử & Tiến bộ",
        desc: "Biểu đồ điểm số và làm lại câu sai",
        icon: History,
        keywords: "lich su history chart progress",
      },
      {
        href: "/profile",
        label: "Hồ sơ cá nhân",
        desc: "Đổi họ tên và mật khẩu tài khoản",
        icon: UserCircle2,
        keywords: "ho so profile account password",
      },
      ...(isAdmin
        ? [
            {
              href: "/admin",
              label: "Quản trị hệ thống",
              desc: "Ngân hàng câu hỏi Reading & kho từ vựng hệ thống",
              icon: ShieldCheck,
              keywords: "admin quan tri",
            },
          ]
        : []),
    ],
    [isAdmin]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.desc.toLowerCase().includes(q) ||
        i.keywords.includes(q)
    );
  }, [items, query]);

  const safeIdx = filtered.length > 0 ? Math.min(activeIdx, filtered.length - 1) : 0;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange, open]);

  function navigate(href: string) {
    onOpenChange(false);
    setQuery("");
    setActiveIdx(0);
    router.push(href);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setQuery("");
          setActiveIdx(0);
        }
      }}
    >
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Điều hướng nhanh</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-2.5 border-b px-4 py-3">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && filtered.length > 0) {
                e.preventDefault();
                setActiveIdx((i) => (i + 1) % filtered.length);
              } else if (e.key === "ArrowUp" && filtered.length > 0) {
                e.preventDefault();
                setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
              } else if (e.key === "Enter" && filtered[safeIdx]) {
                e.preventDefault();
                navigate(filtered[safeIdx].href);
              }
            }}
            placeholder="Tìm nhanh trang, tính năng... (↑ ↓ chọn, Enter mở)"
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-8"
          />
          <kbd className="hidden sm:inline-flex items-center rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground mr-6">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Không tìm thấy mục phù hợp.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === safeIdx;
              return (
                <button
                  key={item.href}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => navigate(item.href)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all cursor-pointer",
                    active ? "bg-primary/10 text-primary" : "hover:bg-muted/70 text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      active
                        ? "border-primary/25 bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{item.label}</div>
                    <div className="text-xs text-muted-foreground truncate">{item.desc}</div>
                  </div>
                  <ArrowRight
                    className={cn(
                      "size-4 shrink-0 transition-transform",
                      active ? "opacity-100 translate-x-0.5" : "opacity-0"
                    )}
                  />
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
