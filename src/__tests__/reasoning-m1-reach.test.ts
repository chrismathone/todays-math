import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m1ReachAnchors,
  m1ReachFamilies,
} from "@/lib/examStudy/families/reasoning/m1Reach";

const terms: Record<string, string> = {
  "m1-01-01-c1": "소수",
  "m1-01-01-c3": "짝수인 소수와 $1$의 갈래",
  "m1-01-02-c5": "소인수분해로 약수 구하기",
  "m1-01-02-c6": "약수의 개수",
  "m1-01-02-c7": "제곱인 수",
  "m1-01-03-c3": "최대공약수의 성질",
  "m1-01-04-c3": "최소공배수의 성질",
  "m1-01-04-c5": "소인수분해로 최소공배수 구하기",
};
const shared = ["m1-01-01-c1", "m1-01-02-c6", "m1-01-03-c3", "m1-01-04-c5"];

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

describe("중1 교재의 차시별 핵심 개념과 지면 검증", () => {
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
    for (const row of family("divisor-rows").cases) {
      const [whole, unit, count] = numbers(row.content);
      expect(row.parameters).toEqual({ whole, unit, count });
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
  });

  it("약수와 제곱 약수를 따로 표시해 두 최솟값을 찾고 어느 조건도 생략할 수 없음을 검증한다", () => {
    const pages = family("square-leaders").cases;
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
    }
  });
});

describe("공약수와 최대공약수", () => {
  it("약수의 순위를 전수 대조하고 두 순위 중 하나만 알 때 다른 첫 수가 있음을 확인한다", () => {
    const ranked = Array.from({ length: 2201 }, () => [] as number[]);
    for (let d = 2200; d > 0; d--)
      for (let n = d; n <= 2200; n += d) ranked[n].push(d);
    for (const row of family("hidden-greatest").cases) {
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
    }
  });

  it("서로 약수가 되지 않는 모든 묶음에서 최대 선택을 대조하고 꼭 넣을 수를 생략한 반례도 찾는다", () => {
    for (const row of family("common-choices").cases) {
      const [greatest, required] = numbers(row.content);
      expect(row.parameters).toEqual({ greatest, required });
      const choices: number[][] = [[]];
      for (const v of naturals(greatest).filter((d) => greatest % d === 0)) {
        const more = choices
          .filter((s) => s.every((t) => v % t !== 0))
          .map((s) => [...s, v]);
        choices.push(...more);
      }
      const eligible = choices.filter((s) => s.includes(required));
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
  });
});

function firstMultiple(values: number[]) {
  const big = Math.max(...values);
  for (let n = big; ; n += big) if (values.every((v) => n % v === 0)) return n;
}

describe("공배수와 최소공배수", () => {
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

describe("사례표 밖의 지면과 불가능한 조건", () => {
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
