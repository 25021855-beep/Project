import type { Difficulty, ExamMode, ExamType, QuestionStatus } from "@prisma/client";

/**
 * Cờ trung tâm bật/tắt phần Nghe (Listening: Part 1–4).
 * Đổi thành `true` khi bạn muốn kích hoạt lại phần Listening mà không cần sửa DB.
 */
export const LISTENING_ENABLED = false;

export const ACTIVE_PARTS: readonly number[] = LISTENING_ENABLED
  ? [1, 2, 3, 4, 5, 6, 7]
  : [5, 6, 7];

export const PART_INFO: Record<
  number,
  {
    part: number;
    name: string;
    shortName: string;
    section: "LISTENING" | "READING";
    isGrouped: boolean;
    optionCount: 3 | 4;
    fullTestCount: number;
    defaultGroupSize: number;
    description: string;
    hasAudio: boolean;
    hasImage: boolean;
    hasPassage: boolean;
  }
> = {
  1: {
    part: 1,
    name: "Part 1: Mô tả tranh",
    shortName: "Part 1",
    section: "LISTENING",
    isGrouped: false,
    optionCount: 4,
    fullTestCount: 6,
    defaultGroupSize: 1,
    description: "Nghe 4 câu mô tả và chọn câu đúng nhất với bức tranh.",
    hasAudio: true,
    hasImage: true,
    hasPassage: false,
  },
  2: {
    part: 2,
    name: "Part 2: Hỏi - Đáp",
    shortName: "Part 2",
    section: "LISTENING",
    isGrouped: false,
    optionCount: 3,
    fullTestCount: 25,
    defaultGroupSize: 1,
    description: "Nghe 1 câu hỏi/phát biểu và chọn 1 trong 3 phản hồi phù hợp (A–C).",
    hasAudio: true,
    hasImage: false,
    hasPassage: false,
  },
  3: {
    part: 3,
    name: "Part 3: Hội thoại ngắn",
    shortName: "Part 3",
    section: "LISTENING",
    isGrouped: true,
    optionCount: 4,
    fullTestCount: 39,
    defaultGroupSize: 3,
    description: "Nghe đoạn hội thoại giữa 2–3 người và trả lời nhóm 3 câu hỏi.",
    hasAudio: true,
    hasImage: true,
    hasPassage: false,
  },
  4: {
    part: 4,
    name: "Part 4: Bài nói ngắn",
    shortName: "Part 4",
    section: "LISTENING",
    isGrouped: true,
    optionCount: 4,
    fullTestCount: 30,
    defaultGroupSize: 3,
    description: "Nghe bài nói/thông báo ngắn và trả lời nhóm 3 câu hỏi.",
    hasAudio: true,
    hasImage: true,
    hasPassage: false,
  },
  5: {
    part: 5,
    name: "Part 5: Chọn đáp án đúng",
    shortName: "Part 5",
    section: "READING",
    isGrouped: false,
    optionCount: 4,
    fullTestCount: 30,
    defaultGroupSize: 1,
    description: "Chọn từ/cụm từ đúng nhất để hoàn thiện câu ngữ pháp và từ vựng.",
    hasAudio: false,
    hasImage: false,
    hasPassage: false,
  },
  6: {
    part: 6,
    name: "Part 6: Đọc & điền đoạn văn",
    shortName: "Part 6",
    section: "READING",
    isGrouped: true,
    optionCount: 4,
    fullTestCount: 16,
    defaultGroupSize: 4,
    description: "Đọc đoạn văn và chọn từ, cụm từ hoặc câu đúng cho mỗi chỗ trống (4 câu/đoạn).",
    hasAudio: false,
    hasImage: false,
    hasPassage: true,
  },
  7: {
    part: 7,
    name: "Part 7: Đọc hiểu đoạn văn",
    shortName: "Part 7",
    section: "READING",
    isGrouped: true,
    optionCount: 4,
    fullTestCount: 54,
    defaultGroupSize: 4,
    description: "Đọc đoạn văn đơn/đôi và chọn đáp án đúng cho mỗi câu hỏi (2–5 câu/đoạn).",
    hasAudio: false,
    hasImage: false,
    hasPassage: true,
  },
};

export const FULL_TEST_BLUEPRINT: Record<number, number> = LISTENING_ENABLED
  ? { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 }
  : { 5: 30, 6: 16, 7: 54 };

export const MINI_TEST_40_BLUEPRINT: Record<number, number> = {
  5: 16,
  6: 8,
  7: 16,
};

export const MINI_TEST_50_BLUEPRINT: Record<number, number> = LISTENING_ENABLED
  ? { 1: 2, 2: 6, 3: 9, 4: 6, 5: 8, 6: 4, 7: 15 }
  : { 5: 20, 6: 8, 7: 22 };

export const MINI_TEST_100_BLUEPRINT: Record<number, number> = {
  1: 3,
  2: 13,
  3: 18,
  4: 15,
  5: 15,
  6: 8,
  7: 28,
};

export const GROUPED_PARTS = [3, 4, 6, 7] as const;
export const LISTENING_PARTS = [1, 2, 3, 4] as const;
export const READING_PARTS = [5, 6, 7] as const;

export function isGroupedPart(part: number): boolean {
  return GROUPED_PARTS.includes(part as (typeof GROUPED_PARTS)[number]);
}

export function isListeningPart(part: number): boolean {
  return part >= 1 && part <= 4;
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
};

export const STATUS_LABELS: Record<QuestionStatus, string> = {
  DRAFT: "Nháp",
  APPROVED: "Đã duyệt",
};

export const EXAM_MODE_LABELS: Record<ExamMode, string> = LISTENING_ENABLED
  ? {
      EXAM: "Chế độ thi",
      PRACTICE: "Chế độ luyện tập",
    }
  : {
      EXAM: "Chế độ thi (tính giờ)",
      PRACTICE: "Chế độ luyện tập",
    };

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  FULL_TEST: LISTENING_ENABLED
    ? "Full Test (200 câu)"
    : "Đề Reading tổng hợp (100 câu)",
  MINI_TEST: "Mini Test Reading",
  PART_PRACTICE: "Luyện theo Part",
  WRONG_RETRY: "Làm lại câu sai",
};

export const COMMON_TOPICS = [
  "Ngữ pháp",
  "Từ vựng",
  "Văn phòng & Công sở",
  "Nhân sự & Tuyển dụng",
  "Tài chính & Kế toán",
  "Du lịch & Khách sạn",
  "Mua sắm & Đặt hàng",
  "Họp & Lịch trình",
  "Marketing & Bán hàng",
  "Kỹ thuật & Sản xuất",
  "Chung",
];
