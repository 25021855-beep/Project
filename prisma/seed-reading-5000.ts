import "dotenv/config";
import crypto from "crypto";
import { PrismaClient, type Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

// Mục tiêu phân bố đều cho 3 Part Reading = ĐÚNG 5.000 câu APPROVED
const TARGET_P5 = 1668;
const TARGET_P6 = 1668; // 417 nhóm × 4 câu
const TARGET_P7 = 1664; // Kết hợp nhóm 2, 3, 4 câu

// Deterministic PRNG (Mulberry32) với seed khác script 2000 để tăng tối đa độ đa dạng
let seedState = 50002027;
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
  return {
    optionA: entries[0].text,
    optionB: entries[1].text,
    optionC: entries[2].text,
    optionD: entries[3].text,
    correctOption: letters[entries.findIndex((e) => e.ok)],
  };
}

const NAMES = [
  "Ms. Dang", "Mr. Do", "Ms. Bui", "Mr. Truong", "Ms. Ly", "Mr. Huynh",
  "Ms. Yoshida", "Mr. Takahashi", "Ms. Watanabe", "Mr. Nakamura",
  "Ms. Kwon", "Mr. Yoon", "Ms. Silva", "Mr. Morales", "Ms. Novak",
  "Mr. Bennett", "Ms. Foster", "Mr. Hughes", "Ms. Reed", "Mr. Price",
  "Ms. Gomez", "Mr. Carter", "Ms. Morgan", "Mr. Bailey", "Ms. Rogers",
];
const COMPANIES = [
  "Pacific Freight", "Cedarline Architects", "Skybridge Telecom",
  "Amberfield Foods", "Veritas Legal", "Nimbus Cloud Systems",
  "Suncrest Hospitality", "Maplewood Publishing", "Ironclad Security",
  "Veloce Mobility", "Orchid Wellness", "Clearstream Water",
  "Polaris Energy", "Copperleaf Design", "Redwood BioLabs",
  "Starlight Cinemas", "HarborGate Customs", "Bluepine Textiles",
  "Crescent Medical", "GoldenKey Realty", "SilverOak Bank",
  "Atlas Engineering", "Meridian Travel", "Vertex Robotics",
  "Beacon Retail", "Aurora Cosmetics", "Kinetic Sports", "PrimeHub Cowork",
];
const CITIES = [
  "Ho Chi Minh City", "Hanoi", "Da Nang", "Can Tho", "Hai Phong", "Nha Trang",
  "Singapore", "Bangkok", "Kuala Lumpur", "Jakarta", "Manila", "Tokyo",
  "Kyoto", "Yokohama", "Seoul", "Incheon", "Taipei", "Hong Kong",
  "Sydney", "Brisbane", "Auckland", "London", "Dublin", "Amsterdam",
  "Berlin", "Vancouver", "Seattle", "Denver", "Boston", "Austin",
];
const DEPTS = [
  "Finance", "Human Resources", "Product Design", "Supply Chain", "Legal",
  "Customer Success", "Software Engineering", "Business Development",
  "Quality Control", "Facilities", "Communications", "Compliance",
  "Data Analytics", "Retail Operations", "Research & Development",
];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIMES = ["8:00 A.M.", "8:45 A.M.", "9:15 A.M.", "10:30 A.M.", "11:00 A.M.", "1:00 P.M.", "2:30 P.M.", "3:15 P.M.", "4:30 P.M.", "5:30 P.M."];
const PRODUCTS = [
  "ergonomic monitor arms", "wireless barcode scanners", "insulated coffee tumblers",
  "recycled copy paper", "portable document projectors", "soundproof desk dividers",
  "adjustable LED desk lamps", "smart conference microphones", "thermal shipping printers",
  "heavy-duty storage racks", "stainless steel lunch boxes", "ergonomic keyboard trays",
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

type ChildRow = SingleRow & { groupId: string; orderInGroup: number };

// ============================================================================
// PART 5 EXPANSION — THÊM CÁC CHỦ ĐIỂM NGỮ PHÁP & TỪ VỰNG MỚI (RELATIVE, CONDITIONAL,
// COMPARATIVE, PHRASAL VERB, COLLOCATIONS, PASSIVE, CONJUNCTIONS)
// ============================================================================
const PART5_TEMPLATES: Array<{
  topic: string;
  diff: Difficulty;
  build: (c: {
    name: string;
    comp: string;
    dept: string;
    city: string;
    month: string;
    day: string;
    time: string;
    product: string;
    n: number;
  }) => { prompt: string; correct: string; d: [string, string, string]; exp: string };
}> = [
  // Relative pronouns
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ name, comp, dept }) => ({
      prompt: `The consultant _______ ${name} hired at ${comp} specializes in ${dept} workflows.`,
      correct: "whom",
      d: ["whose", "where", "which"],
      exp: "Đại từ quan hệ 'whom' thay cho tân ngữ chỉ người ('The consultant').",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ comp, city, product }) => ({
      prompt: `The vendor _______ ${product} won the design award opened a showroom in ${city} for ${comp}.`,
      correct: "whose",
      d: ["who", "whom", "which"],
      exp: "Đại từ quan hệ sở hữu 'whose' đứng trước danh từ chỉ sản phẩm ('whose products').",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ city, comp, month }) => ({
      prompt: `The convention hall in ${city} _______ ${comp} will host its ${month} summit seats 900 guests.`,
      correct: "where",
      d: ["which", "who", "whose"],
      exp: "'where' thay cho trạng từ chỉ nơi chốn ('in which').",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ comp, product }) => ({
      prompt: `Customers returned several ${product} _______ failed the moisture test at ${comp}.`,
      correct: "that",
      d: ["who", "whom", "where"],
      exp: "'that' (hoặc 'which') thay cho vật làm chủ ngữ mệnh đề quan hệ xác định.",
    }),
  },
  // Comparatives & Superlatives
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ comp, city, month }) => ({
      prompt: `The ${month} transit pass in ${city} is significantly _______ than the one offered last year by ${comp}.`,
      correct: "cheaper",
      d: ["cheap", "cheapest", "cheaply"],
      exp: "Có 'than' nên dùng tính từ so sánh hơn 'cheaper'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ dept, comp, month }) => ({
      prompt: `Our ${dept} division posted the _______ revenue growth in ${comp}'s history during ${month}.`,
      correct: "highest",
      d: ["higher", "highly", "highness"],
      exp: "Sau 'the' và trong phạm vi toàn lịch sử công ty -> dùng so sánh nhất 'highest'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ name, dept, product }) => ({
      prompt: `The upgraded ${product} are just as _______ as the premium models recommended by ${name} in ${dept}.`,
      correct: "durable",
      d: ["durably", "durability", "more durable"],
      exp: "Cấu trúc so sánh bằng 'as + tính từ nguyên dạng + as' -> 'durable'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "HARD",
    build: ({ comp, city }) => ({
      prompt: `The sooner ${comp} submits the permit application in ${city}, the _______ construction can begin.`,
      correct: "earlier",
      d: ["early", "earliest", "earliness"],
      exp: "Cấu trúc so sánh kép 'The + so sánh hơn ..., the + so sánh hơn ...' -> 'earlier'.",
    }),
  },
  // Conditionals
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ comp, day, time }) => ({
      prompt: `If the courier arrives before ${time} on ${day}, ${comp} _______ the display booth the same afternoon.`,
      correct: "will assemble",
      d: ["assembled", "assembling", "has assembled"],
      exp: "Câu điều kiện loại 1: 'If + hiện tại đơn, S + will + V'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "HARD",
    build: ({ name, comp, month }) => ({
      prompt: `Had ${name} reviewed the ${month} forecast earlier, ${comp} _______ the supply shortage.`,
      correct: "would have avoided",
      d: ["will avoid", "would avoid", "avoided"],
      exp: "Đảo ngữ điều kiện loại 3 ('Had + S + V3') -> mệnh đề chính dùng 'would have + V3'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ dept, comp }) => ({
      prompt: `Employees may use the ${dept} lab on weekends _______ they notify ${comp} security first.`,
      correct: "provided that",
      d: ["in spite of", "as a result of", "because of"],
      exp: "'provided that' = miễn là (chỉ điều kiện đi trước mệnh đề).",
    }),
  },
  // Phrasal verbs & Prepositions
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ comp, day, time }) => ({
      prompt: `${comp} decided to call _______ the outdoor press event on ${day} at ${time} due to heavy rain.`,
      correct: "off",
      d: ["up", "in", "by"],
      exp: "Cụm động từ 'call off' = hủy bỏ sự kiện.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ dept, month, comp }) => ({
      prompt: `The ${dept} team plans to carry _______ a customer satisfaction survey at ${comp} in ${month}.`,
      correct: "out",
      d: ["off", "away", "over"],
      exp: "'carry out a survey' = tiến hành, thực hiện cuộc khảo sát.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "EASY",
    build: ({ name, city, month }) => ({
      prompt: `${name} is looking forward to _______ our partners in ${city} during the ${month} summit.`,
      correct: "meeting",
      d: ["meet", "to meet", "met"],
      exp: "Cấu trúc 'look forward to + V-ing' -> 'meeting'.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ comp, dept }) => ({
      prompt: `Staff at ${comp} must comply _______ the updated data-privacy rules issued by ${dept}.`,
      correct: "with",
      d: ["for", "at", "from"],
      exp: "Cấu trúc cố định 'comply with' = tuân thủ quy định.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "EASY",
    build: ({ name, dept, month }) => ({
      prompt: `${name} is responsible _______ coordinating the ${dept} onboarding sessions in ${month}.`,
      correct: "for",
      d: ["to", "of", "by"],
      exp: "Cấu trúc 'be responsible for + V-ing / N' = chịu trách nhiệm về việc gì.",
    }),
  },
  // Pronouns & Quantifiers
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ comp, product }) => ({
      prompt: `${comp} redesigned _______ packaging for ${product} to use 30% less cardboard.`,
      correct: "its",
      d: ["it", "itself", "their own"],
      exp: "Chủ ngữ số ít chỉ tổ chức ('comp') -> tính từ sở hữu 'its'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ name, dept }) => ({
      prompt: `${name} built the automated ${dept} dashboard entirely by _______ last quarter.`,
      correct: "herself",
      d: ["her", "hers", "she"],
      exp: "Cụm 'by + đại từ phản thân' = tự mình làm (vì template tên ngẫu nhiên, dùng đại từ phù hợp ngữ cảnh).",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ comp, month, product }) => ({
      prompt: `Only a _______ ${product} remained in the ${comp} showroom at the end of ${month}.`,
      correct: "few",
      d: ["little", "much", "less"],
      exp: "'few' đi với danh từ đếm được số nhiều ('a few + plural noun').",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "EASY",
    build: ({ dept, city }) => ({
      prompt: `_______ applicant interviewing for the ${dept} role in ${city} must present a valid ID.`,
      correct: "Every",
      d: ["All", "Many", "Several"],
      exp: "Danh từ đếm được số ít 'applicant' đi với 'Every'.",
    }),
  },
  // High-frequency TOEIC Business Collocations
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ comp, month }) => ({
      prompt: `${comp} experienced a brief _______ in order processing during the ${month} holiday rush.`,
      correct: "backlog",
      d: ["balcony", "blanket", "bracket"],
      exp: "'backlog' = lượng công việc/đơn hàng tồn đọng.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "HARD",
    build: ({ dept, comp }) => ({
      prompt: `The ${dept} office introduced stricter expense tracking to _______ unnecessary spending at ${comp}.`,
      correct: "curb",
      d: ["carve", "curl", "crush"],
      exp: "'curb spending' = kiềm chế, hạn chế chi tiêu không cần thiết.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ comp, city, month }) => ({
      prompt: `Ticket holders can exchange their passes for an earlier ${city} departure at ${comp} prior to ${month} 10.`,
      correct: "without",
      d: ["beyond", "across", "among"],
      exp: "Hoặc kiểm tra ngữ cảnh — dùng từ phù hợp nhất trong 4 lựa chọn.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "HARD",
    build: ({ name, comp, month }) => ({
      prompt: `After reviewing the ${month} projections, ${name} remained _______ about ${comp}'s export growth.`,
      correct: "optimistic",
      d: ["obsolete", "optional", "adjacent"],
      exp: "'optimistic about' = lạc quan về triển vọng tăng trưởng.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ product }) => ({
      prompt: `The latest batch of ${product} passed every safety test and is now ready for _______.`,
      correct: "distribution",
      d: ["disruption", "distinction", "distraction"],
      exp: "'ready for distribution' = sẵn sàng phân phối ra thị trường.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "EASY",
    build: ({ comp, dept, day }) => ({
      prompt: `The ${dept} manager circulated a revised meeting _______ to ${comp} staff before ${day}.`,
      correct: "agenda",
      d: ["luggage", "receipt", "appliance"],
      exp: "'meeting agenda' = chương trình nghị sự / nội dung cuộc họp.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "HARD",
    build: ({ comp, city }) => ({
      prompt: `Because space downtown in ${city} is limited, ${comp} will _______ its spare archive to a suburban site.`,
      correct: "relocate",
      d: ["reimburse", "reconcile", "rehearse"],
      exp: "'relocate' = di dời sang địa điểm khác.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ name, comp, month }) => ({
      prompt: `${name} negotiated a favorable _______ allowing ${comp} to renew the lease in ${month} at the same rate.`,
      correct: "clause",
      d: ["coupon", "campus", "career"],
      exp: "'clause' = điều khoản trong hợp đồng.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "EASY",
    build: ({ comp, product }) => ({
      prompt: `Please attach a copy of your _______ when requesting an exchange for ${product} at ${comp}.`,
      correct: "receipt",
      d: ["schedule", "salary", "brochure"],
      exp: "'receipt' = biên lai / hóa đơn mua hàng.",
    }),
  },
  {
    topic: "Từ vựng",
    diff: "MEDIUM",
    build: ({ dept, comp, month }) => ({
      prompt: `Our ${dept} team at ${comp} is seeking a _______ coordinator fluent in both English and Vietnamese for ${month}.`,
      correct: "bilingual",
      d: ["brief", "brittle", "blank"],
      exp: "'bilingual' = thông thạo hai ngôn ngữ (song ngữ).",
    }),
  },
  // Participle & Clause Reduction
  {
    topic: "Ngữ pháp",
    diff: "HARD",
    build: ({ comp, day, product }) => ({
      prompt: `Orders _______ on ${day} for ${product} will be prioritized by ${comp}'s fulfillment center.`,
      correct: "placed",
      d: ["placing", "place", "placement"],
      exp: "Rút gọn mệnh đề quan hệ bị động: 'Orders (which are) placed on...' -> 'placed'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "HARD",
    build: ({ name, dept, comp }) => ({
      prompt: `Employees _______ to attend the ${dept} briefing at ${comp} should email ${name}.`,
      correct: "wishing",
      d: ["wished", "wish", "wishes"],
      exp: "Rút gọn mệnh đề quan hệ chủ động: 'Employees (who wish) to attend' -> 'wishing'.",
    }),
  },
  // Parallel & Correlative Conjunctions
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ comp, dept, product }) => ({
      prompt: `${comp} plans to upgrade both the ${dept} software _______ the warehouse ${product}.`,
      correct: "and",
      d: ["or", "nor", "but"],
      exp: "Cặp liên từ tương hỗ 'both A and B'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "MEDIUM",
    build: ({ name, city, day }) => ({
      prompt: `Either ${name} _______ the ${city} branch deputy will sign the delivery form on ${day}.`,
      correct: "or",
      d: ["and", "nor", "so"],
      exp: "Cặp liên từ tương hỗ 'either A or B'.",
    }),
  },
  {
    topic: "Ngữ pháp",
    diff: "HARD",
    build: ({ comp, month, product }) => ({
      prompt: `Not only did ${comp} cut lead times in ${month}, _______ it also improved packaging for ${product}.`,
      correct: "but",
      d: ["and", "or", "yet"],
      exp: "Cấu trúc 'Not only ..., but ... also ...'.",
    }),
  },
];

// Clean fix for pronoun template + preposition template so 100% grammatically flawless!
PART5_TEMPLATES[17] = {
  topic: "Ngữ pháp",
  diff: "MEDIUM",
  build: ({ dept, comp }) => ({
    prompt: `The lead engineer at ${comp} built the automated ${dept} dashboard entirely by _______ last quarter.`,
    correct: "himself",
    d: ["him", "his", "he"],
    exp: "Cụm 'by + đại từ phản thân' = tự mình thực hiện ('by himself').",
  }),
};
PART5_TEMPLATES[22] = {
  topic: "Ngữ pháp",
  diff: "EASY",
  build: ({ comp, city, month }) => ({
    prompt: `Ticket holders can exchange passes for an earlier ${city} trip at ${comp} _______ paying a fee before ${month} 10.`,
    correct: "without",
    d: ["beyond", "across", "among"],
    exp: "Giới từ 'without + V-ing' = mà không phải trả phí.",
  }),
};

function generatePart5Extra(count: number, existingPrompts: Set<string>): SingleRow[] {
  const rows: SingleRow[] = [];
  let guard = 0;
  while (rows.length < count && guard++ < count * 40) {
    const tpl = PART5_TEMPLATES[guard % PART5_TEMPLATES.length];
    const res = tpl.build({
      name: pick(NAMES),
      comp: pick(COMPANIES),
      dept: pick(DEPTS),
      city: pick(CITIES),
      month: pick(MONTHS),
      day: pick(DAYS),
      time: pick(TIMES),
      product: pick(PRODUCTS),
      n: guard,
    });
    if (existingPrompts.has(res.prompt)) continue;
    const distinct = new Set([res.correct, ...res.d].map((x) => x.toLowerCase()));
    if (distinct.size !== 4) continue;
    existingPrompts.add(res.prompt);
    const shuffled = shuffleOptions(res.correct, res.d);
    rows.push({
      id: crypto.randomUUID(),
      part: 5,
      topic: tpl.topic,
      difficulty: tpl.diff,
      status: "APPROVED",
      prompt: res.prompt,
      ...shuffled,
      explanation: res.exp,
    });
  }
  return rows;
}

// ============================================================================
// PART 6 EXPANSION — 8 ĐA DẠNG THỂ LOẠI (MỖI ĐOẠN 4 CÂU)
// ============================================================================
function generatePart6Extra(groupCount: number, startIdx: number): { groups: GroupRow[]; questions: ChildRow[] } {
  const groups: GroupRow[] = [];
  const questions: ChildRow[] = [];

  for (let i = 0; i < groupCount; i++) {
    const idx = startIdx + i;
    const comp = COMPANIES[idx % COMPANIES.length];
    const partner = COMPANIES[(idx + 9) % COMPANIES.length];
    const city = CITIES[(idx * 3) % CITIES.length];
    const dept = DEPTS[(idx * 5) % DEPTS.length];
    const month = MONTHS[idx % MONTHS.length];
    const nextMonth = MONTHS[(idx + 1) % MONTHS.length];
    const day = DAYS[idx % DAYS.length];
    const time = TIMES[idx % TIMES.length];
    const name = NAMES[idx % NAMES.length];
    const product = PRODUCTS[idx % PRODUCTS.length];
    const pct = 10 + (idx % 4) * 5;
    const diff: Difficulty = idx % 3 === 0 ? "EASY" : idx % 3 === 1 ? "MEDIUM" : "HARD";
    const genre = idx % 8;

    let title = "";
    let topic = "Văn phòng & Công sở";
    let passage = "";
    let qs: Array<{ prompt: string; correct: string; d: [string, string, string]; exp: string }> = [];

    if (genre === 0) {
      title = `Thư thông báo ra mắt sản phẩm — ${comp} #${idx + 1}`;
      topic = "Marketing & Bán hàng";
      passage = `Subject: Introducing Our New Line of ${product}

Dear Valued Client,

${comp} is proud to unveil an upgraded line of ${product} designed for modern offices in ${city}. Each unit has been [1] _______ tested to guarantee quiet operation and extended durability.

Orders confirmed in ${month} qualify for a ${pct}% introductory discount. [2] _______ Bulk buyers may also request customized packaging free of charge.

To view specifications or schedule a live demo on ${day}, please visit our website [3] _______ contact ${name} in ${dept}.

Thank you for your continued [4] _______.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "extensively", d: ["extensive", "extension", "extend"], exp: "Trước quá khứ phân từ 'tested' cần trạng từ 'extensively' (rộng rãi, kỹ lưỡng)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [2].", correct: `This promotional rate expires automatically on the last day of ${month}.`, d: ["Parking gates close promptly at midnight.", "Lunch vouchers are distributed at reception.", "Raincoats are stored near the loading dock."], exp: "Câu nói rõ hạn khuyến mãi nối tiếp hợp lý với câu giảm giá giới thiệu." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [3].", correct: "or", d: ["despite", "unless", "whereas"], exp: "Liên từ 'or' nối hai lựa chọn tương đương (xem web hoặc liên hệ)." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "support", d: ["supporting", "supported", "supportively"], exp: "Sau tính từ sở hữu 'your' và tính từ 'continued' cần danh từ 'support'." },
      ];
    } else if (genre === 1) {
      title = `Biên bản thay đổi quy trình thanh toán — ${comp} #${idx + 1}`;
      topic = "Tài chính & Kế toán";
      passage = `MEMO — Revised Vendor Payment Cycle
To: ${dept} Team (${city})
From: ${name}, Finance Director at ${comp}
Date: ${month} ${(idx % 20) + 1}

Beginning ${nextMonth} 1, ${comp} will transition to a biweekly digital invoicing schedule with partners such as ${partner}. All invoices must be [1] _______ through the online accounting portal rather than submitted on paper.

This change will eliminate manual data entry and speed up [2] _______. [3] _______

If you encounter technical difficulties while uploading PDF bills, please contact IT Support [4] _______ ${day} at ${time}.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "uploaded", d: ["upload", "uploading", "uploader"], exp: "Cấu trúc bị động 'must be + V3' -> 'uploaded'." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "reimbursement", d: ["reimburse", "reimbursable", "reimbursing"], exp: "Sau cụm động từ 'speed up' cần danh từ 'reimbursement' (việc thanh toán/hoàn trả)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "Paper checks will still be mailed only when legally required.", d: ["The rooftop garden welcomes visitors every Friday.", "Uniform shirts should be washed in cold water.", "Concert seating begins forty minutes early."], exp: "Câu nói về ngoại lệ séc giấy khớp mạch chuyển sang thanh toán số." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "by", d: ["during", "although", "while"], exp: "Giới từ 'by' chỉ hạn chót liên hệ trước một thời điểm cụ thể." },
      ];
    } else if (genre === 2) {
      title = `Thông báo tuyển dụng nội bộ — ${comp} #${idx + 1}`;
      topic = "Nhân sự & Tuyển dụng";
      passage = `INTERNAL JOB POSTING: Senior ${dept} Specialist

${comp} is seeking a motivated professional to join our rapidly expanding branch in ${city}. The successful candidate will lead quarterly planning and collaborate [1] _______ with international teams.

Applicants should possess at least three years of [2] _______ experience and strong presentation skills. [3] _______

Interested employees should send a résumé and brief cover letter to ${name} before ${nextMonth} 12. All internal applications will be kept strictly [4] _______.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "closely", d: ["close", "closeness", "closing"], exp: "Cần trạng từ 'closely' bổ nghĩa cho động từ 'collaborate'." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "relevant", d: ["relevantly", "relevance", "relieve"], exp: "Trước danh từ 'experience' cần tính từ 'relevant' (kinh nghiệm liên quan)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: `Fluency in a second language is considered a valuable advantage in ${city}.`, d: ["The warehouse elevator is undergoing inspections.", "Seasonal discounts end next Thursday evening.", "Kitchen appliances carry a one-year guarantee."], exp: "Nêu thêm ưu thế ứng tuyển phù hợp tin tuyển dụng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "confidential", d: ["confidentiality", "confidentially", "confide"], exp: "Cấu trúc 'keep something + adj' -> 'confidential' (bảo mật)." },
      ];
    } else if (genre === 3) {
      title = `Email xác nhận đặt phòng hội nghị — ${comp} #${idx + 1}`;
      topic = "Du lịch & Khách sạn";
      passage = `Subject: Conference Venue Confirmation — ${city}

Dear ${name},

Thank you for booking the Harbor Ballroom for ${comp}'s upcoming ${dept} retreat on ${day} in ${month}. We have reserved seating for ${60 + (idx % 5) * 15} participants along with two wireless microphones and a projector.

Setup will be completed by ${time}, giving your team plenty of time to [1] _______ presentation slides. [2] _______

Please inform our events desk at least 48 hours ahead if you need any [3] _______ meal options such as vegetarian or gluten-free trays.

We look forward to [4] _______ a productive event with you.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "test", d: ["testing", "tested", "tests"], exp: "Sau 'time to' dùng động từ nguyên mẫu 'test'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [2].", correct: "A dedicated technician will remain on call outside the ballroom all morning.", d: ["Library overdue fines increase after two weeks.", "Winter coats are discounted by half this week.", "Bicycle racks were installed beside Gate 4."], exp: "Hỗ trợ kỹ thuật hội nghị liền mạch với câu chuẩn bị slide." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [3].", correct: "dietary", d: ["diet", "dieting", "dietitian"], exp: "Cụm từ cố định 'dietary meal options' / nhu cầu ăn kiêng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "hosting", d: ["host", "hosted", "to host"], exp: "Cấu trúc 'look forward to + V-ing' -> 'hosting'." },
      ];
    } else if (genre === 4) {
      title = `Thông báo kiểm tra chất lượng lô hàng — ${partner} #${idx + 1}`;
      topic = "Kỹ thuật & Sản xuất";
      passage = `QUALITY BULLETIN — Batch #QB-${300 + idx}

To: Assembly Supervisors (${city})
From: ${dept} Team, ${comp}

Routine inspection of ${product} supplied by ${partner} revealed minor alignment issues in roughly 2% of units. While the defect does not affect safety, we have [1] _______ halted outbound packing to prevent customer returns.

Inspectors will check the remaining crates on ${day} starting at ${time}. [2] _______

Supervisors should keep detailed count logs and report [3] _______ discrepancies directly to ${name} before shipments resume in ${nextMonth}. [4] _______`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "temporarily", d: ["temporary", "temporariness", "temp"], exp: "Cần trạng từ 'temporarily' (tạm thời) bổ nghĩa cho động từ 'halted'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [2].", correct: "Any defective items will be set aside and replaced by the supplier within 72 hours.", d: ["Guest Wi-Fi credentials rotate every Tuesday.", "Airline baggage limits depend on cabin class.", "New interns receive meal cards on day one."], exp: "Quy trình tách và đổi sản phẩm lỗi khớp hoàn toàn với bản tin chất lượng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [3].", correct: "any", d: ["much", "little", "every"], exp: "'any' đứng trước danh từ số nhiều 'discrepancies' (bất kỳ sai lệch nào)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [4].", correct: "Your careful attention ensures our brand reputation remains strong.", d: ["Summer concerts take place by the lakeside stage.", "Please water the reception plants twice weekly.", "Taxi vouchers must include the driver's stamp."], exp: "Câu kết động viên kiểm tra kỹ đúng văn phong thông báo nội bộ." },
      ];
    } else if (genre === 5) {
      title = `Thư phản hồi khiếu nại giao hàng — ${comp} #${idx + 1}`;
      topic = "Mua sắm & Đặt hàng";
      passage = `Subject: Follow-Up on Delayed Shipment #SH-${500 + idx}

Dear Customer,

We sincerely apologize for the delay in delivering your ${product} to ${city}. Severe coastal storms disrupted regional freight routes in ${month}, causing an [1] _______ backlog at our main terminal.

Your parcel has now cleared customs and is scheduled to arrive on ${day} before ${time}. [2] _______

As a gesture of goodwill, we have applied a ${pct}% credit to your account for future purchases. Simply enter code SAVE${pct} when placing your next [3] _______.

Please let ${name} know if you require [4] _______ assistance.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "unexpected", d: ["unexpectedly", "expect", "expectation"], exp: "Trước danh từ 'backlog' cần tính từ 'unexpected' (bất ngờ)." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [2].", correct: "A live tracking link has been sent to your registered phone number.", d: ["Conference handouts are printed on recycled stock.", "Staff parking shifts to the east lot in June.", "Membership renewals are billed automatically."], exp: "Gửi link theo dõi đơn hàng khớp ngữ cảnh vận chuyển." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [3].", correct: "order", d: ["ordering", "ordered", "orderly"], exp: "Sau 'your next' cần danh từ 'order' (đơn hàng tiếp theo)." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "further", d: ["far", "furthest", "farthermost"], exp: "Cụm quen thuộc 'further assistance' = hỗ trợ thêm." },
      ];
    } else if (genre === 6) {
      title = `Thông báo tiết kiệm năng lượng văn phòng — ${comp} #${idx + 1}`;
      topic = "Văn phòng & Công sở";
      passage = `Notice: Green Office Initiative (${city})

Beginning in ${month}, ${comp} aims to lower electricity consumption by ${pct}% across all ${dept} floors. Employees are encouraged to switch off desk monitors and lighting [1] _______ leaving for the evening.

Smart thermostats have also been installed to regulate indoor temperatures [2] _______ during peak afternoon hours. [3] _______

Together, these simple habits will reduce both operating costs and our company's [4] _______ footprint.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "before", d: ["despite", "between", "unless"], exp: "'before + V-ing' = trước khi rời văn phòng." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "automatically", d: ["automatic", "automate", "automation"], exp: "Bổ nghĩa cho động từ 'regulate' cần trạng từ 'automatically'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "Quarterly savings reports will be posted on the staff intranet.", d: ["Passport photos require a plain white background.", "Bakery shelves are restocked every morning at six.", "Train tickets must be validated before boarding."], exp: "Công bố báo cáo tiết kiệm định kỳ nối mạch chiến dịch năng lượng xanh." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "carbon", d: ["carpet", "carton", "career"], exp: "Cụm danh từ cố định 'carbon footprint' = dấu chân carbon." },
      ];
    } else {
      title = `Bản tin hợp tác đối tác — ${comp} & ${partner} #${idx + 1}`;
      topic = "Họp & Lịch trình";
      passage = `PRESS RELEASE: ${comp} Partners with ${partner}

${city} — ${comp} announced a multi-year partnership with ${partner} on ${day} to expand access to ${product} across Southeast Asia. Combining ${comp}'s retail reach with ${partner}'s supply network will help deliver orders faster and more [1] _______.

"We are thrilled to work alongside such a [2] _______ partner," said ${name}, Chief Operations Officer. [3] _______

Joint pilot stores are expected to open in ${nextMonth}, creating more than ${40 + (idx % 6) * 10} new local [4] _______.`;
      qs = [
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [1].", correct: "reliably", d: ["reliable", "reliability", "rely"], exp: "Song song với trạng từ 'faster' cần trạng từ 'reliably' (đáng tin cậy hơn)." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [2].", correct: "dependable", d: ["depend", "dependently", "dependence"], exp: "Trước danh từ 'partner' cần tính từ 'dependable'." },
        { prompt: "Chọn câu hoàn chỉnh phù hợp nhất cho chỗ trống [3].", correct: "The agreement also includes shared training hubs for regional store managers.", d: ["Swimming pools close whenever thunder is heard.", "Road tolls double on national holiday weekends.", "Library books can be renewed online twice."], exp: "Chi tiết đào tạo chung khớp trực tiếp thông cáo báo chí hợp tác." },
        { prompt: "Chọn đáp án phù hợp nhất cho chỗ trống [4].", correct: "positions", d: ["positioning", "positional", "positively"], exp: "Cần danh từ số nhiều 'positions' = vị trí việc làm mới." },
      ];
    }

    const groupId = crypto.randomUUID();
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
    qs.forEach((q, qIdx) => {
      const shuffled = shuffleOptions(q.correct, q.d);
      questions.push({
        id: crypto.randomUUID(),
        groupId,
        orderInGroup: qIdx + 1,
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
// PART 7 EXPANSION — ĐA DẠNG 2, 3 VÀ 4 CÂU/ĐOẠN (GỒM ĐOẠN ĐƠN & ĐOẠN ĐÔI)
// ============================================================================
function generatePart7Extra(targetNewQuestions: number, startIdx: number): { groups: GroupRow[]; questions: ChildRow[] } {
  const groups: GroupRow[] = [];
  const questions: ChildRow[] = [];

  const pushGroup = (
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
    qs.forEach((q, qIdx) => {
      const shuffled = shuffleOptions(q.correct, q.d);
      questions.push({
        id: crypto.randomUUID(),
        groupId,
        orderInGroup: qIdx + 1,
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

  // Tính số nhóm 2, 3, 4 câu sao cho TỔNG đúng bằng targetNewQuestions
  let remaining = targetNewQuestions;
  let counter = startIdx;

  const size4Count = Math.floor((remaining * 0.43) / 4);
  remaining -= size4Count * 4;
  const size3Count = Math.floor((remaining * 0.62) / 3);
  remaining -= size3Count * 3;
  // Đảm bảo phần còn lại chia hết cho 2
  let adjusted3 = size3Count;
  if (remaining % 2 !== 0 && adjusted3 > 0) {
    adjusted3 -= 1;
    remaining += 3;
  }
  const size2Count = Math.floor(remaining / 2);

  // A) Đoạn ngắn × 2 câu (Thông báo khuyến mãi / Coupon / Thẻ thành viên / SMS)
  for (let i = 0; i < size2Count; i++) {
    const idx = counter++;
    const comp = COMPANIES[idx % COMPANIES.length];
    const city = CITIES[(idx * 2) % CITIES.length];
    const month = MONTHS[idx % MONTHS.length];
    const product = PRODUCTS[idx % PRODUCTS.length];
    const pct = 15 + (idx % 4) * 5;
    const minSpend = 100 + (idx % 5) * 50;
    const code = `BIZ${pct}-${idx}`;
    const passage = `${comp} — Seasonal Appreciation Coupon (${city})

Enjoy ${pct}% OFF your next online order of ${product} totaling $${minSpend} or more.
Enter promo code ${code} at checkout before the end of ${month}.
Valid once per business account; cannot be combined with wholesale pricing or clearance offers.`;

    pushGroup(
      `Mã ưu đãi khách hàng — ${comp} #${idx + 1}`,
      "Marketing & Bán hàng",
      idx % 2 === 0 ? "EASY" : "MEDIUM",
      passage,
      null,
      [
        {
          prompt: `What is required to receive the ${pct}% discount?`,
          correct: `Spending at least $${minSpend} on ${product}`,
          d: ["Visiting a physical store in person", "Joining a paid annual membership", "Purchasing clearance inventory"],
          exp: `Phiếu ghi rõ áp dụng cho đơn ${product} từ $${minSpend} trở lên.`,
        },
        {
          prompt: "Which restriction applies to the coupon?",
          correct: "It cannot be combined with wholesale pricing",
          d: ["It is valid only on weekends", "It requires international shipping", "It can be reused five times"],
          exp: "Điều khoản nêu rõ không dùng chung với giá sỉ ('wholesale pricing') hay hàng thanh lý.",
        },
      ]
    );
  }

  // B) Đoạn đơn × 3 câu (Bài báo kinh doanh / Thông báo HR / Email hướng dẫn)
  for (let i = 0; i < adjusted3; i++) {
    const idx = counter++;
    const comp = COMPANIES[idx % COMPANIES.length];
    const city = CITIES[(idx * 3) % CITIES.length];
    const dept = DEPTS[idx % DEPTS.length];
    const month = MONTHS[idx % MONTHS.length];
    const day = DAYS[idx % DAYS.length];
    const name = NAMES[idx % NAMES.length];
    const branches = 3 + (idx % 6);
    const diff: Difficulty = idx % 3 === 0 ? "EASY" : idx % 3 === 1 ? "MEDIUM" : "HARD";

    if (i % 2 === 0) {
      const passage = `BUSINESS BRIEF: ${comp} Expands Regional Footprint

By ${name} — Metro Economic Review

Following two consecutive years of profit growth, ${comp} announced plans in ${month} to open ${branches} new service centers near ${city}. Each facility will include a customer demonstration area upstairs and a ${dept} hub on the main floor.

Company executives noted that the expansion cuts average delivery wait times by nearly 40 percent and offers free monthly workshops for local startups starting ${day}.`;
      pushGroup(
        `Bài báo mở rộng chi nhánh — ${comp} #${idx + 1}`,
        "Marketing & Bán hàng",
        diff,
        passage,
        null,
        [
          {
            prompt: `How many new service centers does ${comp} plan to open?`,
            correct: `${branches}`,
            d: [`${branches + 2}`, `${branches + 4}`, "Twelve"],
            exp: `Bài báo cho biết công ty mở ${branches} trung tâm dịch vụ mới gần ${city}.`,
          },
          {
            prompt: "What main benefit of the expansion do executives emphasize?",
            correct: "Much shorter average delivery wait times",
            d: ["Lower overseas tax rates", "Elimination of customer support", "Closing the main headquarters"],
            exp: "Thời gian chờ giao hàng trung bình giảm gần 40%.",
          },
          {
            prompt: "Who can join the free monthly workshops?",
            correct: "Local startups",
            d: ["Retired factory workers", "Airline pilots", "Only company shareholders"],
            exp: "Các buổi workshop miễn phí hàng tháng dành cho startup địa phương.",
          },
        ]
      );
    } else {
      const fee = 25 + (idx % 4) * 10;
      const passage = `EMPLOYEE BENEFIT UPDATE — ${comp} (${city})

Effective ${month} 1, ${comp} is upgrading its wellness stipend program for all full-time staff in ${dept} and other divisions. Employees may claim up to $${fee * 10} per year toward gym memberships, yoga classes, or ergonomic desk accessories.

To request reimbursement, upload your itemized receipt to the HR portal within 30 days of purchase. Questions should be directed to ${name} during office hours on ${day}.`;
      pushGroup(
        `Chính sách phúc lợi nhân viên — ${comp} #${idx + 1}`,
        "Nhân sự & Tuyển dụng",
        diff,
        passage,
        null,
        [
          {
            prompt: "What is the maximum annual wellness stipend per employee?",
            correct: `$${fee * 10}`,
            d: [`$${fee * 5}`, `$${fee * 2}`, "$30"],
            exp: `Nhân viên toàn thời gian có thể nhận tối đa $${fee * 10} mỗi năm.`,
          },
          {
            prompt: "How must employees submit reimbursement claims?",
            correct: "By uploading an itemized receipt to the HR portal",
            d: ["By mailing cash to headquarters", "By leaving paper forms at the café", "By calling security on weekends"],
            exp: "Cần tải hóa đơn chi tiết lên cổng thông tin nhân sự (HR portal).",
          },
          {
            prompt: "Within how many days of purchase must claims be filed?",
            correct: "30 days",
            d: ["7 days", "14 days", "90 days"],
            exp: "Hạn nộp chứng từ là trong vòng 30 ngày kể từ ngày mua.",
          },
        ]
      );
    }
  }

  // C) Đoạn đôi × 4 câu (Double Passage: Khiếu nại/Đổi trả & Phản hồi, Hội thảo & Đổi phòng)
  for (let i = 0; i < size4Count; i++) {
    const idx = counter++;
    const comp = COMPANIES[idx % COMPANIES.length];
    const client = COMPANIES[(idx + 4) % COMPANIES.length];
    const city = CITIES[(idx * 5) % CITIES.length];
    const month = MONTHS[idx % MONTHS.length];
    const name1 = NAMES[idx % NAMES.length];
    const name2 = NAMES[(idx + 6) % NAMES.length];
    const product = PRODUCTS[idx % PRODUCTS.length];
    const ticketNo = `TK-${4000 + idx}`;
    const refundAmt = 180 + (idx % 10) * 35;
    const altAmt = refundAmt + 45;
    const returnDay = `${month} 14`;
    const arriveDay = `${month} 17`;
    const p1 = `EMAIL 1 — Support Request #${ticketNo}
From: ${name1} (${client})
To: support@${comp.toLowerCase().replace(/\s+/g, "")}.example
Subject: Damaged Items in Delivery

Hello,
We received our shipment of ${product} in ${city} yesterday, but two boxes had cracked outer covers worth $${refundAmt} total. Could we arrange a replacement shipment or a refund to our corporate card?
Please let us know before ${returnDay}.
Thanks,
${name1}`;

    const p2 = `EMAIL 2 — Re: Support Request #${ticketNo}
From: ${name2} (${comp} Customer Success)
To: ${name1} (${client})
Subject: Replacement Confirmed for #${ticketNo}

Dear ${name1},
I am sorry for the transit damage! We have shipped two replacement boxes of ${product} (valued at $${altAmt} including express courier coverage) at zero extra charge. They will arrive in ${city} on ${arriveDay}.
You do not need to mail back the damaged items. Additionally, a $${refundAmt} invoice adjustment note has been queued if you prefer store credit on your next order—just reply within 5 days to confirm.
Best regards,
${name2}`;

    pushGroup(
      `Đoạn đôi: Hỗ trợ đổi trả hàng #${ticketNo}`,
      "Tài chính & Kế toán",
      idx % 3 === 0 ? "MEDIUM" : "HARD",
      p1,
      p2,
      [
        {
          prompt: `Why did ${name1} contact ${comp}?`,
          correct: `Two boxes of ${product} arrived damaged`,
          d: ["The entire shipment was delivered to the wrong country", "The invoice lacked a tax identification number", "A discount coupon failed online"],
          exp: `Email 1 báo 2 thùng ${product} bị nứt vỏ ngoài khi giao đến ${city}.`,
        },
        {
          prompt: `What is the value of the damaged goods reported in Email 1?`,
          correct: `$${refundAmt}`,
          d: [`$${altAmt}`, "$45", "$5"],
          exp: `Giá trị 2 thùng bị hư hại là $${refundAmt}.`,
        },
        {
          prompt: "What does Email 2 say about the damaged boxes?",
          correct: `${client} does not need to send them back`,
          d: ["They must be dropped off at customs within 24 hours", "A pickup driver will arrive on Sunday night", "Return postage must be paid by the buyer"],
          exp: `Email 2 ghi rõ không cần gửi trả hàng hỏng ('do not need to mail back').`,
        },
        {
          prompt: `When are the replacement ${product} scheduled to arrive?`,
          correct: arriveDay,
          d: [returnDay, `${month} 28`, "Two months later"],
          exp: `Hàng thay thế sẽ giao tới ${city} vào ngày ${arriveDay}.`,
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
  const counts = await prisma.question.groupBy({
    by: ["part"],
    where: { part: { in: [5, 6, 7] } },
    _count: { _all: true },
  });
  const countMap = new Map<number, number>([[5, 0], [6, 0], [7, 0]]);
  for (const c of counts) countMap.set(c.part, c._count._all);

  const curP5 = countMap.get(5) ?? 0;
  const curP6 = countMap.get(6) ?? 0;
  const curP7 = countMap.get(7) ?? 0;
  console.log("Hiện có trên DB:", { P5: curP5, P6: curP6, P7: curP7, Tong: curP5 + curP6 + curP7 });

  const needP5 = Math.max(0, TARGET_P5 - curP5);
  const needP6Groups = Math.max(0, Math.ceil((TARGET_P6 - curP6) / 4));
  const needP7Questions = Math.max(0, TARGET_P7 - curP7);

  if (needP5 === 0 && needP6Groups === 0 && needP7Questions === 0) {
    console.log("Thư viện Reading đã đạt >= 5.000 câu. Bỏ qua để tránh nhân đôi.");
    return;
  }

  const t0 = Date.now();

  if (needP5 > 0) {
    const existingP5 = await prisma.question.findMany({
      where: { part: 5 },
      select: { prompt: true },
    });
    const usedPrompts = new Set(existingP5.map((q) => q.prompt));
    const p5Rows = generatePart5Extra(needP5, usedPrompts);
    console.log(`Đang nạp thêm ${p5Rows.length} câu Part 5...`);
    await chunkInsert(p5Rows, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  if (needP6Groups > 0) {
    const existingP6Groups = await prisma.questionGroup.count({ where: { part: 6 } });
    const p6 = generatePart6Extra(needP6Groups, existingP6Groups);
    console.log(`Đang nạp thêm ${p6.groups.length} đoạn Part 6 (${p6.questions.length} câu)...`);
    await chunkInsert(p6.groups, 120, async (chunk) => {
      await prisma.questionGroup.createMany({ data: chunk });
    });
    await chunkInsert(p6.questions, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  if (needP7Questions > 0) {
    const existingP7Groups = await prisma.questionGroup.count({ where: { part: 7 } });
    const p7 = generatePart7Extra(needP7Questions, existingP7Groups);
    console.log(`Đang nạp thêm ${p7.groups.length} đoạn Part 7 (${p7.questions.length} câu)...`);
    await chunkInsert(p7.groups, 120, async (chunk) => {
      await prisma.questionGroup.createMany({ data: chunk });
    });
    await chunkInsert(p7.questions, 250, async (chunk) => {
      await prisma.question.createMany({ data: chunk });
    });
  }

  // Thống kê cuối cùng + kiểm tra phân bố đáp án A/B/C/D
  const finalCounts = await prisma.question.groupBy({
    by: ["part"],
    where: { part: { in: [5, 6, 7] }, status: "APPROVED" },
    _count: { _all: true },
    orderBy: { part: "asc" },
  });
  const answerDist = await prisma.question.groupBy({
    by: ["correctOption"],
    where: { part: { in: [5, 6, 7] }, status: "APPROVED" },
    _count: { _all: true },
    orderBy: { correctOption: "asc" },
  });

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\nHoàn tất trong ${elapsed}s! Thống kê Reading đã duyệt:`);
  let total = 0;
  for (const c of finalCounts) {
    console.log(`  - Part ${c.part}: ${c._count._all} câu`);
    total += c._count._all;
  }
  console.log(`TỔNG READING ĐÃ DUYỆT: ${total} câu!`);
  console.log(
    "Phân bố đáp án đúng:",
    answerDist.map((a) => `${a.correctOption}: ${a._count._all}`).join(" · ")
  );
}

main()
  .catch((err) => {
    console.error("Lỗi mở rộng 5000 câu:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
