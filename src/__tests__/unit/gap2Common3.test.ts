/**
 * 고등 보강 2차 공통수학 셋째 묶음 19유형의 값 검산.
 *
 * 발문 글자(그림 유형은 `figureSpec` 의 좌표와 글자)에서 수를 다시 읽어 생성기와 다른 길로 답을 낸다 —
 * 최대·최소는 격자 탐색, 판별식은 그래프의 최솟값, 직선은 점을 찍어 거리로, 정수해는 하나씩 대입.
 */
import { describe, expect, it } from "vitest";

import { GAP2_COMMON_3 } from "@/lib/high/gap2/common3";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

const IDS = [
  "H1-028",
  "H1-043",
  "H1-044",
  "H1-070",
  "H1-078",
  "H1-088",
  "H1-050",
  "H1-053",
  "H1-063",
  "H1-064",
  "H1-069",
  "H1-002",
  "H1-054",
  "H1-005",
  "H1-031",
  "H1-057",
  "H1-058",
  "H1-009",
  "H1-038",
];

describeGapPages("common3", GAP2_COMMON_3, IDS);

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 2);
type Pt = [number, number];

function each(id: string, check: (p: GapProblem, where: string) => void) {
  const entry = GAP2_COMMON_3.find((x) => x.rpmType === id);
  if (!entry) throw new Error(`없는 유형 ${id}`);
  for (const seed of SEEDS) {
    const p = makeGap(entry, seed);
    check(p, `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`);
  }
}

const bare = (t: string) => t.trim().slice(1, -1);
const val = (t: string) => latexValue(bare(t));
function find(re: RegExp, s: string): string[] {
  const m = re.exec(s);
  if (!m) throw new Error(`발문에서 못 읽었다: ${re}\n${s}`);
  return m.slice(1).map((x) => x ?? "");
}
const nums = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);
/** 발문의 `$A(1, 2)$` 들 — 이름으로 찾는다. */
function pt(content: string, name: string): Pt {
  const [x, y] = find(
    new RegExp(`\\$${name}\\((-?\\d+), (-?\\d+)\\)\\$`),
    content,
  );
  return [Number(x), Number(y)];
}
const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
/** 정답이 수일 때. */
const same = (p: GapProblem, want: number, where: string) =>
  expect(val(p.answer), where).toBeCloseTo(want, 6);
/** 정답만 `ok` 이고 오답 넷은 모두 아니다. */
function onlyAnswer(
  p: GapProblem,
  ok: (body: string) => boolean,
  where: string,
) {
  expect(ok(bare(p.answer)), where).toBe(true);
  expect(p.distractors, where).toHaveLength(4);
  for (const d of p.distractors ?? [])
    expect(ok(bare(d)), `${where}\n오답 ${d}`).toBe(false);
}
/** `ax+by+c=0` 의 좌변 값 */
const on = (line: string, [x, y]: readonly number[]) =>
  latexValue(line.replace(/=0$/, ""), { x: x!, y: y! });
/** 직선 위의 두 점 — 좌변이 일차식이라는 것만 쓴다. */
function twoPoints(line: string): [Pt, Pt] {
  const at = (x: number): Pt => {
    const [f0, f1] = [on(line, [x, 0]), on(line, [x, 1])];
    return [x, -f0 / (f1 - f0)];
  };
  return [at(0), at(1)];
}
const slopeOf = (line: string) => {
  const [a, b] = twoPoints(line);
  return b[1] - a[1];
};
/** 두 직선의 교점 — 크래머가 아니라 두 점을 지나는 매개변수로 */
function meet(l1: string, l2: string): Pt {
  const [a, b] = twoPoints(l1);
  const [fa, fb] = [on(l2, a), on(l2, b)];
  const t = fa / (fa - fb);
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}
const lines = (content: string) =>
  [...content.matchAll(/\$([^$=]*x[^$=]*y[^$=]*=0)\$/g)].map((m) => m[1]!);
