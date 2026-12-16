import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m1ReachAnchors as allM1MappedAnchors,
  m1ReachFamilies,
} from "@/lib/examStudy/families/reasoning/m1Reach";

const m1ReachAnchors = Object.fromEntries(
  Object.entries(allM1MappedAnchors).filter(([id]) =>
    id.startsWith("reasoning-m1-reach-"),
  ),
);

const terms: Record<string, string> = {
  "m1-01-01-c1": "소수",
  "m1-01-01-c3": "짝수인 소수와 $1$의 갈래",
  "m1-01-02-c5": "소인수분해로 약수 구하기",
  "m1-01-02-c6": "약수의 개수",
  "m1-01-02-c7": "제곱인 수",
  "m1-01-03-c3": "최대공약수의 성질",
  "m1-01-04-c3": "최소공배수의 성질",
  "m1-01-04-c5": "소인수분해로 최소공배수 구하기",
  "m1-02-02-c4": "절댓값이 같은 두 수",
  "m1-02-02-c5": "수의 대소 관계",
  "m1-03-04-c4": "해(근)",
  "m1-03-04-c7": "$ax+b=cx+d$가 항등식이 될 조건",
};
const shared = [
  "m1-01-01-c1",
  "m1-01-02-c6",
  "m1-01-03-c3",
  "m1-01-04-c5",
  "m1-02-02-c4",
  "m1-03-04-c4",
];

function family(name: string) {
  const value = m1ReachFamilies.find(
    (f) => f.id === `reasoning-m1-reach-${name}`,
  );
  if (!value) throw Error(`유형 누락 ${name}`);
  return value;
}

const numbers = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);
const groups = (text: string) =>
  [...text.matchAll(/\$\(([^$()]+)\)\$/g)].map((m) => numbers(m[1]));
const naturals = (end: number) => Array.from({ length: end }, (_, i) => i + 1);
const isPrime = (n: number) =>
  n >= 2 &&
  naturals(Math.floor(Math.sqrt(n)))
    .slice(1)
    .every((d) => n % d !== 0);

function primeCounts(n: number) {
  const counts = new Map<number, number>();
  for (let p = 2; p <= n; p++) {
    while (n % p === 0) {
      counts.set(p, (counts.get(p) ?? 0) + 1);
      n /= p;
    }
  }
  return counts;
}

// Ignore actual primes and input order. For keeping the same common multiples
// only the locations of the maxima matter. For matching two divisibility
// tests the relative order of all three exponents matters, including ties.
function comparisonShape(values: number[], mode: "maximum" | "order") {
  const rows = values.map(primeCounts);
  const primes = [...new Set(rows.flatMap((row) => [...row.keys()]))];
  const columns = primes
    .map((p) => {
      const exponents = rows.map((row) => row.get(p) ?? 0);
      const levels = [...new Set(exponents)].sort((a, b) => a - b);
      return exponents.map((e) =>
        mode === "maximum"
          ? Number(e === Math.max(...exponents))
          : levels.indexOf(e),
      );
    })
    .filter((column) => column.some(Boolean));
  const shapes: string[] = [];
  function order(indices: number[]) {
    if (indices.length === rows.length) {
      shapes.push(
        columns
          .map((column) => indices.map((i) => column[i]).join(""))
          .sort()
          .join("/"),
      );
      return;
    }
    for (let i = 0; i < rows.length; i++)
      if (!indices.includes(i)) order([...indices, i]);
  }
  order([]);
  return shapes.sort()[0];
}

