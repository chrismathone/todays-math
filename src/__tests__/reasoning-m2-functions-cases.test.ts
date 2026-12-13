import { expect, it } from "vitest";
import { repeatedInputs } from "@/lib/examStudy/families/reasoning/m2Functions/repeatedInputs";
import { linearTest } from "@/lib/examStudy/families/reasoning/m2Functions/linearTest";
import { lostIntercept } from "@/lib/examStudy/families/reasoning/m2Functions/lostIntercept";
import { alternatingIntercepts } from "@/lib/examStudy/families/reasoning/m2Functions/alternatingIntercepts";
import { coordinateCards } from "@/lib/examStudy/families/reasoning/m2Functions/coordinateCards";
import { slopeRanges } from "@/lib/examStudy/families/reasoning/m2Functions/slopeRanges";

const ascending = (a: number, b: number) => a - b;
const numbers = (values: number[]) => values.map((n) => `$${n}$`).join(", ");
const tuple = (...values: (number | string)[]) => `$(${values.join(",")})$`;
const signed = (n: number) => (n > 0 ? "+" + n : n === 0 ? "" : String(n));
function fraction(a: number, b: number) {
  if (a % b === 0) return String(a / b);
  let g = Math.abs(b);
  while (a % g || b % g) g--;
  return `${a * b < 0 ? "-" : ""}\\frac{${Math.abs(a / g)}}{${Math.abs(b / g)}}`;
}

it.each(repeatedInputs.cases)(
  "입력값이 겹치는 모든 지점에서 대응을 비교하고 미지수를 옮긴다 %#",
  ({ parameters, content, answer }) => {
    const { fixed, p, u, d, q, v, count } = parameters as {
      fixed: number[][];
      p: number;
      u: number;
      d: number;
      q: number;
      v: number;
      count: number;
    };
    const expressions = [
      ...fixed.map(([x, y]) => [0, x, y]),
      [1, p, u],
      [d, q, v],
    ];
    const candidates = new Set<number>();
    for (const [s, a] of expressions)
      for (const [t, b] of expressions) {
        if (s !== t && Number.isInteger((b - a) / (s - t)))
          candidates.add((b - a) / (s - t));
      }
    const ks = [...candidates]
      .filter((k) => {
        const xs = new Set<number>(),
          pairs = new Set<string>();
        for (const [s, a, y] of expressions) {
          xs.add(s * k + a);
          pairs.add(tuple(s * k + a, y));
        }
        return xs.size === count && pairs.size === count;
      })
      .sort(ascending);
    expect(ks.length).toBeGreaterThan(0);
    expect(ks.length).toBeLessThan(candidates.size);
    expect(answer).toBe(numbers(ks));
    // Substitute k+1 for k in both moving inputs. This changes the answer
    // even when the transformed prompt never occurs in the authored bank.
    const shifted = content
      .replace(`f(k${signed(p)})`, `f(k${signed(p + 1)})`)
      .replace(
        `f(${d < 0 ? "-" : "2"}k${signed(q)})`,
        `f(${d < 0 ? "-" : "2"}k${signed(q + d)})`,
      );
    expect(repeatedInputs.solve(shifted)).toBe(numbers(ks.map((k) => k - 1)));
    expect(() =>
      repeatedInputs.solve(
        content.replace(`$${count}$개이다`, `$${fixed.length - 1}$개이다`),
      ),
    ).toThrow();
  },
);

it.each(linearTest.cases)(
  "일차항 소멸과 제곱항 잔존을 구별하고 다른 입력의 함숫값도 구한다 %#",
  ({ parameters, answer, content, steps }) => {
    const { cards, p, s, q, h, r, t, y, z } = parameters as {
      cards: number[];
      p: number;
      s: number;
      q: number;
      h: number;
      r: number;
      t: number;
      y: number;
      z: number;
    };
    const other = [0, 1, -1].find((x) => x !== t && x !== z)!;
    let squared = 0,
      constant = 0;
    const good: string[] = [],
      alt: string[] = [];
    for (const a of cards)
      for (const b of cards)
        for (const c of cards) {
          if (new Set([a, b, c]).size < 3) continue;
          const quadratic = a + s * b + h,
            linear = p * a + s * q * b + c;
          const value = (x: number) => quadratic * x * x + linear * x + c * r;
          if (value(t) !== y) continue;
          if (quadratic) squared++;
          else if (!linear) constant++;
          else {
            good.push(tuple(a, b, c, value(z)));
            alt.push(tuple(a, b, c, value(other)));
          }
        }
    expect(squared).toBeGreaterThan(0);
    expect(constant).toBe(1);
    expect(steps.join(" ")).toContain(
      `$f(x)=${y}$이다. 함숫값 조건은 맞지만 일차함수가 아니다.`,
    );
    expect(answer).toBe(good.join(", "));
    expect(alt).not.toEqual(good);
    expect(
      linearTest.solve(content.replace(`f(${z}))$`, `f(${other}))$`)),
    ).toBe(alt.join(", "));
    expect(() => linearTest.solve(content.replace("x^2", "x^3"))).toThrow();
    expect(() =>
      linearTest.solve(
        content.replace(numbers(cards), numbers([...cards.slice(1), cards[1]])),
      ),
    ).toThrow();
  },
);