/** 점에서 직선까지의 거리 — 직선 위의 점을 훑어 가장 가까운 거리(이차함수라 세 값으로 정해진다) */
function gap(line: string, p: readonly number[]): number {
  const [a, b] = twoPoints(line);
  const d2 = (t: number) =>
    dist([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], p) ** 2;
  const [y0, y1, y2] = [d2(-1), d2(0), d2(1)];
  const t = (y0 - y2) / (2 * (y0 - 2 * y1 + y2));
  return Math.sqrt(Math.max(0, d2(t)));
}
/** 이차함수 `f` 의 극값 — 세 점의 값에서 */
function vertex(f: (x: number) => number) {
  const [a, b, c] = [f(-1), f(0), f(1)];
  const lead = (a - 2 * b + c) / 2;
  const x = (a - c) / (4 * lead);
  return { lead, x, y: f(x) };
}

type Spec = {
  points: Record<string, Pt | { x: number; y: number }>;
  labels: Record<string, { text: string }>;
  segments: Record<string, unknown>;
};
const specOf = (p: GapProblem) => p.figureSpec as Spec;
const xy = (s: Spec, n: string): Pt => {
  const v = s.points[n];
  if (!v) throw new Error(`그림에 점 ${n} 이 없다`);
  return Array.isArray(v) ? v : [v.x, v.y];
};

