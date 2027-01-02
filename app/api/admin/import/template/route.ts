import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { AuthError, requireAdminApi } from "@/lib/auth";
import { LISTENING_ENABLED } from "@/lib/toeic";

const READING_SAMPLE_ROWS = [
  {
    group_key: "",
    group_title: "",
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "All expense reports must be submitted _______ Friday at 5 P.M.",
    option_a: "by",
    option_b: "since",
    option_c: "while",
    option_d: "between",
    correct_option: "A",
    explanation: "Giới từ 'by' diễn tả hạn chót (trước hoặc chậm nhất là).",
    audio_path: "",
    image_path: "",
    passage: "",
    passage_2: "",
    passage_3: "",
    audio_script: "",
  },
  {
    group_key: "P6-IMPORT-01",
    group_title: "Thông báo bảo trì mạng văn phòng",
    part: 6,
    topic: "Kỹ thuật & Sản xuất",
    difficulty: "MEDIUM",
    status: "DRAFT",
    prompt: "Chọn từ phù hợp nhất cho chỗ trống [1].",
    option_a: "maintenance",
    option_b: "maintain",
    option_c: "maintaining",
    option_d: "maintainable",
    correct_option: "A",
    explanation: "Sau tính từ 'routine' cần danh từ 'maintenance'.",
    audio_path: "",
    image_path: "",
    passage: "Notice: Routine network [1] _______ will take place this Saturday from 8 A.M. to 11 A.M. Please save all files beforehand.",
    passage_2: "",
    passage_3: "",
    audio_script: "",
  },
  {
    group_key: "P7-IMPORT-01",
    group_title: "Email thông báo bảo trì thang máy",
    part: 7,
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "DRAFT",
    prompt: "Why was the notice sent?",
    option_a: "To announce elevator maintenance",
    option_b: "To introduce a new tenant",
    option_c: "To invite staff to a dinner",
    option_d: "To share parking rates",
    correct_option: "A",
    explanation: "Email thông báo việc bảo trì thang máy phía bắc vào thứ Bảy.",
    audio_path: "",
    image_path: "",
    passage: "Notice: The north elevator will undergo routine maintenance this Saturday from 8 A.M. to 2 P.M. Please use the south elevator or stairwells.",
    passage_2: "",
    passage_3: "",
    audio_script: "",
  },
];

const LISTENING_SAMPLE_ROWS = [
  {
    group_key: "",
    group_title: "",
    part: 1,
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Listen and choose the best description for the photo.",
    option_a: "A woman is typing on a laptop.",
    option_b: "A woman is watering a plant.",
    option_c: "A man is locking a door.",
    option_d: "Two people are moving a desk.",
    correct_option: "A",
    explanation: "Trong ảnh mô tả người phụ nữ đang gõ máy tính xách tay.",
    audio_path: "placeholder:audio:part1-sample",
    image_path: "placeholder:image:Part 1 - Office Laptop",
    passage: "",
    passage_2: "",
    passage_3: "",
    audio_script: "(A) A woman is typing on a laptop. (B) A woman is watering a plant. (C) A man is locking a door. (D) Two people are moving a desk.",
  },
  {
    group_key: "",
    group_title: "",
    part: 2,
    topic: "Họp & Lịch trình",
    difficulty: "MEDIUM",
    status: "DRAFT",
    prompt: "When will the quarterly budget review begin?",
    option_a: "At two o'clock this afternoon.",
    option_b: "In the third-floor lobby.",
    option_c: "Yes, I reviewed the contract.",
    option_d: "",
    correct_option: "A",
    explanation: "Câu hỏi 'When' hỏi thời gian nên đáp án đúng là A.",
    audio_path: "placeholder:audio:part2-sample",
    image_path: "",
    passage: "",
    passage_2: "",
    passage_3: "",
    audio_script: "When will the quarterly budget review begin? (A) At two o'clock this afternoon. (B) In the third-floor lobby. (C) Yes, I reviewed the contract.",
  },
  ...READING_SAMPLE_ROWS,
];

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi();
    const format = (request.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();
    const rows = LISTENING_ENABLED ? LISTENING_SAMPLE_ROWS : READING_SAMPLE_ROWS;
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "TOEIC_Questions");

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse("\uFEFF" + csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="toeic-template.csv"',
        },
      });
    }

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="toeic-template.xlsx"',
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Không thể tạo file mẫu." }, { status: 500 });
  }
}