it.each(lostIntercept.cases)(
  "네 절편에서 한 기록씩 지우고 이동 방향을 뒤집어 다시 복원한다 %#",
  ({ content, parameters, answer }) => {
    const { m, direction, cards, kind } = parameters as {
      m: number;
      direction: string;
      cards: number[];
      kind: string;
    };
    const bound = Math.max(...cards.map(Math.abs)) * Math.abs(m);
    function enumerate(up: boolean) {
      const triples = new Set<string>();
      // Each y-intercept has at least one surviving reading to bound it.
      for (let b = -bound; b <= bound; b++)
        for (let k = 1; k <= 2 * bound; k++) {
          const c = up ? b + k : b - k,
            values = [-b / m, b, -c / m, c];
          for (const [i, v] of values.entries()) {
            if (
              (kind === "정수" && !Number.isInteger(v)) ||
              (kind === "정수가 아님" && Number.isInteger(v))
            )
              continue;
            const visible = values.toSpliced(i, 1).sort(ascending);
            if (visible.every((x, j) => x === cards[j]))
              triples.add(
                tuple(
                  b,
                  k,
                  i === 0 ? fraction(-b, m) : i === 2 ? fraction(-c, m) : v,
                ),
              );
          }
        }
      return [...triples].join(", ");
    }
    const up = direction === "위";
    expect(answer).toBe(enumerate(up));
    const other = lostIntercept.solve(
      content.replace(direction + "로", up ? "아래로" : "위로"),
    );
    expect(other).toBe(enumerate(!up));
    expect(other).not.toBe(answer);
    expect(
      lostIntercept.solve(
        content.replace(numbers(cards), numbers([...cards].reverse())),
      ),
    ).toBe(answer);
    expect(() =>
      lostIntercept.solve(content.replace(numbers(cards), "$0$, $0$, $0$")),
    ).toThrow();
  },
);

it.each(alternatingIntercepts.cases)(
  "네 절편의 두 순서를 직접 검사하고 이동량을 바꾼다 %#",
  ({ parameters, answer, content }) => {
    const { m, c, a, b, d } = parameters as Record<string, number>;
    const low = Math.min(c, -c / m),
      high = Math.max(c, -c / m);
    function check(step: number) {
      const ks = [];
      for (let k = 1; k <= Math.abs(b) + Math.abs(c * a); k++) {
        const moved = b + step * k;
        const left = Math.min(moved, -moved / a),
          right = Math.max(moved, -moved / a);
        if (
          (low < left && left < high && high < right) ||
          (left < low && low < right && right < high)
        )
          ks.push(k);
      }
      return numbers(ks);
    }
    expect(answer).toBe(check(d));
    const factor = Math.abs(d) === 1 ? 2 : 1;
    const alt = content.replace(
      /\$\d?k\$만큼/,
      `$${factor === 1 ? "" : factor}k$만큼`,
    );
    const alternative = check(Math.sign(d) * factor);
    if (alternative) expect(alternatingIntercepts.solve(alt)).toBe(alternative);
    else expect(() => alternatingIntercepts.solve(alt)).toThrow();
    expect(() =>
      alternatingIntercepts.solve(
        content.replace("서로 다르고", "같아도 되고"),
      ),
    ).toThrow();
    expect(() =>
      alternatingIntercepts.solve(content.replace(/\$\d?k\$만큼/, "$0k$만큼")),
    ).toThrow();
  },
);
it.each(coordinateCards.cases)(
  "첫 두 카드로 세 번째 수를 예측하고 모든 카드를 반사한다 %#",
  ({ parameters, content, answer }) => {
    const { xs, cards } = parameters as { xs: number[]; cards: number[] };
    const [left, mid, right] = xs;
    function predict(ys: number[]) {
      const groups = new Map<number, string[]>();
      for (const first of [...ys].sort(ascending))
        for (const second of ys) {
          const increase = second - first;
          if (!increase) continue;
          const third = first + ((right - left) * increase) / (mid - left);
          if (!ys.includes(third)) continue;
          const triples = groups.get(increase) ?? [];
          triples.push(tuple(first, second, third));
          groups.set(increase, triples);
        }
      return [...groups.keys()]
        .sort(ascending)
        .map(
          (dy) =>
            `기울기 $${fraction(dy, mid - left)}$일 때 ${groups.get(dy)!.join(", ")}`,
        )
        .join(", ");
    }
    expect(answer).toBe(predict(cards));
    const others = cards.map((y) => -y + 1);
    expect(
      coordinateCards.solve(content.replace(numbers(cards), numbers(others))),
    ).toBe(predict(others));
    expect(
      coordinateCards.solve(
        content.replace(numbers(cards), numbers([...cards].reverse())),
      ),
    ).toBe(answer);
    expect(() =>
      coordinateCards.solve(
        content.replace(numbers(xs), numbers([left, mid, mid])),
      ),
    ).toThrow();
    expect(() =>
      coordinateCards.solve(
        content.replace(numbers(cards), numbers([...cards.slice(1), cards[1]])),
      ),
    ).toThrow();
  },
);

