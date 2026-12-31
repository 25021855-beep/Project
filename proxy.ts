import { type NextRequest } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Áp dụng cho các route cần làm mới phiên, bỏ qua tài nguyên tĩnh và placeholder media.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/media/placeholder|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav)$).*)",
  ],
};
