import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VOCAB_WORD_TYPE_LABELS } from "@/lib/vocab";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUserApi();
    const { id } = await context.params;
    const format =
      request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "xlsx";

    const deck = await prisma.vocabDeck.findFirst({
      where: {
        id,
        OR: [{ sourceType: "SYSTEM" }, { userId: user.id }],
      },
      select: { id: true, title: true },
    });

    if (!deck) {
      return NextResponse.json({ error: "Không tìm thấy bộ từ." }, { status: 404 });
    }

    const words = await prisma.vocabWord.findMany({
      where: { deckId: deck.id },
      orderBy: { createdAt: "asc" },
      take: 5000,
    });

    const rows = words.map((w, idx) => ({
      STT: idx + 1,
      "Từ vựng": w.term,
      "Loại từ": VOCAB_WORD_TYPE_LABELS[w.wordType],
      "Phiên âm": w.phonetic,
      "Nghĩa tiếng Việt": w.meaningVi,
      "Dạng từ": w.wordForms,
      "Ví dụ tiếng Anh": w.exampleEn,
      "Chủ đề": w.topic,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tu vung");

    const safeName = deck.title
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "tu-vung";

    if (format === "csv") {
      const csv = "\uFEFF" + XLSX.utils.sheet_to_csv(ws);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.csv"`,
        },
      });
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeName}.xlsx"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể xuất file bộ từ." }, { status: 500 });
  }
}
