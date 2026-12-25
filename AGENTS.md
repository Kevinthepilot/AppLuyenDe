# AGENTS.md — Hướng dẫn cho AI Coding Agent

## 1. Project Overview
Xây dựng web app luyện đề thi theo format mới của BGD&ĐT Việt Nam, hỗ trợ 3 dạng câu hỏi: `mcq` (trắc nghiệm 4 lựa chọn), `tf_matrix` (Đúng/Sai 4 mệnh đề), và `short_answer` (trả lời ngắn).

- **MVP**: Người dùng nạp đề (file JSON theo format chuẩn) → Quản lý đề (đặt tên, xem danh sách, xoá) → Làm bài, chấm điểm tự động → Lưu lịch sử kết quả làm bài.
- **Ngôn ngữ giao diện (UI)**: Tiếng Việt.
- **Out of Scope**: Không làm OCR ảnh/PDF, không rich-text editor, không email/2FA/reset password, và không tự bịa thêm tính năng ngoài yêu cầu. (User system đơn giản `username` + `password` được bổ sung từ Stage 7 theo yêu cầu người dùng.)

## 2. Tech Stack & Hosting
- **Framework**: Next.js (App Router) + TypeScript + Tailwind CSS (host trên **Vercel**).
- **Database**: PostgreSQL (**Neon** hoặc **Supabase**) + ORM (Prisma hoặc Drizzle — chốt 1 loại từ đầu). *KHÔNG dùng SQLite vì Vercel có filesystem tạm thời.*
- **Validation**: Zod (validate cấu trúc file JSON khi nạp đề).
- **Math rendering**: **KaTeX** (nhẹ, render nhanh công thức LaTeX; dùng thay cho MathJax).

## 3. Data & Grading Rules
- **Validate chặt chẽ**: Kiểm tra file JSON nạp đề bằng Zod, trả về thông báo lỗi Tiếng Việt rõ vị trí câu/trường bị sai.
- **Data-driven grading**: App **KHÔNG hardcode** barem điểm BGD&ĐT. Mọi quy tắc chấm điểm (điểm từng câu, thang điểm theo số ý đúng của `tf_matrix`, quy tắc chuẩn hóa/dung sai cho `short_answer`) phải đọc từ cấu hình trong chính file JSON nạp vào.
- Nếu file JSON thiếu trường bắt buộc cho việc chấm điểm, validator phải báo lỗi để người dùng sửa — không tự suy diễn.

## 4. Development Workflow (PR-Gated)
- **KHÔNG làm tất cả cùng lúc.** Chia nhỏ dự án thành nhiều stage và mô tả rõ từng stage trong `README.md`.
- Thực hiện đúng phạm vi của **1 stage** hiện tại.
- Trước khi viết code cho mỗi stage, liệt kê ngắn gọn các file dự định tạo/sửa và xác nhận phạm vi không quá lớn; nếu vượt quá ~5–7 file logic chính thì đề xuất tách nhỏ stage.
- Chạy đầy đủ lệnh kiểm tra (Mục 5) trước khi commit.
- Push branch lên GitHub, mở Pull Request và **DỪNG LẠI** chờ người dùng review/approve/merge trước khi chuyển sang stage tiếp theo.

## 5. Verification Commands
Trước khi commit hoặc báo hoàn thành stage, bắt buộc chạy và đảm bảo không lỗi:
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

## 6. Git & Security
- **Branching**: KHÔNG commit hoặc push trực tiếp lên `main`. Tạo branch riêng cho từng task (`feat/`, `fix/`, `docs/`, `chore/`).
- **Commit**: Dùng **Conventional Commits** (ví dụ: `feat: add json exam importer`, `docs: update roadmap in README`).
- **Secrets**: KHÔNG commit `.env`, API keys hay connection strings; luôn cập nhật tên biến mới vào `.env.example`.

## 7. Communication
- Luôn hỏi lại người dùng khi thiếu thông tin, yêu cầu chưa rõ ràng, hoặc cần quyết định ảnh hưởng đến kiến trúc/database.
- Khi cần cài thêm thư viện (dependency) mới, nêu rõ lý do và hỏi trước khi cài.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
