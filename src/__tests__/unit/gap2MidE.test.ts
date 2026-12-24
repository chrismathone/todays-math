/**
 * 중학 보강 `midE`(2026-12-24) — 발문 · 보기 · 그림의 글자만 읽어 따로 푼다.
 * 사각형의 조건은 이 파일이 좌표로 사각형을 세워 판정하고, 정수 문항은 전수로 센다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_MID_E } from "@/lib/middle/gap2/midE";
import { generateMiddleProblem } from "@/lib/middle/generate";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261224.json";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

describeGapPages("midE", GAP2_MID_E, [
  "M2-101",
  "M3-101",
  "M3-102",
  "M3-103",
  "M3-104",
]);

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 37 + 1);
const problems = (id: string): GapProblem[] => {
  const entry = GAP2_MID_E.find((e) => e.rpmType === id);
  if (!entry) throw new Error(`유형이 없다: ${id}`);
  return [
    ...SEEDS.map((s) => makeGap(entry, s)),
    // 은행에 싣는 씨앗(`middle-load-plan-20261224.json`)의 문항도 같은 검산을 지난다.
    ...Array.from({ length: 40 }, (_, variant) =>
      generateMiddleProblem(entry.key, plan.seedBase, variant),
    ),
  ];
};
const MARKS = ["①", "②", "③", "④", "⑤"];
const options = (p: GapProblem) =>
  MARKS.map((m) => {
    const line = p.content.split("\n").find((l) => l.startsWith(m));
    if (!line) throw new Error(`보기가 없다: ${m}`);
    return line.slice(1).trim();
  });
const bare = (t: string) => t.replace(/\$/g, "");
const near = (a: number, b: number, why: string) =>
  expect(Math.abs(a - b), `${why}: ${a} ≠ ${b}`).toBeLessThan(1e-9);
/** 참인 보기가 하나(또는 거짓인 보기가 하나)뿐이고 그것이 정답이다. */
function onlyOne(p: GapProblem, truths: readonly boolean[]) {
  const want = !p.content.includes("옳지 않은");
  const hits = truths.flatMap((t, i) => (t === want ? [MARKS[i]] : []));
  expect(hits, p.content).toEqual([p.answer]);
}

// ── 사각형: 좌표로 세운 표본에서 «조건을 만족하는 것은 모두 그 사각형인가»를 본다 ──

type P = readonly [number, number];
type Quad = readonly [P, P, P, P];
const EPS = 1e-6;
const v = (a: P, b: P): P => [b[0] - a[0], b[1] - a[1]];
const cross = (a: P, b: P) => a[0] * b[1] - a[1] * b[0];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
const len = (a: P, b: P) => Math.hypot(...v(a, b));
const eq = (a: number, b: number) => Math.abs(a - b) < EPS;
const angle = (q: Quad, i: number) => {
  const [a, b] = [v(q[i]!, q[(i + 1) % 4]!), v(q[i]!, q[(i + 3) % 4]!)];
  return Math.atan2(Math.abs(cross(a, b)), dot(a, b));
};
const sides = (q: Quad) => q.map((p, i) => len(p, q[(i + 1) % 4]!));
const parallel = (q: Quad, i: number) =>
  Math.abs(cross(v(q[i]!, q[i + 1]!), v(q[(i + 2) % 4]!, q[(i + 3) % 4]!))) <
  EPS;
