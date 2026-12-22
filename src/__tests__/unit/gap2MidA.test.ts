/** 중학 보강 2차 갈래 A — 발문과 그림에서 수를 다시 읽어 생성기와 다른 길로 푼다. */
import { describe, expect, it } from "vitest";

import { GAP2_MID_A } from "@/lib/middle/gap2/midA";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { mathSpans } from "../helpers/highPage";
import { latexHolds, latexValue, type Env } from "../helpers/latexValue";

const IDS = [
  "M1-005",
  "M1-018",
  "M1-023",
  "M1-024",
  "M1-031",
  "M1-033",
  "M1-038",
  "M1-039",
  "M1-047",
  "M1-051",
  "M1-052",
  "M1-054",
  "M2-004",
  "M2-015",
  "M2-026",
  "M2-031",
  "M2-034",
  "M2-050",
  "M2-053",
  "M2-059",
  "M2-069",
  "M2-077",
];

describeGapPages("midA", GAP2_MID_A, IDS);

const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const whole = (v: number) => near(v, Math.round(v));
const answerOf = (p: GapProblem) =>
  latexValue(p.answer.replace(/^\$|\$$/g, ""));
/** 정규식의 첫 묶음들을 돌려준다 — 발문의 꼴이 바뀌면 시험이 멈춘다. */
function read(text: string, re: RegExp): string[] {
  const m = re.exec(text);
  if (!m) throw new Error(`발문을 읽을 수 없다: ${re}\n${text}`);
  return m.slice(1);
}
/** 발문이 값을 묻는 식 — `$…$의 값을 구하시오`. */
const goalOf = (t: string) => read(t, /\$([^$]+)\$의 값을 구하시오/)[0]!;
const points = (t: string) =>
  [...t.matchAll(/(?:\\left)?\(([^()$]+?),\\,([^()$]+?)(?:\\right)?\)/g)].map(
    (m) => [m[1]!, m[2]!] as const,
  );
const coprime = (a: number, b: number) =>
  !range(2, Math.min(a, b)).some((d) => a % d === 0 && b % d === 0);
/** 일차방정식 한 줄을 두 점에서 재어 푼다. */
function root(eq: string, name: string, env: Env = {}): number {
  const [l, r] = eq.split("=") as [string, string];
  const gap = (v: number) =>
    latexValue(l, { ...env, [name]: v }) - latexValue(r, { ...env, [name]: v });
  const [g0, g1] = [gap(0), gap(1)];
  return -g0 / (g1 - g0);
}
/** `$…$의 해가 … 되도록 하는` 방정식에 자연수를 하나씩 넣어 본다. */
function scanConstant(
  p: GapProblem,
  name: string,
  good: (x: number) => boolean,
) {
  const eq = read(p.content, /일차방정식 \$([^$]+)\$의 해가/)[0]!;
  const hits = range(1, 400).filter((k) => {
    const x = root(eq, "x", { [name]: k });
    return whole(x) && good(Math.round(x));
  });
  expect(hits.length).toBeGreaterThanOrEqual(2);
  expect(hits.at(-1)).toBeLessThan(300);
  return sum(hits);
}

type V2 = {
  points: Record<string, [number, number]>;
  circles: Record<string, { center: string; radius: number }>;
  labels: Record<string, { text: string }>;
  dimensions: Record<string, { points: [string, string]; label: string }>;
  regions: Record<string, { boundary: { seg: [string, string] }[] }>;
};

