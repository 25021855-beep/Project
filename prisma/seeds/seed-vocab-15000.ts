import "dotenv/config";
import crypto from "crypto";
import { PrismaClient, type VocabWordType } from "@prisma/client";

const prisma = new PrismaClient();

const WORDS_PER_TOPIC = 1000; // 15 chủ đề × 1.000 = 15.000 từ & cụm từ

type TopicSpec = {
  topic: string;
  description: string;
  nouns: Array<[string, string]>; // [en, vi]
  verbs: Array<[string, string, string]>; // [base, forms, vi]
  adjs: Array<[string, string]>; // [en, vi]
  advs: Array<[string, string]>; // [en, vi]
  phrasals: Array<[string, string, string]>; // [term, forms, vi]
  phrases: Array<[string, string]>; // [en, vi]
};

const CORE_VERBS: Array<[string, string, string]> = [
  ["review", "review / reviewed / reviewing", "rà soát"],
  ["approve", "approve / approved / approving", "phê duyệt"],
  ["submit", "submit / submitted / submitting", "nộp, gửi"],
  ["prepare", "prepare / prepared / preparing", "chuẩn bị"],
  ["update", "update / updated / updating", "cập nhật"],
  ["verify", "verify / verified / verifying", "xác minh"],
  ["finalize", "finalize / finalized / finalizing", "hoàn tất"],
  ["schedule", "schedule / scheduled / scheduling", "lên lịch"],
  ["revise", "revise / revised / revising", "chỉnh sửa"],
  ["archive", "archive / archived / archiving", "lưu trữ"],
  ["distribute", "distribute / distributed / distributing", "phân phối"],
  ["inspect", "inspect / inspected / inspecting", "kiểm tra"],
  ["negotiate", "negotiate / negotiated / negotiating", "đàm phán"],
  ["cancel", "cancel / canceled / canceling", "hủy bỏ"],
  ["postpone", "postpone / postponed / postponing", "hoãn lại"],
  ["confirm", "confirm / confirmed / confirming", "xác nhận"],
  ["evaluate", "evaluate / evaluated / evaluating", "đánh giá"],
  ["monitor", "monitor / monitored / monitoring", "theo dõi"],
  ["request", "request / requested / requesting", "yêu cầu"],
  ["process", "process / processed / processing", "xử lý"],
  ["present", "present / presented / presenting", "trình bày"],
  ["implement", "implement / implemented / implementing", "triển khai"],
  ["reduce", "reduce / reduced / reducing", "cắt giảm"],
  ["expand", "expand / expanded / expanding", "mở rộng"],
  ["maintain", "maintain / maintained / maintaining", "duy trì, bảo trì"],
  ["issue", "issue / issued / issuing", "ban hành, phát hành"],
  ["sign", "sign / signed / signing", "ký kết"],
  ["complete", "complete / completed / completing", "hoàn thành"],
  ["organize", "organize / organized / organizing", "tổ chức"],
  ["consult", "consult / consulted / consulting", "tham khảo, tư vấn"],
];

const CORE_ADJS: Array<[string, string]> = [
  ["annual", "hàng năm"],
  ["quarterly", "hàng quý"],
  ["monthly", "hàng tháng"],
  ["weekly", "hàng tuần"],
  ["mandatory", "bắt buộc"],
  ["optional", "tùy chọn"],
  ["confidential", "bảo mật"],
  ["temporary", "tạm thời"],
  ["permanent", "dài hạn, cố định"],
  ["updated", "đã cập nhật"],
  ["revised", "đã chỉnh sửa"],
  ["preliminary", "sơ bộ"],
  ["comprehensive", "toàn diện"],
  ["detailed", "chi tiết"],
  ["urgent", "khẩn cấp"],
  ["standard", "tiêu chuẩn"],
  ["effective", "hiệu quả"],
  ["efficient", "năng suất cao"],
  ["reliable", "đáng tin cậy"],
  ["flexible", "linh hoạt"],
  ["official", "chính thức"],
  ["internal", "nội bộ"],
  ["external", "bên ngoài"],
  ["regional", "khu vực"],
  ["global", "toàn cầu"],
  ["digital", "số hóa"],
  ["automated", "tự động hóa"],
  ["complimentary", "miễn phí"],
  ["approved", "đã được duyệt"],
  ["scheduled", "theo lịch trình"],
];