describe("중1 교재의 차시별 핵심 개념과 지면 검증", () => {
  it("해설에 인쇄되는 중간 숫자식의 등호와 부등호도 실제 계산값과 일치한다", () => {
    const faults: string[] = [];
    for (const f of m1ReachFamilies)
      for (const row of f.cases) {
        let checked = 0;
        const statements = [
          ...row.steps,
          ...row.methods.flatMap(({ full, partial, alternative }) => [
            full,
            partial,
            alternative,
          ]),
        ];
        for (const [, formula] of statements
          .join("\n")
          .matchAll(/\$([^$\n]+)\$/g)) {
          const source = formula
            .replace(/\\times/g, "*")
            .replace(/\\div/g, "/")
            .replace(/\\ne/g, "!")
            .replace(/(\d+)\^\{?(\d+)\}?/g, (_, base, power) =>
              String(Number(base) ** Number(power)),
            );
          if (/[a-z,]/i.test(source) || !/[=<>!]/.test(source)) continue;
          const parts = source.split(/([=<>!])/);
          let a = evaluatePrintedExpression(parts[0], {});
          for (let i = 1; i < parts.length; i += 2) {
            const op = parts[i],
              b = evaluatePrintedExpression(parts[i + 1], {});
            const correct =
              op === "="
                ? a === b
                : op === "<"
                  ? a < b
                  : op === ">"
                    ? a > b
                    : a !== b;
            if (!correct) faults.push(`${f.id} $${formula}$`);
            checked++;
            a = b;
          }
        }
        expect(checked, row.content).toBeGreaterThan(0);
      }
    expect(faults).toEqual([]);
  });

  it("교재와 개념 은행에 모두 있는 실제 개념을 두 난도에서 다르게 다룬다", () => {
    const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
      .concepts as { id: string; term: string; section: string }[];
    const lessons = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
    ) as { sectionKey: string; conceptIds: string[] }[];
    const ids = m1ReachFamilies.map((f) => f.id);
    expect(Object.keys(m1ReachAnchors).sort()).toEqual([...ids].sort());
    expect(new Set(Object.values(m1ReachAnchors).flat())).toEqual(
      new Set(Object.keys(terms)),
    );
    for (const difficulty of ["심화중", "심화상"]) {
      const members = m1ReachFamilies.filter(
        (f) => f.difficulty === difficulty,
      );
      expect(members.length).toBeGreaterThanOrEqual(shared.length);
      for (const id of shared)
        expect(members.some((f) => m1ReachAnchors[f.id].includes(id))).toBe(
          true,
        );
    }
    for (const f of m1ReachFamilies) {
      expect(f.grade).toBe("중1");
      expect(f.id).toMatch(/^reasoning-m1-reach-[a-z-]+$/);
      const refs = m1ReachAnchors[f.id];
      expect(new Set(refs).size).toBe(refs.length);
      expect([1, 2]).toContain(refs.length);
      for (const id of refs) {
        const lesson = lessons.find((s) => s.conceptIds.includes(id))!;
        expect(f.section).toBe(lesson.sectionKey.split("::").at(-1));
        expect(bank.find((c) => c.id === id)).toMatchObject({
          term: terms[id],
          section: lesson.sectionKey,
        });
      }
    }
  });

  for (const f of m1ReachFamilies)
    describe(f.title, () => {
      it("조건, 발문, 풀이와 채점 기준이 다르고 반복 연습에서도 정답과 갈래가 한쪽에 몰리지 않는다", () => {
        expect(f.cases.length).toBeGreaterThanOrEqual(12);
        for (const key of [
          "parameters",
          "content",
          "steps",
          "methods",
        ] as const) {
          expect(
            new Set(f.cases.map((c) => JSON.stringify(c[key]))).size,
            key,
          ).toBe(f.cases.length);
        }
        for (const key of ["answer", "branch"] as const) {
          const frequencies = new Map<string, number>();
          for (const row of f.cases)
            frequencies.set(row[key], (frequencies.get(row[key]) ?? 0) + 1);
          expect(frequencies.size).toBeGreaterThanOrEqual(2);
          expect(Math.max(...frequencies.values())).toBeLessThanOrEqual(
            f.cases.length / 2,
          );
        }
        for (const key of [
          "full",
          "partial",
          "alternative",
          "error",
        ] as const) {
          const criteria = f.cases.map((c) =>
            c.methods.map((m) => m[key]).join("\n"),
          );
          expect(new Set(criteria).size, key).toBe(f.cases.length);
        }
      });

      it("원문과 통합 교정본을 각각 풀고 수식, 조사, 문어체, 단계별 채점 및 변조 거절을 확인한다", () => {
        const compiled = createReasoningFamily(f);
        const seen = new Set<string>();
        const cycle = f.cases.map((_, i) => {
          const draft = compiled.generate(0, i);
          const row = f.cases.find((c) => c.content === draft.content)!;
          seen.add(row.content);
          const { corrected, changes } = proofreadReasoningCase(f, row);
          expect(changes, row.content).toEqual([]);
          expect(f.solve(row.content), row.content).toBe(row.answer);
          expect(f.solve(corrected.content), corrected.content).toBe(
            corrected.answer,
          );
          expect(row.content).toMatch(/설명하시오\.$/);
          expect(row.steps.length).toBeGreaterThanOrEqual(5);
          expect(row.steps.at(-1)).toContain(row.answer);
          expect(row.steps.every((s) => s.endsWith("다."))).toBe(true);
          expect(row.steps.join("\n")).not.toMatch(
            /[?？]|보자|하자|하시오|입니다|해요|단계|^[①-⑳]/m,
          );
          expect(row.methods.length).toBeGreaterThanOrEqual(3);
          for (const method of row.methods) {
            expect(new Set(Object.values(method)).size).toBe(4);
            for (const line of Object.values(method))
              expect(line.length).toBeGreaterThan(12);
          }
          const all = [
            row.content,
            f.insight,
            row.answer,
            ...row.steps,
            ...row.methods.flatMap((m) => Object.values(m)),
          ].join("\n");
          expect(bareNumbers(all)).toEqual([]);
          expect(josaFaults(all)).toEqual([]);
          // The shared checker leaves parentheses unread. In a list, tuple or
          // expression ending in a number, the final spoken number still governs.
          const lastNumbers = all.replace(
            /\$([^$\n]*)\$/g,
            (whole, math: string) => {
              const end = /(\d+)\)*$/.exec(math);
              return end ? `$${end[1]}$` : whole;
            },
          );
          expect(josaFaults(lastNumbers)).toEqual([]);
          expect(all.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[a-zA-Z0-9$]/);
          expect(all).not.toMatch(
            /\$\$|\\mathrm|undefined|NaN|Infinity|근의 공식|곱셈공식|이차방정식|연립방정식|제곱근|\\sqrt|  +/,
          );
          expect(draft.parameters).toEqual(row.parameters);
          expect(verifyDraft(compiled, draft), row.content).toMatchObject({
            valid: true,
            checks: ["independent-solution", "native-rubric"],
            errors: [],
          });
          expect(draft.rubric?.totalPoints).toBe(2 * row.methods.length + 1);
          for (const delta of [
            { content: row.content.slice(0, -1) },
            { answer: draft.answer + "." },
            { parameters: { ...draft.parameters, seed: i } },
            { solution: row.steps.slice(1).join("\n") },
            { figureSpec: {} },
            { rubric: undefined },
          ])
            expect(compiled.verify({ ...draft, ...delta }).valid).toBe(false);
          expect(() => f.solve(row.content, {})).toThrow();
          for (const bad of [
            row.content.slice(0, -1),
            row.content + "\n",
            row.content.replace(/\d+/, "0000000"),
            row.content.replace(/\$[^$]+\$/, ""),
          ]) {
            expect(() => f.solve(bad), bad).toThrow();
          }
          return row;
        });
        expect(seen.size).toBe(f.cases.length);
        for (const [i, row] of cycle.entries()) {
          const next = cycle[(i + 1) % cycle.length];
          expect(row.branch).not.toBe(next.branch);
          expect(row.answer).not.toBe(next.answer);
        }
      });
    });
});

