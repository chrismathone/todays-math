// @vitest-environment node
/**
 * HC10211 심화하 칸의 새 구조(2026-12-24 둘째 회차) — 발문의 글만 읽어 답을 따로 세우고, 다음을 본다.
 * ① 조건을 하나씩 빼면 답이 하나로 정해지지 않거나 달라진다. ② 발문이 요구한 것마다 채점 기준이 있다.
 * ③ 허용한 다른 풀이를 그대로 따라가도 같은 답이 나온다. ④ 오답 설명대로 계산하면 그 보기의 값이 나온다.
 * ⑤ 흔한 오류대로 끝까지 풀면 정답과 다른 답이 나온다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";

const fam = (key: string) => {
  const f = highExpansionFamilies().find((x) => x.id.endsWith(`0211-${key}`))!;
  const size = f.paramDomain.kind === "finite" ? (f.paramDomain.size ?? 0) : 0;
  return {
    f,
    items: Array.from({ length: size }, (_, v) => ({
      d: f.generate(0, v),
      note: [...f.high.notes.values()][v],
    })),
  };
};
const num = (s: string) => Number(s.replace(/\$/g, "").trim());
type Criterion = {
  role: string;
  expected: string;
  alternatives: string[];
  errors: string[];
};
const criteria = (rubric: unknown) =>
  ((rubric as { criteria?: Criterion[] } | undefined)?.criteria ??
    []) as Criterion[];
/** 보기의 값: 표지 → 수 */
const choices = (content: string) =>
  new Map(
    [...content.matchAll(/([①②③④⑤]) \$(-?\d+)\$/g)].map((m) => [
      m[1],
      Number(m[2]),
    ]),
  );

describe("x²의 계수가 0일 수 있는 함수(심화하 서술형)", () => {
  const { items } = fam("one-point-when-leading-may-vanish");
  const read = (content: string) => {
    const m = /\(k([+-]\d+)\)x\^2-2kx\+k([+-]\d+)/.exec(content)!;
    return { p: -Number(m[1]), v: Number(m[2]) };
  };
  /** 이차함수일 때 D/4=k²-(k-p)(k+v)=0의 해(k의 계수 부호를 sign으로 바꿀 수 있다) */
  const quadK = (p: number, v: number, sign = 1) => {
    // (k-p)(k+v)=k²+(v-p)k-pv, 전개의 k 계수 부호를 sign으로
    const c1 = -sign * (v - p);
    const c0 = p * v;
    return -c0 / c1;
  };
  const kset = (s: string) =>
    [...s.matchAll(/k=(-?\d+)/g)]
      .map((m) => Number(m[1]))
      .sort((a, b) => a - b);

  it("문항이 넷이다(갈래 둘 · 한 갈래 둘까지)", () =>
    expect(items.length).toBe(4));

  it("두 경우의 k를 따로 구해 답과 같다 · k=p일 때 기울기가 0이 아니다", () => {
    for (const { d } of items) {
      const { p, v } = read(d.content);
      expect(-2 * p).not.toBe(0);
      const want = [p, quadK(p, v)].sort((a, b) => a - b);
      expect(kset(d.answer)).toEqual(want);
      // 이차함수일 때의 k에서 판별식이 실제로 0이다.
      const k0 = quadK(p, v);
      expect(k0 * k0 - (k0 - p) * (k0 + v)).toBe(0);
    }
  });

  it("조건을 빼면 답이 달라진다: «함수»를 «이차함수»로 읽으면 k는 하나뿐이다", () => {
    for (const { d } of items) {
      const { p, v } = read(d.content);
      expect([quadK(p, v)]).not.toEqual(kset(d.answer));
    }
  });

  it("두 경우와 결론에 채점 기준이 있다", () => {
    for (const { d } of items) {
      const cs = criteria(d.rubric);
      const { p } = read(d.content);
      expect(
        cs.some(
          (c) =>
            c.role === "method" &&
            c.expected.includes(`k=${p}`) &&
            c.expected.includes("일차함수"),
        ),
      ).toBe(true);
      expect(
        cs.some(
          (c) => c.role === "method" && c.expected.includes("\\dfrac{D}{4}"),
        ),
      ).toBe(true);
      expect(cs.some((c) => c.role === "answer")).toBe(true);
    }
  });

  it("다른 풀이(판별식 D를 그대로)를 따라가도 같은 k이다 · 방법 기준마다 다른 풀이가 있다", () => {
    for (const { d } of items) {
      const { p, v } = read(d.content);
      // D=4k²-4(k-p)(k+v)=4·D/4 → 같은 해
      const D = (k: number) => 4 * k * k - 4 * (k - p) * (k + v);
      expect(D(quadK(p, v))).toBe(0);
      for (const c of criteria(d.rubric).filter((x) => x.role === "method"))
        expect(c.alternatives.length, c.expected).toBeGreaterThan(0);
    }
  });

  it("흔한 오류대로 끝까지 풀면 정답과 다르다", () => {
    for (const { d } of items) {
      const { p, v } = read(d.content);
      const right = kset(d.answer);
      // x²의 계수가 0인 경우를 빠뜨림
      expect([quadK(p, v)]).not.toEqual(right);
      // 전개에서 k의 계수 부호를 잘못 씀
      expect([p, quadK(p, v, -1)].sort((a, b) => a - b)).not.toEqual(right);
    }
  });
});