type Reading = [x: number, l: number, h: number, ends: string];
function asNumber(s: string) {
  const m = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(s);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(s);
}

// Each pair forces lower and upper bounds on the same slope. Pairwise
// overlap of three intervals on a number line is enough for a common value.
function pairwise(rows: Reading[]) {
  const slopes: number[] = [];
  const bound =
    Math.max(...rows.map((r) => r[2])) - Math.min(...rows.map((r) => r[1]));
  for (let k = -bound; k <= bound; k++) {
    if (!k) continue;
    if (
      rows.every(([x, l, , e]) =>
        rows.every(([y, , h, f]) => {
          const gap = h - l - (y - x) * k;
          return gap > 0 || (gap === 0 && e[0] === "[" && f[1] === "]");
        }),
      )
    )
      slopes.push(k);
  }
  return slopes;
}

it.each(slopeRanges.cases)(
  "세 범위와 끝값이 허용하는 기울기 및 해설의 실제 예를 검사한다 %#",
  ({ parameters, content, answer, steps }) => {
    const { rows } = parameters as { rows: Reading[] };
    const valid = pairwise(rows);
    expect(answer).toBe(numbers(valid));
    const shown: number[] = [];
    for (const line of steps) {
      if (!line.includes("세 함숫값은 차례로")) continue;
      const k = Number(/^\$a=(-?\d+)\$/.exec(line)![1]);
      shown.push(k);
      const values = Array.from(
        line.split("세 함숫값은 차례로 ")[1].matchAll(/\$([^$]+)\$/g),
        (m) => asNumber(m[1]),
      );
      expect(values).toHaveLength(3);
      for (const [i, [x, l, h, e]] of rows.entries()) {
        const v = values[i];
        expect(v > l || (v === l && e[0] === "["), line).toBe(true);
        expect(v < h || (v === h && e[1] === "]"), line).toBe(true);
        expect(v - values[0]).toBe((x - rows[0][0]) * k || 0);
      }
    }
    expect(shown).toEqual(valid);
    for (let i = 0; i < rows.length; i++) {
      expect(pairwise(rows.toSpliced(i, 1)).length).toBeGreaterThan(
        valid.length,
      );
      for (const j of [0, 1]) {
        const changed = structuredClone(rows);
        const e = rows[i][3];
        changed[i][3] =
          j === 0
            ? (e[0] === "[" ? "(" : "[") + e[1]
            : e[0] + (e[1] === "]" ? ")" : "]");
        const parts = content.split(". ");
        const [x, l, h, ends] = changed[i];
        parts[i + 1] =
          `$${l}${ends[0] === "[" ? "\\le " : "<"}f(${x})${ends[1] === "]" ? "\\le " : "<"}${h}$`;
        const alt = parts.join(". ");
        expect(alt).not.toBe(content);
        const expected = pairwise(changed);
        if (expected.length)
          expect(slopeRanges.solve(alt)).toBe(numbers(expected));
        else expect(() => slopeRanges.solve(alt)).toThrow();
      }
    }
    expect(() =>
      slopeRanges.solve(
        content.replace(`f(${rows[1][0]})`, `f(${rows[0][0]})`),
      ),
    ).toThrow();
  },
);