const IS: Record<string, (q: Quad) => boolean> = {
  사각형: () => true,
  사다리꼴: (q) => parallel(q, 0) || parallel(q, 1),
  평행사변형: (q) => parallel(q, 0) && parallel(q, 1),
  직사각형: (q) =>
    IS.평행사변형!(q) &&
    [0, 1, 2, 3].every((i) => eq(angle(q, i), Math.PI / 2)),
  마름모: (q) => {
    const s = sides(q);
    return s.every((x) => eq(x, s[0]!));
  },
  정사각형: (q) => IS.직사각형!(q) && IS.마름모!(q),
};
const HOLDS: Record<string, (q: Quad) => boolean> = {
  "한 쌍의 대변이 평행하다.": (q) => parallel(q, 0) || parallel(q, 1),
  "다른 한 쌍의 대변도 평행하다.": (q) => parallel(q, 0) && parallel(q, 1),
  "한 쌍의 대변의 길이가 같다.": (q) => {
    const s = sides(q);
    return eq(s[0]!, s[2]!) || eq(s[1]!, s[3]!);
  },
  "두 쌍의 대변의 길이가 각각 같다.": (q) => {
    const s = sides(q);
    return eq(s[0]!, s[2]!) && eq(s[1]!, s[3]!);
  },
  "두 쌍의 대각의 크기가 각각 같다.": (q) =>
    eq(angle(q, 0), angle(q, 2)) && eq(angle(q, 1), angle(q, 3)),
  "한 내각의 크기가 $90^\\circ$이다.": (q) =>
    [0, 1, 2, 3].some((i) => eq(angle(q, i), Math.PI / 2)),
  "이웃하는 두 내각의 크기가 같다.": (q) =>
    [0, 1, 2, 3].some((i) => eq(angle(q, i), angle(q, (i + 1) % 4))),
  "이웃하는 두 변의 길이가 같다.": (q) => {
    const s = sides(q);
    return s.some((x, i) => eq(x, s[(i + 1) % 4]!));
  },
  "두 대각선의 길이가 같다.": (q) => eq(len(q[0], q[2]), len(q[1], q[3])),
  "두 대각선이 서로 수직이다.": (q) =>
    Math.abs(dot(v(q[0], q[2]), v(q[1], q[3]))) < EPS,
  "두 대각선이 서로 다른 것을 이등분한다.": (q) =>
    eq(q[0][0] + q[2][0], q[1][0] + q[3][0]) &&
    eq(q[0][1] + q[2][1], q[1][1] + q[3][1]),
  "밑변의 양 끝 각의 크기가 같다.": (q) =>
    (parallel(q, 0) && eq(angle(q, 0), angle(q, 1))) ||
    (parallel(q, 1) && eq(angle(q, 1), angle(q, 2))),
};
/** 볼록사각형 표본 — 작은 격자점 전부. 마름모 · 직사각형 · 등변사다리꼴 · 연꼴이 다 들어 있다. */
const SAMPLES: Quad[] = (() => {
  const out: Quad[] = [];
  const grid: P[] = [];
  for (let x = -5; x <= 5; x += 1)
    for (let y = -5; y <= 5; y += 1) grid.push([x, y]);
  const A: P = [0, 0];
  for (const B of grid.filter((p) => p[1] === 0 && p[0] > 0))
    for (const C of grid)
      for (const D of grid) {
        const q: Quad = [A, B, C, D];
        if (
          [0, 1, 2, 3].every(
            (i) =>
              cross(
                v(q[i]!, q[(i + 1) % 4]!),
                v(q[(i + 1) % 4]!, q[(i + 2) % 4]!),
              ) > EPS,
          )
        )
          out.push(q);
      }
  return out;
})();

type Graph = {
  segments: { from: P; to: P }[];
  labels: { at: P; text: string; dx?: number; dy?: number }[];
};
/** 그림의 화살표마다 가장 가까운 이름 둘과 기호를 읽는다. */
function readArrows(p: GapProblem) {
  const g = p.figureSpec as Graph;
  const names = g.labels.filter((l) => l.text in IS);
  const marks = g.labels.filter((l) => /^[㉠-㉥]$/.test(l.text));
  expect(marks).toHaveLength(g.segments.length);
  const closest = <T>(xs: readonly T[], d: (x: T) => number) =>
    xs.reduce((a, b) => (d(b) < d(a) ? b : a));
  return new Map(
    marks.map((m) => {
      const s = closest(g.segments, (x) =>
        len([(x.from[0] + x.to[0]) / 2, (x.from[1] + x.to[1]) / 2], m.at),
      );
      const [from, to] = [s.from, s.to].map(
        (e) => closest(names, (l) => len(l.at, e)).text,
      );
      return [m.text, [from!, to!]] as const;
    }),
  );
}

