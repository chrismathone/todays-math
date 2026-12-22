/**
 * 고등 보강 2차 「확률과 통계」 검산 — 발문 글자와 그림의 좌표에서 수를 다시 읽어 **다른 길**로 답을 낸다.
 * 경우의 수 · 확률은 전수 열거, 전개식은 실제로 곱해서, 이항분포는 한 번씩 시행을 더해서,
 * 확률밀도함수는 잘게 나눈 넓이로, 도로망은 그림의 길을 실제로 걸어서 센다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_PROBABILITY } from "@/lib/high/gap2/probability";

import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = [
  "PS-002",
  "PS-003",
  "PS-004",
  "PS-007",
  "PS-009",
  "PS-010",
  "PS-011",
  "PS-013",
  "PS-014",
  "PS-015",
  "PS-019",
  "PS-020",
  "PS-021",
  "PS-023",
  "PS-024",
  "PS-026",
  "PS-030",
  "PS-031",
  "PS-033",
];
describeGapPages("probability", GAP2_PROBABILITY, IDS);

const SEEDS = Array.from({ length: 70 }, (_, i) => i * 13 + 2);

// ───────────────────────────── 읽기 · 세기 ─────────────────────────────

const need = (re: RegExp, s: string): RegExpExecArray => {
  const m = re.exec(s);
  if (!m) throw new Error(`못 읽었다 ${re}\n${s}`);
  return m;
};
const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
/** 파스칼의 삼각형으로 센 조합 */
const PASCAL: number[][] = [[1]];
for (let i = 1; i <= 100; i += 1)
  PASCAL.push(
    Array.from(
      { length: i + 1 },
      (_, j) => (PASCAL[i - 1]![j - 1] ?? 0) + (PASCAL[i - 1]![j] ?? 0),
    ),
  );
const choose = (n: number, r: number): number => PASCAL[n]?.[r] ?? 0;

/** 조합 · 중복조합 · 중복순열 · 계승 기호를 수로 바꾼 뒤 읽는다. */
const value = (tex: string, env: Record<string, number> = {}): number =>
  latexValue(
    tex
      .replace(/^\$|\$$/g, "")
      .replace(
        /\{\}_\{(\d+)\}\\(?:mathrm\{([CH])\}|(Pi))_\{(\d+)\}/g,
        (_, n: string, sym: string | undefined, _pi, r: string) =>
          `(${
            sym === "C"
              ? choose(+n, +r)
              : sym === "H"
                ? choose(+n + +r - 1, +r)
                : (+n) ** +r
          })`,
      )
      .replace(/(\d+)!/g, (_, n: string) => `(${fact(+n)})`),
    env,
  );
const numbers = (list: string): number[] => list.split(", ").map(Number);

/** `items` 를 `len` 자리에 되풀이를 허락하여 전부 늘어놓는다. */
function* tuples(items: readonly number[], len: number): Generator<number[]> {
  if (len === 0) {
    yield [];
    return;
  }
  for (const head of items)
    for (const rest of tuples(items, len - 1)) yield [head, ...rest];
}
const countIf = <T>(xs: Iterable<T>, ok: (x: T) => boolean): number => {
  let n = 0;
  for (const x of xs) if (ok(x)) n += 1;
  return n;
};

/** 다항식 — 지수의 묶음(글자) → 계수. 음의 지수도 된다. */
type Terms = Map<string, number>;
const times = (a: Terms, b: Terms): Terms => {
  const out: Terms = new Map();
  for (const [ea, ca] of a)
    for (const [eb, cb] of b) {
      const ys = eb.split(",").map(Number);
      const key = ea
        .split(",")
        .map((x, i) => Number(x) + ys[i]!)
        .join(",");
      out.set(key, (out.get(key) ?? 0) + ca * cb);
    }
  return out;
};
const power = (t: Terms, n: number): Terms => {
  let out: Terms = new Map([
    [
      [...t.keys()][0]!
        .split(",")
        .map(() => 0)
        .join(","),
      1,
    ],
  ]);
  for (let i = 0; i < n; i += 1) out = times(out, t);
  return out;
};

