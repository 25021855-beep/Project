import type { VocabWordType } from "@prisma/client";

export const MAX_VOCAB_SESSION_WORDS = 200;
export const DEFAULT_VOCAB_SESSION_WORDS = 20;
export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export const VOCAB_WORD_TYPE_LABELS: Record<VocabWordType, string> = {
  NOUN: "Danh từ",
  VERB: "Động từ",
  ADJ: "Tính từ",
  ADV: "Trạng từ",
  PHRASAL_VERB: "Cụm động từ",
  COLLOCATION: "Cụm từ cố định",
  COMPOUND: "Từ ghép",
  PHRASE: "Cụm giao tiếp",
};

export const VOCAB_WORD_TYPE_SHORT: Record<VocabWordType, string> = {
  NOUN: "n.",
  VERB: "v.",
  ADJ: "adj.",
  ADV: "adv.",
  PHRASAL_VERB: "phr.v.",
  COLLOCATION: "colloc.",
  COMPOUND: "comp.",
  PHRASE: "phr.",
};

export const VOCAB_SYSTEM_TOPICS = [
  "Văn phòng & Công sở",
  "Nhân sự & Tuyển dụng",
  "Tài chính & Kế toán",
  "Kinh doanh & Quản trị",
  "Marketing & Bán hàng",
  "Mua sắm & Chuỗi cung ứng",
  "Du lịch & Khách sạn",
  "Giao tiếp & Hội họp",
  "Kỹ thuật & Công nghệ",
  "Sản xuất & Chất lượng",
  "Y tế & Sức khỏe",
  "Pháp lý & Hợp đồng",
  "Bất động sản & Xây dựng",
  "Giáo dục & Đào tạo",
  "Động từ & Từ ghép thông dụng",
] as const;

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:"'`]+$/g, "");
}
