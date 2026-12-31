# TOEIC Master VN — Web luyện thi TOEIC Listening & Reading

Ứng dụng luyện thi TOEIC Listening & Reading full-stack giao diện tiếng Việt, responsive trên máy tính và điện thoại.

## Công nghệ sử dụng
- **Next.js 16** (App Router, `proxy.ts`), TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Zustand, Zod
- **Supabase Auth & Storage** (`@supabase/supabase-js`, `@supabase/ssr`)
- **Prisma 6** (`prisma@6`, `@prisma/client@6`) kết nối PostgreSQL của Supabase
- **dotenv-cli** để các lệnh Prisma/script đọc trực tiếp `.env.local`
- **Recharts** vẽ biểu đồ tiến bộ và **SheetJS (`xlsx`)** xử lý import/export Excel & CSV

---

## ⚠️ Lưu ý bảo mật quan trọng trước khi chạy
1. **KHÔNG commit `.env.local` lên Git** (`.gitignore` đã loại trừ `.env.local` và `.env*.local`).
2. **Mật khẩu database có ký tự đặc biệt phải percent-encode** trong `DATABASE_URL` và `DIRECT_URL`:
   - `@` → `%40`, `#` → `%23`, `:` → `%3A`, `/` → `%2F`, `?` → `%3F`, `%` → `%25`, `&` → `%26`, `+` → `%2B`, `=` → `%3D`, `!` → `%21`
   - Ví dụ: mật khẩu `My@Pass#1` → `My%40Pass%231`
3. **`SUPABASE_SECRET_KEY`** chỉ được dùng ở server (`utils/supabase/server.ts`) và scripts CLI (`scripts/setup.ts`, `scripts/make-admin.ts`). Tuyệt đối không gắn tiền tố `NEXT_PUBLIC_`.

---

## Các bước cài đặt & chạy cục bộ

### 1. Cài dependencies
```bash
npm install
```

### 2. Điền biến môi trường trong `.env.local`
File `.env.local` đã được tạo sẵn từ mẫu `.env.example`. Hãy điền:
- `SUPABASE_SECRET_KEY`: lấy trong **Supabase Dashboard → Settings → API Keys** (secret key `sb_secret_...` hoặc service_role).
- `[MẬT-KHẨU]` trong `DATABASE_URL` và `DIRECT_URL`: mật khẩu database PostgreSQL (đã percent-encode nếu có ký tự đặc biệt).

### 3. Chạy Prisma generate & migrate (tạo bảng + bật RLS cho mọi bảng)
```bash
npm run prisma:generate
npm run prisma:migrate:deploy
```
*(Nếu bạn muốn tạo migration mới khi sửa schema: `npm run prisma:migrate:dev`)*

### 4. Tạo private bucket `toeic-media` trên Supabase Storage
```bash
npm run setup
```

### 5. Seed dữ liệu câu hỏi mẫu tự soạn (cả 7 Part)
```bash
npm run seed
```
Seed tạo sẵn **66 câu hỏi đã duyệt** (tự soạn, không sao chép ETS):
- Part 1: 6 câu đơn
- Part 2: 10 câu đơn (3 đáp án A–C)
- Part 3: 3 nhóm × 3 = 9 câu
- Part 4: 2 nhóm × 3 = 6 câu
- Part 5: 12 câu đơn
- Part 6: 2 nhóm × 4 = 8 câu
- Part 7: 5 nhóm (3 + 3 + 3 + 4 + 2 = 15 câu, gồm đoạn đơn và đoạn đôi)

Ảnh và audio mẫu dùng `placeholder:...` được phục vụ bởi `/api/media/placeholder` (SVG & WAV hợp lệ) để chạy thử ngay mà không cần upload file thật. Sau đó Admin có thể thay bằng ảnh/MP3 thật qua Supabase Storage.

### 6. Chạy ứng dụng
```bash
npm run dev
```
Mở `http://localhost:3000`.

### 7. Cấp quyền Admin cho tài khoản của bạn
1. Đăng ký và xác nhận email trên web, sau đó đăng nhập 1 lần (hệ thống tự tạo dòng trong bảng `profiles`).
2. Chạy lệnh:
```bash
npm run make-admin email-cua-ban@example.com
```
3. Truy cập `/admin` để quản lý ngân hàng câu hỏi, upload ảnh/MP3 và nhập Excel/CSV.

