// @vitest-environment node
/**
 * 채점 줄의 다섯째 칸(`after` — 이 기준이 기대는 앞 기준)이 교정(`prepareReasoningText`)을 지나 채점 기준의
 * «앞 기준 번호»(`carryForward.fromFactKeys`)가 된다. 전에는 교정이 이 칸을 버려 늘 «앞의 모든 기준»이었다
 * (2026-12-24 — 공개한 판에는 after 를 쓴 문항이 없었다).
 */
import { describe, expect, it } from "vitest";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import type {
  HighCase,
  HighSpec,
  Marked,
} from "@/lib/examStudy/families/high/spec";

const published = highItemFamilies().find(
  (f) => f.high.lesson === "HC10101" && f.high.spec.format === "서술형",
)!;
const spec = published.high.spec as HighSpec;
type Carry = { carryForward: { fromFactKeys: string[] } };
const keys = (s: HighSpec) =>
  (
    createHighItemFamily(published.high.lesson, s).generate(0, 0)
      .rubric as unknown as {
      criteria: Carry[];
    }
  ).criteria.map((c) => c.carryForward.fromFactKeys);
/** 둘째 채점 줄에 앞 기준을 단다. */
const withAfter = (after: number[]): HighSpec => ({
  ...spec,
  make: (...args: never[]) => {
    const item = (spec.make as (...a: never[]) => HighCase)(...args);
    let n = 0;
    const steps = item.steps.map((line) => {
      if (typeof line === "string" || n++ !== 1) return line;
      const m = line as Marked;
      return [m[0], m[1], m[2], m[3], after] as Marked;
    });
    return { ...item, steps };
  },
});

describe("채점 줄의 앞 기준", () => {
  it("칸이 없으면 앞의 모든 기준이다(공개한 판 그대로)", () => {
    expect(keys(spec)).toEqual(
      (
        published.generate(0, 0).rubric as unknown as { criteria: Carry[] }
      ).criteria.map((c) => c.carryForward.fromFactKeys),
    );
    expect(keys(spec)[1]).toEqual(["step-1"]);
  });
  it("빈 목록이면 앞 기준이 없고, 다른 기준은 그대로다", () => {
    const got = keys(withAfter([]));
    expect(got[1]).toEqual([]);
    expect(got.slice(2)).toEqual(keys(spec).slice(2));
  });
});
