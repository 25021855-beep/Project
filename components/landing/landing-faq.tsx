"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "Tôi có cần đăng nhập trước khi sử dụng giao diện học tập không?",
    a: "Có. Trang này chỉ dùng để giới thiệu chi tiết về nền tảng. Toàn bộ tính năng như bảng điều khiển, tạo đề, làm bài thi, học từ vựng, tải PDF và xem lịch sử đều được bảo vệ và chỉ mở sau khi bạn đăng nhập tài khoản cá nhân.",
  },
  {
    q: "Hiện tại hệ thống đã có phần Listening (Part 1–4) chưa?",
    a: "Hiện tại nền tảng đang tập trung tối ưu cho phần Reading (5.000 câu hỏi Part 5, 6, 7) và hệ thống học 15.000 từ vựng. Phần Listening (Part 1–4) cùng cơ sở dữ liệu và trình phát audio đã được chuẩn bị sẵn sàng để mở khóa ở bản cập nhật tiếp theo.",
  },
  {
    q: "Điểm số sau khi nộp bài có phải điểm TOEIC chính thức của ETS không?",
    a: "Không. Điểm quy đổi (5–495 cho Reading hoặc 10–990 khi mở đầy đủ hai phần) mang tính chất ước tính tham khảo dựa trên tỷ lệ câu đúng để bạn dễ theo dõi sự tiến bộ của mình.",
  },
  {
    q: "Tôi có thể tải file PDF từ vựng giáo viên gửi lên để tự học không?",
    a: "Có. Sau khi đăng nhập, bạn vào mục Từ vựng để tải lên file PDF có văn bản (text-based PDF), TXT hoặc CSV (tối đa 10 MB). Hệ thống sẽ tự quét từ, cho phép bạn xem trước/chỉnh sửa/xóa dòng nhiễu trước khi lưu và có thể xóa cả bộ từ sau khi đã học thuộc.",
  },
  {
    q: "Đáp án và giải thích có bị lộ trên trình duyệt trước khi tôi nộp bài không?",
    a: "Không. Đáp án đúng và phần giải thích luôn được giữ ở server và chỉ trả về sau khi bạn nộp bài. Tất cả bảng dữ liệu nghiệp vụ trên PostgreSQL đều bật Row Level Security (RLS).",
  },
  {
    q: "Tôi có thể luyện tập trên điện thoại không?",
    a: "Có. Giao diện được thiết kế responsive hoàn chỉnh: trên máy tính bài đọc Part 6 & 7 chia 2 cột cuộn riêng, trên điện thoại tự động xếp dọc gọn gàng; flashcard và trò chơi từ vựng thao tác mượt bằng cảm ứng.",
  },
];

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y rounded-2xl border bg-card shadow-xs overflow-hidden">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q} className="transition-colors hover:bg-muted/20">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-sm sm:text-base transition-colors cursor-pointer"
            >
              <span className={cn("transition-colors", isOpen && "text-primary")}>
                {item.q}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-out",
                  isOpen && "rotate-180 text-primary"
                )}
              />
            </button>
            <div
              className={cn(
                "grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
