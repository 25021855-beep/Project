import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { isGroupedPart } from "@/lib/toeic";
import { importRowSchema } from "@/lib/validation";

type RawSheetRow = Record<string, unknown>;

type ValidImportRow = {
  rowNumber: number;
  groupKey: string;
  groupTitle: string;
  part: number;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  status: "DRAFT" | "APPROVED";
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  audioPath: string;
  imagePath: string;
  passage: string;
  passage2: string;
  passage3: string;
  audioScript: string;
};

type RowValidationResult = {
  rowNumber: number;
  valid: boolean;
  errors: string[];
  data?: ValidImportRow;
  rawSummary: {
    part: string;
    groupKey: string;
    prompt: string;
    correctOption: string;
    status: string;
  };
};

function readField(row: RawSheetRow, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null) {
      return String(val).trim();
    }
  }
  return "";
}

function normalizeAndValidate(rows: RawSheetRow[]): RowValidationResult[] {
  return rows.map((row, index) => {
    const rowNumber = index + 2; // Hàng 1 là tiêu đề cột
    const normalized = {
      rowNumber,
      groupKey: readField(row, ["group_key", "groupKey", "ma_nhom"]),
      groupTitle: readField(row, ["group_title", "groupTitle", "tieu_de_nhom"]),
      part: readField(row, ["part", "Part"]),
      topic: readField(row, ["topic", "chu_de"]) || "Chung",
      difficulty: (readField(row, ["difficulty", "do_kho"]) || "MEDIUM").toUpperCase(),
      status: (readField(row, ["status", "trang_thai"]) || "DRAFT").toUpperCase(),
      prompt: readField(row, ["prompt", "cau_hoi", "question"]),
      optionA: readField(row, ["option_a", "optionA", "A"]),
      optionB: readField(row, ["option_b", "optionB", "B"]),
      optionC: readField(row, ["option_c", "optionC", "C"]),
      optionD: readField(row, ["option_d", "optionD", "D"]),
      correctOption: readField(row, ["correct_option", "correctOption", "dap_an"]).toUpperCase(),
      explanation: readField(row, ["explanation", "giai_thich"]),
      audioPath: readField(row, ["audio_path", "audioPath"]),
      imagePath: readField(row, ["image_path", "imagePath"]),
      passage: readField(row, ["passage", "doan_van"]),
      passage2: readField(row, ["passage_2", "passage2"]),
      passage3: readField(row, ["passage_3", "passage3"]),
      audioScript: readField(row, ["audio_script", "audioScript", "script"]),
    };

    const parsed = importRowSchema.safeParse(normalized);
    if (!parsed.success) {
      return {
        rowNumber,
        valid: false,
        errors: parsed.error.issues.map((i) => i.message),
        rawSummary: {
          part: normalized.part,
          groupKey: normalized.groupKey,
          prompt: normalized.prompt.slice(0, 80),
          correctOption: normalized.correctOption,
          status: normalized.status,
        },
      };
    }

    return {
      rowNumber,
      valid: true,
      errors: [],
      data: parsed.data,
      rawSummary: {
        part: String(parsed.data.part),
        groupKey: parsed.data.groupKey,
        prompt: parsed.data.prompt.slice(0, 80),
        correctOption: parsed.data.correctOption,
        status: parsed.data.status,
      },
    };
  });
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();
    const rl = checkRateLimit(`import:${admin.id}`, 10, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Nhập dữ liệu quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec} giây.` },
        { status: 429 }
      );
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") || "preview");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file Excel (.xlsx/.xls) hoặc CSV (.csv)." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      return NextResponse.json(
        { error: "Định dạng không hỗ trợ. Chỉ chấp nhận .xlsx, .xls hoặc .csv." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Dung lượng file tối đa 10 MB." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: "File không có trang tính nào." }, { status: 400 });
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<RawSheetRow>(sheet, {
      defval: "",
      raw: false,
    });

    if (rawRows.length === 0) {
      return NextResponse.json({ error: "File không có dữ liệu câu hỏi." }, { status: 400 });
    }

    if (rawRows.length > 500) {
      return NextResponse.json(
        { error: "Mỗi lần nhập tối đa 500 dòng để đảm bảo tốc độ và an toàn." },
        { status: 400 }
      );
    }

    const results = normalizeAndValidate(rawRows);
    const validRows = results.filter((r) => r.valid && r.data).map((r) => r.data!);
    const invalidCount = results.length - validRows.length;

    if (mode !== "commit") {
      return NextResponse.json({
        mode: "preview",
        totalRows: results.length,
        validCount: validRows.length,
        invalidCount,
        rows: results,
      });
    }

    if (invalidCount > 0) {
      return NextResponse.json(
        {
          error: `Vẫn còn ${invalidCount} dòng lỗi. Vui lòng sửa file trước khi xác nhận nhập.`,
          rows: results,
        },
        { status: 400 }
      );
    }

    // Nhóm câu theo groupKey đối với Part 3, 4, 6, 7
    const singles: ValidImportRow[] = [];
    const groupedMap = new Map<string, ValidImportRow[]>();

    for (const row of validRows) {
      if (isGroupedPart(row.part) || row.groupKey) {
        const key = `${row.part}::${row.groupKey}`;
        const list = groupedMap.get(key) ?? [];
        list.push(row);
        groupedMap.set(key, list);
      } else {
        singles.push(row);
      }
    }

    const imported = await prisma.$transaction(
      async (tx) => {
        let createdSingles = 0;
        let createdGroups = 0;
        let createdGroupQuestions = 0;

        if (singles.length > 0) {
          const singleRes = await tx.question.createMany({
            data: singles.map((s) => ({
              part: s.part,
              topic: s.topic,
              difficulty: s.difficulty,
              status: s.status,
              prompt: s.prompt,
              optionA: s.optionA,
              optionB: s.optionB,
              optionC: s.optionC,
              optionD: s.part === 2 ? null : s.optionD || null,
              correctOption: s.correctOption,
              explanation: s.explanation,
              audioPath: s.audioPath || null,
              imagePath: s.imagePath || null,
              audioScript: s.audioScript || null,
              createdById: admin.id,
            })),
          });
          createdSingles = singleRes.count;
        }

        for (const [, list] of groupedMap.entries()) {
          const head = list[0];
          const passage = list.find((r) => r.passage)?.passage || null;
          const passage2 = list.find((r) => r.passage2)?.passage2 || null;
          const passage3 = list.find((r) => r.passage3)?.passage3 || null;
          const audioPath = list.find((r) => r.audioPath)?.audioPath || null;
          const imagePath = list.find((r) => r.imagePath)?.imagePath || null;
          const audioScript = list.find((r) => r.audioScript)?.audioScript || null;

          await tx.questionGroup.create({
            data: {
              part: head.part,
              title: head.groupTitle || `Nhóm ${head.groupKey}`,
              topic: head.topic,
              difficulty: head.difficulty,
              status: head.status,
              audioPath,
              imagePath,
              passage,
              passage2,
              passage3,
              audioScript,
              createdById: admin.id,
              questions: {
                create: list.map((q, idx) => ({
                  orderInGroup: idx + 1,
                  part: q.part,
                  topic: q.topic,
                  difficulty: q.difficulty,
                  status: q.status,
                  prompt: q.prompt,
                  optionA: q.optionA,
                  optionB: q.optionB,
                  optionC: q.optionC,
                  optionD: q.optionD || null,
                  correctOption: q.correctOption,
                  explanation: q.explanation,
                  createdById: admin.id,
                })),
              },
            },
          });
          createdGroups++;
          createdGroupQuestions += list.length;
        }

        return { createdSingles, createdGroups, createdGroupQuestions };
      },
      { maxWait: 10_000, timeout: 30_000 }
    );

    return NextResponse.json({
      ok: true,
      mode: "commit",
      ...imported,
      totalQuestionsImported:
        imported.createdSingles + imported.createdGroupQuestions,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Nhập dữ liệu thất bại.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