describe("이차함수", () => {
  it("028 둘레를 훑어 낸 최댓값이 정답이고, 그림이 식과 맞다", () => {
    each("H1-028", (p, where) => {
      const fs = [...p.content.matchAll(/이차함수 \$y=([^$]+)\$/g)].map(
        (m) => (x: number) => latexValue(m[1]!, { x }),
      );
      const f = fs[0]!;
      const g = fs[1] ?? (() => 0);
      const corner = p.content.includes("OABC");
      // 대칭축에서 t 만큼 벌어진 직사각형(원점에 붙은 꼴은 x=t 까지)
      const mid = corner ? 0 : vertex(f).x;
      let best = -Infinity;
      let at = 0;
      for (let i = 1; i < 24000; i += 1) {
        const t = i / 2400;
        const [top, bottom] = [f(mid + t), g(mid + t)];
        if (top <= 0 || bottom > 0 || (fs[1] && bottom >= 0)) continue;
        const around = 2 * ((corner ? 1 : 2) * t + top - bottom);
        if (around > best) [best, at] = [around, t];
      }
      expect(Math.abs(val(p.answer) - best), where).toBeLessThan(1e-5);

      const s = specOf(p);
      const names = corner ? ["O", "A", "B", "C"] : ["A", "B", "C", "D"];
      const o = xy(s, "axisxs")[1];
      const x0 = xy(s, "axisys")[0];
      const c = names.map((n) => xy(s, `v${n}`));
      for (let i = 0; i < 4; i += 1) {
        const [a, b] = [c[i]!, c[(i + 1) % 4]!];
        expect(Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))).toBe(0);
      }
      // 축척은 포물선의 꼭짓점 높이에서 되찾는다
      const curve = Array.from({ length: 41 }, (_, i) => xy(s, `p${i}`));
      const wide = curve[40]![0] - curve[0]![0];
      const width = (u: number) => {
        const [l, r] = [curve[0]!, curve[40]!].map((q) => (q[0] - x0) / u);
        return (
          Math.abs(f(l!) - (o - curve[0]![1]) / u) +
          Math.abs(f(r!) - (o - curve[40]![1]) / u)
        );
      };
      let u = 1;
      for (let k = 5; k <= 45; k += 0.005) if (width(k) < width(u)) u = k;
      expect(width(u), `${where}\n폭 ${wide}`).toBeLessThan(0.05);
      const real = c.map(([x, y]): Pt => [(x - x0) / u, (o - y) / u]);
      const upper = corner
        ? [real[2]!]
        : fs[1]
          ? [real[0]!, real[1]!]
          : [real[0]!, real[3]!];
      for (const [x, y] of upper)
        expect(Math.abs(y - f(x)), where).toBeLessThan(0.06);
      // 그림이 답이 되는 직사각형을 보여 주지 않는다
      const half = corner ? real[1]![0] : Math.abs(real[0]![0] - mid);
      expect(Math.abs(half - at) / at, where).toBeGreaterThan(0.08);
    });
  });

  it("043 범위를 훑어 낸 최댓값·최솟값", () => {
    each("H1-043", (p, where) => {
      const [lo, hi, body] = find(
        /\$(-?\d+)\\le x\\le (-?\d+)\$에서 이차함수 \$y=([^$]+)\$/,
        p.content,
      );
      const scan = (k: number) => {
        let [max, min] = [-Infinity, Infinity];
        for (let i = 0; i <= (Number(hi) - Number(lo)) * 20; i += 1) {
          const v = latexValue(body!, { x: Number(lo) + i / 20, k });
          max = Math.max(max, v);
          min = Math.min(min, v);
        }
        return { max, min };
      };
      const z = scan(0);
      if (p.content.includes("의 합을")) same(p, z.max + z.min, where);
      else if (p.content.includes("의 차를")) same(p, z.max - z.min, where);
      else {
        const [word, given] = find(
          /의 (최댓값|최솟값)이 \$(-?\d+)\$일 때/,
          p.content,
        );
        const w = z.max - z.min;
        same(
          p,
          word === "최댓값" ? Number(given) - w : Number(given) + w,
          where,
        );
      }
    });
  });

  it("044 두 근과 극값 조건을 만족시키는 계수를 훑으면 하나뿐이다", () => {
    each("H1-044", (p, where) => {
      const [s] = find(/\$f\((-?\d+)\)\$의 값/, p.content);
      const [r1, r2] = find(/두 근은 \$(-?\d+)\$, \$(-?\d+)\$/, p.content);
      const [lo, hi, word, v] = find(
        /\$(-?\d+)\\le x\\le (-?\d+)\$에서 함수 \$f\(x\)\$의 (최댓값|최솟값)은 \$(-?\d+)\$/,
        p.content,
      );
      const f = (a: number, x: number) =>
        a * (x - Number(r1)) * (x - Number(r2));
      const fits: number[] = [];
      for (let a = -40; a <= 40; a += 1) {
        const k = a / 4;
        if (k === 0) continue;
        const vs: number[] = [];
        for (let i = 0; i <= (Number(hi) - Number(lo)) * 4; i += 1)
          vs.push(f(k, Number(lo) + i / 4));
        const got = word === "최댓값" ? Math.max(...vs) : Math.min(...vs);
        if (Math.abs(got - Number(v)) < 1e-9) fits.push(k);
      }
      expect(fits, where).toHaveLength(1);
      same(p, f(fits[0]!, Number(s)), where);
    });
  });

  it("070 그래프의 꼭짓점이 x축에 닿는 k 를 훑는다", () => {
    each("H1-070", (p, where) => {
      const [body] = find(/이차함수 \$y=([^$]+)\$/, p.content);
      const ks: number[] = [];
      for (let k = -200; k <= 200; k += 1)
        if (Math.abs(vertex((x) => latexValue(body!, { x, k })).y) < 1e-9)
          ks.push(k);
      let want: number;
      if (p.content.includes("값의 곱")) {
        expect(ks, where).toHaveLength(2);
        want = ks[0]! * ks[1]!;
      } else {
        const fit = p.content.includes("양수")
          ? ks.filter((k) => k > 0)
          : p.content.includes("음수")
            ? ks.filter((k) => k < 0)
            : ks;
        expect(fit, where).toHaveLength(1);
        want = fit[0]!;
      }
      same(p, want, where);
    });
  });

  it("078 꼭짓점이 x축을 넘어선 k 만 범위에 든다", () => {
    each("H1-078", (p, where) => {
      const [body] = find(/이차함수 \$y=([^$]+)\$/, p.content);
      const cross = (k: number) => {
        const v = vertex((x) => latexValue(body!, { x, k }));
        return v.lead * v.y < -1e-9;
      };
      if (p.distractors) {
        const ks = Array.from({ length: 2881 }, (_, i) => -60 + i / 24);
        const truth = ks.map(cross);
        onlyAnswer(
          p,
          (t) => ks.every((k, i) => latexHolds(t, { k }) === truth[i]),
          where,
        );
      } else {
        const ks = Array.from({ length: 401 }, (_, i) => i - 200).filter(cross);
        same(
          p,
          p.content.includes("최댓값") ? Math.max(...ks) : Math.min(...ks),
          where,
        );
      }
    });
  });

  it("088 자연수를 하나씩 넣어 만나지 않는 것을 센다", () => {
    each("H1-088", (p, where) => {
      const [f, g] = find(
        /함수 \$y=([^$]+)\$의 그래프와 직선 \$y=([^$]+)\$/,
        p.content,
      );
      const ks: number[] = [];
      for (let k = 1; k <= 300; k += 1) {
        const v = vertex(
          (x) => latexValue(f!, { x, k }) - latexValue(g!, { x, k }),
        );
        if (v.lead * v.y > 1e-9) ks.push(k);
      }
      same(p, p.content.includes("최솟값") ? ks[0]! : ks.length, where);
    });
  });
});

