import { describe, expect, it } from "vitest";
import {
  printSigned,
  stripSlotPointTag,
  unevaluatedArithmetic,
} from "@/lib/examStudy/families/reasoning/boundedFormulaFamily";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";

// 2026-12-18 repair: bounded formula families must not print arithmetic the
// student has to undo (P_{5-1}, \le 20-1, x+(5)), must not use tools from a
// later grade, and must keep each corrected edition verifiable.

const REPAIRED = [
  "reasoning-m1-j10203-formula-dcc82df16af9",
  "reasoning-m1-j10307-formula-6dd32a6b7c09",
  "reasoning-j10402-formula-0a2394098722",
  "reasoning-m1-j10204-formula-22b6ba8a7889",
  "reasoning-m2-j20409-formula-cab55f0e73ec",
  "reasoning-m2-j20703-formula-9cd75a0f46e8",
  "reasoning-m2-j20705-formula-6246f614e36e",
  "reasoning-m1-j10702-formula-6c828cb551d1",
  "reasoning-m1-j10302-formula-225d1afcc087",
  "reasoning-m2-j20402-formula-8249bdabc69a",
  "reasoning-m2-j20702-formula-9daaa2e09587",
  "reasoning-m1-j10505-formula-b2656db30fc1",
  "reasoning-m2-j20104-formula-bcf12e7c19e5",
  "reasoning-m2-j20206-formula-538d02ca62d2",
  "reasoning-m2-j20308-formula-8f10d9cdcbea",
  "reasoning-m1-j10203-formula-e94e285b4747",
  "reasoning-m1-j10703-formula-22656f707ed9",
] as const;

const families = new Map(REASONING_STUDY_FAMILIES.map((f) => [f.id, f]));

function drafts(id: string) {
  const family = families.get(id);
  if (!family) throw new Error(`${id} 이 등록되어 있지 않다`);
  if (family.paramDomain.kind !== "finite") throw new Error(`${id} 은 유한 판이 아니다`);
  const size = family.paramDomain.size;
  return {
    family,
    drafts: Array.from({ length: size }, (_, seed) => family.generate(seed, 0)),
  };
}

describe("printSigned", () => {
  it("writes signed terms without a bracketed positive", () => {
    expect(printSigned("+", 5)).toBe("+5");
    expect(printSigned("+", -2)).toBe("-2");
    expect(printSigned("-", 5)).toBe("-5");
    expect(printSigned("-", -2)).toBe("+2");
    expect(printSigned("(", 5)).toBe("5");
    expect(printSigned("(", -2)).toBe("(-2)");
    expect(printSigned("", -2)).toBe("-2");
  });
  it("refuses a signed zero term", () => {
    expect(() => printSigned("+", 0)).toThrow();
  });
});

describe("unevaluatedArithmetic", () => {
  it.each([
    ["$\\mathrm{P}_{5-1}$", "첨자 속 계산"],
    ["$x\\le 20-1$", "범위 끝의 계산"],
    ["$x+(5)$", "괄호로 감싼 양수"],
    ["$2x\\times(3)$", "괄호로 감싼 양수"],
    ["$ax+(-5)y$", "계수 뒤 음수 괄호"],
  ])("flags %s", (text, name) => {
    expect(unevaluatedArithmetic(text).join()).toContain(name);
  });
  it.each([
    "$x-(-2)$",
    "$\\ge 7-3x_2$",
    "$\\le 2-a$",
    "$\\times(3+4)$",
    "$\\mathrm{P}_{k}$",
    "$(-3)\\times 2$",
  ])("lets %s through", (text) => {
    expect(unevaluatedArithmetic(text)).toEqual([]);
  });
});

describe("stripSlotPointTag", () => {
  it.each([
    ["($2$점) 식을 세운다.", 2, "식을 세운다."],
    ["[$2$점] 식을 세운다.", 2, "식을 세운다."],
    ["$2$점: 식을 세운다.", 2, "식을 세운다."],
    ["항목 $1$($2$점): 식을 세운다.", 2, "식을 세운다."],
    ["식을 세운다. ($1$점)", 1, "식을 세운다."],
  ])("drops %s", (text, points, expected) => {
    expect(stripSlotPointTag(text, points)).toBe(expected);
  });
  it.each([
    ["($1$점) 다른 배점은 둔다.", 2],
    ["하나만 쓰면 $1$점이다.", 1],
    ["($2$점)", 2],
  ])("keeps %s", (text, points) => {
    expect(stripSlotPointTag(text, points)).toBe(text);
  });
});

describe("repaired bounded formula families", () => {
  it.each(REPAIRED)("%s verifies every edition and prints no leftover arithmetic", (id) => {
    const { family, drafts: list } = drafts(id);
    for (const draft of list) {
      expect(unevaluatedArithmetic(draft.content)).toEqual([]);
      expect(family.verify(draft).errors).toEqual([]);
      const marks = JSON.stringify(draft.rubric);
      expect(marks).not.toMatch(/"(?:expected|full)":"[(\[]?\$2\$점/);
      expect(marks).not.toMatch(/"condition":"[(\[]?\$1\$점/);
    }
  });

  it("keeps grade tools: no factoring trick in J20402, no elimination in J10702", () => {
    const j20402 = drafts("reasoning-m2-j20402-formula-8249bdabc69a").drafts;
    for (const d of j20402) {
      expect(d.solution).not.toMatch(/\(p-\d+\)\(q-\d+\)=/);
      expect(d.solution).toMatch(/의 양의 약수/);
    }
    const j10702 = drafts("reasoning-m1-j10702-formula-6c828cb551d1").drafts;
    for (const d of j10702) expect(d.solution).not.toMatch(/연립|소거/);
  });

  it("explains the external bisector ratio in J20702", () => {
    for (const d of drafts("reasoning-m2-j20702-formula-9daaa2e09587").drafts) {
      expect(d.solution).toContain("평행한 직선");
      expect(d.solution).toMatch(/\\overline\{\\mathrm\{BE\}\}:\\overline\{\\mathrm\{CE\}\}/);
    }
  });

  it("makes every J10505 condition remove a candidate", () => {
    for (const d of drafts("reasoning-m1-j10505-formula-b2656db30fc1").drafts)
      expect(d.solution).toContain("탈락");
  });
});
