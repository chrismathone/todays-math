/**
 * 고등 보강 2차(미적분Ⅰ) 값 검산 — 수는 **발문 글자와 그림 좌표**에서 다시 읽고,
 * 답은 생성기와 다른 길(수치 극한 · 계수의 연립 · 격자 탐색 · 수치 적분)로 낸다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_CALCULUS } from "@/lib/high/gap2/calculus";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { parsePolyTex, pval } from "../helpers/highPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

describeGapPages("calculus", GAP2_CALCULUS, [
  "CA-001",
  "CA-003",
  "CA-011",
  "CA-015",
  "CA-016",
  "CA-019",
  "CA-020",
  "CA-021",
  "CA-022",
  "CA-024",
  "CA-030",
  "CA-031",
  "CA-032",
  "CA-037",
  "CA-040",
  "CA-041",
]);

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const near = (a: number, b: number, eps = 1e-6) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const value = (tex: string) => latexValue(tex.replace(/^\$|\$$/g, ""));
const grab = (s: string, re: RegExp): string[] => {
  const m = re.exec(s);
  if (!m) throw new Error(`못 읽었다 ${re}: ${s}`);
  return m.slice(1).map((x) => x ?? "");
};
/** `x` 나 `t` 의 다항식을 계수로 */
const poly = (tex: string): number[] => {
  const p = parsePolyTex(tex.replace(/t/g, "x"));
  if (!p) throw new Error(`다항식이 아니다: ${tex}`);
  return p;
};
const slopeAt = (p: readonly number[], x: number, h = 1e-4) =>
  (pval(p, x + h) - pval(p, x - h)) / (2 * h);
/** 가운데점 적분 */
const integrate = (f: (x: number) => number, a: number, b: number) => {
  const n = 20000;
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i += 1) s += f(a + (i + 0.5) * h);
  return s * h;
};
/** `f(x)` · `g(x)` 를 문자 `u` · `v` 로 */
const letters = (tex: string) =>
  tex
    .replace(/f\(x\)/g, "u")
    .replace(/g\(x\)/g, "v")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")");

function each(id: string, check: (p: GapProblem) => void) {
  const e = GAP2_CALCULUS.find((x) => x.rpmType === id);
  if (!e) throw new Error(`등록되지 않았다: ${id}`);
  for (const seed of SEEDS) {
    const p = makeGap(e, seed);
    try {
      check(p);
    } catch (err) {
      throw new Error(
        `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}\n${String(err)}`,
        { cause: err },
      );
    }
  }
}

function expectValue(p: GapProblem, want: number, eps = 1e-6) {
  const got = value(p.answer);
  expect(near(got, want, eps), `${got} ≠ ${want}`).toBe(true);
  for (const d of p.distractors ?? [])
    expect(near(value(d), want, eps), `오답 ${d}`).toBe(false);
}

// ───────────────────────── 그림 읽기 ─────────────────────────

type Point = readonly [number, number];
type Spec = {
  points: Record<string, Point | { x: number; y: number }>;
  segments: Record<string, { points: [string, string]; stroke_width?: number }>;
  labels: Record<string, { text: string }>;
};

/** 눈금 글자의 자리로 축척을 재고, 굵은 선(그래프)을 좌표로 되돌린다. */
function readGraph(raw: unknown) {
  const spec = raw as Spec;
  const xy = (n: string): Point => {
    const p = spec.points[n]!;
    return "x" in p ? [p.x, p.y] : p;
  };
  const names = Object.entries(spec.labels);
  const O = xy(names.find(([, l]) => l.text === "O")![0]);
  const unit = [0, 0];
  const marks: [number[], number[]] = [[], []];
  for (const [n, l] of names) {
    const m = /^\$(-?\d+)\$$/.exec(l.text);
    if (!m) continue;
    const [x, y] = xy(n);
    const axis = Math.abs(y - O[1]) < 0.01 ? 0 : 1;
    const u = (axis === 0 ? x - O[0] : O[1] - y) / Number(m[1]);
    if (unit[axis]) expect(near(u, unit[axis]!, 1e-2)).toBe(true);
    unit[axis] = u;
    marks[axis].push(Number(m[1]));
  }
  const back = ([x, y]: Point): Point => [
    (x - O[0]) / unit[0]!,
    (O[1] - y) / unit[1]!,
  ];
  const lines = Object.values(spec.segments)
    .filter((s) => s.stroke_width === 1.9)
    .map((s) => [back(xy(s.points[0])), back(xy(s.points[1]))] as const)
    .sort((a, b) => a[0][0] - b[0][0]);
  return { lines, marks };
}
const along = (l: readonly [Point, Point], x: number) =>
  l[0][1] + ((l[1][1] - l[0][1]) * (x - l[0][0])) / (l[1][0] - l[0][0]);