const CHECK: Record<string, (p: GapProblem) => void> = {
  "M1-005": (p) => {
    const ps = points(p.content).map(
      ([x, y]) => [Number(x), Number(y)] as const,
    );
    expect(ps).toHaveLength(4);
    const cross = ps.map(([x, y], i) => {
      const [u, v] = ps[(i + 1) % 4]!;
      return x * v - u * y;
    });
    const turns = ps.map(([x, y], i) => {
      const [a, b] = ps[(i + 1) % 4]!;
      const [c, d] = ps[(i + 2) % 4]!;
      return Math.sign((a - x) * (d - b) - (b - y) * (c - a));
    });
    expect(new Set(turns).size, "볼록하지 않다").toBe(1);
    expect(turns[0]).not.toBe(0);
    expect(answerOf(p)).toBeCloseTo(Math.abs(sum(cross)) / 2, 9);
  },
  "M1-018": (p) => {
    const xs = mathSpans(p.content.split("중에서")[0]!).map((t) =>
      latexValue(t),
    );
    const n = p.content.startsWith("네") ? 4 : 5;
    expect(xs).toHaveLength(n);
    expect(new Set(xs).size).toBe(n);
    const all: number[] = [];
    for (let i = 0; i < n; i += 1)
      for (let j = i + 1; j < n; j += 1)
        for (let k = j + 1; k < n; k += 1) all.push(xs[i]! * xs[j]! * xs[k]!);
    const env = { a: Math.max(...all), b: Math.min(...all) };
    expect(answerOf(p)).toBeCloseTo(latexValue(goalOf(p.content), env), 7);
  },
  "M1-023": (p) => {
    const tex = read(p.content, /다항식 \$([^$]+)\$에서/)[0]!;
    // 세제곱까지의 계수를 차분으로 되찾는다.
    const f = (x: number) => latexValue(tex, { x });
    const [m2, m1, z, p1, p2] = [-2, -1, 0, 1, 2].map(f) as number[] as [
      number,
      number,
      number,
      number,
      number,
    ];
    const c3 = (p2 - 2 * p1 + 2 * m1 - m2) / 12;
    const c2 = (p1 - 2 * z + m1) / 2;
    const c1 = (p1 - m1) / 2 - c3;
    const coef = [z, c1, c2, c3];
    const value = (name: string) => {
      if (name.includes("차수")) return near(c3, 0) ? 2 : 3;
      if (name.includes("개수")) return coef.filter((c) => !near(c, 0)).length;
      if (name.includes("상수항")) return z;
      const deg = /\^\{(\d)\}/.exec(name)?.[1] ?? "1";
      return coef[Number(deg)]!;
    };
    const asked = [
      ...p.content
        .split("에서 ")[1]!
        .matchAll(
          /(다항식의 차수|항의 개수|상수항|\$x(?:\^\{\d\})?\$의 계수)[을를] \$([abc])\$/g,
        ),
    ];
    expect(asked).toHaveLength(3);
    const env = Object.fromEntries(asked.map((m) => [m[2]!, value(m[1]!)]));
    expect(answerOf(p)).toBeCloseTo(latexValue(goalOf(p.content), env), 7);
  },
  "M1-024": (p) => {
    const [n, u, v] = read(
      p.content,
      /^\$(\d+)\$[을를] 소인수분해하면 \$(\d)\^\{a\}\\times (\d)\^\{b\}\\times c\$/,
    ).map(Number) as [number, number, number];
    const hits: number[] = [];
    for (const a of range(1, 12))
      for (const b of range(1, 8)) {
        const c = n / (u ** a * v ** b);
        if (!Number.isInteger(c) || c < 2 || c === u || c === v) continue;
        if (range(2, c - 1).some((d) => c % d === 0)) continue;
        hits.push(latexValue(goalOf(p.content), { a, b, c }));
      }
    expect(hits).toHaveLength(1);
    expect(answerOf(p)).toBe(hits[0]);
  },
  "M1-031": (p) => {
    const [[x, y]] = points(p.content) as [readonly [string, string]];
    const a = latexValue(x) * latexValue(y);
    expect(whole(a)).toBe(true);
    const k = Math.round(a);
    const hits = range(-200, 200).filter((v) => v !== 0 && k % v === 0);
    expect(answerOf(p)).toBe(hits.length);
  },
  "M1-033": (p) => expect(answerOf(p)).toBe(scanConstant(p, "a", (x) => x < 0)),
  "M1-051": (p) => expect(answerOf(p)).toBe(scanConstant(p, "k", (x) => x > 0)),
  "M1-052": (p) => expect(answerOf(p)).toBe(scanConstant(p, "a", (x) => x > 0)),
  "M1-038": (p) => {
    const spec = p.figureSpec as V2;
    const rings = Object.values(spec.circles).map(({ center }) => ({
      at: spec.points[center]!,
      text: spec.labels[center]!.text.replace(/\$/g, ""),
    }));
    // 좌표만으로 «한 변의 세 동그라미»를 찾는다 — 가운데가 두 끝의 중점이고 사이에 다른 것이 없다.
    const edges: string[][] = [];
    for (const a of rings)
      for (const b of rings)
        for (const c of rings) {
          if (rings.indexOf(a) >= rings.indexOf(c)) continue;
          if (a === b || b === c) continue;
          const mid = [0, 1].every((k) =>
            near(b.at[k]!, (a.at[k]! + c.at[k]!) / 2),
          );
          if (mid) edges.push([a.text, b.text, c.text]);
        }
    const sides = p.content.includes("삼각형") ? 3 : 4;
    expect(rings).toHaveLength(sides * 2);
    expect(edges).toHaveLength(sides);
    const isName = (t: string) => /^[abc]$/.test(t);
    const full = edges.filter((e) => !e.some(isName));
    expect(full).toHaveLength(1);
    const P = full[0]!.reduce((s, t) => s * latexValue(t), 1);
    const env: Env = {};
    for (let round = 0; round < 4; round += 1)
      for (const e of edges) {
        const open = e.filter((t) => isName(t) && !(t in env));
        if (open.length !== 1) continue;
        const rest = e
          .filter((t) => t !== open[0])
          .reduce((s, t) => s * latexValue(t, env), 1);
        env[open[0]!] = P / rest;
      }
    for (const e of edges)
      expect(e.reduce((s, t) => s * latexValue(t, env), 1)).toBeCloseTo(P, 7);
    // 그림의 문자가 모두 물음에 쓰인다.
    const goal = goalOf(p.content);
    expect(Object.keys(env).every((k) => goal.includes(k))).toBe(true);
    expect(answerOf(p)).toBeCloseTo(latexValue(goal, env), 7);
  },
  "M1-039": (p) => {
    const [e1, e2] = read(
      p.content,
      /일차방정식 \$([^$]+)\$, \$([^$]+)\$의 해가/,
    ) as [string, string];
    expect(e1).toContain("\\dfrac");
    expect(e2).toMatch(/\d\.\d/);
    const x = root(e1, "x");
    expect(whole(x)).toBe(true);
    expect(answerOf(p)).toBeCloseTo(root(e2, "a", { x }), 7);
  },
  "M1-047": (p) => {
    const [p1, p2] = points(p.content) as [
      readonly [string, string],
      readonly [string, string],
    ];
    const a = Number(p1[0]) * Number(p1[1]);
    const known = Number(p2.find((t) => t !== "b"));
    expect(answerOf(p)).toBeCloseTo(
      latexValue(goalOf(p.content), { a, b: a / known }),
      9,
    );
  },
  "M1-054": (p) => {
    const dims = [...p.content.matchAll(/\$(\d+)\\,\\mathrm\{cm\}\$/g)].map(
      (m) => Number(m[1]),
    );
    expect(dims).toHaveLength(3);
    let edge = 1;
    while (dims.some((d) => edge % d !== 0)) edge += 1;
    expect(answerOf(p)).toBe(edge ** 3 / dims.reduce((s, d) => s * d, 1));
  },
  "M2-004": (p) => {
    const [f, s] = read(
      p.content,
      /일차함수 \$y=([^$]+)\$의 그래프를 \$y\$축의 방향으로 \$(-?\d+)\$만큼/,
    ) as [string, string];
    const [[px, py]] = points(p.content) as [readonly [string, string]];
    const g = (x: number) => latexValue(f, { x }) + Number(s);
    const k = answerOf(p);
    const [x, y] = [px, py].map((t) => (t === "k" ? k : Number(t))) as [
      number,
      number,
    ];
    expect(g(x)).toBeCloseTo(y, 9);
    expect([px, py].filter((t) => t === "k")).toHaveLength(1);
  },
  "M2-015": (p) => {
    const tex = p.content.split("\n")[1]!.replace(/\$/g, "");
    const [left, right] = tex.split("=") as [string, string | undefined];
    const v = latexValue(left);
    if (!right) {
      expect(v / answerOf(p)).toBeCloseTo(1, 9);
      return;
    }
    const hits: number[] = [];
    for (const a of range(1, 14))
      for (const b of range(1, 14))
        if (Math.abs(latexValue(right, { a, b }) / v - 1) < 1e-9)
          hits.push(a + b);
    expect(hits).toEqual([answerOf(p)]);
  },
  "M2-026": (p) => {
    const D = Number(read(p.content, /\\dfrac\{a\}\{(\d+)\}/)[0]);
    const m = Number(read(p.content, /\\dfrac\{(\d+)\}\{b\}/)[0]);
    const [lo, hi] = read(
      p.content,
      /\$(\d+)\$보다 크고 \$(\d+)\$보다 작은/,
    ).map(Number) as [number, number];
    // 유한소수인지는 10 의 거듭제곱을 곱해 정수가 되는지로 본다.
    const finite = range(lo + 1, hi - 1).filter((a) => (a * 10 ** 8) % D === 0);
    expect(finite).toHaveLength(1);
    const a = finite[0]!;
    const b = (D * m) / a;
    expect(Number.isInteger(b) && coprime(m, b)).toBe(true);
    expect(answerOf(p)).toBe(latexValue(goalOf(p.content), { a, b }));
  },
  "M2-031": (p) => {
    const digits = mathSpans(read(p.content, /숫자 (.+?)[이가] 각각/)[0]!).map(
      Number,
    );
    const n = Number(read(p.content, /적힌 \$(\d)\$장의/)[0]);
    expect(digits).toHaveLength(n);
    expect(digits).toContain(0);
    const cond = read(p.content, /그 수가 (.+?)일 확률/)[0]!;
    const k = Number(/\$(\d+)\$/.exec(cond)?.[1] ?? 0);
    const ok = (v: number) =>
      cond.includes("배수")
        ? v % k === 0
        : cond === "홀수"
          ? v % 2 === 1
          : cond === "짝수"
            ? v % 2 === 0
            : cond.includes("이상")
              ? v >= k
              : cond.includes("이하")
                ? v <= k
                : Number.NaN > 0;
    const made = range(10, 98).filter((v) => {
      const [t, u] = [Math.floor(v / 10), v % 10];
      return t !== u && digits.includes(t) && digits.includes(u);
    });
    expect(answerOf(p)).toBeCloseTo(made.filter(ok).length / made.length, 9);
  },
  "M2-034": (p) => {
    const tex = p.content.split("\n")[1]!.replace(/\$/g, "");
    expect(tex.endsWith("+\\cdots")).toBe(true);
    const terms = tex.replace("+\\cdots", "").split("+");
    const c = terms[0]!.includes("dfrac") ? 0 : Number(terms.shift());
    const tops = terms.map((t) => Number(read(t, /\{(\d+)\}/)[0]));
    // 지면의 항들이 «2^{k-1}·5^k» 규칙을 따르는지 보고, 같은 규칙으로 30항까지 더한다.
    terms.forEach((t, i) =>
      expect(latexValue(t)).toBeCloseTo(tops[i]! / (2 ** i * 5 ** (i + 1)), 14),
    );
    const two = tops[0] === tops[1] ? 1 : 2;
    tops.forEach((d, i) => expect(d).toBe(tops[i % two]));
    expect(tops.length).toBeGreaterThanOrEqual(2 * two);
    const S =
      c +
      sum(range(0, 30).map((i) => tops[i % two]! / (2 ** i * 5 ** (i + 1))));
    let n = 1;
    while (Math.abs(S * n - Math.round(S * n)) > 1e-9) n += 1;
    const m = Math.round(S * n);
    expect(n).toBeGreaterThan(1);
    expect(answerOf(p)).toBe(latexValue(goalOf(p.content), { m, n }));
  },
  "M2-050": (p) => {
    const t = p.content;
    const signed = (v: string, w: string) =>
      Number(v) * (/^(크|크고)/.test(w) ? 1 : -1);
    const total = /각 자리의 숫자의 합은 \$(\d+)\$/.exec(t);
    const rel =
      /(일|십)의 자리의 숫자는 [일십]의 자리의 숫자의 \$(\d)\$배(?:이고|보다 \$(\d+)\$만큼 (크고|작고))/.exec(
        t,
      );
    const [, k, c, w] =
      /처음 수(?:의 \$(\d)\$배)?보다 \$(\d+)\$만큼 (크|작)다/.exec(t)!;
    const hits = range(10, 99).filter((v) => {
      const [x, y] = [Math.floor(v / 10), v % 10];
      const first = total
        ? x + y === Number(total[1])
        : (rel![1] === "일" ? y : x) ===
          Number(rel![2]) * (rel![1] === "일" ? x : y) +
            (rel![3] ? signed(rel![3], rel![4]!) : 0);
      return first && 10 * y + x === Number(k ?? 1) * v + signed(c!, w!);
    });
    expect(hits).toHaveLength(1);
    const v = hits[0]!;
    expect(answerOf(p)).toBe(
      t.includes("숫자의 합을 구하시오") ? Math.floor(v / 10) + (v % 10) : v,
    );
  },
  "M2-053": (p) => {
    const [e1, e2] = read(
      p.content,
      /\\begin\{cases\}(.+?)\\\\(.+?)\\end\{cases\}/,
    ) as [string, string];
    const [u, v] = read(p.content, /해가 \$x=(-?\d+)\$, \$y=(-?\d+)\$/).map(
      Number,
    ) as [number, number];
    // 문자의 자리를 바꾼 식에 잘못 푼 해를 넣어 맞는 정수 (a, b) 를 모두 찾는다.
    const pairs = range(-12, 12).flatMap((a) =>
      range(-12, 12)
        .filter((b) =>
          [e1, e2].every((e) => latexHolds(e, { a: b, b: a, x: u, y: v })),
        )
        .map((b) => [a, b] as const),
    );
    expect(pairs).toHaveLength(1);
    const [a, b] = pairs[0]!;
    const solves = (t: string) => {
      const [[x, y]] = points(t) as [readonly [string, string]];
      return [e1, e2].every((e) =>
        latexHolds(e, { a, b, x: Number(x), y: Number(y) }),
      );
    };
    expect(solves(p.answer)).toBe(true);
    expect(p.distractors!.some(solves)).toBe(false);
    // 바꾸어 푼 해가 오답에 든다.
    expect(p.distractors).toContain(`$(${u},\\,${v})$`);
  },
  "M2-059": (p) => {
    const names = read(p.content, /\$([A-H]{4,8})\$의 꼭짓점/)[0]!;
    const goal = read(p.content, /꼭짓점 \$([A-H])\$에 놓일 확률/)[0]!;
    const word = read(p.content, /인 (정.)각형/)[0]!;
    expect("사오육칠팔".indexOf(word[1]!) + 4).toBe(names.length);
    const f = p.content.includes("정팔면체") ? 8 : 6;
    let hit = 0;
    for (const i of range(1, f))
      for (const j of range(1, f)) {
        let at = 0;
        for (let step = 0; step < i + j; step += 1)
          at = at === names.length - 1 ? 0 : at + 1;
        if (names[at] === goal) hit += 1;
      }
    expect(answerOf(p)).toBeCloseTo(hit / f ** 2, 12);
  },
  "M2-069": (p) => {
    const [a, i, b, j] = read(
      p.content,
      /^\$(\d+)\^\{(\d+)\}\\times (\d+)\^\{(\d+)\}\$/,
    ).map(BigInt) as [bigint, bigint, bigint, bigint];
    expect(answerOf(p)).toBe(String(a ** i * b ** j).length);
  },
  "M2-077": (p) => {
    const t = p.content;
    const [h, w, v] = [
      ...t.matchAll(/\$(?:[^$=]*=)?(\d+)\\,\\mathrm\{cm\}\$/g),
    ].map((m) => Number(m[1])) as [number, number, number];
    const area = Number(
      read(t, /넓이가 \$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$가 되는/)[0],
    );
    expect(w, "가로와 세로가 같다").not.toBe(h);
    const name = read(t, /사다리꼴 \$([A-DP]{4})\$/)[0]!;
    const at: Record<string, readonly [number, number]> = {
      A: [0, h],
      B: [0, 0],
      C: [w, 0],
      D: [w, h],
    };
    const size = (sec: number) => {
      const ps = [...name].map((c) =>
        c === "P" ? ([v * sec, 0] as const) : at[c]!,
      );
      return (
        Math.abs(
          sum(
            ps.map(([x, y], i) => {
              const [a, b] = ps[(i + 1) % 4]!;
              return x * b - a * y;
            }),
          ),
        ) / 2
      );
    };
    const times = range(0, Math.floor((w / v) * 4))
      .map((q) => q / 4)
      .filter((sec) => sec * v <= w && near(size(sec), area));
    const sec = Number(read(p.answer, /^\$(\d+)\$초 후$/)[0]);
    expect(times).toEqual([sec]);
    // 그림: 길이의 비가 값과 맞고, 글자가 발문과 같고, 칠한 곳이 묻는 사다리꼴이고, P 의 자리는 답이 아니다.
    const spec = p.figureSpec as V2;
    const P = spec.points;
    expect(P.B![1] / P.C![0]).toBeCloseTo(h / w, 2);
    expect(spec.dimensions.ab!.label).toBe(`${h} cm`);
    expect(spec.dimensions.ad!.label).toBe(`${w} cm`);
    const shaded = spec.regions.body!.boundary.map((b) => b.seg[0]);
    expect([...shaded].sort().join("")).toBe([...name].sort().join(""));
    expect(Math.abs(P.P![0] / P.C![0] - (v * sec) / w)).toBeGreaterThan(0.05);
  },
};