const TOPIC_SPECS: TopicSpec[] = [
  {
    topic: "Văn phòng & Công sở",
    description: "Từ vựng, động từ và từ ghép thiết yếu trong môi trường làm việc văn phòng.",
    nouns: [
      ["workstation", "bàn làm việc máy tính"], ["binder", "tập hồ sơ"], ["stationery", "văn phòng phẩm"],
      ["photocopier", "máy photocopy"], ["toner cartridge", "hộp mực in"], ["filing cabinet", "tủ đựng hồ sơ"],
      ["cubicle", "ô làm việc"], ["reception desk", "quầy lễ tân"], ["conference room", "phòng họp"],
      ["whiteboard", "bảng trắng"], ["badge", "thẻ nhân viên"], ["corridor", "hành lang"],
      ["directory", "danh bạ nội bộ"], ["memo", "bản ghi nhớ nội bộ"], ["bulletin board", "bảng thông báo"],
      ["extension", "số máy lẻ"], ["desk lamp", "đèn bàn"], ["headset", "tai nghe công sở"],
      ["notepad", "sổ tay ghi chú"], ["calendar", "lịch làm việc"], ["folder", "thư mục tài liệu"],
      ["printer tray", "khay giấy máy in"], ["paperclip", "kẹp giấy"], ["stapler", "máy dập ghim"],
      ["document", "tài liệu"], ["archive", "kho lưu trữ"], ["facility", "cơ sở vật chất"],
      ["elevator", "thang máy"], ["parking pass", "thẻ gửi xe"], ["utility bill", "hóa đơn tiện ích"],
      ["supply closet", "kho vật tư"], ["shredder", "máy hủy tài liệu"], ["scanner", "máy quét tài liệu"],
      ["workplace", "nơi làm việc"], ["break room", "phòng nghỉ"], ["mailroom", "phòng thư tín"],
      ["workspace", "không gian làm việc"], ["schedule", "lịch trình"], ["guideline", "hướng dẫn"],
      ["checklist", "danh sách kiểm tra"],
    ],
    verbs: CORE_VERBS.slice(0, 15),
    adjs: CORE_ADJS.slice(0, 15),
    advs: [
      ["promptly", "nhanh chóng, đúng giờ"], ["neatly", "gọn gàng"], ["regularly", "thường xuyên"],
      ["properly", "đúng cách"], ["securely", "an toàn"], ["quietly", "yên tĩnh"],
      ["briefly", "ngắn gọn"], ["efficiently", "hiệu quả"], ["manually", "thủ công"],
      ["digitally", "bằng kỹ thuật số"],
    ],
    phrasals: [
      ["fill out", "fill out / filled out / filling out", "điền vào biểu mẫu"],
      ["hand in", "hand in / handed in / handing in", "nộp tận tay"],
      ["log in", "log in / logged in / logging in", "đăng nhập hệ thống"],
      ["print out", "print out / printed out / printing out", "in ra bản giấy"],
      ["set up", "set up / set up / setting up", "thiết lập, cài đặt"],
      ["clean up", "clean up / cleaned up / cleaning up", "dọn dẹp gọn gàng"],
      ["put away", "put away / put away / putting away", "cất vào đúng chỗ"],
      ["back up", "back up / backed up / backing up", "sao lưu dữ liệu"],
    ],
    phrases: [
      ["in advance", "trước thời hạn"], ["on duty", "đang trực làm việc"],
      ["out of order", "bị hỏng"], ["in person", "trực tiếp"],
      ["by appointment", "theo lịch hẹn trước"], ["as soon as possible", "càng sớm càng tốt"],
      ["subject to approval", "chờ phê duyệt"], ["until further notice", "cho đến khi có thông báo mới"],
    ],
  },
  {
    topic: "Nhân sự & Tuyển dụng",
    description: "Từ vựng về tuyển dụng, phỏng vấn, phúc lợi, đánh giá và quản lý nhân sự.",
    nouns: [
      ["applicant", "ứng viên"], ["candidate", "ứng cử viên"], ["résumé", "sơ yếu lý lịch"],
      ["cover letter", "thư xin việc"], ["interview", "buổi phỏng vấn"], ["recruiter", "nhân viên tuyển dụng"],
      ["onboarding", "hội nhập nhân viên mới"], ["internship", "kỳ thực tập"], ["probation", "thời gian thử việc"],
      ["payroll", "bảng lương"], ["salary", "tiền lương"], ["bonus", "tiền thưởng"],
      ["benefit", "phúc lợi"], ["allowance", "phụ cấp"], ["pension", "lương hưu"],
      ["promotion", "sự thăng chức"], ["transfer", "sự điều chuyển"], ["resignation", "đơn từ chức"],
      ["retirement", "sự nghỉ hưu"], ["layoff", "cắt giảm nhân sự"], ["appraisal", "đánh giá hiệu suất"],
      ["attendance", "chấm công, chuyên cần"], ["overtime", "làm thêm giờ"], ["shift", "ca làm việc"],
      ["vacancy", "vị trí trống"], ["job posting", "tin tuyển dụng"], ["reference", "người tham chiếu"],
      ["qualification", "trình độ chuyên môn"], ["credential", "bằng cấp, chứng chỉ"], ["mentor", "người hướng dẫn"],
      ["supervisor", "người giám sát"], ["workforce", "lực lượng lao động"], ["morale", "tinh thần làm việc"],
      ["turnover", "tỷ lệ nghỉ việc"], ["compensation", "chế độ đãi ngộ"], ["wellness stipend", "hỗ trợ sức khỏe"],
      ["leave request", "đơn xin nghỉ phép"], ["handbook", "sổ tay nhân viên"], ["dress code", "quy định trang phục"],
      ["position", "vị trí công việc"],
    ],
    verbs: CORE_VERBS.slice(2, 17),
    adjs: CORE_ADJS.slice(3, 18),
    advs: [
      ["fairly", "công bằng"], ["anonymously", "ẩn danh"], ["voluntarily", "tự nguyện"],
      ["confidentially", "bảo mật"], ["consistently", "nhất quán"], ["diligently", "chăm chỉ"],
      ["competitively", "cạnh tranh"], ["professionally", "chuyên nghiệp"],
    ],
    phrasals: [
      ["take on", "take on / took on / taking on", "tuyển thêm, đảm nhận"],
      ["step down", "step down / stepped down / stepping down", "từ chức, rút lui"],
      ["lay off", "lay off / laid off / laying off", "cho nghỉ việc tạm thời"],
      ["sign up", "sign up / signed up / signing up", "đăng ký tham gia"],
      ["fill in for", "fill in for / filled in for / filling in for", "làm thay tạm thời"],
      ["follow up", "follow up / followed up / following up", "theo dõi, phản hồi tiếp"],
    ],
    phrases: [
      ["full-time basis", "làm việc toàn thời gian"], ["part-time role", "vị trí bán thời gian"],
      ["eligible for", "đủ điều kiện hưởng"], ["equal opportunity", "cơ hội bình đẳng"],
      ["two weeks' notice", "báo trước 2 tuần"], ["on maternity leave", "đang nghỉ thai sản"],
    ],
  },
  {
    topic: "Tài chính & Kế toán",
    description: "Từ vựng ngân sách, hóa đơn, kiểm toán, chi phí, thuế và báo cáo tài chính.",
    nouns: [
      ["budget", "ngân sách"], ["invoice", "hóa đơn"], ["receipt", "biên lai"],
      ["expense report", "báo cáo chi phí"], ["reimbursement", "sự hoàn trả chi phí"], ["revenue", "doanh thu"],
      ["profit", "lợi nhuận"], ["margin", "biên lợi nhuận"], ["dividend", "cổ tức"],
      ["balance sheet", "bảng cân đối kế toán"], ["cash flow", "dòng tiền"], ["ledger", "sổ cái"],
      ["audit", "kiểm toán"], ["tax return", "tờ khai thuế"], ["deduction", "khoản khấu trừ"],
      ["installment", "khoản trả góp"], ["interest rate", "lãi suất"], ["mortgage", "khoản thế chấp"],
      ["collateral", "tài sản thế chấp"], ["credit limit", "hạn mức tín dụng"], ["statement", "sao kê"],
      ["deposit", "tiền đặt cọc"], ["withdrawal", "giao dịch rút tiền"], ["wire transfer", "chuyển khoản ngân hàng"],
      ["exchange rate", "tỷ giá hối đoái"], ["currency", "tiền tệ"], ["asset", "tài sản"],
      ["liability", "khoản nợ phải trả"], ["equity", "vốn chủ sở hữu"], ["forecast", "dự báo tài chính"],
      ["deficit", "thâm hụt"], ["surplus", "thặng dư"], ["fiscal year", "năm tài chính"],
      ["expenditure", "khoản chi tiêu"], ["overhead", "chi phí vận hành cố định"], ["voucher", "chứng từ thanh toán"],
      ["refund", "khoản hoàn tiền"], ["estimate", "báo giá dự toán"], ["quota", "chỉ tiêu hạn mức"],
      ["commission", "tiền hoa hồng"],
    ],
    verbs: CORE_VERBS.slice(4, 19),
    adjs: CORE_ADJS.slice(5, 20),
    advs: [
      ["accurately", "chính xác"], ["financially", "về mặt tài chính"], ["substantially", "đáng kể"],
      ["strictly", "nghiêm ngặt"], ["quarterly", "hàng quý"], ["annually", "hàng năm"],
      ["marginally", "nhẹ, không đáng kể"], ["promptly", "kịp thời"],
    ],
    phrasals: [
      ["pay off", "pay off / paid off / paying off", "trả hết nợ"],
      ["cut back on", "cut back on / cut back on / cutting back on", "cắt giảm chi tiêu"],
      ["add up", "add up / added up / adding up", "cộng tổng lại"],
      ["write off", "write off / wrote off / writing off", "xóa sổ nợ xấu"],
      ["set aside", "set aside / set aside / setting aside", "trích lập dự phòng"],
      ["run up", "run up / ran up / running up", "làm phát sinh chi phí lớn"],
    ],
    phrases: [
      ["in the red", "bị lỗ, thâm hụt"], ["break even", "hòa vốn"],
      ["net income", "thu nhập ròng"], ["gross sales", "tổng doanh số"],
      ["payable upon receipt", "thanh toán khi nhận hóa đơn"], ["free of charge", "miễn phí"],
    ],
  },
  {
    topic: "Kinh doanh & Quản trị",
    description: "Từ vựng về chiến lược, lãnh đạo, sáp nhập, đối tác và điều hành doanh nghiệp.",
    nouns: [
      ["strategy", "chiến lược"], ["objective", "mục tiêu"], ["milestone", "cột mốc"],
      ["merger", "sự sáp nhập"], ["acquisition", "sự mua lại"], ["subsidiary", "công ty con"],
      ["headquarters", "trụ sở chính"], ["branch", "chi nhánh"], ["stakeholder", "bên liên quan"],
      ["shareholder", "cổ đông"], ["board member", "thành viên hội đồng"], ["executive", "giám đốc điều hành"],
      ["initiative", "sáng kiến"], ["partnership", "quan hệ đối tác"], ["alliance", "liên minh"],
      ["franchise", "nhượng quyền thương mại"], ["competitor", "đối thủ cạnh tranh"], ["benchmark", "chuẩn đối sánh"],
      ["expansion", "sự mở rộng"], ["restructuring", "tái cơ cấu"], ["proposal", "bản đề xuất"],
      ["venture", "dự án liên doanh"], ["portfolio", "danh mục đầu tư"], ["growth rate", "tốc độ tăng trưởng"],
      ["productivity", "năng suất"], ["efficiency", "hiệu suất"], ["delegation", "sự phân công"],
      ["oversight", "sự giám sát"], ["risk assessment", "đánh giá rủi ro"], ["outlook", "triển vọng"],
      ["corporate culture", "văn hóa doanh nghiệp"], ["policy", "chính sách"], ["directive", "chỉ thị"],
      ["agenda", "chương trình nghị sự"], ["minutes", "biên bản cuộc họp"], ["mission", "sứ mệnh"],
      ["vision", "tầm nhìn"], ["framework", "khung quy trình"], ["operation", "hoạt động vận hành"],
      ["enterprise", "doanh nghiệp"],
    ],
    verbs: CORE_VERBS.slice(6, 21),
    adjs: CORE_ADJS.slice(8, 23),
    advs: [
      ["strategically", "một cách chiến lược"], ["decisively", "quyết đoán"], ["steadily", "ổn định"],
      ["jointly", "cùng nhau"], ["globally", "trên toàn cầu"], ["effectively", "hiệu quả"],
      ["mutually", "lẫn nhau"], ["objectively", "khách quan"],
    ],
    phrasals: [
      ["take over", "take over / took over / taking over", "tiếp quản"],
      ["carry out", "carry out / carried out / carrying out", "thực hiện, tiến hành"],
      ["draw up", "draw up / drew up / drawing up", "soạn thảo kế hoạch"],
      ["bring about", "bring about / brought about / bringing about", "mang lại thay đổi"],
      ["phase out", "phase out / phased out / phasing out", "ngừng dần theo giai đoạn"],
      ["roll out", "roll out / rolled out / rolling out", "triển khai diện rộng"],
    ],
    phrases: [
      ["ahead of schedule", "sớm hơn kế hoạch"], ["behind schedule", "chậm tiến độ"],
      ["in charge of", "phụ trách"], ["on behalf of", "thay mặt cho"],
      ["bottom line", "kết quả lợi nhuận cốt lõi"], ["long-term goal", "mục tiêu dài hạn"],
    ],
  },
  {
    topic: "Marketing & Bán hàng",
    description: "Từ vựng quảng cáo, khuyến mãi, thương hiệu, khảo sát và chăm sóc khách hàng.",
    nouns: [
      ["campaign", "chiến dịch quảng cáo"], ["brand", "thương hiệu"], ["slogan", "khẩu hiệu"],
      ["brochure", "tờ rơi quảng cáo"], ["catalog", "danh mục sản phẩm"], ["newsletter", "bản tin"],
      ["billboard", "biển quảng cáo lớn"], ["target audience", "khách hàng mục tiêu"], ["market share", "thị phần"],
      ["demographics", "nhân khẩu học"], ["survey", "khảo sát"], ["feedback", "phản hồi"],
      ["loyalty program", "chương trình khách hàng thân thiết"], ["coupon", "phiếu giảm giá"], ["discount", "chiết khấu"],
      ["promotion", "khuyến mãi"], ["launch", "lễ ra mắt"], ["endorsement", "sự bảo trợ thương hiệu"],
      ["subscription", "gói đăng ký định kỳ"], ["conversion", "tỷ lệ chuyển đổi"], ["lead", "khách hàng tiềm năng"],
      ["inquiry", "yêu cầu hỏi thông tin"], ["clientele", "tệp khách hàng"], ["retailer", "nhà bán lẻ"],
      ["wholesaler", "nhà bán sỉ"], ["booth", "gian hàng triển lãm"], ["trade fair", "hội chợ thương mại"],
      ["display", "quầy trưng bày"], ["testimonial", "lời chứng thực khách hàng"], ["press release", "thông cáo báo chí"],
      ["publicity", "sự quảng bá đại chúng"], ["pricing", "chiến lược giá"], ["rebate", "khoản giảm giá hoàn lại"],
      ["merchandise", "hàng hóa trưng bày"], ["clearance sale", "đợt xả hàng"], ["sample", "hàng mẫu"],
      ["packaging", "bao bì"], ["warranty", "bảo hành"], ["rating", "điểm đánh giá"],
      ["referral", "giới thiệu khách mới"],
    ],
    verbs: CORE_VERBS.slice(8, 23),
    adjs: CORE_ADJS.slice(10, 25),
    advs: [
      ["persuasively", "thuyết phục"], ["attractively", "hấp dẫn"], ["widely", "rộng rãi"],
      ["actively", "tích cực"], ["prominently", "nổi bật"], ["exclusively", "độc quyền"],
      ["rapidly", "nhanh chóng"], ["creatively", "sáng tạo"],
    ],
    phrasals: [
      ["stand out", "stand out / stood out / standing out", "nổi bật"],
      ["catch on", "catch on / caught on / catching on", "trở nên phổ biến"],
      ["sell out", "sell out / sold out / selling out", "bán hết sạch"],
      ["win over", "win over / won over / winning over", "thuyết phục khách hàng"],
      ["point out", "point out / pointed out / pointing out", "chỉ ra điểm mạnh"],
      ["reach out to", "reach out to / reached out to / reaching out to", "chủ động liên hệ"],
    ],
    phrases: [
      ["word of mouth", "truyền miệng"], ["special offer", "ưu đãi đặc biệt"],
      ["limited edition", "phiên bản giới hạn"], ["customer satisfaction", "sự hài lòng khách hàng"],
      ["while supplies last", "cho đến khi hết hàng"], ["no hidden fees", "không phí ẩn"],
    ],
  },
  {
    topic: "Mua sắm & Chuỗi cung ứng",
    description: "Từ vựng đặt hàng, nhà cung cấp, vận chuyển, kho bãi và hải quan.",
    nouns: [
      ["shipment", "lô hàng vận chuyển"], ["courier", "đơn vị chuyển phát"], ["freight", "hàng hóa vận tải"],
      ["warehouse", "nhà kho"], ["inventory", "hàng tồn kho"], ["pallet", "tấm kê hàng pallet"],
      ["forklift", "xe nâng hàng"], ["supplier", "nhà cung cấp"], ["vendor", "đối tác bán hàng"],
      ["purchase order", "đơn đặt hàng"], ["bill of lading", "vận đơn"], ["customs", "hải quan"],
      ["tariff", "thuế quan"], ["delivery slot", "khung giờ giao hàng"], ["backlog", "đơn hàng tồn đọng"],
      ["shortage", "sự thiếu hụt"], ["restock", "nhập bổ sung hàng"], ["packaging slip", "phiếu đóng gói"],
      ["tracking number", "mã vận đơn"], ["cargo", "hàng hóa chuyên chở"], ["crate", "thùng gỗ đóng hàng"],
      ["container", "công-ten-nơ"], ["distribution", "phân phối"], ["fulfillment", "xử lý hoàn tất đơn"],
      ["transit", "quá trình vận chuyển"], ["terminal", "trạm trung chuyển"], ["dock", "bến bốc dỡ"],
      ["clearance", "thông quan"], ["export", "xuất khẩu"], ["import", "nhập khẩu"],
      ["procurement", "hoạt động thu mua"], ["quote", "bảng báo giá"], ["bulk order", "đơn hàng số lượng lớn"],
      ["lead time", "thời gian giao hàng"], ["dispatch", "điều phối xuất kho"], ["carrier", "hãng vận chuyển"],
      ["barcode", "mã vạch"], ["manifest", "bảng kê hàng"], ["stockroom", "phòng chứa hàng"],
      ["replacement", "sản phẩm thay thế"],
    ],
    verbs: CORE_VERBS.slice(10, 25),
    adjs: CORE_ADJS.slice(12, 27),
    advs: [
      ["promptly", "kịp thời"], ["securely", "chắc chắn, an toàn"], ["directly", "trực tiếp"],
      ["locally", "tại địa phương"], ["overseas", "ra nước ngoài"], ["intact", "nguyên vẹn"],
      ["separately", "tách riêng"], ["urgently", "khẩn cấp"],
    ],
    phrasals: [
      ["ship out", "ship out / shipped out / shipping out", "gửi hàng đi"],
      ["run out of", "run out of / ran out of / running out of", "hết sạch hàng"],
      ["stock up on", "stock up on / stocked up on / stocking up on", "dự trữ thêm"],
      ["drop off", "drop off / dropped off / dropping off", "giao thả hàng"],
      ["pick up", "pick up / picked up / picking up", "đến nhận hàng"],
      ["send back", "send back / sent back / sending back", "gửi trả lại"],
    ],
    phrases: [
      ["out of stock", "hết hàng"], ["in transit", "đang trên đường vận chuyển"],
      ["same-day delivery", "giao trong ngày"], ["bulk discount", "giảm giá đơn lớn"],
      ["free shipping", "miễn phí vận chuyển"], ["on backorder", "đang chờ nhập hàng"],
    ],
  },
  {
    topic: "Du lịch & Khách sạn",
    description: "Từ vựng sân bay, đặt vé, lưu trú, công tác và dịch vụ khách sạn.",
    nouns: [
      ["itinerary", "lịch trình chuyến đi"], ["reservation", "đặt chỗ trước"], ["boarding pass", "thẻ lên máy bay"],
      ["departure", "chuyến khởi hành"], ["arrival", "chuyến đến"], ["layover", "thời gian quá cảnh"],
      ["terminal", "nhà ga sân bay"], ["baggage claim", "khu nhận hành lý"], ["luggage", "hành lý"],
      ["carry-on", "hành lý xách tay"], ["shuttle bus", "xe trung chuyển"], ["concierge", "lễ tân hỗ trợ khách"],
      ["lobby", "sảnh khách sạn"], ["suite", "phòng hạng sang"], ["vacancy", "phòng còn trống"],
      ["check-in", "nhận phòng / làm thủ tục"], ["check-out", "trả phòng"], ["deposit", "tiền đặt cọc"],
      ["amenity", "tiện nghi"], ["buffet", "tiệc tự chọn"], ["banquet", "bữa tiệc lớn"],
      ["visa", "thị thực"], ["passport", "hộ chiếu"], ["currency exchange", "đổi ngoại tệ"],
      ["fare", "giá vé"], ["round-trip", "vé khứ hồi"], ["one-way ticket", "vé một chiều"],
      ["aisle seat", "ghế lối đi"], ["window seat", "ghế cửa sổ"], ["delay", "sự chậm trễ"],
      ["cancellation", "việc hủy chuyến"], ["upgrade", "nâng hạng"], ["mileage", "dặm bay tích lũy"],
      ["accommodation", "chỗ ở lưu trú"], ["landmark", "địa điểm nổi tiếng"], ["destination", "điểm đến"],
      ["tour guide", "hướng dẫn viên"], ["cruise", "du thuyền"], ["cab", "xe taxi"],
      ["voucher", "phiếu dịch vụ"],
    ],
    verbs: CORE_VERBS.slice(12, 27),
    adjs: CORE_ADJS.slice(14, 29),
    advs: [
      ["abroad", "ở nước ngoài"], ["comfortably", "thoải mái"], ["conveniently", "thuận tiện"],
      ["early", "sớm"], ["safely", "an toàn"], ["courteously", "lịch sự"],
      ["punctually", "đúng giờ"], ["overnight", "qua đêm"],
    ],
    phrasals: [
      ["check in", "check in / checked in / checking in", "làm thủ tục vào"],
      ["check out", "check out / checked out / checking out", "trả phòng"],
      ["take off", "take off / took off / taking off", "cất cánh"],
      ["get away", "get away / got away / getting away", "đi nghỉ ngơi"],
      ["book ahead", "book ahead / booked ahead / booking ahead", "đặt trước"],
      ["drop by", "drop by / dropped by / dropping by", "ghé qua"],
    ],
    phrases: [
      ["fully booked", "đã kín chỗ"], ["round-trip fare", "giá vé khứ hồi"],
      ["at your convenience", "vào lúc thuận tiện cho bạn"], ["complimentary breakfast", "bữa sáng miễn phí"],
      ["business trip", "chuyến công tác"], ["peak season", "mùa cao điểm"],
    ],
  },
  {
    topic: "Giao tiếp & Hội họp",
    description: "Từ vựng họp hành, thuyết trình, hội nghị, email và đàm phán.",
    nouns: [
      ["meeting", "cuộc họp"], ["briefing", "buổi họp giao ban"], ["keynote", "bài phát biểu chính"],
      ["presenter", "người thuyết trình"], ["audience", "khán giả"], ["panelist", "diễn giả tọa đàm"],
      ["moderator", "người điều phối"], ["workshop", "hội thảo thực hành"], ["seminar", "hội nghị chuyên đề"],
      ["retreat", "buổi họp nghỉ dưỡng"], ["handout", "tài liệu phát tay"], ["slide deck", "bộ slide trình chiếu"],
      ["microphone", "micro"], ["projector", "máy chiếu"], ["podium", "bục phát biểu"],
      ["ballroom", "phòng đại tiệc"], ["teleconference", "họp trực tuyến"], ["agenda", "chương trình họp"],
      ["consensus", "sự đồng thuận"], ["resolution", "nghị quyết"], ["compromise", "sự thỏa hiệp"],
      ["clarification", "sự làm rõ"], ["confirmation", "xác nhận"], ["announcement", "thông báo"],
      ["correspondence", "thư tín trao đổi"], ["inquiry", "câu hỏi"], ["reply", "lời phản hồi"],
      ["greeting", "lời chào"], ["invitation", "thư mời"], ["deadline", "hạn chót"],
      ["summary", "bản tóm tắt"], ["discussion", "cuộc thảo luận"], ["proposal", "đề xuất"],
      ["objection", "sự phản đối"], ["recommendation", "khuyến nghị"], ["feedback", "ý kiến góp ý"],
      ["note-taker", "người ghi biên bản"], ["participant", "người tham dự"], ["session", "phiên họp"],
      ["follow-up", "bước theo dõi sau họp"],
    ],
    verbs: CORE_VERBS.slice(0, 15),
    adjs: CORE_ADJS.slice(0, 15),
    advs: [
      ["clearly", "rõ ràng"], ["politely", "lịch sự"], ["confidently", "tự tin"],
      ["concisely", "súc tích"], ["openly", "cởi mở"], ["frankly", "thẳng thắn"],
      ["attentively", "chăm chú"], ["verbally", "bằng lời nói"],
    ],
    phrasals: [
      ["bring up", "bring up / brought up / bringing up", "nêu vấn đề ra bàn"],
      ["wrap up", "wrap up / wrapped up / wrapping up", "kết thúc cuộc họp"],
      ["go over", "go over / went over / going over", "xem lại kỹ"],
      ["call off", "call off / called off / calling off", "hủy bỏ"],
      ["put off", "put off / put off / putting off", "hoãn lại"],
      ["follow up on", "follow up on / followed up on / following up on", "bám sát đầu việc"],
    ],
    phrases: [
      ["to summarize", "tóm lại"], ["on the agenda", "trong chương trình họp"],
      ["keep in touch", "giữ liên lạc"], ["in detail", "chi tiết"],
      ["reach an agreement", "đạt được thỏa thuận"], ["as discussed", "như đã trao đổi"],
    ],
  },
  {
    topic: "Kỹ thuật & Công nghệ",
    description: "Từ vựng CNTT, phần mềm, bảo mật mạng, máy chủ và nâng cấp hệ thống.",
    nouns: [
      ["software", "phần mềm"], ["hardware", "phần cứng"], ["server", "máy chủ"],
      ["database", "cơ sở dữ liệu"], ["network", "hệ thống mạng"], ["firewall", "tường lửa"],
      ["encryption", "mã hóa dữ liệu"], ["bandwidth", "băng thông"], ["downtime", "thời gian ngừng hoạt động"],
      ["patch", "bản vá lỗi"], ["upgrade", "bản nâng cấp"], ["interface", "giao diện"],
      ["platform", "nền tảng"], ["dashboard", "bảng điều khiển"], ["cloud storage", "lưu trữ đám mây"],
      ["authentication", "xác thực"], ["credential", "thông tin đăng nhập"], ["glitch", "trục trặc nhỏ"],
      ["malfunction", "sự cố hỏng hóc"], ["outage", "sự cố mất điện/mạng"], ["prototype", "nguyên mẫu"],
      ["algorithm", "thuật toán"], ["integration", "tích hợp hệ thống"], ["deployment", "triển khai"],
      ["backup", "bản sao lưu"], ["latency", "độ trễ"], ["sensor", "cảm biến"],
      ["device", "thiết bị"], ["cable", "dây cáp"], ["router", "bộ định tuyến"],
      ["monitor", "màn hình"], ["keyboard", "bàn phím"], ["battery", "pin"],
      ["charger", "bộ sạc"], ["diagnostic", "chẩn đoán kỹ thuật"], ["resolution", "độ phân giải"],
      ["license", "giấy phép phần mềm"], ["update", "bản cập nhật"], ["workflow", "luồng công việc"],
      ["analytics", "phân tích dữ liệu"],
    ],
    verbs: CORE_VERBS.slice(5, 20),
    adjs: CORE_ADJS.slice(5, 20),
    advs: [
      ["automatically", "tự động"], ["remotely", "từ xa"], ["securely", "an toàn bảo mật"],
      ["seamlessly", "mượt mà"], ["continuously", "liên tục"], ["instantly", "tức thì"],
      ["temporarily", "tạm thời"], ["digitally", "số hóa"],
    ],
    phrasals: [
      ["log out", "log out / logged out / logging out", "đăng xuất"],
      ["shut down", "shut down / shut down / shutting down", "tắt hệ thống"],
      ["boot up", "boot up / booted up / booting up", "khởi động máy"],
      ["back up", "back up / backed up / backing up", "sao lưu"],
      ["plug in", "plug in / plugged in / plugging in", "cắm nguồn điện"],
      ["sync up", "sync up / synced up / syncing up", "đồng bộ dữ liệu"],
    ],
    phrases: [
      ["under maintenance", "đang bảo trì"], ["technical support", "hỗ trợ kỹ thuật"],
      ["user friendly", "thân thiện người dùng"], ["real time", "thời gian thực"],
      ["system crash", "sập hệ thống"], ["access denied", "từ chối truy cập"],
    ],
  },
  {
    topic: "Sản xuất & Chất lượng",
    description: "Từ vựng nhà máy, dây chuyền lắp ráp, an toàn lao động và kiểm định.",
    nouns: [
      ["assembly line", "dây chuyền lắp ráp"], ["factory", "nhà máy"], ["machinery", "máy móc"],
      ["equipment", "trang thiết bị"], ["output", "sản lượng"], ["capacity", "công suất"],
      ["defect", "lỗi sản phẩm"], ["flaw", "khiếm khuyết"], ["batch", "lô sản xuất"],
      ["raw material", "nguyên liệu thô"], ["component", "linh kiện"], ["inspection", "kiểm định"],
      ["calibration", "hiệu chuẩn"], ["tolerance", "dung sai"], ["blueprint", "bản thiết kế kỹ thuật"],
      ["safety helmet", "mũ bảo hộ"], ["protective gear", "đồ bảo hộ"], ["hazard", "mối nguy hiểm"],
      ["protocol", "quy chuẩn"], ["compliance", "tuân thủ quy định"], ["supervisor", "tổ trưởng giám sát"],
      ["operator", "nhân viên vận hành"], ["technician", "kỹ thuật viên"], ["shift", "ca sản xuất"],
      ["maintenance", "bảo trì"], ["repair", "sửa chữa"], ["lubricant", "dầu bôi trơn"],
      ["packaging", "đóng gói"], ["crate", "thùng hàng"], ["conveyor belt", "băng chuyền"],
      ["gauge", "đồng hồ đo"], ["valve", "van điều tiết"], ["transformer", "máy biến áp"],
      ["generator", "máy phát điện"], ["ventilation", "hệ thống thông gió"], ["scrap", "phế liệu"],
      ["recycling", "tái chế"], ["sustainability", "tính bền vững"], ["standard", "tiêu chuẩn"],
      ["certification", "chứng nhận"],
    ],
    verbs: CORE_VERBS.slice(8, 23),
    adjs: CORE_ADJS.slice(8, 23),
    advs: [
      ["strictly", "nghiêm ngặt"], ["carefully", "cẩn thận"], ["uniformly", "đồng đều"],
      ["safely", "an toàn"], ["precisely", "chính xác"], ["gradually", "từng bước"],
      ["thoroughly", "kỹ lưỡng"], ["dramatically", "mạnh mẽ"],
    ],
    phrasals: [
      ["break down", "break down / broke down / breaking down", "bị hỏng máy"],
      ["check over", "check over / checked over / checking over", "kiểm tra lại toàn bộ"],
      ["wear out", "wear out / wore out / wearing out", "bị mài mòn"],
      ["turn off", "turn off / turned off / turning off", "tắt máy"],
      ["carry out", "carry out / carried out / carrying out", "thực hiện kiểm định"],
      ["sort out", "sort out / sorted out / sorting out", "phân loại xử lý"],
    ],
    phrases: [
      ["quality control", "kiểm soát chất lượng"], ["safety drill", "diễn tập an toàn"],
      ["pass inspection", "đạt kiểm định"], ["zero defects", "không lỗi"],
      ["heavy duty", "chịu tải nặng"], ["mass production", "sản xuất hàng loạt"],
    ],
  },
  {
    topic: "Y tế & Sức khỏe",
    description: "Từ vựng phòng khám, bảo hiểm sức khỏe, lịch khám và chăm sóc nhân viên.",
    nouns: [
      ["clinic", "phòng khám"], ["prescription", "đơn thuốc"], ["appointment", "lịch hẹn khám"],
      ["checkup", "kiểm tra sức khỏe"], ["symptom", "triệu chứng"], ["diagnosis", "chẩn đoán"],
      ["treatment", "phương pháp điều trị"], ["coverage", "phạm vi bảo hiểm"], ["deductible", "mức khấu trừ bảo hiểm"],
      ["premium", "phí bảo hiểm"], ["wellness", "sức khỏe toàn diện"], ["nutrition", "dinh dưỡng"],
      ["fitness", "thể chất"], ["vaccination", "tiêm chủng"], ["pharmacy", "nhà thuốc"],
      ["ward", "khoa bệnh viện"], ["patient", "bệnh nhân"], ["specialist", "bác sĩ chuyên khoa"],
      ["hygiene", "vệ sinh"], ["sanitation", "khử khuẩn"], ["first aid", "sơ cứu"],
      ["injury", "chấn thương"], ["recovery", "sự hồi phục"], ["allergy", "dị ứng"],
      ["dosage", "liều lượng"], ["laboratory", "phòng xét nghiệm"], ["vaccine", "vắc-xin"],
      ["therapy", "liệu pháp"], ["emergency", "cấp cứu"], ["ambulance", "xe cấp cứu"],
      ["health plan", "gói bảo hiểm sức khỏe"], ["sick leave", "nghỉ ốm"], ["fitness center", "phòng tập gym"],
      ["ergonomics", "công thái học"], ["posture", "tư thế ngồi"], ["hydration", "bổ sung nước"],
      ["counseling", "tư vấn tâm lý"], ["screening", "tầm soát"], ["record", "hồ sơ bệnh án"],
      ["consultation", "buổi tư vấn bác sĩ"],
    ],
    verbs: CORE_VERBS.slice(0, 15),
    adjs: CORE_ADJS.slice(2, 17),
    advs: [
      ["daily", "hàng ngày"], ["safely", "an toàn"], ["promptly", "kịp thời"],
      ["regularly", "đều đặn"], ["gradually", "dần dần"], ["thoroughly", "kỹ lưỡng"],
      ["calmly", "bình tĩnh"], ["properly", "đúng hướng dẫn"],
    ],
    phrasals: [
      ["get over", "get over / got over / getting over", "hồi phục khỏi bệnh"],
      ["work out", "work out / worked out / working out", "tập thể dục"],
      ["cut down on", "cut down on / cut down on / cutting down on", "giảm bớt"],
      ["check up on", "check up on / checked up on / checking up on", "kiểm tra tình hình"],
      ["pass out", "pass out / passed out / passing out", "ngất xỉu"],
      ["take care of", "take care of / took care of / taking care of", "chăm sóc"],
    ],
    phrases: [
      ["medical clearance", "giấy chứng nhận đủ sức khỏe"], ["annual checkup", "khám sức khỏe định kỳ"],
      ["emergency exit", "lối thoát hiểm"], ["sick day", "ngày nghỉ ốm"],
      ["balanced diet", "chế độ ăn cân bằng"], ["preventive care", "chăm sóc phòng ngừa"],
    ],
  },
  {
    topic: "Pháp lý & Hợp đồng",
    description: "Từ vựng điều khoản hợp đồng, sở hữu trí tuệ, tuân thủ và tranh chấp.",
    nouns: [
      ["contract", "hợp đồng"], ["clause", "điều khoản"], ["agreement", "thỏa thuận"],
      ["addendum", "phụ lục hợp đồng"], ["amendment", "sửa đổi"], ["liability", "trách nhiệm pháp lý"],
      ["indemnity", "sự bồi thường"], ["dispute", "tranh chấp"], ["arbitration", "trọng tài giải quyết"],
      ["regulation", "quy định"], ["statute", "đạo luật"], ["compliance", "sự tuân thủ"],
      ["violation", "sự vi phạm"], ["penalty", "hình phạt, tiền phạt"], ["patent", "bằng sáng chế"],
      ["trademark", "nhãn hiệu"], ["copyright", "bản quyền"], ["license", "giấy phép"],
      ["permit", "giấy phép cấp"], ["attorney", "luật sư"], ["counsel", "cố vấn pháp lý"],
      ["witness", "nhân chứng"], ["settlement", "dàn xếp thỏa thuận"], ["lawsuit", "vụ kiện"],
      ["jurisdiction", "thẩm quyền pháp lý"], ["breach", "vi phạm hợp đồng"], ["renewal", "gia hạn"],
      ["termination", "chấm dứt hợp đồng"], ["warranty", "bảo đảm pháp lý"], ["disclosure", "công bố thông tin"],
      ["privacy", "quyền riêng tư"], ["signature", "chữ ký"], ["notary", "công chứng viên"],
      ["affidavit", "bản khai có tuyên thệ"], ["waiver", "giấy miễn trừ"], ["consent", "sự đồng thuận"],
      ["obligation", "nghĩa vụ"], ["restriction", "hạn chế"], ["ownership", "quyền sở hữu"],
      ["verification", "xác thực pháp lý"],
    ],
    verbs: CORE_VERBS.slice(4, 19),
    adjs: CORE_ADJS.slice(6, 21),
    advs: [
      ["legally", "về mặt pháp lý"], ["strictly", "nghiêm ngặt"], ["formally", "chính thức"],
      ["officially", "chính thức"], ["explicitly", "rõ ràng minh bạch"], ["mutually", "hai bên cùng"],
      ["permanently", "vĩnh viễn"], ["voluntarily", "tự nguyện"],
    ],
    phrasals: [
      ["comply with", "comply with / complied with / complying with", "tuân thủ theo"],
      ["abide by", "abide by / abided by / abiding by", "chấp hành quy định"],
      ["enter into", "enter into / entered into / entering into", "ký kết tham gia"],
      ["back out of", "back out of / backed out of / backing out of", "rút lui khỏi thỏa thuận"],
      ["draw up", "draw up / drew up / drawing up", "lập hợp đồng"],
      ["settle on", "settle on / settled on / settling on", "chốt phương án"],
    ],
    phrases: [
      ["binding agreement", "thỏa thuận có ràng buộc"], ["terms and conditions", "điều khoản và điều kiện"],
      ["non-disclosure", "bảo mật thông tin (NDA)"], ["effective date", "ngày có hiệu lực"],
      ["breach of contract", "vi phạm hợp đồng"], ["without prejudice", "không làm ảnh hưởng quyền lợi"],
    ],
  },
  {
    topic: "Bất động sản & Xây dựng",
    description: "Từ vựng thuê văn phòng, bảo trì tòa nhà, thi công và kiến trúc.",
    nouns: [
      ["lease", "hợp đồng thuê"], ["tenant", "người thuê"], ["landlord", "chủ nhà"],
      ["property", "bất động sản"], ["renovation", "sự cải tạo"], ["remodeling", "sửa sang nâng cấp"],
      ["contractor", "nhà thầu"], ["architect", "kiến trúc sư"], ["blueprint", "bản vẽ thi công"],
      ["foundation", "móng công trình"], ["balcony", "ban công"], ["facade", "mặt tiền"],
      ["courtyard", "sân trong"], ["lobby", "sảnh chính"], ["stairwell", "cầu thang bộ"],
      ["transformer", "biến áp"], ["wiring", "hệ thống dây điện"], ["plumbing", "hệ thống ống nước"],
      ["insulation", "vật liệu cách nhiệt"], ["flooring", "sàn nhà"], ["ceiling", "trần nhà"],
      ["ventilation", "thông gió"], ["thermostat", "bộ điều nhiệt"], ["parking garage", "bãi đỗ xe"],
      ["resurfacing", "trải lại mặt đường"], ["zone", "phân khu quy hoạch"], ["permit", "giấy phép xây dựng"],
      ["appraisal", "định giá"], ["equity", "giá trị ròng"], ["rent", "tiền thuê"],
      ["deposit", "tiền cọc"], ["utilities", "điện nước tiện ích"], ["maintenance", "bảo trì tòa nhà"],
      ["elevator", "thang máy"], ["escalator", "thang cuốn"], ["security desk", "bàn bảo vệ"],
      ["vacancy", "mặt bằng trống"], ["lease renewal", "gia hạn hợp đồng thuê"], ["inspection", "nghiệm thu"],
      ["suite", "văn phòng cho thuê"],
    ],
    verbs: CORE_VERBS.slice(7, 22),
    adjs: CORE_ADJS.slice(7, 22),
    advs: [
      ["spaciously", "rộng rãi"], ["temporarily", "tạm thời"], ["promptly", "kịp thời"],
      ["quietly", "yên tĩnh"], ["safely", "an toàn"], ["permanently", "lâu dài"],
      ["conveniently", "thuận tiện"], ["adjacent", "liền kề"],
    ],
    phrasals: [
      ["move in", "move in / moved in / moving in", "chuyển vào ở/làm"],
      ["move out", "move out / moved out / moving out", "chuyển ra ngoài"],
      ["tear down", "tear down / tore down / tearing down", "phá dỡ"],
      ["put up", "put up / put up / putting up", "dựng lên"],
      ["fix up", "fix up / fixed up / fixing up", "tân trang sửa chữa"],
      ["shut off", "shut off / shut off / shutting off", "ngắt điện/nước"],
    ],
    phrases: [
      ["under construction", "đang thi công"], ["prime location", "vị trí đắc địa"],
      ["commercial space", "mặt bằng thương mại"], ["move-in ready", "sẵn sàng dọn vào"],
      ["suburban site", "khu vực ngoại ô"], ["floor plan", "mặt bằng bố trí"],
    ],
  },
  {
    topic: "Giáo dục & Đào tạo",
    description: "Từ vựng khóa học, hội thảo đào tạo, học bổng, kỹ năng và chứng chỉ.",
    nouns: [
      ["curriculum", "chương trình đào tạo"], ["syllabus", "đề cương môn học"], ["lecture", "bài giảng"],
      ["instructor", "giảng viên"], ["trainee", "học viên thực tập"], ["enrollment", "sự ghi danh"],
      ["registration", "việc đăng ký"], ["tuition", "học phí"], ["scholarship", "học bổng"],
      ["certificate", "chứng chỉ"], ["diploma", "bằng tốt nghiệp"], ["transcript", "bảng điểm"],
      ["module", "học phần"], ["assignment", "bài tập được giao"], ["assessment", "bài kiểm tra đánh giá"],
      ["proficiency", "sự thành thạo"], ["fluency", "sự lưu loát"], ["literacy", "kỹ năng đọc viết/cơ bản"],
      ["campus", "khuôn viên trường"], ["auditorium", "hội trường"], ["library", "thư viện"],
      ["laboratory", "phòng thí nghiệm"], ["workbook", "sách bài tập"], ["textbook", "giáo trình"],
      ["orientation", "buổi định hướng"], ["workshop", "buổi thực hành"], ["graduation", "lễ tốt nghiệp"],
      ["alumni", "cựu học viên"], ["tutor", "gia sư"], ["fellowship", "học bổng nghiên cứu"],
      ["seminar", "chuyên đề"], ["research", "nghiên cứu"], ["journal", "tạp chí khoa học"],
      ["presentation", "bài thuyết trình"], ["feedback", "nhận xét"], ["rubric", "tiêu chí chấm"],
      ["deadline", "hạn nộp bài"], ["attendance", "điểm danh"], ["vocabulary", "từ vựng"],
      ["pronunciation", "phát âm"],
    ],
    verbs: CORE_VERBS.slice(0, 15),
    adjs: CORE_ADJS.slice(0, 15),
    advs: [
      ["diligently", "chăm chỉ"], ["fluently", "trôi chảy"], ["independently", "độc lập"],
      ["clearly", "rõ ràng"], ["carefully", "cẩn thận"], ["accurately", "chính xác"],
      ["actively", "chủ động"], ["steadily", "vững vàng"],
    ],
    phrasals: [
      ["brush up on", "brush up on / brushed up on / brushing up on", "ôn lại kiến thức"],
      ["catch up on", "catch up on / caught up on / catching up on", "bắt kịp bài học"],
      ["drop out", "drop out / dropped out / dropping out", "bỏ học giữa chừng"],
      ["hand out", "hand out / handed out / handing out", "phát tài liệu"],
      ["look up", "look up / looked up / looking up", "tra cứu từ điển"],
      ["figure out", "figure out / figured out / figuring out", "tìm ra cách giải"],
    ],
    phrases: [
      ["hands-on training", "đào tạo thực hành"], ["distance learning", "học từ xa"],
      ["study guide", "tài liệu hướng dẫn học"], ["lifelong learning", "học tập suốt đời"],
      ["pass with distinction", "đỗ loại xuất sắc"], ["sign-in sheet", "danh sách điểm danh"],
    ],
  },
  {
    topic: "Động từ & Từ ghép thông dụng",
    description: "Tổng hợp động từ biến thể, cụm động từ (phrasal verbs) và từ ghép thực chiến.",
    nouns: [
      ["breakthrough", "bước đột phá"], ["drawback", "hạn chế, nhược điểm"], ["outcome", "kết quả đầu ra"],
      ["overview", "tổng quan"], ["feedback", "phản hồi"], ["deadline", "hạn chót"],
      ["turnout", "lượng người tham dự"], ["turnover", "doanh thu / biến động nhân sự"], ["workload", "khối lượng công việc"],
      ["workflow", "quy trình làm việc"], ["benchmark", "mốc chuẩn"], ["backup", "dự phòng"],
      ["cutoff", "mốc giới hạn"], ["layout", "bố cục trình bày"], ["handout", "tài liệu phát tay"],
      ["update", "bản cập nhật"], ["upgrade", "bản nâng cấp"], ["shortcut", "phím tắt / đường tắt"],
      ["countdown", "đếm ngược"], ["downturn", "sự suy giảm"], ["upswing", "đà tăng trở lại"],
      ["timeframe", "khung thời gian"], ["milestone", "cột mốc"], ["guidelines", "nguyên tắc hướng dẫn"],
      ["headcount", "tổng số nhân sự"], ["checklist", "bảng kiểm"], ["spreadsheet", "bảng tính"],
      ["whitepaper", "báo cáo chuyên sâu"], ["roadmap", "lộ trình"], ["framework", "khung triển khai"],
      ["toolkit", "bộ công cụ"], ["snapshot", "ảnh chụp tổng quan"], ["standpoint", "quan điểm"],
      ["viewpoint", "góc nhìn"], ["bottleneck", "điểm nghẽn"], ["footprint", "dấu ấn / phạm vi"],
      ["spotlight", "tâm điểm chú ý"], ["highlight", "điểm nhấn"], ["outreach", "tiếp cận cộng đồng"],
      ["lifespan", "tuổi thọ sử dụng"],
    ],
    verbs: CORE_VERBS.slice(15, 30),
    adjs: CORE_ADJS.slice(15, 30),
    advs: [
      ["overall", "nhìn chung"], ["meanwhile", "trong khi đó"], ["nonetheless", "tuy nhiên"],
      ["therefore", "do đó"], ["furthermore", "hơn nữa"], ["consequently", "hệ quả là"],
      ["subsequently", "sau đó"], ["previously", "trước đây"],
    ],
    phrasals: [
      ["turn down", "turn down / turned down / turning down", "từ chối đề nghị"],
      ["look into", "look into / looked into / looking into", "điều tra xem xét"],
      ["bring forward", "bring forward / brought forward / bringing forward", "đẩy lịch sớm hơn"],
      ["hold on", "hold on / held on / holding on", "chờ máy một chút"],
      ["keep up with", "keep up with / kept up with / keeping up with", "theo kịp tiến độ"],
      ["make up for", "make up for / made up for / making up for", "bù đắp cho"],
      ["run through", "run through / ran through / running through", "lướt nhanh nội dung"],
      ["put forward", "put forward / put forward / putting forward", "đề xuất ý tưởng"],
    ],
    phrases: [
      ["by and large", "nhìn chung"], ["at the latest", "muộn nhất là"],
      ["from scratch", "từ con số không"], ["in line with", "phù hợp với"],
      ["with regard to", "liên quan đến"], ["take into account", "cân nhắc đến"],
    ],
  },
];

