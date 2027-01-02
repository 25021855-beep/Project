# TOEIC Master VN — Web luyện thi TOEIC Reading & Từ vựng

Ứng dụng luyện thi TOEIC full-stack giao diện tiếng Việt, responsive trên máy tính và điện thoại. Trang chủ (`/`) là giao diện giới thiệu chi tiết có hiệu ứng chuyển tiếp; toàn bộ không gian học tập (`/dashboard`, `/exams`, `/vocab`, `/history`, `/profile`, `/admin`) chỉ mở sau khi đăng nhập.

**Website chính thức**: https://toeic-master-vn.vercel.app

Hiện gồm:
- **Reading (Part 5, 6, 7)**: **5.000 câu hỏi đã duyệt** (`P5: 1.668 · P6: 1.668 · P7: 1.664`). Phần Nghe (**Listening Part 1–4**) được giữ nguyên trong schema DB và có thể bật lại bất cứ lúc nào bằng cách đổi `LISTENING_ENABLED = true` trong [lib/toeic.ts](lib/toeic.ts).
- **Từ vựng kiểu Quizlet (`/vocab`)**: **15.000 từ vựng hệ thống** chia theo **15 chủ đề**, hỗ trợ Flashcard 3D phát âm + lặp lại ngắt quãng **SM-2**, **gắn sao từ khó**, **6 chế độ kiểm tra** (gồm **Dictation**), **4 trò chơi** (`Ghép thẻ`, `Phản xạ nhanh`, `Điền chữ`, `Bắt gà`), tối đa 200 từ/lượt, tự tạo/sửa/xóa bộ từ thủ công, quét file **PDF/TXT/CSV** của giáo viên và **xuất Excel/CSV / In**.
- **Giao diện `shadcn/ui` hiện đại**: thanh tiến độ chuyển trang (`RouteProgressBar`), hiệu ứng chuyển cảnh mượt, bảng điều hướng nhanh **`Ctrl + K`**, ngăn kéo `Sheet` trên điện thoại và hộp thoại xác nhận `ConfirmDialog` đồng bộ.

## Công nghệ sử dụng
- **Next.js 16** (App Router, `proxy.ts`), TypeScript, Tailwind CSS v4, shadcn/ui (Radix UI), Zustand, Zod
- **Supabase Auth & Storage** (`@supabase/supabase-js`, `@supabase/ssr`) — project **`owyzpztsakzjeoqmgqks` (`ap-southeast-1`, Singapore)**
- **Prisma 6** (`prisma@6`, `@prisma/client@6`) kết nối PostgreSQL của Supabase
- **dotenv-cli** để các lệnh Prisma/script đọc trực tiếp `.env.local`
- **Recharts** vẽ biểu đồ tiến bộ và **SheetJS (`xlsx`)** xử lý import/export Excel & CSV

---

## ⚠️ Lưu ý bảo mật quan trọng
1. **KHÔNG commit `.env.local` và `backup/` lên Git** (`.gitignore` đã loại trừ cả hai).
2. **Mật khẩu database có ký tự đặc biệt phải percent-encode** trong `DATABASE_URL` và `DIRECT_URL` và **không bao quanh bởi dấu `[ ]`**.
3. **`SUPABASE_SECRET_KEY`** chỉ dùng ở server ([utils/supabase/server.ts](utils/supabase/server.ts)) và scripts CLI — tuyệt đối không gắn tiền tố `NEXT_PUBLIC_`.

---

## Các lệnh chính

```bash
# Cài dependencies
npm install

# Sinh Prisma Client & chạy migration (bật RLS cho toàn bộ bảng)
npm run prisma:generate
npm run prisma:migrate:deploy

# Tạo private bucket "toeic-media" trên Supabase Storage
npm run setup

# Seed câu hỏi mẫu / mở rộng ngân hàng Reading lên 5.000 câu & từ vựng lên 15.000 từ (idempotent)
npm run seed
npm run seed:reading:5000
npm run seed:vocab:15000

# Chuyển dữ liệu từ thư mục backup/ sang DB mới (idempotent)
npm run migrate:from-backup

# Cấp quyền Admin cho tài khoản
npm run make-admin email-cua-ban@example.com

# Chạy phát triển / build / production
npm run dev
npm run build
npm run start

# Kiểm tra chất lượng & unit test
npm run lint
npx tsc --noEmit
npm test
```

> Lưu ý trên Windows: hãy **tắt `npm run dev`** (`Ctrl+C`) trước khi chạy `npm run prisma:generate` hoặc `npm run build` để tránh lỗi `EPERM` khóa file `query_engine-windows.dll.node`.

---

## Cấu hình Redirect URL trên Supabase Auth
Vào **Supabase Dashboard (`owyzpztsakzjeoqmgqks`) → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (hoặc domain Vercel khi production)
- **Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=/dashboard`
  - `http://localhost:3000/auth/callback?next=/reset-password`
  - `https://<domain-vercel-cua-ban>.vercel.app/auth/callback`
  - `https://<domain-vercel-cua-ban>.vercel.app/**`

