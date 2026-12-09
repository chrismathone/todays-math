import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_THRESHOLDS,
  CLASS_MIN_GRADED,
  buildExamReportAnalysis,
  foldDifficulty,
  type AnalysisInput,
} from "@/lib/examReport/v2/analysis";
import { V2_FIXTURE_INPUT } from "@/lib/examReport/v2/fixtures";
import { examReportAnalysisSchema } from "@/contracts/examReportAnalysis.contract";

const clone = (): AnalysisInput => structuredClone(V2_FIXTURE_INPUT);
const text = (parts: { text: string }[]) => parts.map((p) => p.text).join("");

describe("난이도 접기 — 은행 6값 → 지면 3칸", () => {
  it.each([
    ["연산", "기본"],
    ["기본", "기본"],
    ["응용", "응용"],
    ["심화하", "심화"],
    ["심화중", "심화"],
    ["심화상", "심화"],
  ])("%s → %s", (bank, band) => expect(foldDifficulty(bank)).toBe(band));
  it("모르는 값은 지어내지 않는다", () => {
    expect(foldDifficulty("최상")).toBeNull();
    expect(foldDifficulty("")).toBeNull();
  });
});

describe("성적표 v2 분석 — 시안 H1-a 예시", () => {
  const a = buildExamReportAnalysis(V2_FIXTURE_INPUT);

  it("계약을 지킨다", () => {
    expect(examReportAnalysisSchema.parse(a)).toEqual(a);
  });

  it("사실 한 줄 — 난이도별 k/n 과 틀린 문항이 몰린 소단원", () => {
    expect(text(a.summary)).toBe(
      "기본 10문항 중 9문항, 응용 8문항 중 6문항, 심화 7문항 중 3문항을 맞혔습니다. " +
        "틀린 7문항 가운데 6문항이 «꺾은선그래프 내용 알아보기»입니다.",
    );
    expect(a.summary.filter((p) => p.strong).map((p) => p.text)).toEqual([
      "9문항",
      "6문항",
      "3문항",
    ]);
  });

  it("난이도별 · 단원별 k/n 과 반 정답률 (대단원이 하나면 소단원으로 가른다)", () => {
    expect(a.byDifficulty).toEqual([
      { key: "기본", right: 9, total: 10, classRate: 74 },
      { key: "응용", right: 6, total: 8, classRate: 79 },
      { key: "심화", right: 3, total: 7, classRate: 41 },
    ]);
    expect(a.byUnit.map((u) => [u.name, u.right, u.total])).toEqual([
      ["꺾은선그래프 알아보기", 7, 7],
      ["꺾은선그래프 그리기와 활용하기", 7, 8],
      ["꺾은선그래프 내용 알아보기", 4, 10],
    ]);
  });

  it("성취 수준 — 기본 90 · 응용 75 · 심화 42(내림) → 3수준, 다음은 심화 7문항 중 4문항", () => {
    expect(a.level).toEqual({
      level: 3,
      next: { band: "심화", threshold: 50, rate: 42, target: 4, total: 7 },
    });
  });

  it("반 안에서 — 가운데 절반 띠(61 ~ 76) 안", () => {
    expect(a.band).toEqual({
      low: 61,
      high: 76,
      score: 72,
      position: "inside",
    });
    expect(a.classAverage100).toBe(68.4);
    expect(a.classGraded).toBe(14);
  });

  it("먼저 복습 — 틀린 것 중 반 정답률 높은 순 · 같으면 번호 순", () => {
    expect(a.priority).toEqual([25, 4, 8, 16, 20, 19, 22]);
    expect(a.priorityByClassRate).toBe(true);
    expect(a.reviewSections).toEqual([
      { name: "꺾은선그래프 내용 알아보기", count: 6 },
      { name: "꺾은선그래프 그리기와 활용하기", count: 1 },
    ]);
    expect(a.retestDate).toBeNull();
  });

  it("문항표 — 번호 순 · 접은 난이도 · 반 정답률", () => {
    expect(a.items).toHaveLength(25);
    expect(a.items[1]).toMatchObject({
      no: 2,
      difficulty: "기본",
      classRate: 93,
    });
    expect(a.items[21]).toMatchObject({
      no: 22,
      difficulty: "심화",
      correct: false,
      classRate: 21,
    });
  });

  it("추세 — 최근 6회 · 지난달 대비 · 난이도 추이", () => {
    const t = a.trend!;
    expect(
      t.points.map((p) => [p.label, p.score100, p.classAverage100]),
    ).toEqual([
      ["7월", 58, 62],
      ["8월", 64, 66],
      ["9월", 61, 63],
      ["10월", 70, 67],
      ["11월", 76, 69],
      ["12월", 72, 68.4],
    ]);
    expect(t.points.at(-1)!.current).toBe(true);
    expect(t.delta).toEqual({
      beforeLabel: "11월",
      rows: [
        { key: "total", now: 72, before: 76 },
        { key: "기본", now: 90, before: 100 },
        { key: "응용", now: 75, before: 80 },
        { key: "심화", now: 43, before: 40 },
        { key: "vsClass", now: 3.6, before: 7 },
      ],
    });
    expect(t.difficulty.find((d) => d.key === "심화")).toEqual({
      key: "심화",
      values: [20, 40, 40, 40, 40, 43],
      classNow: 41,
    });
  });

  it("이번 학기 단원 기록 — 처음 본 점수 · 아직 안 배운 단원 · 재시험 원천 없음", () => {
    expect(a.trend!.semester).toEqual({
      label: "초4-2",
      retestAvailable: false,
      rows: [
        {
          chapter: "1. 분수의 덧셈과 뺄셈",
          month: "8월",
          first: 60,
          afterRetest: null,
        },
        { chapter: "2. 삼각형", month: "9월", first: 60, afterRetest: null },
        {
          chapter: "3. 소수의 덧셈과 뺄셈",
          month: "10월",
          first: 67,
          afterRetest: null,
        },
        { chapter: "4. 사각형", month: "11월", first: 73, afterRetest: null },
        {
          chapter: "5. 꺾은선그래프",
          month: "12월",
          first: 72,
          afterRetest: null,
        },
        { chapter: "6. 다각형", month: null, first: null, afterRetest: null },
      ],
    });
  });

  it("되풀이된 실수 — 지난 시험에서도 틀린 소단원만", () => {
    expect(a.trend!.repeats).toEqual([
      {
        section: "꺾은선그래프 내용 알아보기",
        now: 6,
        past: [
          { label: "11월", count: 1 },
          { label: "7월", count: 1 },
        ],
      },
    ]);
  });

  it("등수 · 백분위 · 등급 · 사람 평가 낱말이 없다", () => {
    expect(JSON.stringify(a)).not.toMatch(
      /등수|백분위|등급|순위|잘했|부족|우수|최상위/,
    );
  });
});