/** 시행을 한 번씩 더해 만든 이항분포의 확률 */
function binomialPmf(n: number, p: number): number[] {
  let row = [1];
  for (let i = 0; i < n; i += 1)
    row = Array.from(
      { length: row.length + 1 },
      (_, k) => (row[k] ?? 0) * (1 - p) + (row[k - 1] ?? 0) * p,
    );
  return row;
}
const mean = (pmf: readonly number[], g: (x: number) => number): number =>
  pmf.reduce((s, pr, x) => s + g(x) * pr, 0);

/** 해설의 등식 사슬 — 문자가 없는 변끼리 값이 같은가. 견준 횟수를 돌려준다. */
function chainChecks(solution: string): number {
  let n = 0;
  for (const m of solution.matchAll(/\$([^$]+)\$/g)) {
    let prev: number | null = null;
    for (const side of m[1]!.split("=")) {
      let v: number | null = null;
      try {
        v = value(side);
      } catch {
        v = null; // 문자가 든 변
      }
      if (v !== null && prev !== null) {
        expect(
          Math.abs(v - prev),
          `해설의 등식이 어긋났다: ${m[1]}`,
        ).toBeLessThan(1e-6 * Math.max(1, Math.abs(v)));
        n += 1;
      }
      prev = v;
    }
  }
  return n;
}

function each(id: string, check: (p: GapProblem) => number) {
  it(
    id,
    () => {
      const e = GAP2_PROBABILITY.find((x) => x.rpmType === id)!;
      let chains = 0;
      for (const seed of SEEDS) {
        const p = makeGap(e, seed);
        const where = `씨앗 ${seed}\n${p.content}\n${p.answer}\n${p.solution}`;
        const want = check(p);
        expect(
          Math.abs(value(p.answer) - want),
          `${where}\n≠ ${want}`,
        ).toBeLessThan(1e-6);
        expect(p.distractors, where).toHaveLength(4);
        const ds = p.distractors!.map((d) => value(d));
        for (const d of ds) {
          expect(Math.abs(d - want), `${where}\n오답 ${d}`).toBeGreaterThan(
            1e-6,
          );
          // 정답이 0 과 1 사이인 것은 모두 확률이다 — 보기도 확률이 될 수 있는 값이어야 한다
          if (want > 0 && want < 1) {
            expect(d, where).toBeGreaterThan(0);
            expect(d, where).toBeLessThan(1);
          }
        }
        expect(new Set(ds.map((d) => d.toFixed(8))).size, where).toBe(4);
        const steps = p.solution.split("\n");
        expect(steps.length, where).toBeGreaterThanOrEqual(3);
        expect(steps.length, where).toBeLessThanOrEqual(6);
        expect(steps.at(-1), where).toContain(p.answer.slice(1, -1));
        chains += chainChecks(p.solution);
      }
      expect(chains).toBeGreaterThan(SEEDS.length / 2);
    },
    30_000,
  );
}

// ───────────────────────────── 유형마다 ─────────────────────────────

type Pt = [number, number];
type Spec = {
  points: Record<string, Pt | { x: number; y: number }>;
  segments: Record<string, { points: [string, string]; stroke_width: number }>;
  labels: Record<string, { text: string }>;
};
const at = (s: Spec, name: string): Pt => {
  const p = s.points[name]!;
  return Array.isArray(p) ? p : [p.x, p.y];
};