describe("소수와 거듭제곱", () => {
  it("최대 합과 소수인 합의 수를 따로 빼면 반례가 생기며 같은 소수 두 개를 쓰는 경우도 포함한다", () => {
    const pages = family("prime-sums").cases;
    const patterns = new Set<string>();
    for (const row of pages) {
      const [largest, count] = numbers(row.content);
      expect(row.parameters).toEqual({ largest, count });
      const candidates = naturals(Math.floor(largest / 2)).filter(
        (x) => x > 2 && isPrime(x) && isPrime(largest - x),
      );
      const types = candidates.map((x) => [
        x === largest - x,
        +isPrime(x + 2) + +isPrime(largest - x + 2),
      ]);
      patterns.add(JSON.stringify(types));
      const ok = candidates.filter((_, i) => types[i][1] === count);
      expect(groups(row.answer)).toEqual(ok.map((x) => [2, x, largest - x]));
      expect(types.some(([, k]) => k !== count)).toBe(true);
      expect(
        pages.some(
          (o) =>
            o.parameters.count === count &&
            o.parameters.largest !== largest &&
            o.answer !== row.answer,
        ),
      ).toBe(true);
    }
    expect(patterns.size).toBe(pages.length);
    expect(
      pages.some((c) => groups(c.answer).some(([, b, c]) => b === c)),
    ).toBe(true);
  });

  it("뒤집은 원과 회전한 원은 하나로 합치고 닫는 차 하나라도 소수가 아닌 배열은 뺀다", () => {
    const signatures = new Set<string>();
    const pages = family("prime-ring").cases;
    for (const row of pages) {
      const values = numbers(row.content);
      expect(row.parameters).toEqual({ values });
      const even = values.filter((v) => v % 2 === 0);
      const odd = values.filter((v) => v % 2 === 1);
      const [a, b] = even.length === 2 ? even : odd;
      const four = even.length === 4 ? even : odd;
      const signaturesForOrder = [four, [...four].reverse()].flatMap((block) =>
        [
          [a, b],
          [b, a],
        ].map(([u, v]) =>
          block
            .map(
              (x) => +isPrime(Math.abs(x - u)) + 2 * +isPrime(Math.abs(x - v)),
            )
            .join(""),
        ),
      );
      signatures.add(
        JSON.stringify([isPrime(b - a), signaturesForOrder.sort()[0]]),
      );
      const answers = groups(row.answer);
      const adjacent = (x: number, y: number) => isPrime(Math.abs(x - y));
      let paths = 0,
        open = 0;
      function extend(path: number[]) {
        const last = path[path.length - 1];
        if (path.length === 6) {
          if (!adjacent(last, path[0])) {
            open++;
            return;
          }
          paths++;
          const start = path.indexOf(values[0]);
          const ring = path.slice(start).concat(path.slice(0, start));
          const reversed = [ring[0], ...ring.slice(1).reverse()];
          expect(answers).toContainEqual(ring[1] < ring[5] ? ring : reversed);
          return;
        }
        for (const v of values)
          if (!path.includes(v) && adjacent(last, v)) extend([...path, v]);
      }
      for (const v of values) extend([v]);
      expect(paths).toBe(12 * answers.length);
      expect(open).toBeGreaterThan(0);
    }
    expect(signatures.size).toBe(pages.length);
  });
});

