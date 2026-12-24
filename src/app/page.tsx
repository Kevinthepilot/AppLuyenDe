export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-blue-600">
          Giai đoạn 1 · Khởi tạo dự án
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          App Luyện Đề theo format BGD&amp;ĐT
        </h1>
        <p className="mt-3 text-slate-600">
          Hỗ trợ 3 dạng câu hỏi: trắc nghiệm 4 lựa chọn (<code>mcq</code>),
          đúng/sai 4 mệnh đề (<code>tf_matrix</code>), và trả lời ngắn (
          <code>short_answer</code>).
        </p>

        <ul className="mt-6 space-y-2 text-sm text-slate-700">
          <li>• Nạp đề từ file JSON theo format chuẩn (validate bằng Zod).</li>
          <li>• Quản lý đề thi: đặt tên, xem danh sách, xoá đề.</li>
          <li>• Làm bài và chấm điểm tự động theo cấu hình trong file đề.</li>
          <li>• Lưu và xem lại lịch sử kết quả làm bài.</li>
        </ul>
      </div>
    </main>
  );
}
