export type SrsState = {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
};

export type SrsResult = SrsState & {
  nextReviewAt: Date;
};

/**
 * Thuật toán lặp lại ngắt quãng SM-2 rút gọn:
 * - quality: 1 (quên/sai), 3 (nhớ tạm), 4 (nhớ tốt), 5 (thuộc vững)
 * - Tự động giữ easeFactor >= 1.3 và lên lịch nextReviewAt.
 */
export function computeNextSrs(
  prev: SrsState,
  quality: number,
  now: Date = new Date()
): SrsResult {
  const q = Math.min(5, Math.max(0, Math.round(quality)));
  let { repetitions, intervalDays, easeFactor } = prev;

  if (!Number.isFinite(easeFactor) || easeFactor < 1.3) {
    easeFactor = 2.5;
  }

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  const nextEase =
    easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.round(Math.max(1.3, nextEase) * 100) / 100;

  const nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000);
  return { repetitions, intervalDays, easeFactor, nextReviewAt };
}

/**
 * Tính chuỗi ngày học liên tiếp (study streak) theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
 */
export function computeStudyStreak(dates: Array<Date | string>): number {
  if (dates.length === 0) return 0;

  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const daySet = new Set<string>();
  for (const d of dates) {
    const dt = typeof d === "string" ? new Date(d) : d;
    if (!Number.isNaN(dt.getTime())) {
      daySet.add(fmt.format(dt));
    }
  }
  if (daySet.size === 0) return 0;

  const todayStr = fmt.format(new Date());
  const yesterdayStr = fmt.format(new Date(Date.now() - 86_400_000));

  let cursorMs: number;
  if (daySet.has(todayStr)) {
    cursorMs = Date.now();
  } else if (daySet.has(yesterdayStr)) {
    cursorMs = Date.now() - 86_400_000;
  } else {
    return 0;
  }

  let streak = 0;
  while (streak < 3650) {
    const key = fmt.format(new Date(cursorMs));
    if (!daySet.has(key)) break;
    streak += 1;
    cursorMs -= 86_400_000;
  }
  return streak;
}