describe("소인수분해", () => {
  it("약수만 남기는 조건과 배수 개수 조건을 각각 풀었을 때 답이 더 생긴다", () => {
    const pages = family("divisor-rows").cases;
    const shapes = new Set<string>();
    for (const row of pages) {
      const [whole, unit, count] = numbers(row.content);
      expect(row.parameters).toEqual({ whole, unit, count });
      // Exchanging prime names or scaling both printed numbers is not a new case.
      shapes.add(
        JSON.stringify([count, [...primeCounts(whole / unit).values()].sort()]),
      );
      const marked = Array<number>(6001).fill(0);
      for (let d = unit; d < marked.length; d += unit)
        for (let m = d; m < marked.length; m += d) marked[m]++;
      const match = naturals(marked.length - 1).filter(
        (n) => marked[n] === count,
      );
      expect(numbers(row.answer)).toEqual(match.filter((n) => whole % n === 0));
      expect(match.some((n) => whole % n !== 0)).toBe(true);
      expect(marked[whole]).toBeGreaterThan(count);
    }
    expect(shapes.size).toBe(pages.length);
  });

  it("약수와 제곱 약수를 따로 표시해 두 최솟값을 찾고 어느 조건도 생략할 수 없음을 검증한다", () => {
    const pages = family("square-leaders").cases;
    const shapes = new Set<string>();
    const limit = Math.max(...pages.flatMap((c) => numbers(c.answer)));
    const sizes = Array<number>(limit + 1).fill(0),
      largest = Array<number>(limit + 1).fill(0);
    for (let d = 1; d <= limit; d++)
      for (let n = d; n <= limit; n += d) sizes[n]++;
    for (let r = 1; r * r <= limit; r++)
      for (let n = r * r; n <= limit; n += r * r) largest[n] = r * r;
    for (const row of pages) {
      const [count, square] = numbers(row.content);
      expect(row.parameters).toEqual({ square, count });
      const enough = naturals(limit).filter((n) => sizes[n] === count);
      const answers = numbers(row.answer);
      expect(enough.filter((n) => largest[n] === square).slice(0, 2)).toEqual(
        answers,
      );
      expect(enough.slice(0, 2)).not.toEqual(answers);
      expect(square).toBeLessThan(answers[0]);
      expect(largest[square]).toBe(square);
      const known = primeCounts(square);
      const increments = answers.map((n) => {
        const extras = primeCounts(n / square);
        return [...known.keys()].map((p) => extras.get(p) ?? 0);
      });
      shapes.add(JSON.stringify([[...known.values()], count, increments]));
    }
    expect(shapes.size).toBe(pages.length);
  });
});

describe("공약수와 최대공약수", () => {
  it("약수의 순위를 전수 대조하고 두 순위 중 하나만 알 때 다른 첫 수가 있음을 확인한다", () => {
    const ranked = Array.from({ length: 2201 }, () => [] as number[]);
    for (let d = 2200; d > 0; d--)
      for (let n = d; n <= 2200; n += d) ranked[n].push(d);
    const pages = family("hidden-greatest").cases;
    const shapes = new Set<string>();
    for (const row of pages) {
      const [second, third] = numbers(row.content);
      expect(row.parameters).toEqual({ second, third });
      const [g, count] = numbers(row.answer);
      expect(ranked[g].length).toBe(count);
      expect(ranked[g].slice(0, 3)).toEqual([g, second, third]);
      expect(
        ranked.filter((ds) => ds[1] === second && ds[2] === third),
      ).toEqual([ranked[g]]);
      expect(ranked.some((ds) => ds[1] === second && ds[2] !== third)).toBe(
        true,
      );
      expect(ranked.some((ds) => ds[1] !== second && ds[2] === third)).toBe(
        true,
      );
      const possible = ranked.filter((ds) => ds[1] === second);
      shapes.add(
        JSON.stringify(
          possible.map((ds) => [
            ds.length,
            ds[2] === third,
            ds.at(-3) === ds.at(-2)! ** 2,
          ]),
        ),
      );
    }
    expect(shapes.size).toBe(pages.length);
  });

  it("서로 약수가 되지 않는 모든 묶음에서 최대 선택을 대조하고 꼭 넣을 수를 생략한 반례도 찾는다", () => {
    const pages = family("common-choices").cases;
    const shapes = new Set<string>();
    for (const row of pages) {
      const [greatest, required] = numbers(row.content);
      expect(row.parameters).toEqual({ greatest, required });
      // Turning all divisors into their partners, or swapping the two primes,
      // preserves every forbidden pair.
      const [a, b] = primeCounts(greatest).values(),
        [i, j] = primeCounts(required).values();
      shapes.add(
        [
          [a, b, i, j],
          [b, a, j, i],
          [a, b, a - i, b - j],
          [b, a, b - j, a - i],
        ]
          .map((s) => s.join(","))
          .sort()[0],
      );
      const choices: number[][] = [[]];
      for (const v of naturals(greatest).filter((d) => greatest % d === 0)) {
        const more = choices
          .filter((s) => s.every((t) => v % t !== 0))
          .map((s) => [...s, v]);
        choices.push(...more);
      }
      const eligible = choices.filter((s) => s.includes(required));
      const [small, large] = numbers(row.methods[1].error);
      expect(eligible.some((s) => s.includes(small))).toBe(true);
      expect(eligible.some((s) => s.includes(large))).toBe(true);
      expect(eligible.some((s) => s.includes(small) && s.includes(large))).toBe(
        false,
      );
      expect(large % small).toBe(0);
      const size = Math.max(...eligible.map((s) => s.length));
      expect(numbers(row.answer)[0]).toBe(size);
      const best = eligible.filter((s) => s.length === size);
      expect(groups(row.answer).sort()).toEqual(best.sort());
      expect(
        choices.some((s) => !s.includes(required) && s.length >= size),
      ).toBe(true);
      // Changing the gcd to 11 times the given one allows an extra choice.
      expect(best[0].every((v) => v % 11 && 11 % v)).toBe(true);
      expect(
        naturals(greatest).filter((d) => greatest % d === 0).length,
      ).toBeGreaterThan(size);
    }
    expect(shapes.size).toBe(pages.length);
  });
});

