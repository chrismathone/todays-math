/**
 * 고등 보강 2차 — 미적분Ⅰ 16유형 값 검산. 식과 수는 **발문 글자**에서 다시 읽고, 답은 생성기와 다른 길
 * (수치 적분 · 수치 미분 · 격자 탐색 · 부호 바뀜 세기 · 연립방정식의 소거)로 낸다. `facts` 는 보지 않는다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_CALCULUS_2 } from "@/lib/high/gap2/calculus2";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = [
  "CA-002",
  "CA-004",
  "CA-005",
  "CA-008",
  "CA-010",
  "CA-013",
  "CA-017",
  "CA-018",
  "CA-028",
  "CA-029",
  "CA-033",
  "CA-035",
  "CA-036",
  "CA-038",
  "CA-039",
  "CA-046",
];
describeGapPages("calculus2", GAP2_CALCULUS_2, IDS);

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
type Fn = (x: number) => number;

const near = (a: number, b: number, eps = 1e-6) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const grab = (s: string, re: RegExp): string[] => {
  const m = re.exec(s);
  if (!m) throw new Error(`못 읽었다 ${re}: ${s}`);
  return m.slice(1).map((x) => x ?? "");
};
/** 글자 식을 함수로 — `v` 는 변수 이름 */
const fn =
  (tex: string, v = "x", env: Record<string, number> = {}): Fn =>
  (x) =>
    latexValue(tex, { ...env, [v]: x });
const answer = (p: GapProblem) => latexValue(p.answer.replace(/\$/g, ""));

/** 심프슨 적분 — 사차 이하의 다항식에는 넉넉히 정확하다. */
function integrate(f: Fn, a: number, b: number, n = 400): number {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i += 1) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}
/** 다섯 점 수치 미분 — 사차 이하의 다항식에는 정확하다. */
const slope = (f: Fn, x: number, h = 1e-2) =>
  (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);
/** 0.01 간격 격자의 최솟값 — 극점과 끝점이 정수라 격자 위에 있다. */
function gridMin(f: Fn, lo: number, hi: number): number {
  let m = Infinity;
  for (let i = Math.round(lo * 100); i <= Math.round(hi * 100); i += 1)
    m = Math.min(m, f(i / 100));
  return m;
}
/** 미지수 a, b 에 대한 일차식 둘을 0 으로 만드는 값 — 계수는 대입으로 알아낸다. */
function solve2(
  g: (a: number, b: number) => number,
  h: (a: number, b: number) => number,
): [number, number] {
  const lin = (F: typeof g) => {
    const k = F(0, 0);
    // 일차식이 맞는지도 본다
    expect(near(F(2, 3), 2 * (F(1, 0) - k) + 3 * (F(0, 1) - k) + k, 1e-5)).toBe(
      true,
    );
    return [F(1, 0) - k, F(0, 1) - k, k] as const;
  };
  const [p, q, r] = lin(g);
  const [s, t, u] = lin(h);
  const det = p * t - q * s;
  expect(Math.abs(det)).toBeGreaterThan(1e-6);
  return [(-r * t + q * u) / det, (-p * u + r * s) / det];
}

function each(id: string, want: (p: GapProblem) => number, eps = 1e-6) {
  const e = GAP2_CALCULUS_2.find((x) => x.rpmType === id);
  if (!e) throw new Error(`등록되지 않았다: ${id}`);
  for (const seed of SEEDS) {
    const p = makeGap(e, seed);
    const where = `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`;
    let w: number;
    try {
      w = want(p);
    } catch (cause) {
      throw new Error(where, { cause });
    }
    expect(near(answer(p), w, eps), `${where}\n검산 ${w}`).toBe(true);
    expect(answer(p), where).not.toBe(0);
    const n = p.solution.split("\n").length;
    expect(n >= 3 && n <= 7, `${where}\n해설 ${n}줄`).toBe(true);
  }
}

const TWO =
  /\\begin\{cases\}(.+?) & \((.+?)\)\\\\(.+?) & \((.+?)\)\\end\{cases\}/;

