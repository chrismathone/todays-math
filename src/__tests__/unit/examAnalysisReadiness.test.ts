// @vitest-environment node
/**
 * 총평 생성 사전 게이트(readiness) — mathlab `src/lib/exam-analysis/readiness.ts` 그대로.
 * 화면의 [총평지 생성] 단추와 분석 뒤 자동 준비(메타 → 총평)가 **같은 함수**로 판정한다.
 * 만점 기준은 AI 가 시험지에서 읽은 값(summary.completeness.declaredPoints)이다 —
 * 저장된 totalPoints 는 문항 배점 합과 같은 값이라 검증력이 없다(mathlab 2026-07-25 사례).
 */
import { describe, expect, it } from "vitest";

import {
  checkAnalysisReadiness,
  readCompleteness,
} from "@/lib/exam-analysis/readiness";

const q = (points: number | null, topic = "수와 연산 > 소인수분해") => ({
  points,
  topic,
});

const completeness = (over: Record<string, unknown> = {}) => ({
  status: "ok",
  declaredQuestions: 3,
  declaredPoints: 100,
  emittedQuestions: 3,
  pointsSum: 100,
  pointsShortfall: 0,
  filledQuestions: 0,
  retried: false,
  reason: "",
  ...over,
});

describe("총평 생성 사전 게이트", () => {
  it("배점 합이 AI 가 읽은 만점과 같고 단원 · 배점이 다 있으면 통과", () => {
    const r = checkAnalysisReadiness({
      questions: [q(30), q(30), q(40)],
      totalPoints: 100,
      summary: { completeness: completeness() },
    });
    expect(r).toMatchObject({ ready: true, reasons: [], expectedTotal: 100 });
  });

  it("만점은 저장된 합계가 아니라 AI 가 읽은 값 — 마지막 문항이 빠진 90점은 막는다", () => {
    const r = checkAnalysisReadiness({
      questions: [q(30), q(30), q(30)],
      totalPoints: 90,
      summary: { completeness: completeness({ pointsSum: 90 }) },
    });
    expect(r.ready).toBe(false);
    expect(r.fixableReasons).toEqual([
      "배점 합계 90점 (만점 100점에서 -10점 차이)",
    ]);
  });

  it("옛 분석본(완결성 없음)은 저장된 합계 → 100 순으로 기댄다", () => {
    expect(
      checkAnalysisReadiness({ questions: [q(50), q(40)], totalPoints: 90 })
        .ready,
    ).toBe(true);
    expect(
      checkAnalysisReadiness({ questions: [q(50), q(40)] }).fixableReasons,
    ).toEqual(["배점 합계 90점 (만점 100점에서 -10점 차이)"]);
  });

  it("배점 미인식 · 단원 미분류는 고칠 수 있는 사유", () => {
    const r = checkAnalysisReadiness({
      questions: [q(50), q(0, "UNKNOWN"), q(50, " ")],
      totalPoints: 100,
    });
    expect(r.fixableReasons).toEqual([
      "1개 문항의 배점이 미인식 상태",
      "2개 문항의 단원이 미분류 상태",
    ]);
  });

  it("문항 누락은 재분석으로 풀 사유 — 고칠 수 있는 사유와 따로 · 배점 초과는 «배점 불일치»", () => {
    const short = checkAnalysisReadiness({
      questions: [q(50), q(50)],
      totalPoints: 100,
      summary: {
        completeness: completeness({
          status: "incomplete",
          declaredQuestions: 3,
          emittedQuestions: 2,
          filledQuestions: 1,
          reason: "3문항 중 2문항",
        }),
      },
    });
    expect(short.ready).toBe(false);
    expect(short.fixableReasons).toEqual([]);
    expect(short.completenessReason).toBe(
      "문항 누락 감지 — 3문항 중 2문항. 임시 문항 1개를 추가했으니 시험지와 대조해 내용을 채우거나 재분석하세요",
    );
    const over = checkAnalysisReadiness({
      questions: [q(60), q(50)],
      summary: {
        completeness: completeness({
          status: "incomplete",
          declaredQuestions: 2,
          emittedQuestions: 2,
          pointsShortfall: -10,
          reason: "합계 110점",
        }),
      },
    });
    expect(over.completenessReason).toBe("배점 불일치 감지 — 합계 110점");
  });

  it("문항이 없으면 막는다", () => {
    expect(checkAnalysisReadiness({ questions: [] }).reasons).toEqual([
      "분석 결과가 없습니다",
    ]);
  });

  it("완결성 칸은 진입에서 정규화 — 모양이 틀리면 null", () => {
    expect(readCompleteness(null)).toBeNull();
    expect(readCompleteness({ completeness: [] })).toBeNull();
    expect(readCompleteness({ completeness: { status: "weird" } })).toBeNull();
    expect(
      readCompleteness({ completeness: { status: "ok", pointsSum: "9" } }),
    ).toMatchObject({ status: "ok", pointsSum: 0, declaredPoints: null });
  });
});
