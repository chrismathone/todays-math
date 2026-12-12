import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import {
  m3DepthAnchors,
  m3DepthFamilies,
} from "@/lib/examStudy/families/reasoning/m3Depth";
import type {
  ReasoningFamily,
  ReasoningCase,
} from "@/lib/examStudy/families/reasoning/types";

function family(id: string) {
  const f = m3DepthFamilies.find((f) => f.id === `reasoning-m3-${id}`);
  if (!f) throw new Error(id);
  return f;
}

const census = family("root-census");
const audit = family("sign-audit");
const least = family("least-denominator");
const missing = family("missing-run");

function numbers(text: string) {
  return [...text.matchAll(/\d+/g)].map((m) => Number(m[0]));
}

function replace(text: string, ns: number[]) {
  let i = 0;
  const result = text.replace(/\d+/g, () => String(ns[i++]));
  if (i !== ns.length) throw new Error("발문 수치 개수가 다릅니다.");
  return result;
}

// Keep every other printed given fixed. A refusal is NOT a witness.
function differs(
  f: ReasoningFamily,
  row: ReasoningCase,
  edits: readonly number[],
  values: readonly number[],
) {
  const ns = numbers(row.content);
  const changed = values.some((n) => {
    if (ns[edits[0]] === n) return false;
    const copy = ns.slice();
    for (const i of edits) copy[i] = n;
    try {
      return f.solve(replace(row.content, copy)) !== row.answer;
    } catch {
      return false;
    }
  });
  expect(changed, `${row.content} / 바꿀 위치 ${edits.join(",")}`).toBe(true);
}

function span(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

function divisor(a: number, b: number): number {
  return b ? divisor(b, a % b) : a;
}

describe("중3 심화상 서술형의 교재 연결과 지면", () => {
  it("세 차시에서 직접 대조한 용어와 대본의 개념만 연결한다", () => {
    const terms: Record<string, string> = {
      "m3-01-01-c5": "제곱근의 개수",
      "m3-01-01-c8": "제곱근의 성질",
      "m3-01-01-c10": "$\\sqrt{a^2}$의 성질",
      "m3-01-02-c1": "유리수",
      "m3-01-02-c8": "실수의 대소 관계",
      "m3-01-03-c4": "분모의 유리화",
      "m3-01-03-c5": "제곱근의 덧셈과 뺄셈",
    };
    expect(Object.keys(m3DepthAnchors).sort()).toEqual(
      m3DepthFamilies.map((f) => f.id).sort(),
    );
    expect(new Set(m3DepthFamilies.map((f) => f.title)).size).toBe(
      m3DepthFamilies.length,
    );
    for (const f of m3DepthFamilies) {
      expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
      expect(f).toMatchObject({ grade: "중3", difficulty: "심화상" });
      const lesson = lessons.slice(0, 3).find((s) => s.title === f.section);
      expect(lesson).toBeDefined();
      const ids = m3DepthAnchors[f.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        expect(lesson?.conceptIds).toContain(id);
        expect(terms[id]).toBeTruthy();
        expect(bank.concepts.find((c) => c.id === id)).toMatchObject({
          term: terms[id],
          section: lesson?.sectionKey,
        });
      }
    }
  });

  for (const f of m3DepthFamilies) {
    it(`${f.title}의 모든 발문을 지면만으로 풀고, 같은 답과 갈래의 쏠림을 막는다`, () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const row of f.cases)
          counts.set(row[key], 1 + (counts.get(row[key]) ?? 0));
        expect(Math.max(...counts.values()) * 2).toBeLessThanOrEqual(
          f.cases.length,
        );
      }
      for (const key of ["parameters", "content", "methods"] as const)
        expect(
          new Set(f.cases.map((row) => JSON.stringify(row[key]))).size,
        ).toBe(f.cases.length);
      for (const row of f.cases) {
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(row.figureSpec).toBeUndefined();
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        expect(row.methods.length).toBeGreaterThanOrEqual(2);
        for (const mark of row.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const text of Object.values(mark))
            expect(text.length).toBeGreaterThan(10);
        }
      }
    });

    it(`${f.title}의 조건·기호·문장부호를 한 자리씩 훼손하면 거부한다`, () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const bad = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(bad);
          } catch {
            continue;
          }
          throw new Error(bad);
        }
        for (const bad of [
          content.slice(1),
          content.slice(0, -1),
          content + " 예외가 있다.",
          content + "\n",
          content.replace(/\d+/, "0001"),
          content.replace(/\d+/, "9999999999999999999"),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(content, { kind: "irrelevant" })).toThrow();
      }
    });
  }

  it("해설과 부분점수, 대안 풀이, 오류 근거까지 수식·조사·평서문을 검증한다", () => {
    const formulas = new Set<string>();
    for (const f of m3DepthFamilies)
      for (const row of f.cases) {
        for (const step of row.steps) {
          expect(step).not.toMatch(
            /[?？]|^\s*(?:\d+[.)]|[①-⑳]|단계|제\s*\d+\s*단계)|하세요|합니다|일까|해요/,
          );
          expect(step).toMatch(/다\.$/);
        }
        const all = [
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /undefined|NaN|Infinity|로그|좌표|함수|미분|판별식|모듈러|등차수열|귀류법|원주각|분산|[?？]/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect.soft(josaFaults(all), row.content).toEqual([]);
        expect(
          all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
            formulas.add(tex);
            return "";
          }),
        ).not.toMatch(/[$\\]|[a-zA-Z]/);
      }
    for (const formula of formulas)
      katex.renderToString(formula, { strict: "error", throwOnError: true });
  });
});

