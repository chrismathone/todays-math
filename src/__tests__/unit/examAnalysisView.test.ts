/**
 * 기출분석 화면의 문항 꼴 — 저장된 분석(mathlab 꼴) → 화면(시안 꼴) · 고침 → 교정 요청 · 단원 고르기 칸.
 * 지키는 것: 못 읽은 난이도를 1로 채우지 않는다 · 고친 칸만 보낸다 · 단원 고르기의 값은 엔진이 저장하는 꼴 그대로다.
 */
import { describe, expect, it } from "vitest";
import {
  toAQ,
  toQuestionPatch,
  topicGroupsOf,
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
