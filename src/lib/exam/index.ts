export {
  examJsonSchema,
  mcqOptionSchema,
  mcqQuestionSchema,
  questionSchema,
  shortAnswerGradingSchema,
  shortAnswerQuestionSchema,
  tfMatrixQuestionSchema,
  tfScoringTableSchema,
  tfStatementSchema,
  type ExamJson,
  type ExamQuestion,
  type McqOptionKey,
  type McqQuestion,
  type ShortAnswerQuestion,
  type TfMatrixQuestion,
  type TfStatementKey,
} from "./schema.ts";

export {
  validateExamJson,
  type ExamValidationResult,
  type ValidationIssue,
} from "./validator.ts";

export {
  gradeExam,
  gradeQuestion,
  type ExamGradeResult,
  type McqQuestionResult,
  type QuestionGradeResult,
  type ShortAnswerQuestionResult,
  type TfMatrixQuestionResult,
  type TfMatrixStatementResult,
  type UserAnswersMap,
} from "./grader.ts";
