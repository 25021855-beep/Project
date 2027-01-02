import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getAuthIdentity, invalidateProfileCache } from "@/lib/auth";

export async function POST() {
  try {
    const identity = await getAuthIdentity().catch(() => null);
    const supabase = await createClient();
    await supabase.auth.signOut();
    if (identity?.id) {
      invalidateProfileCache(identity.id);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Không thể đăng xuất." }, { status: 500 });
  }
}
