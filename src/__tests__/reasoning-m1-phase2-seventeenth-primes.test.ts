import { renderToString } from "katex";
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1WrittenPhase2SeventeenthPrimesFamilies as authors } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SeventeenthPrimes";
import { m1WrittenPhase2SeventeenthPrimesTargets as targets } from "@/lib/examStudy/families/reasoning/m1WrittenPhase2SeventeenthPrimes/targets";

const expressions = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/gu)].map(([, value]) => value);

function solvePowerReading(content: string) {
  const [minimumBase, first, middle, last] = expressions(content).map(Number);
  expect(minimumBase).toBe(2);
  const matches = [];
  // Every possible translation is positive and less than the first reading.
  for (let offset = 1; offset < first; offset++) {
    const start = first - offset;
    const end = last - offset;
    for (let base = minimumBase; base <= start; base++) {
      if (start * base ** 3 !== end) continue;
      let exponent = 1;
      while (base ** exponent < start) exponent++;
      if (base ** exponent !== start) continue;
      const readings = [start * base, start * base ** 2];
      for (const [index, value] of readings.entries()) {
        if (value + offset === middle)
          matches.push([base, exponent, offset, index === 0 ? "셋째" : "둘째"]);
      }
    }
  }
  return matches;
}

function checkPrimeCover(content: string, answer: string) {
  if (content.includes("반드시 남는 합성수")) {
    const [cardList, testList] = content.split("사용할 수 있는 검사는");
    const cards = expressions(cardList).map(Number);
    const tests = expressions(testList).map(Number);
    const primes = cards.filter((n) => countWithMultiplicity(n) === 1);
    const allowed = tests.filter((factor) =>
      primes.every((n) => n % factor !== 0),
    );
    const remaining = cards.filter(
      (n) => !primes.includes(n) && allowed.every((factor) => n % factor !== 0),
    );
    expect(
      expressions(answer).flatMap((row) => row.split(/,\s*/).map(Number)),
    ).toEqual(remaining);
    return;
  }
  const numbers = expressions(content).map(Number);
  const tests = numbers.slice(-4);
  const cards = numbers.slice(0, -4);
  expect(tests).toEqual([2, 3, 5, 7]);
  const primes = cards.filter((card) =>
    Array.from({ length: card - 2 }, (_, i) => i + 2).every(
      (divisor) => card % divisor !== 0,
    ),
  );
  const groups = tests.reduce<number[][]>(
    (all, test) => [...all, ...all.map((group) => [...group, test])],
    [[]],
  );
  const covering = groups.filter((group) => {
    const left = cards.filter((card) =>
      group.every((test) => card % test !== 0),
    );
    return left.toString() === primes.toString();
  });
  const minimum = Math.min(...covering.map((group) => group.length));
  const optimal = covering.filter((group) => group.length === minimum);
  const printed = expressions(answer);
  expect(Number(printed[0])).toBe(minimum);
  expect(printed.slice(1, 1 + optimal.length).sort()).toEqual(
    optimal.map((group) => `(${group.join(",")})`).sort(),
  );
  expect(printed.slice(1 + optimal.length).map(Number)).toEqual(primes);
}

function countWithMultiplicity(value: number): number {
  if (value === 1) return 0;
  for (let divisor = 2; divisor <= value; divisor++) {
    if (value % divisor === 0)
      return 1 + countWithMultiplicity(value / divisor);
  }
  throw new Error("Expected a positive integer");
}

function checkBalancedPairs(content: string, answer: string) {
  const [factorization] = expressions(content);
  const powers = [...factorization.matchAll(/(\d+)\^\{(\d+)\}/gu)];
  expect(powers).toHaveLength(3);
  const n = powers.reduce(
    (value, [, prime, exponent]) => value * Number(prime) ** Number(exponent),
    1,
  );
  const pairs = [];
  for (let x = 1; x * x <= n; x++) {
    const y = n / x;
    if (!Number.isInteger(y)) continue;
    if (countWithMultiplicity(x) === countWithMultiplicity(y))
      pairs.push(`(${x},${y})`);
  }
  if (pairs.length)
    expect(expressions(answer)).toEqual([...pairs, String(pairs.length)]);
  else expect(answer).toBe("조건에 맞는 약수쌍은 없다.");
}

