"use client";

import { useEffect, useRef, useState } from "react";
import { Headphones, Lock, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAttemptStore } from "@/stores/attempt-store";

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function StickyAudioPlayer({
  attemptId,
  audioKey,
  audioUrl,
  label,
  mode,
}: {
  attemptId: string;
  audioKey: string;
  audioUrl: string;
  label: string;
  mode: "EXAM" | "PRACTICE";
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioError, setAudioError] = useState(false);

  const playedAudioKeys = useAttemptStore((s) => s.playedAudioKeys);
  const markAudioPlayed = useAttemptStore((s) => s.markAudioPlayed);
  const storageKey = `toeic-played-${attemptId}-${audioKey}`;
  const [localEnded, setLocalEnded] = useState(false);

  useEffect(() => {
    if (mode !== "EXAM") return;
    try {
      if (window.localStorage.getItem(storageKey) === "1") {
        markAudioPlayed(audioKey);
      }
    } catch {
      // ignore storage error
    }
  }, [audioKey, markAudioPlayed, mode, storageKey]);

  const hasLockedEnded =
    mode === "EXAM" && (localEnded || Boolean(playedAudioKeys[audioKey]));

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = mode === "EXAM" ? 1 : playbackRate;
    }
  }, [playbackRate, mode, audioUrl]);

  function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (mode === "EXAM" && hasLockedEnded) return;

    if (el.paused) {
      el.play().catch(() => {
        setPlaying(false);
      });
    } else {
      if (mode === "PRACTICE") {
        el.pause();
      }
    }
  }

  function handleEnded() {
    setPlaying(false);
    if (mode === "EXAM") {
      setLocalEnded(true);
      markAudioPlayed(audioKey);
      try {
        window.localStorage.setItem(storageKey, "1");
      } catch {
        // ignore storage error
      }
    }
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    if (mode === "EXAM") return;
    const el = audioRef.current;
    if (!el) return;
    const nextTime = Number(e.target.value);
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function handleRestart() {
    if (mode === "EXAM") return;
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    el.play().catch(() => {});
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="sticky top-14 z-30 border-b bg-indigo-50/95 backdrop-blur px-4 py-2.5 shadow-xs">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Headphones className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-slate-900">
                {label}
              </span>
              <Badge variant={mode === "EXAM" ? "warning" : "secondary"} className="text-[10px]">
                {mode === "EXAM" ? "Thi: nghe 1 lần" : "Luyện: được tua"}
              </Badge>
            </div>
          </div>
        </div>

        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={handleEnded}
          onError={() => {
            setPlaying(false);
            setAudioError(true);
          }}
        />

        <div className="flex flex-1 items-center gap-2.5 min-w-[240px] max-w-xl">
          {audioError ? (
            <div className="flex items-center gap-1.5 rounded-md bg-red-100 px-3 py-1.5 text-xs font-medium text-red-800">
              Không tải được file audio. Vui lòng kiểm tra kết nối hoặc tải lại trang.
            </div>
          ) : mode === "EXAM" && hasLockedEnded ? (
            <div className="flex items-center gap-1.5 rounded-md bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-900">
              <Lock className="size-3.5" />
              Đã phát hết 1 lượt (chế độ thi)
            </div>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                onClick={togglePlay}
                disabled={mode === "EXAM" && playing}
                className="shrink-0"
              >
                {playing ? (
                  <>
                    <Pause className="size-3.5" />
                    {mode === "EXAM" ? "Đang phát" : "Tạm dừng"}
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" />
                    Phát audio
                  </>
                )}
              </Button>
              {mode === "PRACTICE" && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 shrink-0"
                  onClick={handleRestart}
                  title="Nghe lại từ đầu"
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              )}
              <span className="text-xs font-mono text-muted-foreground w-10 text-right shrink-0">
                {formatSec(currentTime)}
              </span>
              {mode === "PRACTICE" ? (
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full accent-primary cursor-pointer"
                  aria-label="Tua audio"
                />
              ) : (
                <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-200">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
              <span className="text-xs font-mono text-muted-foreground w-10 shrink-0">
                {formatSec(duration)}
              </span>
            </>
          )}
        </div>

        {mode === "PRACTICE" ? (
          <div className="flex items-center gap-1.5 text-xs">
            <Volume2 className="size-3.5 text-muted-foreground" />
            <select
              className="rounded border bg-card px-2 py-1 text-xs"
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
            >
              <option value={0.75}>0.75x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
            </select>
          </div>
        ) : null}
      </div>
    </div>
  );
}
