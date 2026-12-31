import "dotenv/config";
import { PrismaClient, type Difficulty, type QuestionStatus } from "@prisma/client";

const prisma = new PrismaClient();

type SingleSeed = {
  part: 1 | 2 | 5;
  topic: string;
  difficulty: Difficulty;
  status: QuestionStatus;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD?: string | null;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  audioPath?: string | null;
  imagePath?: string | null;
  audioScript?: string | null;
};

type GroupSeed = {
  part: 3 | 4 | 6 | 7;
  title: string;
  topic: string;
  difficulty: Difficulty;
  status: QuestionStatus;
  audioPath?: string | null;
  imagePath?: string | null;
  passage?: string | null;
  passage2?: string | null;
  passage3?: string | null;
  audioScript?: string | null;
  questions: {
    prompt: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: "A" | "B" | "C" | "D";
    explanation: string;
  }[];
};

const SINGLE_SEEDS: SingleSeed[] = [
  // ===================== PART 1 (6 câu) =====================
  {
    part: 1,
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "A technician is inspecting a printer tray.",
    optionB: "Some chairs are stacked against a window.",
    optionC: "A manager is closing a metal filing cabinet.",
    optionD: "Two employees are carrying cardboard boxes.",
    correctOption: "A",
    explanation: "Trong tranh mẫu, kỹ thuật viên đang kiểm tra khay giấy của máy in văn phòng.",
    imagePath: "placeholder:image:Part 1 - Technician inspecting office printer",
    audioPath: "placeholder:audio:p1-01-printer",
    audioScript:
      "(A) A technician is inspecting a printer tray. (B) Some chairs are stacked against a window. (C) A manager is closing a metal filing cabinet. (D) Two employees are carrying cardboard boxes.",
  },
  {
    part: 1,
    topic: "Họp & Lịch trình",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "Several colleagues are seated around an oval table.",
    optionB: "A presenter is erasing notes from a glass board.",
    optionC: "A coffee pot is being poured into paper cups.",
    optionD: "Laptops have been packed into backpacks.",
    correctOption: "A",
    explanation: "Các đồng nghiệp đang ngồi quanh bàn họp hình bầu dục.",
    imagePath: "placeholder:image:Part 1 - Colleagues around meeting table",
    audioPath: "placeholder:audio:p1-02-meeting",
    audioScript:
      "(A) Several colleagues are seated around an oval table. (B) A presenter is erasing notes from a glass board. (C) A coffee pot is being poured into paper cups. (D) Laptops have been packed into backpacks.",
  },
  {
    part: 1,
    topic: "Du lịch & Khách sạn",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "A traveler is waiting by a boarding gate.",
    optionB: "A clerk is handing a receipt to a guest.",
    optionC: "Suitcases are being loaded onto a shuttle bus.",
    optionD: "Plants are arranged along a hotel balcony.",
    correctOption: "B",
    explanation: "Nhân viên lễ tân đang đưa hóa đơn cho khách.",
    imagePath: "placeholder:image:Part 1 - Hotel clerk handing receipt",
    audioPath: "placeholder:audio:p1-03-hotel",
    audioScript:
      "(A) A traveler is waiting by a boarding gate. (B) A clerk is handing a receipt to a guest. (C) Suitcases are being loaded onto a shuttle bus. (D) Plants are arranged along a hotel balcony.",
  },
  {
    part: 1,
    topic: "Kỹ thuật & Sản xuất",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "Workers are painting a concrete wall.",
    optionB: "Protective helmets are hanging on a rack.",
    optionC: "A forklift is moving wooden pallets across a warehouse.",
    optionD: "Tools have been scattered on the floor.",
    correctOption: "C",
    explanation: "Xe nâng đang vận chuyển các pallet gỗ trong nhà kho.",
    imagePath: "placeholder:image:Part 1 - Forklift moving wooden pallets",
    audioPath: "placeholder:audio:p1-04-warehouse",
    audioScript:
      "(A) Workers are painting a concrete wall. (B) Protective helmets are hanging on a rack. (C) A forklift is moving wooden pallets across a warehouse. (D) Tools have been scattered on the floor.",
  },
  {
    part: 1,
    topic: "Mua sắm & Đặt hàng",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "Baskets of fruit are displayed on tilted shelves.",
    optionB: "A cashier is sweeping near the entrance.",
    optionC: "Customers are lining up outside a bakery.",
    optionD: "Signboards are being removed from a storefront.",
    correctOption: "A",
    explanation: "Các giỏ trái cây được bày trên kệ nghiêng trong cửa hàng.",
    imagePath: "placeholder:image:Part 1 - Fruit baskets on shelves",
    audioPath: "placeholder:audio:p1-05-market",
    audioScript:
      "(A) Baskets of fruit are displayed on tilted shelves. (B) A cashier is sweeping near the entrance. (C) Customers are lining up outside a bakery. (D) Signboards are being removed from a storefront.",
  },
  {
    part: 1,
    topic: "Văn phòng & Công sở",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Listen to the four statements and choose the one that best describes the picture.",
    optionA: "Documents are spread across a sunlit counter.",
    optionB: "A receptionist is adjusting a desk lamp.",
    optionC: "A hallway is being mopped by a custodian.",
    optionD: "Binders are stored on a high bookshelf.",
    correctOption: "D",
    explanation: "Các tập hồ sơ (binders) đang được xếp trên kệ sách cao.",
    imagePath: "placeholder:image:Part 1 - Binders on bookshelf",
    audioPath: "placeholder:audio:p1-06-binders",
    audioScript:
      "(A) Documents are spread across a sunlit counter. (B) A receptionist is adjusting a desk lamp. (C) A hallway is being mopped by a custodian. (D) Binders are stored on a high bookshelf.",
  },

  // ===================== PART 2 (10 câu, 3 lựa chọn A-C) =====================
  {
    part: 2,
    topic: "Họp & Lịch trình",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "When does the supplier briefing start?",
    optionA: "Right after lunch at 1:30.",
    optionB: "In the main auditorium.",
    optionC: "Yes, the slides are printed.",
    correctOption: "A",
    explanation: "Câu hỏi 'When' hỏi thời điểm nên đáp án hợp lý là 'Right after lunch at 1:30.'",
    audioPath: "placeholder:audio:p2-01-when",
    audioScript: "When does the supplier briefing start? (A) Right after lunch at 1:30. (B) In the main auditorium. (C) Yes, the slides are printed.",
  },
  {
    part: 2,
    topic: "Nhân sự & Tuyển dụng",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Who approved the travel reimbursement form?",
    optionA: "By bank transfer on Friday.",
    optionB: "Ms. Tran from accounting.",
    optionC: "No, I took the subway.",
    correctOption: "B",
    explanation: "Câu hỏi 'Who' hỏi người phê duyệt nên đáp án đúng là B.",
    audioPath: "placeholder:audio:p2-02-who",
    audioScript: "Who approved the travel reimbursement form? (A) By bank transfer on Friday. (B) Ms. Tran from accounting. (C) No, I took the subway.",
  },
  {
    part: 2,
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Where did you leave the signed lease agreement?",
    optionA: "On the corner of your desk.",
    optionB: "For twelve months.",
    optionC: "I haven't checked my email yet.",
    correctOption: "A",
    explanation: "Câu hỏi 'Where' hỏi vị trí nên chọn A.",
    audioPath: "placeholder:audio:p2-03-where",
    audioScript: "Where did you leave the signed lease agreement? (A) On the corner of your desk. (B) For twelve months. (C) I haven't checked my email yet.",
  },
  {
    part: 2,
    topic: "Mua sắm & Đặt hàng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Could you double-check the shipping address for Order 482?",
    optionA: "It arrived damaged last week.",
    optionB: "Sure, I'll verify it right now.",
    optionC: "About forty kilograms.",
    correctOption: "B",
    explanation: "Lời nhờ 'Could you...' được phản hồi đồng ý tự nhiên bằng B.",
    audioPath: "placeholder:audio:p2-04-request",
    audioScript: "Could you double-check the shipping address for Order 482? (A) It arrived damaged last week. (B) Sure, I'll verify it right now. (C) About forty kilograms.",
  },
  {
    part: 2,
    topic: "Tài chính & Kế toán",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Why was the invoice sent twice?",
    optionA: "Three hundred dollars total.",
    optionB: "There was a glitch in the billing software.",
    optionC: "Next Tuesday morning.",
    correctOption: "B",
    explanation: "Câu hỏi 'Why' hỏi nguyên nhân nên chọn B (lỗi phần mềm xuất hóa đơn).",
    audioPath: "placeholder:audio:p2-05-why",
    audioScript: "Why was the invoice sent twice? (A) Three hundred dollars total. (B) There was a glitch in the billing software. (C) Next Tuesday morning.",
  },
  {
    part: 2,
    topic: "Du lịch & Khách sạn",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Would you prefer a window seat or an aisle seat?",
    optionA: "Either one is fine with me.",
    optionB: "The flight leaves from Gate 9.",
    optionC: "At the check-in kiosk.",
    correctOption: "A",
    explanation: "Câu hỏi lựa chọn 'A or B' được trả lời phù hợp bằng 'Either one is fine with me.'",
    audioPath: "placeholder:audio:p2-06-choice",
    audioScript: "Would you prefer a window seat or an aisle seat? (A) Either one is fine with me. (B) The flight leaves from Gate 9. (C) At the check-in kiosk.",
  },
  {
    part: 2,
    topic: "Kỹ thuật & Sản xuất",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "How long does the software update usually take?",
    optionA: "Around twenty minutes.",
    optionB: "The IT desk on floor two.",
    optionC: "Yes, it runs automatically.",
    correctOption: "A",
    explanation: "'How long' hỏi khoảng thời gian nên đáp án đúng là A.",
    audioPath: "placeholder:audio:p2-07-howlong",
    audioScript: "How long does the software update usually take? (A) Around twenty minutes. (B) The IT desk on floor two. (C) Yes, it runs automatically.",
  },
  {
    part: 2,
    topic: "Marketing & Bán hàng",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Didn't we already finalize the brochure layout?",
    optionA: "The print shop closed early.",
    optionB: "No, the client requested a color change.",
    optionC: "Two hundred copies per box.",
    correctOption: "B",
    explanation: "Câu hỏi phủ định hỏi xác nhận tiến độ -> B trả lời trực tiếp 'Chưa, khách yêu cầu đổi màu.'",
    audioPath: "placeholder:audio:p2-08-neg",
    audioScript: "Didn't we already finalize the brochure layout? (A) The print shop closed early. (B) No, the client requested a color change. (C) Two hundred copies per box.",
  },
  {
    part: 2,
    topic: "Họp & Lịch trình",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "The projector in Room C isn't turning on.",
    optionA: "Let me borrow the spare one from IT.",
    optionB: "Every Monday morning.",
    optionC: "Yes, the presentation was short.",
    correctOption: "A",
    explanation: "Trước một phát biểu nêu sự cố, đáp án A đưa ra giải pháp phù hợp nhất.",
    audioPath: "placeholder:audio:p2-09-stmt",
    audioScript: "The projector in Room C isn't turning on. (A) Let me borrow the spare one from IT. (B) Every Monday morning. (C) Yes, the presentation was short.",
  },
  {
    part: 2,
    topic: "Nhân sự & Tuyển dụng",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Have you scheduled the second interview with Mr. Choi?",
    optionA: "He worked in Busan before.",
    optionB: "His assistant hasn't replied yet.",
    optionC: "At the reception counter.",
    correctOption: "B",
    explanation: "Câu trả lời gián tiếp thực tế của Part 2: chưa đặt được lịch vì trợ lý chưa phản hồi.",
    audioPath: "placeholder:audio:p2-10-indirect",
    audioScript: "Have you scheduled the second interview with Mr. Choi? (A) He worked in Busan before. (B) His assistant hasn't replied yet. (C) At the reception counter.",
  },

  // ===================== PART 5 (12 câu) =====================
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "All quarterly expense reports must be submitted _______ Friday at 5:00 P.M.",
    optionA: "by",
    optionB: "since",
    optionC: "during",
    optionD: "among",
    correctOption: "A",
    explanation: "Giới từ 'by' chỉ hạn chót hoàn thành công việc trước hoặc chậm nhất vào thời điểm đó.",
    audioPath: null,
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Ms. Le reviewed the marketing proposal very _______ before sending it to the director.",
    optionA: "care",
    optionB: "careful",
    optionC: "carefully",
    optionD: "caring",
    correctOption: "C",
    explanation: "Cần một trạng từ ('carefully') để bổ nghĩa cho động từ 'reviewed'.",
  },
  {
    part: 5,
    topic: "Từ vựng",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "Customers who return unused merchandise within 30 days will receive a full _______.",
    optionA: "refund",
    optionB: "budget",
    optionC: "ticket",
    optionD: "margin",
    correctOption: "A",
    explanation: "'full refund' nghĩa là hoàn tiền toàn bộ.",
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "EASY",
    status: "APPROVED",
    prompt: "The new interns will begin _______ orientation session next Monday morning.",
    optionA: "they",
    optionB: "them",
    optionC: "their",
    optionD: "theirs",
    correctOption: "C",
    explanation: "Trước cụm danh từ 'orientation session' cần tính từ sở hữu 'their'.",
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "Because the warehouse roof is under repair, deliveries will be delayed _______ further notice.",
    optionA: "until",
    optionB: "unless",
    optionC: "although",
    optionD: "despite",
    correctOption: "A",
    explanation: "Cụm cố định 'until further notice' = cho đến khi có thông báo mới.",
  },
  {
    part: 5,
    topic: "Từ vựng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "The hotel offers a _______ shuttle service to and from the international airport.",
    optionA: "complimentary",
    optionB: "crowded",
    optionC: "temporary",
    optionD: "reluctant",
    correctOption: "A",
    explanation: "'complimentary' có nghĩa là miễn phí (dịch vụ kèm theo cho khách).",
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "_______ the severe storm warning, the regional trade fair remained open as planned.",
    optionA: "Even though",
    optionB: "In spite of",
    optionC: "Whereas",
    optionD: "Because of",
    correctOption: "B",
    explanation: "Sau chỗ trống là cụm danh từ 'the severe storm warning' và hai vế tương phản -> dùng 'In spite of'.",
  },
  {
    part: 5,
    topic: "Từ vựng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "To avoid scheduling conflicts, please _______ the shared calendar before booking the lab.",
    optionA: "consult",
    optionB: "resign",
    optionC: "deposit",
    optionD: "deliver",
    correctOption: "A",
    explanation: "'consult the shared calendar' = tra cứu/xem lịch dùng chung.",
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "MEDIUM",
    status: "APPROVED",
    prompt: "The engineering team expects _______ the prototype testing by the end of the quarter.",
    optionA: "complete",
    optionB: "completing",
    optionC: "to complete",
    optionD: "completed",
    correctOption: "C",
    explanation: "Cấu trúc 'expect to + V nguyên mẫu'.",
  },
  {
    part: 5,
    topic: "Từ vựng",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Replacing the outdated assembly line equipment should _______ improve factory output.",
    optionA: "substantially",
    optionB: "politely",
    optionC: "loosely",
    optionD: "rarely",
    correctOption: "A",
    explanation: "'substantially improve' = cải thiện đáng kể.",
  },
  {
    part: 5,
    topic: "Ngữ pháp",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Neither the regional sales director nor the account managers _______ informed of the price change.",
    optionA: "was",
    optionB: "were",
    optionC: "is",
    optionD: "has been",
    correctOption: "B",
    explanation: "Với 'Neither A nor B', động từ chia theo chủ ngữ gần nhất ('the account managers' số nhiều) -> 'were'.",
  },
  {
    part: 5,
    topic: "Từ vựng",
    difficulty: "HARD",
    status: "APPROVED",
    prompt: "Applicants must demonstrate _______ with cloud-based spreadsheet applications.",
    optionA: "proficiency",
    optionB: "permission",
    optionC: "donation",
    optionD: "residence",
    correctOption: "A",
    explanation: "'proficiency with/in something' = sự thành thạo trong kỹ năng nào đó.",
  },
];