describe("probability — 값", () => {
  each("PS-002", ({ content }) => {
    const inEvent = (ev: string, a: boolean, b: boolean): boolean => {
      const parts = ev.split(/\\cap |\\cup /).map((x) => {
        const v = x.startsWith("A") ? a : b;
        return x.includes("^{C}") ? !v : v;
      });
      return ev.includes("\\cup") ? parts.some(Boolean) : parts.every(Boolean);
    };
    const given = [
      ...content.matchAll(
        /\\mathrm\{P\}\(([^)]+)\)=\\dfrac\{(\d+)\}\{(\d+)\}/g,
      ),
    ].map((m) => ({ ev: m[1]!, n: +m[2]!, d: +m[3]! }));
    expect(given.length).toBeGreaterThanOrEqual(2);
    const ask = need(/\$\\mathrm\{P\}\(([^)=]+)\)\$의 값/, content)[1]!;
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const D = given.reduce((l, g) => (l * g.d) / gcd(l, g.d), 1);
    // 네 부분의 확률을 1/D 단위로 전부 넣어 본다 — 조건에 맞는 것은 모두 같은 값을 내야 한다
    const found = new Set<number>();
    for (let x = 0; x <= D; x += 1)
      for (let y = 0; x + y <= D; y += 1)
        for (let z = 0; x + y + z <= D; z += 1) {
          const P = (ev: string) =>
            (inEvent(ev, true, false) ? x : 0) +
            (inEvent(ev, true, true) ? y : 0) +
            (inEvent(ev, false, true) ? z : 0) +
            (inEvent(ev, false, false) ? D - x - y - z : 0);
          if (given.every((g) => P(g.ev) * g.d === g.n * D)) found.add(P(ask));
        }
    expect(found.size, content).toBe(1);
    return [...found][0]! / D;
  });

  each("PS-003", ({ content }) => {
    const m = need(
      /^\$(\d)\$개의 숫자 \$([\d, ]+)\$에서 .* 만들 수 있는 (세|네) 자리 (자연수|짝수|홀수)의/,
      content,
    );
    const digits = numbers(m[2]!);
    expect(new Set(digits).size).toBe(Number(m[1]));
    expect(digits).toContain(0);
    const len = m[3] === "세" ? 3 : 4;
    return countIf(tuples(digits, len), (t) => {
      const v = Number(t.join(""));
      if (v < 10 ** (len - 1)) return false;
      return m[4] === "자연수" || v % 2 === (m[4] === "짝수" ? 0 : 1);
    });
  });

  each("PS-004", ({ content, figureSpec }) => {
    const s = figureSpec as Spec;
    const roads = Object.values(s.segments).map((r) =>
      r.points.map((n) => at(s, n)),
    ) as [Pt, Pt][];
    const flat = roads.filter(([a, b]) => a[1] === b[1]);
    const tall = roads.filter(([a, b]) => a[0] === b[0]);
    expect(flat.length + tall.length).toBe(roads.length);
    const between = (v: number, a: number, b: number) =>
      v >= Math.min(a, b) && v <= Math.max(a, b);
    const steps = new Map<string, string[]>();
    const link = (stops: Pt[]) =>
      stops.slice(1).forEach((to, i) => {
        const from = stops[i]!.join();
        steps.set(from, [...(steps.get(from) ?? []), to.join()]);
      });
    for (const [a, b] of flat)
      link(
        tall
          .filter(
            ([c, d]) => between(c[0], a[0], b[0]) && between(a[1], c[1], d[1]),
          )
          .map(([c]): Pt => [c[0], a[1]])
          .sort((p, q) => p[0] - q[0]),
      );
    for (const [a, b] of tall)
      link(
        flat
          .filter(
            ([c, d]) => between(c[1], a[1], b[1]) && between(a[0], c[0], d[0]),
          )
          .map(([c]): Pt => [a[0], c[1]])
          .sort((p, q) => q[1] - p[1]), // 위로 갈수록 y 가 작다
      );
    const [A, B] = [at(s, "A").join(), at(s, "B").join()];
    const mark = (n: string) => (s.points[n] ? at(s, n).join() : null);
    const [P, Q] = [mark("P"), mark("Q")];
    expect(P !== null).toBe(content.includes("\\mathrm{P}"));
    expect(Q !== null).toBe(content.includes("\\mathrm{PQ}"));
    if (Q) expect(steps.get(P!)).toContain(Q);
    let n = 0;
    const walk = (now: string, viaP: boolean) => {
      const here = viaP || now === P;
      if (now === B) {
        if (Q || !P || here) n += 1;
        return;
      }
      for (const to of steps.get(now) ?? [])
        if (!(Q && now === P && to === Q)) walk(to, here);
    };
    walk(A, false);
    return n;
  });

  each("PS-007", ({ content }) => {
    const [, a, sign, b, y, n] = need(
      /\$\((\d*)x([+-])(\d*)(y?)\)\^\{(\d+)\}\$/,
      content,
    );
    const target = need(
      /에서 \$x(?:\^\{(\d+)\})?(?:y(?:\^\{(\d+)\})?)?\$의 계수/,
      content,
    );
    const k = Number(target[1] ?? 1);
    if (y) expect(k + Number(target[2] ?? 1)).toBe(Number(n));
    const t: Terms = new Map([
      ["1", Number(a || 1)],
      ["0", Number(`${sign}${b || 1}`)],
    ]);
    return power(t, Number(n)).get(String(k))!;
  });

  each("PS-009", ({ content }) => {
    const [head, tail] = need(/^\$(.+)\$의 값/, content)[1]!.split("\\cdots+");
    const read = (s: string) =>
      [...s.matchAll(/_\{(\d+)\}\\mathrm\{C\}_\{(\d+)\}/g)].map(
        (m) => [+m[1]!, +m[2]!] as const,
      );
    const xs = [...read(head!)];
    if (tail) {
      const [n, last] = read(tail)[0]!;
      const step = xs[1]![1] - xs[0]![1];
      expect(xs.every(([m]) => m === n)).toBe(true);
      expect((last - xs[0]![1]) % step).toBe(0);
      for (let r = xs.at(-1)![1] + step; r <= last; r += step) xs.push([n, r]);
    }
    return xs.reduce((s, [n, r]) => s + choose(n, r), 0);
  });

  each("PS-010", ({ content }) => {
    const [, f, end] = need(/\$f\(x\)=(.+)\\ \(0\\le x\\le (\d+)\)\$/, content);
    const ev = need(/\((?:(\d+)\\le )?X\\(?:le|ge) (\d+)\)\$의 값/, content);
    const [lo, hi] = ev[1]
      ? [Number(ev[1]), Number(ev[2])]
      : [Number(ev[2]), Number(end)];
    const integral = (a: number, b: number) => {
      let s = 0;
      for (let i = 0; i < 50; i += 1)
        s += value(f!, { k: 1, x: a + ((b - a) * (i + 0.5)) / 50 });
      return (s * (b - a)) / 50;
    };
    expect(value(f!, { k: 1, x: 0 })).toBeGreaterThanOrEqual(0);
    return integral(lo, hi) / integral(0, Number(end));
  });

  each("PS-011", ({ content }) => {
    const [, a, p, sign, c, v, n] = need(
      /\$\\left\((\d*)x(?:\^\{(\d)\})?([+-])\\dfrac\{(\d|a)\}\{x(?:\^\{(\d)\})?\}\\right\)\^\{(\d)\}\$/,
      content,
    );
    const target = /상수항/.test(content)
      ? 0
      : /에서 \$\\dfrac\{1\}\{x\}\$의/.test(content)
        ? -1
        : Number(need(/에서 \$x(?:\^\{(\d+)\})?\$의 계수/, content)[1] ?? 1);
    const coef = (num: number) =>
      power(
        new Map([
          [String(p ?? 1), Number(a || 1)],
          [String(-Number(v ?? 1)), sign === "-" ? -num : num],
        ]),
        Number(n),
      ).get(String(target)) ?? 0;
    if (c !== "a") return coef(Number(c));
    const given = Number(need(/(?:이|가) \$(-?\d+)\$일 때, 양수/, content)[1]);
    const hits = Array.from({ length: 30 }, (_, i) => i + 1).filter(
      (x) => coef(x) === given,
    );
    expect(hits).toHaveLength(1);
    return hits[0]!;
  });

  each("PS-013", ({ content }) => {
    const m = need(/^\$(\d)\$개의 문자 \$([a-z, ]+)\$/, content);
    const letters = m[2]!.split(", ");
    expect(letters).toHaveLength(Number(m[1]));
    const end = /양 끝에 모두 \$([a-z])\$/.exec(content)?.[1];
    const words = new Set<string>();
    const go = (word: string, left: string[]) => {
      if (left.length === 0) {
        words.add(word);
        return;
      }
      new Set(left).forEach((ch) => {
        const i = left.indexOf(ch);
        go(word + ch, [...left.slice(0, i), ...left.slice(i + 1)]);
      });
    };
    go("", letters);
    return countIf(words, (w) => !end || (w[0] === end && w.at(-1) === end));
  });

  each("PS-014", ({ content }) => {
    const [, X, Y] = need(
      /X=\\\{([\d, ]+)\\\}\$, \$Y=\\\{([\d, ]+)\\\}/,
      content,
    );
    const [m, ys] = [numbers(X!).length, numbers(Y!)];
    const size = /치역의 원소의 개수는 \$(\d)\$/.exec(content);
    const pair = /\$f\((\d)\)\+f\((\d)\)=(\d+)\$/.exec(content);
    const one = /\(가\) \$f\((\d)\)=(\d)\$/.exec(content);
    expect([size, pair, one].filter(Boolean)).toHaveLength(1);
    expect(content).toContain("$x_{1}<x_{2}$이면 $f(x_{1})\\le f(x_{2})$");
    let n = 0;
    const go = (f: number[]) => {
      if (f.length === m) {
        const ok = size
          ? new Set(f).size === +size[1]!
          : pair
            ? f[+pair[1]! - 1]! + f[+pair[2]! - 1]! === +pair[3]!
            : f[+one![1]! - 1] === +one![2]!;
        if (ok) n += 1;
        return;
      }
      for (const y of ys) if (y >= (f.at(-1) ?? 0)) go([...f, y]);
    };
    go([]);
    return n;
  });

  each("PS-015", ({ content }) => {
    const [, X, Y] = need(
      /X=\\\{([\da-e, ]+)\\\}\$, \$Y=\\\{([\d, ]+)\\\}/,
      content,
    );
    const xs = X!.split(", ");
    const cond = need(/함수 \$f\$ 중에서 (.+) 만족시키는/, content)[1]!;
    const pair = /f\((.)\)([+-])f\((.)\)=(\d+)/.exec(cond);
    const ban = /f\((.)\)\\ne (\d+)/.exec(cond);
    expect(pair ?? ban).not.toBeNull();
    return countIf(tuples(numbers(Y!), xs.length), (f) => {
      const v = (name: string) => f[xs.indexOf(name)]!;
      if (ban && v(ban[1]!) === +ban[2]!) return false;
      return (
        !pair ||
        v(pair[1]!) + (pair[2] === "+" ? 1 : -1) * v(pair[3]!) === +pair[4]!
      );
    });
  });

  each("PS-019", ({ content }) => {
    const [, n, p] = need(/\\mathrm\{B\}\\left\((\d+), (.+)\\right\)/, content);
    return mean(binomialPmf(Number(n), value(p!)), (x) => x);
  });

  each("PS-020", ({ content }) => {
    const m = need(
      /^(\S+) 공 \$(\d)\$개와 (\S+) 공 \$(\d)\$개.* \$(\d)\$개의 공을 동시에 꺼낼 때, (.+)을 구하시오/,
      content,
    );
    const [n1, n2, r] = [+m[2]!, +m[4]!, +m[5]!];
    const balls = [
      ...Array(n1).fill(m[1]),
      ...Array(n2).fill(m[3]),
    ] as string[];
    let all = 0;
    let hit = 0;
    for (let mask = 0; mask < 1 << balls.length; mask += 1) {
      const got = balls.filter((_, i) => (mask >> i) & 1);
      if (got.length !== r) continue;
      all += 1;
      const kinds = new Set(got).size;
      const least = /적어도 한 개가 (\S+) 공일/.exec(m[6]!);
      const ok = least
        ? got.includes(least[1]!)
        : /모두 같을|서로 같을/.test(m[6]!)
          ? kinds === 1
          : /서로 다를|모두 나올/.test(m[6]!)
            ? kinds === 2
            : null;
      if (ok === null) throw new Error(`모르는 사건: ${m[6]}`);
      if (ok) hit += 1;
    }
    return hit / all;
  });

  each("PS-021", ({ content, figureSpec }) => {
    const s = figureSpec as Spec;
    const O = at(s, "O");
    const end = Number(need(/0\\le X\\le (\d+)\$이고/, content)[1]);
    const ticks = Object.entries(s.labels).flatMap(([name, l]) => {
      const m = /^\$(\d+)\$$/.exec(l.text);
      return m ? [[Number(m[1]), at(s, name)] as const] : [];
    });
    const unit = (ticks.find(([v]) => v === end)![1][0] - O[0]) / end;
    for (const [v, [x, y]] of ticks) {
      expect(x - O[0]).toBeCloseTo(v * unit, 1);
      expect(y).toBe(O[1]);
    }
    // 굵은 선이 그래프다
    const graph = Object.values(s.segments)
      .filter((g) => g.stroke_width > 2)
      .map((g) => g.points.map((n) => at(s, n)) as [Pt, Pt]);
    const xs = graph.flat().map(([x]) => (x - O[0]) / unit);
    expect(Math.min(...xs)).toBeCloseTo(0, 6);
    expect(Math.max(...xs)).toBeCloseTo(end, 6);
    const top = Math.max(...graph.flat().map(([, y]) => O[1] - y));
    expect(O[1] - at(s, "K")[1]).toBe(top);
    // 꺾인 점의 x 는 모두 눈금에 적혀 있다 — 그림만 보고 풀 수 있다
    for (const x of xs)
      expect(
        x < 1e-6 || ticks.some(([v]) => Math.abs(v - x) < 0.02),
        `${x}`,
      ).toBe(true);
    const height = (x: number) => {
      const px = O[0] + x * unit;
      const [a, b] = graph.find(([p, q]) => px >= p[0] && px <= q[0])!;
      return O[1] - (a[1] + ((b[1] - a[1]) * (px - a[0])) / (b[0] - a[0]));
    };
    const integral = (a: number, b: number) => {
      const N = 40 * (b - a); // 꺾인 점이 정수라 칸의 가운데 값이면 정확하다
      let t = 0;
      for (let i = 0; i < N; i += 1) t += height(a + (i + 0.5) / 40);
      return t / 40;
    };
    const ev = need(/\((\d+)\\le X\\le (\d+)\)\$의 값/, content);
    const want = integral(+ev[1]!, +ev[2]!) / integral(0, end);
    // 눈금은 소수 둘째 자리까지만 적혀 있다 — 답의 분모가 작으니 가까운 분수로 맞춘다
    for (let d = 1; d <= 60; d += 1) {
      const n = Math.round(want * d);
      if (Math.abs(n / d - want) < 1e-4) return n / d;
    }
    throw new Error(`넓이를 분수로 못 읽었다: ${want}`);
  });

  each("PS-023", ({ content }) => {
    const m = need(
      /=\{\}_\{(\d+)\}\\mathrm\{C\}_\{([xr])\}\\left\((.+?)\\right\)\^\{\2\}\\left\((.+?)\\right\)\^\{(\d+)-\2\}/,
      content,
    );
    const [n, p] = [Number(m[1]), value(m[3]!)];
    expect(p + value(m[4]!)).toBeCloseTo(1, 12);
    expect(Number(m[5])).toBe(n);
    const pmf = Array.from(
      { length: n + 1 },
      (_, x) => choose(n, x) * p ** x * (1 - p) ** (n - x),
    );
    const ask = need(/일 때, \$(.+)\$의 값/, content)[1]!;
    const E = mean(pmf, (x) => x);
    if (ask === "\\mathrm{E}(X)") return E;
    if (ask === "\\mathrm{V}(X)") return mean(pmf, (x) => (x - E) ** 2);
    if (ask === "\\mathrm{E}(X^{2})") return mean(pmf, (x) => x * x);
    need(/\\sum_\{([xr])=0\}\^\{\d+\}\(\1\^\{2\}-\1\)\\mathrm\{P\}/, ask);
    return mean(pmf, (x) => x * x - x);
  });

  each("PS-024", ({ content }) => {
    const [, b, e, m] = need(/\$(\d+)\^\{(\d+)\}\$을 \$(\d+)\$/, content);
    return Number(BigInt(b!) ** BigInt(e!) % BigInt(m!));
  });

  each("PS-026", ({ content }) => {
    const [, sym, den, list] = need(
      /=\\dfrac\{([ka])\}\{(.+?)\}\\ \(x=(.+?)\)\$일/,
      content,
    );
    const last = Number(list!.split(", ").at(-1));
    const w = (x: number) => 1 / value(den!, { x });
    const xs = Array.from({ length: last }, (_, i) => i + 1);
    const total = xs.reduce((s, x) => s + w(x), 0);
    const [, rel, j] = need(/\(X(=|\\le |\\ge )(\d+)\)\$의 값/, content);
    expect(content).toContain(`(단, $${sym}$는 상수이다.)`);
    const ok = (x: number) =>
      rel === "=" ? x === +j! : rel === "\\le " ? x <= +j! : x >= +j!;
    return xs.filter(ok).reduce((s, x) => s + w(x), 0) / total;
  });

  each("PS-030", ({ content }) => {
    const [, expr, k] = need(
      /다항식 \$(.+)\$의 전개식에서 \$x\^\{(\d)\}\$의/,
      content,
    );
    const es = [...expr!.matchAll(/\((?:1\+x|x\+1)\)(?:\^\{(\d+)\})?/g)].map(
      (m) => Number(m[1] ?? 1),
    );
    const [first, last] = [es[0]!, es.at(-1)!];
    if (!expr!.includes("\\cdots")) expect(es).toHaveLength(last - first + 1);
    else expect(es[1]! - first).toBe(1);
    const t: Terms = new Map([
      ["0", 1],
      ["1", 1],
    ]);
    let s = 0;
    for (let e = first; e <= last; e += 1) s += power(t, e).get(k!) ?? 0;
    return s;
  });

  each("PS-031", ({ content }) => {
    const sums = [
      ...need(/합이 (.+)일 확률/, content)[1]!.matchAll(/\$(\d+)\$/g),
    ].map((m) => Number(m[1]));
    return (
      countIf(tuples([1, 2, 3, 4, 5, 6], 2), ([a, b]) =>
        sums.includes(a! + b!),
      ) / 36
    );
  });

  each("PS-033", ({ content }) => {
    const [, vars, n] = need(/\$\((.+)\)\^\{(\d+)\}\$/, content);
    const names = vars!.split("+");
    const t: Terms = new Map(
      names.map((_, i) => [names.map((__, j) => +(i === j)).join(","), 1]),
    );
    const has = /문자 \$(.)\$[을를] 포함/.exec(content);
    return countIf(
      power(t, Number(n)).keys(),
      (key) => !has || key.split(",")[names.indexOf(has[1]!)] !== "0",
    );
  });
});
