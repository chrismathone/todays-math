/**
 * 기출분석 화면의 문항 꼴 — 저장된 분석(mathlab 꼴) → 화면(시안 꼴) · 고침 → 교정 요청 · 단원 고르기 칸.
 * 지키는 것: 못 읽은 난이도를 1로 채우지 않는다 · 고친 칸만 보낸다 · 단원 고르기의 값은 엔진이 저장하는 꼴 그대로다.
 */
import { describe, expect, it } from "vitest";
import {
  checkPointsReliable,
  displayAiComment,
  headDifficulty,
  toAQ,
  toQuestionPatch,
  topicGroupsOf,
  type AQ,
} from "@/components/exam-analysis/analysisView";
import { HIGH_SCHOOL_CURRICULUM } from "@/lib/exam-analysis/data/curriculum/highSchoolCurriculum";
import { canonicalTopic } from "@/lib/exam-analysis/unitName";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

const base: AnalyzedQuestion = {
  question_number: 3,
  question_format: "essay",
  difficulty: "4",
  difficulty_reason: null,
  question_type: "number",
  ability_domain: "reasoning",
  points: 6.5,
  topic: "중1 수학 > 소인수분해 > 소인수분해",
  ai_comment: "소인수분해의 뜻을 쓴다.",
  confidence: 0.82,
  confidence_reason: null,
  is_correct: null,
  student_answer: null,
  earned_points: null,
  error_type: null,
};

describe("toAQ", () => {
  it("칸을 옮긴다 — 번호는 글자로", () => {
    expect(toAQ(base)).toEqual({
      no: "3",
      format: "essay",
      points: 6.5,
      noPoints: false,
      diff: 4,
      type: "number",
      ability: "reasoning",
      topic: "중1 수학 > 소인수분해 > 소인수분해",
      conf: 0.82,
      comment: "소인수분해의 뜻을 쓴다.",
    });
  });

  it("🔴 못 읽은 난이도 · 배점은 null · noPoints — 1이나 0점 문항으로 둔갑하지 않는다", () => {
    const q = toAQ({ ...base, difficulty: null, points: null });
    expect(q.diff).toBeNull();
    expect(q.noPoints).toBe(true);
    expect(q.points).toBe(0);
  });

  it("선생님이 고친 칸만 AI 원본을 싣는다", () => {
    const q = toAQ({
      ...base,
      difficulty: "5",
      ai_difficulty: "3",
      question_type: "shape_measure",
      ai_question_type: "number",
      ai_ability_domain: "reasoning", // 같으면 고친 것이 아니다
    });
    expect(q).toMatchObject({ diff: 5, aiDiff: 3, aiType: "number" });
    expect(q).not.toHaveProperty("aiAbility");
  });

  it("서술형 번호 · 모르는 형식", () => {
    const q = toAQ({
      ...base,
      question_number: "서술형1",
      question_format: null,
    });
    expect(q.no).toBe("서술형1");
    expect(q.format).toBe("objective");
  });
});

describe("toQuestionPatch", () => {
  it("고친 칸만 교정 요청으로 — 화면만의 칸(aiDiff …)은 보내지 않는다", () => {
    expect(toQuestionPatch({ diff: 4, aiDiff: 2 }, "a1")).toEqual({
      difficulty: "4",
      analysisId: "a1",
    });
    expect(
      toQuestionPatch(
        { type: "shape_measure", aiType: "number", ability: "calculation" },
        "a1",
      ),
    ).toEqual({
      question_type: "shape_measure",
      ability_domain: "calculation",
      analysisId: "a1",
    });
    expect(
      toQuestionPatch(
        { topic: "중1 수학 > 정수와 유리수 > 절댓값", points: 4 },
        "a1",
      ),
    ).toEqual({
      topic: "중1 수학 > 정수와 유리수 > 절댓값",
      points: 4,
      analysisId: "a1",
    });
  });
  it("고칠 칸이 없으면 null", () => {
    expect(toQuestionPatch({ aiDiff: 2 }, "a1")).toBeNull();
  });
});

describe("topicGroupsOf — 단원 고르기", () => {
  it("중1 은 1 · 2학기 단원 묶음 · 값은 «중1 수학 > 단원 > 소단원»", () => {
    const groups = topicGroupsOf("중1");
    expect(groups.length).toBeGreaterThan(3);
    expect(groups[0]!.label).toMatch(/^1학기 · 1\. /);
    for (const g of groups)
      for (const o of g.options)
        expect(o.value).toMatch(/^중1 수학 > .+ > .+$/);
  });

  it("🔴 고른 값은 엔진의 단원 정본화를 지나도 그대로다(교정한 단원이 AI 단원과 같은 묶음에 든다)", () => {
    for (const grade of ["중1", "중2", "중3", "고1", "고2", "고3"])
      for (const g of topicGroupsOf(grade))
        for (const o of g.options)
          expect(canonicalTopic(o.value, { grade })).toBe(o.value);
  });

  it("고등 단원표의 모든 학기 칸이 과목 이름을 얻는다(빠진 과목이 없다)", () => {
    const subjects = new Set(
      ["고1", "고2", "고3"].flatMap((g) =>
        topicGroupsOf(g).map(
          (group) => group.options[0]!.value.split(" > ")[0],
        ),
      ),
    );
    expect(subjects).toEqual(
      new Set([
        "공통수학1",
        "공통수학2",
        "대수",
        "미적분I",
        "확률과 통계",
        "미적분II",
        "기하",
      ]),
    );
    const units = HIGH_SCHOOL_CURRICULUM.reduce(
      (n, c) => n + c.units.length,
      0,
    );
    const groups = ["고1", "고2", "고3"].reduce(
      (n, g) => n + topicGroupsOf(g).length,
      0,
    );
    expect(groups).toBe(units);
  });

  it("학년을 모르면 빈 목록(연필을 그리지 않는다)", () => {
    expect(topicGroupsOf(null)).toEqual([]);
    expect(topicGroupsOf("초5")).toEqual([]);
  });
});

