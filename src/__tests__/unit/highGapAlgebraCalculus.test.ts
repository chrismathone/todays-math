/**
 * 고등 보강 유형(대수 · 미적분Ⅰ) 값 검산 — 수는 **발문 글자와 그림 좌표**에서 다시 읽고,
 * 답은 생성기와 다른 길(모의 적립 · 격자 탐색 · 수치 극한 · 수치 적분 · 좌표 작도)로 낸다.
 */
import { describe, expect, it } from "vitest";

import { generateHighGapProblem, registeredHighGapTypes } from "@/lib/high/gap";
import type { HighProblem } from "@/lib/high/types";
import {
  mathSpans,
  parsePolyTex,
  plongDivide,
  pval,
} from "../helpers/highPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const near = (a: number, b: number, eps = 1e-6) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const value = (tex: string, env = {}) => latexValue(strip(tex), env);
const grab = (s: string, re: RegExp): string[] => {
  const m = re.exec(s);
  if (!m) throw new Error(`못 읽었다 ${re}: ${s}`);
  return m.slice(1).map((x) => x ?? "");
};
const poly = (tex: string): number[] => {
  const p = parsePolyTex(tex);
  if (!p) throw new Error(`다항식이 아니다: ${tex}`);
  return p;
};

function each(id: string, check: (p: HighProblem, seed: number) => void) {
  const e = registeredHighGapTypes().find((x) => x.rpmType === id);
  if (!e) throw new Error(`등록되지 않았다: ${id}`);
  for (const seed of SEEDS) {
    const p = generateHighGapProblem(e.key, seed);
    try {
      check(p, seed);
    } catch (err) {
      throw new Error(`${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`, {
        cause: err,
      });
    }
  }
}

/** 답이 `want` 이고 오답 넷은 모두 다른 값이다. */
function expectValue(p: HighProblem, want: number, env = {}, eps = 1e-6) {
  const got = value(p.answer, env);
  expect(near(got, want, eps), `${got} ≠ ${want}`).toBe(true);
  for (const d of p.distractors ?? [])
    expect(near(value(d, env), want, eps), `오답 ${d}`).toBe(false);
}

/** 다섯 보기에서 참거짓이 발문이 묻는 쪽인 것이 답 하나뿐이다. */
function expectOneOf(p: HighProblem, truth: (s: string) => boolean) {
  const want = !p.content.split("\n")[0]!.includes("옳지 않은");
  const five = [...p.content.matchAll(/^([①-⑤]) (.+)$/gm)];
  expect(five).toHaveLength(5);
  expect(five.filter((m) => truth(m[2]!) === want).map((m) => m[1])).toEqual([
    p.answer,
  ]);
}

/** <보기> 의 참인 것 묶음이 정답 선지이고, 그런 선지는 하나다. */
function expectBox(p: HighProblem, truth: (s: string) => boolean) {
  const list = [...p.content.matchAll(/^([ㄱ-ㅁ])\. (.+)$/gm)];
  expect(list.length).toBeGreaterThanOrEqual(4);
  const ok = list.filter((m) => truth(m[2]!)).map((m) => m[1]);
  const five = [...p.content.matchAll(/^([①-⑤]) (.+)$/gm)];
  expect(five.filter((m) => m[2] === ok.join(", ")).map((m) => m[1])).toEqual([
    p.answer,
  ]);
}

// ───────────────────────── 함수가 든 식의 값 ─────────────────────────

type Fns = Record<string, (x: number) => number>;

/** `f(1+4h)` · `f(g(x))` 를 값으로 바꾼 뒤 나머지를 읽는다. */
function evalWith(tex: string, fns: Fns, env: Record<string, number>): number {
  let s = tex;
  for (;;) {
    const m = /([fg])\(/.exec(s);
    if (!m) break;
    let depth = 0;
    let end = m.index + 1;
    for (; end < s.length; end += 1) {
      if (s[end] === "(") depth += 1;
      if (s[end] === ")" && --depth === 0) break;
    }
    const inner = evalWith(s.slice(m.index + 2, end), fns, env);
    const v = fns[m[1]!]!(inner);
    if (!Number.isFinite(v)) return NaN;
    s = `${s.slice(0, m.index)}(${v.toFixed(15)})${s.slice(end + 1)}`;
  }
  return latexValue(s, env);
}

const LIM = /^\\lim_\{([a-z])\\to ([^}]+)\} (.+)$/;
/** 매끄러운 함수의 극한 — 양쪽을 평균해 일차 오차를 없앤다. */
function smoothLimit(tex: string, fns: Fns): number {
  const [v, to, body] = grab(tex, LIM) as [string, string, string];
  const at = (h: number) => evalWith(body, fns, { [v]: Number(to) + h });
  return (at(1e-3) + at(-1e-3)) / 2;
}
/** `식=값` 의 마지막 `=` 로 가른다. */
const sides = (s: string): [string, string] => {
  const i = s.lastIndexOf("=");
  return [s.slice(0, i), s.slice(i + 1)];
};

// ───────────────────────── 대수 ─────────────────────────