// ───────────────────────── 극한 ─────────────────────────

describe("함수의 극한", () => {
  it("CA-001 그림의 선을 늘여 한쪽 극한을 읽는다", () => {
    each("CA-001", (p) => {
      const { lines } = readGraph(p.figureSpec);
      // 눈금 숫자는 축마다 한쪽에 한 줄로 — 하나만 비켜 앉으면 어느 눈금의 값인지 흐려진다.
      const { labels } = p.figureSpec as {
        labels: Record<string, { text: string; dx?: number; dy?: number }>;
      };
      for (const [axis, along, away] of [
        ["lx", "dx", "dy"],
        ["ly", "dy", "dx"],
      ] as const) {
        const own = Object.entries(labels).filter(([n]) => n.startsWith(axis));
        expect(own).toHaveLength(5);
        for (const [, l] of own) expect(Math.abs(l[along]!)).toBeLessThan(0.01);
        const minus = (l: { text: string }) => l.text.includes("-");
        // 글자 폭이 다른 음수 · 양수끼리는 눈금에서 떨어진 거리가 저마다 같다.
        for (const group of [
          own.filter(([, l]) => minus(l)),
          own.filter(([, l]) => !minus(l)),
        ])
          expect(new Set(group.map(([, l]) => l[away])).size).toBe(1);
        expect(new Set(own.map(([, l]) => Math.sign(l[away]!))).size).toBe(1);
        for (const [, l] of own) expect(Math.abs(l[away]!)).toBeLessThan(19);
      }
      const asks = [
        ...p.content.matchAll(/\\lim_\{x\\to (-?\d+)([+-])\} f\(x\)/g),
      ];
      expect(asks).toHaveLength(2);
      const got = asks.map((m) => {
        const c = Number(m[1]);
        const side = lines.find((l) =>
          m[2] === "-"
            ? l[0][0] < c - 0.5 && l[1][0] > c - 0.5
            : l[0][0] < c + 0.5 && l[1][0] > c + 0.5,
        )!;
        const y = along(side, c);
        expect(Math.abs(y - Math.round(y))).toBeLessThan(0.02);
        return Math.round(y);
      });
      expectValue(p, got[0]! + got[1]!);
    });
  });

  it("CA-011 조건에 맞는 두 함수를 넣어 본다", () => {
    each("CA-011", (p) => {
      const [cond, c, target] = grab(
        p.content,
        /\\\{(.+?)\\\}=(-?\d+)\$일 때, \$\\lim_\{x\\to \\infty\} (.+?)\$의/,
      );
      const at = (u: number, v: number) => latexValue(letters(cond!), { u, v });
      for (const [grow, wave] of [
        [1, 0],
        [2, 3],
      ] as const) {
        const u = 1e5 ** grow;
        const v = (Number(c) + wave / u - at(1, 0) * u) / at(0, 1);
        expectValue(p, latexValue(letters(target!), { u, v }), 2e-3);
      }
    });
  });

  it("CA-016 사이에 든 함수를 넣어 본다", () => {
    each("CA-016", (p) => {
      const [lo, , hi, target] = grab(
        p.content,
        /대하여 \$(.+?)(<|\\le )f\(x\)(?:<|\\le )(.+?)\$[을를] .*?\\infty\} (.+?)\$의/,
      );
      const x = 1e6;
      for (const w of [0.1, 0.9]) {
        const u = pval(poly(lo!), x) * (1 - w) + pval(poly(hi!), x) * w;
        expectValue(p, latexValue(letters(target!), { u, x }), 1e-4);
      }
    });
  });

  /** 앞의 극한에서 높은 차수의 계수, 뒤의 극한에서 함숫값 · 미분계수를 얻어 식을 세운다. */
  const fromLimits = (p: GapProblem) => {
    const [minus, den1, L] = grab(
      p.content,
      /\\infty\} \\dfrac\{f\(x\)([^{}]*(?:\{3\})?)\}\{((?:[^{}]|\{\d\})+)\}=(-?\d+)\$/,
    );
    const [at, den2, M] = grab(
      p.content,
      /\\to (-?\d+)\} \\dfrac\{f\(x\)\}\{((?:[^{}]|\{\d\})+)\}=(-?\d+)\$/,
    );
    const [t] = grab(p.content, /\$f\((-?\d+)\)\$의 값/);
    const [a, d] = [Number(at), poly(den1!)];
    const top = d.length - 1;
    const f = [0, 0, 0, 0];
    if (minus) f[3] = -poly(minus)[3]!;
    f[top] = Number(L) * d[top]!;
    if (/\^\{2\}$/.test(den2!) && den2!.startsWith("(")) {
      // f(a)=f'(a)=0, f''(a)=2M
      expect(top).toBe(3);
      f[2] = (2 * Number(M) - 6 * f[3]! * a) / 2;
      f[1] = -(3 * f[3]! * a * a + 2 * f[2] * a);
    } else {
      const D2 = poly(den2!);
      expect(pval(D2, a)).toBe(0);
      const want = Number(M) * slopeAt(D2, a);
      f[1] = want - (3 * f[3]! * a * a + 2 * f[2]! * a);
    }
    f[0] = -pval(f, a);
    expectValue(p, pval(f, Number(t)));
  };
  it("CA-019 계수의 연립으로 식을 정한다", () => {
    each("CA-019", fromLimits);
  });
  it("CA-020 계수의 연립으로 식을 정한다", () => {
    each("CA-020", (p) => {
      expect(p.content).toMatch(/\n\(가\) .+\n\(나\) /);
      fromLimits(p);
    });
  });

  it("CA-021 큰 수를 넣어 본다", () => {
    each("CA-021", (p) => {
      const [body] = grab(p.content, /\\infty\} (.+)\$의 값/);
      // 소괄호 안에 소괄호를 또 쓰지 않는다.
      expect(body!.startsWith("\\{")).toBe(body!.slice(1).includes("("));
      expectValue(p, latexValue(body!, { x: 1e6 }), 1e-4);
    });
  });

  it("CA-024 두 함수는 한 점에서만 만난다", () => {
    each("CA-024", (p) => {
      const [lo, hi, at] = grab(
        p.content,
        /대하여 \$(.+?)\\le f\(x\)\\le (.+?)\$[을를] .*?\\to (-?\d+)\}/,
      );
      const [l, h] = [poly(lo!), poly(hi!)];
      for (let x = -20; x <= 20; x += 0.5)
        expect(Math.sign(pval(h, x) - pval(l, x))).toBe(
          x === Number(at) ? 0 : 1,
        );
      expectValue(p, pval(l, Number(at)));
    });
  });

  it("CA-040 극한값을 가진 두 함수를 넣어 본다", () => {
    let hidden = 0;
    each("CA-040", (p) => {
      const [at, A, second, C, target] = grab(
        p.content,
        /\\to (-?\d+)\} f\(x\)=(-?\d+)\$, \$\\lim_\{x\\to -?\d+\} (.+?)=(-?\d+)\$일 때, \$\\lim_\{x\\to -?\d+\} (.+)\$의 값/,
      );
      const cond = (u: number, v: number) =>
        latexValue(letters(second!), { u, v });
      if (second!.includes("f(x)")) hidden += 1;
      const u = Number(A) + 2e-9;
      const v = (Number(C) - cond(Number(A), 0)) / cond(0, 1) - 3e-9;
      expectValue(
        p,
        latexValue(letters(target!), { u, v, x: Number(at) + 1e-9 }),
      );
    });
    expect(hidden).toBeGreaterThan(10);
    expect(hidden).toBeLessThan(70);
  });
});

