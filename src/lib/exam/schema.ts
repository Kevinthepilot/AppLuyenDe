import { z } from "zod";

const nonEmptyString = (fieldLabel: string) =>
  z.string({ error: `${fieldLabel} phải là chuỗi văn bản.` }).trim().min(1, `${fieldLabel} không được để trống.`);

const nonNegativeNumber = (fieldLabel: string) =>
  z
    .number({ error: `${fieldLabel} phải là số.` })
    .finite(`${fieldLabel} phải là số hữu hạn.`)
    .min(0, `${fieldLabel} không được âm.`);

const positiveNumber = (fieldLabel: string) =>
  z
    .number({ error: `${fieldLabel} phải là số.` })
    .finite(`${fieldLabel} phải là số hữu hạn.`)
    .gt(0, `${fieldLabel} phải lớn hơn 0.`);

const mcqKeySchema = z.enum(["A", "B", "C", "D"], {
  error: "Khóa đáp án trắc nghiệm phải là một trong: A, B, C, D.",
});

const tfKeySchema = z.enum(["a", "b", "c", "d"], {
  error: "Khóa mệnh đề Đúng/Sai phải là một trong: a, b, c, d.",
});

const baseQuestionSchema = z.object({
  id: nonEmptyString("Mã câu hỏi (id)"),
  part: nonEmptyString("Phần (part)").optional(),
  number: z
    .number({ error: "Số thứ tự câu (number) phải là số nguyên dương." })
    .int("Số thứ tự câu (number) phải là số nguyên.")
    .positive("Số thứ tự câu (number) phải lớn hơn 0."),
  prompt: nonEmptyString("Nội dung câu hỏi (prompt)"),
  explanation: z.string({ error: "Lời giải (explanation) phải là chuỗi văn bản." }).optional(),
});

export const mcqOptionSchema = z.object({
  key: mcqKeySchema,
  text: nonEmptyString("Nội dung phương án"),
});

export const mcqQuestionSchema = baseQuestionSchema
  .extend({
    type: z.literal("mcq"),
    points: positiveNumber("Điểm câu hỏi (points)"),
    options: z
      .array(mcqOptionSchema, { error: "Danh sách phương án (options) phải là mảng." })
      .length(4, "Câu trắc nghiệm (mcq) phải có đúng 4 phương án A, B, C, D."),
    answer: mcqKeySchema,
  })
  .superRefine((question, ctx) => {
    const seenKeys = new Set<string>();
    for (const [index, option] of question.options.entries()) {
      if (seenKeys.has(option.key)) {
        ctx.addIssue({
          code: "custom",
          path: ["options", index, "key"],
          message: `Khóa phương án "${option.key}" bị trùng lặp.`,
        });
      }
      seenKeys.add(option.key);
    }

    for (const requiredKey of ["A", "B", "C", "D"] as const) {
      if (!seenKeys.has(requiredKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: `Thiếu phương án "${requiredKey}".`,
        });
      }
    }
  });

export const tfStatementSchema = z.object({
  key: tfKeySchema,
  text: nonEmptyString("Nội dung mệnh đề"),
  answer: z.boolean({ error: "Đáp án mệnh đề (answer) phải là true hoặc false." }),
});

export const tfScoringTableSchema = z.object(
  {
    "0": nonNegativeNumber("Thang điểm cho 0 ý đúng"),
    "1": nonNegativeNumber("Thang điểm cho 1 ý đúng"),
    "2": nonNegativeNumber("Thang điểm cho 2 ý đúng"),
    "3": nonNegativeNumber("Thang điểm cho 3 ý đúng"),
    "4": nonNegativeNumber("Thang điểm cho 4 ý đúng"),
  },
  {
    error: "Cấu hình scoringTable bắt buộc phải có đủ 5 khóa: \"0\", \"1\", \"2\", \"3\", \"4\".",
  },
);

export const tfMatrixQuestionSchema = baseQuestionSchema
  .extend({
    type: z.literal("tf_matrix"),
    scoringTable: tfScoringTableSchema,
    statements: z
      .array(tfStatementSchema, { error: "Danh sách mệnh đề (statements) phải là mảng." })
      .length(4, "Câu Đúng/Sai (tf_matrix) phải có đúng 4 mệnh đề a, b, c, d."),
  })
  .superRefine((question, ctx) => {
    const seenKeys = new Set<string>();
    for (const [index, statement] of question.statements.entries()) {
      if (seenKeys.has(statement.key)) {
        ctx.addIssue({
          code: "custom",
          path: ["statements", index, "key"],
          message: `Khóa mệnh đề "${statement.key}" bị trùng lặp.`,
        });
      }
      seenKeys.add(statement.key);
    }

    for (const requiredKey of ["a", "b", "c", "d"] as const) {
      if (!seenKeys.has(requiredKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["statements"],
          message: `Thiếu mệnh đề "${requiredKey}".`,
        });
      }
    }
  });