/** 해설의 마지막 결론이 정답과 같다(숫자 답). */
const lastValue = (p: GapProblem) =>
  p.solution
    .split("\n")
    .at(-1)!
    .includes(p.answer.replace(/^\$|\$$/g, ""));

describe("midA — 발문에서 다시 푼 답", () => {
  it.each(GAP2_MID_A.map((e) => [e.rpmType, e] as const))("%s", (id, e) => {
    const check = CHECK[id]!;
    for (let i = 0; i < 80; i += 1) {
      const seed = i * 13 + 1;
      const p = makeGap(e, seed);
      try {
        check(p);
        expect(lastValue(p), "해설의 끝이 답과 다르다").toBe(true);
        expect(p.solution.split("\n").length).toBeGreaterThanOrEqual(3);
        expect(answerOfSafe(p), "답이 0 이다").not.toBe(0);
        // 해설에 적힌 수만의 등식은 모두 참이다.
        for (const eq of numericEquations(p.solution))
          expect(latexHolds(eq), eq).toBe(true);
      } catch (err) {
        throw new Error(
          `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}\n${p.solution}\n${String(err)}`,
        );
      }
    }
  });
});

describe("midA — 폭과 표기", () => {
  it.each(["M1-031", "M1-051", "M2-053", "M2-077"])(
    "%s — 같은 문항 · 같은 답으로 몰리지 않는다",
    (id) => {
      const e = GAP2_MID_A.find((x) => x.rpmType === id)!;
      const made = range(1, 120).map((i) => makeGap(e, i * 104729 + 20261));
      const answers = new Map<string, number>();
      for (const p of made)
        answers.set(p.answer, (answers.get(p.answer) ?? 0) + 1);
      expect(
        new Set(made.map((p) => p.content)).size,
        "서로 다른 문항",
      ).toBeGreaterThanOrEqual(96);
      expect(answers.size, "답의 가짓수").toBeGreaterThanOrEqual(8);
      expect(Math.max(...answers.values()), "가장 잦은 답").toBeLessThanOrEqual(
        30,
      );
    },
  );

  it("점과 도형의 이름은 기울임꼴 그대로 쓴다", () => {
    for (const e of GAP2_MID_A)
      for (const seed of range(1, 20)) {
        const p = makeGap(e, seed);
        expect(p.content + p.solution).not.toMatch(/\\mathrm\{[A-Z]/);
      }
  });
});

const answerOfSafe = (p: GapProblem) =>
  p.distractors || p.answer.includes("초") ? null : answerOf(p);

/** 문자가 없는 등식 — `=` 가 여럿이면 이웃한 변끼리 견준다. */
function numericEquations(text: string): string[] {
  return mathSpans(text)
    .filter((t) => !/cdots|cases|overline|mathrm/.test(t))
    .flatMap((t) => {
      const sides = t.split("=");
      return sides.slice(1).map((r, i) => [sides[i]!, r] as const);
    })
    .filter((pair) =>
      pair.every(
        (s) =>
          !/[<>,]/.test(s) &&
          !/[a-z]/.test(s.replace(/\\(?:dfrac|times|div|left|right|dot)/g, "")),
      ),
    )
    .map(([l, r]) => `${l}=${r}`);
}
