import { describe, expect, it } from "vitest";

import type { InsightPaper } from "@/lib/exam-analysis/examIdentity";
import { INSIGHT_PERIOD } from "@/lib/exam-analysis/insightBatch";
import {
  buildSchoolTrendRows,
  isSchoolTrendRowId,
  schoolTrendCardOf,
  schoolTrendPeriod,
  schoolTrendRowId,
} from "@/lib/exam-analysis/schoolTrendAggregate";

/**
 * 학교별 출제 경향 — mathlab `api/exam-analysis/trends` POST groupBy=school(«데이터 집계» 단추)를 옮긴 것.
 * 시안에서 단추를 걷고 인사이트 배치가 같은 차례에 다시 집계한다(검토서 §6 ④). 같은 시험은 한 장만 센다.
 */

const T0 = new Date("2026-12-07T05:00:00.000Z");
let seq = 0;
function paper(over: Partial<InsightPaper> = {}): InsightPaper {
  seq += 1;
  return {
    id: `p${seq}`,
    subject: "MATH",
    grade: "중1",
    category: null,
    schoolId: null,
    schoolName: "한빛중",
    examScope: null,
    fileHashes: null,
    status: "COMPLETED",
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 3,
    ...over,
  };
}
const q = (
  difficulty: string,
  topic: string,
  question_type = "change_relation",
) => ({ difficulty, topic, question_type });

describe("schoolTrendPeriod — 집계한 달(한국 시각)", () => {
  it("UTC 로는 전날이어도 한국 날짜의 달을 쓴다", () => {
    expect(schoolTrendPeriod(new Date("2026-12-31T15:30:00.000Z"))).toBe(
      "2027-01",
    );
    expect(schoolTrendPeriod(new Date("2026-12-07T05:00:00.000Z"))).toBe(
      "2026-12",
    );
  });
});

describe("buildSchoolTrendRows — 학교 × 학년마다 한 줄", () => {
  const a = paper({ schoolName: "한빛중", grade: "중1" });
  const b = paper({ schoolName: "한빛 중학교", grade: "중1" });
  const c = paper({ schoolName: "가람고", grade: "고1" });
  const d = paper({ schoolName: null, grade: "중2" });
  const rows = buildSchoolTrendRows({
    branchId: "br-1",
    subject: "MATH",
    period: "2026-12",
    papers: [
      {
        paper: a,
        questions: [
          q("1", "중1 수학 > 문자와 식 > 일차식", "algebra"),
          q("4", "중1 수학 > 문자와 식 > 일차방정식"),
          q("5", "중1 수학 > 기본 도형 > 각", "geometry"),
        ],
      },
      {
        paper: b,
        questions: [q("2", "중1 수학 > 문자와 식 > 일차식"), q("", "", "")],
      },
      { paper: c, questions: [q("3", "공통수학1 > 다항식")] },
      { paper: d, questions: "깨진 분석" },
    ],
  });

  it("학교 이름 표기가 달라도 같은 학교로 묶고, 문항이 없는 묶음은 뺀다", () => {
    expect(rows.map((r) => [r.schoolName, r.grade, r.sampleSize])).toEqual([
      ["한빛중", "중1", 2],
      ["가람고", "고1", 1],
    ]);
    expect(rows[0]!.id).toBe(schoolTrendRowId("br-1", "MATH", "중1", "한빛중"));
    expect(rows.every((r) => r.period === "2026-12")).toBe(true);
    expect(rows.every((r) => isSchoolTrendRowId(r.id))).toBe(true);
  });

  it("원본 계산 — 난이도 5칸 · 유형(네 영역으로 접어서) · 중단원 · 난이도 수준 · 집중 단원 3", () => {
    const hb = rows[0]!;
    expect(hb.trendData).toEqual({
      difficulty_distribution: { "1": 1, "2": 1, "3": 1, "4": 1, "5": 1 },
      type_distribution: { change_relation: 3, shape_measure: 1, number: 1 },
      chapter_distribution: {
        "중1 수학 > 문자와 식": 3,
        "중1 수학 > 기본 도형": 1,
      },
      avg_questions: 3,
      avg_points: 0,
    });
    // 4 · 5 가 2/5 = 0.4 → «중상»(0.4 를 넘어야 «상»)
    expect(hb.trendSummary).toEqual({
      difficultyLevel: "중상",
      characteristics: ["고난도 문항 비중 높음"],
      focusAreas: ["중1 수학 > 문자와 식", "중1 수학 > 기본 도형"],
    });
  });

  it("학교 이름이 없으면 «미지정» 묶음이고 줄의 학교 이름은 비운다", () => {
    const none = buildSchoolTrendRows({
      branchId: "br-1",
      subject: "MATH",
      period: "2026-12",
      papers: [{ paper: paper({ schoolName: null }), questions: [q("2", "")] }],
    });
    expect(none).toHaveLength(1);
    expect(none[0]!.schoolName).toBeNull();
    expect(none[0]!.id).toBe(schoolTrendRowId("br-1", "MATH", "중1", null));
  });
});

describe("schoolTrendCardOf — 저장된 줄을 화면 카드로", () => {
  it("학교별 줄을 읽는다", () => {
    expect(
      schoolTrendCardOf({
        id: "school:br-1:MATH:중1:한빛중",
        schoolName: "한빛중",
        grade: "중1",
        period: "2026-12",
        sampleSize: 2,
        trendData: {
          difficulty_distribution: { "1": 1, "2": 0, "3": 2, "4": 1, "5": 0 },
        },
        trendSummary: { difficultyLevel: "중", focusAreas: ["가", "나"] },
      }),
    ).toEqual({
      id: "school:br-1:MATH:중1:한빛중",
      schoolName: "한빛중",
      grade: "중1",
      period: "2026-12",
      sampleSize: 2,
      difficultyDistribution: { "1": 1, "2": 0, "3": 2, "4": 1, "5": 0 },
      difficultyLevel: "중",
      focusAreas: ["가", "나"],
    });
  });

  it("모양이 다른 JSON 은 빈 값으로 읽는다(던지지 않는다)", () => {
    expect(
      schoolTrendCardOf({
        id: "trend-x",
        schoolName: null,
        grade: "",
        period: "2026-11",
        sampleSize: 0,
        trendData: [1, 2],
        trendSummary: { difficultyLevel: "아주 어려움", focusAreas: [3, "다"] },
      }),
    ).toMatchObject({
      difficultyDistribution: {},
      difficultyLevel: null,
      focusAreas: ["다"],
    });
  });

  it("🔴 인사이트 줄의 period 는 학교별 경향에 쓰는 달과 겹치지 않는다", () => {
    expect(INSIGHT_PERIOD).not.toMatch(/^\d{4}-\d{2}$/);
  });
});