describe("제곱근 개수의 역추론", () => {
  it("네 값의 제곱근을 직접 만들고 중복을 없애는 조건의 효과를 전수 대조한다", () => {
    const masks = new Set<string>();
    for (const row of census.cases) {
      const [a, p, b, q] = numbers(row.content);
      expect(row.parameters).toEqual({ a, p, b, q });
      const actual: number[] = [],
        before: number[] = [];
      const zeroes = new Set<number>();
      for (let n = 1; n <= (Math.max(a, b) + 1) ** 2; n++) {
        const roots: number[] = [];
        for (const x of [Math.sqrt(n), -Math.sqrt(n)]) {
          for (const value of [a + p * x, b + q * x]) {
            if (value > 0) roots.push(Math.sqrt(value), -Math.sqrt(value));
            if (value === 0) {
              roots.push(0);
              zeroes.add(n);
            }
          }
        }
        if (roots.length === 6) before.push(n);
        if (new Set(roots).size === 6) actual.push(n);
      }
      const printed = row.answer.split(" 또는 ").flatMap((text) => {
        const [lo, hi] = numbers(text);
        return span(lo, hi ?? lo);
      });
      expect(printed).toEqual(actual);
      expect(actual).not.toEqual(before);
      for (const n of zeroes) expect(actual).not.toContain(n);
      const added = actual.filter((n) => !before.includes(n)),
        removed = before.filter((n) => !actual.includes(n));
      masks.add(`${added.length}-${removed.length}`);
      expect(row.branch).toBe(
        added.length ? (removed.length ? "exchange" : "add") : "remove",
      );
      for (const i of [0, 1, 2, 3])
        differs(census, row, [i], i % 2 ? span(2, 9) : span(1, 40));
    }
    expect(masks).toEqual(new Set(["2-0", "1-1", "0-2", "0-1", "1-0"]));
  });
  it("네 값이 모두 겹쳐 여섯 개를 만들 수 없는 조건과 생성 밖의 조건을 가른다", () => {
    const text = census.cases[0].content;
    expect(() => census.solve(replace(text, [3, 2, 3, 2, 6]))).toThrow();
    expect(census.solve(replace(text, [5, 3, 8, 2, 6]))).toBe(
      "$3\\le n\\le 8$ 또는 $10\\le n\\le 15$",
    );
  });
});

function equalAt(text: string, x: number, d: number) {
  const [p, a, , b, , q, c] = numbers(text);
  const u = a * d - x,
    v = x - b * d,
    w = c * d - x;
  return p * Math.abs(u) + Math.abs(v) - q * Math.abs(w) === p * u + v - q * w;
}

describe("세 항을 잘못 바꾼 결과의 일치 범위", () => {
  it("원래 식에 가능한 유리수 해와 구간 양 끝을 모두 대입하고 반례도 확인한다", () => {
    for (const row of audit.cases) {
      const [p, a, , b, , q, c] = numbers(row.content);
      expect(row.parameters).toEqual({ p, a, b, q, c });
      expect(equalAt(row.content, c, 1)).toBe(false);
      const band = row.answer.includes("\\le");
      const stated = band
        ? []
        : row.answer.split(" 또는 ").map((part) => {
            const [n, d = 1] = numbers(part);
            return n / d;
          });
      if (band) expect(numbers(row.answer)).toEqual([a, b]);
      // Between consecutive breakpoints the difference has integer
      // coefficients bounded (after halving) by these two sums. Any
      // isolated zero therefore occurs in this rational search.
      const max = p * a + b + q * c;
      const points = new Set<number>();
      for (let d = 1; d <= p + 1 + q; d++)
        for (let n = -max; n <= max; n++) {
          const equal = equalAt(row.content, n, d);
          if (band) {
            if (equal !== (a * d <= n && n <= b * d))
              throw new Error(`${n}/${d}`);
          } else if (equal) points.add(n / d);
        }
      expect([...points].sort((u, v) => u - v)).toEqual(stated);
      expect(row.branch).toBe(
        band
          ? "interval"
          : stated[1] === b
            ? "endpoint"
            : stated[1] > b
              ? "outside"
              : "middle",
      );
      for (const i of [0, 1, 3, 5, 6]) differs(audit, row, [i], span(1, 20));
    }
  });
  it("끝점 하나만 같아지는 경우와 차가 사라지지 않는 경우를 판별한다", () => {
    const text = audit.cases[0].content;
    expect(audit.solve(replace(text, [5, 3, 2, 7, 2, 2, 1, 2, 2]))).toBe(
      "$x=3$",
    );
    expect(() =>
      audit.solve(replace(text, [5, 3, 2, 8, 2, 2, 1, 2, 2])),
    ).toThrow();
  });
});