function firstMultiple(values: number[]) {
  const big = Math.max(...values);
  for (let n = big; ; n += big) if (values.every((v) => n % v === 0)) return n;
}

describe("공배수와 최소공배수", () => {
  it("소인수와 수의 이름을 지워도 최댓값의 배치와 지수의 대소관계가 다르다", () => {
    const same = family("same-multiples").cases;
    const tests = family("matching-tests").cases;
    const maxShapes = same.map((row) =>
      comparisonShape(numbers(row.content), "maximum"),
    );
    const orderShapes = tests.map((row) =>
      comparisonShape(numbers(row.content), "order"),
    );
    expect(new Set(maxShapes).size).toBe(same.length);
    expect(new Set(orderShapes).size).toBe(tests.length);
    const allPairs = tests.flatMap((row) => {
      const [a, b, c] = numbers(row.content);
      return [
        [a, b],
        [a, c],
        [b, c],
      ].map((pair) => pair.join(","));
    });
    expect(new Set(allPairs).size).toBe(allPairs.length);
  });
  it("모든 부분 목록의 첫 공배수를 비교하고 각 수가 실제 최적 선택에 쓰이는지 확인한다", () => {
    for (const row of family("same-multiples").cases) {
      const values = numbers(row.content);
      expect(row.parameters).toEqual({ values });
      expect(
        values.every((v) => values.every((w) => v === w || v % w !== 0)),
      ).toBe(true);
      const total = firstMultiple(values);
      let choices: number[][] = [[]];
      for (const v of values)
        choices = choices.concat(choices.map((xs) => [...xs, v]));
      const keeping = choices.filter(
        (s) => s.length && firstMultiple(s) === total,
      );
      const min = Math.min(...keeping.map((s) => s.length));
      const best = keeping.filter((s) => s.length === min);
      expect(numbers(row.answer)[0]).toBe(min);
      expect(groups(row.answer).sort()).toEqual(best.sort());
      expect(new Set(best.flat())).toEqual(new Set(values));
      expect(
        keeping.some((s) => s.length > min && s.length < values.length),
      ).toBe(true);
      for (const s of choices.filter((s) => s.length === min - 1)) {
        const witness = firstMultiple(s);
        expect(witness).toBeLessThan(total);
        expect(values.some((v) => witness % v !== 0)).toBe(true);
      }
    }
  });

  it("모든 배수에서의 일치와 한 배수에서의 우연한 일치를 가르고 실제로 처음 달라지는 수도 확인한다", () => {
    for (const row of family("matching-tests").cases) {
      const values = numbers(row.content);
      expect(row.parameters).toEqual({ values });
      const period = firstMultiple(values);
      const expected: number[][] = [];
      for (let n = 1; n <= period; n++) {
        const starts = values.map((v) => firstMultiple([n, v]));
        if (new Set(starts).size !== 2) continue;
        const pair = values.filter(
          (_, i) => starts.indexOf(starts[i]) !== starts.lastIndexOf(starts[i]),
        );
        if (expected.some(([x, y]) => x === pair[0] && y === pair[1])) continue;
        const first = Math.min(...starts);
        for (let m = n; m <= first; m += n) {
          expect(new Set(values.map((v) => m % v === 0)).size).toBe(
            m === first ? 2 : 1,
          );
        }
        expected.push([...pair, n, first]);
      }
      expect(groups(row.answer).sort()).toEqual(expected.sort());
      // Dropping "exactly one" admits every pair at n = the common period.
      expect(expected.length).toBeLessThan(3);
      expect(values.every((v) => period % v === 0)).toBe(true);
      expect(expected.some(([, , n, w]) => n < w)).toBe(true);
      // At n = 1 all initial tests agree although all three progressions differ.
      expect(values.every((v) => v > 1)).toBe(true);
      expect(new Set(values).size).toBe(3);
    }
  });
});

function withNumbers(content: string, values: number[]) {
  let cursor = 0;
  const result = content.replace(/-?\d+/g, () => String(values[cursor++]));
  expect(cursor).toBe(values.length);
  return result;
}

function selections(start: number, end: number, count: number) {
  const masks: number[] = [];
  function collect(from: number, left: number, mask: number) {
    if (!left) {
      masks.push(mask);
      return;
    }
    for (let n = from; n <= end - left + 1; n++)
      collect(n + 1, left - 1, mask | (1 << n));
  }
  collect(start, count, 0);
  return masks;
}