---

## Các tính năng chính
- **Tài khoản & Hồ sơ (`/profile`)**: đăng ký, xác nhận email, đăng nhập, đăng xuất, quên/đặt lại mật khẩu, đổi họ tên và đổi mật khẩu trực tiếp.
- **Tạo đề thông minh (`/exams/new`)**:
  - Đề Reading tổng hợp **100 câu (75 phút)**: `P5: 30 · P6: 16 · P7: 54`
  - Mini Reading **40 câu (30 phút)** / **50 câu (38 phút)**
  - Luyện theo **Part 5, 6, 7**, lọc theo **độ khó** và **chủ đề (topic)**, không tách nhóm câu hỏi, ưu tiên câu chưa làm
- **Quản lý đề đã lưu (`/exams`)**: tìm kiếm, lọc theo loại đề, đổi tên, làm lại hoặc xóa đề.
- **Phòng làm bài (`/attempts/[id]`)**:
  - Reading Part 6 & 7 chia **2 cột cuộn độc lập** trên máy tính (xếp dọc trên điện thoại)
  - Part 5 gom **5 câu/trang** gọn gàng, bảng số câu không chồng viền
  - Phím tắt: `←`/`→` chuyển trang, `A`/`B`/`C`/`D` (hoặc `1`/`2`/`3`/`4`) chọn nhanh đáp án, `F` đánh dấu xem lại
  - Tự lưu `400ms` + sao lưu `localStorage` + `flushSave` khi nhấn **Thoát**, đồng hồ đồng bộ giờ server & tự nộp khi hết giờ
- **Kết quả & Thống kê (`/attempts/[id]/result`, `/history`)**:
  - Chấm điểm server, quy đổi **điểm Reading ước tính (5–495)**, phân trang xem lại 20 câu/trang, lọc đúng/sai/đánh dấu/theo Part, xem đoạn đôi `passage2`/`passage3`, biểu đồ tiến bộ và làm lại câu sai
- **Quản trị (`/admin`)**: tab **Ngân hàng câu hỏi** (phân trang thật từ PostgreSQL, upload ảnh/MP3 riêng tư bằng Signed URL, nhập Excel/CSV) & tab **Kho từ vựng hệ thống** (thêm/sửa/xóa từ vựng theo chủ đề).
- **Bảo mật & độ ổn định**: RLS trên cả 10 bảng nghiệp vụ (gồm `vocab_decks`, `vocab_words`, `vocab_progress`), không lộ đáp án trước khi nộp, chống nộp trùng bài thi nguyên tử, rate-limit API nhạy cảm, HSTS + CSP trong `vercel.json`, `sitemap.xml`, `robots.txt`, PWA `manifest.webmanifest`, ảnh chia sẻ `opengraph-image`, Vercel Web Analytics & Speed Insights, trang lỗi/404 tiếng Việt tùy chỉnh.

---

## Triển khai chính thức lên Internet (Vercel + Supabase)

Dự án đã được cấu hình sẵn [`vercel.json`](vercel.json) chạy ở region **`sin1` (Singapore)** để trùng vùng với Supabase **`ap-southeast-1` (Singapore)**, giúp tốc độ phản hồi DB nhanh nhất.

1. **Đẩy code mới lên GitHub** (không commit `.env.local` và `backup/`):
   ```bash
   git add .
   git commit -m "feat: vocab Quizlet, landing page animations, and production config"
   git push origin main
   ```
2. **Tạo project trên [Vercel](https://vercel.com/new)**:
   - Chọn repository `25021855-beep/Project` (Framework tự nhận diện **Next.js**).
   - Trong **Environment Variables**, thêm toàn bộ biến giống `.env.local`:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     - `SUPABASE_SECRET_KEY`
     - `DATABASE_URL` *(dùng pooler port `6543` với `?pgbouncer=true&sslmode=require`)*
     - `DIRECT_URL` *(dùng port `5432` với `?sslmode=require`)*
     - `SUPABASE_STORAGE_BUCKET` = `toeic-media`
     - `NEXT_PUBLIC_SITE_URL` = `https://<ten-mien-cua-ban>.vercel.app`
   - Bấm **Deploy**. Vercel tự chạy `postinstall` (`prisma generate`) và `build` (`prisma generate && next build`).
3. **Cập nhật URL trên Supabase Auth** (`owyzpztsakzjeoqmgqks` → Authentication → URL Configuration):
   - Đổi **Site URL** thành `https://<ten-mien-cua-ban>.vercel.app`.
   - Thêm Redirect URLs:
     - `https://<ten-mien-cua-ban>.vercel.app/auth/callback`
     - `https://<ten-mien-cua-ban>.vercel.app/**`
4. **Kiểm tra sau khi deploy**: mở domain thật ở cửa sổ ẩn danh, kiểm tra trang `/`, đăng nhập/đăng ký, `/dashboard`, `/exams`, `/vocab`, `/sitemap.xml` và `/robots.txt`.
