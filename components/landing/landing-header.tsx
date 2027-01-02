"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type LandingHeaderProps = {
  isAuthenticated: boolean;
  userName?: string | null;
};

const NAV_ITEMS = [
  { href: "#tinh-nang", id: "tinh-nang", label: "Tính năng" },
  { href: "#trai-nghiem", id: "trai-nghiem", label: "Trải nghiệm" },
  { href: "#cau-truc-de", id: "cau-truc-de", label: "Cấu trúc đề" },
  { href: "#tu-vung", id: "tu-vung", label: "Từ vựng" },
  { href: "#cach-hoat-dong", id: "cach-hoat-dong", label: "Cách hoạt động" },
  { href: "#hoi-dap", id: "hoi-dap", label: "Hỏi đáp" },
];

export function LandingHeader({ isAuthenticated, userName }: LandingHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 16);
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateScroll);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const sectionEls = NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter((el): el is HTMLElement => Boolean(el));

    const observer =
      typeof IntersectionObserver !== "undefined" && sectionEls.length > 0
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries
                .filter((e) => e.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
              if (visible[0]?.target?.id) {
                setActiveId(visible[0].target.id);
              }
            },
            { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
          )
        : null;

    sectionEls.forEach((el) => observer?.observe(el));

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer?.disconnect();
    };
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-300",
        scrolled
          ? "border-b bg-card/95 shadow-sm backdrop-blur-md"
          : "border-b border-transparent bg-card/75 backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-bold text-lg tracking-tight text-primary shrink-0"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
            <BookOpen className="size-5" />
          </span>
          <span>TOEIC Master VN</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "pointer-events-none absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-primary transition-transform duration-300 origin-center",
                    active ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </a>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <>
              {userName && (
                <span className="hidden xl:inline text-sm text-muted-foreground max-w-[160px] truncate">
                  Xin chào, <strong className="text-foreground">{userName}</strong>
                </span>
              )}
              <Button size="sm" className="group" asChild>
                <Link href="/dashboard">
                  Vào giao diện học tập
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Đăng nhập</Link>
              </Button>
              <Button size="sm" className="group" asChild>
                <Link href="/register">
                  Đăng ký miễn phí
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <div className="md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Mở menu điều hướng">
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
                {NAV_ITEMS.map((item) => {
                  const active = activeId === item.id;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </div>
              <div className="mt-auto border-t pt-4 flex flex-col gap-2">
                {isAuthenticated ? (
                  <Button size="sm" className="w-full" asChild>
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                      Vào giao diện học tập
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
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

      {/* Scroll progress indicator */}
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-transparent overflow-hidden"
      >
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-primary via-indigo-500 to-emerald-500 transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>
    </header>
  );
}