describe("대수", () => {
  it("AL-006 원리합계 — 해마다 넣고 불린다", () => {
    each("AL-006", (p) => {
      const [r, n] = grab(
        p.content,
        /연이율이 \$(\d+)\\%\$.*?\$(\d+)\$년 동안/,
      );
      const [g, given] = grab(p.content, /단, \$([\d.]+)\^\{\d+\}=([\d.]+)\$/);
      const rate = 1 + Number(r) / 100;
      expect(near(Number(g), rate)).toBe(true);
      expect(Math.abs(rate ** Number(n) - Number(given))).toBeLessThan(0.00501);
      const target = /합계가 \$(\d+)\$만 원이/.exec(p.content);
      const a = target
        ? value(p.answer)
        : Number(grab(p.content, /매년 초에 \$(\d+)\$만/)[0]);
      let fund = 0;
      for (let y = 0; y < Number(n); y += 1) fund = (fund + a) * rate;
      // 합은 (gⁿ-1) 에 비례한다 — 참값을 주어진 근삿값으로만 바꾼다
      const S = (fund * (Number(given) - 1)) / (rate ** Number(n) - 1);
      expect(near(S, target ? Number(target[1]) : value(p.answer))).toBe(true);
      expect(Math.abs(S / fund - 1)).toBeLessThan(0.03);
    });
  });

  it("AL-011 지수가 이차식 — 격자로 최대 · 최소", () => {
    each("AL-011", (p) => {
      const [lo, hi, f] = grab(
        p.content,
        /x\\mid (-?\d+)\\le x\\le (-?\d+)\\\}\$인 함수 \$y=(.+?)\$의/,
      );
      const ys = Array.from({ length: 1001 }, (_, i) =>
        latexValue(f!, {
          x: Number(lo) + ((Number(hi) - Number(lo)) * i) / 1000,
        }),
      );
      const [M, m] = [Math.max(...ys), Math.min(...ys)];
      const ask = grab(p.content, /이라 할 때, \$(.+?)\$의 값/)[0]!;
      expectValue(
        p,
        ask === "M+m" ? M + m : ask === "Mm" ? M * m : M / m,
        {},
        1e-5,
      );
    });
  });

  it("AL-012 이동한 지수함수 — 함수의 값으로 판정", () => {
    each("AL-012", (p) => {
      const [body] = grab(p.content, /함수 \$y=(.+?)\$에 대한/);
      const f = (x: number) => latexValue(body!, { x });
      const xs = Array.from({ length: 81 }, (_, i) => -10 + i / 4);
      const ys = xs.map(f);
      const far = [f(-30), f(30)].sort((a, b) => Math.abs(a) - Math.abs(b))[0]!;
      const rising = f(1) > f(0);
      expectOneOf(p, (s) => {
        if (s.includes("정의역"))
          return s.includes("실수 전체") && !s.includes("양의");
        const range = /치역은 \$\\\{y\\mid y([<>])(-?\d+)/.exec(s);
        if (range)
          return (
            near(far, Number(range[2]), 1e-4) &&
            ys.every((y) =>
              range[1] === ">" ? y > Number(range[2]) : y < Number(range[2]),
            )
          );
        const asym = /점근선은 직선 \$([xy])=(-?\d+)/.exec(s);
        if (asym) return asym[1] === "y" && near(far, Number(asym[2]), 1e-4);
        if (s.includes("증가하면")) return rising === s.includes("도 증가");
        const pt = /점 \$\((-?\d+), (-?\d+)\)/.exec(s);
        if (pt) return near(f(Number(pt[1])), Number(pt[2]));
        const mv =
          /함수 \$y=(\d)\^\{x\}\$의 그래프를 (원점|\$[xy]\$축)에.*\$x\$축의 방향으로 \$(-?\d+)\$만큼, \$y\$축의 방향으로 \$(-?\d+)\$만큼/.exec(
            s,
          );
        if (mv) {
          const [sx, sy] =
            mv[2] === "원점" ? [-1, -1] : mv[2] === "$y$축" ? [-1, 1] : [1, -1];
          return xs.every((x) =>
            near(
              f(x),
              sy! * Number(mv[1]) ** (sx! * (x - Number(mv[3]))) +
                Number(mv[4]),
            ),
          );
        }
        if (s.includes("$x$축과")) {
          const meets = ys.some((y) => y > 0) && ys.some((y) => y < 0);
          return meets === s.includes("한 점에서");
        }
        throw new Error(`모르는 보기: ${s}`);
      });
    });
  });

  it("AL-013 삼각함수의 그래프 — 그림의 점을 지나는 식을 찾는다", () => {
    each("AL-013", (p) => {
      const fig = readFigure(p);
      const [kind, sign] = grab(p.content, /y=a\\(sin|cos)\(bx([+-])c\)\+d/);
      const lab = (n: string) => [value(fig.labels[n]!), fig.at(n)] as const;
      const [[yM, PM], [ym, Pm]] = [lab("yM"), lab("ym")];
      const [[xM, QM], [xm, Qm]] = [lab("xM"), lab("xm")];
      const X = (px: number) =>
        xM + ((px - QM[0]) * (xm - xM)) / (Qm[0] - QM[0]);
      const Y = (py: number) =>
        yM + ((py - PM[1]) * (ym - yM)) / (Pm[1] - PM[1]);
      // 원점이 두 눈금과 맞는가
      expect(near(X(fig.at("O")[0]), 0, 0.02)).toBe(true);
      expect(near(Y(fig.at("O")[1]), 0, 0.02)).toBe(true);
      const curve = Array.from({ length: 73 }, (_, i) => fig.at(`f${i}`)).map(
        (P) => [X(P[0]), Y(P[1])] as const,
      );
      const found: number[] = [];
      for (const a of [1, 2, 3, 4, 5])
        for (const b of [0.5, 1, 2, 3, 4])
          for (let c12 = 1; c12 < 24; c12 += 1)
            for (let d = -4; d <= 4; d += 1) {
              const c = (c12 * Math.PI) / 12;
              const g = (x: number) =>
                a * Math[kind as "sin"](b * x + (sign === "+" ? c : -c)) + d;
              if (!curve.every(([x, y]) => Math.abs(g(x) - y) < 0.06)) continue;
              const ask = grab(p.content, /대하여 \$(.+?)\$의 값/)[0]!;
              found.push(latexValue(ask, { a, b, c, d }));
            }
      expect(found, "식이 하나로 정해지지 않는다").toHaveLength(1);
      expectValue(p, found[0]!);
    });
  });

  it("AL-018 등차수열의 합 — 늘어놓고 더한다", () => {
    each("AL-018", (p) => {
      const c = p.content;
      const sums = (a: number, d: number) => {
        const out = [0];
        for (let i = 0; i < 80; i += 1) out.push(out[i]! + a + i * d);
        return out;
      };
      const fits: number[][] = [];
      const direct = /첫째항이 \$(-?\d+)\$, 공차가 \$(-?\d+)\$/.exec(c);
      const terms = /a_\{(\d+)\}=(-?\d+)\$, \$a_\{(\d+)\}=(-?\d+)\$/.exec(c);
      const same = /첫째항이 \$(\d+)\$인.*S_\{(\d+)\}=S_\{(\d+)\}/.exec(c);
      for (let d = -40; d <= 40; d += 1) {
        if (direct && d === Number(direct[2]))
          fits.push(sums(Number(direct[1]), d));
        if (terms) {
          const a = Number(terms[2]) - (Number(terms[1]) - 1) * d;
          if (a + (Number(terms[3]) - 1) * d === Number(terms[4]))
            fits.push(sums(a, d));
        }
        if (same) {
          const s = sums(Number(same[1]), d);
          if (s[Number(same[2])] === s[Number(same[3])]) fits.push(s);
        }
      }
      expect(fits).toHaveLength(1);
      const s = fits[0]!.slice(1);
      const max = Math.max(...s);
      expect(s.filter((x) => x === max)).toHaveLength(1);
      expectValue(p, max);
    });
  });

  it("AL-022 두 문자로 나타낸 로그 — 실제 값을 넣는다", () => {
    each("AL-022", (p) => {
      const logs = [...p.content.matchAll(/\\log_\{(\d+)\} (\d+)/g)].map(
        (m) => Math.log(Number(m[2])) / Math.log(Number(m[1])),
      );
      expect(logs).toHaveLength(3);
      expectValue(p, logs[2]!, { a: logs[0]!, b: logs[1]! });
      expect(p.answer).toMatch(/a/);
      expect(p.answer).toMatch(/b/);
    });
  });

  it("AL-030 거듭제곱근 — 두 변의 값을 따로 낸다", () => {
    /** 실수인 n제곱근 */
    const root = (n: number, x: number) =>
      x < 0 ? (n % 2 ? -((-x) ** (1 / n)) : NaN) : x ** (1 / n);
    const val = (tex: string): number => {
      let s = tex;
      for (;;) {
        const i = s.lastIndexOf("\\sqrt[");
        if (i < 0) return latexValue(s);
        const [n] = grab(s.slice(i), /^\\sqrt\[(\d)\d?\]/);
        const deg = Number(grab(s.slice(i), /^\\sqrt\[(\d+)\]/)[0]);
        expect(n).toBeTruthy();
        const open = s.indexOf("{", i);
        let end = open;
        for (let depth = 0; end < s.length; end += 1) {
          if (s[end] === "{") depth += 1;
          if (s[end] === "}" && --depth === 0) break;
        }
        const v = root(deg, latexValue(s.slice(open + 1, end)));
        s = `${s.slice(0, i)}(${v.toFixed(12)})${s.slice(end + 1)}`;
      }
    };
    const DEG: Record<string, number> = { 세: 3, 네: 4, 다섯: 5, 여섯: 6 };
    each("AL-030", (p) => {
      expectOneOf(p, (s) => {
        const count =
          /^\$(-?\d+)\$의 (세|네|다섯|여섯)제곱근 중 실수인 것은 (없다|한 개|두 개)/.exec(
            s,
          );
        if (count) {
          const [A, n] = [Number(count[1]), DEG[count[2]!]!];
          // x^n - A 의 부호가 바뀌는 자리
          let c = 0;
          for (let x = -10.0005; x < 10; x += 0.001)
            if ((x ** n - A) * ((x + 0.001) ** n - A) < 0) c += 1;
          return c === ["없다", "한 개", "두 개"].indexOf(count[3]!);
        }
        const [l, r] = sides(strip(s));
        return near(val(l), val(r));
      });
    });
  });

  it("AL-040 접하는 두 원 — 좌표로 작도한다", () => {
    each("AL-040", (p) => {
      const [L, a, b] = grab(
        p.content,
        /\}\}=(\d+)\$, \$.*?\}=(\d+)\$, \$.*?\}=(\d+)\$일 때/,
      ).map(Number) as [number, number, number];
      // O₂=(0,0), O₁=(L,0). A · B 는 O₁ 에서 같은 거리, 네 점이 한 원 위 → 각의 크기가 같다
      let [lo, hi] = [0, Math.PI];
      const gap = (t: number) =>
        Math.hypot(L - a * Math.cos(t), a * Math.sin(t)) -
        Math.hypot(L - b * Math.cos(t), b * Math.sin(t));
      const s0 = Math.sign(gap(lo + 1e-9));
      for (let i = 0; i < 80; i += 1) {
        const m = (lo + hi) / 2;
        if (Math.sign(gap(m)) === s0) lo = m;
        else hi = m;
      }
      const [A, B] = [
        [a * Math.cos(lo), a * Math.sin(lo)],
        [b * Math.cos(lo), -b * Math.sin(lo)],
      ] as const;
      // 세 점 O₁, O₂, A 를 지나는 원
      const cx = L / 2;
      const cy = (A[0] ** 2 + A[1] ** 2 - 2 * cx * A[0]) / (2 * A[1]);
      const R = Math.hypot(cx, cy);
      expect(near(Math.hypot(B[0] - cx, B[1] - cy), R)).toBe(true);
      const r1 = Math.hypot(L - A[0], A[1]);
      const r2 = L - r1;
      expect(r2).toBeGreaterThan(0);
      if (p.content.includes("반지름의 길이를 구하시오")) expectValue(p, R);
      else {
        // C₃ 위에서 O₂ 까지의 거리가 r₂ 인 점
        const at = Math.atan2(-cy, -cx);
        const turn = 2 * Math.asin(r2 / (2 * R));
        const D = [cx + R * Math.cos(at + turn), cy + R * Math.sin(at + turn)];
        expect(near(Math.hypot(D[0]!, D[1]!), r2)).toBe(true);
        const ang = Math.atan2(Math.abs(D[1]!), L - D[0]!);
        expectValue(p, Math.sin(ang));
      }
      // 그림의 비율
      const fig = readFigure(p);
      const d = (m: string, n: string) => {
        const [P, Q] = [fig.at(m), fig.at(n)];
        return Math.hypot(P[0] - Q[0], P[1] - Q[1]) / u;
      };
      const u =
        Math.hypot(
          fig.at("O1")[0] - fig.at("O2")[0],
          fig.at("O1")[1] - fig.at("O2")[1],
        ) / L;
      expect(near(d("O2", "A"), a, 0.01)).toBe(true);
      expect(near(d("O2", "B"), b, 0.01)).toBe(true);
      expect(near(d("O1", "A"), r1, 0.01) && near(d("O1", "B"), r1, 0.01)).toBe(
        true,
      );
      // 쓰이지 않는 점 D 는 발문에도 그림에도 없다
      const askRadius = p.content.includes("반지름의 길이를 구하시오");
      expect(p.content.includes("\\mathrm{D}")).toBe(!askRadius);
      if (askRadius) expect(p.figureSpec).not.toHaveProperty("points.D");
      else expect(near(d("O2", "D"), r2, 0.01)).toBe(true);
      for (const n of ["O1", "O2", "A", "B", ...(askRadius ? [] : ["D"])])
        expect(near(d("cir3c", n), R, 0.01), n).toBe(true);
    });
  });

  it("AL-044 지수의 역수 — 로그로 x, y, z 를 낸다", () => {
    each("AL-044", (p) => {
      const chain =
        /\$(\d+)\^\{x\}=(\d+)\^\{y\}=(\d+)\^\{z\}=(\d+)\$일 때, \$(\d+)\^\{(.+)\}\$의/.exec(
          p.content,
        );
      const ln = Math.log;
      const read = (t: string) => latexValue(t.replace(/\\frac/g, "\\dfrac"));
      if (chain) {
        const N = Number(chain[4]);
        expect(chain[5]).toBe(chain[4]);
        const [x, y, z] = [1, 2, 3].map((i) => ln(N) / ln(Number(chain[i])));
        const e = latexValue(chain[6]!.replace(/\\frac/g, "\\dfrac"), {
          x: x!,
          y: y!,
          z: z!,
        });
        expectValue(p, N ** e);
        return;
      }
      const [A, v1, B, v2, v3, cond] = grab(
        p.content,
        /^\$(.+?)\^\{x\}=(\d+)\$, \$(.+?)\^\{y\}=(\d+)\$, \$a\^\{z\}=(\d+)\$.*?대하여 \$(.+?)\$[이가] 성립/,
      ) as [string, string, string, string, string, string];
      const a = value(p.answer);
      const env = {
        x: ln(Number(v1)) / ln(read(A)),
        y: ln(Number(v2)) / ln(read(B)),
        z: ln(Number(v3)) / ln(a),
      };
      expect(latexHolds(cond, env)).toBe(true);
      // a 는 하나뿐 — 1/z 이 ln a 에 비례하므로 다른 a 는 등식을 깬다
      expect(latexHolds(cond, { ...env, z: ln(Number(v3)) / ln(a + 1) })).toBe(
        false,
      );
    });
  });
});

