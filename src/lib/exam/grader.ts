import {
  normalizeNumericInput,
  type ExamJson,
  type ExamQuestion,
  type McqOptionKey,
  type McqQuestion,
  type ShortAnswerQuestion,
  type TfMatrixQuestion,
  type TfStatementKey,
} from "./schema.ts";

export type UserAnswersMap = Record<
  string,
  | McqOptionKey
  | Partial<Record<TfStatementKey, boolean>>
  | string
  | undefined
>;

export interface McqQuestionResult {
  questionId: string;
  type: "mcq";
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  userAnswer: McqOptionKey | null;
  correctAnswer: McqOptionKey;
}

export interface TfMatrixStatementResult {
  key: TfStatementKey;
  userAnswer: boolean | null;
  correctAnswer: boolean;
  isCorrect: boolean;
}

export interface TfMatrixQuestionResult {
  questionId: string;
  type: "tf_matrix";
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  correctCount: number;
  statements: TfMatrixStatementResult[];
}

export interface ShortAnswerQuestionResult {
  questionId: string;
  type: "short_answer";
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  userAnswer: string;
  correctAnswer: string;
}

export type QuestionGradeResult =
  | McqQuestionResult
  | TfMatrixQuestionResult
  | ShortAnswerQuestionResult;

export interface ExamGradeResult {
  totalEarned: number;
  totalMax: number;
  questions: QuestionGradeResult[];
}

function roundScore(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function gradeMcq(question: McqQuestion, rawAnswer: unknown): McqQuestionResult {
  const userAnswer =
    typeof rawAnswer === "string" && ["A", "B", "C", "D"].includes(rawAnswer)
      ? (rawAnswer as McqOptionKey)
      : null;
  const isCorrect = userAnswer === question.answer;

  return {
    questionId: question.id,
    type: "mcq",
    earnedPoints: isCorrect ? question.points : 0,
    maxPoints: question.points,
    isCorrect,
    userAnswer,
    correctAnswer: question.answer,
  };
}

function gradeTfMatrix(question: TfMatrixQuestion, rawAnswer: unknown): TfMatrixQuestionResult {
  const answerRecord =
    rawAnswer && typeof rawAnswer === "object" && !Array.isArray(rawAnswer)
      ? (rawAnswer as Partial<Record<TfStatementKey, unknown>>)
      : {};

  let correctCount = 0;
  const statements: TfMatrixStatementResult[] = question.statements.map((stmt) => {
    const val = answerRecord[stmt.key];
    const userAnswer = typeof val === "boolean" ? val : null;
    const isCorrect = userAnswer === stmt.answer;
    if (isCorrect) correctCount += 1;

    return {
      key: stmt.key,
      userAnswer,
      correctAnswer: stmt.answer,
      isCorrect,
    };
  });

  const key = String(correctCount) as "0" | "1" | "2" | "3" | "4";
  const earnedPoints = question.scoringTable[key];
  const maxPoints = Math.max(
    question.scoringTable["0"],
    question.scoringTable["1"],
    question.scoringTable["2"],
    question.scoringTable["3"],
    question.scoringTable["4"],
  );

  return {
    questionId: question.id,
    type: "tf_matrix",
    earnedPoints,
    maxPoints,
    isCorrect: correctCount === 4,
    correctCount,
    statements,
  };
}

function normalizeText(
  raw: string,
  options: { trim: boolean; collapseWhitespace: boolean; caseSensitive: boolean },
): string {
  let result = raw;
  if (options.trim) {
    result = result.trim();
  }
  if (options.collapseWhitespace) {
    result = result.replace(/\s+/g, " ");
  }
  if (!options.caseSensitive) {
    result = result.toLocaleLowerCase("vi");
  }
  return result;
}

function gradeShortAnswer(
  question: ShortAnswerQuestion,
  rawAnswer: unknown,
): ShortAnswerQuestionResult {
  const userAnswer = typeof rawAnswer === "string" ? rawAnswer : "";
  let isCorrect = false;

  if (question.grading.mode === "numeric") {
    const userNum = normalizeNumericInput(
      userAnswer,
      question.grading.decimalSeparators,
      question.grading.trim,
    );
    const expectedNum = normalizeNumericInput(
      question.answer,
      question.grading.decimalSeparators,
      question.grading.trim,
    );

    if (userNum !== null && expectedNum !== null) {
      isCorrect = Math.abs(userNum - expectedNum) <= question.grading.tolerance;
    }
  } else {
    const normalizedUser = normalizeText(userAnswer, question.grading);
    const candidates = [question.answer, ...(question.grading.acceptedAnswers ?? [])];
    isCorrect = candidates.some(
      (candidate) => normalizeText(candidate, question.grading as {
        trim: boolean;
        collapseWhitespace: boolean;
        caseSensitive: boolean;
      }) === normalizedUser,
    );
  }

  return {
    questionId: question.id,
    type: "short_answer",
    earnedPoints: isCorrect ? question.points : 0,
    maxPoints: question.points,
    isCorrect,
    userAnswer,
    correctAnswer: question.answer,
  };
}

export function gradeQuestion(question: ExamQuestion, rawAnswer: unknown): QuestionGradeResult {
  switch (question.type) {
    case "mcq":
      return gradeMcq(question, rawAnswer);
    case "tf_matrix":
      return gradeTfMatrix(question, rawAnswer);
    case "short_answer":
      return gradeShortAnswer(question, rawAnswer);
  }
}

export function gradeExam(exam: ExamJson, userAnswers: UserAnswersMap): ExamGradeResult {
  const questions = exam.questions.map((question) =>
    gradeQuestion(question, userAnswers[question.id]),
  );

  const totalEarned = roundScore(questions.reduce((sum, q) => sum + q.earnedPoints, 0));
  const totalMax = roundScore(questions.reduce((sum, q) => sum + q.maxPoints, 0));

  return {
    totalEarned,
    totalMax,
    questions,
  };
}
