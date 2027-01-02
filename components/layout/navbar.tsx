"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  BookText,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CommandPalette } from "@/components/ui/command-palette";
import { cn } from "@/lib/utils";

type NavbarProps = {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: "USER" | "ADMIN";
  } | null;
};

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navLinks = user
    ? [
        { href: "/dashboard", label: "Tổng quan", shortLabel: "Tổng quan", icon: LayoutDashboard },
        { href: "/exams", label: "Đề thi", shortLabel: "Đề thi", icon: ClipboardList },
        { href: "/review", label: "Ôn tập", shortLabel: "Ôn tập", icon: GraduationCap },
        { href: "/vocab", label: "Từ vựng", shortLabel: "Từ vựng", icon: BookText },
        { href: "/history", label: "Lịch sử & Tiến bộ", shortLabel: "Lịch sử", icon: History },
        ...(user.role === "ADMIN"
          ? [{ href: "/admin", label: "Quản trị", shortLabel: "Quản trị", icon: ShieldCheck }]
          : []),
      ]
    : [];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Đã đăng xuất.");
      router.push("/login");
    } catch {
      toast.error("Không thể đăng xuất.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur-md shadow-[0_1px_0_0_rgba(15,23,42,0.04)] transition-shadow">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 xl:gap-6">
          <Link
            href={user ? "/dashboard" : "/"}
            className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap font-bold text-lg tracking-tight text-primary"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
              <BookOpen className="size-5" />
            </span>
            <span>TOEIC Master VN</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 xl:px-3 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-primary/10 text-primary shadow-[inset_0_0_0_1px_oklch(0.41_0.16_264_/_0.14)]"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="xl:hidden">{link.shortLabel}</span>
                  <span className="hidden xl:inline">{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex shrink-0 items-center gap-2 xl:gap-3">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-input bg-background/70 px-2.5 xl:px-3 text-xs text-muted-foreground shadow-xs transition-all duration-200 hover:bg-card hover:text-foreground hover:border-primary/30 cursor-pointer"
                title="Tìm nhanh (Ctrl+K)"
              >
                <Search className="size-3.5 shrink-0" />
                <span className="hidden 2xl:inline">Tìm nhanh</span>
                <kbd className="whitespace-nowrap rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                  Ctrl K
                </kbd>
              </button>

              <Link
                href="/profile"
                className="flex min-w-0 max-w-[200px] flex-col items-end leading-tight rounded-lg px-2.5 py-1.5 hover:bg-muted/80 transition-colors"
                title="Quản lý hồ sơ cá nhân"
              >
                <span className="max-w-full truncate whitespace-nowrap text-sm font-medium">
                  {user.fullName}
                </span>
                <div className="hidden xl:flex max-w-full items-center gap-1.5">
                  <span className="max-w-[165px] truncate whitespace-nowrap text-xs text-muted-foreground">
                    {user.email}
                  </span>
                  {user.role === "ADMIN" && (
                    <Badge variant="default" className="shrink-0 px-1.5 py-0 text-[10px]">
                      ADMIN
                    </Badge>
                  )}
                </div>
              </Link>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 whitespace-nowrap"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut className="size-4 shrink-0" />
                Đăng xuất
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="whitespace-nowrap" asChild>
                <Link href="/login">Đăng nhập</Link>
              </Button>
              <Button size="sm" className="whitespace-nowrap" asChild>
                <Link href="/register">Đăng ký miễn phí</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-1">
          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCmdOpen(true)}
              aria-label="Tìm nhanh"
            >
              <Search className="size-4" />
            </Button>
          )}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Mở menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-primary">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <BookOpen className="size-4" />
                  </span>
                  TOEIC Master VN
                </SheetTitle>
              </SheetHeader>
              <Separator />
              <div className="flex flex-col gap-1">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const active =
                    pathname === link.href || pathname.startsWith(`${link.href}/`);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
              <div className="mt-auto space-y-2 pt-4 border-t">
                {user ? (
                  <>
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <UserCircle2 className="size-4" />
                      <span className="truncate">{user.fullName}</span>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="w-full justify-start"
                    >
                      <LogOut className="size-4" />
                      Đăng xuất
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" size="sm" className="w-full" asChild>
                      <Link href="/login" onClick={() => setMobileOpen(false)}>
                        Đăng nhập
                      </Link>
                    </Button>
                    <Button size="sm" className="w-full" asChild>
                      <Link href="/register" onClick={() => setMobileOpen(false)}>
                        Đăng ký miễn phí
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {user && (
        <CommandPalette
          open={cmdOpen}
          onOpenChange={setCmdOpen}
          isAdmin={user.role === "ADMIN"}
        />
      )}
    </header>
  );
}
