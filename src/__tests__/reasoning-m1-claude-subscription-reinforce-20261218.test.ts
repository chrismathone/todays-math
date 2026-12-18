import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { stableStringify } from "@/lib/examStudy/identity";
import { m1ClaudeSubscriptionReinforce20261218Families as authors } from "@/lib/examStudy/families/reasoning/m1ClaudeSubscriptionReinforce20261218";
import { m1ClaudeSubscriptionReinforce20261218Targets as targets } from "@/lib/examStudy/families/reasoning/m1ClaudeSubscriptionReinforce20261218/targets";

// Lesson of each family: J code, concept prefix and section key.
const lessons: Record<string, [string, string, string]> = {
  "reasoning-m1-csr1218-power-digit-count-range": [
    "심화상",
    "m1-01-01",
    "중1::1. 소인수분해::소수와 거듭제곱",
  ],
  "reasoning-m1-csr1218-prime-triple-remainder-classes": [
    "심화상",
    "m1-01-01",
    "중1::1. 소인수분해::소수와 거듭제곱",
  ],
  "reasoning-m1-csr1218-solution-kind-pair-count": [
    "심화중",
    "m1-03-07",
    "중1::3. 방정식::일차방정식의 활용(해의 응용)",
  ],
  "reasoning-m1-csr1218-pyramid-edge-line-pairs": [
    "심화상",
    "m1-05-03",
    "중1::5. 기본 도형::두 직선의 위치 관계",
  ],
  "reasoning-m1-csr1218-strip-fold-angle-difference": [
    "심화중",
    "m1-05-05",
    "중1::5. 기본 도형::평행선",
  ],
  "reasoning-m1-csr1218-tank-bar-depth-backward": [
    "심화상",
    "m1-07-04",
    "중1::7. 입체도형::기둥의 겉넓이와 부피",
  ],
  "reasoning-m1-csr1218-cone-lateral-sector-angles": [
    "심화중",
    "m1-07-05",
    "중1::7. 입체도형::뿔의 겉넓이와 부피",
  ],
  "reasoning-m1-csr1218-tilted-box-water-pyramid": [
    "심화중",
    "m1-07-05",
    "중1::7. 입체도형::뿔의 겉넓이와 부피",
  ],
  "reasoning-m1-csr1218-two-polygon-merged-rank-range": [
    "심화중",
    "m1-08-05",
    "중1::8. 통계::도수분포다각형",
  ],
};

const elementaryGrade = (id: string) =>
  (({ e3: "초3", e4: "초4", e5: "초5", e6: "초6" }) as const)[
    id.slice(0, 2) as "e3"
  ];

describe("중1 심화 서술형 보강 9유형 (Claude 구독 2026-12-18)", () => {
  it("covers exactly the nine requested lesson slots", () => {
    expect(authors.map((a) => a.id).sort()).toEqual(
      Object.keys(lessons).sort(),
    );
    expect(Object.keys(targets).sort()).toEqual(Object.keys(lessons).sort());
    const slots = authors
      .map((a) => `${lessons[a.id][1]} ${a.difficulty}`)
      .sort();
    expect(slots).toEqual(
      [
        "m1-01-01 심화상",
        "m1-01-01 심화상",
        "m1-03-07 심화중",
        "m1-05-03 심화상",
        "m1-05-05 심화중",
        "m1-07-04 심화상",
        "m1-07-05 심화중",
        "m1-07-05 심화중",
        "m1-08-05 심화중",
      ].sort(),
    );
  });

  const bank = getConceptBlankCoreGradeBank("중1");
  for (const author of authors) {
    it(`${author.id}: concepts, verification and tamper rejection`, () => {
      const [difficulty, prefix, section] = lessons[author.id];
      const family = createReasoningFamily(author);
      expect(author.difficulty).toBe(difficulty);
      expect(family.directSelectionOnly).toBe(true);
      expect(author.cases.length).toBeGreaterThanOrEqual(4);
      for (const id of targets[author.id]) {
        expect(id.startsWith(prefix + "-")).toBe(true);
        expect(bank.concepts.find((c) => c.id === id)?.section).toBe(section);
      }
      for (const id of author.prerequisites ?? []) {
        if (id.startsWith("m1-")) {
          expect(id < prefix).toBe(true);
          expect(bank.concepts.some((c) => c.id === id)).toBe(true);
        } else {
          const grade = elementaryGrade(id);
          expect(grade).toBeDefined();
          expect(
            getConceptBlankCoreGradeBank(grade).concepts.some(
              (c) => c.id === id,
            ),
          ).toBe(true);
        }
      }
      const answers = new Set<string>();
      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        answers.add(item.answer);
        const checked = family.verify(item);
        expect(checked, checked.errors.join("\n")).toMatchObject({
          valid: true,
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        expect(
          family.verify({ ...item, answer: item.answer + ", $1$" }).valid,
        ).toBe(false);
        if (item.figureSpec) {
          const moved = structuredClone(item.figureSpec) as Record<
            string,
            unknown
          >;
          moved.__tampered = true;
          expect(family.verify({ ...item, figureSpec: moved }).valid).toBe(
            false,
          );
          expect(family.verify({ ...item, figureSpec: null }).valid).toBe(
            false,
          );
        }
        const solution = item.solution ?? "";
        expect(solution).not.toMatch(
          /(?:^|\n)\s*(?:\d+[.)]|\(\d+\)|[①-⑩])|[?？]|단계|하자|보자/u,
        );
        const { rubric } = item;
        if (rubric?.revision !== 2) throw new Error("native rubric");
        expect(rubric.totalPoints).toBe(7);
        expect(rubric.criteria.map(({ points }) => points)).toEqual([
          2, 2, 2, 1,
        ]);
      }
      expect(answers.size).toBe(author.cases.length);
      // The served rotation never repeats a branch or an answer back to back.
      const cycle = author.cases.map((_, i) => {
        const task = family.generate(0, i);
        return author.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(task.parameters),
        )!;
      });
      for (const [i, entry] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(entry.branch).not.toEqual(next.branch);
        expect(entry.answer).not.toEqual(next.answer);
      }
    });
  }
});

