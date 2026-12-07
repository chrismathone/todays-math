import { describe, expect, it } from "vitest";

import {
  feedbackCreateData,
  feedbackListQuery,
} from "@/lib/exam-analysis/admin/feedback";
import {
  boolParam,
  pageMeta,
  pageQuery,
  subjectParam,
} from "@/lib/exam-analysis/admin/listQuery";
import {
  learnedPatternListQuery,
  patternAnalyzeResponse,
  patternConfidence,
  planPatternsFromFeedback,
} from "@/lib/exam-analysis/admin/learnedPatterns";
import {
  mapReferenceItems,
  referenceListQuery,
  referenceReviewData,
  referenceStatsResponse,
} from "@/lib/exam-analysis/admin/references";
import {
  nextTemplateVersion,
  templateCreateData,
  templateListQuery,
  templatePatchData,
} from "@/lib/exam-analysis/admin/templates";

const params = (q: string) => new URLSearchParams(q);

describe("목록 쪽수 — 원본 page · limit (20 · 최대 50)", () => {
  it("기본 · 자르기 · 숫자가 아니면 기본으로", () => {
    expect(pageQuery(params(""))).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(pageQuery(params("page=3&limit=10"))).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
    });
    expect(pageQuery(params("page=0&limit=999"))).toEqual({
      page: 1,
      limit: 50,
      skip: 0,
    });
    // 원본은 `parseInt('abc')` → NaN 으로 Prisma 가 500 을 냈다
    expect(pageQuery(params("page=abc&limit=x"))).toEqual({
      page: 1,
      limit: 20,
      skip: 0,
    });
    expect(pageMeta({ page: 2, limit: 20, skip: 20 }, 41)).toEqual({
      page: 2,
      limit: 20,
      total: 41,
      totalPages: 3,
    });
  });

  it("과목은 아는 값만 · 참/거짓 칸은 빈 값이면 거르지 않는다", () => {
    expect(subjectParam("MATH")).toBe("MATH");
    expect(subjectParam("SCIENCE")).toBe(undefined);
    expect(subjectParam(null)).toBe(undefined);
    expect(boolParam("true")).toBe(true);
    expect(boolParam("false")).toBe(false);
    expect(boolParam("")).toBe(undefined);
    expect(boolParam(null)).toBe(undefined);
  });
});

describe("피드백 — 목록 · 남기기", () => {
  it("상태 · 유형 · 시험지로 거르고 최신부터 (콘솔은 모든 지점)", () => {
    expect(feedbackListQuery(params("status=pending&page=2"))).toEqual({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" },
      page: 2,
      limit: 20,
      skip: 20,
    });
    expect(
      feedbackListQuery(params("feedbackType=wrong_topic&examPaperId=p1"))
        .where,
    ).toEqual({ feedbackType: "wrong_topic", examPaperId: "p1" });
  });

  it("남기기 — 시험지의 지점 · 남긴 사람 · 대기 상태로", () => {
    expect(
      feedbackCreateData(
        {
          examPaperId: "p1",
          analysisId: "a1",
          questionNumber: 7,
          feedbackType: "wrong_topic",
          correction: { topic: "연립방정식" },
          comment: "단원이 다릅니다",
        },
        { id: "p1", branchId: "b1" },
        "u1",
      ),
    ).toEqual({
      branchId: "b1",
      examPaperId: "p1",
      analysisId: "a1",
      questionNumber: 7,
      feedbackType: "wrong_topic",
      correction: { topic: "연립방정식" },
      comment: "단원이 다릅니다",
      teacherId: "u1",
      status: "pending",
    });
    // 빈 값은 null — 교정값이 없으면 칸을 비운다(Prisma Json 칸에 null 을 넣지 않는다)
    expect(
      feedbackCreateData(
        {
          examPaperId: "p1",
          questionNumber: null,
          feedbackType: "other",
          comment: "",
        },
        { id: "p1", branchId: "b1" },
        "u1",
      ),
    ).toEqual({
      branchId: "b1",
      examPaperId: "p1",
      analysisId: null,
      questionNumber: null,
      feedbackType: "other",
      comment: null,
      teacherId: "u1",
      status: "pending",
    });
  });
});

