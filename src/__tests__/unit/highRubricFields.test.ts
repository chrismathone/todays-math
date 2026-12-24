// @vitest-environment node
/**
 * 채점 기준의 선택 칸 셋 — 기준의 배점(`points`) · 근거 글(`evidence`) · 답 기준의 흔한 오류(`answerError`).
 * 칸이 없으면 지금과 글자까지 같고(공개한 판), 있으면 그 값을 쓰며, 새 글도 같은 검사(조사 · 수식 · 뒤 과목 말)를 지난다.
 */
import { describe, expect, it } from "vitest";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import type {
  HighCase,
  HighSpec,
  Marked,
} from "@/lib/examStudy/families/high/spec";

type Rubric = {
  totalPoints: number;
  criteria: {
    criterionId: string;
    points: number;
    evidence: string;
    errors: string[];
    scoring: { partial: { points: number }[] };
  }[];
};
const published = highItemFamilies().find(
  (f) => f.high.lesson === "HC10101" && f.high.spec.format === "서술형",
)!;
const spec = published.high.spec as HighSpec;
const rubricOf = (s: HighSpec) =>
  createHighItemFamily(published.high.lesson, s).generate(0, 0)
    .rubric as unknown as Rubric;
/** 앞의 채점 줄 둘에 칸을 단다. */
const withFields = (
  extra: [NonNullable<Marked[5]>, NonNullable<Marked[5]>],
  answerError?: string,
): HighSpec => ({
  ...spec,
  make: (...args: never[]) => {
    const item = (spec.make as (...a: never[]) => HighCase)(...args);
    let n = 0;
    const steps = item.steps.map((line) => {
      if (typeof line === "string" || n >= 2) return line;
      const m = line as Marked;
      return [m[0], m[1], m[2], m[3], m[4], extra[n++]] as Marked;
    });
    return {
      ...item,
      steps,
      ...(answerError !== undefined && { answerError }),
    };
  },
});

describe("채점 기준의 선택 칸", () => {
  it("칸이 없으면 공개한 판과 글자까지 같다", () => {
    expect(JSON.stringify(rubricOf(spec))).toBe(
      JSON.stringify(published.generate(0, 0).rubric),
    );
  });
  it("3점과 1점을 섞으면 총점은 기준 점수의 합이고, 1점 기준은 부분 점수가 없다", () => {
    const before = rubricOf(spec);
    const r = rubricOf(
      withFields(
        [{ points: 3, evidence: "두 식을 더한 결과" }, { points: 1 }],
        "$A$, $B$, $C$ 가운데 하나만 구하였다.",
      ),
    );
    const [first, second] = r.criteria;
    expect(first!.points).toBe(3);
    expect(first!.evidence).toBe("두 식을 더한 결과");
    expect(first!.scoring.partial).toEqual([
      expect.objectContaining({ points: 1 }),
    ]);
    expect(second!.points).toBe(1);
    expect(second!.scoring.partial).toEqual([]);
    expect(second!.evidence).toBe("풀이 근거 2");
    expect(r.totalPoints).toBe(r.criteria.reduce((n, c) => n + c.points, 0));
    expect(r.totalPoints).toBe(before.totalPoints + 1 - 1);
    expect(r.criteria.at(-1)!.errors).toEqual([
      "$A$, $B$, $C$ 가운데 하나만 구하였다.",
    ]);
    expect(r.criteria.at(-1)!.points).toBe(1);
  });
  it("새 글도 조사 · 수식 · 뒤 과목 말 검사를 지난다", () => {
    expect(() =>
      rubricOf(withFields([{ evidence: "도함수를 쓴 식" }, {}])),
    ).toThrow("범위");
    expect(() =>
      rubricOf(withFields([{}, {}], "$\\frac{1}{$ 를 썼다.")),
    ).toThrow();
    expect(() =>
      rubricOf(withFields([{}, {}], "도함수로 답을 구하였다.")),
    ).toThrow("범위");
  });
});