describe("수의 대소관계", () => {
  it("부호를 모두 복원하고 각 순위의 반례, 중복을 허용한 반례와 실제 배열을 대조한다", () => {
    const pages = family("rank-neighbours").cases;
    const patterns = new Set<string>();
    for (const row of pages) {
      const values = numbers(row.content);
      const magnitudes = values.slice(0, -2);
      const [rank, pivot] = values.slice(-2);
      expect(row.parameters).toEqual({ magnitudes, pivot, rank });
      patterns.add(
        magnitudes
          .map((n, i, ns) =>
            n === 0
              ? "0"
              : n === Math.abs(pivot)
                ? "p"
                : ns.indexOf(n) === ns.lastIndexOf(n)
                  ? "s"
                  : "d",
          )
          .join(""),
      );
      let lists: number[][] = [[]];
      for (const n of magnitudes)
        lists = lists.flatMap((xs) =>
          n
            ? [
                [...xs, n],
                [-n, ...xs],
              ]
            : [[...xs, 0]],
        );
      const actual = new Set<string>(),
        unranked = new Set<string>(),
        repeated = new Set<string>();
      for (const xs of lists) {
        const distinct = new Set(xs).size === xs.length;
        if (distinct) {
          const i = xs.indexOf(pivot);
          if (i > 0 && i < xs.length - 1)
            unranked.add([xs[i - 1], xs[i + 1]].join(","));
        }
        if (xs[rank - 1] === pivot)
          (distinct ? actual : repeated).add(
            [xs[rank - 2], xs[rank]].join(","),
          );
      }
      const answers = groups(row.answer);
      expect(answers.map((pair) => pair.join(",")).sort()).toEqual(
        [...actual].sort(),
      );
      expect([...repeated].some((key) => !actual.has(key))).toBe(true);
      const trap = numbers(row.methods[1].error).at(-1);
      const side = pivot < 0 ? 0 : 1;
      expect([...unranked].some((key) => numbers(key)[side] === trap)).toBe(
        true,
      );
      expect(answers.some((pair) => pair[side] === trap)).toBe(false);
      const examples = row.steps.filter((s) =>
        s.includes("이고 바로 앞과 뒤는"),
      );
      expect(examples.map((s) => groups(s)[0])).toEqual(answers);
      for (const s of examples) {
        const xs = numbers(s.split("$에서")[0]);
        expect(xs.map(Math.abs).sort((x, y) => x - y)).toEqual(magnitudes);
        expect(xs.every((n, i) => i === 0 || n > xs[i - 1])).toBe(true);
        expect(xs[rank - 1]).toBe(pivot);
        expect([xs[rank - 2], xs[rank]]).toEqual(groups(s)[0]);
      }
    }
    expect(patterns.size).toBe(pages.length);
  });

  it("두 구간의 부분집합을 독립적으로 전수 조합해 보장되는 표시 수, 최적 간격, 모든 첫 표시를 확인한다", () => {
    const f = family("marked-distances");
    const patterns = new Set<string>();
    for (const row of f.cases) {
      const values = numbers(row.content);
      const [a, b, negative, c, d, positive] = values;
      expect(row.parameters).toEqual({ a, b, negative, c, d, positive });
      const left = selections(-b, -a, negative);
      const right = selections(c, d, positive);
      const intersections = new Set<number>();
      for (const l of left) for (const r of right) intersections.add(l & r);
      let minimum = Infinity,
        best = 0;
      const starts = new Set<number>();
      const positions = naturals(Math.max(-a, d));
      for (const mask of intersections) {
        const marks = positions.filter((n) => (mask & (1 << n)) !== 0);
        minimum = Math.min(minimum, marks.length);
        const gap = Math.min(...marks.slice(1).map((n, i) => n - marks[i]));
        if (gap > best) {
          best = gap;
          starts.clear();
        }
        if (gap === best) starts.add(marks[0]);
      }
      expect(minimum).toBeGreaterThanOrEqual(2);
      patterns.add([minimum, best, starts.size].join(","));
      const ordered = [...starts].sort((x, y) => x - y);
      expect(numbers(row.answer)).toEqual([best, ...ordered]);
      const examples = row.steps.filter(
        (s) => s.includes("부터") && s.includes("씩 띄우면 표시된 수는"),
      );
      expect(examples.map((s) => numbers(s)[0])).toEqual(ordered);
      for (const [i, s] of examples.entries()) {
        const [header, neg, pos] = s.split(/음수 |양수 /).map(numbers);
        const ns = neg.slice(1),
          ps = pos.slice(1, -1);
        expect(new Set(ns).size).toBe(negative);
        expect(new Set(ps).size).toBe(positive);
        expect(ns.length).toBe(negative);
        expect(ps.length).toBe(positive);
        expect(ns.every((n) => n >= a && n <= b)).toBe(true);
        expect(ps.every((n) => n >= c && n <= d)).toBe(true);
        const marks = ps.filter((n) => ns.includes(-n));
        expect(marks).toEqual(header.slice(2));
        expect(marks.length).toBe(minimum);
        expect(marks[0]).toBe(ordered[i]);
        expect(marks.slice(1).every((n, j) => n - marks[j] === best)).toBe(
          true,
        );
      }
      // Allow either sign only once. Two marks can no longer be guaranteed.
      for (const index of [2, 5])
        expect(() =>
          f.solve(
            withNumbers(
              row.content,
              values.map((n, i) => (i === index ? 1 : n)),
            ),
          ),
        ).toThrow();
      // Relax either inner endpoint, or require one fewer of either sign.
      // This changes the extremum/first marks or invalidates the guarantee.
      for (const [index, value] of [
        [1, -1],
        [3, 1],
        [2, negative - 1],
        [5, positive - 1],
      ]) {
        const content = withNumbers(
          row.content,
          values.map((n, i) => (i === index ? value : n)),
        );
        let answer;
        try {
          answer = f.solve(content);
        } catch (e) {
          expect((e as Error).message).toMatch(/두 표시/);
        }
        expect(answer).not.toEqual(row.answer);
      }
    }
    expect(patterns.size).toBe(f.cases.length);
  });
});