type WordInsert = {
  id: string;
  deckId: string;
  term: string;
  wordType: VocabWordType;
  phonetic: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  wordForms: string;
  topic: string;
  isSystem: boolean;
};

function buildTopicWords(spec: TopicSpec, deckId: string): WordInsert[] {
  const words: WordInsert[] = [];
  const seen = new Set<string>();

  const add = (
    term: string,
    wordType: VocabWordType,
    meaningVi: string,
    exampleEn: string,
    exampleVi: string,
    wordForms = "",
    phonetic = ""
  ) => {
    const key = term.trim().toLowerCase();
    if (!key || seen.has(key) || words.length >= WORDS_PER_TOPIC) return;
    seen.add(key);
    words.push({
      id: crypto.randomUUID(),
      deckId,
      term: term.trim(),
      wordType,
      phonetic,
      meaningVi: meaningVi.trim(),
      exampleEn: exampleEn.trim(),
      exampleVi: exampleVi.trim(),
      wordForms: wordForms.trim(),
      topic: spec.topic,
      isSystem: true,
    });
  };

  // 1) Core single nouns
  for (const [en, vi] of spec.nouns) {
    add(
      en,
      en.includes(" ") ? "COMPOUND" : "NOUN",
      vi,
      `Please check the ${en} before Friday.`,
      `Vui lòng kiểm tra ${vi} trước thứ Sáu.`
    );
  }

  // 2) Core verbs (with full verb forms!)
  for (const [base, forms, vi] of spec.verbs) {
    add(
      base,
      "VERB",
      vi,
      `Our team needs to ${base} the plan today.`,
      `Nhóm chúng tôi cần ${vi} kế hoạch hôm nay.`,
      forms
    );
  }

  // 3) Core adjectives & adverbs
  for (const [en, vi] of spec.adjs) {
    add(
      en,
      "ADJ",
      vi,
      `This is a ${en} requirement for all staff.`,
      `Đây là yêu cầu ${vi} cho toàn bộ nhân viên.`
    );
  }
  for (const [en, vi] of spec.advs) {
    add(
      en,
      "ADV",
      vi,
      `The task was handled ${en}.`,
      `Nhiệm vụ đã được xử lý ${vi}.`
    );
  }

  // 4) Phrasal verbs & Phrases
  for (const [term, forms, vi] of spec.phrasals) {
    add(
      term,
      "PHRASAL_VERB",
      vi,
      `Please ${term} this task as soon as possible.`,
      `Vui lòng ${vi} việc này càng sớm càng tốt.`,
      forms
    );
  }
  for (const [en, vi] of spec.phrases) {
    add(
      en,
      "PHRASE",
      vi,
      `The office will handle requests ${en}.`,
      `Văn phòng sẽ xử lý các yêu cầu ${vi}.`
    );
  }

  // 5) Verb + Noun Collocations (rất sát đề TOEIC & thực tế công sở!)
  for (const [vEn, vForms, vVi] of spec.verbs) {
    for (const [nEn, nVi] of spec.nouns) {
      if (words.length >= WORDS_PER_TOPIC) break;
      const article = /^[aeiou]/i.test(nEn) ? "an" : "a";
      add(
        `${vEn} ${article} ${nEn}`,
        "COLLOCATION",
        `${vVi} ${nVi}`,
        `Managers should ${vEn} ${article} ${nEn} every week.`,
        `Quản lý nên ${vVi} ${nVi} mỗi tuần.`,
        vForms
      );
    }
    if (words.length >= WORDS_PER_TOPIC) break;
  }

  // 6) Adjective + Noun Compounds (từ ghép chuẩn xác!)
  for (const [aEn, aVi] of spec.adjs) {
    for (const [nEn, nVi] of spec.nouns) {
      if (words.length >= WORDS_PER_TOPIC) break;
      add(
        `${aEn} ${nEn}`,
        "COMPOUND",
        `${nVi} ${aVi}`,
        `We reviewed the ${aEn} ${nEn} during the meeting.`,
        `Chúng tôi đã xem qua ${nVi} ${aVi} trong cuộc họp.`
      );
    }
    if (words.length >= WORDS_PER_TOPIC) break;
  }

  // 7) Backup: Noun + Verb passive/infinitive phrases to guarantee exact 1,000/topic
  for (const [vEn, vForms, vVi] of CORE_VERBS) {
    for (const [nEn, nVi] of spec.nouns) {
      if (words.length >= WORDS_PER_TOPIC) break;
      add(
        `${vEn} the ${nEn}`,
        "COLLOCATION",
        `${vVi} ${nVi} đó`,
        `Do not forget to ${vEn} the ${nEn} on time.`,
        `Đừng quên ${vVi} ${nVi} đó đúng hạn.`,
        vForms
      );
    }
    if (words.length >= WORDS_PER_TOPIC) break;
  }

  return words;
}

