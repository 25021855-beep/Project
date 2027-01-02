import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, invalidateProfileCache, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/utils/supabase/server";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(100, "Họ tên tối đa 100 ký tự."),
});

export async function PATCH(request: NextRequest) {
  try {
    const profile = await requireUserApi();
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Họ tên không hợp lệ." },
        { status: 400 }
      );
    }

    const updated = await prisma.profile.update({
      where: { id: profile.id },
      data: { fullName: parsed.data.fullName },
      select: { id: true, email: true, fullName: true, role: true },
    });

    // Đồng bộ metadata trên Supabase Auth (best-effort)
    try {
      const supabase = await createClient();
      await supabase.auth.updateUser({
        data: { full_name: parsed.data.fullName },
      });
    } catch {
      // ignore metadata sync error
    }

    invalidateProfileCache(profile.id);
    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể cập nhật hồ sơ." }, { status: 500 });
  }
}
