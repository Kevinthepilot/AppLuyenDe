import type { z } from "zod";
import { examJsonSchema, type ExamJson } from "./schema.ts";

export interface ValidationIssue {
  path: string;
  locationLabel: string;
  message: string;
}

export type ExamValidationResult =
  | {
      success: true;
      data: ExamJson;
    }
  | {
      success: false;
      errors: ValidationIssue[];
    };

function getQuestionLabel(raw: unknown, index: number): string {
  if (raw && typeof raw === "object" && "questions" in raw) {
    const questions = (raw as { questions?: unknown }).questions;
    if (Array.isArray(questions) && questions[index] && typeof questions[index] === "object") {
      const q = questions[index] as { part?: unknown; number?: unknown; id?: unknown };
      const parts: string[] = [];
      if (typeof q.part === "string" && q.part.trim()) {
        parts.push(`Phần ${q.part.trim()}`);
      }
      if (typeof q.number === "number") {
        parts.push(`Câu ${q.number}`);
      } else {
        parts.push(`Câu thứ ${index + 1}`);
      }
      if (typeof q.id === "string" && q.id.trim()) {
        parts.push(`id: ${q.id.trim()}`);
      }
      return parts.join(" - ");
    }
  }
  return `Câu thứ ${index + 1}`;
}

function formatIssue(issue: z.core.$ZodIssue, rawInput: unknown): ValidationIssue {
  const pathSegments = issue.path.map((segment) => String(segment));
  const pathString = pathSegments.join(".");

  let locationLabel = "Cấp đề thi";
  if (issue.path[0] === "questions" && typeof issue.path[1] === "number") {
    const qLabel = getQuestionLabel(rawInput, issue.path[1]);
    const restPath = pathSegments.slice(2).join(".");
    locationLabel = restPath ? `${qLabel} → trường "${restPath}"` : qLabel;
  } else if (pathString) {
    locationLabel = `Trường "${pathString}"`;
  }

  return {
    path: pathString || "(root)",
    locationLabel,
    message: issue.message,
  };
}

export function validateExamJson(input: unknown): ExamValidationResult {
  let parsedInput: unknown = input;

  if (typeof input === "string") {
    try {
      parsedInput = JSON.parse(input);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Cú pháp JSON không hợp lệ.";
      return {
        success: false,
        errors: [
          {
            path: "(root)",
            locationLabel: "File JSON",
            message: `Không thể đọc cú pháp JSON: ${detail}`,
          },
        ],
      };
    }
  }

  const result = examJsonSchema.safeParse(parsedInput);
  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }

  return {
    success: false,
    errors: result.error.issues.map((issue) => formatIssue(issue, parsedInput)),
  };
}
