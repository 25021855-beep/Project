import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { VocabWordType } from "@prisma/client";
import { z } from "zod";
import { AuthError, requireUserApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { MAX_PDF_BYTES } from "@/lib/vocab";
import { extractVocabFromPdfBuffer, parseVocabText } from "@/lib/vocab-pdf-parser";

const commitWordSchema = z.object({
  term: z.string().trim().min(1).max(100),
  wordType: z.enum([
    "NOUN",
    "VERB",
    "ADJ",
    "ADV",
    "PHRASAL_VERB",
    "COLLOCATION",
    "COMPOUND",
    "PHRASE",
  ]),
  phonetic: z.string().trim().max(80).optional().default(""),
  meaningVi: z.string().trim().min(1).max(300),
  exampleEn: z.string().trim().max(400).optional().default(""),
});

const commitPayloadSchema = z.object({
  title: z.string().trim().min(2, "Vui lòng đặt tên bộ từ.").max(150),
  topic: z.string().trim().min(1).max(100).optional().default("Từ vựng từ giáo viên (PDF)"),
  fileName: z.string().trim().max(200).optional().default("tai-lieu.pdf"),
  words: z.array(commitWordSchema).min(1, "Cần ít nhất 1 từ vựng để lưu.").max(2000),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireUserApi();
    const rl = checkRateLimit(`vocab-pdf:${user.id}`, 10, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Thao tác quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.` },
        { status: 429 }
      );
    }

    const contentType = request.headers.get("content-type") || "";

    // Chế độ 2: JSON commit (lưu danh sách từ đã quét & người dùng đã xem trước / chỉnh sửa)
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const parsed = commitPayloadSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu bộ từ không hợp lệ." },
          { status: 400 }
        );
      }

      const v = parsed.data;
      const deckId = crypto.randomUUID();

      await prisma.$transaction(async (tx) => {
        await tx.vocabDeck.create({
          data: {
            id: deckId,
            userId: user.id,
            title: v.title,
            topic: v.topic,
            description: `Tự động quét từ file "${v.fileName}"`,
            sourceType: "PDF",
            fileName: v.fileName,
            wordCount: v.words.length,
          },
        });

        await tx.vocabWord.createMany({
          data: v.words.map((w) => ({
            id: crypto.randomUUID(),
            deckId,
            term: w.term,
            wordType: w.wordType as VocabWordType,
            phonetic: w.phonetic ?? "",
            meaningVi: w.meaningVi,
            exampleEn: w.exampleEn ?? "",
            topic: v.topic,
            isSystem: false,
          })),
        });
      });

      return NextResponse.json(
        { ok: true, deckId, wordCount: v.words.length },
        { status: 201 }
      );
    }

    // Chế độ 1: Multipart upload PDF/TXT để scan xem trước
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file PDF hoặc TXT chứa danh sách từ mới." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "Dung lượng file tối đa 10 MB." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["pdf", "txt", "csv"].includes(ext)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ file PDF (.pdf), TXT (.txt) hoặc CSV (.csv)." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    let entries = [];
    let rawTextLength = 0;

    if (ext === "pdf") {
      const scanned = await extractVocabFromPdfBuffer(arrayBuffer);
      entries = scanned.entries;
      rawTextLength = scanned.rawTextLength;
    } else {
      const text = new TextDecoder("utf-8").decode(arrayBuffer);
      rawTextLength = text.length;
      entries = parseVocabText(text);
    }

    if (entries.length === 0) {
      return NextResponse.json(
        {
          error:
            rawTextLength < 20
              ? "Không trích xuất được chữ từ PDF (có thể đây là PDF dạng ảnh scan). Hãy dùng file PDF có text hoặc dán/chọn file TXT."
              : "Không tìm thấy cặp từ - nghĩa hợp lệ. Gợi ý định dạng: `word (v) - nghĩa tiếng Việt` hoặc `word : nghĩa` mỗi dòng.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      fileName: file.name,
      suggestedTitle: file.name.replace(/\.(pdf|txt|csv)$/i, ""),
      count: entries.length,
      words: entries,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Không thể quét file PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