// Each main condition changes the answer when it is dropped.
describe("조건의 필요성", () => {
  it("prime triples: without the bound more primes join, without p+b fewer are excluded", () => {
    const isPrime = (n: number) =>
      n > 1 &&
      [...Array(Math.floor(Math.sqrt(n)) + 1).keys()]
        .slice(2)
        .every((d) => n % d);
    const hits = (limit: number, a: number, b: number) =>
      [...Array(limit + 1).keys()].filter(
        (p) => isPrime(p) && isPrime(p + a) && isPrime(p + b),
      );
    expect(hits(50, 2, 6)).toEqual([5, 11, 17, 41]);
    expect(hits(110, 2, 6).length).toBeGreaterThan(4);
    expect(
      [...Array(51).keys()].filter((p) => isPrime(p) && isPrime(p + 2)).length,
    ).toBeGreaterThan(4);
  });

  it("solution kinds: counting a=q or integer roots changes the count", () => {
    let other = 0;
    let all = 0;
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++) {
        all++;
        if (a !== 3 && (b - 5) % (a - 3) !== 0) other++;
      }
    expect(other).toBe(10);
    expect(all - 20).not.toBe(other);
  });

  it("strip fold: the triangle condition removes 92° when the difference is 96°", () => {
    const both = [(180 - 96) / 3, (180 + 96) / 3];
    expect(both).toEqual([28, 92]);
    expect(both.filter((x) => 180 - 2 * x > 0)).toEqual([28]);
  });

  it("cone: without r < l a full-or-more sector would be counted", () => {
    const angles = (k: number, strict: boolean) => {
      const out: number[] = [];
      for (let r = 1; r <= k; r++)
        if (
          k % r === 0 &&
          (strict ? r < k / r : true) &&
          (360 * r) % (k / r) === 0
        )
          out.push((360 * r) / (k / r));
      return out;
    };
    expect(angles(56, true)).toEqual([315]);
    expect(angles(56, false).length).toBeGreaterThan(1);
  });

  it("tilted box: both edge bounds exclude pairs", () => {
    const pairs = (
      a: number,
      c: number,
      prod: number,
      useA: boolean,
      useC: boolean,
    ) => {
      const out: number[] = [];
      for (let x = 1; x <= prod; x++)
        if (prod % x === 0 && (!useA || x <= a) && (!useC || prod / x <= c))
          out.push(prod / x);
      return out;
    };
    expect(pairs(8, 12, 48, true, true)).toEqual([12, 8, 6]);
    expect(pairs(8, 12, 48, false, true).length).toBeGreaterThan(3);
    expect(pairs(8, 12, 48, true, false).length).toBeGreaterThan(3);
  });

  it("tank: ignoring either submersion check gives a different depth", () => {
    // Case 1: final 15 cm above the 12 cm bar, before the pour below it.
    const water = 300 * 15 - 60 * 12 - 1380;
    expect(water / 240).toBe(10);
    expect(water / 300).not.toBe(10);
    expect((300 * 15 - 1380) / 300).not.toBe(10);
  });
});