function checkDivisorSum(content: string, answer: string) {
  if (content.includes("자신을 제외한")) {
    const [, , , cap, , sum] = expressions(content);
    const total = Number(sum);
    const results = [];
    for (let p = 2; p <= Number(cap); p++) {
      if (countWithMultiplicity(p) !== 1) continue;
      for (let q = 2; q <= total; q++) {
        if (p === q || countWithMultiplicity(q) !== 1) continue;
        const value = p * p * q;
        let sumOfDivisors = 0;
        for (let d = 1; d * d <= value; d++) {
          if (value % d !== 0) continue;
          sumOfDivisors += d;
          if (d * d !== value) sumOfDivisors += value / d;
        }
        if (sumOfDivisors - value === total) results.push(value);
      }
    }
    expect(expressions(answer).map(Number)).toEqual(
      results.sort((a, b) => a - b),
    );
    return;
  }
  const [, , , maxBase, , , , sum] = expressions(content);
  const max = Number(maxBase);
  const total = Number(sum);
  expect(max).toBeGreaterThan(1);
  expect(total).toBeGreaterThan(max);
  const primes = new Set<number>();
  for (let n = 2; n < total; n++) {
    if ([...primes].every((p) => n % p !== 0)) primes.add(n);
  }
  const results = [];
  for (let n = 2; n < total; n++) {
    const meetsPrimeShape = [...primes].some(
      (p) =>
        p <= max &&
        n % (p * p) === 0 &&
        n / (p * p) !== p &&
        primes.has(n / (p * p)),
    );
    if (!meetsPrimeShape) continue;
    let divisorSum = 0;
    for (let d = 1; d <= n; d++) {
      if (n % d === 0) divisorSum += d;
    }
    if (divisorSum === total) results.push(n);
  }
  expect(results.length).toBeGreaterThan(0);
  expect(expressions(answer).map(Number)).toEqual(results);
}

describe("중1 소수와 소인수분해 심화중 서술형 17차", () => {
  const concepts = new Map(
    getConceptBlankCoreGradeBank("중1").concepts.map((concept) => [
      concept.id,
      concept.section.split("::").at(-1),
    ]),
  );
  const anchors = {
    "reasoning-m1-phase2-missing-power-reading": {
      targets: ["m1-01-01-c6"],
      prerequisites: ["m1-01-01-c5"],
      check(content: string, answer: string) {
        const printed = [
          ...expressions(answer).map(Number),
          answer.match(/지워진 기록은 (둘째|셋째)$/u)?.[1],
        ];
        expect(solvePowerReading(content)).toEqual([printed]);
      },
    },
    "reasoning-m1-phase2-minimum-prime-checks": {
      targets: ["m1-01-01-c4"],
      prerequisites: ["m1-01-01-c1", "m1-01-01-c2"],
      check: checkPrimeCover,
    },
    "reasoning-m1-phase2-balanced-factor-pairs": {
      targets: ["m1-01-02-c5"],
      prerequisites: ["m1-01-02-c4", "m1-01-01-c6"],
      check: checkBalancedPairs,
    },
    "reasoning-m1-phase2-divisor-sum-recovery": {
      targets: ["m1-01-02-c5"],
      prerequisites: ["m1-01-02-c4", "m1-01-01-c1"],
      check: checkDivisorSum,
    },
  };
  for (const author of authors) {
    it(`checks every printed case, concept and native criterion for ${author.id}`, () => {
      const family = createReasoningFamily(author);
      const anchor = anchors[author.id as keyof typeof anchors];
      expect(family.directSelectionOnly).toBe(true);
      const size =
        author.id === "reasoning-m1-phase2-missing-power-reading" ? 8 : 10;
      expect(family.paramDomain).toMatchObject({ kind: "finite", size });
      expect(targets[author.id]).toEqual(anchor.targets);
      expect(author.prerequisites).toEqual(anchor.prerequisites);
      for (const id of anchor.targets)
        expect(concepts.get(id)).toBe(author.section);
      for (const id of anchor.prerequisites)
        expect(concepts.has(id)).toBe(true);

      for (const index of author.cases.keys()) {
        const item = family.generate(0, index);
        expect(family.generate(89 * size, index)).toEqual(item);
        anchor.check(item.content, item.answer);
        expect(item.figureSpec).toBeNull();
        expect(item.difficulty).toBe("심화중");
        const verified = family.verify(item);
        expect(verified, verified.errors.join("\n")).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        expect(family.verify({ ...item, answer: "$0$" }).valid).toBe(false);
        const solution = item.solution ?? "";
        expect(solution).not.toMatch(/(?:^|\n)\s*(?:\d+[.)]|[①-⑩])|[?？]/u);
        const { rubric } = item;
        if (rubric?.revision !== 2) throw new Error("Expected native rubric");
        const shortProof = item.answer === "조건에 맞는 약수쌍은 없다.";
        expect(rubric.totalPoints).toBe(shortProof ? 5 : 7);
        expect(
          rubric.criteria.map(({ role, points }) => [role, points]),
        ).toEqual([
          ...(shortProof ? [] : [["method", 2]]),
          ["method", 2],
          ["method", 2],
          ["answer", 1],
        ]);
        for (const [i, criterion] of rubric.criteria.slice(0, -1).entries()) {
          expect(criterion.scoring.partial).toMatchObject([{ points: 1 }]);
          expect(criterion.carryForward).toMatchObject({
            rule: "preserve-method-points",
            fromFactKeys: ["step-1", "step-2"].slice(0, i),
          });
        }
        for (const expression of expressions(
          [item.content, item.answer, solution].join("\n"),
        )) {
          expect(() =>
            renderToString(expression, { strict: "error", throwOnError: true }),
          ).not.toThrow();
        }
      }
    });
  }
});