describe("직선과 만나는 점의 개수를 더한 값(심화하 단답형)", () => {
  const { items } = fam("sum-of-meeting-counts");
  const read = (content: string) => {
    const f = /y=x\^2([+-]\d*x)?([+-]\d+)?\$의 그래프/.exec(content)!;
    const b = f[1]
      ? Number(f[1].replace(/x$/, "").replace(/^([+-])$/, "$11"))
      : 0;
    const c = f[2] ? Number(f[2]) : 0;
    const l = /직선 \$y=(-?\d*)x\+k\$/.exec(content)!;
    const m = l[1] === "" ? 1 : l[1] === "-" ? -1 : Number(l[1]);
    const L = Number(/N\((\d+)\)\$의 값/.exec(content)![1]);
    return { b, c, m, L };
  };
  /** 판별식의 부호로 센 점의 개수. tangent는 접할 때 센 수(바른 값 1) */
  const count = (
    b: number,
    c: number,
    m: number,
    k: number,
    tangent = 1,
    flip = false,
  ) => {
    const D = (b - m) ** 2 - 4 * (c - k);
    const s = flip ? -Math.sign(D) : Math.sign(D);
    return s > 0 ? 2 : s === 0 ? tangent : 0;
  };
  const sum = (
    b: number,
    c: number,
    m: number,
    L: number,
    tangent = 1,
    flip = false,
  ) =>
    Array.from({ length: L }, (_, i) =>
      count(b, c, m, i + 1, tangent, flip),
    ).reduce((s, x) => s + x, 0);

  it("문항이 넷이고 k를 하나씩 넣어 센 합이 답이다", () => {
    expect(items.length).toBe(4);
    for (const { d } of items) {
      const { b, c, m, L } = read(d.content);
      expect(num(d.answer)).toBe(sum(b, c, m, L));
    }
  });

  it("두 경우 이상(0과 2, 접하면 1)이 모두 나온다", () => {
    for (const { d } of items) {
      const { b, c, m, L } = read(d.content);
      const seen = new Set(
        Array.from({ length: L }, (_, i) => count(b, c, m, i + 1)),
      );
      expect(seen.has(0) && seen.has(2)).toBe(true);
    }
  });

  it("조건을 바꾸면 답이 달라진다: 더하는 끝을 하나 줄이면 합이 준다", () => {
    for (const { d } of items) {
      const { b, c, m, L } = read(d.content);
      expect(sum(b, c, m, L - 1)).not.toBe(sum(b, c, m, L));
    }
  });

  it("흔한 오류대로 끝까지 세면 정답과 다르다", () => {
    for (const { d } of items) {
      const { b, c, m, L } = read(d.content);
      const right = sum(b, c, m, L);
      const tangentK = Array.from({ length: L }, (_, i) => i + 1).some(
        (k) => (b - m) ** 2 - 4 * (c - k) === 0,
      );
      if (tangentK) {
        expect(sum(b, c, m, L, 2)).not.toBe(right); // 접할 때도 2로 셈
        expect(sum(b, c, m, L, 0)).not.toBe(right); // 접할 때를 0으로 셈
      }
      expect(sum(b, c, m, L, 1, true)).not.toBe(right); // 판별식의 부호를 거꾸로 읽음
    }
  });

  it("해설에서 더한 개수가 답과 같다", () => {
    for (const { d } of items) {
      const last = d.solution.split("\n").at(-1)!;
      const m = /2\\times (\d+)(\+1)?=(\d+)/.exec(last)!;
      expect(2 * Number(m[1]) + (m[2] ? 1 : 0)).toBe(Number(m[3]));
      expect(Number(m[3])).toBe(num(d.answer));
    }
  });
});

