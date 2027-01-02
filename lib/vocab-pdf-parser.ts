import type { VocabWordType } from "@prisma/client";
import { extractText, getDocumentProxy } from "unpdf";

export type ParsedVocabEntry = {
  term: string;
  wordType: VocabWordType;
  phonetic: string;
  meaningVi: string;
  exampleEn: string;
};

function detectWordType(hint: string, term: string): VocabWordType {
  const h = hint.toLowerCase().trim();
  if (/\b(phr\.?\s*v|phrasal)\b/.test(h)) return "PHRASAL_VERB";
  if (/\b(colloc|collocation)\b/.test(h)) return "COLLOCATION";
  if (/\b(comp|compound)\b/.test(h)) return "COMPOUND";
  if (/\b(adv|adverb)\b/.test(h)) return "ADV";
  if (/\b(adj|adjective)\b/.test(h)) return "ADJ";
  if (/\b(v|verb|vt|vi)\b/.test(h)) return "VERB";
  if (/\b(n|noun)\b/.test(h)) return "NOUN";
  if (/\b(phr|phrase|idiom)\b/.test(h)) return "PHRASE";

  const words = term.trim().split(/\s+/);
  if (words.length >= 2) {
    if (/\b(up|down|out|in|off|on|over|away|back|through|into|after)\b$/i.test(term)) {
      return "PHRASAL_VERB";
    }
    return words.length === 2 ? "COMPOUND" : "PHRASE";
  }
  return "NOUN";
}

function cleanLine(raw: string): string {
  return raw
    .replace(/\u00a0/g, " ")
    .replace(/^\s*(?:\d+[.)\]\-]|[-•*▪◦●])\s*/, "")
    .replace(/[ \f\v]+/g, " ")
    .trim();
}

function isLikelyNoise(line: string): boolean {
  if (line.length < 3 || line.length > 260) return true;
  if (/^page\s+\d+/i.test(line)) return true;
  if (/^\d+\s*\/\s*\d+$/.test(line)) return true;
  if (/^(stt|no\.?|word|term|vocabulary|meaning|nghĩa|từ vựng|phát âm)\b/i.test(line) && !/[-–—:=]/.test(line)) {
    return true;
  }
  return false;
}

/**
 * Tách tự động các cặp từ vựng tiếng Anh — nghĩa tiếng Việt từ văn bản PDF/TXT.
 * Hỗ trợ nhiều định dạng giáo viên thường dùng:
 * - word - nghĩa
 * - word (v) : nghĩa
 * - word /ipa/ – nghĩa
 * - word = nghĩa
 * - word\tnghĩa
 */
export function parseVocabText(text: string): ParsedVocabEntry[] {
  const lines = text.split(/\r?\n/);
  const seen = new Set<string>();
  const results: ParsedVocabEntry[] = [];

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (isLikelyNoise(line)) continue;

    // Ưu tiên các dấu phân cách rõ ràng: tab, —, –, " - ", " : ", " = "
    const sepMatch = line.match(
      /^(.{1,90}?)(?:\t+|\s*[—–:=]\s*|\s+-\s+)(.+)$/
    );

    if (!sepMatch) continue;

    let left = sepMatch[1].trim();
    const meaningRaw = sepMatch[2].trim();

    if (!left || !meaningRaw || meaningRaw.length < 1) continue;
    // Bỏ qua dòng không chứa ký tự chữ cái Latin ở vế từ vựng
    if (!/[a-zA-Z]/.test(left)) continue;
    // Tránh bắt nhầm câu tiếng Việt quá dài ở vế trái
    if (/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i.test(left)) {
      continue;
    }

    // Tách phiên âm /.../
    let phonetic = "";
    const ipaMatch = left.match(/(\/[^/]{1,40}\/)/);
    if (ipaMatch) {
      phonetic = ipaMatch[1].trim();
      left = left.replace(ipaMatch[1], " ").replace(/\s+/g, " ").trim();
    }

    // Tách loại từ trong ngoặc: (n), (v), (adj), (phr.v.)...
    let typeHint = "";
    const posMatch = left.match(/\(([^)]{1,20})\)\s*$/);
    if (posMatch) {
      typeHint = posMatch[1].trim();
      left = left.replace(posMatch[0], " ").replace(/\s+/g, " ").trim();
    }

    // Đôi khi loại từ nằm đầu vế nghĩa: "(v) chấp thuận"
    let meaningVi = meaningRaw;
    if (!typeHint) {
      const mPos = meaningVi.match(/^\(([^)]{1,20})\)\s*(.+)$/);
      if (mPos && /^(n|v|adj|adv|phr|colloc|comp|vt|vi|noun|verb|adjective|adverb)/i.test(mPos[1])) {
        typeHint = mPos[1].trim();
        meaningVi = mPos[2].trim();
      }
    }

    const term = left.replace(/^[*"'`]+|[*"'`]+$/g, "").trim();
    if (term.length < 2 || term.length > 80) continue;
    if (term.split(/\s+/).length > 8) continue;

    const dedupeKey = term.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    results.push({
      term,
      wordType: detectWordType(typeHint, term),
      phonetic,
      meaningVi: meaningVi.slice(0, 220),
      exampleEn: "",
    });

    if (results.length >= 2000) break;
  }

  return results;
}

export async function extractVocabFromPdfBuffer(
  buffer: ArrayBuffer
): Promise<{ rawTextLength: number; entries: ParsedVocabEntry[] }> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  const normalizedText = Array.isArray(text) ? text.join("\n") : text || "";
  const entries = parseVocabText(normalizedText);
  return { rawTextLength: normalizedText.length, entries };
}
