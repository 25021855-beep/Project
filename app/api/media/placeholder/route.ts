import { NextRequest, NextResponse } from "next/server";

function escapeXml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Tạo file WAV hợp lệ (4 giây âm thanh sine nhẹ) cho audio placeholder.
 * Đảm bảo thẻ <audio> phát thật, tua được, không báo lỗi khi chưa tải MP3 lên Supabase Storage.
 */
function generatePlaceholderWav(durationSeconds = 4, frequency = 440): Buffer {
  const sampleRate = 8000;
  const numSamples = sampleRate * durationSeconds;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Beep mở đầu 0.35s + im lặng + beep kết thúc 0.25s để dễ nghe biết audio đang chạy
    let amplitude = 0;
    if (t < 0.35) {
      const env = Math.sin((Math.PI * t) / 0.35);
      amplitude = 0.22 * env * Math.sin(2 * Math.PI * frequency * t);
    } else if (t > durationSeconds - 0.3) {
      const local = t - (durationSeconds - 0.3);
      const env = Math.sin((Math.PI * local) / 0.3);
      amplitude = 0.16 * env * Math.sin(2 * Math.PI * (frequency * 1.25) * t);
    } else {
      // Âm nền cực nhẹ
      amplitude = 0.008 * Math.sin(2 * Math.PI * 220 * t);
    }
    const sample = Math.max(-32767, Math.min(32767, Math.round(amplitude * 32767)));
    buffer.writeInt16LE(sample, 44 + i * 2);
  }

  return buffer;
}

export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get("ref") || "image:TOEIC-Sample";
  const [kind, ...rest] = ref.split(":");
  const label = rest.join(":") || "Minh họa TOEIC";

  if (kind === "audio") {
    let hash = 0;
    for (let i = 0; i < label.length; i++) {
      hash = (hash * 31 + label.charCodeAt(i)) % 200;
    }
    const wav = generatePlaceholderWav(5, 360 + hash);
    return new NextResponse(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": wav.byteLength.toString(),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  const safeLabel = escapeXml(label.slice(0, 80));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="460" viewBox="0 0 800 460">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#eef2ff"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
  </defs>
  <rect width="800" height="460" rx="16" fill="url(#bg)"/>
  <rect x="28" y="28" width="744" height="404" rx="12" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="10 8"/>
  <g transform="translate(340, 125)">
    <rect x="0" y="0" width="120" height="88" rx="10" fill="#cbd5e1"/>
    <circle cx="36" cy="28" r="12" fill="#f8fafc"/>
    <path d="M14 74 L48 42 L74 64 L92 48 L108 74 Z" fill="#64748b"/>
  </g>
  <text x="400" y="268" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="#1e293b">Ảnh minh họa mẫu (Placeholder)</text>
  <text x="400" y="304" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" fill="#475569">${safeLabel}</text>
  <text x="400" y="346" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#64748b">Thay thế bằng ảnh thật trong trang Quản trị (Supabase Storage)</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