describe("직선과 x축 위의 점에서 접하는 그래프(심화하 객관식)", () => {
  const { items } = fam("touching-line-on-x-axis");
  const read = (content: string) => {
    const f = /y=(-?\d*)x\^2\+ax\+b/.exec(content)!;
    const p = f[1] === "" ? 1 : f[1] === "-" ? -1 : Number(f[1]);
    const l = /직선 \$y=(-?\d*)x([+-]\d+)?\$/.exec(content)!;
    const m = l[1] === "" ? 1 : l[1] === "-" ? -1 : Number(l[1]);
    const nn = l[2] ? Number(l[2]) : 0;
    return { p, m, nn };
  };
  /** 접한다는 조건 (a-m)²=4p(b-n)과, 쓰면 f(t)=0까지 넣어 정수 (a, b)를 모두 찾는다 */
  const solve = (p: number, m: number, nn: number, onAxis = true) => {
    const out: [number, number][] = [];
    for (let a = -60; a <= 60; a++)
      for (let b = -200; b <= 200; b++) {
        if ((a - m) ** 2 !== 4 * p * (b - nn)) continue;
        // 접점의 x좌표 (m-a)/(2p)에서 y가 0
        const x0 = (m - a) / (2 * p);
        if (onAxis && Math.abs(p * x0 * x0 + a * x0 + b) > 1e-9) continue;
        out.push([a, b]);
      }
    return out;
  };
  const others = (p: number, a: number, b: number, t: number) => {
    const D = a * a - 4 * p * b;
    const r = [(-a + Math.sqrt(D)) / (2 * p), (-a - Math.sqrt(D)) / (2 * p)];
    return r.filter((x) => Math.abs(x - t) > 1e-9);
  };

  it("문항이 넷이고 발문만으로 (a, b)가 하나로 정해져 다른 x절편이 정답이다", () => {
    expect(items.length).toBe(4);
    for (const { d } of items) {
      const { p, m, nn } = read(d.content);
      const found = solve(p, m, nn);
      expect(found.length).toBe(1);
      const t = -nn / m;
      const [a, b] = found[0];
      expect(others(p, a, b, t)).toEqual([choices(d.content).get(d.answer)]);
    }
  });

  it("«x축 위의 한 점»을 빼면 다른 x절편이 하나로 정해지지 않는다", () => {
    for (const { d } of items) {
      const { p, m, nn } = read(d.content);
      const t = -nn / m;
      const vals = new Set(
        solve(p, m, nn, false).flatMap(([a, b]) =>
          a * a - 4 * p * b > 0
            ? others(p, a, b, t).map((x) => x.toFixed(6))
            : [],
        ),
      );
      expect(vals.size).toBeGreaterThan(1);
    }
  });

  it("오답 설명대로 다시 계산하면 그 보기의 값이고, 흔한 오류대로 끝까지 풀면 정답과 다르다", () => {
    for (const { d, note } of items) {
      const { p, m, nn } = read(d.content);
      const t = -nn / m;
      // 두 식의 차를 lead(x-at)²으로 놓고 전개한 이차식에서 두 근의 합 → 다른 근
      const redoOther = (lead: number, at: number, sumSign = 1) => {
        const B = m - 2 * lead * at;
        return (-B / lead) * sumSign - t;
      };
      const redo: Record<string, number> = {
        "접점의 $x$좌표를 그대로": t,
        "이차항의 계수를 빼고": redoOther(1, t),
        "괄호 안 부호": redoOther(p, -t),
        "합의 부호를 반대로": redoOther(p, t, -1),
        "두 근의 합을 다른 근으로": redoOther(p, t) + t,
      };
      const cs = choices(d.content);
      const right = cs.get(d.answer)!;
      for (const text of note?.distractors ?? []) {
        const mark = /[①②③④⑤]/.exec(text)![0];
        const hit = Object.keys(redo).find((k) => text.includes(k));
        expect(hit, text).toBeDefined();
        expect(cs.get(mark), text).toBe(redo[hit!]);
        expect(redo[hit!]).not.toBe(right);
      }
    }
  });
});