// ───────────────────────── 그림 읽기 ─────────────────────────

type Fig = {
  points: Record<
    string,
    [number, number] | { x: number; y: number; dot?: true }
  >;
  circles?: Record<string, { center: string; radius: number }>;
  segments: Record<string, { points: [string, string] }>;
  labels: Record<string, { text: string }>;
};

function readFigure(p: HighProblem) {
  const spec = p.figureSpec as unknown as Fig;
  expect(spec).toBeTruthy();
  const at = (n: string): [number, number] => {
    const P = spec.points[n];
    if (!P) throw new Error(`그림에 점이 없다: ${n}`);
    return Array.isArray(P) ? P : [P.x, P.y];
  };
  return {
    spec,
    at,
    labels: Object.fromEntries(
      Object.entries(spec.labels).map(([k, v]) => [k, v.text]),
    ),
  };
}

/** 두 그래프 그림에서 한 함수를 되읽는다 — 눈금 숫자로 축척을, 점 · 동그라미로 함숫값을 정한다. */
function readBroken(p: HighProblem, id: "f" | "g") {
  const { spec, at, labels } = readFigure(p);
  const tick = (axis: string, v: number) => {
    const n = Object.keys(labels).find(
      (k) => k.startsWith(`${id}l${axis}`) && value(labels[k]!) === v,
    );
    return at(n!);
  };
  const [x1, x_1, y1, y_1] = [
    tick("x", 1),
    tick("x", -1),
    tick("y", 1),
    tick("y", -1),
  ];
  const X = (px: number) => -1 + (2 * (px - x_1[0])) / (x1[0] - x_1[0]);
  const Y = (py: number) => -1 + (2 * (py - y_1[1])) / (y1[1] - y_1[1]);
  const whole = (v: number) => {
    expect(Math.abs(v - Math.round(v)), `격자점이 아니다 ${v}`).toBeLessThan(
      0.03,
    );
    return Math.round(v) + 0;
  };
  const lines = Object.entries(spec.segments)
    .filter(([n]) => n.startsWith(`${id}w`))
    .map(([, s]) => {
      const [P, Q] = s.points
        .map(at)
        .map(([a, b]) => [X(a), Y(b)] as const) as [
        readonly [number, number],
        readonly [number, number],
      ];
      const from = Math.floor(P[0] + 0.3);
      const m = (Q[1] - P[1]) / (Q[0] - P[0]);
      const y = (x: number) => whole(P[1] + m * (x - P[0]));
      return { from, l: y(from), r: y(from + 1) };
    });
  expect(lines.map((s) => s.from).sort((a, b) => a - b)).toEqual([
    -2, -1, 0, 1,
  ]);
  const dots = Object.entries(spec.points)
    .filter(([n, P]) => n.startsWith(id) && !Array.isArray(P) && P.dot)
    .map(([n]) => at(n).map((v, i) => whole(i ? Y(v) : X(v))));
  const holes = Object.entries(spec.circles ?? {})
    .filter(([n]) => n.startsWith(id))
    .map(([, c]) => at(c.center).map((v, i) => whole(i ? Y(v) : X(v))));
  const seg = (i: number) => lines.find((s) => s.from === i);
  const val = (n: number): number => {
    const d = dots.filter((q) => q[0] === n);
    expect(d.length, "한 x 에 찍힌 점이 둘").toBeLessThan(2);
    if (d[0]) return d[0][1]!;
    // 점이 없으면 이어져 있어야 한다
    expect(seg(n - 1)!.r).toBe(seg(n)!.l);
    return seg(n)!.l;
  };
  for (let n = -2; n <= 2; n += 1) {
    const ends = [seg(n - 1)?.r, seg(n)?.l].filter((v) => v !== undefined);
    const open = new Set(ends.filter((v) => v !== val(n)));
    // 함숫값이 아닌 끝마다 뚫린 점이 있고, 그 밖의 자리에는 없다
    expect(new Set(holes.filter((h) => h[0] === n).map((h) => h[1]))).toEqual(
      open,
    );
  }
  return (x: number): number => {
    const n = Math.round(x);
    if (Math.abs(x - n) < 1e-9) return val(n);
    const s = seg(Math.floor(x))!;
    return s.l + (s.r - s.l) * (x - s.from);
  };
}