// ───────────────────────── 미분 ─────────────────────────

describe("미분", () => {
  it("CA-003 구간을 훑어 평균변화율과 같은 미분계수를 찾는다", () => {
    let cubic = 0;
    each("CA-003", (p) => {
      const [F, a, b] = grab(
        p.content,
        /f\(x\)=(.+?)\$에 대하여 닫힌구간 \$\[(-?\d+), (-?\d+)\]\$/,
      );
      const f = poly(F!);
      if (f.length === 4) cubic += 1;
      const [lo, hi] = [Number(a), Number(b)];
      const m = (pval(f, hi) - pval(f, lo)) / (hi - lo);
      const g = (x: number) => slopeAt(f, x) - m;
      const found: number[] = [];
      const h = 1e-3 * 0.7321;
      for (let x = lo + 1e-7; x + h < hi; x += h)
        if (g(x) * g(x + h) < 0) found.push(x + (h * g(x)) / (g(x) - g(x + h)));
      expect(found).toHaveLength(1);
      expectValue(p, found[0]!, 1e-5);
    });
    expect(cubic).toBeGreaterThan(20);
  });

  it("CA-022 도함수를 적분해 극댓값을 얻는다", () => {
    each("CA-022", (p) => {
      const [k, top, bot, m] = grab(
        p.content,
        /f\(x\)=(-?\d*)x\^\{3\}.*?\$x=(-?\d+)\$에서 극댓값을 갖고, \$x=(-?\d+)\$에서 극솟값 \$(-?\d+)\$/,
      );
      const K = latexValue(`${k}x`, { x: 1 });
      const [M, N] = [Number(top), Number(bot)];
      // 최고차항의 계수가 양수면 극대가 왼쪽이다
      expect(Math.sign(N - M)).toBe(Math.sign(K));
      const up = integrate((x) => 3 * K * (x - M) * (x - N), N, M);
      expectValue(p, Number(m) + up, 1e-5);
    });
  });

  const extremes = (p: GapProblem) => {
    const [a, b, F] = grab(
      p.content,
      /\$\[(-?\d+), (-?\d+)\]\$에서 함수 \$f\(x\)=(.+?)\$의/,
    );
    const f = poly(F!);
    const ys: number[] = [];
    for (let i = Number(a) * 100; i <= Number(b) * 100; i += 1)
      ys.push(pval(f, i / 100));
    return [Math.max(...ys), Math.min(...ys)] as const;
  };
  it("CA-031 격자에서 최대 · 최소", () => {
    each("CA-031", (p) => {
      const [M, m] = extremes(p);
      expectValue(p, M + m);
    });
  });
  it("CA-032 격자에서 최대 · 최소", () => {
    each("CA-032", (p) => {
      const [M, m] = extremes(p);
      const [op] = grab(p.content, /\$M([+-])m\$의 값/);
      expectValue(p, op === "+" ? M + m : M - m);
    });
  });

  it("CA-041 상수마다 값을 늘어놓아 증가 · 감소를 본다", () => {
    const kinds = new Set<string>();
    each("CA-041", (p) => {
      const [F, op] = grab(
        p.content,
        /f\(x\)=(.+?)\$[이가] .*?f\(x_\{1\}\)([<>])f\(x_\{2\}\)/,
      );
      const sign = op === "<" ? 1 : -1;
      const monotone = (a: number) => {
        const c = [0, 1, 2, 3].map(() => 0);
        // 네 점의 값으로 계수를 되짚지 않고, x 의 거듭제곱마다 항을 갈라 읽는다
        for (const m of F!.matchAll(
          /([+-]?)(\([^()]*\)|\d*a|\d+|)(x(?:\^\{(\d)\})?)?(?=[+-]|$)/g,
        )) {
          if (!m[0]) continue;
          const deg = m[3] ? Number(m[4] ?? 1) : 0;
          const body = m[2] === "" ? 1 : latexValue(m[2]!, { a });
          c[deg]! += (m[1] === "-" ? -1 : 1) * body;
        }
        const x0 = 0.37;
        expect(
          near(pval(c, x0), latexValue(F!, { a, x: x0 }), 1e-9),
          `항을 잘못 읽었다: ${F}`,
        ).toBe(true);
        let last = pval(c, -10);
        for (let i = -999; i <= 1000; i += 1) {
          const y = pval(c, i / 100);
          if ((y - last) * sign <= 0) return false;
          last = y;
        }
        return true;
      };
      const ok: number[] = [];
      if (p.content.includes("범위를")) {
        kinds.add("범위");
        const inside = (t: string, a: number) => {
          const tex = t.replace(/^\$|\$$/g, "");
          const m = /^(-?\d+)(<|\\le )a(<|\\le )(-?\d+)$/.exec(tex);
          return m
            ? latexHolds(`${m[1]}${m[2]}a`, { a }) &&
                latexHolds(`a${m[3]}${m[4]}`, { a })
            : latexHolds(tex, { a });
        };
        const grid = Array.from({ length: 129 }, (_, i) => (i - 64) / 4).filter(
          (a) => a !== 0,
        );
        for (const a of grid)
          expect(monotone(a), `a=${a}`).toBe(inside(p.answer, a));
        for (const d of p.distractors!)
          expect(
            grid.some((a) => inside(d, a) !== inside(p.answer, a)),
            d,
          ).toBe(true);
        return;
      }
      for (let a = -25; a <= 25; a += 1) if (monotone(a)) ok.push(a);
      const ask = grab(p.content, /정수 \$a\$의 (최솟값|최댓값|개수)/)[0]!;
      kinds.add(ask);
      expectValue(
        p,
        ask === "개수"
          ? ok.length
          : ask === "최솟값"
            ? Math.min(...ok)
            : Math.max(...ok),
      );
      if (ask === "최솟값") expect(ok).toContain(25);
      if (ask === "최댓값") expect(ok).toContain(-25);
    });
    expect([...kinds].sort()).toEqual(["개수", "범위", "최댓값", "최솟값"]);
  });
});

