/** 유형마다 차시 하나, 그 차시의 핵심 개념, 풀이가 실제로 쓰는 공식 성취기준. */
export type HighTarget = {
  lesson: string;
  concepts: readonly string[];
  standards: readonly string[];
};
export const highReasoningTargets: Readonly<Record<string, HighTarget>> = {
  "reasoning-h1-polynomial-lifted-remainder": {
    lesson: "HC10110",
    concepts: ["h1-01-10-c1", "h1-01-10-c3"],
    standards: ["10공수1-01-01", "10공수1-01-02"],
  },
  "reasoning-h1-polynomial-shift-identity": {
    lesson: "HC10107",
    concepts: ["h1-01-07-c1", "h1-01-07-c2", "h1-01-07-c3"],
    standards: ["10공수1-01-02"],
  },
  "reasoning-h1-inequality-two-sided-integers": {
    lesson: "HC10230",
    concepts: ["h1-02-30-c1", "h1-02-30-c2"],
    standards: ["10공수1-02-11"],
  },
  "reasoning-h1-equation-quartic-root-census": {
    lesson: "HC10215",
    concepts: ["h1-02-15-c1", "h1-02-15-c2"],
    standards: [
      "10공수1-02-02",
      "10공수1-02-03",
      "10공수1-02-07",
      "10공수1-02-11",
    ],
  },
  "reasoning-h1-counting-anchored-groups": {
    lesson: "HC10304",
    concepts: ["h1-03-04-c1", "h1-03-04-c2"],
    standards: ["10공수1-03-01", "10공수1-03-03"],
  },
  "reasoning-h1-counting-gap-parity": {
    lesson: "HC10303",
    concepts: ["h1-03-03-c1", "h1-03-03-c2"],
    standards: ["10공수1-03-01", "10공수1-03-03"],
  },
  "reasoning-h1-matrix-square-expansion": {
    lesson: "HC10404",
    concepts: ["h1-04-04-c1"],
    standards: ["10공수1-04-02"],
  },
  "reasoning-h1-matrix-commuting-quadratic": {
    lesson: "HC10404",
    concepts: ["h1-04-04-c1", "h1-04-04-c2"],
    standards: ["10공수1-02-02", "10공수1-04-02"],
  },
};
export function highTargetOf(familyId: string): HighTarget | undefined {
  return Object.hasOwn(highReasoningTargets, familyId)
    ? highReasoningTargets[familyId]
    : undefined;
}