describe("midE — 값", () => {
  it("M2-101 · 그림의 화살표와 조건을 표본 사각형으로 판정한다", () => {
    const memo = new Map<string, boolean>();
    for (const p of problems("M2-101")) {
      const arrows = readArrows(p);
      const truths = options(p).map((o) => {
        const m = /^([㉠-㉥]): (.+)$/.exec(o);
        if (!m) throw new Error(o);
        const [from, to] = arrows.get(m[1]!)!;
        const key = `${from}|${to}|${m[2]}`;
        if (!memo.has(key)) {
          const holds = HOLDS[m[2]!];
          if (!holds) throw new Error(`모르는 조건: ${m[2]}`);
          const met = SAMPLES.filter((q) => IS[from!]!(q) && holds(q));
          expect(met.length, key).toBeGreaterThan(0);
          memo.set(
            key,
            met.every((q) => IS[to!]!(q)),
          );
        }
        return memo.get(key)!;
      });
      onlyOne(p, truths);
    }
    expect(memo.size).toBeGreaterThan(25);
  });

  it("M3-101 · 비에서 각을 구해 값을 다시 셈한다", () => {
    for (const p of problems("M3-101")) {
      const ratio = /비가 \$([\d:]+)\$/
        .exec(p.content)![1]!
        .split(":")
        .map(Number);
      const sizes = ratio
        .map((r) => (180 * r) / ratio.reduce((a, b) => a + b))
        .sort((a, b) => a - b);
      const second = p.content.includes("두 번째로 작은 각");
      if (second) expect(sizes[1]).toBeGreaterThan(sizes[0]!);
      const A = sizes[second ? 1 : 0]!;
      const expr = /라 할 때, \$(.+?)\$의 값/
        .exec(p.content)![1]!
        .replace(/ A/g, ` ${A}^\\circ`);
      const parts = expr.split("\\div ");
      const val = parts
        .slice(1)
        .reduce((x, d) => x / latexValue(d), latexValue(parts[0]!));
      near(latexValue(bare(p.answer)), val, p.content);
      for (const d of p.distractors ?? [])
        expect(Math.abs(latexValue(bare(d)) - val)).toBeGreaterThan(1e-6);
    }
  });

  it("M3-102 · 정수 a, b 를 전부 넣어 본다", () => {
    const kinds = new Set<string>();
    for (const p of problems("M3-102")) {
      const [, body, lead] =
        /\$([^$]*x\^\{2\}[^$]*)\$[이가] \$\((\d?)x\+a\)\(x\+b\)\$/.exec(
          p.content,
        )!;
      const L = Number(lead || 1);
      const at = (x: number, k: number) => latexValue(body!, { x, k });
      const possible = new Set<number>();
      // (Lx+a)(x+b) 의 k 는 x 의 계수 또는 상수항 자리에 있다.
      const inConst = Math.abs(at(0, 1) - at(0, 0)) > 0;
      const c0 = at(0, 0);
      const mid = (at(1, 0) - at(-1, 0)) / 2;
      for (let a = -400; a <= 400; a += 1)
        for (let b = -400; b <= 400; b += 1) {
          if (inConst ? a + L * b === mid : a * b === c0)
            possible.add(inConst ? a * b : a + L * b);
        }
      if (p.content.includes("가장 큰 수")) {
        kinds.add(inConst ? "상수항" : "계수");
        expect(Number(bare(p.answer)), p.content).toBe(Math.max(...possible));
      } else if (p.content.includes("개수")) {
        kinds.add("개수");
        expect(Number(bare(p.answer)), p.content).toBe(possible.size);
      } else {
        kinds.add(L > 1 ? "첫 계수" : "될 수 없는 수");
        const bad = options(p).flatMap((o, i) =>
          possible.has(Number(bare(o))) ? [] : [MARKS[i]],
        );
        expect(bad, p.content).toEqual([p.answer]);
      }
    }
    expect(kinds.size).toBe(5);
  }, 60_000);

  it("M3-103 · 보기의 값을 삼각비의 어림값과, 그림의 글자를 좌표와 견준다", () => {
    for (const p of problems("M3-103")) {
      onlyOne(
        p,
        options(p).map((o) => {
          const [, f, d, n] =
            /^\$\\(sin|cos|tan) (\d+)\^\\circ=([\d.]+)\$$/.exec(o)!;
          const real = Math[f as "sin" | "cos" | "tan"](
            (Number(d) * Math.PI) / 180,
          );
          return Math.abs(real - Number(n)) < 0.00501;
        }),
      );
      const g = p.figureSpec as Graph;
      for (const l of g.labels.filter((x) => /^[\d.]+$/.test(x.text)))
        expect(
          Math.abs(Math.max(...l.at) - Number(l.text)),
          l.text,
        ).toBeLessThan(0.00501);
    }
  });

  it("M3-104 · a, b 에 제곱근의 값을 넣어 견준다", () => {
    for (const p of problems("M3-104")) {
      const [, A, B] = /\\sqrt\{([\d.]+)\}=a\$, \$\\sqrt\{([\d.]+)\}=b/.exec(
        p.content,
      )!;
      const env = { a: Math.sqrt(Number(A)), b: Math.sqrt(Number(B)) };
      const target = latexValue(/일 때, \$([^$=]+)/.exec(p.content)![1]!);
      if (p.content.includes("xy")) {
        // 해설의 x, y 를 넣어 본다.
        const [, x, y] = /\$x=(.+?)\$, \$y=(.+?)\$/.exec(p.solution)!;
        near(
          latexValue(x!) * env.a + latexValue(y!) * env.b,
          target,
          p.content,
        );
        near(
          latexValue(bare(p.answer)),
          latexValue(x!) * latexValue(y!),
          p.content,
        );
        continue;
      }
      near(latexValue(bare(p.answer), env), target, p.content);
      for (const d of p.distractors ?? [])
        expect(Math.abs(latexValue(bare(d), env) - target)).toBeGreaterThan(
          1e-6,
        );
    }
  });
});