const numericGradingSchema = z.object({
  mode: z.literal("numeric"),
  tolerance: nonNegativeNumber("Dung sai (tolerance)"),
  decimalSeparators: z
    .array(z.enum([".", ","], { error: "Dấu thập phân chỉ chấp nhận \".\" hoặc \",\"." }), {
      error: "decimalSeparators phải là mảng.",
    })
    .min(1, "decimalSeparators phải có ít nhất 1 dấu thập phân."),
  trim: z.boolean({ error: "trim phải là true hoặc false." }),
});

const textGradingSchema = z.object({
  mode: z.literal("text"),
  caseSensitive: z.boolean({ error: "caseSensitive phải là true hoặc false." }),
  trim: z.boolean({ error: "trim phải là true hoặc false." }),
  collapseWhitespace: z.boolean({ error: "collapseWhitespace phải là true hoặc false." }),
  acceptedAnswers: z
    .array(nonEmptyString("Đáp án chấp nhận"), { error: "acceptedAnswers phải là mảng chuỗi." })
    .min(1, "acceptedAnswers nếu khai báo thì phải có ít nhất 1 giá trị.")
    .optional(),
});

export const shortAnswerGradingSchema = z.discriminatedUnion("mode", [
  numericGradingSchema,
  textGradingSchema,
]);

export const shortAnswerQuestionSchema = baseQuestionSchema
  .extend({
    type: z.literal("short_answer"),
    points: positiveNumber("Điểm câu hỏi (points)"),
    answer: nonEmptyString("Đáp án đúng (answer)"),
    grading: shortAnswerGradingSchema,
  })
  .superRefine((question, ctx) => {
    if (question.grading.mode === "numeric") {
      const normalized = normalizeNumericInput(
        question.answer,
        question.grading.decimalSeparators,
        question.grading.trim,
      );
      if (normalized === null) {
        ctx.addIssue({
          code: "custom",
          path: ["answer"],
          message: `Đáp án "${question.answer}" không thể chuyển thành số hợp lệ theo cấu hình decimalSeparators đã khai báo.`,
        });
      }
    }
  });

export const questionSchema = z.discriminatedUnion("type", [
  mcqQuestionSchema,
  tfMatrixQuestionSchema,
  shortAnswerQuestionSchema,
]);

export const examJsonSchema = z
  .object({
    schemaVersion: z.literal("1.0", {
      error: "schemaVersion phải là \"1.0\".",
    }),
    title: nonEmptyString("Tên đề thi (title)"),
    description: z.string({ error: "Mô tả (description) phải là chuỗi văn bản." }).optional(),
    questions: z
      .array(questionSchema, { error: "Danh sách câu hỏi (questions) phải là mảng." })
      .min(1, "Đề thi phải có ít nhất 1 câu hỏi."),
  })
  .superRefine((exam, ctx) => {
    const seenIds = new Set<string>();
    for (const [index, question] of exam.questions.entries()) {
      if (seenIds.has(question.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["questions", index, "id"],
          message: `Mã câu hỏi (id) "${question.id}" bị trùng lặp trong đề.`,
        });
      }
      seenIds.add(question.id);
    }
  });

export function normalizeNumericInput(
  raw: string,
  decimalSeparators: readonly ("." | ",")[],
  trim: boolean,
): number | null {
  let value = trim ? raw.trim() : raw;
  if (value.length === 0) return null;

  // Reject whitespace inside the number string
  if (/\s/.test(value)) return null;

  const hasDot = value.includes(".");
  const hasComma = value.includes(",");
  const allowsDot = decimalSeparators.includes(".");
  const allowsComma = decimalSeparators.includes(",");

  if (hasDot && hasComma) return null;
  if (hasDot && !allowsDot) return null;
  if (hasComma && !allowsComma) return null;

  if (hasComma) {
    value = value.replace(",", ".");
  }

  // Must match standard decimal or integer number format
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export type McqOptionKey = z.infer<typeof mcqKeySchema>;
export type TfStatementKey = z.infer<typeof tfKeySchema>;
export type McqQuestion = z.infer<typeof mcqQuestionSchema>;
export type TfMatrixQuestion = z.infer<typeof tfMatrixQuestionSchema>;
export type ShortAnswerQuestion = z.infer<typeof shortAnswerQuestionSchema>;
export type ExamQuestion = z.infer<typeof questionSchema>;
export type ExamJson = z.infer<typeof examJsonSchema>;
