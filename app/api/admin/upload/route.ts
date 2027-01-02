import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { uploadMediaFile } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const rl = checkRateLimit(`upload:${admin.id}`, 30, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Tải file quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.` },
        { status: 429 }
      );
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const kindRaw = String(formData.get("kind") || "").toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Vui lòng chọn file để tải lên." }, { status: 400 });
    }

    const kind: "image" | "audio" =
      kindRaw === "audio" || file.type.startsWith("audio/") ? "audio" : "image";

    const result = await uploadMediaFile(file, kind);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Tải file thất bại.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