const GROUP_SEEDS: GroupSeed[] = [
  // ===================== PART 3 (3 nhóm × 3 = 9 câu) =====================
  {
    part: 3,
    title: "Hội thoại đặt lại vé tàu công tác",
    topic: "Du lịch & Khách sạn",
    difficulty: "EASY",
    status: "APPROVED",
    audioPath: "placeholder:audio:p3-01-train",
    audioScript:
      "M: Hi, I need to move my train ticket from Thursday evening to Friday morning. My client meeting was pushed back.\nW: Let me check seat availability for Friday. We have an express departure at 8:15 A.M. and another at 10:30 A.M.\nM: The 8:15 train works best so I can reach the office before noon. Is there a change fee?\nW: Since you purchased a flexible fare, there is no penalty. I'll email the updated boarding pass shortly.",
    questions: [
      {
        prompt: "Why does the man want to change his ticket?",
        optionA: "His hotel reservation was canceled.",
        optionB: "A client meeting was rescheduled.",
        optionC: "He prefers taking a slower train.",
        optionD: "He lost his original boarding pass.",
        correctOption: "B",
        explanation: "Người nam nói cuộc họp khách hàng bị dời lại ('was pushed back').",
      },
      {
        prompt: "Which train does the man choose?",
        optionA: "The Thursday evening train",
        optionB: "The 8:15 A.M. Friday train",
        optionC: "The 10:30 A.M. Friday train",
        optionD: "The noon express train",
        correctOption: "B",
        explanation: "Anh ấy chọn chuyến 8:15 sáng thứ Sáu để kịp đến văn phòng trước buổi trưa.",
      },
      {
        prompt: "Why won't the man pay a change fee?",
        optionA: "He is a frequent-traveler member.",
        optionB: "He bought a flexible fare.",
        optionC: "The railway desk waived it as a promotion.",
        optionD: "His company covered the difference.",
        correctOption: "B",
        explanation: "Người nữ nói vì anh mua hạng vé linh hoạt ('flexible fare') nên không mất phí đổi.",
      },
    ],
  },
  {
    part: 3,
    title: "Hội thoại kiểm kê kho hàng văn phòng phẩm",
    topic: "Mua sắm & Đặt hàng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    audioPath: "placeholder:audio:p3-02-inventory",
    audioScript:
      "W: Have you finished counting the toner cartridges on the second floor?\nM: Almost. We're down to only two boxes of black toner, and the color sets are completely gone.\nW: That's lower than I expected. Let's order ten black and six color sets from Northstar Supplies today.\nM: Good idea. If we place the order before 3 P.M., they usually ship the same afternoon.",
    questions: [
      {
        prompt: "What supply item is completely out of stock?",
        optionA: "Copy paper",
        optionB: "Black toner cartridges",
        optionC: "Color toner sets",
        optionD: "Shipping envelopes",
        correctOption: "C",
        explanation: "Người nam báo bộ mực màu ('color sets') đã hết sạch.",
      },
      {
        prompt: "What does the woman suggest doing today?",
        optionA: "Switching to a different printer brand",
        optionB: "Placing an order with Northstar Supplies",
        optionC: "Inspecting the basement storage room",
        optionD: "Calling a repair technician",
        correctOption: "B",
        explanation: "Cô ấy đề nghị đặt 10 bộ mực đen và 6 bộ mực màu từ Northstar Supplies.",
      },
      {
        prompt: "What happens if the order is submitted before 3 P.M.?",
        optionA: "A discount is applied automatically.",
        optionB: "Express courier fees are waived.",
        optionC: "The items are typically shipped that afternoon.",
        optionD: "A sales representative calls to confirm.",
        correctOption: "C",
        explanation: "Nếu đặt trước 3 giờ chiều thì hàng thường được gửi đi ngay chiều hôm đó.",
      },
    ],
  },
  {
    part: 3,
    title: "Hội thoại chuẩn bị gian hàng hội chợ",
    topic: "Marketing & Bán hàng",
    difficulty: "HARD",
    status: "APPROVED",
    audioPath: "placeholder:audio:p3-03-booth",
    audioScript:
      "M: Mina, did the banner printer deliver our backdrop for the technology expo?\nW: Yes, it arrived an hour ago, and the colors look sharp. However, the QR code on the bottom corner doesn't link to the product demo page.\nM: Seriously? Let's test it again on my phone. Oh, you're right—it opens an outdated landing page.\nW: Don't worry, we can print a sticker overlay with the updated QR code this afternoon and apply it before setup tomorrow.",
    questions: [
      {
        prompt: "What problem does the woman point out?",
        optionA: "The backdrop arrived torn.",
        optionB: "The printed colors are faded.",
        optionC: "A QR code points to the wrong page.",
        optionD: "The expo booth was moved upstairs.",
        correctOption: "C",
        explanation: "Mã QR trên góc dưới của phông nền trỏ về trang cũ thay vì trang demo sản phẩm.",
      },
      {
        prompt: "What does the man do after hearing the issue?",
        optionA: "He calls the expo organizer.",
        optionB: "He checks the code on his phone.",
        optionC: "He cancels the demo session.",
        optionD: "He asks for a full refund.",
        correctOption: "B",
        explanation: "Người nam quét thử mã QR bằng điện thoại để xác nhận.",
      },
      {
        prompt: "How do the speakers plan to fix the issue?",
        optionA: "By reprinting the entire backdrop",
        optionB: "By removing the banner from the booth",
        optionC: "By attaching a corrected sticker overlay",
        optionD: "By writing the URL on a whiteboard",
        correctOption: "C",
        explanation: "Họ sẽ in nhãn dán (sticker overlay) chứa mã QR mới dán đè lên trước giờ dựng gian hàng.",
      },
    ],
  },

  // ===================== PART 4 (2 nhóm × 3 = 6 câu) =====================
  {
    part: 4,
    title: "Thông báo lịch bảo trì bãi đỗ xe",
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "APPROVED",
    audioPath: "placeholder:audio:p4-01-parking",
    audioScript:
      "Attention all staff members. Starting next Monday, the west wing of the employee parking garage will be closed for resurfacing and lighting upgrades. The project is expected to last five business days. During this time, please park on levels three and four of the east deck, or use the free shuttle operating every fifteen minutes from the Riverfront transit lot. Thank you for your patience and cooperation.",
    questions: [
      {
        prompt: "Why is the west wing of the parking garage closing?",
        optionA: "To expand electric-vehicle charging stations",
        optionB: "For resurfacing and lighting upgrades",
        optionC: "To host a weekend charity market",
        optionD: "Because of a water-pipe leak",
        correctOption: "B",
        explanation: "Thông báo nêu rõ lý do là trải lại mặt đường và nâng cấp đèn chiếu sáng.",
      },
      {
        prompt: "How long is the project scheduled to take?",
        optionA: "Two days",
        optionB: "Five business days",
        optionC: "Two weeks",
        optionD: "One month",
        correctOption: "B",
        explanation: "Dự án dự kiến kéo dài 5 ngày làm việc.",
      },
      {
        prompt: "How often does the Riverfront shuttle run?",
        optionA: "Every ten minutes",
        optionB: "Every fifteen minutes",
        optionC: "Every thirty minutes",
        optionD: "Every hour",
        correctOption: "B",
        explanation: "Xe trung chuyển miễn phí chạy mỗi 15 phút.",
      },
    ],
  },
  {
    part: 4,
    title: "Tin nhắn thoại về khóa đào tạo an toàn",
    topic: "Nhân sự & Tuyển dụng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    audioPath: "placeholder:audio:p4-02-training",
    audioScript:
      "Hello, this is David calling from the human resources office with a reminder about tomorrow's workplace safety workshop. Because over forty employees registered, we moved the session from Conference Room A to the Harbor Ballroom on the ground floor. Please bring your employee ID badge so you can sign in digitally at the door. Also, refreshments will be provided starting at 8:30 A.M., half an hour before the program begins.",
    questions: [
      {
        prompt: "Why was the workshop relocated?",
        optionA: "Room A is under renovation.",
        optionB: "More people registered than expected.",
        optionC: "Audio equipment was unavailable.",
        optionD: "The instructor requested a smaller room.",
        correctOption: "B",
        explanation: "Có hơn 40 nhân viên đăng ký nên phải chuyển sang phòng lớn hơn.",
      },
      {
        prompt: "What are attendees asked to bring?",
        optionA: "A printed workbook",
        optionB: "A laptop charger",
        optionC: "Their employee ID badge",
        optionD: "A signed consent form",
        correctOption: "C",
        explanation: "Nhân viên cần mang thẻ ID để điểm danh điện tử tại cửa.",
      },
      {
        prompt: "What time does the safety program begin?",
        optionA: "8:00 A.M.",
        optionB: "8:30 A.M.",
        optionC: "9:00 A.M.",
        optionD: "9:30 A.M.",
        correctOption: "C",
        explanation: "Đồ ăn nhẹ phục vụ lúc 8:30, sớm hơn nửa tiếng so với giờ bắt đầu -> chương trình bắt đầu lúc 9:00 A.M.",
      },
    ],
  },

  // ===================== PART 6 (2 nhóm × 4 = 8 câu) =====================
  {
    part: 6,
    title: "Email giới thiệu chính sách làm việc linh hoạt",
    topic: "Nhân sự & Tuyển dụng",
    difficulty: "EASY",
    status: "APPROVED",
    passage: `Subject: Updated Hybrid Work Guidelines

Dear Team,

Starting July 1, our company will introduce an updated hybrid work policy. Under the new schedule, full-time employees may work remotely up to two days per week, provided their manager [1] _______ the arrangement in advance.

We believe this change will improve focus and overall job satisfaction. [2] _______, all core team meetings will continue to be held in person on Tuesdays and Thursdays to support collaboration.

Please note that staff working from home must remain reachable on the company chat platform during [3] _______ business hours. [4] _______

Best regards,
Human Resources Department`,
    questions: [
      {
        prompt: "Choose the best word for blank [1].",
        optionA: "approves",
        optionB: "approving",
        optionC: "approval",
        optionD: "approvedly",
        correctOption: "A",
        explanation: "Sau chủ ngữ 'their manager' cần động từ chia ngôi thứ 3 số ít 'approves'.",
      },
      {
        prompt: "Choose the best word for blank [2].",
        optionA: "Otherwise",
        optionB: "However",
        optionC: "Instead of",
        optionD: "Unless",
        correctOption: "B",
        explanation: "Vế sau nêu ngoại lệ đối lập (họp vẫn trực tiếp vào thứ 3 và 5) -> dùng 'However'.",
      },
      {
        prompt: "Choose the best word for blank [3].",
        optionA: "regular",
        optionB: "regularly",
        optionC: "regulate",
        optionD: "regulation",
        correctOption: "A",
        explanation: "Trước cụm danh từ 'business hours' cần tính từ 'regular' (giờ hành chính thông thường).",
      },
      {
        prompt: "Choose the best sentence for blank [4].",
        optionA: "Submit any questions to hr@company.example by June 25.",
        optionB: "The cafeteria menu was updated last winter.",
        optionC: "Our warehouse closed permanently in April.",
        optionD: "Please turn off the elevator lights after dinner.",
        correctOption: "A",
        explanation: "Câu kết email hướng dẫn nhân viên gửi câu hỏi về chính sách mới là mạch lạc nhất.",
      },
    ],
  },
  {
    part: 6,
    title: "Thông báo mở rộng dịch vụ giao hàng",
    topic: "Mua sắm & Đặt hàng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    passage: `Announcement: Same-Day Local Delivery

GreenLeaf Grocer is pleased to announce that same-day delivery is now available across all downtown neighborhoods. Orders placed before noon will arrive at your doorstep by 6:00 P.M. at a [1] _______ fee of $4.99.

We have partnered with an electric-van courier service to minimize [2] _______ impact. [3] _______ Customers who sign up for our monthly newsletter will also receive a waiver on their first delivery charge.

Visit our mobile app today to browse seasonal produce and [4] _______ your delivery slot.`,
    questions: [
      {
        prompt: "Choose the best word for blank [1].",
        optionA: "flat",
        optionB: "tall",
        optionC: "empty",
        optionD: "loose",
        correctOption: "A",
        explanation: "'flat fee' nghĩa là mức phí cố định.",
      },
      {
        prompt: "Choose the best word for blank [2].",
        optionA: "environment",
        optionB: "environmental",
        optionC: "environmentally",
        optionD: "environments",
        correctOption: "B",
        explanation: "Trước danh từ 'impact' cần tính từ 'environmental' (tác động môi trường).",
      },
      {
        prompt: "Choose the best sentence for blank [3].",
        optionA: "Each van is refrigerated to keep fresh vegetables crisp during transit.",
        optionB: "Parking tickets must be paid within ten days.",
        optionC: "Our store moved to a smaller town last year.",
        optionD: "Refunds are not offered on movie rentals.",
        correctOption: "A",
        explanation: "Câu nói về xe điện có khoang lạnh giúp giữ rau tươi khớp trực tiếp với ngữ cảnh giao thực phẩm.",
      },
      {
        prompt: "Choose the best word for blank [4].",
        optionA: "reserve",
        optionB: "reserving",
        optionC: "reservation",
        optionD: "reserved",
        correctOption: "A",
        explanation: "Cấu trúc song song với động từ nguyên mẫu 'to browse ... and reserve ...'.",
      },
    ],
  },

  // ===================== PART 7 (5 nhóm = 15 câu: 3+3+3+4+2) =====================
  {
    part: 7,
    title: "Thông báo cắt điện bảo trì tòa nhà",
    topic: "Văn phòng & Công sở",
    difficulty: "EASY",
    status: "APPROVED",
    passage: `BUILDING MAINTENANCE NOTICE

To: All Tenants of Oakridge Plaza
From: Facilities Management
Date: October 12

Please be informed that electrical maintenance will take place on Sunday, October 18, from 6:00 A.M. to 11:00 A.M. Power will be shut off across floors 2 through 8 while technicians replace the main backup transformer.

Emergency lighting in stairwells and lobby exits will remain powered by batteries. Tenants are strongly advised to save their work and unplug sensitive computer equipment before leaving on Friday evening.

If you require temporary generator access for essential servers, submit a request at the security desk by Wednesday at 4:00 P.M.`,
    questions: [
      {
        prompt: "What is the main purpose of the notice?",
        optionA: "To advertise new office leases",
        optionB: "To inform tenants about a planned power outage",
        optionC: "To announce updated lobby security hours",
        optionD: "To introduce a new facilities manager",
        correctOption: "B",
        explanation: "Thông báo nhằm báo trước việc cắt điện bảo trì vào Chủ nhật 18/10.",
      },
      {
        prompt: "What are tenants advised to do before leaving on Friday?",
        optionA: "Lock all conference room doors",
        optionB: "Move furniture away from windows",
        optionC: "Unplug sensitive computer devices",
        optionD: "Hand in extra key cards",
        correctOption: "C",
        explanation: "Thông báo khuyên lưu công việc và rút phích các thiết bị máy tính nhạy cảm.",
      },
      {
        prompt: "By when must requests for generator access be submitted?",
        optionA: "Monday at 9:00 A.M.",
        optionB: "Wednesday at 4:00 P.M.",
        optionC: "Friday at 6:00 P.M.",
        optionD: "Sunday at 11:00 A.M.",
        correctOption: "B",
        explanation: "Hạn chót gửi yêu cầu máy phát điện là thứ Tư lúc 4:00 P.M.",
      },
    ],
  },
  {
    part: 7,
    title: "Bài báo về việc mở rộng chuỗi cà phê",
    topic: "Marketing & Bán hàng",
    difficulty: "MEDIUM",
    status: "APPROVED",
    passage: `Breeze Coffee Roasters Opens Flagship Training Lab

By Daniel Park — Business Daily

After three years of steady growth, Breeze Coffee Roasters opened its newest flagship location in District 4 on Tuesday. Unlike the brand's smaller express kiosks, the two-story building features a public tasting bar upstairs and a barista training lab on the lower level.

Founder Hannah Ngo said the lab was built to maintain brewing consistency as the company prepares to open six additional cafés across the southern region next year. Local college students can also register for monthly weekend workshops covering espresso basics and sustainable sourcing.`,
    questions: [
      {
        prompt: "How is the new flagship location different from the brand's express kiosks?",
        optionA: "It only sells roasted beans online.",
        optionB: "It includes a tasting bar and training lab.",
        optionC: "It stays open 24 hours a day.",
        optionD: "It does not serve espresso drinks.",
        correctOption: "B",
        explanation: "Cửa hàng flagship hai tầng có quầy thử vị (tasting bar) và phòng đào tạo pha chế (training lab).",
      },
      {
        prompt: "Why did the company build the training lab?",
        optionA: "To reduce rental expenses downtown",
        optionB: "To keep brewing quality consistent while expanding",
        optionC: "To replace all manual coffee machines",
        optionD: "To test bakery recipes from Europe",
        correctOption: "B",
        explanation: "Hanna Ngo chia sẻ phòng lab giúp giữ chất lượng pha chế đồng đều khi mở thêm 6 quán mới.",
      },
      {
        prompt: "Who can attend the monthly weekend workshops?",
        optionA: "Only certified head baristas",
        optionB: "Local college students",
        optionC: "Overseas franchise owners",
        optionD: "Wholesale tea suppliers",
        correctOption: "B",
        explanation: "Sinh viên đại học địa phương có thể đăng ký workshop cuối tuần hàng tháng.",
      },
    ],
  },
  {
    part: 7,
    title: "Tin nhắn nhóm nội bộ về việc đổi phòng họp",
    topic: "Họp & Lịch trình",
    difficulty: "EASY",
    status: "APPROVED",
    passage: `Team Chat — Product Launch Group

[09:12] Minh: Hi everyone, quick heads-up: our 10:00 A.M. design review moved from Room 302 to Room 405 because the air conditioner in 302 is being serviced.
[09:14] Linh: Thanks for letting us know! Should I still bring the printed color mock-ups?
[09:15] Minh: Yes, please. Room 405 has a smaller monitor, so having physical copies will really help.
[09:17] Tuan: Got it. I'll join about five minutes late because my taxi is stuck in traffic near the bridge.`,
    questions: [
      {
        prompt: "Why was the design review moved?",
        optionA: "Another team reserved Room 302 first.",
        optionB: "Room 302's air conditioning is under repair.",
        optionC: "The projector in Room 405 is newer.",
        optionD: "More guests were invited at the last minute.",
        correctOption: "B",
        explanation: "Điều hòa ở phòng 302 đang được bảo trì/sửa chữa.",
      },
      {
        prompt: "Why does Minh want printed mock-ups?",
        optionA: "The printer upstairs is broken.",
        optionB: "Room 405 has a smaller display screen.",
        optionC: "The client prefers paper folders.",
        optionD: "He forgot his laptop password.",
        correctOption: "B",
        explanation: "Phòng 405 có màn hình nhỏ hơn nên bản in sẽ giúp xem rõ hơn.",
      },
      {
        prompt: "What does Tuan say about his arrival?",
        optionA: "He will work from home instead.",
        optionB: "He will arrive slightly after 10:00 A.M.",
        optionC: "He is already waiting inside Room 405.",
        optionD: "He needs Linh to pick him up.",
        correctOption: "B",
        explanation: "Tuấn báo sẽ vào trễ khoảng 5 phút do kẹt xe.",
      },
    ],
  },
  {
    part: 7,
    title: "Đoạn đôi: Email đặt hàng & Xác nhận giao hàng",
    topic: "Mua sắm & Đặt hàng",
    difficulty: "HARD",
    status: "APPROVED",
    passage: `EMAIL 1
To: orders@crestfurniture.example
From: procurement@novastudio.example
Subject: Order Request #NV-77

Hello,
We would like to purchase 12 ergonomic desk chairs (Model Ergo-Pro, Charcoal Gray) and 4 standing desks (Model Lift-2, Oak finish) for our expanded design studio. Please let us know if we qualify for your 10% bulk order discount on orders over $4,000. We need delivery no later than November 20.
Regards,
Quang Vo`,
    passage2: `EMAIL 2
To: procurement@novastudio.example
From: orders@crestfurniture.example
Subject: Re: Order Request #NV-77

Dear Quang Vo,
Thank you for choosing Crest Furniture! Your order total comes to $4,680 before discount, so you automatically qualify for the 10% bulk savings ($468 off), bringing the final balance to $4,212 with free assembly.
All 12 Ergo-Pro chairs are in stock. However, only 3 Oak Lift-2 desks are currently available; the fourth unit will arrive on November 18, and we can deliver the entire order together on November 19.
Please reply to confirm this schedule.
Best,
Sara Lin`,
    questions: [
      {
        prompt: "What did Quang Vo ask about in Email 1?",
        optionA: "Extended warranty coverage",
        optionB: "Eligibility for a bulk discount",
        optionC: "Custom fabric colors",
        optionD: "International freight rates",
        correctOption: "B",
        explanation: "Quang Vo hỏi liệu đơn hàng có đủ điều kiện giảm giá 10% cho đơn lớn trên $4,000 hay không.",
      },
      {
        prompt: "How much will Nova Studio pay after the discount?",
        optionA: "$4,680",
        optionB: "$4,212",
        optionC: "$4,000",
        optionD: "$468",
        correctOption: "B",
        explanation: "Sau khi giảm $468, số tiền cuối cùng là $4,212.",
      },
      {
        prompt: "What delay or shortage is mentioned in Email 2?",
        optionA: "Charcoal Gray chairs are discontinued.",
        optionB: "One standing desk is temporarily out of stock.",
        optionC: "Assembly staff are fully booked until December.",
        optionD: "Free delivery is unavailable downtown.",
        correctOption: "B",
        explanation: "Hiện chỉ có sẵn 3 bàn đứng Lift-2, chiếc thứ 4 sẽ về kho ngày 18/11.",
      },
      {
        prompt: "When will Crest Furniture deliver the complete order?",
        optionA: "November 18",
        optionB: "November 19",
        optionC: "November 20",
        optionD: "November 22",
        correctOption: "B",
        explanation: "Họ sẽ giao trọn bộ đơn hàng vào ngày 19/11 (trước hạn chót 20/11).",
      },
    ],
  },
  {
    part: 7,
    title: "Quảng cáo dịch vụ sửa chữa laptop nhanh",
    topic: "Kỹ thuật & Sản xuất",
    difficulty: "EASY",
    status: "APPROVED",
    passage: `QuickFix Tech Center — Express Laptop Care

Cracked screen? Weak battery? Slow startup? Bring your laptop to QuickFix Tech Center for same-day diagnostics with zero inspection fee.
Most battery and SSD upgrades are completed within two hours while you wait in our lounge area with complimentary Wi-Fi and coffee.
Open Monday to Saturday, 8:30 A.M. – 7:30 P.M. located at 48 Nguyen Trai Street.`,
    questions: [
      {
        prompt: "What service is offered free of charge?",
        optionA: "Screen replacement",
        optionB: "Initial diagnostics",
        optionC: "SSD upgrades",
        optionD: "Overnight shipping",
        correctOption: "B",
        explanation: "Quảng cáo ghi rõ kiểm tra chẩn đoán trong ngày miễn phí ('zero inspection fee').",
      },
      {
        prompt: "On which day is QuickFix Tech Center closed?",
        optionA: "Monday",
        optionB: "Wednesday",
        optionC: "Saturday",
        optionD: "Sunday",
        correctOption: "D",
        explanation: "Trung tâm mở cửa từ Thứ Hai đến Thứ Bảy -> đóng cửa Chủ Nhật.",
      },
    ],
  },
];