describe("참조 문항(레퍼런스)", () => {
  it("mode=stats 는 통계 · 그 밖은 거르기 칸", () => {
    expect(referenceListQuery(params("mode=stats"))).toEqual({ mode: "stats" });
    expect(
      referenceListQuery(params("reviewStatus=pending&limit=50&grade=중1")),
    ).toEqual({
      mode: "list",
      where: { reviewStatus: "pending", grade: "중1" },
      orderBy: { createdAt: "desc" },
      page: 1,
      limit: 50,
      skip: 0,
    });
    expect(
      referenceStatsResponse({
        pending: 5,
        approved: 142,
        rejected: 9,
        total: 160,
      }),
    ).toEqual({ total: 160, pending: 5, approved: 142, rejected: 9 });
  });

  it("화면 줄 — 시험지 제목 · 문제은행 원문(제목 + 번호로 맞춘 것)", () => {
    const createdAt = new Date("2026-12-06T01:20:00.000Z");
    const rows = mapReferenceItems(
      [
        {
          id: "r1",
          examPaperId: "p1",
          questionNumber: 7,
          topicHierarchy: "중1 > 문자와 식",
          confidence: 0.92,
          content: "기본 유형",
          difficulty: "2",
          questionType: "change_relation",
          grade: "중1",
          reviewStatus: "pending",
          reviewNote: null,
          createdAt,
        },
        {
          id: "r2",
          examPaperId: null,
          questionNumber: null,
          topicHierarchy: null,
          confidence: null,
          content: "번호 없음",
          difficulty: "3",
          questionType: "number",
          grade: "중2",
          reviewStatus: "pending",
          reviewNote: null,
          createdAt,
        },
      ],
      [{ id: "p1", title: "가람중 2026 1학기 중간" }],
      [
        {
          id: "q1",
          source: "가람중 2026 1학기 중간",
          questionNum: 7,
          content: "본문",
          choices: null,
          answer: "9",
          type: "short_answer",
        },
      ],
    );
    expect(rows[0]).toEqual({
      id: "r1",
      questionNumber: 7,
      topic: "중1 > 문자와 식",
      confidence: 0.92,
      aiComment: "기본 유형",
      difficulty: "2",
      questionType: "change_relation",
      grade: "중1",
      reviewStatus: "pending",
      reviewNote: null,
      createdAt: createdAt.toISOString(),
      examPaperTitle: "가람중 2026 1학기 중간",
      bankQuestion: {
        id: "q1",
        content: "본문",
        choices: null,
        answer: "9",
        type: "short_answer",
      },
    });
    expect(rows[1]).toMatchObject({ examPaperTitle: null, bankQuestion: null });
  });

  it("검토 — 상태 · 시각 · 검토자 · 사유는 보낸 때만", () => {
    const now = new Date("2026-12-07T00:00:00.000Z");
    expect(
      referenceReviewData({ reviewStatus: "approved" }, "u1", now),
    ).toEqual({ reviewStatus: "approved", reviewedAt: now, reviewedBy: "u1" });
    expect(
      referenceReviewData(
        { reviewStatus: "rejected", reviewNote: "중복" },
        "u1",
        now,
      ),
    ).toEqual({
      reviewStatus: "rejected",
      reviewedAt: now,
      reviewedBy: "u1",
      reviewNote: "중복",
    });
  });
});

