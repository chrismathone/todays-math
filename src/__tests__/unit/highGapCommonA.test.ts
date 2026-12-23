/**
 * 고등 보강 공통수학 A묶음 16유형의 값 검산.
 *
 * 발문 글자(그림 유형은 `figureSpec`)에서 수를 다시 읽어 생성기와 다른 길로 답을 낸다 —
 * 경우의 수는 전수 열거, 식은 수치 대입, 최솟값은 탐색, 그림은 좌표에서.
 */
import { describe, expect, it } from "vitest";

import { createRng } from "@/lib/elementary/rng";
import { GAP_COMMON_A } from "@/lib/high/gap/commonA";
import { finishHighProblem, keySalt } from "@/lib/high/generate";
import type { HighProblem } from "@/lib/high/types";
import { mathSpans } from "../helpers/highPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const MARKS = "①②③④⑤";

function each(id: string, check: (p: HighProblem, where: string) => void) {
  const e = GAP_COMMON_A.find((x) => x.rpmType === id)!;
  for (const seed of SEEDS) {
    const p = finishHighProblem(
      e.handler(createRng(seed + keySalt(e.key))),
      e.key,
    );
    check(p, `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`);
  }
}
const ans = (p: HighProblem) => latexValue(p.answer.slice(1, -1));
/** 정답이 `want` 이고, 오답이 있으면 값까지 정답과 다르다. */
function same(p: HighProblem, want: number, where: string) {
  expect(ans(p), where).toBeCloseTo(want, 6);
  const all = (p.distractors ?? []).map((d) => latexValue(d.slice(1, -1)));
  for (const v of all) expect(Math.abs(v - want), where).toBeGreaterThan(1e-6);
  expect(new Set(all.map((v) => v.toFixed(6))).size, where).toBe(all.length);
}
/** 객관식 — 참거짓 다섯에서 `want` 인 것이 정답 하나뿐이다. */
function onlyOne(
  p: HighProblem,
  truth: (t: string) => boolean,
  want: boolean,
  where: string,
) {
  const got = p.content
    .split("\n")
    .filter((l) => MARKS.includes(l[0]!))
    .map((l) => truth(l.slice(2)));
  expect(got.length, where).toBe(5);
  expect(
    got.map((g) => g === want),
    where,
  ).toEqual([...MARKS].map((m) => m === p.answer));
}
const ints = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);
const range = (n: number, from = 1) =>
  Array.from({ length: n }, (_, i) => from + i);

// ───────── 복소수 ─────────
type C = [number, number];
const mul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const cpow = (z: C, n: number): C =>
  range(n).reduce<C>((acc) => mul(acc, z), [1, 0]);
const cdiv = (a: C, b: C): C => {
  const n = b[0] ** 2 + b[1] ** 2;
  return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n];
};
/** 발문의 방정식에서 허근 둘 — 식에 대입해 0 인지까지 본다. */
function rootsOf(content: string): C[] {
  const eq = /방정식 \$([^$]+)=([^$]+)\$/.exec(content)!;
  const cubic = eq[1]!.includes("x^{3}");
  const at = (x: number) => latexValue(eq[1]!, { x }) - latexValue(eq[2]!);
  // 상수항과 일차항의 계수를 값에서 되찾는다
  const c = at(0);
  const b = cubic ? 0 : at(1) - 1 - c;
  const out: C[] = [];
  for (const deg of [60, 120, 240, 300]) {
    const z: C = [
      Math.cos((deg * Math.PI) / 180),
      Math.sin((deg * Math.PI) / 180),
    ];
    const top = cpow(z, cubic ? 3 : 2);
    if (
      Math.hypot(top[0] + b * z[0] + c, top[1] + b * z[1]) < 1e-9 &&
      Math.abs(z[1]) > 0.1
    )
      out.push(z);
  }
  expect(out.length, content).toBe(2);
  return out;
}
/** `1`, `\omega`, `-\omega^{5}` → [부호, 지수] */
function omegaTerm(t: string): [number, number] {
  const m = /^([+-]?)(?:(1)|\\omega(?:\^\{(\d+)\})?)$/.exec(t);
  if (!m) throw new Error(`못 읽는 항: ${t}`);
  return [m[1] === "-" ? -1 : 1, m[2] ? 0 : Number(m[3] ?? 1)];
}

