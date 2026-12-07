import { describe, expect, it } from "vitest";

import {
  examFeedbackCreateSchema,
  examReferenceCreateSchema,
  examReferenceReviewSchema,
  examUploadDeleteSchema,
  firstIssueMessage,
  learnedPatternPatchSchema,
  promptTemplateCreateSchema,
  promptTemplatePatchSchema,
  schoolGroupActionSchema,
} from "@/contracts/examAnalysisAdmin.contract";
import type { z } from "zod";

/** 원본(mathlab) 오류 문구가 그대로 나오는지 — 화면이 이 글을 그대로 띄운다 */
function messageOf(schema: z.ZodType, body: unknown) {
  const parsed = schema.safeParse(body);
  if (parsed.success) return null;
  return firstIssueMessage(parsed.error);
}

describe("피드백 남기기", () => {
  it("시험지 · 유형이 있어야 한다 — 원본 문구", () => {
    expect(messageOf(examFeedbackCreateSchema, { feedbackType: "other" })).toBe(
      "시험지 ID는 필수입니다",
    );
    expect(
      messageOf(examFeedbackCreateSchema, {
        examPaperId: "p1",
        feedbackType: "nope",
      }),
    ).toBe(
      "피드백 유형은 wrong_topic, wrong_difficulty, wrong_recognition, other 중 하나여야 합니다",
    );
  });

  it("문항 번호는 정수로 · 빈 값은 null (원본 parseInt)", () => {
    const parse = (questionNumber: unknown) =>
      examFeedbackCreateSchema.parse({
        examPaperId: "p1",
        feedbackType: "wrong_topic",
        questionNumber,
      }).questionNumber;
    expect(parse("7")).toBe(7);
    expect(parse(12)).toBe(12);
    expect(parse("3-1")).toBe(3);
    expect(parse("")).toBe(null);
    expect(parse(undefined)).toBe(null);
    expect(parse("서술형")).toBe(null);
  });
});

describe("관리 콘솔 요청", () => {
  it("참조 문항 검토는 승인 · 반려만", () => {
    expect(
      messageOf(examReferenceReviewSchema, { reviewStatus: "pending" }),
    ).toBe("검토 상태는 승인(approved) 또는 반려(rejected)만 허용됩니다");
    expect(
      examReferenceReviewSchema.parse({
        reviewStatus: "rejected",
        reviewNote: "사유",
      }),
    ).toEqual({ reviewStatus: "rejected", reviewNote: "사유" });
  });

  it("참조 문항 추가는 필수 다섯 · 수학만", () => {
    const base = {
      subject: "MATH",
      grade: "중1",
      difficulty: "3",
      questionType: "number",
      content: "x",
    };
    expect(examReferenceCreateSchema.safeParse(base).success).toBe(true);
    expect(
      messageOf(examReferenceCreateSchema, { ...base, content: " " }),
    ).toBe("필수 항목을 입력하세요 (과목, 학년, 난이도, 유형, 내용)");
    expect(
      messageOf(examReferenceCreateSchema, { ...base, subject: "ENGLISH" }),
    ).toBe("과목은 MATH만 허용됩니다");
  });

  it("패턴 신뢰도는 0~1", () => {
    expect(messageOf(learnedPatternPatchSchema, { confidence: 1.2 })).toBe(
      "신뢰도는 0~1 사이 숫자여야 합니다",
    );
    expect(messageOf(learnedPatternPatchSchema, { confidence: "0.5" })).toBe(
      "신뢰도는 0~1 사이 숫자여야 합니다",
    );
    expect(learnedPatternPatchSchema.parse({ isActive: false })).toEqual({
      isActive: false,
    });
  });

  it("템플릿 — 필수 넷 · 수학만 · 내용은 문자열", () => {
    expect(
      messageOf(promptTemplateCreateSchema, {
        subject: "MATH",
        agentType: "commentary",
        name: "",
        template: "t",
      }),
    ).toBe("필수 항목을 입력하세요 (과목, 에이전트 유형, 이름, 템플릿 내용)");
    expect(
      messageOf(promptTemplateCreateSchema, {
        subject: "ENGLISH",
        agentType: "a",
        name: "n",
        template: "t",
      }),
    ).toBe("과목은 MATH만 허용됩니다");
    expect(messageOf(promptTemplatePatchSchema, { template: 3 })).toBe(
      "템플릿 내용은 문자열이어야 합니다",
    );
  });

  it("업로드 정리 — 고른 것이 없으면 원본 문구", () => {
    expect(messageOf(examUploadDeleteSchema, { ids: [] })).toBe(
      "삭제할 항목을 선택하세요",
    );
    expect(messageOf(examUploadDeleteSchema, {})).toBe(
      "삭제할 항목을 선택하세요",
    );
  });

  it("학교 묶음 — 세 동작만 · 모르는 동작은 원본 문구", () => {
    expect(
      schoolGroupActionSchema.parse({
        action: "saveGroup",
        schoolId: "s1",
        schoolIds: ["s2", "s3"],
      }),
    ).toEqual({ action: "saveGroup", schoolId: "s1", schoolIds: ["s2", "s3"] });
    expect(messageOf(schoolGroupActionSchema, { action: "drop" })).toBe(
      "유효하지 않은 요청입니다",
    );
    expect(
      messageOf(schoolGroupActionSchema, {
        action: "addToGroup",
        schoolId: "s",
      }),
    ).toBe("유효하지 않은 요청입니다");
    expect(
      messageOf(schoolGroupActionSchema, {
        action: "saveGroup",
        schoolIds: [],
      }),
    ).toBe("유효하지 않은 요청입니다");
  });
});