describe("학습 패턴 — 피드백 3건 이상이면 패턴을 만든다(원본 규칙)", () => {
  it("신뢰도 — 10건 0.7 · 5건 0.6 · 그 밑 0.5", () => {
    expect(patternConfidence(3)).toBe(0.5);
    expect(patternConfidence(5)).toBe(0.6);
    expect(patternConfidence(10)).toBe(0.7);
  });

  it("유형마다 3건 이상이면 패턴 하나 · 대기 피드백은 모두 처리됨으로", () => {
    const fb = (id: string, feedbackType: string) => ({ id, feedbackType });
    const plan = planPatternsFromFeedback([
      ...Array.from({ length: 10 }, (_, i) => fb(`d${i}`, "wrong_difficulty")),
      fb("t1", "wrong_topic"),
      fb("t2", "wrong_topic"),
      fb("t3", "wrong_topic"),
      fb("r1", "wrong_recognition"),
      fb("o1", "other"),
    ]);
    expect(plan.patternTypes).toEqual(["topic_review", "difficulty_adjust"]);
    expect(plan.creates).toEqual([
      {
        subject: "MATH",
        patternType: "topic_review",
        description:
          "3건의 토픽 오분류 피드백이 감지됨. 토픽 분류 기준 재검토 필요.",
        confidence: 0.5,
        sourceCount: 3,
        rule: { feedbackType: "wrong_topic", sampleCount: 3 },
        isAutoApplied: false,
        isActive: true,
      },
      {
        subject: "MATH",
        patternType: "difficulty_adjust",
        description:
          "10건의 난이도 오분류 피드백이 감지됨. 난이도 기준 조정 필요.",
        confidence: 0.7,
        sourceCount: 10,
        rule: { feedbackType: "wrong_difficulty", sampleCount: 10 },
        isAutoApplied: true,
        isActive: true,
      },
    ]);
    expect(plan.processedIds).toHaveLength(15);
    expect(patternAnalyzeResponse(plan)).toEqual({
      patternsCreated: 2,
      feedbacksProcessed: 15,
      patterns: ["topic_review", "difficulty_adjust"],
    });
  });

  it("인식 오류 3건 → 유형 교정 패턴", () => {
    const plan = planPatternsFromFeedback(
      ["a", "b", "c"].map((id) => ({ id, feedbackType: "wrong_recognition" })),
    );
    expect(plan.creates[0]).toMatchObject({
      patternType: "type_correction",
      description:
        "3건의 인식 오류 피드백이 감지됨. 문항 인식 정확도 개선 필요.",
    });
  });

  it("처리할 피드백이 없으면 원본 응답", () => {
    expect(patternAnalyzeResponse(planPatternsFromFeedback([]))).toEqual({
      patternsCreated: 0,
      feedbacksProcessed: 0,
      message: "처리할 피드백이 없습니다",
    });
  });

  it("목록 — 과목 · 켜짐으로 거르고 신뢰도 높은 차례", () => {
    expect(
      learnedPatternListQuery(params("subject=MATH&isActive=true")),
    ).toEqual({
      where: { subject: "MATH", isActive: true },
      orderBy: { confidence: "desc" },
      page: 1,
      limit: 20,
      skip: 0,
    });
    expect(learnedPatternListQuery(params("isActive=")).where).toEqual({});
  });
});

describe("프롬프트 템플릿", () => {
  it("목록은 과목 · 에이전트 · 판 내림", () => {
    expect(
      templateListQuery(params("agentType=commentary&isActive=false")),
    ).toEqual({
      where: { agentType: "commentary", isActive: false },
      orderBy: [{ subject: "asc" }, { agentType: "asc" }, { version: "desc" }],
    });
  });

  it("새 판 번호 · 기본값", () => {
    expect(nextTemplateVersion(null)).toBe(1);
    expect(nextTemplateVersion({ version: 4 })).toBe(5);
    expect(
      templateCreateData(
        {
          subject: "MATH",
          agentType: "commentary",
          name: "총평 기본",
          template: "{{x}}",
        },
        2,
        "u1",
      ),
    ).toEqual({
      subject: "MATH",
      agentType: "commentary",
      name: "총평 기본",
      version: 2,
      template: "{{x}}",
      isActive: true,
      isDefault: false,
      createdBy: "u1",
    });
  });

  it("고치기는 보낸 칸만", () => {
    expect(templatePatchData({ isDefault: true })).toEqual({ isDefault: true });
    expect(templatePatchData({ name: "새 이름", template: "t" })).toEqual({
      name: "새 이름",
      template: "t",
    });
  });
});