describe("두 직선과의 교점에서 공통인 x좌표(심화하 객관식)", () => {
  const { items } = fam("shared-x-with-two-lines");
  const line = (t: string) => {
    const m = /^(-?\d*)x([+-]\d+)?$/.exec(t)!;
    const s = m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
    return [s, m[2] ? Number(m[2]) : 0] as const;
  };
  const read = (content: string) => {
    const ls = [...content.matchAll(/직선 \$y=([^$]+)\$/g)].map((m) =>
      line(m[1]),
    );
    const G = Number(/\\beta\+\\gamma=(-?\d+)\$/.exec(content)![1]);
    return { g: ls[0], h: ls[1], G };
  };
  /** 발문의 조건 가운데 sumUsed=false이면 β+γ 조건을 빼고, 맞는 (a, b)를 정수 범위에서 모두 찾는다 */
  const solve = (
    g: readonly [number, number],
    h: readonly [number, number],
    G: number,
    sumUsed = true,
  ) => {
    const out: [number, number][] = [];
    for (let a = -30; a <= 30; a++)
      for (let b = -60; b <= 60; b++) {
        const r1 = roots(1, a - g[0], b - g[1]);
        const r2 = roots(1, a - h[0], b - h[1]);
        if (!r1 || !r2) continue;
        const common = r1.find((x) => r2.some((y) => Math.abs(x - y) < 1e-9));
        if (common === undefined) continue;
        const beta = r1.find((x) => Math.abs(x - common) > 1e-9);
        const gamma = r2.find((x) => Math.abs(x - common) > 1e-9);
        if (beta === undefined || gamma === undefined) continue;
        if (sumUsed && Math.abs(beta + gamma - G) > 1e-9) continue;
        out.push([a, b]);
      }
    return out;
  };
  const roots = (A: number, B: number, C: number) => {
    const D = B * B - 4 * A * C;
    if (D <= 0) return null;
    return [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)];
  };

  it("문항이 넷이고 발문만으로 (a, b)가 하나로 정해져 a+b가 답이다", () => {
    expect(items.length).toBe(4);
    for (const { d } of items) {
      const { g, h, G } = read(d.content);
      const found = solve(g, h, G);
      expect(found.length).toBe(1);
      const right = choices(d.content).get(d.answer)!;
      expect(found[0][0] + found[0][1]).toBe(right);
    }
  });

  it("β+γ의 조건을 빼면 a+b가 하나로 정해지지 않는다", () => {
    for (const { d } of items) {
      const { g, h } = read(d.content);
      const sums = new Set(solve(g, h, 0, false).map(([a, b]) => a + b));
      expect(sums.size).toBeGreaterThan(1);
    }
  });

  it("오답 설명대로 다시 계산하면 그 보기의 값이다", () => {
    for (const { d, note } of items) {
      const { g, h, G } = read(d.content);
      const al = (h[1] - g[1]) / (g[0] - h[0]);
      const y0 = g[0] * al + g[1];
      const [[a, b]] = solve(g, h, G);
      const bOf = (A: number, at: number) => at - al * al - A * al;
      const redo: Record<string, number> = {
        "더한 값을": (g[0] + h[0] - G) / 2 + bOf((g[0] + h[0] - G) / 2, y0),
        "부호를 반대로":
          (G + g[0] + h[0] + 2 * al) / 2 +
          bOf((G + g[0] + h[0] + 2 * al) / 2, y0),
        "$x$축 위의 점": a + bOf(a, 0),
        $a$만: a,
        $b$만: b,
      };
      const cs = choices(d.content);
      const ds = note?.distractors ?? [];
      expect(ds.length).toBe(4);
      for (const text of ds) {
        const mark = /[①②③④⑤]/.exec(text)![0];
        const hit = Object.keys(redo).find((k) => text.includes(k));
        expect(hit, text).toBeDefined();
        expect(cs.get(mark), text).toBe(redo[hit!]);
        expect(cs.get(mark)).not.toBe(a + b);
      }
    }
  });
});