---

## Cấu hình Redirect URL trên Supabase Auth
Vào **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (hoặc domain Vercel khi production)
- **Redirect URLs**: thêm tất cả URL sau:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=/dashboard`
  - `http://localhost:3000/auth/callback?next=/reset-password`
  - `https://<domain-vercel-cua-ban>.vercel.app/auth/callback`
  - `https://<domain-vercel-cua-ban>.vercel.app/**`

---

## Deploy lên Vercel
1. Đẩy mã nguồn lên GitHub (đảm bảo **không** có `.env.local`).
2. Import repository vào Vercel.
3. Cấu hình Environment Variables trên Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `DATABASE_URL` (pooler port `6543`, có `?pgbouncer=true`)
   - `DIRECT_URL` (port `5432`)
   - `SUPABASE_STORAGE_BUCKET=toeic-media`
   - `NEXT_PUBLIC_SITE_URL=https://<domain-cua-ban>.vercel.app`
4. Lệnh build mặc định `npm run build` đã chạy sẵn `prisma generate && next build`.
5. Sau khi deploy, cập nhật Redirect URLs trên Supabase sang domain Vercel.

---

## Các quyết định thiết kế đã tự chọn
- **Thư viện giao diện**: Xây dựng bộ component shadcn/ui tương thích Tailwind v4 + Radix UI trực tiếp trong `components/ui/` kèm `NativeSelect` gọn nhẹ để tránh xung đột portal trên mobile.
- **Audio/Ảnh placeholder**: Dùng prefix `placeholder:image:...` và `placeholder:audio:...` ánh xạ qua `/api/media/placeholder` trả về ảnh SVG và file WAV PCM hợp lệ (5 giây có âm báo đầu/cuối) để test luồng phát audio/tua/nghe 1 lần ngay cả khi chưa upload file thật.
- **Chế độ thi (`EXAM`)**: Khóa thanh tua và đánh dấu audio đã phát cả trong Zustand store lẫn `localStorage` để tránh vô tình bấm phát lại khi tải lại trang.
- **Tạo đề không tách nhóm**: Thuật toán dùng quy hoạch động subset-sum (`lib/exam-generator.ts`) ưu tiên các nhóm người dùng chưa từng làm trước, sau đó chọn tổ hợp nhóm nguyên vẹn đạt đúng số câu yêu cầu. Nếu thiếu câu hoặc lệch kích thước nhóm sẽ báo chi tiết từng Part.
- **Mini Test**: Hỗ trợ 2 cấu hình sẵn 50 câu (~35 phút) và 100 câu (~60 phút). Dữ liệu seed mặc định (66 câu) đủ tạo ngay Mini Test 50 câu.
- **Full Test 200 câu**: Cần nạp thêm câu hỏi đã duyệt để đạt đủ P1: 6, P2: 25, P3: 39, P4: 30, P5: 30, P6: 16, P7: 54 (có thể dùng tính năng Nhập Excel/CSV trong `/admin`).
- **Quy đổi điểm 10–990**: Bảng quy đổi nằm trong `lib/toeic-score.ts`, được ghi chú rõ ràng trên giao diện là **điểm ước tính tham khảo**.
- **Bảo mật dữ liệu trước khi nộp**: Trang `/attempts/[id]` và API `GET /api/attempts/[id]` tuyệt đối không `select` các cột `correctOption`, `explanation`, `audioScript`, `isCorrect` khi `status !== 'SUBMITTED'`.
- **Row Level Security (RLS)**: File migration bật RLS trên cả 7 bảng (`profiles`, `question_groups`, `questions`, `exams`, `exam_questions`, `attempts`, `attempt_answers`). Các bảng ngân hàng câu hỏi không mở policy cho `anon`/`authenticated` qua PostgREST để tránh lộ đáp án.
- **Làm lại câu sai**: Tạo đề `WRONG_RETRY` ở chế độ luyện (`PRACTICE`) để học viên được tua audio và rà soát lại các câu từng làm sai.