describe("적분", () => {
  it("CA-008 수치 적분", () => {
    each("CA-008", (p) => {
      const [a, b, f] = grab(
        p.content,
        /\\int_\{(-?\d+)\}\^\{(-?\d+)\} \((.+?)\)\\,dx/,
      ) as [string, string, string];
      return integrate(fn(f), Number(a), Number(b));
    });
  });

  it("CA-010 아는 값에 도함수의 정적분을 더한다", () => {
    each("CA-010", (p) => {
      const [df, a, v, b] = grab(
        p.content,
        /f'\(x\)=(.+?)\$이고 \$f\((-?\d+)\)=(-?\d+)\$일 때, \$f\((-?\d+)\)\$/,
      ) as [string, string, string, string];
      return Number(v) + integrate(fn(df), Number(a), Number(b));
    });
  });

  it("CA-039 접선에서 접점의 함숫값을 얻어 기울기를 쌓는다", () => {
    const seen = new Set<string>();
    each("CA-039", (p) => {
      const [tex] = grab(p.content, /기울기가 \$(.+?)\$이다/) as [string];
      const df = fn(tex);
      const b = Number(grab(p.content, /\$f\((-?\d+)\)\$의 값을/)[0]);
      const line = /직선 \$y=(.+?)\$[이가] 이 곡선에 접할 때/.exec(p.content);
      if (line) {
        seen.add("직선");
        const y = fn(line[1]!);
        // 기울기가 같은 자리를 정수에서 훑는다 — 도함수가 일차식이라 하나뿐이다.
        const xs = Array.from({ length: 41 }, (_, i) => i - 20).filter((x) =>
          near(df(x), slope(y, x)),
        );
        expect(xs).toHaveLength(1);
        return y(xs[0]!) + integrate(df, xs[0]!, b);
      }
      seen.add("지나는 점");
      const [a, a2, u, w] = grab(
        p.content,
        /점 \$\((-?\d+), f\((-?\d+)\)\)\$에서의 접선이 점 \$\((-?\d+), (-?\d+)\)\$/,
      ).map(Number) as [number, number, number, number];
      expect(a).toBe(a2);
      const v = w + df(a) * (a - u);
      // 주어진 점은 곡선 위에 없다 — 접선의 기울기를 거쳐야 풀린다(CA-010 과 갈린다).
      expect(near(v + integrate(df, a, u), w)).toBe(false);
      return v + integrate(df, a, b);
    });
    expect(seen.size).toBe(2);
  });

  it("CA-028 등식을 수치로 미분해 f' 를 얻고, 되돌려 등식을 확인한다", () => {
    each(
      "CA-028",
      (p) => {
        const [rest, a, v, b] = grab(
          p.content,
          /=xf\(x\)(.+?)\$.+?\$f\((-?\d+)\)=(-?\d+)\$일 때, \$f\((-?\d+)\)\$/,
        ) as [string, string, string, string];
        const R = fn(`0${rest}`);
        // x=0 에서 f'(x)=-R'(x)/x 는 양쪽의 평균으로 잇는다
        const df: Fn = (x) =>
          Math.abs(x) < 1e-9
            ? (df(1e-3) + df(-1e-3)) / 2
            : -slope(R, x, Math.min(1e-2, Math.abs(x) / 4)) / x;
        const f: Fn = (x) => Number(v) + integrate(df, Number(a), x, 200);
        // ∫f 와 xf+R 의 변화량이 같다
        const left = integrate(f, 1, 2, 20);
        const right = 2 * f(2) + R(2) - f(1) - R(1);
        expect(near(left, right, 1e-3), `${left} ≠ ${right}`).toBe(true);
        return f(Number(b));
      },
      1e-3,
    );
  });

  it("CA-029 작은 구간의 정적분으로 극한을 잰다", () => {
    each(
      "CA-029",
      (p) => {
        const given = /함수 \$f\(x\)=(.+?)\$에/.exec(p.content);
        const [v = "", to, den = "", lo = "", hi = "", body = ""] = grab(
          p.content,
          /\\lim_\{([xh])\\to (-?\d+)\} \\dfrac\{1\}\{(.+?)\}\\int_\{(.+?)\}\^\{(.+?)\} (.+?)\\,dt/,
        );
        const f = given ? fn(given[1]!) : fn(body, "t");
        if (given) expect(body).toBe("f(t)");
        const at = (e: number) => {
          const x = Number(to) + e;
          return integrate(f, fn(lo, v)(x), fn(hi, v)(x), 20) / fn(den, v)(x);
        };
        return (at(1e-4) + at(-1e-4)) / 2;
      },
      1e-5,
    );
  });

  it("CA-038 절댓값을 그대로 잘게 적분한다", () => {
    each("CA-038", (p) => {
      const [a, b, f] = grab(
        p.content,
        /\\int_\{(-?\d+)\}\^\{(-?\d+)\} \|(.+?)\|\\,dx/,
      ) as [string, string, string];
      const g = fn(f);
      const [lo, hi] = [Number(a), Number(b)];
      const signs = new Set<number>();
      for (let x = lo + 0.05; x < hi; x += 0.1) signs.add(Math.sign(g(x)));
      expect(signs.has(1) && signs.has(-1), "부호가 바뀌지 않는다").toBe(true);
      // 정수 마디마다 끊으면 꺾이는 점이 마디에 온다
      let s = 0;
      for (let x = lo; x < hi; x += 1)
        s += integrate((t) => Math.abs(g(t)), x, x + 1, 20);
      return s;
    });
  });

  it("CA-046 이음점을 거쳐 기울기를 쌓는다", () => {
    each("CA-046", (p) => {
      const [l, lc, r, rc] = grab(p.content, TWO) as [
        string,
        string,
        string,
        string,
      ];
      const c = Number(grab(lc, /^x<(-?\d+)$/)[0]);
      expect(rc).toBe(`x>${c}`);
      const [a, v, b] = grab(
        p.content,
        /\$f\((-?\d+)\)=(-?\d+)\$일 때, \$f\((-?\d+)\)\$/,
      ).map(Number) as [number, number, number];
      expect((a - c) * (b - c), "같은 쪽 두 점").toBeLessThan(0);
      const [first, second] = a < c ? [l, r] : [r, l];
      return v + integrate(fn(first), a, c) + integrate(fn(second), c, b);
    });
  });
});