describe("문턱과 숨김", () => {
  it("문턱은 한 곳의 상수다", () => {
    expect(ACHIEVEMENT_THRESHOLDS).toEqual({
      기본: 80,
      응용: 70,
      심화진입: 50,
      심화도달: 80,
    });
    expect(CLASS_MIN_GRADED).toBe(5);
  });

  it.each([
    [{ 기본: [7, 10] }, 1],
    [{ 기본: [8, 10] }, 2],
    [{ 기본: [8, 10], 응용: [7, 10] }, 3],
    [{ 기본: [8, 10], 응용: [7, 10], 심화: [5, 10] }, 4],
    [{ 기본: [8, 10], 응용: [7, 10], 심화: [8, 10] }, 5],
    [{ 기본: [10, 10], 응용: [6, 10], 심화: [10, 10] }, 2],
  ] as const)("경계값 %j → %i수준", (marks, level) => {
    const input = clone();
    input.current.items = Object.entries(marks).flatMap(
      ([d, [right, total]], k) =>
        Array.from({ length: total }, (_, i) => ({
          ...V2_FIXTURE_INPUT.current.items[0],
          no: k * 10 + i + 1,
          difficulty: d === "심화" ? "심화중" : d,
          correct: i < right,
        })),
    );
    expect(buildExamReportAnalysis(input).level?.level).toBe(level);
  });

  it("문턱 바로 아래 — 39/49 는 1수준이고 정답률은 내림으로 79% (판정과 같은 정수 비교)", () => {
    const input = clone();
    input.current.items = Array.from({ length: 49 }, (_, i) => ({
      ...V2_FIXTURE_INPUT.current.items[0],
      no: i + 1,
      difficulty: "기본",
      correct: i < 39,
    }));
    expect(buildExamReportAnalysis(input).level).toEqual({
      level: 1,
      next: { band: "기본", threshold: 80, rate: 79, target: 40, total: 49 },
    });
    // 40/49(81.6%)는 2수준 — 내림 표시도 문턱을 넘는다.
    input.current.items[39].correct = true;
    expect(buildExamReportAnalysis(input).level?.level).toBe(2);
  });

  it("5수준이면 다음 줄이 없다 · 다음 난이도 문항이 없으면 다음 줄이 없다", () => {
    const input = clone();
    input.current.items = input.current.items.map((q) => ({
      ...q,
      correct: true,
    }));
    expect(buildExamReportAnalysis(input).level).toEqual({
      level: 5,
      next: null,
    });
    input.current.items = input.current.items.filter(
      (q) => q.difficulty === "기본",
    );
    expect(buildExamReportAnalysis(input).level).toEqual({
      level: 2,
      next: null,
    });
  });

  it("기본 문항이 없으면 수준 칸을 숨긴다", () => {
    const input = clone();
    input.current.items = input.current.items.filter(
      (q) => q.difficulty !== "기본" && q.difficulty !== "연산",
    );
    expect(buildExamReportAnalysis(input).level).toBeNull();
  });

  it("채점 5명 미만이면 띠 · 반 평균 · 반 정답률을 비운다", () => {
    const input = clone();
    input.classScores100 = [60, 70, 72, 80];
    input.current.items = input.current.items.map((q) => ({
      ...q,
      classAnswered: 4,
      classCorrect: 2,
    }));
    const a = buildExamReportAnalysis(input);
    expect(a.band).toBeNull();
    expect(a.classAverage100).toBeNull();
    expect(a.items.every((q) => q.classRate === null)).toBe(true);
    expect(a.byDifficulty.every((d) => d.classRate === null)).toBe(true);
    expect(a.priorityByClassRate).toBe(false);
    expect(a.priority).toEqual([4, 8, 16, 19, 20, 22, 25]);
  });

  it("띠 위 · 아래", () => {
    const input = clone();
    input.current.score100 = 90;
    expect(buildExamReportAnalysis(input).band?.position).toBe("above");
    input.current.score100 = 50;
    expect(buildExamReportAnalysis(input).band?.position).toBe("below");
  });

  it("지난 기록이 2회 미만이면 추세를 숨긴다", () => {
    const input = clone();
    input.past = input.past.slice(-1);
    expect(buildExamReportAnalysis(input).trend).toBeNull();
    input.past = [];
    expect(buildExamReportAnalysis(input).trend).toBeNull();
  });

  it("결시한 지난 회는 점이 비고 지난달 대비는 그 앞 회와 견준다", () => {
    const input = clone();
    input.past[4] = { ...input.past[4], absent: true, score100: null };
    input.past[4].items = input.past[4].items.map((q) => ({
      ...q,
      correct: null,
    }));
    const t = buildExamReportAnalysis(input).trend!;
    expect(t.points[4].score100).toBeNull();
    expect(t.delta?.beforeLabel).toBe("10월");
    expect(t.repeats[0].past).toEqual([{ label: "7월", count: 1 }]);
  });

  it("최근 여섯 회만 그린다", () => {
    const input = clone();
    input.past = [
      { ...input.past[0], date: "2026-03-28" },
      { ...input.past[0], date: "2026-05-02" },
      ...input.past,
    ];
    expect(
      buildExamReportAnalysis(input).trend!.points.map((p) => p.label),
    ).toEqual(["7월", "8월", "9월", "10월", "11월", "12월"]);
  });

  it("같은 달 두 회는 날짜로 가른다", () => {
    const input = clone();
    input.past[4] = { ...input.past[4], date: "2026-12-01" };
    const labels = buildExamReportAnalysis(input).trend!.points.map(
      (p) => p.label,
    );
    expect(labels.slice(-2)).toEqual(["12.1", "12.2"]);
  });

  it("틀린 문항이 없으면 사실 한 줄만", () => {
    const input = clone();
    input.current.items = input.current.items.map((q) => ({
      ...q,
      correct: true,
    }));
    const a = buildExamReportAnalysis(input);
    expect(text(a.summary)).toBe(
      "기본 10문항 중 10문항, 응용 8문항 중 8문항, 심화 7문항 중 7문항을 맞혔습니다. 틀린 문항이 없습니다.",
    );
    expect(a.priority).toEqual([]);
    expect(a.reviewSections).toEqual([]);
  });

  it("틀린 문항이 한 소단원에 몰리지 않으면 둘째 문장이 «가장 많은» 사실만 적는다", () => {
    const input = clone();
    input.current.items = input.current.items.map((q) =>
      [4, 8, 16].includes(q.no)
        ? { ...q, correct: false }
        : { ...q, correct: true },
    );
    expect(text(buildExamReportAnalysis(input).summary)).toBe(
      "기본 10문항 중 9문항, 응용 8문항 중 7문항, 심화 7문항 중 6문항을 맞혔습니다. " +
        "틀린 3문항 가운데 2문항이 «꺾은선그래프 내용 알아보기»입니다.",
    );
  });

  it("대단원이 둘 이상이면 단원별은 대단원이다", () => {
    const input = clone();
    input.current.items = input.current.items.map((q) =>
      q.no > 20 ? { ...q, chapter: "4. 사각형" } : q,
    );
    expect(
      buildExamReportAnalysis(input).byUnit.map((u) => [
        u.name,
        u.right,
        u.total,
      ]),
    ).toEqual([
      ["5. 꺾은선그래프", 15, 20],
      ["4. 사각형", 3, 5],
    ]);
  });

  it("입력을 바꾸지 않는다 · 같은 입력이면 같은 출력", () => {
    const input = clone();
    const before = structuredClone(input);
    expect(buildExamReportAnalysis(input)).toEqual(
      buildExamReportAnalysis(input),
    );
    expect(input).toEqual(before);
  });
});
