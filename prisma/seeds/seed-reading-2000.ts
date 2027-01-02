import "dotenv/config";
import crypto from "crypto";
import { PrismaClient, type Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

// Deterministic PRNG (Mulberry32) so output is reproducible & evenly balanced across A/B/C/D
let seedState = 20261231;
function rand(): number {
  let t = (seedState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function shuffleOptions(
  correct: string,
  distractors: [string, string, string]
): {
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
} {
  const entries = [
    { text: correct, ok: true },
    { text: distractors[0], ok: false },
    { text: distractors[1], ok: false },
    { text: distractors[2], ok: false },
  ];
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  const letters = ["A", "B", "C", "D"] as const;
  const correctIdx = entries.findIndex((e) => e.ok);
  return {
    optionA: entries[0].text,
    optionB: entries[1].text,
    optionC: entries[2].text,
    optionD: entries[3].text,
    correctOption: letters[correctIdx],
  };
}

const NAMES = [
  "Ms. Nguyen", "Mr. Tran", "Ms. Le", "Mr. Pham", "Ms. Hoang", "Mr. Vu",
  "Ms. Park", "Mr. Kim", "Ms. Lin", "Mr. Sato", "Ms. Patel", "Mr. Garcia",
  "Ms. Chen", "Mr. Brooks", "Ms. Miller", "Mr. Taylor", "Ms. Ngo", "Mr. Dang",
  "Ms. Vo", "Mr. Choi",
];
const FIRST_NAMES = [
  "Minh", "Linh", "Tuan", "Trang", "Huy", "An", "Hannah", "David",
  "Sara", "Kenji", "Mina", "Daniel", "Claire", "Alex", "Nadia", "Lucas",
];
const COMPANIES = [
  "Horizon Logistics", "Breeze Coffee Roasters", "Northstar Supplies",
  "Crest Furniture", "BlueWave Tech", "GreenLeaf Grocer", "Harborview Hotel",
  "Apex Manufacturing", "SilverLine Consulting", "BrightPath Education",
  "MetroPrint Studio", "PrimeCare Clinic", "Summit Energy", "Oakridge Plaza",
  "Coastal Foods", "ClearView Analytics", "SwiftShip Express", "NovaStudio",
  "Evergreen Interiors", "Riverfront Media",
];
const CITIES = [
  "Ho Chi Minh City", "Hanoi", "Da Nang", "Singapore", "Tokyo", "Seoul",
  "Bangkok", "Osaka", "Busan", "Kuala Lumpur", "Taipei", "Sydney",
  "Melbourne", "London", "Toronto", "Chicago", "Seattle", "Austin",
];
const DEPTS = [
  "Human Resources", "Accounting", "Marketing", "Operations", "Procurement",
  "Customer Support", "Engineering", "Quality Assurance", "Sales", "Logistics",
];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIMES = ["8:30 A.M.", "9:00 A.M.", "9:30 A.M.", "10:00 A.M.", "1:30 P.M.", "2:00 P.M.", "3:30 P.M.", "4:00 P.M.", "5:00 P.M."];
const TOPICS = [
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
];

type SingleRow = {
  id: string;
  part: number;
  topic: string;
  difficulty: Difficulty;
  status: "APPROVED";
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
};

type GroupRow = {
  id: string;
  part: number;
  title: string;
  topic: string;
  difficulty: Difficulty;
  status: "APPROVED";
  passage: string;
  passage2: string | null;
  passage3: string | null;
};

// ============================================================================
// PART 5 GENERATOR — 1,000 UNIQUE, GRAMMATICALLY ACCURATE QUESTIONS
// ============================================================================
const ADV_FAMILIES = [
  { verb: "reviewed", noun: "the contract", adv: "carefully", adj: "careful", n: "care", v2: "caring", vi: "cẩn thận" },
  { verb: "completed", noun: "the audit", adv: "promptly", adj: "prompt", n: "promptness", v2: "prompted", vi: "nhanh chóng, đúng hạn" },
  { verb: "explained", noun: "the policy", adv: "clearly", adj: "clear", n: "clarity", v2: "clearing", vi: "rõ ràng" },
  { verb: "checked", noun: "the invoice", adv: "thoroughly", adj: "thorough", n: "thoroughness", v2: "thoroughing", vi: "kỹ lưỡng" },
  { verb: "reduced", noun: "energy costs", adv: "significantly", adj: "significant", n: "significance", v2: "signify", vi: "đáng kể" },
  { verb: "expanded", noun: "regional sales", adv: "rapidly", adj: "rapid", n: "rapidity", v2: "rapids", vi: "nhanh chóng" },
  { verb: "updated", noun: "the schedule", adv: "accurately", adj: "accurate", n: "accuracy", v2: "inaccuracy", vi: "chính xác" },
  { verb: "improved", noun: "product quality", adv: "substantially", adj: "substantial", n: "substance", v2: "substantiate", vi: "đáng kể" },
  { verb: "responded to", noun: "customer feedback", adv: "professionally", adj: "professional", n: "profession", v2: "professionalism", vi: "chuyên nghiệp" },
  { verb: "managed", noun: "the budget", adv: "effectively", adj: "effective", n: "effect", v2: "effectiveness", vi: "hiệu quả" },
  { verb: "handled", noun: "the complaint", adv: "politely", adj: "polite", n: "politeness", v2: "impoliteness", vi: "lịch sự" },
  { verb: "increased", noun: "factory output", adv: "dramatically", adj: "dramatic", n: "drama", v2: "dramatize", vi: "mạnh mẽ" },
  { verb: "processed", noun: "travel requests", adv: "efficiently", adj: "efficient", n: "efficiency", v2: "inefficiency", vi: "hiệu suất cao" },
  { verb: "arranged", noun: "the booth", adv: "attractively", adj: "attractive", n: "attraction", v2: "attract", vi: "bắt mắt" },
  { verb: "verified", noun: "shipping labels", adv: "closely", adj: "close", n: "closeness", v2: "closing", vi: "sát sao, kỹ" },
  { verb: "followed", noun: "safety guidelines", adv: "strictly", adj: "strict", n: "strictness", v2: "strictest", vi: "nghiêm ngặt" },
  { verb: "delivered", noun: "the keynote", adv: "confidently", adj: "confident", n: "confidence", v2: "confide", vi: "tự tin" },
  { verb: "organized", noun: "client folders", adv: "systematically", adj: "systematic", n: "system", v2: "systematize", vi: "có hệ thống" },
  { verb: "tested", noun: "the software", adv: "extensively", adj: "extensive", n: "extension", v2: "extend", vi: "sâu rộng" },
  { verb: "negotiated", noun: "the lease terms", adv: "successfully", adj: "successful", n: "success", v2: "succeed", vi: "thành công" },
  { verb: "packaged", noun: "fragile glassware", adv: "securely", adj: "secure", n: "security", v2: "securing", vi: "an toàn, chắc chắn" },
  { verb: "monitored", noun: "server traffic", adv: "continuously", adj: "continuous", n: "continuity", v2: "continue", vi: "liên tục" },
  { verb: "announced", noun: "the merger", adv: "officially", adj: "official", n: "office", v2: "officiate", vi: "chính thức" },
  { verb: "evaluated", noun: "each proposal", adv: "objectively", adj: "objective", n: "object", v2: "objectivity", vi: "khách quan" },
  { verb: "assisted", noun: "new hires", adv: "generously", adj: "generous", n: "generosity", v2: "generousness", vi: "nhiệt tình" },
];

const ADJ_FAMILIES = [
  { noun: "policy", adj: "effective", adv: "effectively", n: "effectiveness", v: "effect", vi: "hiệu quả" },
  { noun: "report", adj: "detailed", adv: "detailing", n: "detail", v: "details", vi: "chi tiết" },
  { noun: "schedule", adj: "flexible", adv: "flexibly", n: "flexibility", v: "flex", vi: "linh hoạt" },
  { noun: "service", adj: "reliable", adv: "reliably", n: "reliability", v: "rely", vi: "đáng tin cậy" },
  { noun: "solution", adj: "innovative", adv: "innovatively", n: "innovation", v: "innovate", vi: "đổi mới sáng tạo" },
  { noun: "discount", adj: "substantial", adv: "substantially", n: "substance", v: "substantiate", vi: "đáng kể" },
  { noun: "inspection", adj: "mandatory", adv: "mandatorily", n: "mandate", v: "mandated", vi: "bắt buộc" },
  { noun: "training", adj: "comprehensive", adv: "comprehensively", n: "comprehension", v: "comprehend", vi: "toàn diện" },
  { noun: "approach", adj: "productive", adv: "productively", n: "productivity", v: "produce", vi: "năng suất" },
  { noun: "agreement", adj: "confidential", adv: "confidentially", n: "confidentiality", v: "confide", vi: "bảo mật" },
  { noun: "procedure", adj: "standard", adv: "standardly", n: "standardization", v: "standardize", vi: "tiêu chuẩn" },
  { noun: "deadline", adj: "strict", adv: "strictly", n: "strictness", v: "stricter", vi: "nghiêm ngặt" },
  { noun: "estimate", adj: "accurate", adv: "accurately", n: "accuracy", v: "accurateness", vi: "chính xác" },
  { noun: "growth", adj: "remarkable", adv: "remarkably", n: "remark", v: "remarking", vi: "đáng chú ý" },
  { noun: "response", adj: "immediate", adv: "immediately", n: "immediacy", v: "immediateness", vi: "ngay lập tức" },
  { noun: "system", adj: "efficient", adv: "efficiently", n: "efficiency", v: "efficientness", vi: "hiệu quả" },
  { noun: "warranty", adj: "extended", adv: "extending", n: "extension", v: "extend", vi: "mở rộng" },
  { noun: "shuttle", adj: "complimentary", adv: "complimentarily", n: "compliment", v: "compliments", vi: "miễn phí" },
  { noun: "decision", adj: "strategic", adv: "strategically", n: "strategy", v: "strategize", vi: "chiến lược" },
  { noun: "supplier", adj: "dependable", adv: "dependably", n: "dependability", v: "depend", vi: "đáng tin cậy" },
  { noun: "contract", adj: "permanent", adv: "permanently", n: "permanence", v: "permanency", vi: "dài hạn, cố định" },
  { noun: "office", adj: "spacious", adv: "spaciously", n: "space", v: "spaces", vi: "rộng rãi" },
  { noun: "location", adj: "convenient", adv: "conveniently", n: "convenience", v: "convene", vi: "thuận tiện" },
  { noun: "campaign", adj: "successful", adv: "successfully", n: "success", v: "succeed", vi: "thành công" },
  { noun: "review", adj: "annual", adv: "annually", n: "annuality", v: "annualize", vi: "hàng năm" },
];

const NOUN_FAMILIES = [
  { adj: "final", n: "approval", v: "approve", adv: "approvedly", v2: "approving", vi: "sự phê duyệt" },
  { adj: "quick", n: "confirmation", v: "confirm", adv: "confirmedly", v2: "confirming", vi: "sự xác nhận" },
  { adj: "written", n: "permission", v: "permit", adv: "permissively", v2: "permitting", vi: "giấy phép / sự cho phép" },
  { adj: "strong", n: "performance", v: "perform", adv: "performing", v2: "performable", vi: "hiệu suất làm việc" },
  { adj: "positive", n: "feedback", v: "feed", adv: "feeding", v2: "fed", vi: "phản hồi tích cực" },
  { adj: "significant", n: "improvement", v: "improve", adv: "improvedly", v2: "improving", vi: "sự cải thiện" },
  { adj: "timely", n: "submission", v: "submit", adv: "submissively", v2: "submitting", vi: "việc nộp đúng hạn" },
  { adj: "careful", n: "preparation", v: "prepare", adv: "preparatorily", v2: "preparing", vi: "sự chuẩn bị" },
  { adj: "further", n: "assistance", v: "assist", adv: "assistingly", v2: "assisted", vi: "sự hỗ trợ thêm" },
  { adj: "full", n: "reimbursement", v: "reimburse", adv: "reimbursable", v2: "reimbursing", vi: "sự hoàn trả chi phí" },
  { adj: "major", n: "expansion", v: "expand", adv: "expansively", v2: "expanding", vi: "sự mở rộng" },
  { adj: "direct", n: "supervision", v: "supervise", adv: "supervisory", v2: "supervising", vi: "sự giám sát" },
  { adj: "regular", n: "maintenance", v: "maintain", adv: "maintainable", v2: "maintaining", vi: "việc bảo trì" },
  { adj: "clear", n: "explanation", v: "explain", adv: "explanatory", v2: "explaining", vi: "lời giải thích" },
  { adj: "early", n: "registration", v: "register", adv: "registered", v2: "registering", vi: "việc đăng ký sớm" },
  { adj: "total", n: "attendance", v: "attend", adv: "attentively", v2: "attending", vi: "tổng số người tham dự" },
  { adj: "special", n: "recognition", v: "recognize", adv: "recognizably", v2: "recognizing", vi: "sự ghi nhận" },
  { adj: "strict", n: "compliance", v: "comply", adv: "compliant", v2: "complying", vi: "sự tuân thủ" },
  { adj: "high", n: "satisfaction", v: "satisfy", adv: "satisfactorily", v2: "satisfying", vi: "sự hài lòng" },
  { adj: "annual", n: "subscription", v: "subscribe", adv: "subscribing", v2: "subscribed", vi: "gói đăng ký năm" },
];

const PREP_CONJ_TEMPLATES: Array<{
  build: (ctx: { dept: string; month: string; day: string; time: string; comp: string; city: string; name: string }) => {
    prompt: string;
    correct: string;
    d: [string, string, string];
    exp: string;
    diff: Difficulty;
  };
}> = [
  {
    build: ({ dept, day, time }) => ({
      prompt: `All ${dept} staff must submit their timesheets _______ ${day} at ${time}.`,
      correct: "by",
      d: ["during", "since", "among"],
      exp: "Giới từ 'by' chỉ hạn chót (trước hoặc chậm nhất vào thời điểm đó).",
      diff: "EASY",
    }),
  },
  {
    build: ({ comp, month }) => ({
      prompt: `The ${comp} online portal will remain offline _______ maintenance is completed in ${month}.`,
      correct: "until",
      d: ["between", "despite", "except"],
      exp: "Liên từ 'until' nghĩa là 'cho đến khi' (+ mệnh đề).",
      diff: "EASY",
    }),
  },
  {
    build: ({ city, month }) => ({
      prompt: `_______ heavy rainfall in ${city}, the outdoor trade show in ${month} opened on time.`,
      correct: "Despite",
      d: ["Although", "Because", "Unless"],
      exp: "Sau chỗ trống là cụm danh từ 'heavy rainfall' và hai vế tương phản -> dùng 'Despite'.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ name, dept }) => ({
      prompt: `_______ ${name} joined the ${dept} team late last year, productivity has risen steadily.`,
      correct: "Since",
      d: ["During", "Without", "Across"],
      exp: "'Since' nối mệnh đề mốc thời gian quá khứ với thì hiện tại hoàn thành ở mệnh đề chính.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ comp, day }) => ({
      prompt: `_______ the client signs the addendum on ${day}, ${comp} cannot start production.`,
      correct: "Unless",
      d: ["Despite", "During", "Between"],
      exp: "'Unless' = nếu không (trừ khi), hợp nghĩa với vế phủ định 'cannot start'.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ dept, month }) => ({
      prompt: `_______ the budget was tight, the ${dept} team delivered the ${month} campaign ahead of schedule.`,
      correct: "Although",
      d: ["In spite of", "Because of", "Regarding"],
      exp: "Sau chỗ trống là một mệnh đề hoàn chỉnh ('the budget was tight') mang nghĩa nhượng bộ -> dùng 'Although'.",
      diff: "EASY",
    }),
  },
  {
    build: ({ comp, day }) => ({
      prompt: `Please silence all mobile phones _______ the quarterly presentation at ${comp} on ${day}.`,
      correct: "during",
      d: ["while", "unless", "whereas"],
      exp: "Trước cụm danh từ 'the quarterly presentation' dùng giới từ 'during' (trong suốt).",
      diff: "EASY",
    }),
  },
  {
    build: ({ comp, city }) => ({
      prompt: `The branch in ${city} will close early _______ a scheduled electrical upgrade at ${comp}.`,
      correct: "because of",
      d: ["even though", "whereas", "provided that"],
      exp: "Sau chỗ trống là cụm danh từ chỉ nguyên nhân -> dùng 'because of'.",
      diff: "EASY",
    }),
  },
  {
    build: ({ dept, day }) => ({
      prompt: `Keep your access badge visible _______ you are walking inside the ${dept} wing on ${day}.`,
      correct: "while",
      d: ["during", "until", "throughout"],
      exp: "Sau chỗ trống là mệnh đề S + V ('you are walking') -> dùng liên từ 'while'.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ name, month }) => ({
      prompt: `Questions _______ the ${month} travel policy should be directed to ${name}.`,
      correct: "regarding",
      d: ["because", "whenever", "unless"],
      exp: "'regarding' (liên quan đến / về) là giới từ chuẩn trong văn phong công sở.",
      diff: "MEDIUM",
    }),
  },
];

const VERB_GRAMMAR_TEMPLATES: Array<{
  build: (ctx: { name: string; comp: string; dept: string; month: string; day: string; city: string }) => {
    prompt: string;
    correct: string;
    d: [string, string, string];
    exp: string;
    diff: Difficulty;
  };
}> = [
  {
    build: ({ name, dept, month }) => ({
      prompt: `${name} expects _______ the ${dept} staffing plan before the end of ${month}.`,
      correct: "to finalize",
      d: ["finalize", "finalizing", "finalized"],
      exp: "Cấu trúc 'expect + to V nguyên mẫu' diễn tả mong đợi làm gì.",
      diff: "EASY",
    }),
  },
  {
    build: ({ comp, day }) => ({
      prompt: `The shipment from ${comp} _______ to our central depot by ${day} afternoon.`,
      correct: "will be delivered",
      d: ["will deliver", "delivering", "has delivered"],
      exp: "Chủ ngữ 'The shipment' là vật chịu tác động -> dùng bị động tương lai 'will be delivered'.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ dept, comp }) => ({
      prompt: `To avoid delays at ${comp}, the ${dept} team recommends _______ receipts digitally.`,
      correct: "uploading",
      d: ["upload", "to upload", "uploaded"],
      exp: "Cấu trúc 'recommend + V-ing' (khi không có tân ngữ người đi kèm).",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ name, city }) => ({
      prompt: `Neither ${name} nor the regional coordinators _______ notified about the ${city} flight delay.`,
      correct: "were",
      d: ["was", "is", "has been"],
      exp: "Với 'Neither A nor B', động từ chia theo chủ ngữ gần nhất ('the regional coordinators' số nhiều) -> 'were'.",
      diff: "HARD",
    }),
  },
  {
    build: ({ comp, month }) => ({
      prompt: `Since ${month}, ${comp} _______ three new customer service centers in the region.`,
      correct: "has opened",
      d: ["opens", "will open", "opening"],
      exp: "'Since + mốc thời gian' đi với thì hiện tại hoàn thành ('has opened').",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ dept, day }) => ({
      prompt: `Each member of the ${dept} committee _______ required to sign the attendance sheet on ${day}.`,
      correct: "is",
      d: ["are", "were", "have been"],
      exp: "Chủ ngữ 'Each member' là số ít -> động từ 'is'.",
      diff: "MEDIUM",
    }),
  },
  {
    build: ({ comp, name }) => ({
      prompt: `All brochures _______ by ${name} must be archived in the ${comp} shared drive.`,
      correct: "approved",
      d: ["approve", "approves", "approvingly"],
      exp: "Rút gọn mệnh đề quan hệ bị động: '(which are) approved by...' -> dùng phân từ quá khứ 'approved'.",
      diff: "HARD",
    }),
  },
  {
    build: ({ dept, month }) => ({
      prompt: `Please refrain from _______ personal devices inside the ${dept} testing room in ${month}.`,
      correct: "using",
      d: ["use", "to use", "used"],
      exp: "Sau giới từ 'from' luôn dùng danh động từ (V-ing) -> 'using'.",
      diff: "EASY",
    }),
  },
  {
    build: ({ name, day }) => ({
      prompt: `By the time ${name} arrives on ${day}, the keynote stage _______ already been inspected.`,
      correct: "will have",
      d: ["has", "was", "is"],
      exp: "Cấu trúc tương lai hoàn thành với 'By the time + hiện tại đơn' -> 'will have been inspected'.",
      diff: "HARD",
    }),
  },
  {
    build: ({ comp, dept }) => ({
      prompt: `The director at ${comp} asked the ${dept} lead _______ a brief summary slide.`,
      correct: "to prepare",
      d: ["prepare", "preparing", "prepared"],
      exp: "Cấu trúc 'ask someone to V' -> 'to prepare'.",
      diff: "EASY",
    }),
  },
];

const VOCAB_ITEMS: Array<{
  sentence: (ctx: { comp: string; city: string; dept: string; name: string; month: string }) => string;
  correct: string;
  d: [string, string, string];
  exp: string;
  diff: Difficulty;
}> = [
  {
    sentence: ({ comp }) => `Customers who return defective goods to ${comp} within 30 days receive a full _______.`,
    correct: "refund",
    d: ["margin", "itinerary", "ticket"],
    exp: "'full refund' = hoàn tiền toàn bộ.",
    diff: "EASY",
  },
  {
    sentence: ({ comp, city }) => `The hotel near ${comp} offers a _______ shuttle bus to ${city} Airport.`,
    correct: "complimentary",
    d: ["reluctant", "crowded", "temporary"],
    exp: "'complimentary' = miễn phí (dịch vụ kèm theo).",
    diff: "MEDIUM",
  },
  {
    sentence: ({ dept }) => `Please _______ the shared calendar before reserving the ${dept} lab.`,
    correct: "consult",
    d: ["resign", "deposit", "deliver"],
    exp: "'consult' = tra cứu, tham khảo thông tin.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ name, comp }) => `${name} requested a short extension of the payment _______ with ${comp}.`,
    correct: "deadline",
    d: ["brochure", "hallway", "luggage"],
    exp: "'payment deadline' = hạn chót thanh toán.",
    diff: "EASY",
  },
  {
    sentence: ({ dept }) => `All applicants for the ${dept} analyst role must show _______ in spreadsheet modeling.`,
    correct: "proficiency",
    d: ["residence", "donation", "permission"],
    exp: "'proficiency' = sự thành thạo kỹ năng.",
    diff: "HARD",
  },
  {
    sentence: ({ comp, month }) => `Please keep your purchase receipt to claim the two-year _______ from ${comp} until ${month}.`,
    correct: "warranty",
    d: ["agenda", "salary", "coupon"],
    exp: "'warranty' = chế độ bảo hành.",
    diff: "EASY",
  },
  {
    sentence: ({ name, city }) => `${name}'s updated travel _______ for ${city} includes both hotel and train bookings.`,
    correct: "itinerary",
    d: ["inventory", "invoice", "contract"],
    exp: "'itinerary' = lịch trình chuyến đi.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ dept, comp }) => `Staff in ${dept} are _______ for up to $500 in annual learning credits at ${comp}.`,
    correct: "eligible",
    d: ["absent", "vacant", "fragile"],
    exp: "'be eligible for' = đủ điều kiện hưởng quyền lợi.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ comp }) => `Due to severe weather, ${comp} decided to _______ the outdoor charity run until next week.`,
    correct: "postpone",
    d: ["assemble", "install", "verify"],
    exp: "'postpone' = hoãn lại sang thời điểm khác.",
    diff: "EASY",
  },
  {
    sentence: ({ dept, name }) => `Please _______ the attached purchase order and send it back to ${name} in ${dept}.`,
    correct: "verify",
    d: ["retire", "commute", "expand"],
    exp: "'verify' = xác minh, kiểm tra độ chính xác.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ comp, city }) => `The new warehouse in ${city} will help ${comp} _______ delivery times by two days.`,
    correct: "shorten",
    d: ["borrow", "attract", "resign"],
    exp: "'shorten delivery times' = rút ngắn thời gian giao hàng.",
    diff: "EASY",
  },
  {
    sentence: ({ dept, month }) => `Attendance at the ${dept} fire-safety drill in ${month} is _______ for all employees.`,
    correct: "mandatory",
    d: ["optional", "courteous", "fragile"],
    exp: "'mandatory' = bắt buộc.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ name, comp }) => `${name} submitted a detailed _______ for upgrading the lighting system at ${comp}.`,
    correct: "proposal",
    d: ["receipt", "luggage", "discount"],
    exp: "'proposal' = bản đề xuất.",
    diff: "EASY",
  },
  {
    sentence: ({ comp }) => `Buyers who order more than 50 units from ${comp} qualify for a wholesale _______.`,
    correct: "discount",
    d: ["vacancy", "detour", "penalty"],
    exp: "'wholesale discount' = chiết khấu bán sỉ.",
    diff: "EASY",
  },
  {
    sentence: ({ dept, name }) => `The accounting office will _______ ${name} for verified ${dept} travel expenses.`,
    correct: "reimburse",
    d: ["prohibit", "occupy", "predict"],
    exp: "'reimburse someone for something' = hoàn trả chi phí cho ai.",
    diff: "HARD",
  },
  {
    sentence: ({ comp, month }) => `Routine elevator _______ at ${comp} is scheduled for the first Saturday of ${month}.`,
    correct: "maintenance",
    d: ["recruitment", "advertisement", "shipment"],
    exp: "'maintenance' = bảo trì định kỳ.",
    diff: "EASY",
  },
  {
    sentence: ({ city, comp }) => `We need to update the billing address on this _______ before mailing it to ${city} (${comp}).`,
    correct: "invoice",
    d: ["handbook", "brochure", "seminar"],
    exp: "'invoice' = hóa đơn thanh toán.",
    diff: "EASY",
  },
  {
    sentence: ({ dept }) => `Please ensure all customer records in the ${dept} archive remain strictly _______.`,
    correct: "confidential",
    d: ["temporary", "convenient", "abundant"],
    exp: "'confidential' = bảo mật, tuyệt mật.",
    diff: "MEDIUM",
  },
  {
    sentence: ({ comp, month }) => `Our ${month} supply _______ with ${comp} expires automatically after twelve months.`,
    correct: "contract",
    d: ["corridor", "lobby", "schedule"],
    exp: "'supply contract' = hợp đồng cung ứng.",
    diff: "EASY",
  },
  {
    sentence: ({ name, dept }) => `${name} organized a hands-on _______ on data visualization for the ${dept} team.`,
    correct: "workshop",
    d: ["warehouse", "shipment", "terminal"],
    exp: "'workshop' = buổi hội thảo thực hành.",
    diff: "EASY",
  },
];

function generatePart5(targetCount = 1000): SingleRow[] {
  const rows: SingleRow[] = [];
  const usedPrompts = new Set<string>();

  const pushUnique = (
    prompt: string,
    correct: string,
    d: [string, string, string],
    explanation: string,
    topic: string,
    difficulty: Difficulty
  ) => {
    if (rows.length >= targetCount || usedPrompts.has(prompt)) return false;
    const optSet = new Set([correct, ...d].map((x) => x.toLowerCase()));
    if (optSet.size !== 4) return false;
    usedPrompts.add(prompt);
    const shuffled = shuffleOptions(correct, d);
    rows.push({
      id: crypto.randomUUID(),
      part: 5,
      topic,
      difficulty,
      status: "APPROVED",
      prompt,
      ...shuffled,
      explanation,
    });
    return true;
  };

  // 1) Adverb word-form: 180 câu
  let guard = 0;
  while (rows.length < 180 && guard++ < 5000) {
    const f = pick(ADV_FAMILIES);
    const name = pick(NAMES);
    const comp = pick(COMPANIES);
    const month = pick(MONTHS);
    const pattern = guard % 4;
    const prompt =
      pattern === 0
        ? `${name} ${f.verb} ${f.noun} _______ before sending the report to ${comp}.`
        : pattern === 1
          ? `The team at ${comp} ${f.verb} ${f.noun} very _______ during ${month}.`
          : pattern === 2
            ? `${comp}'s staff ${f.verb} ${f.noun} _______ in order to meet client expectations.`
            : `After the review in ${month}, ${name} ${f.verb} ${f.noun} _______.`;
    pushUnique(
      prompt,
      f.adv,
      [f.adj, f.n, f.v2],
      `Cần trạng từ '${f.adv}' (${f.vi}) để bổ nghĩa cho động từ '${f.verb}'.`,
      "Ngữ pháp",
      guard % 3 === 0 ? "MEDIUM" : "EASY"
    );
  }

  // 2) Adjective word-form: 180 câu
  guard = 0;
  while (rows.length < 360 && guard++ < 5000) {
    const f = pick(ADJ_FAMILIES);
    const comp = pick(COMPANIES);
    const dept = pick(DEPTS);
    const city = pick(CITIES);
    const pattern = guard % 4;
    const prompt =
      pattern === 0
        ? `${comp} introduced a _______ ${f.noun} for all branches in ${city}.`
        : pattern === 1
          ? `The ${dept} department requires a more _______ ${f.noun} this quarter.`
          : pattern === 2
            ? `Managers praised the _______ ${f.noun} prepared by the ${city} office.`
            : `Customers appreciated the _______ ${f.noun} provided by ${comp}.`;
    pushUnique(
      prompt,
      f.adj,
      [f.adv, f.n, f.v],
      `Trước danh từ '${f.noun}' cần tính từ '${f.adj}' (${f.vi}).`,
      "Ngữ pháp",
      guard % 4 === 0 ? "MEDIUM" : "EASY"
    );
  }

  // 3) Noun word-form: 140 câu
  guard = 0;
  while (rows.length < 500 && guard++ < 5000) {
    const f = pick(NOUN_FAMILIES);
    const name = pick(NAMES);
    const comp = pick(COMPANIES);
    const dept = pick(DEPTS);
    const pattern = guard % 3;
    const prompt =
      pattern === 0
        ? `Please obtain ${f.adj} _______ from ${name} before proceeding with the ${dept} order.`
        : pattern === 1
          ? `${comp} thanked all partners for their ${f.adj} _______ on the project.`
          : `The new guideline ensures ${f.adj} _______ across every ${dept} team at ${comp}.`;
    pushUnique(
      prompt,
      f.n,
      [f.v, f.adv, f.v2],
      `Sau tính từ '${f.adj}' cần danh từ '${f.n}' (${f.vi}).`,
      "Ngữ pháp",
      guard % 3 === 0 ? "HARD" : "MEDIUM"
    );
  }

  // 4) Prepositions & Conjunctions: 170 câu
  guard = 0;
  while (rows.length < 670 && guard++ < 5000) {
    const tpl = pick(PREP_CONJ_TEMPLATES);
    const res = tpl.build({
      dept: pick(DEPTS),
      month: pick(MONTHS),
      day: pick(DAYS),
      time: pick(TIMES),
      comp: pick(COMPANIES),
      city: pick(CITIES),
      name: pick(NAMES),
    });
    pushUnique(res.prompt, res.correct, res.d, res.exp, "Ngữ pháp", res.diff);
  }

  // 5) Verb forms & grammar: 160 câu
  guard = 0;
  while (rows.length < 830 && guard++ < 5000) {
    const tpl = pick(VERB_GRAMMAR_TEMPLATES);
    const res = tpl.build({
      dept: pick(DEPTS),
      month: pick(MONTHS),
      day: pick(DAYS),
      comp: pick(COMPANIES),
      city: pick(CITIES),
      name: pick(NAMES),
    });
    pushUnique(res.prompt, res.correct, res.d, res.exp, "Ngữ pháp", res.diff);
  }

  // 6) Business Vocabulary: fill to targetCount (1,000 câu)
  guard = 0;
  while (rows.length < targetCount && guard++ < 8000) {
    const item = pick(VOCAB_ITEMS);
    const prompt = item.sentence({
      comp: pick(COMPANIES),
      city: pick(CITIES),
      dept: pick(DEPTS),
      name: pick(NAMES),
      month: pick(MONTHS),
    });
    pushUnique(prompt, item.correct, item.d, item.exp, "Từ vựng", item.diff);
  }

  return rows;
}

// ============================================================================
// PART 6 GENERATOR — 75 PASSAGES × 4 QUESTIONS = 300 QUESTIONS
// ============================================================================
function generatePart6(groupCount = 75): { groups: GroupRow[]; questions: Array<SingleRow & { groupId: string; orderInGroup: number }> } {
  const groups: GroupRow[] = [];
  const questions: Array<SingleRow & { groupId: string; orderInGroup: number }> = [];

  for (let i = 0; i < groupCount; i++) {
    const comp = COMPANIES[i % COMPANIES.length];
    const city = CITIES[(i * 3) % CITIES.length];
    const dept = DEPTS[(i * 5) % DEPTS.length];
    const month = MONTHS[(i * 2) % MONTHS.length];
    const nextMonth = MONTHS[(i * 2 + 1) % MONTHS.length];
    const day = DAYS[i % DAYS.length];
    const time = TIMES[i % TIMES.length];
    const name = NAMES[i % NAMES.length];
    const groupId = crypto.randomUUID();
    const diff: Difficulty = i % 3 === 0 ? "EASY" : i % 3 === 1 ? "MEDIUM" : "HARD";
    const genre = i % 5;

    let title = "";
    let topic = pick(TOPICS);
    let passage = "";
    let qs: Array<{ prompt: string; correct: string; d: [string, string, string]; exp: string }> = [];

    if (genre === 0) {
      title = `Thông báo chính sách làm việc linh hoạt — ${comp} #${i + 1}`;
      topic = "Nhân sự & Tuyển dụng";
      passage = `Subject: Updated Hybrid Schedule at ${comp} (${month})

Dear ${dept} Team,

Beginning ${month} 1, ${comp} will launch a flexible hybrid work schedule in our ${city} office. Employees may work remotely up to two days per week, provided their manager [1] _______ the weekly plan in advance.

We expect this option to boost concentration and well-being. [2] _______, core department meetings will remain in person on ${day}s to preserve strong teamwork.

All staff working remotely must remain available on the chat platform during [3] _______ business hours. [4] _______

Sincerely,
${name}`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "approves", d: ["approval", "approving", "approvingly"], exp: "Sau chủ ngữ số ít 'their manager' cần động từ chia ngôi 3 số ít 'approves'." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "However", d: ["Unless", "Instead of", "Because"], exp: "Câu sau nêu ngoại lệ đối lập (họp vẫn diễn ra trực tiếp) -> dùng 'However'." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [3].", correct: "regular", d: ["regularly", "regulate", "regulation"], exp: "Trước cụm danh từ 'business hours' cần tính từ 'regular'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [4].", correct: `Please send any questions to ${dept.toLowerCase().replace(/\s+/g, "")}@example.com by ${day} at ${time}.`, d: ["The underground garage was repainted last winter.", "Our overseas warehouse opened five decades ago.", "Coffee beans should be stored away from direct sunlight."], exp: "Câu hướng dẫn nhân viên liên hệ hỏi đáp phù hợp mạch email." },
      ];
    } else if (genre === 1) {
      title = `Thông báo mở rộng dịch vụ giao hàng — ${comp} #${i + 1}`;
      topic = "Mua sắm & Đặt hàng";
      passage = `ANNOUNCEMENT: Express Local Delivery (${city})

${comp} is pleased to introduce same-day delivery across ${city} starting in ${month}. Orders placed before noon will arrive by ${time} at a [1] _______ fee of $${(4 + (i % 5))}.99.

We have partnered with an electric-van fleet to reduce [2] _______ impact. [3] _______ Customers who subscribe to our monthly bulletin will also receive free delivery on their first order.

Open our mobile app today to browse seasonal products and [4] _______ your preferred delivery slot.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "flat", d: ["narrow", "loose", "empty"], exp: "'flat fee' = mức phí cố định." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "environmental", d: ["environment", "environmentally", "environments"], exp: "Trước danh từ 'impact' cần tính từ 'environmental'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "Each vehicle is temperature-controlled to keep fresh items crisp in transit.", d: ["Library cards expire after twenty-four months.", "Conference badges must be worn inside the lobby.", "Movie tickets cannot be exchanged after showtime."], exp: "Nói về xe có kiểm soát nhiệt độ giữ hàng tươi khớp trực tiếp chủ đề giao hàng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "reserve", d: ["reservation", "reserving", "reserved"], exp: "Song song với động từ nguyên mẫu 'to browse ... and reserve ...'." },
      ];
    } else if (genre === 2) {
      title = `Email bảo trì thiết bị định kỳ — ${comp} #${i + 1}`;
      topic = "Kỹ thuật & Sản xuất";
      passage = `To: All Staff in ${city}
From: Facilities Team (${comp})
Date: ${month} ${(i % 20) + 1}

Please be advised that routine IT and network [1] _______ will occur on ${day} starting at ${time}. The process will take roughly two hours, during which internal email will be [2] _______ unavailable.

We apologize for any inconvenience. [3] _______ Once the servers restart, employees will be prompted to enter their standard password to log in again.

Please save all open files [4] _______ leaving the office on the previous evening.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "maintenance", d: ["maintain", "maintainable", "maintaining"], exp: "Cụm danh từ 'IT and network maintenance' = bảo trì hệ thống CNTT và mạng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "temporarily", d: ["temporary", "temporariness", "temp"], exp: "Trước tính từ 'unavailable' cần trạng từ 'temporarily' (tạm thời)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "The upgrades will significantly improve file-upload speeds across all departments.", d: ["Parking permits are issued on the ground floor.", "Catering menus change at the start of every season.", "Tourists often visit the botanical garden on weekends."], exp: "Câu giải thích lợi ích của việc nâng cấp máy chủ liền mạch với thông báo IT." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "before", d: ["despite", "between", "unless"], exp: "Giới từ 'before + V-ing' = trước khi rời văn phòng." },
      ];
    } else if (genre === 3) {
      title = `Thư mời hội thảo chuyên đề — ${comp} #${i + 1}`;
      topic = "Họp & Lịch trình";
      passage = `Subject: Invitation to the ${dept} Forum (${city})

Dear ${name},

You are warmly invited to attend ${comp}'s annual ${dept} Forum on ${day} in ${nextMonth}. Industry leaders will share [1] _______ strategies for lowering costs and improving customer loyalty.

Sessions begin at ${time}, and complimentary refreshments will be served [2] _______ the networking break. [3] _______

Because seating is limited to 120 guests, early [4] _______ is strongly recommended.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "practical", d: ["practically", "practice", "practicing"], exp: "Trước danh từ 'strategies' cần tính từ 'practical' (thực tiễn)." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "during", d: ["while", "although", "because"], exp: "Trước cụm danh từ 'the networking break' dùng giới từ 'during'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "Attendees may also join a live Q&A panel with our senior analysts.", d: ["The elevator panel requires a blue key card.", "Shipping crates should be stacked no higher than three.", "Please replace the ink cartridge before printing checks."], exp: "Bổ sung hoạt động thảo luận hỏi đáp phù hợp chủ đề hội thảo." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "registration", d: ["register", "registered", "registering"], exp: "Sau tính từ 'early' cần danh từ 'registration' (việc đăng ký)." },
      ];
    } else {
      title = `Thông báo hoàn tiền & xác nhận đơn hàng — ${comp} #${i + 1}`;
      topic = "Tài chính & Kế toán";
      passage = `Subject: Update on Refund Request #${1000 + i}

Dear Customer,

Thank you for contacting ${comp} Support in ${city}. We have [1] _______ reviewed your return request submitted in ${month} and approved a full refund to your original payment method.

Please allow five to seven business days for the amount to [2] _______ on your bank statement. [3] _______ If you still do not see the credit after ${nextMonth} 15, reply directly to this message with your invoice number.

We appreciate your [4] _______ and look forward to serving you again.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "carefully", d: ["careful", "care", "caring"], exp: "Cần trạng từ 'carefully' bổ nghĩa cho động từ 'reviewed'." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "appear", d: ["appearance", "appearing", "appeared"], exp: "Sau 'to' cần động từ nguyên mẫu 'appear'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "A confirmation receipt has also been emailed for your accounting records.", d: ["The rooftop patio opens exclusively during summer nights.", "Visitors should wear protective goggles near the press.", "Our downtown showroom moved across the river in May."], exp: "Gửi hóa đơn xác nhận hoàn tiền khớp trực tiếp với ngữ cảnh." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "patience", d: ["patient", "patiently", "impatient"], exp: "Sau tính từ sở hữu 'your' cần danh từ 'patience' (sự kiên nhẫn)." },
      ];
    }

    groups.push({
      id: groupId,
      part: 6,
      title,
      topic,
      difficulty: diff,
      status: "APPROVED",
      passage,
      passage2: null,
      passage3: null,
    });

    qs.forEach((q, idx) => {
      const shuffled = shuffleOptions(q.correct, q.d);
      questions.push({
        id: crypto.randomUUID(),
        groupId,
        orderInGroup: idx + 1,
        part: 6,
        topic,
        difficulty: diff,
        status: "APPROVED",
        prompt: q.prompt,
        ...shuffled,
        explanation: q.exp,
      });
    });
  }

  return { groups, questions };
}

// ============================================================================
// PART 7 GENERATOR — 80×3 + 75×4 + 90×2 = 245 PASSAGES = 720 QUESTIONS
// (Supports exact subset-sum for 16, 22, 54, etc. without splitting groups!)
// ============================================================================
function generatePart7(): { groups: GroupRow[]; questions: Array<SingleRow & { groupId: string; orderInGroup: number }> } {
  const groups: GroupRow[] = [];
  const questions: Array<SingleRow & { groupId: string; orderInGroup: number }> = [];

  const addGroup = (
    title: string,
    topic: string,
    difficulty: Difficulty,
    passage: string,
    passage2: string | null,
    qs: Array<{ prompt: string; correct: string; d: [string, string, string]; exp: string }>
  ) => {
    const groupId = crypto.randomUUID();
    groups.push({
      id: groupId,
      part: 7,
      title,
      topic,
      difficulty,
      status: "APPROVED",
      passage,
      passage2,
      passage3: null,
    });
    qs.forEach((q, idx) => {
      const shuffled = shuffleOptions(q.correct, q.d);
      questions.push({
        id: crypto.randomUUID(),
        groupId,
        orderInGroup: idx + 1,
        part: 7,
        topic,
        difficulty,
        status: "APPROVED",
        prompt: q.prompt,
        ...shuffled,
        explanation: q.exp,
      });
    });
  };

  // A) 90 đoạn ngắn quảng cáo / thông báo nhanh × 2 câu = 180 câu
  for (let i = 0; i < 90; i++) {
    const comp = COMPANIES[i % COMPANIES.length];
    const city = CITIES[(i * 2) % CITIES.length];
    const openDay = i % 2 === 0 ? "Monday to Saturday" : "Tuesday to Sunday";
    const closedDay = i % 2 === 0 ? "Sunday" : "Monday";
    const hours = i % 2 === 0 ? "8:30 A.M. – 7:30 P.M." : "9:00 A.M. – 6:30 P.M.";
    const service = i % 3 === 0 ? "laptop diagnostics" : i % 3 === 1 ? "garment pressing" : "printer calibration";
    const duration = i % 3 === 0 ? "two hours" : i % 3 === 1 ? "one business day" : "ninety minutes";
    const addr = `${20 + i} Central Avenue, ${city}`;
    const passage = `${comp} — Express Care Center

Need fast, dependable ${service}? Visit ${comp} in ${city} for a free initial inspection with zero hidden fees.
Most standard orders are completed within ${duration} while you relax in our lounge featuring complimentary Wi-Fi and herbal tea.
Open ${openDay}, ${hours}. Address: ${addr}.`;

    addGroup(
      `Quảng cáo dịch vụ nhanh — ${comp} #${i + 1}`,
      "Marketing & Bán hàng",
      i % 2 === 0 ? "EASY" : "MEDIUM",
      passage,
      null,
      [
        {
          prompt: "What does the advertisement say is offered free of charge?",
          correct: "The initial inspection",
          d: ["Express courier shipping", "Extended multi-year warranty", "Evening home visits"],
          exp: "Quảng cáo ghi rõ 'free initial inspection with zero hidden fees'.",
        },
        {
          prompt: `On which day is the ${comp} center closed?`,
          correct: closedDay,
          d: ["Wednesday", "Thursday", "Friday"],
          exp: `Trung tâm mở cửa '${openDay}' nên đóng cửa vào ngày ${closedDay}.`,
        },
      ]
    );
  }

  // B) 80 đoạn đơn (bài báo / tin nhắn nhóm / thông báo bảo trì) × 3 câu = 240 câu
  for (let i = 0; i < 80; i++) {
    const comp = COMPANIES[(i + 3) % COMPANIES.length];
    const city = CITIES[(i * 3 + 1) % CITIES.length];
    const month = MONTHS[i % MONTHS.length];
    const day = DAYS[i % DAYS.length];
    const deadlineDay = DAYS[(i + 2) % DAYS.length];
    const time = TIMES[i % TIMES.length];
    const fn1 = FIRST_NAMES[i % FIRST_NAMES.length];
    const fn2 = FIRST_NAMES[(i + 3) % FIRST_NAMES.length];
    const fn3 = FIRST_NAMES[(i + 6) % FIRST_NAMES.length];
    const diff: Difficulty = i % 3 === 0 ? "EASY" : i % 3 === 1 ? "MEDIUM" : "HARD";

    if (i % 2 === 0) {
      const floorStart = 2 + (i % 3);
      const floorEnd = floorStart + 4;
      const passage = `FACILITY MAINTENANCE NOTICE

To: All Tenants of ${comp} Tower (${city})
From: Facilities Management
Date: ${month} ${(i % 15) + 1}

Electrical maintenance will take place on ${day} from ${time} until four hours later. Power will be shut off on floors ${floorStart} through ${floorEnd} while technicians replace the backup transformer.
Emergency stair lighting will remain powered by batteries. Tenants are advised to save their files and unplug sensitive computers before leaving the day prior.
Requests for temporary generator power must reach the security desk by ${deadlineDay} at 4:00 P.M.`;
      addGroup(
        `Thông báo bảo trì điện — ${comp} Tower #${i + 1}`,
        "Văn phòng & Công sở",
        diff,
        passage,
        null,
        [
          {
            prompt: "Why was this notice issued?",
            correct: "To warn tenants about a scheduled power outage",
            d: ["To advertise vacant office suites", "To announce higher parking rates", "To welcome a new security firm"],
            exp: "Thông báo báo trước lịch cắt điện bảo trì để thay biến áp dự phòng.",
          },
          {
            prompt: "What are tenants advised to do before leaving the day before?",
            correct: "Unplug sensitive computer equipment",
            d: ["Return all lobby access badges", "Leave stairwell doors unlocked", "Move desks into the hallway"],
            exp: "Đoạn văn khuyên lưu dữ liệu và rút phích máy tính nhạy cảm.",
          },
          {
            prompt: "When is the deadline to request temporary generator access?",
            correct: `${deadlineDay} at 4:00 P.M.`,
            d: [`${day} at ${time}`, `${month} 1 at noon`, "Every Monday morning"],
            exp: `Hạn chót đăng ký máy phát điện là ${deadlineDay} lúc 4:00 P.M.`,
          },
        ]
      );
    } else {
      const oldRoom = `${300 + (i % 9)}`;
      const newRoom = `${400 + (i % 9)}`;
      const issue = i % 4 === 1 ? "air conditioner" : "overhead projector";
      const passage = `Project Team Chat — ${comp} (${city})

[09:10] ${fn1}: Quick update, everyone! Our ${time} meeting moved from Room ${oldRoom} to Room ${newRoom} because the ${issue} in ${oldRoom} is being serviced.
[09:13] ${fn2}: Thanks! Should I still bring the printed layout sheets?
[09:14] ${fn1}: Yes, please. Room ${newRoom} has a smaller screen, so paper copies will help everyone follow along.
[09:16] ${fn3}: Understood. I'll join about five minutes late because traffic near the ${city} station is heavy.`;
      addGroup(
        `Tin nhắn nhóm đổi phòng họp — ${comp} #${i + 1}`,
        "Họp & Lịch trình",
        diff,
        passage,
        null,
        [
          {
            prompt: `Why was the meeting moved out of Room ${oldRoom}?`,
            correct: `Its ${issue} is being serviced`,
            d: ["Another client booked it first", "The door lock was replaced", "Too many chairs were missing"],
            exp: `${fn1} báo lý do đổi phòng vì ${issue} ở phòng ${oldRoom} đang bảo trì.`,
          },
          {
            prompt: `Why does ${fn1} ask ${fn2} to bring printed layout sheets?`,
            correct: `Room ${newRoom} has a smaller screen`,
            d: ["The printer is out of toner", "Clients banned laptops", "The sheets need signatures"],
            exp: `Phòng ${newRoom} có màn hình nhỏ hơn nên bản in giúp mọi người dễ theo dõi.`,
          },
          {
            prompt: `What does ${fn3} explain at 09:16?`,
            correct: `${fn3} will arrive slightly late due to heavy traffic`,
            d: [`${fn3} will attend online from home`, `${fn3} forgot the agenda file`, `${fn3} canceled the meeting`],
            exp: `${fn3} báo sẽ vào trễ khoảng 5 phút vì kẹt xe gần ga.`,
          },
        ]
      );
    }
  }

  // C) 75 đoạn đôi (Double Passage: Email đặt hàng + Xác nhận giao hàng) × 4 câu = 300 câu
  for (let i = 0; i < 75; i++) {
    const buyer = COMPANIES[i % COMPANIES.length];
    const supplier = COMPANIES[(i + 7) % COMPANIES.length];
    const buyerName = NAMES[i % NAMES.length];
    const supplierName = NAMES[(i + 5) % NAMES.length];
    const month = MONTHS[i % MONTHS.length];
    const qtyChairs = 10 + (i % 6);
    const qtyDesks = 3 + (i % 4);
    const unitChair = 220;
    const unitDesk = 500;
    const subtotal = qtyChairs * unitChair + qtyDesks * unitDesk;
    const discount = Math.round(subtotal * 0.1);
    const finalTotal = subtotal - discount;
    const orderCode = `PO-${2000 + i}`;
    const restockDay = `${month} 18`;
    const shipDay = `${month} 19`;
    const deadlineDay = `${month} 21`;
    const itemName = i % 2 === 0 ? "standing desks" : "adjustable drafting tables";

    const p1 = `EMAIL 1
To: orders@${supplier.toLowerCase().replace(/\s+/g, "")}.example
From: procurement@${buyer.toLowerCase().replace(/\s+/g, "")}.example
Subject: Purchase Inquiry #${orderCode}

Hello,
${buyer} would like to order ${qtyChairs} ergonomic chairs ($${unitChair} each) and ${qtyDesks} ${itemName} ($${unitDesk} each). Please confirm whether we qualify for your 10% bulk discount on orders over $3,000.
We need the complete shipment delivered no later than ${deadlineDay}.
Regards,
${buyerName}`;

    const p2 = `EMAIL 2
To: procurement@${buyer.toLowerCase().replace(/\s+/g, "")}.example
From: orders@${supplier.toLowerCase().replace(/\s+/g, "")}.example
Subject: Re: Purchase Inquiry #${orderCode}

Dear ${buyerName},
Thank you for choosing ${supplier}! Your subtotal is $${subtotal.toLocaleString("en-US")}, so your order qualifies for the 10% bulk discount (-$${discount.toLocaleString("en-US")}), bringing the final balance to $${finalTotal.toLocaleString("en-US")} with free assembly.
All ${qtyChairs} chairs are ready in stock. However, one of the ${itemName} is temporarily unavailable; it arrives on ${restockDay}, and we can deliver the entire order together on ${shipDay}.
Please reply to confirm.
Best regards,
${supplierName}`;

    addGroup(
      `Đoạn đôi: Đặt hàng & xác nhận #${orderCode}`,
      "Mua sắm & Đặt hàng",
      i % 3 === 0 ? "MEDIUM" : "HARD",
      p1,
      p2,
      [
        {
          prompt: `What did ${buyerName} ask about in Email 1?`,
          correct: "Eligibility for a 10% bulk order discount",
          d: ["Free overseas air freight", "Custom fabric embroidery", "Replacing damaged packaging"],
          exp: `${buyerName} hỏi liệu đơn hàng trên $3,000 có được giảm giá 10% cho đơn lớn hay không.`,
        },
        {
          prompt: `How much will ${buyer} pay in total after the discount?`,
          correct: `$${finalTotal.toLocaleString("en-US")}`,
          d: [`$${subtotal.toLocaleString("en-US")}`, `$${discount.toLocaleString("en-US")}`, "$3,000"],
          exp: `Tạm tính $${subtotal.toLocaleString("en-US")} trừ giảm giá 10% ($${discount.toLocaleString("en-US")}) còn $${finalTotal.toLocaleString("en-US")}.`,
        },
        {
          prompt: "What supply issue is noted in Email 2?",
          correct: `One of the ${itemName} is temporarily out of stock`,
          d: ["All ergonomic chairs are discontinued", "Free assembly is no longer available", "The bulk discount expired last month"],
          exp: `Email 2 nêu rõ 1 chiếc ${itemName} tạm hết hàng đến ngày ${restockDay}.`,
        },
        {
          prompt: `When does ${supplier} plan to deliver the full order?`,
          correct: shipDay,
          d: [restockDay, deadlineDay, `${month} 28`],
          exp: `Nhà cung cấp xác nhận giao trọn bộ đơn vào ngày ${shipDay} (trước hạn chót ${deadlineDay}).`,
        },
      ]
    );
  }

  return { groups, questions };
}

async function chunkInsert<T>(items: T[], chunkSize: number, fn: (chunk: T[]) => Promise<void>) {
  for (let i = 0; i < items.length; i += chunkSize) {
    await fn(items.slice(i, i + chunkSize));
  }
}

async function main() {
  const [p5Existing, p6Existing, p7Existing] = await Promise.all([
    prisma.question.count({ where: { part: 5 } }),
    prisma.question.count({ where: { part: 6 } }),
    prisma.question.count({ where: { part: 7 } }),
  ]);

  console.log("Hiện có:", { p5Existing, p6Existing, p7Existing });

  if (p5Existing + p6Existing + p7Existing >= 1900) {
    console.log("Ngân hàng Reading đã có >= 1.900 câu. Bỏ qua để tránh nhân đôi.");
    return;
  }

  const p5Target = Math.max(0, 1000 - p5Existing);
  const p6GroupsNeeded = Math.max(0, 75 - Math.floor(p6Existing / 4));
  const shouldSeedP7 = p7Existing < 600;

  const t0 = Date.now();

  if (p5Target > 0) {
    const p5Rows = generatePart5(p5Target);
    console.log(`Đang nạp ${p5Rows.length} câu Part 5 (bulk createMany)...`);
    await chunkInsert(p5Rows, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  if (p6GroupsNeeded > 0) {
    const p6 = generatePart6(p6GroupsNeeded);
    console.log(`Đang nạp ${p6.groups.length} đoạn Part 6 (${p6.questions.length} câu)...`);
    await chunkInsert(p6.groups, 100, async (chunk) => {
      await prisma.questionGroup.createMany({ data: chunk });
    });
    await chunkInsert(p6.questions, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  if (shouldSeedP7) {
    const p7 = generatePart7();
    console.log(`Đang nạp ${p7.groups.length} đoạn Part 7 (${p7.questions.length} câu)...`);
    await chunkInsert(p7.groups, 100, async (chunk) => {
      await prisma.questionGroup.createMany({ data: chunk });
    });
    await chunkInsert(p7.questions, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  const finalCounts = await prisma.question.groupBy({
    by: ["part"],
    where: { part: { in: [5, 6, 7] }, status: "APPROVED" },
    _count: { _all: true },
    orderBy: { part: "asc" },
  });

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\nHoàn tất trong ${elapsed}s! Thống kê Reading đã duyệt:`);
  let total = 0;
  for (const c of finalCounts) {
    console.log(`  - Part ${c.part}: ${c._count._all} câu`);
    total += c._count._all;
  }
  console.log(`TỔNG READING ĐÃ DUYỆT: ${total} câu!`);
}

main()
  .catch((err) => {
    console.error("Lỗi seed Reading:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