// ───────────────────────── 미적분Ⅰ ─────────────────────────

describe("미적분Ⅰ", () => {
  it("CA-006 다른 꼴의 극한 — 조건에 맞는 함수를 세워 수치로", () => {
    each("CA-006", (p) => {
      const [given, target] = mathSpans(p.content).filter((s) =>
        s.includes("\\lim"),
      );
      const [left, right] = sides(given!);
      const c = Number(grab(target!, /f\((-?\d+)[)+-]/)[0]);
      // f(x) = 7 + m(x-c) + 2(x-c)² - (x-c)³ — m 만 조건에서 정한다
      const F = (m: number): Fns => ({
        f: (x) => 7 + m * (x - c) + 2 * (x - c) ** 2 - (x - c) ** 3,
      });
      const [z, o] = [smoothLimit(left, F(0)), smoothLimit(left, F(1))];
      const m = (Number(right) - z) / (o - z);
      expect(near(smoothLimit(left, F(m)), Number(right), 1e-3)).toBe(true);
      expectValue(p, smoothLimit(target!, F(m)), {}, 1e-3);
    });
  });

  it("CA-007 곱의 미분계수 — 두 함수를 세워 수치로", () => {
    each("CA-007", (p) => {
      const lims = mathSpans(p.content).filter((s) => s.includes("\\lim"));
      const build = (cond: string, n: "f" | "g") => {
        const [left, right] = sides(cond);
        const [, to, body] = grab(left, LIM);
        const c = Number(to);
        const [num] = grab(body!, /^\\dfrac\{(.+?)\}\{/);
        // 분자가 0 으로 가야 한다 → 함숫값
        const v = -evalWith(num!, { [n]: () => 0 }, { x: c });
        const F = (m: number) => (x: number) =>
          v + m * (x - c) + 3 * (x - c) ** 2;
        const [z, o] = [0, 1].map((m) => smoothLimit(left, { [n]: F(m) }));
        const m = (Number(right) - z!) / (o! - z!);
        expect(
          near(smoothLimit(left, { [n]: F(m) }), Number(right), 1e-4),
        ).toBe(true);
        return { F: F(m), c };
      };
      const [f, g] = [build(lims[0]!, "f"), build(lims[1]!, "g")];
      expect(f.c).toBe(g.c);
      const want = lims[2]
        ? smoothLimit(lims[2], { f: f.F, g: g.F })
        : (() => {
            const at = Number(
              grab(p.content, /의 \$x=(-?\d+)\$에서의 미분계수/)[0],
            );
            const h = (x: number) => f.F(x) * g.F(x);
            return (h(at + 1e-4) - h(at - 1e-4)) / 2e-4;
          })();
      expectValue(p, want, {}, 1e-3);
    });
  });

  it("CA-009 두 그래프 — 그림에서 읽은 함수로 판정", () => {
    const e = 1e-6;
    each("CA-009", (p) => {
      const fns: Fns = { f: readBroken(p, "f"), g: readBroken(p, "g") };
      expectBox(p, (s) => {
        const L = /^\$\\lim_\{x\\to (-?\d)\} (.+)=(-?\d+)\$$/.exec(s);
        const [c, body] = L
          ? [Number(L[1]), L[2]!]
          : (([b, x]) => [Number(x), b!] as const)(
              grab(s, /함수 \$(.+?)\$[은는] \$x=(-?\d)\$에서 연속이다/),
            );
        const at = (x: number) => evalWith(body, fns, { x });
        const [l, r] = [at(c - e), at(c + e)];
        const want = L ? Number(L[3]) : at(c);
        return Math.abs(l - want) < 1e-4 && Math.abs(r - want) < 1e-4;
      });
    });
  });

  it("CA-012 도함수의 그래프 — 그림의 곡선을 적분해 판정", () => {
    each("CA-012", (p) => {
      const { at, labels } = readFigure(p);
      const marks = Object.keys(labels)
        .filter((n) => /^(r\d|trapx)$/.test(n) && labels[n] !== "O")
        .map((n) => [value(labels[n]!), at(n)[0]] as const);
      const [[x0, p0], [x1, p1]] = [marks[0]!, marks[1]!];
      const X = (px: number) => x0 + ((px - p0) * (x1 - x0)) / (p1 - p0);
      for (const [v, px] of marks) expect(near(X(px), v, 0.01)).toBe(true);
      const axis = at("axisxs")[1];
      const pts = Array.from({ length: 91 }, (_, i) => at(`f${i}`)).map(
        ([a, b]) => [X(a), (axis - b) / 38] as const,
      );
      const F = [0];
      pts
        .slice(1)
        .forEach((q, i) =>
          F.push(F[i]! + ((q[1] + pts[i]![1]) / 2) * (q[0] - pts[i]![0])),
        );
      const f = (x: number) => {
        const i = Math.max(
          1,
          pts.findIndex((q) => q[0] >= x),
        );
        const [a, b] = [pts[i - 1]!, pts[i]!];
        return F[i - 1]! + ((F[i]! - F[i - 1]!) * (x - a[0])) / (b[0] - a[0]);
      };
      const slope = (x: number) => (f(x + 0.12) - f(x - 0.12)) / 0.24;
      const extremum = (x: number) => {
        const [l, r] = [f(x) - f(x - 0.3), f(x + 0.3) - f(x)];
        return l > 0 && r < 0 ? 1 : l < 0 && r > 0 ? -1 : 0;
      };
      /** 도함수의 부호가 바뀌는 자리의 수 */
      const signs = pts.map((q) => q[1]).filter((y) => Math.abs(y) > 0.03);
      const turns = signs.slice(1).filter((y, i) => y * signs[i]! < 0).length;
      const roots = marks.filter(([v]) => Math.abs(slope(v)) < 0.2);
      const shown = Object.keys(labels).filter((n) => /^r\d$/.test(n)).length;
      expect(Number(grab(p.content, /그림에 나타난 \$(\d)\$개/)[0])).toBe(
        shown,
      );
      expect(roots.length).toBeGreaterThan(0);
      expectBox(p, (s) => {
        const iv = /닫힌구간 \$\[(-?\d+), (-?\d+)\]\$에서 (증가|감소)/.exec(s);
        if (iv) {
          const [a, b] = [Number(iv[1]), Number(iv[2])];
          const xs = Array.from(
            { length: 21 },
            (_, i) => a + ((b - a) * i) / 20,
          );
          return xs
            .slice(1)
            .every((x, i) =>
              iv[3] === "증가" ? f(x) > f(xs[i]!) : f(x) < f(xs[i]!),
            );
        }
        const none = /x=(-?\d+)\$에서 극값을 (갖지 않는다|갖는다)/.exec(s);
        if (none)
          return (
            (extremum(Number(none[1])) === 0) === (none[2] === "갖지 않는다")
          );
        const ex = /x=(-?\d+)\$에서 (극대|극소)이다/.exec(s);
        if (ex) return extremum(Number(ex[1])) === (ex[2] === "극대" ? 1 : -1);
        const n = /극값을 갖는 \$x\$의 값은 \$(\d)\$개/.exec(s);
        if (n) return Number(n[1]) === turns;
        const [a, op, b] = grab(s, /^\$f\((-?\d+)\)([<>])f\((-?\d+)\)\$$/);
        return op === "<"
          ? f(Number(a)) < f(Number(b))
          : f(Number(a)) > f(Number(b));
      });
    });
  });

  it("CA-014 극한 조건 둘 — 세운 삼차함수가 두 극한을 만족시킨다", () => {
    each("CA-014", (p) => {
      const [t] = grab(p.content, /\$f'\((-?\d+)\)\$/).map(Number);
      const [den, L] = grab(
        p.content,
        /\(가\) \$.*?\\dfrac\{f\(x\)\}\{(.+?)\}=(-?\d+)\$/,
      );
      const [to, F, m] = grab(
        p.content,
        /\(나\) \$\\lim_\{x\\to (-?\d+)\} \\dfrac\{f'\(x\)\}\{(.+)\}=(-?\d+)\$/,
      );
      const D = poly(den!);
      const k = Number(L) * D[3]!;
      // f'(x) = 3k x² + 2ux + v 에서 f'(p)=0, f''(p)=m
      const q = Number(to);
      const u = (Number(m) - 6 * k * q) / 2;
      const v = -(3 * k * q * q + 2 * u * q);
      const df = (x: number) => 3 * k * x * x + 2 * u * x + v;
      const f = (x: number) => k * x ** 3 + u * x * x + v * x + 1;
      expect(near(f(1e7) / pval(D, 1e7), Number(L), 1e-4)).toBe(true);
      const g = (x: number) => df(x) / latexValue(F!, { x });
      expect(near((g(q + 1e-4) + g(q - 1e-4)) / 2, Number(m), 1e-6)).toBe(true);
      expectValue(p, df(t!));
    });
  });

  it("CA-023 곱 꼴 등식 — 가까운 점에서 나눈다", () => {
    each("CA-023", (p) => {
      const [F, rhs, at] = grab(
        p.content,
        /\$\((.+?)\)f\(x\)=(.+?)\$[을를] .*?\$f\((-?\d+)\)\$/,
      );
      const c = Number(at);
      expect(latexValue(F!, { x: c })).toBe(0);
      const R = (k: number, x: number) => latexValue(rhs!, { k, x });
      const k = -R(0, c) / (R(1, c) - R(0, c));
      const f = (x: number) => R(k, x) / latexValue(F!, { x });
      expectValue(p, (f(c + 1e-3) + f(c - 1e-3)) / 2, {}, 1e-4);
    });
  });

  it("CA-025 피적분식의 x — 구한 함수를 수치 적분해 되돌린다", () => {
    each("CA-025", (p) => {
      const [lo, rhs, at] = grab(
        p.content,
        /\\int_\{(-?\d+)\}\^\{x\} \(x-t\)f\(t\)\\,dt=(.+?)\$[을를] .*?\$f\((-?\d+)\)\$/,
      );
      const c = Number(lo);
      const R = (a: number, b: number, x: number) =>
        latexValue(rhs!, { a, b, x });
      const slope = (a: number, b: number) =>
        (R(a, b, c + 1e-3) - R(a, b, c - 1e-3)) / 2e-3;
      const both = rhs!.includes("b");
      let [a, b] = [0, 0];
      if (both) {
        // R(c)=0, R'(c)=0 — a, b 에 대한 일차 연립
        const [r0, ra, rb] = [
          R(0, 0, c),
          R(1, 0, c) - R(0, 0, c),
          R(0, 1, c) - R(0, 0, c),
        ];
        const [s0, sa, sb] = [
          slope(0, 0),
          slope(1, 0) - slope(0, 0),
          slope(0, 1) - slope(0, 0),
        ];
        const det = ra * sb - rb * sa;
        a = Math.round((-r0 * sb + rb * s0) / det);
        b = Math.round((-ra * s0 + sa * r0) / det);
      } else a = -R(0, 0, c) / (R(1, 0, c) - R(0, 0, c));
      const f = (x: number) =>
        (R(a, b, x + 0.01) - 2 * R(a, b, x) + R(a, b, x - 0.01)) / 1e-4;
      for (const x of [c - 1.5, c + 1, c + 2]) {
        const n = 40;
        const h = (x - c) / n;
        let sum = 0;
        for (let i = 0; i <= n; i += 1) {
          const t = c + i * h;
          sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (x - t) * f(t);
        }
        expect(near((sum * h) / 3, R(a, b, x), 1e-4)).toBe(true);
      }
      expectValue(p, f(Number(at)), {}, 1e-5);
    });
  });

  it("CA-026 제곱으로 나눈 나머지 — 직접 나눈다", () => {
    each("CA-026", (p) => {
      const [P, F] = grab(
        p.content,
        /다항식 \$(.+?)\$[을를] \$\((.+?)\)\^\{2\}\$/,
      );
      const [r, one] = poly(F!);
      expect(one).toBe(1);
      const R = plongDivide(poly(P!), [r! * r!, 2 * r!, 1]).r;
      const at = /\$R\((-?\d+)\)\$의 값/.exec(p.content);
      if (at) return expectValue(p, pval(R, Number(at[1])));
      expect(poly(strip(p.answer))).toEqual(R);
      for (const d of p.distractors!) expect(poly(strip(d))).not.toEqual(R);
    });
  });

  it("CA-027 근의 부호 — 정수 k 마다 근을 센다", () => {
    // 정수를 밟지 않는 눈금
    const xs = Array.from({ length: 4000 }, (_, i) => -10 + 0.005 * i + 0.0025);
    each("CA-027", (p) => {
      const [lhs, rhs] = grab(p.content, /방정식 \$(.+?)=(.+?)\$/);
      const g = poly(rhs === "k" ? lhs! : lhs!.replace(/\+k$/, ""));
      const s = rhs === "k" ? -1 : 1;
      const ys = xs.map((x) => pval(g, x));
      const want = p.content.includes("두 개의 음수인") ? [1, 2] : [2, 1];
      let count = 0;
      for (let k = -300; k <= 300; k += 1) {
        const c = [0, 0];
        for (let i = 1; i < ys.length; i += 1)
          if ((ys[i]! + s * k) * (ys[i - 1]! + s * k) < 0) {
            const mid = (xs[i]! + xs[i - 1]!) / 2;
            if (Math.abs(mid) > 1e-6) c[mid > 0 ? 0 : 1]! += 1;
          }
        if (c[0] === want[0] && c[1] === want[1]) count += 1;
      }
      expectValue(p, count);
    });
  });

  it("CA-034 곱이 연속 — 후보 a 를 모두 대어 본다", () => {
    const CASES =
      /\\begin\{cases\}(.+?) & \(x<(-?\d+|a)\)\\\\(.+?) & \(x\\ge (-?\d+|a)\)\\end\{cases\}/;
    each("CA-034", (p) => {
      const [fT, gT] = grab(
        p.content,
        /\$f\(x\)=(.+?)\$, \$g\(x\)=(.+?)\$에 대하여/,
      );
      const read = (t: string) => {
        const [l, c, r, c2] = grab(t, CASES);
        expect(c).toBe(c2);
        const [L, R] = [poly(l!), poly(r!)];
        return (cut: number) => (x: number) => pval(x < cut ? L : R, x);
      };
      const cut = Number(grab(fT!, CASES)[1]);
      const f = read(fT!)(cut);
      const g = read(gT!);
      const [arg] = grab(p.content, /에 대하여 함수 \$f\((.+?)\)g\(x\)\$/);
      const shift = latexValue(arg!, { x: 0 });
      const ok: number[] = [];
      for (let i = -12 * 12; i <= 12 * 12; i += 1) {
        const a = i / 12;
        const h = (x: number) => f(x + shift) * g(a)(x);
        if (
          [cut - shift, a].every(
            (c) =>
              Math.abs(h(c - 1e-9) - h(c)) < 1e-6 &&
              Math.abs(h(c + 1e-9) - h(c)) < 1e-6,
          )
        )
          ok.push(a);
      }
      expect(ok).toEqual([value(p.answer)]);
    });
  });

  it("CA-042 내접하는 원기둥 — 촘촘히 훑어 최대를 찾는다", () => {
    each("CA-042", (p) => {
      let vol: (t: number) => number;
      if (p.content.includes("원뿔")) {
        const [r, h] = grab(
          p.content,
          /반지름의 길이가 \$(\d+)\$이고 높이가 \$(\d+)\$/,
        ).map(Number) as [number, number];
        // 높이 th 에서 자른 단면의 반지름이 원기둥의 반지름
        vol = (t) => Math.PI * (r * (1 - t)) ** 2 * (t * h);
      } else {
        const R = latexValue(
          grab(p.content, /반지름의 길이가 \$(.+?)\$인/)[0]!,
        );
        const c = p.content.includes("반구") ? 1 : 2;
        vol = (t) =>
          Math.PI *
          (R * Math.cos((t * Math.PI) / 2)) ** 2 *
          c *
          R *
          Math.sin((t * Math.PI) / 2);
      }
      const best = Math.max(
        ...Array.from({ length: 20001 }, (_, i) => vol(i / 20000)),
      );
      expectValue(p, best, {}, 1e-6);
    });
  });

  it("CA-043 반대 방향 — 위치의 증감으로 판정", () => {
    each("CA-043", (p) => {
      const xs = [
        ...p.content.matchAll(/x_\{\\mathrm\{[PQ]\}\}\(t\)=(.+?)\$/g),
      ].map((m) => m[1]!);
      expect(xs).toHaveLength(2);
      const moves = (tex: string, t: number) =>
        Math.sign(
          latexValue(tex, { t: t + 1e-4 }) - latexValue(tex, { t: t - 1e-4 }),
        );
      const inside = (range: string, t: number) => {
        const m = /^(\d+)<t<(\d+)$/.exec(range);
        if (m) return Number(m[1]) < t && t < Number(m[2]);
        return t > Number(grab(range, /^t>(\d+)$/)[0]);
      };
      const ts = Array.from({ length: 150 }, (_, i) => 0.05 + i / 10);
      const agrees = (range: string) =>
        ts.every(
          (t) => moves(xs[0]!, t) * moves(xs[1]!, t) < 0 === inside(range, t),
        );
      expect(agrees(strip(p.answer))).toBe(true);
      for (const d of p.distractors!) expect(agrees(strip(d)), d).toBe(false);
    });
  });

  it("CA-044 극한의 성질 — 함수 목록에서 반례를 찾는다", () => {
    // 끝점의 함숫값(u=0)은 부등식 전제에만 쓰인다
    const step = (l: number, r: number) => (u: number) => (u < 0 ? l : r);
    const lib: ((u: number) => number)[] = [
      () => 0,
      () => 1,
      () => -1,
      (u) => u,
      (u) => u * u,
      (u) => (u === 0 ? 1 : u * u),
      (u) => 1 / u,
      (u) => -1 / u,
      step(-1, 1),
      step(1, -1),
      step(0, 1),
      step(1, 0),
      (u) => 2 + u,
    ];
    const H = [1e-3, 1e-2];
    const limitOf = (body: string, fns: Fns, c: number): number => {
      const at = (h: number) => {
        try {
          return evalWith(body, fns, { x: c + h });
        } catch {
          return NaN;
        }
      };
      const [r1, r2, l1, l2] = [at(H[0]!), at(H[1]!), at(-H[0]!), at(-H[1]!)];
      const flat = (a: number, b: number) => Math.abs(a - b) < 0.05;
      return flat(r1, r2) && flat(l1, l2) && flat(r1, l1) ? (r1 + l1) / 2 : NaN;
    };
    const seen = new Map<string, boolean>();
    const truth = (s: string): boolean => {
      const c = 1; // 어느 점이든 성질은 같다
      const bodies = (t: string) =>
        mathSpans(t)
          .filter((m) => m.startsWith("\\lim"))
          .map((m) => grab(m, /^\\lim_\{x\\to [^}]+\} (.+)$/)[0]!);
      const [pre, post] = grab(s, /^(.+?)(?:의 값이 존재하면|이면) (.+)$/) as [
        string,
        string,
      ];
      const zero = (b: string) => /^(.+)=0$/.exec(b)?.[1];
      const between = s.includes("모든 실수 $x$에 대하여 $f(x)<g(x)$");
      for (const F of lib)
        for (const G of lib) {
          const fns: Fns = { f: (x) => F(x - c), g: (x) => G(x - c) };
          if (
            between &&
            ![-2, -1, -0.5, -0.01, 0, 0.01, 0.5, 1, 2].every((u) => F(u) < G(u))
          )
            continue;
          const met = bodies(pre).every((b) => {
            const z = zero(b);
            const L = limitOf(z ?? b, fns, c);
            return z ? Math.abs(L) < 0.01 : Number.isFinite(L);
          });
          if (!met) continue;
          let holds: boolean;
          if (between) {
            const [l, r] = [limitOf("f(x)", fns, c), limitOf("g(x)", fns, c)];
            holds = post.includes("\\le") ? l <= r + 0.01 : l < r - 0.01;
          } else {
            const outs = bodies(post).map((b) => {
              const z = zero(b);
              const L = limitOf(z ?? b, fns, c);
              return z ? Math.abs(L) < 0.01 : Number.isFinite(L);
            });
            expect(outs.length).toBeGreaterThan(0);
            holds = outs.some(Boolean);
          }
          if (!holds) return false;
        }
      return true;
    };
    each("CA-044", (p) => {
      expectBox(p, (s) => {
        const key = s.replace(/\\to [a\d]\}/g, "\\to c}");
        if (!seen.has(key)) seen.set(key, truth(s));
        return seen.get(key)!;
      });
    });
    expect(seen.size).toBeGreaterThan(15);
  });

  it("CA-045 다시 만날 때까지 — 시간을 잘게 나눠 움직여 본다", () => {
    each("CA-045", (p) => {
      const [v1, v2, who] = grab(
        p.content,
        /v_\{1\}\(t\)=(.+?)\$, \$v_\{2\}\(t\)=(.+?)\$이다.*점 \$\\mathrm\{([PQ])\}\$[이가] 움직인/,
      );
      const [a, b] = [
        poly(v1!.replace(/t/g, "x")),
        poly(v2!.replace(/t/g, "x")),
      ];
      const h = 1e-3;
      let [gap, dist] = [0, 0];
      let meet = 0;
      for (let i = 0; i < 20000; i += 1) {
        const t = (i + 0.5) * h;
        const before = gap;
        gap += (pval(a, t) - pval(b, t)) * h;
        dist += Math.abs(pval(who === "P" ? a : b, t)) * h;
        if (i > 10 && before * gap <= 0) {
          meet = t;
          break;
        }
      }
      expect(meet, "다시 만나지 않는다").toBeGreaterThan(0);
      expectValue(p, dist, {}, 0.01);
      expect(Number.isInteger(value(p.answer))).toBe(true);
    });
  });
});