describe("도형의 방정식", () => {
  it("050 정답만 두 점에서 같은 거리에 있고 주어진 선 위에 있다", () => {
    each("H1-050", (p, where) => {
      const [A, B] = [pt(p.content, "A"), pt(p.content, "B")];
      const line = /직선 \$y=([^$]+)\$ 위/.exec(p.content);
      onlyAnswer(
        p,
        (t) => {
          const P = nums(t);
          const lies = line
            ? latexValue(line[1]!, { x: P[0]! }) === P[1]
            : P[p.content.includes("$x$축") ? 1 : 0] === 0;
          return lies && Math.abs(dist(P, A) - dist(P, B)) < 1e-9;
        },
        where,
      );
    });
  });

  it("053 교점을 지나고 방향이 맞는 직선", () => {
    each("H1-053", (p, where) => {
      const [l1, l2, l3] = lines(p.content);
      const P = meet(l1!, l2!);
      const m3 = slopeOf(l3!);
      const m = p.content.includes("평행") ? m3 : -1 / m3;
      const y = (x: number) => P[1] + m * (x - P[0]);
      if (p.distractors)
        onlyAnswer(
          p,
          (t) => Math.abs(on(t, P)) < 1e-9 && Math.abs(slopeOf(t) - m) < 1e-9,
          where,
        );
      else {
        const at = /점 \$\((-?\d+), a\)\$/.exec(p.content);
        same(p, y(at ? Number(at[1]) : 0), where);
      }
    });
  });

  it("063 두 점 사이의 거리", () => {
    each("H1-063", (p, where) => {
      const d = dist(pt(p.content, "A"), pt(p.content, "B"));
      if (p.distractors)
        onlyAnswer(p, (t) => Math.abs(latexValue(t) - d) < 1e-9, where);
      else same(p, d, where);
    });
  });

  it("064 이등분선 위의 점은 두 직선까지의 거리가 같다", () => {
    each("H1-064", (p, where) => {
      const [l1, l2] = lines(p.content);
      const sign = p.content.includes("기울기가 양수") ? 1 : -1;
      const good = (line: string) =>
        slopeOf(line) * sign > 0 &&
        twoPoints(line).every(
          (q) => Math.abs(gap(l1!, q) - gap(l2!, q)) < 1e-7,
        );
      if (p.distractors) onlyAnswer(p, good, where);
      else {
        // 교점과 (0, 답) 을 잇는 직선이 조건에 맞아야 한다
        const [P, y0] = [meet(l1!, l2!), val(p.answer)];
        expect(Math.abs(P[0]), where).toBeGreaterThan(1e-9);
        const m = (P[1] - y0) / P[0];
        expect(m * sign, where).toBeGreaterThan(0);
        for (const x of [-7, 0, 9])
          expect(gap(l1!, [x, y0 + m * x]), where).toBeCloseTo(
            gap(l2!, [x, y0 + m * x]),
            6,
          );
      }
    });
  });

  it("069 수직이등분선 위의 점은 두 끝점에서 같은 거리에 있다", () => {
    each("H1-069", (p, where) => {
      const [A, B] = [pt(p.content, "A"), pt(p.content, "B")];
      const even = (q: readonly number[]) =>
        Math.abs(dist(q, A) - dist(q, B)) < 1e-9;
      if (p.distractors) onlyAnswer(p, (t) => twoPoints(t).every(even), where);
      else {
        const [y] = find(/점 \$\(k, (-?\d+)\)\$/, p.content);
        expect(even([val(p.answer), Number(y)]), where).toBe(true);
      }
    });
  });

  it("005 옮긴 점의 좌표", () => {
    each("H1-005", (p, where) => {
      const map = /\(x, y\)\\to \(x([+-]\d+), y([+-]\d+)\)/.exec(p.content);
      const [a, b] = map
        ? [map[1]!, map[2]!]
        : find(
            /방향으로 \$(-?\d+)\$만큼, \$y\$축의 방향으로 \$(-?\d+)\$만큼/,
            p.content,
          );
      const [x, y] = find(/점 \$\((-?\d+), (-?\d+)\)\$/, p.content);
      onlyAnswer(
        p,
        (t) => {
          const R = nums(t);
          return (
            R[0]! - Number(x) === Number(a) && R[1]! - Number(y) === Number(b)
          );
        },
        where,
      );
    });
  });

  it("031 그림에서 읽은 두 도형을 식에 대어 보면 정답 하나만 맞다", () => {
    each("H1-031", (p, where) => {
      const s = specOf(p);
      // 눈금 글자와 그 자리로 축척을 되찾는다
      const ticks = Object.entries(s.labels).filter(([n]) => /^t[xy]/.test(n));
      const u = ticks.map(([n, l]) => {
        const [px, py] = xy(s, n);
        const v = val(l.text);
        return n[1] === "x" ? px / v : -py / v;
      });
      for (const k of u) expect(k, where).toBeCloseTo(u[0]!, 6);
      const shape = (n: string) =>
        [0, 1, 2].map((i): Pt => {
          const [px, py] = xy(s, `${n}${i}s`);
          return [Math.round(px / u[0]!), Math.round(-py / u[0]!)];
        });
      const [F, G] = [shape("f"), shape("g")];
      // 꼭짓점마다 두 축에 눈금이 있다
      for (const [axis, i] of [
        ["x", 0],
        ["y", 1],
      ] as const) {
        const shown = new Set(
          ticks.filter(([n]) => n[1] === axis).map(([, l]) => val(l.text)),
        );
        for (const q of [...F, ...G]) expect(shown.has(q[i]), where).toBe(true);
      }
      const key = (ps: readonly number[][]) =>
        ps
          .map((q) => q.join())
          .sort()
          .join(" ");
      const truth = p.content
        .split("\n")
        .slice(1)
        .map((l) => {
          const [a, b] = find(/f\(([^,]+), ([^)]+)\)=0/, l);
          // g 위의 점을 넣은 값이 f 위에 있어야 한다
          return (
            key(
              G.map(([x, y]) => [
                latexValue(a!, { x, y }),
                latexValue(b!, { x, y }),
              ]),
            ) === key(F)
          );
        });
      expect(truth, where).toEqual(
        ["①", "②", "③", "④", "⑤"].map((m) => m === p.answer),
      );
    });
  });

  it("057 무게중심은 세 중선이 만나는 점이다", () => {
    each("H1-057", (p, where) => {
      const [A, B, C] = ["A", "B", "C"].map((n) => pt(p.content, n)) as [
        Pt,
        Pt,
        Pt,
      ];
      // A 에서 BC 의 중점까지 가는 길의 2:1 지점
      const M = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
      const G = [
        A[0] + (2 / 3) * (M[0]! - A[0]),
        A[1] + (2 / 3) * (M[1]! - A[1]),
      ];
      same(p, G[0]! + G[1]!, where);
    });
  });

  it("058 두 끝점까지의 거리의 비가 맞고 선분 위에 있다", () => {
    each("H1-058", (p, where) => {
      const [A, B] = [pt(p.content, "A"), pt(p.content, "B")];
      const [m, n] = find(/\$(\d+):(\d+)\$/, p.content).map(Number);
      const ok = (q: readonly number[]) =>
        Math.abs(dist(A, q) + dist(q, B) - dist(A, B)) < 1e-9 &&
        Math.abs(dist(A, q) * n! - dist(q, B) * m!) < 1e-9;
      if (p.distractors) onlyAnswer(p, (t) => ok(nums(t)), where);
      else {
        const hits: number[] = [];
        for (let x = -12; x <= 12; x += 1)
          for (let y = -12; y <= 12; y += 1) if (ok([x, y])) hits.push(x + y);
        expect(hits, where).toHaveLength(1);
        same(p, hits[0]!, where);
      }
    });
  });
});