describe("미분", () => {
  it("CA-002 두 점을 이은 기울기", () => {
    each("CA-002", (p) => {
      const [f, a, b] = grab(
        p.content,
        /f\(x\)=(.+?)\$에서 .+? \$(-?\d+)\$에서 \$(-?\d+)\$까지/,
      ) as [string, string, string];
      const [s, t] = [Number(a), Number(b)];
      return (fn(f)(t) - fn(f)(s)) / (t - s);
    });
  });

  it("CA-004 위치를 수치로 미분한다", () => {
    const seen = new Set<string>();
    each(
      "CA-004",
      (p) => {
        const [xt] = grab(p.content, /위치 \$x\$가 \$x=(.+?)\$/) as [string];
        const x = fn(xt, "t");
        expect(p.content.includes("원점을 출발")).toBe(x(0) === 0);
        const v: Fn = (t) => slope(x, t);
        const acc: Fn = (t) => slope(v, t);
        if (p.content.includes("운동 방향")) {
          const turns: number[] = [];
          for (let i = 0; i < 100; i += 1) {
            const t = i / 10 + 0.05;
            if (v(t) * v(t + 0.1) < 0)
              turns.push(Math.round((t + 0.05) * 10) / 10);
          }
          const twice = p.content.includes("두 번째로");
          seen.add(twice ? "둘째" : "방향");
          expect(turns).toHaveLength(twice ? 2 : 1);
          const at = turns[turns.length - 1]!;
          expect(near(v(at), 0, 1e-6)).toBe(true);
          return acc(at);
        }
        const t = Number(grab(p.content, /\$t=(\d+)\$에서의/)[0]);
        if (p.content.includes("p+q")) {
          seen.add("합");
          return v(t) + acc(t);
        }
        seen.add(p.content.includes("가속도") ? "가속도" : "속도");
        return p.content.includes("가속도") ? acc(t) : v(t);
      },
      1e-5,
    );
    expect(seen).toEqual(new Set(["둘째", "방향", "합", "가속도", "속도"]));
  });

  it("CA-005 관계식을 만족시키는 함수를 세워 잰다", () => {
    each("CA-005", (p) => {
      const [extra, a, v, b] = grab(
        p.content,
        /\$f\(x\+y\)=f\(x\)\+f\(y\)(.+?)\$.+?\$f'\((-?\d+)\)=(-?\d+)\$일 때, \$f'\((-?\d+)\)\$/,
      ) as [string, string, string, string];
      const G = (x: number, y: number) => latexValue(`0${extra}`, { x, y });
      // f 를 a₃x³+a₂x²+mx-c 로 놓고 관계식의 계수를 맞춘다
      const c = G(0, 0);
      const cube = (G(1, 2) - c) / 2 !== G(1, 1) - c;
      const base: Fn = (x) =>
        cube
          ? ((G(1, 1) - c) / 6) * x ** 3 - c
          : ((G(1, 1) - c) / 2) * x * x - c;
      const m = Number(v) - slope(base, Number(a));
      const f: Fn = (x) => base(x) + m * x;
      for (const [x, y] of [
        [1, 2],
        [-1.5, 0.5],
        [2, -3],
        [0.3, 0.7],
      ] as const)
        expect(near(f(x + y), f(x) + f(y) + G(x, y)), "관계식").toBe(true);
      return slope(f, Number(b));
    });
  });

  it("CA-013 격자에서 가장 작은 값", () => {
    each("CA-013", (p) => {
      const [l, r] = grab(p.content, /부등식 \$(.+?)\\ge (.+?)\$/) as [
        string,
        string,
      ];
      const f = r === "0" ? fn(l.replace(/-[ka]$/, "")) : fn(l);
      if (r === "0") expect(l).toMatch(/-[ka]$/);
      else expect(r).toMatch(/^[ka]$/);
      return gridMin(f, -8, 8);
    });
  });

  it("CA-036 두 함수의 차를 범위에서 훑는다", () => {
    const seen = new Set<string>();
    each("CA-036", (p) => {
      const [f, g, k] = grab(
        p.content,
        /f\(x\)=(.+?)\$, \$g\(x\)=(.+?)\+([ka])\$가/,
      ) as [string, string, string];
      expect(p.content).toContain(`실수 $${k}$의 최댓값`);
      const h: Fn = (x) => fn(f)(x) - fn(g)(x);
      const range = /닫힌구간 \$\[(-?\d+), (-?\d+)\]\$/.exec(p.content);
      if (range) {
        seen.add("닫힌구간");
        return gridMin(h, Number(range[1]), Number(range[2]));
      }
      const half = p.content.includes("$x\\ge 0$인 모든");
      seen.add(half ? "반직선" : "전체");
      if (!half) expect(p.content).toContain("모든 실수 $x$에 대하여");
      return gridMin(h, half ? 0 : -8, 10);
    });
    expect(seen.size).toBe(3);
  });

  it("CA-035 정수마다 근의 개수를 부호 바뀜으로 센다", () => {
    each("CA-035", (p) => {
      const [l, r, k] = grab(
        p.content,
        /방정식 \$(.+?)=(.+?)\$.+?정수 \$([ka])\$의 개수/,
      ) as [string, string, string];
      // 문자는 일차로 더해져 있다 — f(x)+s·k=0
      const at = (x: number, v: number) =>
        latexValue(l, { x, [k]: v }) - latexValue(r, { x, [k]: v });
      const s = at(0, 1) - at(0, 0);
      expect(Math.abs(s)).toBe(1);
      // 격자를 정수에서 비켜 놓아 근이 격자점에 오지 않게 한다
      const ys: number[] = [];
      for (let x = -14.0137; x < 14; x += 0.0191) ys.push(at(x, 0));
      let n = 0;
      for (let v = -700; v <= 700; v += 1) {
        let c = 0;
        for (let i = 1; i < ys.length; i += 1)
          if ((ys[i - 1]! + s * v) * (ys[i]! + s * v) < 0) c += 1;
        if (c !== 3) continue;
        // 접하는 경우(중근)를 세 근으로 잘못 세지 않는다 — 극값은 정수 x 에서 난다
        let touch = false;
        for (let x = -10; x <= 10; x += 1)
          if (
            Math.abs(at(x, v)) < 1e-9 &&
            near(
              slope((t) => at(t, v), x),
              0,
            )
          )
            touch = true;
        if (!touch) n += 1;
      }
      return n;
    });
  }, 60_000);

  it("CA-017 이음점에서 값과 기울기를 맞춘다", () => {
    each("CA-017", (p) => {
      const [l, lc, r, rc] = grab(p.content, TWO) as [
        string,
        string,
        string,
        string,
      ];
      const c = Number(grab(lc, /^x(?:<|\\le )(-?\d+)$/)[0]);
      expect(rc).toMatch(/^x(>|\\ge )/);
      expect(lc.includes("le")).not.toBe(rc.includes("ge"));
      expect(p.content).toContain(`$x=${c}$에서 미분가능`);
      const L = (a: number, b: number) => fn(l, "x", { a, b });
      const R = (a: number, b: number) => fn(r, "x", { a, b });
      const meets = (s: number, t: number) => L(s, t)(c) - R(s, t)(c);
      const smooth = (s: number, t: number) =>
        slope(L(s, t), c) - slope(R(s, t), c);
      const [a, b] = solve2(meets, smooth);
      const [ask] = grab(p.content, /때, \$(.+?)\$의 값/) as [string];
      const at = /^f\((-?\d+)\)$/.exec(ask);
      const asked = (s: number, t: number) => {
        if (!at) return latexValue(ask, { a: s, b: t });
        const x = Number(at[1]);
        expect(x).not.toBe(c);
        return (x < c ? L(s, t) : R(s, t))(x);
      };
      // 두 조건 가운데 하나만 지키며 상수를 옮기면 묻는 값이 달라진다 — 둘 다 있어야 답이 정해진다.
      for (const only of [meets, smooth]) {
        const [da, db] = [only(0, 1) - only(0, 0), only(0, 0) - only(1, 0)];
        const moved = [1, 2, -1].map((k) => {
          const [s, t] = [a + k * da, b + k * db];
          expect(Math.abs(only(s, t))).toBeLessThan(1e-6);
          return asked(s, t);
        });
        expect(
          moved.some((v) => !near(v, asked(a, b))),
          "한 조건만으로 답이 나온다",
        ).toBe(true);
      }
      return asked(a, b);
    });
  });
});