describe("방정식과 그 해", () => {
  it("한 변의 값이 같은 식을 묶어 계수의 순서, 해의 부호, 서로 다른 네 수 조건을 각각 분리한다", () => {
    const pages = family("coefficient-pairs").cases;
    const signatures = new Set<string>();
    for (const row of pages) {
      const printed = numbers(row.content);
      const values = printed.slice(0, 6);
      const root = printed[6];
      expect(row.parameters).toEqual({ values, root });
      const bins = new Map<number, number[][]>();
      for (const m of values)
        for (const n of values) {
          const atRoot = m * root + n;
          const bin = bins.get(atRoot) ?? [];
          bin.push([m, n]);
          bins.set(atRoot, bin);
        }
      const valid: number[][] = [],
        reused: number[][] = [];
      for (const bin of bins.values())
        for (const [a, b] of bin)
          for (const [c, d] of bin) {
            if (a <= c) continue;
            const candidate = [a, b, c, d];
            (new Set(candidate).size === 4 ? valid : reused).push(candidate);
          }
      const tuples = groups(row.answer);
      expect([...valid].sort()).toEqual([...tuples].sort());
      expect(new Set(valid.flat())).toEqual(new Set(values));
      signatures.add(
        JSON.stringify(tuples.map((vs) => vs.map((n) => values.indexOf(n)))),
      );
      expect(reused).toContainEqual(groups(row.methods[1].error)[0]);
      for (const [a, b, c, d] of valid) {
        expect(c * root + d).toBe(a * root + b);
        expect(valid).not.toContainEqual([c, d, a, b]);
        expect(a * -root + d).toBe(c * -root + b);
        expect(valid).not.toContainEqual([a, d, c, b]);
        expect(
          row.steps.some((s) =>
            s.startsWith(`$(${a},${b},${c},${d})$에서 좌변은`),
          ),
        ).toBe(true);
      }
    }
    expect(signatures.size).toBe(pages.length);
  });

  it("처음 등식의 모든 짝에서 바꾼 식을 분류하고 항등식과 불가능한 해를 구분한다", () => {
    const f = family("exchanged-equation");
    const patterns = new Set<string>();
    const kinds = new Set<string>();
    for (const row of f.cases) {
      const [coefficient, constant, initial, k, d] = numbers(row.content);
      expect(row.parameters).toEqual({ coefficient, initial, constant });
      expect([k, d]).toEqual([coefficient, constant]);
      const firstValue = k * initial + d;
      const expected: number[][] = [],
        pairs: number[][] = [];
      const outcomes: string[] = [];
      for (let a = 1; a <= firstValue; a++) {
        const b = firstValue / a - initial;
        if (!Number.isInteger(b)) continue;
        pairs.push([a, b]);
        const term = d - a * b;
        if (b === k) {
          outcomes.push(term === 0 ? "항등식" : "해 없음");
          continue;
        }
        const x = term / (b - k);
        if (x <= 0) outcomes.push(x < 0 ? "음수" : "영");
        else if (!Number.isInteger(x)) outcomes.push("양의 분수");
        else {
          outcomes.push("자연수");
          expected.push([a, b, x]);
          expect(a * (initial + b)).toBe(k * initial + d);
          expect(b * (x + a)).toBe(k * x + d);
          expect(b * (x + 1 + a)).not.toBe(k * (x + 1) + d);
        }
      }
      expect(groups(row.answer)).toEqual(expected);
      const trials = row.steps.filter((s) => s.includes("이면 바꾼 등식은"));
      expect(trials.map((s) => groups(s)[0])).toEqual(pairs);
      expect(
        row.steps
          .filter((s) => s.includes("에서 처음 등식의 좌변은"))
          .map((s) => groups(s)[0]),
      ).toEqual(expected);
      expect(outcomes).toContain("양의 분수");
      expect(outcomes.some((s) => s === "항등식" || s === "해 없음")).toBe(
        true,
      );
      expect(trials.some((s) => s.includes("항등식"))).toBe(
        outcomes.includes("항등식"),
      );
      patterns.add(outcomes.join(","));
      for (const kind of outcomes) kinds.add(kind);
      // This swapped equation has a natural root but fails the first equality.
      const a = 1,
        b = k + 1,
        x = d - b;
      expect(x).toBeGreaterThan(0);
      expect(b * (x + a)).toBe(k * x + d);
      expect(a * (initial + b)).not.toBe(k * initial + d);
      for (const [u, v] of [
        [k + 1, d],
        [k, d + 1],
      ]) {
        const text = withNumbers(row.content, [k, d, initial, u, v]);
        expect(() => f.solve(text)).toThrow();
      }
    }
    expect(patterns.size).toBe(f.cases.length);
    expect(kinds).toEqual(
      new Set(["항등식", "해 없음", "음수", "영", "양의 분수", "자연수"]),
    );
  });
});

