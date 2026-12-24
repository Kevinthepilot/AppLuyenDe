import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { gradeExam, validateExamJson, type ExamJson } from "./index.ts";

function loadSampleExam(): ExamJson {
  const raw = readFileSync(new URL("../../../examples/sample-exam.json", import.meta.url), "utf8");
  const result = validateExamJson(raw);
  assert.equal(result.success, true);
  return result.data;
}

describe("validateExamJson", () => {
  it("accepts the sample exam JSON", () => {
    const sample = loadSampleExam();
    assert.equal(sample.questions.length, 3);
    assert.equal(sample.schemaVersion, "1.0");
  });

  it("reports Vietnamese error for invalid JSON syntax", () => {
    const result = validateExamJson("{ invalid json");
    assert.equal(result.success, false);
    assert.match(result.errors[0].message, /Không thể đọc cú pháp JSON/);
    assert.equal(result.errors[0].locationLabel, "File JSON");
  });

  it("reports missing scoringTable keys for tf_matrix", () => {
    const sample = loadSampleExam();
    const broken = structuredClone(sample) as unknown as {
      questions: Array<Record<string, unknown>>;
    };
    broken.questions[1].scoringTable = { "0": 0, "1": 0.1, "2": 0.25, "3": 0.5 };

    const result = validateExamJson(broken);
    assert.equal(result.success, false);
    assert.ok(
      result.errors.some(
        (err) =>
          err.locationLabel.includes("Phần II - Câu 1") &&
          err.path.includes("scoringTable.4"),
      ),
    );
  });

  it("reports missing grading config for short_answer", () => {
    const sample = loadSampleExam();
    const broken = structuredClone(sample) as unknown as {
      questions: Array<Record<string, unknown>>;
    };
    delete broken.questions[2].grading;

    const result = validateExamJson(broken);
    assert.equal(result.success, false);
    assert.ok(
      result.errors.some(
        (err) =>
          err.locationLabel.includes("Câu 1") && err.path.includes("grading"),
      ),
    );
  });

  it("reports duplicate question ids", () => {
    const sample = loadSampleExam();
    const broken = structuredClone(sample);
    broken.questions[1].id = broken.questions[0].id;

    const result = validateExamJson(broken);
    assert.equal(result.success, false);
    assert.ok(result.errors.some((err) => err.message.includes("bị trùng lặp")));
  });
});

describe("gradeExam", () => {
  it("grades mcq, tf_matrix, and numeric short_answer using JSON config only", () => {
    const sample = loadSampleExam();
    const result = gradeExam(sample, {
      p1_q1: "A",
      p2_q1: { a: true, b: false, c: false, d: false }, // 3/4 correct => 0.5
      p3_q1: " 0,33 ", // comma decimal separator & trimmed
    });

    assert.equal(result.totalMax, 1.75);
    assert.equal(result.totalEarned, 1.25);

    assert.equal(result.questions[0].earnedPoints, 0.25);
    assert.equal(result.questions[1].earnedPoints, 0.5);
    assert.equal(result.questions[2].earnedPoints, 0.5);
  });

  it("rejects disallowed decimal separator for numeric short_answer", () => {
    const exam: ExamJson = {
      schemaVersion: "1.0",
      title: "Kiểm tra dấu thập phân",
      questions: [
        {
          id: "q1",
          number: 1,
          type: "short_answer",
          prompt: "Nhập 1.5",
          points: 1,
          answer: "1.5",
          grading: {
            mode: "numeric",
            tolerance: 0,
            decimalSeparators: ["."],
            trim: true,
          },
        },
      ],
    };

    const result = gradeExam(exam, { q1: "1,5" });
    assert.equal(result.questions[0].isCorrect, false);
    assert.equal(result.totalEarned, 0);
  });

  it("grades text short_answer with trim, collapseWhitespace, caseSensitive, and acceptedAnswers", () => {
    const exam: ExamJson = {
      schemaVersion: "1.0",
      title: "Kiểm tra text short_answer",
      questions: [
        {
          id: "q1",
          number: 1,
          type: "short_answer",
          prompt: "Thủ đô Việt Nam?",
          points: 2,
          answer: "Hà Nội",
          grading: {
            mode: "text",
            caseSensitive: false,
            trim: true,
            collapseWhitespace: true,
            acceptedAnswers: ["Ha Noi"],
          },
        },
      ],
    };

    assert.equal(gradeExam(exam, { q1: "  hà   nội " }).questions[0].isCorrect, true);
    assert.equal(gradeExam(exam, { q1: "ha noi" }).questions[0].isCorrect, true);
    assert.equal(gradeExam(exam, { q1: "Đà Nẵng" }).questions[0].isCorrect, false);
  });
});