describe("연속", () => {
  it("CA-018 분자를 0 으로 만드는 값을 찾고 극한을 수치로 잰다", () => {
    each(
      "CA-018",
      (p) => {
        const [top, den, c0, at] = grab(
          p.content,
          /\\dfrac\{(.+)\}\{(x[+-]\d+)\} & \(x\\ne (-?\d+)\)\\\\(.+?) & \(x=/,
        ) as [string, string, string, string];
        const c = Number(c0);
        expect(fn(den)(c)).toBe(0);
        const limit = (a: number, b: number) => {
          const g: Fn = (x) => fn(top, "x", { a, b })(x) / fn(den)(x);
          return (g(c + 1e-4) + g(c - 1e-4)) / 2;
        };
        let a: number;
        let b: number;
        if (at === "b") {
          // 분자는 a 에 대하여 늘거나 주는 함수라 이분법으로 0 을 찾는다
          const z = (s: number) => fn(top, "x", { a: s })(c);
          // 근호 안이 0 이상이 되는 가장 작은 a 부터
          let lo = -200;
          while (Number.isNaN(z(lo))) lo += 1;
          let hi = 200;
          expect(z(lo) * z(hi)).toBeLessThan(0);
          for (let i = 0; i < 100; i += 1) {
            const mid = (lo + hi) / 2;
            if (z(lo) * z(mid) <= 0) hi = mid;
            else lo = mid;
          }
          a = Math.round(hi * 1e6) / 1e6;
          b = limit(a, 0);
        } else {
          // 분자(c)=0, 분자의 기울기=극한값
          [a, b] = solve2(
            (s, t) => fn(top, "x", { a: s, b: t })(c),
            (s, t) => slope(fn(top, "x", { a: s, b: t }), c) - Number(at),
          );
          expect(
            near(limit(Math.round(a), Math.round(b)), Number(at), 1e-5),
          ).toBe(true);
        }
        const [ask] = grab(p.content, /때, \$(.+?)\$의 값/) as [string];
        return latexValue(ask, { a, b });
      },
      1e-5,
    );
  });

  it("CA-033 한 주기를 옮겨 가며 먼 함숫값을 잰다", () => {
    each("CA-033", (p) => {
      const [l, lc, r, rc] = grab(p.content, TWO) as [
        string,
        string,
        string,
        string,
      ];
      const P = Number(grab(p.content, /닫힌구간 \$\[0, (\d+)\]\$/)[0]);
      const c = Number(grab(lc, /^0\\le x\\le (\d+)$/)[0]);
      expect(rc).toBe(`${c}<x\\le ${P}`);
      expect(p.content).toContain(`$f(x+${P})=f(x)$`);
      const R = (a: number, b: number) => fn(r, "x", { a, b });
      const [a, b] = solve2(
        (s, t) => R(s, t)(c) - fn(l)(c),
        (s, t) => R(s, t)(P) - fn(l)(0),
      );
      const [ask] = grab(
        p.content,
        /연속일 때, \$f(?:\\left)?\((.+?)(?:\\right)?\)\$의 값/,
      ) as [string];
      let x = latexValue(ask);
      expect(x < 0 || x > P, "먼 함숫값이 아니다").toBe(true);
      while (x > P) x -= P;
      while (x < 0) x += P;
      expect(x > c && x < P, "상수를 쓰지 않는 자리").toBe(true);
      return R(a, b)(x);
    });
  });
});
