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
const pair = family("largest-pair");
const chain = family("rational-chain");
const drops = family("fractional-drops");
const split = family("radical-split");
const pairing = family("radical-pairing");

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
      "m3-01-01-c9": "제곱근의 대소 관계",
      "m3-01-01-c10": "$\\sqrt{a^2}$의 성질",
      "m3-01-02-c1": "유리수",
      "m3-01-02-c2": "무리수",
      "m3-01-02-c8": "실수의 대소 관계",
      "m3-01-03-c2": "제곱근의 나눗셈",
      "m3-01-03-c3": "근호가 있는 식의 변형",
      "m3-01-03-c4": "분모의 유리화",
      "m3-01-03-c5": "제곱근의 덧셈과 뺄셈",
    };
    for (const [i, size] of [3, 3, 3].entries())
      expect(
        m3DepthFamilies.filter((f) => f.section === lessons[i].title).length,
      ).toBeGreaterThanOrEqual(size);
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
      const counts = new Map<string, number>();
      for (const { branch } of f.cases)
        counts.set(branch, 1 + (counts.get(branch) ?? 0));
      expect(Math.max(...counts.values()) * 2).toBeLessThanOrEqual(
        f.cases.length,
      );
      for (const key of ["parameters", "content", "answer", "methods"] as const)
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

  it("단위만 바꾸거나 모든 경계를 옮긴 같은 문제를 거듭 내지 않는다", () => {
    const ratio = (...xs: number[]) => {
      const g = xs.reduce(divisor);
      return xs.map((n) => n / g).join("/");
    };
    function distinct(f: ReasoningFamily, key: (row: ReasoningCase) => string) {
      expect(new Set(f.cases.map(key)).size, f.title).toBe(f.cases.length);
    }
    distinct(census, ({ content }) => ratio(...numbers(content).slice(0, 4)));
    distinct(audit, ({ content }) => {
      const [p, a, , b, , q, c] = numbers(content);
      return `${p},${q},${ratio(a - c, b - a)}`;
    });
    distinct(pair, ({ content }) => {
      const [m, , a, b, c] = numbers(content);
      return ratio(m, a, b, c);
    });
    distinct(least, ({ content }) => {
      const [a, d, b] = numbers(content);
      return ratio(a, b, d * d);
    });
    distinct(drops, ({ content }) => {
      const [, , , p, , q] = numbers(content);
      return ratio(p, q);
    });
    distinct(missing, ({ content }) => {
      const [first, last, step, , , target] = numbers(content);
      return ratio(first, last, step, target * target);
    });
    distinct(split, ({ content }) => {
      const [, p, q] = /\$(\d*)a\+(\d+)b=/.exec(content)!;
      return ratio(Number(p) || 1, Number(q));
    });
    distinct(split, ({ answer }) =>
      answer
        .split(", ")
        .map((s) => ratio(...numbers(s)))
        .join("|"),
    );
    distinct(pairing, ({ content }) => ratio(...numbers(content)));
    // The chain test separately compares the signs and group membership
    // of all six positions, without the actual coefficients or radical.
  });

  it("해설과 부분점수, 대안 풀이, 오류 근거까지 수식·조사·평서문을 검증한다", () => {
    const formulas = new Set<string>();
    for (const f of m3DepthFamilies)
      for (const row of f.cases) {
        for (const step of row.steps) {
          expect(step).not.toMatch(
            /[?？]|^\s*(?:\d+[.)]|[①-⑳]|단계|제\s*\d+\s*단계)|하세요|합니다|일까|해요|하자\.|보자\./,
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

// Closed integer enclosures for the three printed sums. At this scale
// all squares below remain exact safe integers. We never break ties
// by comparing rounded decimal values.
const scale = 100000;
function bounds(n: number) {
  const lo = Math.floor(Math.sqrt(n) * scale);
  const exact = n * scale * scale;
  if (!Number.isSafeInteger(exact) || lo * lo > exact || (lo + 1) ** 2 <= exact)
    throw new Error(String(n));
  return [lo, lo * lo === exact ? lo : lo + 1];
}

function radicalBounds(tex: string) {
  if (/^\d+$/.test(tex)) return [Number(tex) * scale, Number(tex) * scale];
  const [, before, m, n, after] =
    /^(?:(\d+)-)?(\d+)\\sqrt\{(\d+)\}(?:-(\d+))?$/.exec(tex)!;
  const [lo, hi] = bounds(Number(n));
  return before
    ? [
        Number(before) * scale - Number(m) * hi,
        Number(before) * scale - Number(m) * lo,
      ]
    : [
        Number(m) * lo - Number(after) * scale,
        Number(m) * hi - Number(after) * scale,
      ];
}

describe("두 칸의 합 중 최댓값을 최소화하기", () => {
  it("각 자연수에서 세 쌍을 모두 비교하고 빈 구간 양쪽과 동점의 최솟값을 검사한다", () => {
    const types = new Set<string>();
    for (const row of pair.cases) {
      const [m, , a, b, c] = numbers(row.content);
      expect(row.parameters).toEqual({ m, a, b, c });
      const [minText, indexText] = row.answer.split(", ");
      const [bestLo, bestHi] = radicalBounds(minText.split("$")[1]);
      const [start, end = start] = numbers(indexText);
      const options: number[] = [];
      // Past z=2c all three distances exceed c and keep increasing.
      for (let n = 1; n <= Math.ceil((4 * c * c) / (m * m)); n++) {
        const [lo, hi] = bounds(n * m * m);
        const entries = [a, b, c].map((x) => [
          Math.max(0, lo - scale * x, scale * x - hi),
          Math.max(hi - scale * x, scale * x - lo),
        ]);
        const [lower, upper] = [0, 1].map((j) =>
          Math.max(...entries.map((e, i) => e[j] + entries[(i + 1) % 3][j])),
        );
        if (upper < bestLo) throw new Error(`더 작은 합 ${n}`);
        if (lower <= bestHi) options.push(n);
      }
      expect(options).toEqual(span(start, end));
      // Where the exact minimum is constant, every surviving index must
      // attain it by selecting the outside two. Else the winner is isolated.
      if (bestLo === (c - a) * scale) {
        for (const n of options) {
          expect(4 * m * m * n).toBeGreaterThanOrEqual((a + b) ** 2);
          expect(4 * m * m * n).toBeLessThanOrEqual((b + c) ** 2);
        }
        const tie = options.some((n) =>
          [a + b, b + c].some((t) => t * t === 4 * m * m * n),
        );
        expect(row.branch).toBe(tie ? "tie" : "inside");
      } else {
        expect(options).toHaveLength(1);
        expect(row.branch).toBe(
          4 * m * m * start < (a + b) ** 2 ? "below" : "above",
        );
      }
      types.add(row.branch);
      differs(pair, row, [0], span(2, 25));
      for (const i of [2, 3, 4]) differs(pair, row, [i], span(1, c + 2));
    }
    expect(types.size).toBe(4);
  });
  it("양의 제곱근과 같은 거리에 놓인 두 칸도 따로 센다", () => {
    const page = pair.cases[0].content;
    expect(pair.solve(replace(page, [2, 2, 1, 3, 6]))).toBe(
      "최솟값 $5$, $1\\le n\\le 5$",
    );
    expect(() => pair.solve(replace(page, [2, 2, 1, 1, 6]))).toThrow();
    expect(() => pair.solve(page.replace("가장 큰", "가장 작은"))).toThrow();
  });
});

describe("합과 차의 조건으로 가능한 유리수 분류", () => {
  it("첫 수의 유리수 부분과 근호의 계수를 전수 조사하고 각 연결의 부호와 크기를 하나씩 바꾼다", () => {
    const patterns = new Set<string>();
    for (const row of chain.cases) {
      const [radicand, ...rest] = numbers(row.content);
      const total = rest.pop()!;
      const ops = [...row.content.matchAll(/[a-e]([+-])[b-f]=/g)].map(
        (m) => m[1],
      );
      expect(row.parameters).toEqual({
        radicand,
        coefficients: rest,
        ops,
        total,
      });
      // At least one of the six must be rational. Thus a is a rational
      // plus an integer multiple of r bounded by the sum of all links.
      // Every rational term is ±that same rational, so the signed
      // number of copies needed to make total is in [-6,6] except 0.
      const limit = rest.reduce((sum, n) => sum + n, 0);
      const possibilities: number[][] = [];
      let largest = 0;
      for (let m = -limit; m <= limit; m++)
        for (let copies = -6; copies <= 6; copies++) {
          if (!copies) continue;
          let coeff = m,
            constant = total,
            sum = 0,
            size = 0;
          for (let i = 0; i < 6; i++) {
            if (coeff === 0) {
              size++;
              sum += constant;
            }
            if (i === 5) break;
            if (ops[i] === "+") {
              constant = -constant;
              coeff = rest[i] - coeff;
            } else coeff -= rest[i];
          }
          if (sum !== total * copies) continue;
          largest = Math.max(largest, size);
          possibilities.push([size, total / copies, m]);
        }
      const [count, values] = row.answer.split("개, ");
      expect(numbers(count)).toEqual([largest]);
      const stated = values.split(" 또는 ").map((s) => {
        const [, whole, coefficient, d] =
          /^\$a=(-?\d+)(?:([+-]\d*)\\sqrt\{(\d+)\})?\$$/.exec(s)!;
        if (coefficient) expect(Number(d)).toBe(radicand);
        return [
          largest,
          Number(whole),
          coefficient
            ? Number(coefficient.length === 1 ? coefficient + "1" : coefficient)
            : 0,
        ];
      });
      expect(stated).toEqual(possibilities.filter(([n]) => n === largest));
      const forms = [0];
      for (let i = 0; i < 5; i++)
        forms.push(ops[i] === "+" ? rest[i] - forms[i] : forms[i] - rest[i]);
      const normalized = forms.map(
        (v, i) => v * ops.slice(0, i).reduce((p, s) => (s === "+" ? -p : p), 1),
      );
      patterns.add(
        ops.join("") +
          "/" +
          normalized.map((x) => normalized.indexOf(x)).join(""),
      );
      for (let i = 0; i < 5; i++) {
        let j = 0;
        const swapped = row.content.replace(
          /([a-e])([+-])([b-f])=/g,
          (text, u, s, v) =>
            j++ === i ? `${u}${s === "+" ? "-" : "+"}${v}=` : text,
        );
        expect(chain.solve(swapped)).not.toBe(row.answer);
        differs(chain, row, [i + 1], span(2, 9));
      }
      differs(chain, row, [0], [2, 3, 5]);
      differs(chain, row, [6], [7, 8, 9]);
    }
    expect(patterns.size).toBe(chain.cases.length);
  });
  it("새로운 세 쌍의 같은 합과 제곱수인 근호를 구별한다", () => {
    const page = chain.cases[0].content.replaceAll("-", "+");
    expect(chain.solve(replace(page, [2, 2, 2, 2, 2, 2, 6]))).toBe(
      "최대 $3$개, $a=2$ 또는 $a=-2+2\\sqrt{2}$",
    );
    expect(() => chain.solve(replace(page, [4, 2, 2, 2, 2, 2, 6]))).toThrow();
  });
});

describe("소수 부분의 변화와 순서", () => {
  it("두 구간 안과 경계에서 매번 수가 줄었는지 모든 덧셈 순서로 확인한다", () => {
    for (const row of drops.cases) {
      const [radicand, , , p, , q] = numbers(row.content);
      expect(row.parameters).toEqual({ radicand, p, q });
      const [, cut, low, high] =
        /^\$0\\le x<([^$]+)\$이면 \$(\d+)\$번, \$\1\\le x<1\$이면 \$(\d+)\$번$/.exec(
          row.answer,
        )!;
      const [, x, y, z, r] =
        /^(?:(\d+)-)?(\d+)\\sqrt\{(\d+)\}(?:-(\d+))?$/.exec(cut)!;
      const a = x ? Number(x) : -Number(r),
        b = x ? -Number(y) : Number(y);
      expect(Number(z)).toBe(radicand);
      const [l, h] = radicalBounds(cut);
      expect(l > 0 && h < scale).toBe(true);
      expect(row.branch).toBe(p > q ? "more-r" : "more-complements");
      expect(Number(high)).toBe(Number(low) + 1);
      // Represent every current value as (u+v√d)/2. The signs of
      // u-2 and v determine whether the next addition reaches one.
      const base = Math.floor(Math.sqrt(radicand));
      for (const [u, v, want] of [
        [0, 0, low],
        [a, b, low],
        [2 * a, 2 * b, high],
        [a + 1, b, high],
      ] as const) {
        let checked = 0;
        function play(
          i: number,
          j: number,
          s: number,
          t: number,
          falls: number,
        ) {
          if (!i && !j) {
            if (falls !== Number(want)) throw new Error(row.content);
            if (u === 2 * a && v === 2 * b && (s !== 0 || t !== 0))
              throw new Error("경계에서는 마지막 값이 0이어야 한다.");
            checked++;
            return;
          }
          function add(minus: boolean) {
            const whole = s + 2 * (minus ? base + 1 : -base);
            const coeff = t + (minus ? -2 : 2);
            const lhs = whole - 2;
            const over =
              coeff >= 0
                ? lhs >= 0 || coeff * coeff * radicand >= lhs * lhs
                : lhs >= 0 && lhs * lhs >= coeff * coeff * radicand;
            play(
              i - Number(!minus),
              j - Number(minus),
              whole - 2 * Number(over),
              coeff,
              falls + Number(over),
            );
          }
          if (i) add(false);
          if (j) add(true);
        }
        play(p, q, u, v, 0);
        expect(checked).toBeGreaterThan(1);
      }
      differs(drops, row, [0], [2, 3, 5]);
      differs(drops, row, [3], span(1, 7));
      differs(drops, row, [5], span(1, 7));
    }
  });
  it("한 번씩 짝지어 모두 사라지는 조건과 실제 경계가 있는 조건을 가른다", () => {
    const page = drops.cases[0].content;
    expect(() => drops.solve(replace(page, [2, 0, 1, 3, 1, 3]))).toThrow();
    expect(() => drops.solve(replace(page, [9, 0, 1, 4, 1, 3]))).toThrow();
    expect(drops.solve(replace(page, [2, 0, 1, 1, 1, 2]))).toBe(
      "$0\\le x<\\sqrt{2}-1$이면 $1$번, $\\sqrt{2}-1\\le x<1$이면 $2$번",
    );
  });
});

describe("두 근호의 합에서 자연수 세 개 복원", () => {
  it("각 자연수 짝을 최대공약수로 나누어 검사하고 유리수 제외 조건의 반례를 확인한다", () => {
    for (const row of split.cases) {
      const [, weight, second, n] = /\$(\d*)a\+(\d+)b=(\d+)\$/.exec(
        row.content,
      )!;
      const [p, q, total] = [Number(weight) || 1, Number(second), Number(n)];
      expect(row.parameters).toEqual({ p, q, total });
      const result: number[][] = [],
        excluded: number[][] = [];
      let rejects = 0;
      for (let a = 1; a * p < total; a++)
        for (let b = 1; b * q < total; b++) {
          if (p * a + q * b !== total) continue;
          const g = divisor(a, b),
            u = Math.sqrt(a / g),
            v = Math.sqrt(b / g);
          if (!Number.isInteger(u) || !Number.isInteger(v)) {
            rejects++;
            continue;
          }
          const bucket = Number.isInteger(Math.sqrt(g)) ? excluded : result;
          bucket.push([a, b, g * (u + v) ** 2]);
        }
      expect(row.answer.split(", ").map(numbers)).toEqual(result);
      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(excluded.length).toBeGreaterThan(0);
      expect(rejects).toBeGreaterThan(0);
      const tied = new Set(result.map((t) => t[2])).size < result.length;
      expect(row.branch).toBe(
        tied
          ? "same-sum"
          : result.some(([a, b]) => a === b)
            ? "equal-inputs"
            : "distinct",
      );
      for (const i of [0, 1, 2]) {
        const found = (i === 2 ? span(10, 60) : span(i === 0 ? 1 : 2, 9)).some(
          (value) => {
            const v = [p, q, total];
            if (value === v[i]) return false;
            v[i] = value;
            const page = row.content.replace(
              /\$\d*a\+\d+b=\d+\$/,
              () => `$${v[0] === 1 ? "" : v[0]}a+${v[1]}b=${v[2]}$`,
            );
            try {
              return split.solve(page) !== row.answer;
            } catch {
              return false;
            }
          },
        );
        expect(found, `${row.content} / 바꿀 수치 ${i}`).toBe(true);
      }
    }
  });
  it("곱이 제곱수여도 합까지 유리수가 되면 제외한다", () => {
    const page = split.cases[0].content;
    expect(() => split.solve(replace(page, [2, 3]))).toThrow();
    expect(split.solve(replace(page, [2, 6]))).toBe("$(2,2,8)$");
  });
});

describe("근호 분수의 최선의 짝짓기", () => {
  it("여섯 장을 늘어놓는 모든 순서로 15가지 짝짓기의 최선과 동점을 검증한다", () => {
    const seen = new Set<string>();
    for (const row of pairing.cases) {
      const cards = numbers(row.content);
      expect(row.parameters).toEqual({ cards });
      expect(pairing.solve(replace(row.content, cards.slice().reverse()))).toBe(
        row.answer,
      );
      const [value, groups] = row.answer.split(", 짝짓기는 ");
      seen.add(value);
      const [, top, m, rad, bottom] =
        /^최솟값 \$(?:\\frac\{)?(\d+)\+(\d*)\\sqrt\{(\d+)\}(?:\}\{(\d+)\})?\$$/.exec(
          value,
        )!;
      const a = Number(top),
        b = Number(m) || 1,
        r = Number(rad),
        d = Number(bottom) || 1;
      // For M=(a+b√r)/d in lowest terms the equality
      // a²-b²r=d² gives ((M+1)/(M-1))²=(a+d)/(a-d).
      // Thus comparing a score with M takes integer products only.
      expect(a * a - b * b * r).toBe(d * d);
      expect(a > d && b > 0).toBe(true);
      expect(divisor(divisor(a, b), d)).toBe(1);
      expect(
        span(2, Math.floor(Math.sqrt(r))).some((i) => !(r % (i * i))),
      ).toBe(false);
      const result = new Set<string>(),
        all = new Set<string>();
      function permute(rest: number[], list: number[]) {
        if (rest.length) {
          for (const x of rest)
            permute(
              rest.filter((y) => y !== x),
              [...list, x],
            );
          return;
        }
        const pairs = [0, 2, 4]
          .map((i) => [list[i], list[i + 1]].sort((x, y) => x - y))
          .sort(([x], [y]) => x - y);
        const key = pairs.flat().join("/");
        all.add(key);
        const cmp = pairs.map(([u, v]) => v * (a - d) - u * (a + d));
        if (cmp.every((x) => x > 0)) throw new Error(`더 나은 짝짓기 ${key}`);
        if (cmp.every((x) => x >= 0)) result.add(key);
      }
      permute(cards, []);
      expect(all.size).toBe(15);
      const listed = groups
        .split(" 또는 ")
        .map((item) => numbers(item).join("/"));
      expect([...result].sort()).toEqual(listed.slice().sort());
      const tight = cards
        .slice(0, 3)
        .filter((x, i) => cards[i + 3] * (a - d) === x * (a + d));
      expect(tight.length).toBeGreaterThan(0);
      expect(row.branch).toBe(
        tight.length > 1
          ? "several-bounds"
          : result.size > 1
            ? "several-matchings"
            : `forced-${cards.indexOf(tight[0])}`,
      );
      for (const i of cards.keys()) {
        const effective = span(1, 99).some((n) => {
          if (cards.includes(n)) return false;
          const copy = cards.slice();
          copy[i] = n;
          // Changing the printed pairs alone does not count as a witness.
          return (
            pairing
              .solve(replace(row.content, copy))
              .split(", 짝짓기는 ")[0] !== value
          );
        });
        expect(effective, `${row.content} / 카드 ${i}`).toBe(true);
      }
    }
    expect(seen.size).toBe(pairing.cases.length);
  });
  it("생성 범위 밖의 정수 최솟값과 두 가지 짝짓기도 찾고 같은 카드는 거부한다", () => {
    const text = pairing.cases[0].content;
    expect(pairing.solve(replace(text, [1, 4, 9, 16, 25, 36]))).toBe(
      "최솟값 $3$, 짝짓기는 $(1,16),\\ (4,25),\\ (9,36)$ 또는 $(1,25),\\ (4,16),\\ (9,36)$",
    );
    expect(() => pairing.solve(replace(text, [1, 4, 9, 9, 25, 36]))).toThrow();
    expect(() => pairing.solve(text.replace("가장 큰", "가장 작은"))).toThrow();
  });
});