/* ───────────── ea-polish — 머리 난이도 · 배점 신뢰 · 시스템 코멘트 표지 ───────────── */

const aq = (no: number, diff: AQ["diff"], points: number | null): AQ =>
  toAQ({
    ...base,
    question_number: no,
    difficulty: diff === null ? null : String(diff),
    points,
  });

describe("headDifficulty — 공용 weightedAverageDifficulty 그대로(mathlab shared/difficulty.ts:117)", () => {
  it("🔴 배점이 하나라도 있으면 배점 가중 — 배점을 못 읽은 문항은 평균에 들지 않는다(배점 1로 치지 않는다)", () => {
    // 2단계 5점 + 4단계 배점 미판독 → 배점 가중합은 2단계 문항뿐 → 2.0(예전 화면은 4단계를 배점 1로 넣어 3.0)
    expect(headDifficulty([aq(1, 2, 5), aq(2, 4, null)])).toEqual({
      avg: 2,
      usedPoints: true,
      total: 2,
    });
  });

  it("배점 가중합이 0이면 영향력 가중만", () => {
    // 2단계(가중 1) + 4단계(가중 5) → (2 + 20) / 6
    const r = headDifficulty([aq(1, 2, null), aq(2, 4, null)]);
    expect(r.usedPoints).toBe(false);
    expect(r.avg).toBeCloseTo(22 / 6, 10);
    expect(r.total).toBe(2);
  });

  it("판독한 문항이 없으면 total 0(머리는 «미판독»)", () => {
    expect(headDifficulty([aq(1, null, 5)])).toEqual({
      avg: 0,
      usedPoints: false,
      total: 0,
    });
  });

  it("AI 원본 값으로도 같은 식", () => {
    const edited = toAQ({
      ...base,
      difficulty: "5",
      ai_difficulty: "1",
      points: 4,
    });
    expect(headDifficulty([edited], true).avg).toBe(1);
    expect(headDifficulty([edited]).avg).toBe(5);
  });
});

describe("checkPointsReliable — mathlab AnalysisResultView.tsx:46 그대로", () => {
  it("문항의 절반을 넘게 배점을 못 읽었으면(0점 포함) 믿지 않는다", () => {
    const r = checkPointsReliable(
      [aq(1, 2, 5), aq(2, 2, null), aq(3, 2, 0)],
      null,
    );
    expect(r.reliable).toBe(false);
    expect(r.reason).toBe("2개 문항의 배점을 인식하지 못했습니다");
  });

  it("합계가 기준(만점, 없으면 100)에서 15%를 넘게 벗어나면 믿지 않는다", () => {
    const r = checkPointsReliable([aq(1, 2, 40), aq(2, 2, 40)], null);
    expect(r).toMatchObject({
      reliable: false,
      pointsSum: 80,
      total: 100,
      deviationPct: 20,
      reason: "배점 합계 80점 (기준 100점, 20% 차이)",
    });
  });

  it("기준 만점 안에서 15% 이내면 믿는다 · 만점이 주어지면 그것이 기준", () => {
    expect(checkPointsReliable([aq(1, 2, 5), aq(2, 2, 5)], 10).reliable).toBe(
      true,
    );
    expect(
      checkPointsReliable([aq(1, 2, 45), aq(2, 2, 45)], null).reliable,
    ).toBe(true);
  });
});

describe("displayAiComment — 누락 문항의 시스템 코멘트 표지는 화면에서만 걷는다", () => {
  it("맨 앞 경고 이모지와 뒤 빈칸만 걷는다(저장값은 그대로)", () => {
    const stored =
      "⚠️ 이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 점수와 정보를 직접 입력해 주세요.";
    expect(displayAiComment(stored)).toBe(
      "이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 점수와 정보를 직접 입력해 주세요.",
    );
    expect(displayAiComment("⚠마지막 문항")).toBe("마지막 문항");
    expect(displayAiComment("소인수분해의 뜻을 쓴다.")).toBe(
      "소인수분해의 뜻을 쓴다.",
    );
  });

  it("toAQ 의 코멘트(AI 코멘트 탭)도 걷은 글", () => {
    expect(
      toAQ({ ...base, ai_comment: "⚠️ 마지막 문항이 누락되었습니다." }).comment,
    ).toBe("마지막 문항이 누락되었습니다.");
  });
});