describe("사례표 밖의 지면과 불가능한 조건", () => {
  it("수의 대소관계에서 원래 사례와 길이나 범위가 다른 지면을 읽고 불가능한 순위와 표시를 거절한다", () => {
    const neighbours = family("rank-neighbours");
    const text = neighbours.cases[0].content
      .replace("1,3,6,7,9,11,11", "1,2,3,4,4")
      .replace("$5$번째 수가 $3$", "$2$번째 수가 $-2$");
    expect(neighbours.solve(text)).toBe("$(-4,-1)$, $(-4,1)$");
    for (const value of ["1,1,1,2,2", "1,2,4,3,4", "0,0,2,3,4"])
      expect(() =>
        neighbours.solve(text.replace("1,2,3,4,4", value)),
      ).toThrow();
    const marks = family("marked-distances");
    const choice = withNumbers(marks.cases[0].content, [-6, -1, 5, 1, 6, 5]);
    expect(marks.solve(choice)).toBe(
      "차의 최댓값 $1$, 가장 작은 표시 $1$, $2$, $3$",
    );
    for (const values of [
      [-6, -1, 2, 1, 6, 3],
      [-6, -1, 3, 1, 6, 4],
      [-6, -1, 7, 1, 6, 5],
      [-6, -1, 6, 7, 12, 6],
    ]) {
      const bad = withNumbers(choice, values);
      expect(() => marks.solve(bad)).toThrow();
    }
  });
  it("새 계수와 상수로 식을 만들고 가능한 해가 없는 등식도 구별한다", () => {
    const co = family("coefficient-pairs");
    const example = withNumbers(co.cases[0].content, [1, 2, 3, 4, 5, 6, 4]);
    expect(co.solve(example)).toBe(
      "$(3,1,2,5)$, $(4,1,3,5)$, $(4,2,3,6)$, $(5,2,4,6)$",
    );
    expect(() => co.solve(example.replace("$x=4$", "$x=99$"))).toThrow();
    expect(() => co.solve(example.replace("5,6", "5,5"))).toThrow();
    const swap = family("exchanged-equation");
    const both = withNumbers(swap.cases[0].content, [5, 25, -2, 5, 25]).replace(
      "-2$을",
      "-2$를",
    );
    expect(swap.solve(both)).toBe("$(3,7,2)$, $(15,3,10)$");
    for (const values of [
      [5, 9, -2, 5, 9],
      [5, 11, -2, 5, 11],
      [5, 25, -2, 6, 25],
    ]) {
      const bad = withNumbers(both, values);
      expect(() => swap.solve(bad)).toThrow();
    }
  });
  it("공약수와 공배수 유형에서도 기존 사례가 아닌 발문을 독립적으로 읽는다", () => {
    const first = family("hidden-greatest");
    const rank = first.cases[0].content
      .replace("$11$", "$21$")
      .replace("$5$", "$14$");
    expect(first.solve(rank)).toBe("최대공약수 $42$, 공약수 $8$개");
    expect(() => first.solve(rank.replace("$14$", "$13$"))).toThrow();
    const choice = family("common-choices");
    const select = choice.cases[0].content
      .replace("$200$", "$36$")
      .replace("$10$", "$6$");
    expect(choice.solve(select)).toBe("최대 $3$개, $(4,6,9)$");
    expect(() => choice.solve(select.replace("$6$을", "$7$을"))).toThrow();
    const same = family("same-multiples");
    const list = same.cases[0].content.replace("10,15,28,33,35", "6,10,14,15");
    expect(same.solve(list)).toBe("최소 $2$개, $(14,15)$");
    expect(() => same.solve(list.replace("6,10", "6,6"))).toThrow();
    const tests = family("matching-tests");
    const text = tests.cases[0].content.replace("6,8,12", "6,12,18");
    expect(tests.solve(text)).toBe("$(6,12,4,12)$, $(6,18,9,18)$");
    expect(() => tests.solve(text.replace("6,12,18", "6,6,18"))).toThrow();
  });
  it("같은 문형의 새 수에도 정답을 다시 구하고 성립하지 않는 조건은 거절한다", () => {
    const prime = family("prime-sums");
    const extra = prime.cases[0].content.replace("$14$", "$28$");
    expect(prime.solve(extra)).toBe("$(2,11,17)$");
    expect(() => prime.solve(extra.replace("$28$", "$18$"))).toThrow();
    const ring = family("prime-ring");
    const first = ring.cases[0].content;
    expect(ring.solve(first.replace("1,3,4,5,7,8$을", "2,4,5,6,8,9$를"))).toBe(
      ring.cases[0].answer.replace(/\d+/g, (n) => String(Number(n) + 1)),
    );
    expect(() =>
      ring.solve(first.replace("1,3,4,5,7,8$을", "2,4,6,8,10,12$를")),
    ).toThrow();
    const rows = family("divisor-rows");
    const example = rows.cases[0].content.replace("$60$", "$90$");
    expect(rows.solve(example)).toBe("$18$, $30$, $45$");
    expect(() => rows.solve(example.replace("$90$", "$91$"))).toThrow();
    const leaders = family("square-leaders");
    const other = leaders.cases[0].content.replace("$36$", "$100$");
    expect(leaders.solve(other)).toBe("$600$, $1400$");
    expect(() => leaders.solve(other.replace("$100$", "$101$"))).toThrow();
  });
});
