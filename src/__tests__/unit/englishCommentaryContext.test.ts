// 합성 시험지 — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 오늘 영어 «기출분석» — 영어 총평지의 바탕(context) · 준비 판정 · 입력 서명.
 * 지키는 것: 유형/능력은 공용 정규화로 읽는다 · AI 추정 출처는 «미확인»으로 지운다 · 출처가 확인된 문항만 센다 ·
 * 배점 합계가 만점과 다르면 막는다 · 같은 입력이면 같은 서명 · 난도 까닭이 바뀌면 서명이 바뀐다.
 */
import { describe, expect, it } from "vitest";

import {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  englishCommentarySignature,
  englishSourceStatus,
  type EnglishCommentaryInput,
} from "@/lib/exam-analysis/english/commentary";
import {
  abilityDomainLabel,
  normalizeAbilityDomain,
} from "@/lib/exam-analysis/shared/subject";

const q = (n: string, extra: Record<string, unknown> = {}) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "grammar",
  ability_domain: "accuracy",
  points: 5,
  topic: "고1 영어 > 문법 > 관계대명사",
  ai_comment: "관계대명사를 고르는 문제입니다. 선행사를 먼저 찾으면 됩니다.",
  ...extra,
});

function input(questions: unknown[] = baseQuestions()): EnglishCommentaryInput {
  return {
    examPaper: {
      id: "pE",
      title: "가람고 2026 1학기 중간 영어",
      schoolName: "가람고",
      grade: "고1",
      category: "공통영어1",
      examScope: {
        topics: ["Lesson 1"],
        examYear: 2026,
        examSemester: 1,
        examCategory: "MIDTERM",
      },
      examStats: null,
    },
    analysis: { id: "aE", questions, summary: {}, totalPoints: 20 },
  };
}
function baseQuestions() {
  return [
    q("1", {
      english_analysis: {
        source: {
          kind: "textbook",
          evidence: "시험지 머리말에 Lesson 1",
          verification: "printed",
        },
      },
    }),
    q("2", {
      question_type: "reading",
      ability_domain: "reasoning",
      topic: "고1 영어 > 독해 > 주제",
    }),
    q("서술형1", {
      question_format: "essay",
      question_type: "writing",
      ability_domain: "expression",
      difficulty: "4",
      difficulty_reason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
      points: 10,
      topic: "고1 영어 > 쓰기 > 조건 영작",
    }),
  ];
}

describe("바탕(context)", () => {
  const ctx = buildEnglishCommentaryContext(input());

  it("능력 이름은 공용 정규화 · 라벨을 거친다(이름을 박지 않는다)", () => {
    const expected = abilityDomainLabel(
      normalizeAbilityDomain("ENGLISH", "reasoning", "reading"),
      "ENGLISH",
    );
    expect(ctx.questions[1]!.abilityLabel).toBe(expected);
  });

  it("출처가 확인된 문항만 센다 · 서술형이 있다 · 난이도 근거", () => {
    expect(ctx.evidence.verifiedSources).toBe(1);
    expect(ctx.questions[0]!.sourceKindLabel).toBe("교과서");
    expect(ctx.questions[1]!.sourceKindLabel).toBeNull();
    expect(ctx.flags.hasWrittenResponse).toBe(true);
    expect(ctx.questions[2]).toMatchObject({
      difficulty: 4,
      difficultyBasis: "ai",
      difficultyReason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
    });
  });

  it("🔴 출처 확인 상태 — AI 추정(estimated)은 «미확인»으로 넘긴다(원장님 2026-12-08)", () => {
    expect(
      englishSourceStatus({ kind: "textbook", verification: "printed" }),
    ).toBe("confirmed");
    expect(
      englishSourceStatus({
        kind: "textbook",
        verification: "teacher_verified",
      }),
    ).toBe("confirmed");
    expect(
      englishSourceStatus({ kind: "textbook", verification: "estimated" }),
    ).toBe("unconfirmed");
    expect(
      englishSourceStatus({ kind: "external", verification: "unverified" }),
    ).toBe("unconfirmed");
  });

  it("🔴 AI 추정 출처는 바탕에서 지운다 — 문항 · 근거 줄 모두 «미확인»", () => {
    const qs = baseQuestions();
    (qs[1] as Record<string, unknown>).english_analysis = {
      source: {
        kind: "external",
        evidence: "출제 범위 밖 글",
        verification: "estimated",
      },
    };
    const c = buildEnglishCommentaryContext(input(qs));
    const q2 = c.questions[1]!;
    expect(q2.sourceStatus).toBe("unconfirmed");
    expect(q2.sourceLabel).toBe("미확인");
    expect(q2.sourceKindLabel).toBeNull();
    expect(q2.verificationLabel).toBe("미확인");
    expect(q2.evidence.source).toMatchObject({
      kind: "unknown",
      evidence: null,
      verification: "unverified",
    });
    expect(c.evidence.verifiedSources).toBe(1);
  });

  it("준비 판정: 배점 합계가 만점과 다르면 막는다", () => {
    expect(checkEnglishCommentaryReadiness(input()).ready).toBe(true);
    const bad = input();
    bad.analysis.totalPoints = 30;
    expect(checkEnglishCommentaryReadiness(bad).ready).toBe(false);
  });

  it("서명: 같은 입력이면 같고 · 난도 까닭이 바뀌면 달라진다", () => {
    const a = englishCommentarySignature(ctx);
    expect(
      englishCommentarySignature(buildEnglishCommentaryContext(input())),
    ).toBe(a);
    const changed = baseQuestions();
    (changed[2] as Record<string, unknown>).difficulty_reason = "다른 까닭";
    expect(
      englishCommentarySignature(buildEnglishCommentaryContext(input(changed))),
    ).not.toBe(a);
  });
});