async function main() {
  const existingSystemWords = await prisma.vocabWord.count({
    where: { isSystem: true },
  });
  if (existingSystemWords >= 14500) {
    console.log(
      `Kho từ vựng hệ thống đã có ${existingSystemWords} từ. Bỏ qua seed để tránh nhân đôi.`
    );
    return;
  }

  const t0 = Date.now();
  let totalInserted = 0;

  for (const spec of TOPIC_SPECS) {
    const existingDeck = await prisma.vocabDeck.findFirst({
      where: { sourceType: "SYSTEM", topic: spec.topic },
      select: { id: true, wordCount: true },
    });

    if (existingDeck && existingDeck.wordCount >= WORDS_PER_TOPIC) {
      console.log(`Bỏ qua chủ đề "${spec.topic}" (đã đủ ${existingDeck.wordCount} từ).`);
      totalInserted += existingDeck.wordCount;
      continue;
    }

    const deckId = existingDeck?.id ?? crypto.randomUUID();
    if (!existingDeck) {
      await prisma.vocabDeck.create({
        data: {
          id: deckId,
          userId: null,
          title: `Bộ từ: ${spec.topic}`,
          topic: spec.topic,
          description: spec.description,
          sourceType: "SYSTEM",
          wordCount: WORDS_PER_TOPIC,
        },
      });
    } else {
      await prisma.vocabWord.deleteMany({ where: { deckId } });
    }

    const words = buildTopicWords(spec, deckId);
    for (let i = 0; i < words.length; i += 500) {
      await prisma.vocabWord.createMany({ data: words.slice(i, i + 500) });
    }
    await prisma.vocabDeck.update({
      where: { id: deckId },
      data: { wordCount: words.length },
    });
    totalInserted += words.length;
    console.log(`Đã nạp chủ đề "${spec.topic}": ${words.length} từ/cụm từ.`);
  }

  const typeDist = await prisma.vocabWord.groupBy({
    by: ["wordType"],
    where: { isSystem: true },
    _count: { _all: true },
    orderBy: { wordType: "asc" },
  });

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\nHoàn tất trong ${elapsed}s! Tổng kho từ vựng hệ thống: ${totalInserted} từ.`);
  console.log(
    "Phân bố loại từ:",
    typeDist.map((t) => `${t.wordType}: ${t._count._all}`).join(" · ")
  );
}

main()
  .catch((err) => {
    console.error("Lỗi seed vocab 15000:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