describe("식과 함수", () => {
  it("002 조건에 맞는 다항식을 실제로 지어 나눈 나머지", () => {
    each("H1-002", (p, where) => {
      const [sq, rem] = find(
        /를 \$(\(x[+-]\d+\)\^\{2\})\$으로 나누었을 때의 나머지는 \$([^$]+)\$/,
        p.content,
      );
      const root = (t: string) => -nums(t.replace("^{2}", ""))[0]!;
      const a = root(sq!);
      const byValue = /\$f\((-?\d+)\)=(-?\d+)\$/.exec(p.content);
      const linear = byValue
        ? null
        : find(
            /\$(x[+-]\d+)\$(?:으로|로) 나누었을 때의 나머지는 \$(-?\d+)\$/,
            p.content,
          );
      const b = byValue ? Number(byValue[1]) : root(linear![0]!);
      const w = Number(byValue ? byValue[2] : linear![1]);
      const [s] = find(/\$R\((-?\d+)\)\$의 값/, p.content);
      // R 은 이차 이하이고 R(a), R'(a), R(b) 가 정해진다 — 뉴턴 보간으로 잇는다
      const at = (x: number) => latexValue(rem!, { x });
      const [ra, da] = [at(a), at(a + 1) - at(a)];
      const c2 = ((w - ra) / (b - a) - da) / (b - a);
      const R = (x: number) => ra + da * (x - a) + c2 * (x - a) ** 2;
      expect(R(b), where).toBeCloseTo(w, 9);
      expect(Math.abs(c2), where).toBeGreaterThan(1e-9);
      same(p, R(Number(s)), where);
    });
  });

  it("054 계수를 조립제법으로 구해 항등식과 합을 확인한다", () => {
    each("H1-054", (p, where) => {
      const [left, right] = find(/등식 \$([^$=]+)=([^$]+)\$/, p.content);
      const deg = /^a\(x[+-]\d+\)\^\{(\d)\}/.exec(right!);
      const n = Number(deg![1]);
      const s = -nums(right!)[0]!;
      // 왼쪽 식의 계수는 값에서(차분), 오른쪽 계수는 (x-s) 로 거듭 나눈 나머지로
      const names = ["a", "b", "c", "d", "e"].slice(0, n + 1);
      const rows = Array.from({ length: n + 1 }, (_, i) =>
        latexValue(left!, { x: s + i }),
      );
      // f(s+i) = Σ c_j i^j 를 가우스 소거로 푼다
      const m = rows.map((v, i) => [
        ...Array.from({ length: n + 1 }, (_, j) => i ** j),
        v,
      ]);
      for (let i = 0; i <= n; i += 1) {
        const r = m.findIndex((row, k) => k >= i && Math.abs(row[i]!) > 1e-9);
        [m[i], m[r]] = [m[r]!, m[i]!];
        const lead = m[i]![i]!;
        m[i] = m[i]!.map((v) => v / lead);
        for (let k = 0; k <= n; k += 1) {
          if (k === i) continue;
          const f = m[k]![i]!;
          m[k] = m[k]!.map((v, j) => v - f * m[i]![j]!);
        }
      }
      const env = Object.fromEntries(
        names.map((l, i) => [l, m[n - i]![n + 1]!]),
      );
      for (const x of [-4, -1, 0, 2, 5])
        expect(latexValue(right!, { ...env, x }), where).toBeCloseTo(
          latexValue(left!, { x }),
          5,
        );
      const [ask] = find(/에 대하여 \$([^$]+)\$의 값/, p.content);
      same(p, latexValue(ask!, env), where);
    });
  });

  it("009 정수를 하나씩 대입해 센다", () => {
    each("H1-009", (p, where) => {
      const [ineq] = find(/부등식 \$([^$]+)\$/, p.content);
      let count = 0;
      for (let x = -80; x <= 80; x += 1)
        if (latexHolds(ineq!, { x })) count += 1;
      same(p, count, where);
    });
  });

  it("038 정의역의 두 원소에서 함숫값이 같은 상수를 훑는다", () => {
    each("H1-038", (p, where) => {
      const [u, v] = find(/\\\{(-?\d+), (-?\d+)\\\}/, p.content).map(Number);
      const [f, g] = find(/\$f\(x\)=([^$]+)\$, \$g\(x\)=([^$]+)\$/, p.content);
      const [ask] = find(/성립할 때, \$([^$]+)\$의 값/, p.content);
      expect(p.content.split("에 대하여").length, where).toBe(2);
      const diff = (x: number, a: number, b: number) =>
        latexValue(f!, { x, a, b }) - latexValue(g!, { x, a, b });
      // 두 식의 차는 a, b 의 일차식 — 계수를 값에서 읽어 정수 a 를 훑는다
      const plane = [u!, v!].map((x) => {
        const c = diff(x, 0, 0);
        return [diff(x, 1, 0) - c, diff(x, 0, 1) - c, c] as const;
      });
      const hits: Pt[] = [];
      for (let a = -25; a <= 25; a += 1)
        for (let b = -25; b <= 25; b += 1)
          if (
            plane.every(([p1, p2, c]) => Math.abs(p1 * a + p2 * b + c) < 1e-9)
          )
            hits.push([a, b]);
      expect(hits, where).toHaveLength(1);
      const [a, b] = hits[0]!;
      expect(diff(u!, a, b), where).toBeCloseTo(0, 9);
      expect(diff(v!, a, b), where).toBeCloseTo(0, 9);
      same(p, latexValue(ask!, { a, b }), where);
      // 조건 하나로는 답이 안 정해진다 — 그 조건만 지키며 a, b 를 옮기면 묻는 값이 달라진다
      for (const [p1, p2] of plane) {
        const values = [0, 1, 2, 3].map((t) =>
          latexValue(ask!, { a: a + t * p2, b: b - t * p1 }).toFixed(6),
        );
        expect(
          new Set(values).size,
          `조건 하나로 답이 정해진다 ${where}`,
        ).toBeGreaterThan(1);
      }
    });
  });
});
