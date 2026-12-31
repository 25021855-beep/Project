/**
 * Bảng quy đổi điểm TOEIC Listening & Reading ƯỚC TÍNH (tham khảo, không phải bảng điểm chính thức của ETS).
 * Mỗi kỹ năng: 5 - 495 điểm (tổng 10 - 990 điểm), làm tròn bội số của 5.
 */

const LISTENING_CURVE: number[] = [
  5, 5, 5, 5, 5, 5, 5, 5, 10, 15,
  20, 25, 30, 35, 40, 45, 50, 55, 60, 65,
  70, 75, 80, 85, 90, 95, 100, 105, 110, 115,
  120, 125, 130, 135, 140, 145, 150, 160, 165, 170,
  175, 180, 185, 190, 195, 200, 210, 215, 220, 225,
  230, 235, 240, 245, 255, 260, 265, 270, 275, 285,
  290, 295, 300, 310, 315, 320, 325, 335, 340, 345,
  355, 360, 370, 375, 385, 390, 395, 405, 410, 420,
  425, 430, 440, 445, 450, 455, 465, 470, 475, 480,
  485, 490, 495, 495, 495, 495, 495, 495, 495, 495,
  495,
];

const READING_CURVE: number[] = [
  5, 5, 5, 5, 5, 5, 5, 5, 5, 10,
  15, 15, 20, 25, 30, 35, 40, 45, 50, 55,
  60, 65, 70, 75, 80, 85, 90, 95, 100, 105,
  110, 115, 120, 125, 130, 135, 140, 145, 150, 155,
  160, 165, 170, 175, 180, 185, 190, 195, 200, 205,
  210, 215, 220, 225, 230, 235, 240, 245, 250, 255,
  260, 265, 270, 280, 285, 290, 295, 300, 305, 315,
  320, 325, 335, 340, 345, 350, 360, 365, 370, 375,
  385, 390, 395, 405, 410, 415, 425, 430, 435, 445,
  450, 460, 465, 470, 475, 485, 490, 495, 495, 495,
  495,
];

function clampIndex(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function estimateSectionScore(
  correct: number,
  total: number,
  section: "LISTENING" | "READING"
): number {
  if (total <= 0) return 0;
  const scaledTo100 = clampIndex((correct / total) * 100);
  return section === "LISTENING"
    ? LISTENING_CURVE[scaledTo100]
    : READING_CURVE[scaledTo100];
}

export function estimateToeicScores(params: {
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
}): {
  listeningScore: number | null;
  readingScore: number | null;
  estimatedTotalScore: number | null;
} {
  const listeningScore =
    params.listeningTotal > 0
      ? estimateSectionScore(params.listeningCorrect, params.listeningTotal, "LISTENING")
      : null;
  const readingScore =
    params.readingTotal > 0
      ? estimateSectionScore(params.readingCorrect, params.readingTotal, "READING")
      : null;

  let estimatedTotalScore: number | null = null;
  if (listeningScore !== null && readingScore !== null) {
    estimatedTotalScore = Math.max(10, Math.min(990, listeningScore + readingScore));
  } else if (listeningScore !== null) {
    // Nếu chỉ làm Listening, quy đổi ước tính trên thang 990 để tham khảo hoặc giữ riêng
    estimatedTotalScore = null;
  } else if (readingScore !== null) {
    estimatedTotalScore = null;
  }

  return {
    listeningScore,
    readingScore,
    estimatedTotalScore,
  };
}
