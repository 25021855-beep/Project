import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimateSectionScore, estimateToeicScores } from "../lib/toeic-score";
import {
  generateExamSchema,
  importRowSchema,
  singleQuestionSchema,
} from "../lib/validation";
import {
  formatDurationSpent,
  formatTimer,
  neutralizeSpreadsheetCell,
  parsePositiveInt,
  sanitizeNextPath,
  slugifyFilename,
} from "../lib/utils";
import { checkRateLimit } from "../lib/rate-limit";
import { parseVocabText } from "../lib/vocab-pdf-parser";
import { computeNextSrs, computeStudyStreak } from "../lib/vocab-srs";

describe("TOEIC score estimation", () => {
  it("returns realistic bounds for Reading-only attempts", () => {
    const zero = estimateToeicScores({
      listeningCorrect: 0,
      listeningTotal: 0,
      readingCorrect: 0,
      readingTotal: 100,
    });
    assert.equal(zero.listeningScore, null);
    assert.equal(zero.readingScore, 5);
    assert.equal(zero.estimatedTotalScore, null);

    const perfect = estimateToeicScores({
      listeningCorrect: 0,
      listeningTotal: 0,
      readingCorrect: 100,
      readingTotal: 100,
    });
    assert.equal(perfect.readingScore, 495);
  });

  it("returns combined 10-990 estimated score when both sections exist", () => {
    const res = estimateToeicScores({
      listeningCorrect: 80,
      listeningTotal: 100,
      readingCorrect: 80,
      readingTotal: 100,
    });
    assert.ok(res.listeningScore !== null && res.listeningScore >= 5);
    assert.ok(res.readingScore !== null && res.readingScore >= 5);
    assert.equal(
      res.estimatedTotalScore,
      res.listeningScore! + res.readingScore!
    );
  });

  it("handles zero total gracefully", () => {
    assert.equal(estimateSectionScore(0, 0, "READING"), 0);
  });
});

describe("Zod schemas", () => {
  it("rejects option D for Part 2 and requires option D for Part 5", () => {
    const badP2 = singleQuestionSchema.safeParse({
      part: 2,
      topic: "Họp & Lịch trình",
      difficulty: "EASY",
      status: "APPROVED",
      prompt: "When?",
      optionA: "A",
      optionB: "B",
      optionC: "C",
      optionD: null,
      correctOption: "D",
    });
    assert.equal(badP2.success, false);

    const badP5 = singleQuestionSchema.safeParse({
      part: 5,
      topic: "Ngữ pháp",
      difficulty: "EASY",
      status: "APPROVED",
      prompt: "Test _______ blank.",
      optionA: "a",
      optionB: "b",
      optionC: "c",
      optionD: "",
      correctOption: "A",
    });
    assert.equal(badP5.success, false);
  });

  it("accepts miniSize 40, 50, 100 and topic filter in generateExamSchema", () => {
    const ok = generateExamSchema.safeParse({
      type: "MINI_TEST",
      mode: "EXAM",
      miniSize: 40,
      topic: "Ngữ pháp",
    });
    assert.equal(ok.success, true);

    const bad = generateExamSchema.safeParse({
      type: "MINI_TEST",
      mode: "EXAM",
      miniSize: 33,
    });
    assert.equal(bad.success, false);
  });

  it("requires groupKey for grouped Part 6/7 import rows", () => {
    const bad = importRowSchema.safeParse({
      rowNumber: 2,
      groupKey: "",
      part: 6,
      topic: "Văn phòng & Công sở",
      difficulty: "EASY",
      status: "DRAFT",
      prompt: "Blank [1]",
      optionA: "a",
      optionB: "b",
      optionC: "c",
      optionD: "d",
      correctOption: "A",
      passage: "Sample passage",
    });
    assert.equal(bad.success, false);
  });
});