describe("고등 보강 A묶음 — 값", () => {
  it("H1-006 평행이동한 함수가 여러 점에서 둘째 함수와 같다", () => {
    each("H1-006", (p, w) => {
      const [f, g] = [...p.content.matchAll(/함수 \$y=([^$]+)\$/g)].map(
        (m) => m[1]!,
      ) as [string, string];
      const pole = (t: string) => {
        const den = /\}\{([^{}]+)\}$/.exec(t)![1]!;
        return -latexValue(den, { x: 0 });
      };
      const far = (t: string) =>
        Math.round(latexValue(t, { x: 1e7, c: 0 }) * 1000) / 1000;
      const a = pole(g) - pole(f);
      const b = far(g) - far(f);
      const F = (x: number) => latexValue(f, { x: x - a }) + b;
      let c = 0;
      if (g.includes("c")) {
        const x = pole(g) + 1; // 분모가 1 인 자리
        c = F(x) - latexValue(g, { x, c: 0 });
      }
      for (const d of [-3.3, -0.7, 0.4, 2.9, 11]) {
        const x = pole(g) + d;
        expect(latexValue(g, { x, c }), w).toBeCloseTo(F(x), 6);
      }
      const ask = /대하여 \$([^$]+)\$의 값/.exec(p.content)![1]!;
      same(p, latexValue(ask, { a, b, c }), w);
    });
  });

  it("H1-011 순열·조합을 늘어놓고 센다", () => {
    const count = (n: number, r: number, order: boolean): number => {
      const go = (left: number, from: number, used: number): number =>
        left === 0
          ? 1
          : range(n, 0).reduce(
              (s, i) =>
                (used >> i) & 1 || (!order && i < from)
                  ? s
                  : s + go(left - 1, i + 1, used | (1 << i)),
              0,
            );
      return go(r, 0, 0);
    };
    each("H1-011", (p, w) => {
      const found = [
        ...p.content.matchAll(/\{\}_\{(\d+)\}\\mathrm\{([PC])\}_\{(\d+)\}/g),
      ];
      expect(found.map((m) => m[2]).sort(), w).toEqual(["C", "P"]);
      expect(p.content, w).toMatch(/\}\+\{\}_/);
      same(
        p,
        found.reduce(
          (s, m) => s + count(Number(m[1]), Number(m[3]), m[2] === "P"),
          0,
        ),
        w,
      );
    });
  });

  it("H1-013 원소마다 네 자리를 다 넣어 보아 집합이 하나로 정해진다", () => {
    /** 원소 하나가 A·B 에 드나에 따라 식의 참거짓을 낸다. */
    const member = (tex: string, A: boolean, B: boolean): boolean => {
      const js = tex
        .replace(/\(([^()]*)\)\^\{C\}/g, "!($1)")
        .replace(/([AB])\^\{C\}/g, "!$1")
        .replace(/\\cup/g, "||")
        .replace(/\\cap/g, "&&")
        .replace(/U/g, "true");
      expect(js).toMatch(/^[AB!()|& true]+$/);
      return new Function("A", "B", `return ${js}`)(A, B) as boolean;
    };
    each("H1-013", (p, w) => {
      const given = mathSpans(p.content)
        .map((s) => /^(.+)=\\\{([\d, ]+)\\\}$/.exec(s))
        .filter((m) => m !== null)
        .map((m) => ({ tex: m[1]!, set: new Set(ints(m[2]!)) }));
      expect(given.length, w).toBeGreaterThanOrEqual(2);
      const ask = /집합 \$([AB])\$의 모든/.exec(p.content)![1]!;
      let total = 0;
      const states = [
        [true, true],
        [true, false],
        [false, true],
        [false, false],
      ] as const;
      for (const x of range(15)) {
        const fit = states.filter(([A, B]) =>
          given.every((g) => member(g.tex, A, B) === g.set.has(x)),
        );
        const listed = given.some((g) => g.set.has(x));
        // 안 적힌 수가 U 에 숨어 있을 수 없다
        if (!listed) {
          expect(fit.length, w).toBe(0);
          continue;
        }
        const inX = new Set(fit.map(([A, B]) => (ask === "A" ? A : B)));
        expect(inX.size, `${w}\n원소 ${x}`).toBe(1);
        if (inX.has(true)) total += x;
      }
      same(p, total, w);
    });
  });

  it("H1-014 보기마다 그래프의 점을 찍어 참거짓을 가린다", () => {
    const xs = range(4001, 0).map((i) => (i - 2000) / 40 + 0.0125);
    each("H1-014", (p, w) => {
      const tex = /함수 \$y=([^$]+)\$에 대한/.exec(p.content)![1]!;
      const val = (t: string, x: number) => latexValue(t, { x });
      const pts = xs
        .map((x) => [x, val(tex, x)] as const)
        .filter(([, y]) => !Number.isNaN(y));
      const truth = (t: string): boolean => {
        let m = /정의역은 \$\\\{x\\mid (.+)\\\}\$/.exec(t);
        if (m)
          return xs.every(
            (x) => latexHolds(m![1]!, { x }) === !Number.isNaN(val(tex, x)),
          );
        m = /치역은 \$\\\{y\\mid (.+)\\\}\$/.exec(t);
        if (m) {
          // 값이 모두 조건에 들고, 경계 바로 옆의 값도 실제로 나온다
          const edge = ints(m[1]!)[0]!;
          return (
            pts.every(([, y]) => latexHolds(m![1]!, { y })) &&
            pts.some(([, y]) => Math.abs(y - edge) < 0.35)
          );
        }
        m = /제\$(\d)\$사분면을 지나지 않는다/.exec(t);
        if (m) {
          const k = Number(m[1]);
          const [sx, sy] = [k === 1 || k === 4 ? 1 : -1, k <= 2 ? 1 : -1];
          return !pts.some(([x, y]) => x * sx > 0 && y * sy > 1e-9);
        }
        m = /함수 \$y=(.+)\$의 그래프와 \$([xy])\$축에 대하여 대칭/.exec(t);
        if (m) {
          const [other, axis] = [m[1]!, m[2]!];
          return xs.every((x) => {
            const u = val(tex, axis === "y" ? -x : x) * (axis === "y" ? 1 : -1);
            const v = val(other, x);
            return Number.isNaN(u) ? Number.isNaN(v) : Math.abs(u - v) < 1e-9;
          });
        }
        m = /역함수의 그래프는 점 \$\((-?\d+), (-?\d+)\)\$/.exec(t);
        if (m) return Math.abs(val(tex, Number(m[2])) - Number(m[1])) < 1e-9;
        m = /\$x\$축과 만(난다|나지 않는다)/.exec(t);
        if (m) {
          const ys = pts.map(([, y]) => y);
          const meets = Math.min(...ys) < 0 && Math.max(...ys) > 0;
          return meets === (m[1] === "난다");
        }
        throw new Error(`못 읽는 보기: ${t}`);
      };
      onlyOne(p, truth, !p.content.includes("옳지 않은"), w);
    });
  }, 60_000);

  it("H1-016 두 문자의 비를 훑어 최솟값을 찾는다", () => {
    each("H1-016", (p, w) => {
      const expr = /일 때, \$(.+)\$의 최솟값/.exec(p.content)![1]!;
      const [x, y] = expr.includes("x") ? ["x", "y"] : ["a", "b"];
      const f = (t: number) => latexValue(expr, { [x!]: Math.exp(t), [y!]: 1 });
      let [lo, hi] = [-6, 6];
      for (let i = 0; i < 60; i += 1) {
        const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
        if (f(a) < f(b)) hi = b;
        else lo = a;
      }
      // 비만 보면 되는지(같은 배율로 늘려도 값이 같은지)도 본다
      expect(latexValue(expr, { [x!]: 6, [y!]: 4 }), w).toBeCloseTo(
        latexValue(expr, { [x!]: 3, [y!]: 2 }),
        9,
      );
      same(p, f((lo + hi) / 2), w);
    });
  });

  it("H1-021 다섯 보기 가운데 맞는 모양은 하나다", () => {
    each("H1-021", (p, w) => {
      const P = Object.fromEntries(
        [...p.content.matchAll(/\$([ABC])\((-?\d+), (-?\d+)\)\$/g)].map((m) => [
          m[1]!,
          [Number(m[2]), Number(m[3])] as const,
        ]),
      );
      const len = (s: string) => {
        const [u, v] = [P[s[0]!]!, P[s[1]!]!];
        return Math.hypot(u[0] - v[0], u[1] - v[1]);
      };
      const angle = (v: string) => {
        const [i, j] = ["A", "B", "C"].filter((n) => n !== v) as [
          string,
          string,
        ];
        const at = (n: string) =>
          Math.atan2(P[n]![1] - P[v]![1], P[n]![0] - P[v]![0]);
        const d = Math.abs(at(i) - at(j)) * (180 / Math.PI);
        return Math.min(d, 360 - d);
      };
      const angles = ["A", "B", "C"].map(angle);
      expect(
        angles.reduce((a, b) => a + b),
        w,
      ).toBeCloseTo(180, 6);
      expect(Math.min(...angles), w).toBeGreaterThan(5);
      const is = (a: number, b: number) => Math.abs(a - b) < 1e-7;
      const truth = (t: string) => {
        if (t === "정삼각형") return angles.every((a) => is(a, 60));
        const eq = /\\overline\{(..)\}=\\overline\{(..)\}/.exec(t);
        const right = /\\angle ([ABC])=90/.exec(t);
        if (!eq && !right) throw new Error(`못 읽는 보기: ${t}`);
        const parts = [
          eq ? is(len(eq[1]!), len(eq[2]!)) : true,
          right ? is(angle(right[1]!), 90) : true,
          t.includes("둔각") ? angles.some((a) => a > 90 + 1e-7) : true,
          t.includes("직각이등변")
            ? angles.filter((a) => is(a, 45)).length === 2
            : true,
        ];
        return parts.every(Boolean);
      };
      onlyOne(p, truth, true, w);
      // 정답보다 정확한 이름이 있으면 안 된다
      const isRight = angles.some((a) => is(a, 90));
      const isIso =
        is(len("AB"), len("BC")) ||
        is(len("BC"), len("CA")) ||
        is(len("CA"), len("AB"));
      const picked = p.content.split("\n")[1 + MARKS.indexOf(p.answer)]!;
      expect(picked.includes("직각"), w).toBe(isRight);
      expect(picked.includes("이등변"), w).toBe(isIso);
    });
  });

  it("H1-022 거듭제곱을 실제로 전개해 계수를 더한다", () => {
    each("H1-022", (p, w) => {
      const m = /\$\((.+?)\)\^\{(\d+)\}=.*\+a_\{(\d+)\}x\^\{(\d+)\}\$/.exec(
        p.content,
      )!;
      const f = (x: number) => latexValue(m[1]!, { x });
      const c0 = f(0);
      const c2 = (f(1) + f(-1)) / 2 - c0;
      const base = [c0, (f(1) - f(-1)) / 2, c2];
      let poly = [1];
      for (let k = 0; k < Number(m[2]); k += 1) {
        const next = new Array<number>(poly.length + 2).fill(0);
        poly.forEach((a, i) =>
          base.forEach((b, j) => {
            next[i + j]! += a * b;
          }),
        );
        poly = next;
      }
      while (poly[poly.length - 1] === 0) poly.pop();
      expect(poly.length - 1, w).toBe(Number(m[3]));
      expect(m[3], w).toBe(m[4]);
      const ask = /항등식일 때, \$([^$]+)\$의 값/.exec(p.content)![1]!;
      expect(ask, w).toMatch(/^a_\{\d+\}(\+a_\{\d+\})+$/);
      same(
        p,
        ints(ask).reduce((s, i) => s + poly[i]!, 0),
        w,
      );
    });
  });

  it("H1-024 그림에서 이웃을 읽고 칠하는 방법을 전부 센다", () => {
    type Spec = {
      points: Record<string, [number, number]>;
      segments: Record<string, { points: [string, string] }>;
      circles?: Record<string, { center: string; radius: number }>;
      labels: Record<string, unknown>;
    };
    /**
     * 그림을 잔 칸으로 나눠 이름에서부터 물들인다. 선을 사이에 둔 두 칸의 물이 다르면 이웃이다.
     * 원의 영역은 극좌표 대신 같은 방법(칸 사이에 선이 지나는지)으로 본다.
     */
    const adjacency = (spec: Spec) => {
      const segs = Object.values(spec.segments).map((s) =>
        s.points.map((n) => spec.points[n]!),
      ) as [[number, number], [number, number]][];
      const circles = Object.values(spec.circles ?? {}).map((c) => ({
        c: spec.points[c.center]!,
        r: c.radius,
      }));
      const side = (
        p: readonly number[],
        a: readonly number[],
        b: readonly number[],
      ) =>
        (b[0]! - a[0]!) * (p[1]! - a[1]!) - (b[1]! - a[1]!) * (p[0]! - a[0]!);
      const blocked = (p: [number, number], r: [number, number]) =>
        segs.some(
          ([a, b]) =>
            side(p, a, b) * side(r, a, b) < 0 &&
            side(a, p, r) * side(b, p, r) < 0,
        ) ||
        circles.some(
          ({ c, r: R }) =>
            Math.hypot(p[0] - c[0], p[1] - c[1]) < R !==
            Math.hypot(r[0] - c[0], r[1] - c[1]) < R,
        );
      const S = 4.03;
      const N = 80;
      const at = (i: number): [number, number] => [
        ((i % N) + 0.137) * S - 12,
        (Math.floor(i / N) + 0.291) * S - 12,
      ];
      const color = new Array<string>(N * N).fill("");
      const steps = [1, -1, N, -N];
      const next = (i: number) =>
        steps
          .map((d) => i + d)
          .filter(
            (j) =>
              j >= 0 &&
              j < N * N &&
              (Math.abs((j % N) - (i % N)) <= 1 || Math.abs(j - i) === N),
          );
      const flood = (start: number, name: string) => {
        const stack = [start];
        color[start] = name;
        while (stack.length) {
          const i = stack.pop()!;
          for (const j of next(i))
            if (color[j] === "" && !blocked(at(i), at(j))) {
              color[j] = name;
              stack.push(j);
            }
        }
      };
      flood(0, "밖");
      for (const name of Object.keys(spec.labels)) {
        const [x, y] = spec.points[name]!;
        const i =
          Math.round((x + 12) / S - 0.137) +
          N * Math.round((y + 12) / S - 0.291);
        expect(color[i], `${name} 이 다른 영역과 이어져 있다`).toBe("");
        flood(i, name);
      }
      expect(
        color.every((c) => c !== ""),
        "이름 없는 영역이 있다",
      ).toBe(true);
      const touch = new Map<string, number>();
      color.forEach((c, i) => {
        for (const j of [i + 1, i + N]) {
          if (j >= N * N || (j === i + 1 && j % N === 0)) continue;
          const d = color[j]!;
          if (c === d || c === "밖" || d === "밖") continue;
          const key = [c, d].sort().join("");
          touch.set(key, (touch.get(key) ?? 0) + 1);
        }
      });
      // 한 점에서만 만나는 두 영역이 있으면 «이웃»이 모호해진다
      for (const [key, n] of touch) expect(n, key).toBeGreaterThan(5);
      return new Set(touch.keys());
    };
    const memo = new Map<string, Set<string>>();
    const looks = new Set<string>();
    each("H1-024", (p, w) => {
      const spec = p.figureSpec as Spec;
      expect(Object.keys(spec.labels).sort(), w).toEqual([..."ABCDE"]);
      const key = JSON.stringify(spec);
      const near = memo.get(key) ?? adjacency(spec);
      memo.set(key, near);
      looks.add([...near].sort().join());
      const n = Number(/서로 다른 \$(\d)\$가지 색/.exec(p.content)![1]);
      const tail = p.content.split("칠할 때,")[1]!;
      const free = p.content.includes("전부 또는 일부");
      const used = free
        ? range(5)
        : [...tail.matchAll(/\$(\d)\$가지 색(?! 중에서)/g)].map((m) =>
            Number(m[1]),
          );
      expect(used.length, w).toBeGreaterThan(0);
      let total = 0;
      for (let code = 0; code < n ** 5; code += 1) {
        const c = range(5, 0).map((i) => Math.floor(code / n ** i) % n);
        if (!used.includes(new Set(c).size)) continue;
        let ok = true;
        for (const e of near)
          if (c["ABCDE".indexOf(e[0]!)] === c["ABCDE".indexOf(e[1]!)]) {
            ok = false;
            break;
          }
        if (ok) total += 1;
      }
      same(p, total, w);
    });
    expect(looks.size).toBeGreaterThan(10);
  }, 60_000);

  it("H1-025 두 허근을 직접 넣어 항을 모두 더한다", () => {
    each("H1-025", (p, w) => {
      const zs = rootsOf(p.content);
      const count = /만족시키는 \$(\d+)\$ 이하/.exec(p.content);
      if (count) {
        const eq =
          /때, \$1\+\\omega\+\\omega\^\{2\}\+\\cdots\+\\omega\^\{n\}=(\d)\$/.exec(
            p.content,
          )!;
        for (const z of zs) {
          let acc: C = [1, 0];
          let hits = 0;
          for (const n of range(Number(count[1]))) {
            const t = cpow(z, n);
            acc = [acc[0] + t[0], acc[1] + t[1]];
            if (Math.hypot(acc[0] - Number(eq[1]), acc[1]) < 1e-6) hits += 1;
          }
          same(p, hits, w);
        }
        return;
      }
      const span = mathSpans(p.content).find((s) => s.includes("\\cdots"))!;
      const [lhs, rhs] = span.split("=") as [string, string | undefined];
      const terms = lhs
        .replace(/[+-]\\cdots/, "")
        .match(/[+-]?(?:\\omega(?:\^\{\d+\})?|1)/g)!
        .map(omegaTerm);
      const [t0, t1, t2, last] = terms as [
        [number, number],
        [number, number],
        [number, number],
        [number, number],
      ];
      expect(terms.length, w).toBe(4);
      expect([t1[1] - t0[1], t2[1] - t1[1]], w).toEqual([1, 1]);
      const ratio = t1[0] / t0[0];
      expect(t2[0] / t1[0], w).toBe(ratio);
      // 줄임표 앞 부호와 끝 항의 부호가 규칙과 맞는다
      const dots = /([+-])\\cdots/.exec(lhs)![1] === "-" ? -1 : 1;
      expect(dots, w).toBe(t2[0] * ratio);
      expect(last[0], w).toBe(t0[0] * ratio ** (last[1] - t0[1]));
      for (const z of zs) {
        let acc: C = [0, 0];
        for (let k = t0[1]; k <= last[1]; k += 1) {
          const v = cpow(z, k);
          const s = t0[0] * ratio ** (k - t0[1]);
          acc = [acc[0] + s * v[0], acc[1] + s * v[1]];
        }
        if (rhs === undefined) {
          expect(acc[1], w).toBeCloseTo(0, 6);
          same(p, acc[0], w);
        } else {
          expect(rhs, w).toBe("a\\omega+b");
          const a = acc[1] / z[1];
          const b = acc[0] - a * z[0];
          const ask = /대하여 \$([^$]+)\$의 값/.exec(p.content)![1]!;
          same(p, latexValue(ask, { a, b }), w);
        }
      }
    });
  });

  it("H1-027 216가지를 모두 던져 본다", () => {
    each("H1-027", (p, w) => {
      const [, tex, parity] = /때, \$([^$]+)\$의 값이 (홀수|짝수)/.exec(
        p.content,
      )!;
      let n = 0;
      for (const a of range(6))
        for (const b of range(6))
          for (const c of range(6))
            if (
              latexValue(tex!, { a, b, c }) % 2 ===
              (parity === "홀수" ? 1 : 0)
            )
              n += 1;
      same(p, n, w);
    });
  });

  it("H1-029 두 허근을 직접 넣어 분수를 모두 더한다", () => {
    each("H1-029", (p, w) => {
      const span = mathSpans(p.content).find((s) => s.includes("\\dfrac"))!;
      const read = [
        ...span.matchAll(
          /\\dfrac\{(?:(\d+)|\\omega\^\{(\d+)\})\}\{1\+\\omega\^\{(\d+)\}\}/g,
        ),
      ].map((m) => ({
        c: Number(m[1] ?? 1),
        up: Number(m[2] ?? 0),
        n: Number(m[3]),
      }));
      expect(read.length, w).toBe(span.split("\\dfrac").length - 1);
      let terms = read;
      if (span.includes("\\cdots")) {
        const [f, s, l] = read as [
          (typeof read)[0],
          (typeof read)[0],
          (typeof read)[0],
        ];
        expect(s.n - f.n, w).toBe(1);
        const step = s.up - f.up;
        terms = range(l.n - f.n + 1, 0).map((i) => ({
          c: f.c,
          up: f.up + step * i,
          n: f.n + i,
        }));
        expect(terms[terms.length - 1], w).toEqual(l);
      }
      for (const z of rootsOf(p.content)) {
        const sum = terms.reduce<C>(
          (acc, t) => {
            const up = cpow(z, t.up);
            const d = cpow(z, t.n);
            const v = cdiv([t.c * up[0], t.c * up[1]], [1 + d[0], d[1]]);
            return [acc[0] + v[0], acc[1] + v[1]];
          },
          [0, 0],
        );
        expect(sum[1], w).toBeCloseTo(0, 6);
        same(p, sum[0], w);
      }
    });
  });

  it("H1-030 자연수를 하나씩 넣어 센다", () => {
    each("H1-030", (p, w) => {
      const N = Number(/\$(\d+)\$ 이하/.exec(p.content)![1]);
      const js = /\$n\((.+)\)\$의 값/
        .exec(p.content)![1]!
        .replace(/A_\{(\d+)\}/g, "(x%$1===0)")
        .replace(/\\cap/g, "&&")
        .replace(/\\cup/g, "||");
      expect(js, w).toMatch(/^[x%\d=()&| ]+$/);
      const has = new Function("x", `return ${js}`) as (x: number) => boolean;
      same(p, range(N).filter(has).length, w);
    });
  });

  it("H1-032 그림의 점에서 세 점을 모두 골라 본다", () => {
    each("H1-032", (p, w) => {
      const pts = Object.values(
        (
          p.figureSpec as {
            points: Record<string, { x: number; y: number; dot: boolean }>;
          }
        ).points,
      );
      expect(
        pts.every((q) => q.dot),
        w,
      ).toBe(true);
      expect(pts.length, w).toBe(
        Number(/놓인 \$(\d+)\$개의 점/.exec(p.content)![1]),
      );
      // 이웃한 점끼리의 간격이 발문대로 고르다
      const gap = (i: number) =>
        Math.min(
          ...pts
            .filter((_, j) => j !== i)
            .map((q) => Math.hypot(q.x - pts[i]!.x, q.y - pts[i]!.y)),
        );
      for (let i = 0; i < pts.length; i += 1)
        expect(Math.abs(gap(i) / gap(0) - 1), w).toBeLessThan(0.02);
      let n = 0;
      for (let i = 0; i < pts.length; i += 1)
        for (let j = i + 1; j < pts.length; j += 1)
          for (let k = j + 1; k < pts.length; k += 1) {
            const [a, b, c] = [pts[i]!, pts[j]!, pts[k]!];
            const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
            if (Math.abs(area) > 1) n += 1;
          }
      same(p, n, w);
    });
  });

  it("H1-033 그림의 눈금만 읽어 상수를 되찾고, 곡선이 그 식을 따른다", () => {
    type XY = { x: number; y: number } | [number, number];
    each("H1-033", (p, w) => {
      const spec = p.figureSpec as {
        points: Record<string, XY>;
        segments: Record<string, { points: [string, string]; dash?: string }>;
        labels: Record<string, { text: string }>;
      };
      const at = (n: string): [number, number] => {
        const q = spec.points[n]!;
        return Array.isArray(q) ? q : [q.x, q.y];
      };
      const [ox, oy] = at("O");
      // 축 위의 눈금 라벨 — 화면의 자리와 적힌 수
      const ticks = Object.entries(spec.labels)
        .map(([n, l]) => ({ at: at(n), m: /^\$(-?\d+)\$$/.exec(l.text) }))
        .filter((t) => t.m)
        .map((t) => ({ at: t.at, v: Number(t.m![1]) }));
      const scale = new Set(
        ticks.map((t) => {
          const onX = Math.abs(t.at[1] - oy) < 1e-6;
          expect(onX || Math.abs(t.at[0] - ox) < 1e-6, w).toBe(true);
          return ((onX ? t.at[0] - ox : oy - t.at[1]) / t.v).toFixed(4);
        }),
      );
      expect(scale.size, w).toBe(1);
      const u = Number([...scale][0]);
      const real = (n: string): [number, number] => [
        (at(n)[0] - ox) / u,
        (oy - at(n)[1]) / u,
      ];
      // 점의 좌표가 모두 눈금으로 적혀 있다
      for (const n of ["S", "P"])
        real(n).forEach((v, axis) => {
          if (Math.abs(v) < 1e-9) return;
          expect(
            ticks.some(
              (t) =>
                Math.abs(t.v - v) < 1e-6 &&
                Math.abs(t.at[1 - axis]! - (axis ? ox : oy)) < 1e-6,
            ),
            `${w}\n${n}`,
          ).toBe(true);
        });
      const [h, k] = real("S");
      const [x1, y1] = real("P");
      const a = (y1 - k) ** 2 / (x1 - h);
      const b = -a * h;
      const form = /\$y=([^$]+)\$의 그래프/.exec(p.content)![1]!;
      const curve = Object.keys(spec.points).filter((n) => /^g\d+$/.test(n));
      expect(curve.length, w).toBeGreaterThan(20);
      for (const n of [...curve, "P"]) {
        const [x, y] = real(n);
        const inner = Math.max(0, a * x + b);
        const got = form.startsWith("-")
          ? k - Math.sqrt(inner)
          : k + Math.sqrt(inner);
        expect(got, `${w}\n${n}`).toBeCloseTo(y, 5);
      }
      same(p, a + b + k, w);
    });
  });

  it("H1-034 상수를 촘촘히 바꿔 가며 세 교점을 견준다", () => {
    const cands = new Set<string>();
    for (let d = 1; d <= 6; d += 1)
      for (let n = -14 * d; n <= 14 * d; n += 1) cands.add((n / d).toFixed(9));
    const list = [...cands].map(Number);
    each("H1-034", (p, w) => {
      const eqs = mathSpans(p.content).filter((s) => s.endsWith("=0"));
      expect(eqs.length, w).toBe(3);
      const line = (s: string, a: number) => {
        const f = (x: number, y: number) =>
          latexValue(s.slice(0, -2), { x, y, a });
        const c = f(0, 0);
        return [f(1, 0) - c, f(0, 1) - c, c] as const;
      };
      const cross = (
        l: readonly [number, number, number],
        m: readonly [number, number, number],
      ) => {
        const D = l[0] * m[1] - m[0] * l[1];
        if (Math.abs(D) < 1e-7) return null;
        return [
          (l[1] * m[2] - m[1] * l[2]) / D,
          (m[0] * l[2] - l[0] * m[2]) / D,
        ] as const;
      };
      const [l1, l2] = [line(eqs[0]!, 0), line(eqs[1]!, 0)];
      const p12 = cross(l1, l2);
      expect(p12, w).not.toBeNull();
      const bad = list.filter((a) => {
        const l3 = line(eqs[2]!, a);
        const [u, v] = [cross(l1, l3), cross(l2, l3)];
        if (!u || !v) return true;
        return Math.hypot(u[0] - p12![0], u[1] - p12![1]) < 1e-6;
      });
      expect(bad.length, `${w}\n${bad}`).toBe(3);
      same(
        p,
        bad.reduce((x, y) => (p.content.includes("값의 곱을") ? x * y : x + y)),
        w,
      );
    });
  }, 60_000);

  it("H1-035 두 축 위의 점을 직접 움직여 최솟값을 찾는다", () => {
    each("H1-035", (p, w) => {
      const [A, B] = [
        ...p.content.matchAll(/\$[AB]\((-?\d+), (-?\d+)\)\$/g),
      ].map((m) => [Number(m[1]), Number(m[2])] as const) as [
        readonly [number, number],
        readonly [number, number],
      ];
      const ax = [
        ...p.content.matchAll(/\$([xy])\$축 위의 점 \$([PQCD])\$/g),
      ].map((m) => [m[1]!, m[2]!] as const);
      const sum = /대하여 \$(.+)\$의 최솟값/.exec(p.content)![1]!;
      expect(sum, w).toBe(
        [`A${ax[0]![1]}`, `${ax[0]![1]}${ax[1]![1]}`, `${ax[1]![1]}B`]
          .map((s) => `\\overline{${s}}`)
          .join("+"),
      );
      const on = (axis: string, t: number) =>
        axis === "x" ? ([t, 0] as const) : ([0, t] as const);
      const d = (u: readonly number[], v: readonly number[]) =>
        Math.hypot(u[0]! - v[0]!, u[1]! - v[1]!);
      const f = (s: number, t: number) => {
        const [P, Q] = [on(ax[0]![0], s), on(ax[1]![0], t)];
        return d(A, P) + d(P, Q) + d(Q, B);
      };
      // 볼록한 함수라 촘촘한 격자를 좁혀 가면 된다
      let [cs, ct, step] = [0, 0, 1];
      let best = Infinity;
      for (let round = 0; round < 14; round += 1) {
        const [s0, t0] = [cs, ct];
        for (let i = -12; i <= 12; i += 1)
          for (let j = -12; j <= 12; j += 1) {
            const v = f(s0 + i * step, t0 + j * step);
            if (v < best) [best, cs, ct] = [v, s0 + i * step, t0 + j * step];
          }
        step /= 3;
      }
      expect(ans(p), w).toBeCloseTo(best, 5);
      same(p, ans(p), w);
    });
  });
});