// ───────────────────────── 적분 ─────────────────────────

describe("정적분의 활용", () => {
  it("CA-015 속도를 잘게 더한다", () => {
    let distance = 0;
    each("CA-015", (p) => {
      const v = poly(grab(p.content, /v\(t\)=(.+?)\$/)[0]!);
      const V = (t: number) => pval(v, t);
      const span = /시각 \$t=(\d+)\$에서 \$t=(\d+)\$까지/.exec(p.content);
      if (span) {
        distance += 1;
        const [a, b] = [Number(span[1]), Number(span[2])];
        const far = integrate((t) => Math.abs(V(t)), a, b);
        // 부호를 안 가르면 답이 달라야 한다
        expect(near(Math.abs(integrate(V, a, b)), far, 1e-3)).toBe(false);
        return expectValue(p, far, 1e-5);
      }
      const flips: number[] = [];
      for (let t = 0.05; t < 30; t += 0.1)
        if (V(t) * V(t + 0.1) < 0) flips.push(Math.round(t + 0.05));
      const second = p.content.includes("두 번째로");
      expect(flips).toHaveLength(second ? 2 : 1);
      const start = /위치가 \$(-?\d+)\$/.exec(p.content);
      if (!start) expect(p.content).toContain("원점을 출발");
      expectValue(
        p,
        Number(start?.[1] ?? 0) + integrate(V, 0, flips[flips.length - 1]!),
        1e-5,
      );
    });
    expect(distance).toBeGreaterThan(40);
  });

  it("CA-030 두 식의 차를 잘게 더한다", () => {
    let cubic = 0;
    each("CA-030", (p) => {
      const [A, B] = grab(p.content, /두 곡선 \$y=(.+?)\$, \$y=(.+?)\$/);
      const [f, g] = [poly(A!), poly(B!)];
      expect(Math.min(f.length, g.length)).toBeGreaterThanOrEqual(3);
      const d = (x: number) => pval(f, x) - pval(g, x);
      const meet = Array.from({ length: 41 }, (_, i) => i - 20).filter(
        (x) => d(x) === 0,
      );
      const degree = Math.max(f.length, g.length) - 1;
      if (degree === 3) cubic += 1;
      expect(meet).toHaveLength(degree);
      expectValue(
        p,
        integrate((x) => Math.abs(d(x)), meet[0]!, meet[degree - 1]!),
        1e-5,
      );
    });
    expect(cubic).toBeGreaterThan(20);
    expect(cubic).toBeLessThan(60);
  });

  it("CA-037 그림의 꺾은선으로 보기를 하나씩 판정한다", () => {
    each("CA-037", (p) => {
      const { lines, marks } = readGraph(p.figureSpec);
      const T = Number(grab(p.content, /\\le t\\le (\d+)/)[0]);
      const v = (t: number) => {
        const l =
          lines.find((s) => t >= s[0][0] - 1e-3 && t < s[1][0] - 1e-3) ??
          lines[lines.length - 1]!;
        return along(l, t);
      };
      expect(near(lines[lines.length - 1]![1][0], T, 1e-2)).toBe(true);
      // 꺾이는 점의 시각과 속도가 모두 축에 적혀 있다
      for (const l of lines)
        for (const [t, y] of l) {
          if (Math.round(t) !== 0) expect(marks[0]).toContain(Math.round(t));
          if (Math.round(y) !== 0) expect(marks[1]).toContain(Math.round(y));
        }
      const N = 40;
      const sum = (a: number, b: number, f: (y: number) => number) => {
        let s = 0;
        for (let i = a * N; i < b * N; i += 1) s += f(v((i + 0.5) / N)) / N;
        return s;
      };
      const pos = (t: number) => sum(0, t, (y) => y);
      const flips = Array.from({ length: T - 1 }, (_, i) => i + 1).filter(
        (t) => v(t - 0.1) * v(t + 0.1) < 0,
      );
      const truth = (s: string): boolean => {
        const n = [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);
        const time = (k: number) => Number(grab(n[k]!, /^t=(\d+)$/)[0]);
        if (s.includes("원점에 있다")) return Math.abs(pos(time(0))) < 0.02;
        const last = latexValue(n[n.length - 1]!.replace(/^t=/, ""));
        if (s.includes("위치는")) return near(pos(time(0)), last, 0.02);
        if (s.includes("가속도는")) {
          const t = time(0);
          const a = (v(t + 0.4) - v(t - 0.4)) / 0.8;
          expect(near(a, (v(t + 0.8) - v(t - 0.8)) / 1.6, 0.02)).toBe(true);
          return near(a, last, 0.02);
        }
        if (s.includes("움직인 거리는"))
          return near(sum(time(0), time(1), Math.abs), last, 0.02);
        if (s.includes("번 바꾼다")) return flips.length === last;
        if (s.includes("가장 멀리")) {
          const t = Number(grab(s, /t=(\d+)\$일 때/)[0]);
          const all = Array.from({ length: T * 2 + 1 }, (_, i) =>
            Math.abs(pos(i / 2)),
          );
          return near(Math.abs(pos(t)), Math.max(...all), 0.02);
        }
        throw new Error(`모르는 보기: ${s}`);
      };
      const list = [...p.content.matchAll(/^([ㄱ-ㅁ])\. (.+)$/gm)];
      expect(list).toHaveLength(4);
      const ok = list.filter((m) => truth(m[2]!)).map((m) => m[1]);
      const five = [...p.content.matchAll(/^([①-⑤]) (.+)$/gm)];
      expect(five).toHaveLength(5);
      expect(
        five.filter((m) => m[2] === ok.join(", ")).map((m) => m[1]),
      ).toEqual([p.answer]);
    });
  });
});
