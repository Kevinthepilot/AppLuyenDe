"use client";

import { useState } from "react";

const SAMPLE_JSON = `{
  "schemaVersion": "1.0",
  "title": "Đề luyện tập Toán học - Mẫu",
  "description": "Đề mẫu minh họa đủ 3 dạng câu hỏi kèm công thức LaTeX.",
  "questions": [
    {
      "id": "p1_q1",
      "part": "I",
      "number": 1,
      "type": "mcq",
      "prompt": "Đạo hàm của hàm số $y = x^2 + 3x$ là:",
      "points": 0.25,
      "options": [
        { "key": "A", "text": "$2x + 3$" },
        { "key": "B", "text": "$x + 3$" },
        { "key": "C", "text": "$2x$" },
        { "key": "D", "text": "$x^2 + 3$" }
      ],
      "answer": "A",
      "explanation": "Áp dụng công thức đạo hàm cơ bản: $(x^2 + 3x)' = 2x + 3$."
    },
    {
      "id": "p2_q1",
      "part": "II",
      "number": 1,
      "type": "tf_matrix",
      "prompt": "Xét hàm số $y = x^2 - 2x$:",
      "scoringTable": { "0": 0, "1": 0.1, "2": 0.25, "3": 0.5, "4": 1.0 },
      "statements": [
        { "key": "a", "text": "Đồ thị có đỉnh tại $(1; -1)$.", "answer": true },
        { "key": "b", "text": "Hàm số đồng biến trên $(-\\\\infty; 1)$.", "answer": false },
        { "key": "c", "text": "Đồ thị cắt trục tung tại $(0; 0)$.", "answer": true },
        { "key": "d", "text": "Giá trị nhỏ nhất của hàm số bằng $-2$.", "answer": false }
      ],
      "explanation": "Hàm số đạt cực tiểu tại $x = 1$ với $y = -1$."
    },
    {
      "id": "p3_q1",
      "part": "III",
      "number": 1,
      "type": "short_answer",
      "prompt": "Tính giá trị gần đúng của $\\\\frac{1}{3}$ (làm tròn 2 chữ số thập phân).",
      "points": 0.5,
      "answer": "0.33",
      "grading": {
        "mode": "numeric",
        "tolerance": 0.005,
        "decimalSeparators": [".", ","],
        "trim": true
      },
      "explanation": "$\\\\frac{1}{3} \\\\approx 0.33$."
    }
  ]
}`;

export function JsonFormatGuide() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SAMPLE_JSON);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    const blob = new Blob([SAMPLE_JSON], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sample-exam.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      <summary className="cursor-pointer font-medium text-slate-900">
        Xem hướng dẫn cấu trúc file JSON đề thi &amp; file mẫu
      </summary>

      <div className="mt-3 space-y-3">
        <div>
          <p className="font-semibold text-slate-800">Trường bắt buộc ở cấp đề thi:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>
              <code>schemaVersion</code>: hiện bắt buộc là <code>&quot;1.0&quot;</code>.
            </li>
            <li>
              <code>title</code>: tên đề thi (chuỗi không rỗng).
            </li>
            <li>
              <code>questions</code>: mảng có ít nhất 1 câu hỏi (mỗi câu có <code>id</code> không trùng lặp, <code>number</code> nguyên dương, <code>prompt</code>, <code>type</code>; tuỳ chọn <code>part</code>, <code>explanation</code>).
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-slate-800">3 dạng câu hỏi hỗ trợ (không hardcode barem):</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>
              <strong><code>mcq</code></strong> (Trắc nghiệm 4 lựa chọn): bắt buộc <code>points</code> (&gt; 0), đúng 4 phương án <code>options</code> với khóa <code>A</code>, <code>B</code>, <code>C</code>, <code>D</code>, và <code>answer</code>.
            </li>
            <li>
              <strong><code>tf_matrix</code></strong> (Đúng/Sai 4 mệnh đề): bắt buộc <code>scoringTable</code> có đủ 5 khóa <code>&quot;0&quot;</code>..<code>&quot;4&quot;</code>, và đúng 4 mệnh đề <code>statements</code> với khóa <code>a</code>, <code>b</code>, <code>c</code>, <code>d</code> (<code>answer</code> là <code>true</code>/<code>false</code>).
            </li>
            <li>
              <strong><code>short_answer</code></strong> (Trả lời ngắn): bắt buộc <code>points</code> (&gt; 0), <code>answer</code> và <code>grading</code>:
              <br />
              • <code>mode: &quot;numeric&quot;</code> → cần <code>tolerance</code> (≥ 0), <code>decimalSeparators</code> (<code>&quot;.&quot;</code> / <code>&quot;,&quot;</code>), <code>trim</code>.
              <br />
              • <code>mode: &quot;text&quot;</code> → cần <code>caseSensitive</code>, <code>trim</code>, <code>collapseWhitespace</code> (tuỳ chọn <code>acceptedAnswers</code>).
            </li>
          </ul>
        </div>

        <div>
          <p className="font-semibold text-slate-800">Công thức toán học (KaTeX):</p>
          <p className="mt-0.5">
            Dùng <code>$...$</code> cho công thức cùng dòng và <code>$$...$$</code> cho công thức riêng dòng trong <code>prompt</code>, <code>text</code>, <code>explanation</code>. Nhớ escape dấu gạch chéo trong JSON (ví dụ: <code>\\frac&#123;1&#125;&#123;3&#125;</code>).
          </p>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">Ví dụ JSON chuẩn:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {copied ? "Đã copy!" : "Copy JSON mẫu"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
              >
                Tải file mẫu
              </button>
            </div>
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800">
            <code>{SAMPLE_JSON}</code>
          </pre>
        </div>
      </div>
    </details>
  );
}
