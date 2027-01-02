import { z } from "zod";
import { isGroupedPart } from "@/lib/toeic";

export const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
export const questionStatusSchema = z.enum(["DRAFT", "APPROVED"]);
export const examModeSchema = z.enum(["EXAM", "PRACTICE"]);
export const optionLetterSchema = z.enum(["A", "B", "C", "D"]);

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự."),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(100),
    email: z.string().trim().email("Email không hợp lệ."),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự.").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự.").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

export const singleQuestionSchema = z
  .object({
    part: z.coerce.number().int().min(1).max(7),
    topic: z.string().trim().min(1, "Vui lòng nhập chủ đề.").max(100),
    difficulty: difficultySchema,
    status: questionStatusSchema,
    prompt: z.string().trim().min(1, "Vui lòng nhập nội dung câu hỏi."),
    optionA: z.string().trim().min(1, "Thiếu đáp án A."),
    optionB: z.string().trim().min(1, "Thiếu đáp án B."),
    optionC: z.string().trim().min(1, "Thiếu đáp án C."),
    optionD: z.string().trim().optional().nullable(),
    correctOption: optionLetterSchema,
    explanation: z.string().trim().default(""),
    audioPath: z.string().trim().optional().nullable(),
    imagePath: z.string().trim().optional().nullable(),
    audioScript: z.string().trim().optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (isGroupedPart(val.part)) {
      ctx.addIssue({
        code: "custom",
        path: ["part"],
        message: "Part 3, 4, 6, 7 phải được tạo theo nhóm câu hỏi.",
      });
    }
    if (val.part === 2) {
      if (val.correctOption === "D") {
        ctx.addIssue({
          code: "custom",
          path: ["correctOption"],
          message: "Part 2 chỉ có 3 đáp án A, B, C.",
        });
      }
    } else if (!val.optionD || val.optionD.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["optionD"],
        message: "Thiếu đáp án D.",
      });
    }
  });

export const groupChildQuestionSchema = z.object({
  id: z.string().optional(),
  orderInGroup: z.coerce.number().int().min(1),
  prompt: z.string().trim().min(1, "Vui lòng nhập câu hỏi con."),
  optionA: z.string().trim().min(1, "Thiếu đáp án A."),
  optionB: z.string().trim().min(1, "Thiếu đáp án B."),
  optionC: z.string().trim().min(1, "Thiếu đáp án C."),
  optionD: z.string().trim().min(1, "Thiếu đáp án D."),
  correctOption: optionLetterSchema,
  explanation: z.string().trim().default(""),
});

export const questionGroupSchema = z
  .object({
    part: z.coerce.number().int().min(1).max(7),
    title: z.string().trim().min(2, "Vui lòng nhập tiêu đề nhóm.").max(200),
    topic: z.string().trim().min(1, "Vui lòng nhập chủ đề.").max(100),
    difficulty: difficultySchema,
    status: questionStatusSchema,
    audioPath: z.string().trim().optional().nullable(),
    imagePath: z.string().trim().optional().nullable(),
    passage: z.string().trim().optional().nullable(),
    passage2: z.string().trim().optional().nullable(),
    passage3: z.string().trim().optional().nullable(),
    audioScript: z.string().trim().optional().nullable(),
    questions: z
      .array(groupChildQuestionSchema)
      .min(1, "Nhóm phải có ít nhất 1 câu hỏi.")
      .max(10, "Mỗi nhóm tối đa 10 câu hỏi."),
  })
  .superRefine((val, ctx) => {
    if (!isGroupedPart(val.part)) {
      ctx.addIssue({
        code: "custom",
        path: ["part"],
        message: "Chỉ Part 3, 4, 6, 7 hỗ trợ tạo theo nhóm.",
      });
    }
    if ((val.part === 6 || val.part === 7) && (!val.passage || val.passage.trim().length === 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["passage"],
        message: "Part 6 và Part 7 bắt buộc có đoạn văn chính.",
      });
    }
  });

export const generateExamSchema = z
  .object({
    title: z.string().trim().max(150).optional(),
    type: z.enum(["FULL_TEST", "MINI_TEST", "PART_PRACTICE"]),
    mode: examModeSchema.default("EXAM"),
    miniSize: z.coerce.number().int().refine((v) => v === 40 || v === 50 || v === 100, {
      message: "Mini Test hỗ trợ 40, 50 hoặc 100 câu.",
    }).optional(),
    parts: z.array(z.coerce.number().int().min(1).max(7)).optional(),
    questionCount: z.coerce.number().int().min(1).max(200).optional(),
    difficulty: difficultySchema.optional().nullable(),
    topic: z.string().trim().max(100).optional().nullable(),
    durationMinutes: z.coerce.number().int().min(5).max(180).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.type === "PART_PRACTICE") {
      if (!val.parts || val.parts.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["parts"],
          message: "Vui lòng chọn ít nhất 1 Part.",
        });
      }
      if (!val.questionCount || val.questionCount < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["questionCount"],
          message: "Vui lòng nhập số câu hợp lệ.",
        });
      }
    }
  });

export const saveAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOption: optionLetterSchema.nullable().optional(),
        isFlagged: z.boolean().optional(),
      })
    )
    .max(250),
});

export const importRowSchema = z
  .object({
    rowNumber: z.number().int().min(1),
    groupKey: z.string().trim().optional().default(""),
    groupTitle: z.string().trim().optional().default(""),
    part: z.coerce.number().int().min(1, "Part phải từ 1 đến 7.").max(7, "Part phải từ 1 đến 7."),
    topic: z.string().trim().min(1, "Thiếu chủ đề."),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"], {
      message: "Độ khó phải là EASY, MEDIUM hoặc HARD.",
    }),
    status: z.enum(["DRAFT", "APPROVED"], {
      message: "Trạng thái phải là DRAFT hoặc APPROVED.",
    }),
    prompt: z.string().trim().min(1, "Thiếu nội dung câu hỏi."),
    optionA: z.string().trim().min(1, "Thiếu đáp án A."),
    optionB: z.string().trim().min(1, "Thiếu đáp án B."),
    optionC: z.string().trim().min(1, "Thiếu đáp án C."),
    optionD: z.string().trim().optional().default(""),
    correctOption: z.enum(["A", "B", "C", "D"], {
      message: "Đáp án đúng phải là A, B, C hoặc D.",
    }),
    explanation: z.string().trim().optional().default(""),
    audioPath: z.string().trim().optional().default(""),
    imagePath: z.string().trim().optional().default(""),
    passage: z.string().trim().optional().default(""),
    passage2: z.string().trim().optional().default(""),
    passage3: z.string().trim().optional().default(""),
    audioScript: z.string().trim().optional().default(""),
  })
  .superRefine((row, ctx) => {
    if (isGroupedPart(row.part) && !row.groupKey) {
      ctx.addIssue({
        code: "custom",
        path: ["groupKey"],
        message: "Part 3, 4, 6, 7 bắt buộc có mã nhóm (group_key) để gom câu.",
      });
    }
    if (row.part === 2) {
      if (row.correctOption === "D") {
        ctx.addIssue({
          code: "custom",
          path: ["correctOption"],
          message: "Part 2 chỉ có đáp án A, B, C.",
        });
      }
    } else if (!row.optionD) {
      ctx.addIssue({
        code: "custom",
        path: ["optionD"],
        message: "Part khác Part 2 bắt buộc có đáp án D.",
      });
    }
    if ((row.part === 6 || row.part === 7) && !row.passage) {
      ctx.addIssue({
        code: "custom",
        path: ["passage"],
        message: "Part 6 và Part 7 bắt buộc có nội dung passage.",
      });
    }
  });
