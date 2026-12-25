# App Luyện Đề BGD&ĐT

Ứng dụng web luyện đề thi theo format mới của BGD&ĐT Việt Nam, hỗ trợ 3 dạng câu hỏi:
- `mcq`: Trắc nghiệm 4 lựa chọn (A/B/C/D)
- `tf_matrix`: Đúng/Sai 4 mệnh đề (a/b/c/d)
- `short_answer`: Trả lời ngắn

Giao diện sử dụng **Tiếng Việt**. Toàn bộ quy tắc chấm điểm được đọc từ file JSON đề thi nạp vào (**data-driven grading**, không hardcode barem).

## Tech Stack
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS (host trên Vercel)
- **Database**: PostgreSQL (**Neon**) + **Drizzle ORM**
- **Validation**: Zod (validate cấu trúc JSON nạp đề, báo lỗi Tiếng Việt chi tiết)
- **Math rendering**: **KaTeX** (hiển thị công thức LaTeX trong đề và lời giải)

## Lộ trình phát triển (PR-Gated)

Mỗi stage được làm trên một nhánh riêng, kiểm tra đầy đủ (`lint`, `tsc`, `build`), mở Pull Request và chờ duyệt/merge trước khi chuyển sang stage tiếp theo.

### Stage 1 — Khởi tạo dự án & Roadmap (`chore/stage-1-bootstrap`)
- Khởi tạo khung Next.js (App Router), TypeScript, Tailwind CSS, ESLint.
- Thiết lập `.gitignore`, `.env.example` (chỉ khai báo tên biến `DATABASE_URL`).
- Giao diện trang chủ Tiếng Việt tối giản.
- Tài liệu roadmap trong `README.md`.

### Stage 2 — Schema JSON chuẩn, Validator (Zod) & Engine chấm điểm
- Định nghĩa schema JSON chuẩn cho 3 dạng câu hỏi (`mcq`, `tf_matrix`, `short_answer`), bao gồm cấu hình chấm điểm và dung sai/chuẩn hóa.
- Viết validator bằng Zod trả về lỗi Tiếng Việt rõ vị trí câu/trường bị sai.
- Viết engine chấm điểm thuần túy (data-driven, không hardcode barem).
- Thêm file đề mẫu (`examples/sample-exam.json`) và unit test cho validator/grader.

### Stage 3 — Thiết lập Database (Neon PostgreSQL + Drizzle)
- Cấu hình Drizzle ORM kết nối Neon PostgreSQL qua `DATABASE_URL`.
- Thiết kế schema bảng `exams` và `attempts`.
- Tạo cấu hình migration/push schema.

### Stage 4 — Nạp đề & Quản lý đề
- API routes và giao diện Tiếng Việt để upload file JSON đề thi.
- Hiển thị lỗi validate rõ ràng khi file JSON không hợp lệ.
- Chức năng đặt tên đề, xem danh sách đề đã nạp và xoá đề.

### Stage 5 — Làm bài, Hiển thị KaTeX & Chấm điểm tự động
- Tích hợp **KaTeX** để render công thức toán học LaTeX trong câu hỏi, đáp án và lời giải.
- Giao diện làm bài cho 3 dạng câu hỏi (`mcq`, `tf_matrix`, `short_answer`).
- Nộp bài, chấm điểm tự động ở server, lưu kết quả vào DB và hiển thị trang xem kết quả chi tiết.

### Stage 6 — Lịch sử kết quả làm bài & Hoàn thiện
- Trang xem danh sách lịch sử làm bài (toàn bộ và theo từng đề).
- Xem lại chi tiết bài làm và đáp án của từng lần làm.
- Rà soát UX, xử lý lỗi biên và tài liệu triển khai lên Vercel.

### Stage 7A — Hệ thống User đơn giản (Backend & Database)
- Thêm bảng `users`, cột `ownerId` cho `exams` và `userId` cho `attempts`.
- Auth `username` + `password` gọn nhẹ dùng `node:crypto` (`scryptSync` + salt + HTTP-only cookie ký HMAC-SHA256 qua `AUTH_SECRET`).
- API `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`.

### Stage 7B — Giao diện Đăng nhập/Đăng ký & Áp dụng quyền
- Trang `/login` (2 tab Đăng nhập / Đăng ký), header hiện user & nút Đăng xuất.
- Kho đề dùng chung; chỉ người tạo (`ownerId`) được đổi tên/xoá đề; lịch sử làm bài riêng theo từng user.

## Phạm vi ngoài MVP (Out of Scope)
- Không OCR ảnh/PDF.
- Không rich-text editor.
- Không email verification / 2FA / reset password.

## Chạy ở môi trường local

```bash
npm install
cp .env.example .env.local
# Điền DATABASE_URL của Neon (Pooled connection) vào .env.local
npm run db:push
npm run dev
```

### Lệnh Database (Drizzle)
- `npm run db:generate`: Sinh file migration vào thư mục `drizzle/`
- `npm run db:push`: Đẩy schema trực tiếp lên Neon PostgreSQL

## Triển khai lên Vercel
1. Kết nối repository GitHub này với một project trên Vercel.
2. Vào **Project Settings → Environment Variables**, thêm `DATABASE_URL` (Neon Pooled connection string) và `AUTH_SECRET` (chuỗi ngẫu nhiên bất kỳ dùng để ký cookie session).
3. Deploy từ nhánh `main`. Schema PostgreSQL đã được đẩy bằng `npm run db:push`.

## Lệnh kiểm tra bắt buộc trước khi commit

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Quy ước Git & Biến môi trường
- Không commit/push trực tiếp lên `main`; tạo branch riêng (`feat/`, `fix/`, `docs/`, `chore/`).
- Sử dụng Conventional Commits.
- Không commit `.env`, `.env.local` hay connection string; luôn cập nhật tên biến mới vào `.env.example`.