describe("Utils & rate limit", () => {
  it("formats timers and duration spent accurately", () => {
    assert.equal(formatTimer(125), "02:05");
    assert.equal(formatTimer(3661), "01:01:01");
    assert.equal(
      formatDurationSpent(
        "2027-01-01T00:00:00.000Z",
        "2027-01-01T00:12:05.000Z"
      ),
      "12 phút 05 giây"
    );
  });

  it("blocks requests exceeding rate limit window", () => {
    const key = `test-rl-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 10_000).ok, true);
    assert.equal(checkRateLimit(key, 2, 10_000).ok, true);
    const blocked = checkRateLimit(key, 2, 10_000);
    assert.equal(blocked.ok, false);
  });
});

describe("Vocab PDF text parser", () => {
  it("parses diverse teacher PDF formats and deduplicates entries", () => {
    const sample = `
      Page 1/3
      1. approve (v) - phê duyệt
      2. invoice /ˈɪnvɔɪs/ : hóa đơn thanh toán
      call off (phr.v.) — hủy bỏ cuộc họp
      budget proposal = đề xuất ngân sách
      APPROVE (v) - trùng lặp nên bỏ qua
      expense report\tbáo cáo chi phí
    `;
    const entries = parseVocabText(sample);
    assert.equal(entries.length, 5);
    assert.equal(entries[0].term, "approve");
    assert.equal(entries[0].wordType, "VERB");
    assert.equal(entries[1].phonetic, "/ˈɪnvɔɪs/");
    assert.equal(entries[2].wordType, "PHRASAL_VERB");
    assert.equal(entries[3].wordType, "COMPOUND");
    assert.equal(entries[4].meaningVi, "báo cáo chi phí");
  });
});

describe("Vocab SRS (SM-2) & study streak", () => {
  it("schedules increasing intervals on repeated recalls and resets on lapse", () => {
    const base = new Date("2027-01-02T00:00:00.000Z");
    const r1 = computeNextSrs({ repetitions: 0, intervalDays: 0, easeFactor: 2.5 }, 4, base);
    assert.equal(r1.repetitions, 1);
    assert.equal(r1.intervalDays, 1);

    const r2 = computeNextSrs(r1, 4, base);
    assert.equal(r2.repetitions, 2);
    assert.equal(r2.intervalDays, 6);

    const r3 = computeNextSrs(r2, 5, base);
    assert.equal(r3.repetitions, 3);
    assert.ok(r3.intervalDays > 6);

    const lapse = computeNextSrs(r3, 1, base);
    assert.equal(lapse.repetitions, 0);
    assert.equal(lapse.intervalDays, 1);
    assert.ok(lapse.easeFactor >= 1.3);
  });

  it("computes consecutive study streak accurately", () => {
    const now = Date.now();
    const d0 = new Date(now);
    const d1 = new Date(now - 86_400_000);
    const d2 = new Date(now - 2 * 86_400_000);
    const d4 = new Date(now - 4 * 86_400_000);
    assert.equal(computeStudyStreak([d0, d1, d2, d4]), 3);
    assert.equal(computeStudyStreak([d4]), 0);
    assert.equal(computeStudyStreak([]), 0);
  });
});

describe("Security & export helpers", () => {
  it("slugifies Vietnamese filenames cleanly without dropping words", () => {
    assert.equal(slugifyFilename("Từ vựng Tài chính & Kế toán"), "tu-vung-tai-chinh-ke-toan");
    assert.equal(slugifyFilename("Động từ thông dụng"), "dong-tu-thong-dung");
    assert.equal(slugifyFilename("!!!"), "tu-vung");
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    assert.equal(neutralizeSpreadsheetCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
    assert.equal(neutralizeSpreadsheetCell("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
    assert.equal(neutralizeSpreadsheetCell("-10"), "'-10");
    assert.equal(neutralizeSpreadsheetCell("@risk"), "'@risk");
    assert.equal(neutralizeSpreadsheetCell("negotiate"), "negotiate");
  });

  it("blocks open-redirect targets in sanitizeNextPath", () => {
    assert.equal(sanitizeNextPath("/exams/new"), "/exams/new");
    assert.equal(sanitizeNextPath("//evil.com"), "/dashboard");
    assert.equal(sanitizeNextPath("/\\evil.com"), "/dashboard");
    assert.equal(sanitizeNextPath("https://evil.com"), "/dashboard");
    assert.equal(sanitizeNextPath(null), "/dashboard");
  });

  it("parses positive integers safely without returning NaN", () => {
    assert.equal(parsePositiveInt("3", 1, 1, 100), 3);
    assert.equal(parsePositiveInt("abc", 1, 1, 100), 1);
    assert.equal(parsePositiveInt("-5", 1, 1, 100), 1);
    assert.equal(parsePositiveInt("999", 1, 1, 50), 50);
    assert.equal(parsePositiveInt(null, 2, 1, 50), 2);
  });
});
