"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);

  const clearTimers = () => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (hideRef.current) {
      clearTimeout(hideRef.current);
      hideRef.current = null;
    }
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
  };

  // Hoàn tất thanh tiến độ khi route thay đổi
  useEffect(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();

    const finishId = requestAnimationFrame(() => {
      setProgress(100);
      hideRef.current = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 240);
    });

    return () => cancelAnimationFrame(finishId);
  }, [pathname, searchParams]);

  // Bắt đầu thanh tiến độ ngay khi bấm vào liên kết nội bộ
  useEffect(() => {
    const startBar = () => {
      if (activeRef.current) return;
      activeRef.current = true;
      clearTimers();
      setVisible(true);
      setProgress(16);

      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 86) return prev;
          const step = prev < 50 ? 11 : prev < 75 ? 5 : 2;
          return Math.min(86, prev + step);
        });
      }, 160);

      // Phòng hờ nếu điều hướng bị hủy hoặc trễ bất thường
      safetyRef.current = setTimeout(() => {
        activeRef.current = false;
        clearTimers();
        setVisible(false);
        setProgress(0);
      }, 8000);
    };

    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        const nextFull = `${url.pathname}${url.search}`;
        const curFull = `${window.location.pathname}${window.location.search}`;
        if (nextFull === curFull) return;
        startBar();
      } catch {
        // ignore invalid URLs
      }
    };

    const handlePopState = () => startBar();

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] bg-transparent print:hidden"
    >
      <div
        className="h-full bg-gradient-to-r from-primary via-indigo-500 to-emerald-500 shadow-[0_0_10px_oklch(0.41_0.16_264_/_0.55)] transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress >= 100 ? 0 : 1,
        }}
      />
    </div>
  );
}
