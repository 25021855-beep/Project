type BucketEntry = {
  timestamps: number[];
};

const buckets = new Map<string, BucketEntry>();

/**
 * Rate-limit cửa sổ trượt nhẹ trong RAM server (chống bấm spam tạo đề / upload / import).
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const entry = buckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, entry);
    return { ok: false, retryAfterSec };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  // Dọn định kỳ tránh phình RAM nếu chạy dài ngày
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.timestamps.every((t) => t <= cutoff)) buckets.delete(k);
    }
  }

  return { ok: true };
}