async function main() {
  const existingCount = await prisma.question.count();
  if (existingCount > 0) {
    console.log(
      `Cơ sở dữ liệu đã có ${existingCount} câu hỏi. Bỏ qua seed để tránh trùng lặp.`
    );
    return;
  }

  console.log("Đang tạo dữ liệu mẫu TOEIC tự soạn cho cả 7 Part...");

  for (const s of SINGLE_SEEDS) {
    await prisma.question.create({
      data: {
        part: s.part,
        topic: s.topic,
        difficulty: s.difficulty,
        status: s.status,
        prompt: s.prompt,
        optionA: s.optionA,
        optionB: s.optionB,
        optionC: s.optionC,
        optionD: s.part === 2 ? null : s.optionD ?? null,
        correctOption: s.correctOption,
        explanation: s.explanation,
        audioPath: s.audioPath ?? null,
        imagePath: s.imagePath ?? null,
        audioScript: s.audioScript ?? null,
      },
    });
  }

  for (const g of GROUP_SEEDS) {
    await prisma.questionGroup.create({
      data: {
        part: g.part,
        title: g.title,
        topic: g.topic,
        difficulty: g.difficulty,
        status: g.status,
        audioPath: g.audioPath ?? null,
        imagePath: g.imagePath ?? null,
        passage: g.passage ?? null,
        passage2: g.passage2 ?? null,
        passage3: g.passage3 ?? null,
        audioScript: g.audioScript ?? null,
        questions: {
          create: g.questions.map((q, idx) => ({
            orderInGroup: idx + 1,
            part: g.part,
            topic: g.topic,
            difficulty: g.difficulty,
            status: g.status,
            prompt: q.prompt,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            correctOption: q.correctOption,
            explanation: q.explanation,
          })),
        },
      },
    });
  }

  const counts = await prisma.question.groupBy({
    by: ["part"],
    _count: { _all: true },
    orderBy: { part: "asc" },
  });

  console.log("Seed hoàn tất! Số lượng câu theo Part:");
  for (const c of counts) {
    console.log(`  - Part ${c.part}: ${c._count._all} câu`);
  }
  const total = counts.reduce((sum, c) => sum + c._count._all, 0);
  console.log(`Tổng cộng: ${total} câu đã duyệt (đủ chạy ngay Mini Test 50 câu & Luyện theo Part).`);
}

main()
  .catch((err) => {
    console.error("Lỗi seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
