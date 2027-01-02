import { NextRequest, NextResponse } from "next/server";
import type { Difficulty, Prisma, QuestionStatus } from "@prisma/client";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ACTIVE_PARTS } from "@/lib/toeic";
import { parsePositiveInt } from "@/lib/utils";
import { singleQuestionSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();
    const sp = request.nextUrl.searchParams;
    const partParam = sp.get("part");
    const difficulty = sp.get("difficulty") as Difficulty | null;
    const status = sp.get("status") as QuestionStatus | null;
    const topic = sp.get("topic")?.trim();
    const search = sp.get("search")?.trim();
    const page = parsePositiveInt(sp.get("page"), 1, 1, 10_000);
    const pageSize = parsePositiveInt(sp.get("pageSize"), 20, 1, 50);
    const kind = sp.get("kind") || "all";

    const activePartList = [...ACTIVE_PARTS];
    const singleWhere: Prisma.QuestionWhereInput = {
      groupId: null,
      part: { in: activePartList },
    };
    const groupWhere: Prisma.QuestionGroupWhereInput = {
      part: { in: activePartList },
    };

    if (partParam && ["1", "2", "3", "4", "5", "6", "7"].includes(partParam)) {
      const partNum = Number(partParam);
      singleWhere.part = partNum;
      groupWhere.part = partNum;
    }
    if (difficulty && ["EASY", "MEDIUM", "HARD"].includes(difficulty)) {
      singleWhere.difficulty = difficulty;
      groupWhere.difficulty = difficulty;
    }
    if (status && ["DRAFT", "APPROVED"].includes(status)) {
      singleWhere.status = status;
      groupWhere.status = status;
    }
    if (topic) {
      singleWhere.topic = { contains: topic, mode: "insensitive" };
      groupWhere.topic = { contains: topic, mode: "insensitive" };
    }
    if (search) {
      singleWhere.OR = [
        { prompt: { contains: search, mode: "insensitive" } },
        { topic: { contains: search, mode: "insensitive" } },
        { optionA: { contains: search, mode: "insensitive" } },
        { explanation: { contains: search, mode: "insensitive" } },
      ];
      groupWhere.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { topic: { contains: search, mode: "insensitive" } },
        { passage: { contains: search, mode: "insensitive" } },
        { questions: { some: { prompt: { contains: search, mode: "insensitive" } } } },
      ];
    }

    // Phân trang THẬT ở DB: không giới hạn cứng 200 bản ghi, xem hết toàn bộ 5.000+ câu!
    const [singleCount, groupCount] = await Promise.all([
      kind === "group" ? Promise.resolve(0) : prisma.question.count({ where: singleWhere }),
      kind === "single" ? Promise.resolve(0) : prisma.questionGroup.count({ where: groupWhere }),
    ]);

    const total = singleCount + groupCount;
    const offset = (page - 1) * pageSize;

    // Ưu tiên hiển thị câu đơn trước (theo part tăng dần -> thường P5 trước, sau đó P6/P7)
    const singleSkip = Math.min(offset, singleCount);
    const singleTake =
      kind === "group" || offset >= singleCount
        ? 0
        : Math.min(pageSize, singleCount - offset);

    const remainingSlots = pageSize - singleTake;
    const groupSkip = Math.max(0, offset - singleCount);
    const groupTake =
      kind === "single" || remainingSlots <= 0
        ? 0
        : Math.min(remainingSlots, Math.max(0, groupCount - groupSkip));

    const [singles, groups] = await Promise.all([
      singleTake > 0
        ? prisma.question.findMany({
            where: singleWhere,
            orderBy: [{ part: "asc" }, { createdAt: "desc" }],
            skip: singleSkip,
            take: singleTake,
          })
        : Promise.resolve([]),
      groupTake > 0
        ? prisma.questionGroup.findMany({
            where: groupWhere,
            include: {
              questions: {
                orderBy: { orderInGroup: "asc" },
              },
            },
            orderBy: [{ part: "asc" }, { createdAt: "desc" }],
            skip: groupSkip,
            take: groupTake,
          })
        : Promise.resolve([]),
    ]);

    const items = [
      ...singles.map((q) => ({
        kind: "single" as const,
        id: q.id,
        part: q.part,
        title: q.prompt,
        topic: q.topic,
        difficulty: q.difficulty,
        status: q.status,
        questionCount: 1,
        hasAudio: Boolean(q.audioPath),
        hasImage: Boolean(q.imagePath),
        createdAt: q.createdAt,
        data: q,
      })),
      ...groups.map((g) => ({
        kind: "group" as const,
        id: g.id,
        part: g.part,
        title: g.title,
        topic: g.topic,
        difficulty: g.difficulty,
        status: g.status,
        questionCount: g.questions.length,
        hasAudio: Boolean(g.audioPath),
        hasImage: Boolean(g.imagePath),
        createdAt: g.createdAt,
        data: g,
      })),
    ];

    return NextResponse.json({ items, total, page, pageSize });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Lỗi tải ngân hàng câu hỏi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const body = await request.json();
    const parsed = singleQuestionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Dữ liệu câu hỏi không hợp lệ.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const question = await prisma.question.create({
      data: {
        part: v.part,
        topic: v.topic,
        difficulty: v.difficulty,
        status: v.status,
        prompt: v.prompt,
        optionA: v.optionA,
        optionB: v.optionB,
        optionC: v.optionC,
        optionD: v.part === 2 ? null : v.optionD || null,
        correctOption: v.correctOption,
        explanation: v.explanation,
        audioPath: v.audioPath || null,
        imagePath: v.imagePath || null,
        audioScript: v.audioScript || null,
        createdById: admin.id,
      },
    });

    return NextResponse.json({ ok: true, question }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo câu hỏi." }, { status: 500 });
  }
}