describe("두 무리수 사이의 최소 분모", () => {
  it("분모를 하나씩 키우며 모든 기약분수의 분자와 두 경계를 비교한다", () => {
    const routes = new Set<string>();
    for (const row of least.cases) {
      const [a, d, b] = numbers(row.content);
      const [p, q] = numbers(row.answer);
      expect(row.parameters).toEqual({ a, b, d });
      const possible: number[][] = [];
      for (let den = 1; den <= q; den++)
        for (let num = 1; num <= den * b; num++) {
          if (divisor(num, den) > 1) continue;
          const square = num * num * d * d;
          if (den * den * a < square && square < den * den * b)
            possible.push([num, den]);
        }
      expect(possible).toEqual([[p, q]]);
      expect(q).toBeGreaterThanOrEqual(7);
      routes.add(
        row.steps
          .map((s) =>
            s.includes("왼쪽 경계")
              ? "L"
              : s.includes("오른쪽 경계")
                ? "R"
                : "",
          )
          .join(""),
      );
      differs(least, row, [0], span(2, a - 1));
      differs(least, row, [2], span(b + 1, b + 100));
      differs(least, row, [1, 3], span(2, 12));
    }
    expect(routes.size).toBe(least.cases.length);
  });
  it("두 경계가 같거나 유리수이면 거부하고 새로운 두 경계도 다시 푼다", () => {
    const text = least.cases[0].content;
    expect(least.solve(replace(text, [2, 2, 3, 2]))).toBe("$\\frac{3}{4}$");
    for (const ns of [
      [3, 2, 3, 2],
      [4, 2, 7, 2],
      [5, 2, 7, 3],
    ])
      expect(() => least.solve(replace(text, ns))).toThrow();
  });
});

describe("연속한 근호 카드의 복원", () => {
  it("가능한 모든 시작과 끝을 검사하고 연속 조건을 지우면 추가 답이 있음을 보인다", () => {
    for (const row of missing.cases) {
      const [first, last, step, , , target] = numbers(row.content);
      expect(row.parameters).toEqual({ first, last, step, target });
      const low = Math.sqrt(first),
        high = Math.sqrt(last + step);
      const gap = high - low - target;
      const result: number[][] = [];
      // Squaring twice with a sign check tests √y-√x=gap exactly.
      for (let x = first; x <= last; x += step)
        for (let y = x + step; y <= last + step; y += step) {
          const product = x + y - gap * gap;
          if (gap > 0 && product >= 0 && product * product === 4 * x * y)
            result.push([x, y - step]);
        }
      expect(row.answer.split(", ").map(numbers)).toEqual(result);
      expect(result.length).toBeGreaterThan(1);
      const head = result.some(([x]) => x === first),
        tail = result.some(([, x]) => x === last);
      expect(row.branch).toBe(
        head
          ? tail
            ? "either-end"
            : "head-only"
          : tail
            ? "tail-only"
            : "interior",
      );
      // Use unions of blocks bounded by consecutive square entries.
      // A nonconsecutive solution has a strictly longer first-to-last
      // span than a contiguous block of the same sum (all cards positive).
      const cuts = span(low, high).filter((x) => (x * x - first) % step === 0);
      let split = false;
      for (let mask = 1; mask < 2 ** (cuts.length - 1); mask++) {
        let removed = 0,
          blocks = 0;
        for (let j = 0; j < cuts.length - 1; j++)
          if (mask & (1 << j)) {
            removed += cuts[j + 1] - cuts[j];
            if (!j || !(mask & (1 << (j - 1)))) blocks++;
          }
        if (blocks > 1 && removed === gap) split = true;
      }
      expect(split).toBe(true);
      differs(
        missing,
        row,
        [0],
        span(1, 30).map((n) => n * n),
      );
      differs(
        missing,
        row,
        [1],
        span(1, 31).map((n) => n * n - step),
      );
      differs(missing, row, [2, 3, 4], span(2, 10));
      differs(missing, row, [5], span(1, 20));
    }
  });
  it("한 장을 뺄 때에는 양 끝이 같고, 전체보다 큰 합은 불가능하다", () => {
    const text = missing.cases[0].content;
    expect(missing.solve(replace(text, [1, 4, 3, 3, 3, 1]))).toBe("$(4,4)$");
    expect(() => missing.solve(replace(text, [1, 4, 3, 3, 3, 7]))).toThrow();
  });
});
