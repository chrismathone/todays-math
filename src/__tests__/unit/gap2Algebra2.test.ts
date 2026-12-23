/**
 * 고등 보강 2차 대수 17유형 — 발문 글자(그림 문항은 그림 좌표)에서 수를 다시 읽어, 생성기의 공식이
 * 아닌 길(각을 훑어 풀기 · 삼각형을 좌표로 세우기 · 격자 탐색 · 전수 열거)로 답을 낸다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_ALGEBRA_2 } from "@/lib/high/gap2/algebra2";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = [
  "AL-003",
  "AL-007",
  "AL-008",
  "AL-009",
  "AL-014",
  "AL-015",
  "AL-016",
  "AL-021",
  "AL-023",
  "AL-024",
  "AL-025",
  "AL-027",
  "AL-028",
  "AL-032",
  "AL-033",
  "AL-034",
  "AL-035",
];
describeGapPages("algebra2", GAP2_ALGEBRA_2, IDS);

// ───────────────────────────── 글자 읽기 ─────────────────────────────

/** `\log_{b} N` 을 소수로 바꾼 뒤 읽는다 — N 은 수 · `\sqrt{…}` · `\dfrac{…}{…}`. */
function value(tex: string, env: Record<string, number> = {}): number {
  const plain = tex
    .replace(/\^\{\\circ\}/g, "^\\circ")
    .replace(
      /\\log_\{(\d+)\} (\\sqrt\{\d+\}|\\dfrac\{\d+\}\{\d+\}|\d+(?![\d^x]))/g,
      (_m, b: string, n: string) =>
        `(${(Math.log(latexValue(n)) / Math.log(Number(b))).toFixed(13)})`,
    );
  return latexValue(plain, env);
}
const unwrap = (s: string) => s.replace(/^\$|\$$/g, "");
function find(re: RegExp, text: string): string[] {
  const m = re.exec(text);
  if (!m) throw new Error(`못 읽었다 ${re}: ${text}`);
  return m.slice(1);
}
/** `45^{\circ}` 는 도, `\dfrac{\pi}{4}` 는 라디안 — 라디안으로 돌려준다. */
const angle = (tex: string): number =>
  tex.endsWith("^{\\circ}")
    ? (Number(tex.replace("^{\\circ}", "")) * Math.PI) / 180
    : value(tex);

const near = (a: number, b: number, tol = 1e-7) =>
  Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** 유형마다 씨앗 80개 — 읽어 낸 값이 답과 같고, 오답 넷은 값까지 다르다. */
function each(
  id: string,
  solve: (p: GapProblem) => number,
  tol = 1e-7,
  after?: (all: GapProblem[]) => void,
) {
  it(`${id} 검산`, () => {
    const e = GAP2_ALGEBRA_2.find((x) => x.rpmType === id)!;
    const all: GapProblem[] = [];
    for (let i = 0; i < 80; i += 1) {
      const p = makeGap(e, i * 17 + 1);
      all.push(p);
      const ans = value(unwrap(p.answer));
      const got = solve(p);
      expect(near(got, ans, tol), `${p.content}\n답 ${ans} / 검산 ${got}`).toBe(
        true,
      );
      const vals = [ans, ...(p.distractors ?? []).map((d) => value(unwrap(d)))];
      vals.forEach((v, a) =>
        vals.slice(a + 1).forEach((w) => {
          expect(near(v, w, 1e-6), `${p.content}\n${vals.join(" ")}`).toBe(
            false,
          );
        }),
      );
      // 근호 · π 답은 공용 오답 경로가 못 흔든다 — 생성기가 오답을 직접 낸다.
      if (/sqrt|pi/.test(p.answer)) expect(p.distractors).toHaveLength(4);
    }
    after?.(all);
  });
}

/** 연속함수 `f` 가 `(lo, hi)` 에서 0 이 되는 자리를 모두 — 부호가 바뀌는 칸을 반씩 좁힌다. */
function zeros(
  f: (t: number) => number,
  lo: number,
  hi: number,
  n = 4001,
): number[] {
  const out: number[] = [];
  const at = (i: number) => lo + ((hi - lo) * (i + 0.5)) / n;
  for (let i = 0; i + 1 < n; i += 1) {
    let [a, b] = [at(i), at(i + 1)];
    if (f(a) * f(b) > 0) continue;
    for (let k = 0; k < 60; k += 1) {
      const m = (a + b) / 2;
      if (f(a) * f(m) <= 0) b = m;
      else a = m;
    }
    out.push((a + b) / 2);
  }
  return out;
}
/** 모든 풀이가 같은 값을 줄 때만 그 값. */
function only(xs: readonly number[]): number {
  expect(xs.length).toBeGreaterThan(0);
  for (const x of xs) expect(near(x, xs[0]!, 1e-6), xs.join(" ")).toBe(true);
  return xs[0]!;
}

// ───────────────────────────── 삼각형을 좌표로 ─────────────────────────────

type P = readonly [number, number];
type Tri = Record<"A" | "B" | "C", P>;
const dist = (p: P, r: P) => Math.hypot(p[0] - r[0], p[1] - r[1]);
const areaOf = ({ A, B, C }: Tri) =>
  Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
/** 두 수직이등분선의 교점까지의 거리. */
function circumradius({ A, B, C }: Tri): number {
  const [bx, by, cx, cy] = [B[0] - A[0], B[1] - A[1], C[0] - A[0], C[1] - A[1]];
  const d = 2 * (bx * cy - by * cx);
  const ux = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d;
  const uy = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d;
  return Math.hypot(ux, uy);
}
const scaled = (t: Tri, k: number): Tri => ({
  A: [t.A[0] * k, t.A[1] * k],
  B: [t.B[0] * k, t.B[1] * k],
  C: [t.C[0] * k, t.C[1] * k],
});
/** 두 각으로 모양을 세운다 — A(0,0), B(1,0) 에서 그은 두 반직선의 교점이 C. */
function fromAngles(ang: Partial<Record<"A" | "B" | "C", number>>): Tri {
  const A = ang.A ?? Math.PI - ang.B! - ang.C!;
  const B = ang.B ?? Math.PI - ang.A! - ang.C!;
  const x = Math.tan(B) / (Math.tan(A) + Math.tan(B));
  // 직각은 나오지 않는다(생성기가 거른다) — 나오면 값이 어긋나 빨개진다.
  return { A: [0, 0], B: [1, 0], C: [x, x * Math.tan(A)] };
}
const fromSides = (a: number, b: number, c: number): Tri => {
  const x = (b * b + c * c - a * a) / (2 * c);
  return { A: [0, 0], B: [c, 0], C: [x, Math.sqrt(b * b - x * x)] };
};
type Key = keyof Tri;
const sideOf = (t: Tri, name: string) =>
  dist(t[name[0] as Key], t[name[1] as Key]);
const main = (s: string) => s.split("(단,")[0]!;
/** 발문이 준 변 — `\overline{\mathrm{AB}}=…` 와 `a=…`. */
function sidesIn(content: string): [string, number][] {
  const c = main(content);
  const LETTER: Record<string, string> = { a: "BC", b: "CA", c: "AB" };
  return [
    ...[...c.matchAll(/\$\\overline\{\\mathrm\{(\w\w)\}\}=([^$]+)\$/g)].map(
      (m): [string, number] => [m[1]!, value(m[2]!)],
    ),
    ...[...c.matchAll(/\$([abc])=([^$]+)\$/g)].map((m): [string, number] => [
      LETTER[m[1]!]!,
      value(m[2]!),
    ]),
  ];
}
function anglesInText(content: string): Partial<Record<Key, number>> {
  const out: Partial<Record<Key, number>> = {};
  for (const m of main(content).matchAll(
    /\$\\angle\\mathrm\{([ABC])\}=([^$]+)\$/g,
  ))
    out[m[1] as Key] = angle(m[2]!);
  return out;
}
/** 두 각과 한 변. */
function triFromTwoAngles(content: string): Tri {
  const ang = anglesInText(content);
  expect(Object.keys(ang)).toHaveLength(2);
  const given = sidesIn(content);
  expect(given).toHaveLength(1);
  const t = fromAngles(ang);
  return scaled(t, given[0]![1] / sideOf(t, given[0]![0]));
}
/** 두 변과 끼인각 — 각의 꼭짓점을 원점에 둔다. */
function triFromSas(content: string): Tri {
  const [[v, th]] = Object.entries(anglesInText(content)) as [[Key, number]];
  const given = sidesIn(content);
  expect(given).toHaveLength(2);
  const t: Record<string, P> = { [v]: [0, 0] };
  given.forEach(([name, len], i) => {
    expect(name).toContain(v);
    t[name.replace(v, "")] =
      i === 0 ? [len, 0] : [len * Math.cos(th), len * Math.sin(th)];
  });
  return t as Tri;
}
function triFromSides(content: string): Tri {
  const s = Object.fromEntries(sidesIn(content)) as Record<string, number>;
  return fromSides(s.BC!, s.CA!, s.AB!);
}

// ───────────────────────────── 검산 ─────────────────────────────

const trig = (tex: string, t: number): number => {
  const [s, c] = [Math.sin(t), Math.cos(t)];
  const v = {
    "\\sin\\theta": s,
    "\\cos\\theta": c,
    "\\tan\\theta": s / c,
    "\\sin\\theta+\\cos\\theta": s + c,
    "\\sin\\theta-\\cos\\theta": s - c,
    "\\sin\\theta\\cos\\theta": s * c,
  }[tex];
  if (v === undefined) throw new Error(`모르는 식 ${tex}`);
  return v;
};

describe("algebra2 — 값", () => {
  each(
    "AL-003",
    (p) => {
      const [r, t] = find(
        /길이가 \$(\d+)\$이고 중심각의 크기가 \$([^$]+)\$/,
        p.content,
      );
      const [R, th] = [Number(r), value(t!)];
      expect(th).toBeLessThan(2 * Math.PI);
      // 호를 잘게 나눈 현과 삼각형을 더한다.
      const n = 20000;
      let [arc, area] = [0, 0];
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [(th * i) / n, (th * (i + 1)) / n];
        const A: P = [R * Math.cos(a), R * Math.sin(a)];
        const B: P = [R * Math.cos(b), R * Math.sin(b)];
        arc += dist(A, B);
        area += (A[0] * B[1] - A[1] * B[0]) / 2;
      }
      return p.content.includes("호의 길이를") ? arc : area;
    },
    1e-6,
  );

  each("AL-007", (p) => {
    const [lo, hi, b, how] = find(
      /^\$(.+)<\\theta<(.+?)\$이고 각 .*각 \$(\d+)\\theta\$를 나타내는 동경이 (일치(?=할 때)|.+?대칭(?=일 때))/,
      p.content,
    );
    const [sx, sy] = how!.includes("원점")
      ? [-1, -1]
      : how!.includes("$x$축")
        ? [1, -1]
        : how!.includes("$y$축")
          ? [-1, 1]
          : [1, 1];
    // 옮긴 동경과의 «엇갈림»(외적)이 0 이고 방향도 같은 자리.
    const target = (t: number): P => [sx * Math.cos(t), sy * Math.sin(t)];
    const B = Number(b);
    const cross = (t: number) =>
      target(t)[0] * Math.sin(B * t) - target(t)[1] * Math.cos(B * t);
    const dot = (t: number) =>
      target(t)[0] * Math.cos(B * t) + target(t)[1] * Math.sin(B * t);
    const sols = zeros(cross, value(lo!), value(hi!)).filter((t) => dot(t) > 0);
    if (!p.content.includes("모든 각")) expect(sols).toHaveLength(1);
    else expect(sols.length).toBeGreaterThan(1);
    return sols.reduce((a, t) => a + t, 0);
  });

  each(
    "AL-008",
    (p) => {
      const range = /^\$(.+)<\\theta<(.+?)\$이고/.exec(p.content);
      const [given, v, ask] = find(
        /\$(\\sin[^$=]+)=([^$]+)\$일 때, \$([^$]+)\$의/,
        p.content,
      );
      const K = value(v!);
      const [lo, hi] = range
        ? [value(range[1]!), value(range[2]!)]
        : [0, 2 * Math.PI];
      return only(
        zeros((t) => trig(given!, t) - K, lo, hi).map((t) => trig(ask!, t)),
      );
    },
    1e-6,
    (all) => {
      const range = all.filter((p) => p.content.includes("<\\theta<"));
      expect(range.length).toBeGreaterThan(10);
      expect(all.length - range.length).toBeGreaterThan(10);
    },
  );

  each("AL-009", (p) => {
    const [quad, given, v, ask] = find(
      /제\$(\d)\$사분면의 각이고 \$(\\\w+\\theta)=([^$]+)\$일 때, \$([^$]+)\$의/,
      p.content,
    );
    const lo = ((Number(quad) - 1) * Math.PI) / 2;
    return only(
      zeros((t) => trig(given!, t) - value(v!), lo, lo + Math.PI / 2).map((t) =>
        trig(ask!, t),
      ),
    );
  });

  each(
    "AL-014",
    (p) => value(find(/^\$([^$]+)\$의 값을/, p.content)[0]!),
    1e-7,
    (all) => {
      // 밑이 정말 둘 이상 섞였다.
      for (const p of all)
        expect(
          new Set([...p.content.matchAll(/\\log_\{(\d+)\}/g)].map((m) => m[1]))
            .size,
          p.content,
        ).toBeGreaterThan(1);
      expect(all.some((p) => p.content.includes("\\dfrac{1}{\\log"))).toBe(
        true,
      );
    },
  );

  each("AL-015", (p) => {
    const [a, exp, tail, base, arg, d, ask] = find(
      /함수 \$y=(\d)\^\{([^}]+)\}([+-]\d)\$의 .*\$m\$만큼 .* \$y=\\log_\{(\d)\} (.+?)\$의 그래프를 \$x\$축의 방향으로 \$([^$]+)\$만큼.*일 때, .*?\$(m\+n|mn|m)\$의 값/,
      p.content,
    );
    expect(a).toBe(base);
    const f = (x: number) => Number(a) ** value(exp!, { x }) + Number(tail);
    const g = (x: number) => Math.log(value(arg!, { x })) / Math.log(Number(a));
    const hits: number[] = [];
    const ns =
      d === "n" ? Array.from({ length: 41 }, (_, i) => i - 20) : [Number(d)];
    for (let m = -20; m <= 20; m += 0.5)
      for (const n of ns) {
        // 점 (x, f(x−m)) 을 y=x 에 접은 점이 옮긴 로그 그래프 위에 있는가.
        const on = [0.3, 1.1, 2.7].every((x) => {
          const u = f(x - m) - n;
          return u > 0 && near(g(u), x);
        });
        if (on) hits.push(ask === "m" ? m : ask === "mn" ? m * n : m + n);
      }
    expect(hits, p.content).toHaveLength(1);
    return hits[0]!;
  });

  each("AL-016", (p) =>
    sideOf(
      triFromTwoAngles(p.content),
      find(/에서 \$\\overline\{\\mathrm\{(\w\w)\}\}\$의 길이/, p.content)[0]!,
    ),
  );

  each(
    "AL-021",
    (p) => {
      const pts = (p.figureSpec as { points: Record<string, P> }).points;
      const [A, B, C, D] = [pts.A!, pts.B!, pts.C!, pts.D!];
      const given = Object.fromEntries(sidesIn(p.content));
      const unit = dist(A, B) / given.AB!;
      if (given.AC) expect(near(dist(A, C) / unit, given.AC, 1e-4)).toBe(true);
      const turn = (X: P, Y: P) =>
        Math.acos(
          ((X[0] - A[0]) * (Y[0] - A[0]) + (X[1] - A[1]) * (Y[1] - A[1])) /
            dist(A, X) /
            dist(A, Y),
        );
      expect(near(turn(B, C), anglesInText(p.content).A!, 1e-4)).toBe(true);
      expect(near(turn(B, D), turn(D, C), 1e-4)).toBe(true);
      // 직각삼각형이면 넓이를 나누지 않고 바로 풀린다.
      const s = [dist(A, B), dist(B, C), dist(C, A)]
        .map((v) => (v / unit) ** 2)
        .sort((x, y) => x - y);
      expect(Math.abs(s[0]! + s[1]! - s[2]!), "직각삼각형").toBeGreaterThan(
        0.1,
      );
      expect(A[1]).toBeLessThan(B[1]); // 꼭짓점 A 가 위(엔진의 y 는 아래로 자란다)
      if (given.AD) {
        expect(near(dist(A, D) / unit, given.AD, 1e-4)).toBe(true);
        return dist(A, C) / unit;
      }
      // 묻는 길이가 그림에 적혀 있으면 안 된다.
      expect(JSON.stringify(p.figureSpec)).not.toContain("dAD");
      return dist(A, D) / unit;
    },
    1e-4,
  );

  each("AL-023", (p) => {
    const L = Number(find(/둘레의 길이가 \$(\d+)\$/, p.content)[0]);
    let best = { r: 0, S: -1 };
    for (let r = 0.125; r < L / 2; r += 0.125) {
      const th = (L - 2 * r) / r;
      if (th >= 2 * Math.PI) continue;
      const S = (Math.PI * r * r * th) / (2 * Math.PI);
      if (S > best.S) best = { r, S };
    }
    if (p.content.includes("최댓값")) return best.S;
    return p.content.includes("r+\\theta")
      ? best.r + (L - 2 * best.r) / best.r
      : best.r;
  });

  const heron = (p: GapProblem) => {
    const t = triFromSides(p.content);
    return p.content.includes("외접원") ? circumradius(t) : areaOf(t);
  };
  each("AL-024", heron, 1e-7, (all) => {
    const r = all.filter((p) => p.content.includes("외접원")).length;
    expect(r).toBeGreaterThan(20);
    expect(r).toBeLessThan(75);
  });
  each("AL-027", heron);

  each("AL-025", (p) => {
    const [x, y, ask] = find(
      /\(([-\d]+), ([-\d]+)\)\$.*라 할 때, \$([^$]+)\$의 값/,
      p.content,
    );
    return trig(ask!, Math.atan2(Number(y), Number(x)));
  });

  each("AL-028", (p) => {
    const [base, arg, v] = find(
      /^\$\\log_\{([^}]+)\} \((.+)\)\$.*모든 정수 \$([ax])\$/,
      p.content,
    );
    const ok: number[] = [];
    for (let n = -60; n <= 60; n += 1) {
      const [b, N] = [value(base!, { [v!]: n }), value(arg!, { [v!]: n })];
      if (b > 0 && b !== 1 && N > 0) ok.push(n);
    }
    // 밑이 1 이 되는 정수가 진수의 조건은 만족한다 — 빠뜨리면 틀린다.
    const one = Array.from({ length: 121 }, (_, i) => i - 60).filter(
      (n) => value(base!, { [v!]: n }) === 1 && value(arg!, { [v!]: n }) > 0,
    );
    expect(one, p.content).toHaveLength(1);
    return p.content.includes("개수")
      ? ok.length
      : ok.reduce((a, b) => a + b, 0);
  });

  each("AL-032", (p) => areaOf(triFromSas(p.content)));

  each(
    "AL-033",
    (p) => {
      const [a, b, c, ask] = find(
        /이차방정식 \$(\d+)x\^\{2\}([+-][\dk]*)x([+-][\dk]+)=0\$의 두 근이 .*, (상수|양수|음수) \$k\$/,
        p.content,
      );
      const coef = (t: string, k: number) =>
        /^[+-]$/.test(t)
          ? Number(`${t}1`)
          : t.endsWith("k")
            ? Number(`${t.slice(0, -1)}1`) * k
            : Number(t);
      // 두 근을 직접 구해 (근)²+(근)²=1 이 되는 k 를 훑어 찾는다.
      const gap = (k: number) => {
        const [A, B, C] = [Number(a), coef(b!, k), coef(c!, k)];
        const D = B * B - 4 * A * C;
        const r = [1, -1].map((s) => (-B + s * Math.sqrt(D)) / (2 * A));
        return r[0]! ** 2 + r[1]! ** 2 - 1;
      };
      const [lo, hi] =
        ask === "양수" ? [0, 90] : ask === "음수" ? [-90, 0] : [-40, 40];
      const ks = zeros(gap, lo, hi, 9001).filter(
        (k) => Math.abs(gap(k)) < 1e-6,
      );
      expect(ks, p.content).toHaveLength(1);
      return ks[0]!;
    },
    1e-6,
    (all) =>
      expect(
        new Set(all.map((p) => /양수|음수|상수/.exec(p.content)![0])),
      ).toEqual(new Set(["양수", "음수", "상수"])),
  );

  each(
    "AL-034",
    (p) => {
      const t = triFromTwoAngles(p.content);
      if (p.content.includes("외접원")) return Math.PI * circumradius(t) ** 2;
      const ask = find(/일 때, \$([abc])\$의 값/, p.content)[0]!;
      return sideOf(t, { a: "BC", b: "CA", c: "AB" }[ask]!);
    },
    1e-7,
    (all) => {
      const n = all.filter((p) => p.content.includes("외접원")).length;
      expect(n).toBeGreaterThan(20);
      expect(n).toBeLessThan(60);
    },
  );

  const oneSide = (p: GapProblem) => sidesIn(p.content).length === 1;
  const circle = (p: GapProblem) => {
    if (oneSide(p)) {
      // 한 변과 그 대각 — 남은 두 각을 아무렇게나 나눠도 외접원은 같다.
      const [[v, th]] = Object.entries(anglesInText(p.content)) as [
        [Key, number],
      ];
      const [[name, len]] = sidesIn(p.content) as [[string, number]];
      expect(name).not.toContain(v);
      expect(p.solution).not.toContain("코사인법칙");
      const [u, w] = (["A", "B", "C"] as const).filter((x) => x !== v);
      const areas = [0.3, 0.4].map((part) => {
        const rest = Math.PI - th;
        const t = fromAngles({
          [v]: th,
          [u!]: part * rest,
          [w!]: (1 - part) * rest,
        });
        return Math.PI * circumradius(scaled(t, len / sideOf(t, name))) ** 2;
      });
      return only(areas);
    }
    // 두 변과 끼인각 — 코사인법칙과 사인법칙을 다 써야 풀린다.
    const t = triFromSas(p.content);
    const R = circumradius(t);
    // 지름이 한 변이면(직각삼각형) 사인법칙이 필요 없다.
    for (const s of ["AB", "BC", "CA"])
      expect(near(sideOf(t, s), 2 * R, 1e-4), "직각삼각형").toBe(false);
    expect(p.solution).toContain("코사인법칙");
    expect(p.solution).toContain(" 사인법칙");
    const area = R ** 2;
    for (let q0 = 1; q0 < 200; q0 += 1)
      if (near(area * q0, Math.round(area * q0)))
        return q0 + Math.round(area * q0);
    throw new Error(`분수로 못 읽었다: ${area}`);
  };
  each("AL-035", circle, 1e-7, (all) => {
    // 제목의 꼴(한 변과 그 대각)이 절반 이상이고, 두 변을 주는 꼴도 나온다.
    const n = all.filter(oneSide).length;
    expect(n).toBeGreaterThanOrEqual(all.length / 2);
    expect(all.length - n).toBeGreaterThan(10);
    for (const p of all)
      expect(p.difficulty, p.content).toBe(oneSide(p) ? "기본" : "심화하");
  });

  it("해설 — 끝에 답이 있고, 이어 쓴 등식의 값이 서로 같다", () => {
    let checked = 0;
    for (const e of GAP2_ALGEBRA_2)
      for (let i = 0; i < 60; i += 1) {
        const p = makeGap(e, i * 13 + 5);
        const lines = p.solution.split("\n");
        expect(lines[lines.length - 1], p.solution).toContain(unwrap(p.answer));
        for (const [, tex] of p.solution.matchAll(/\$([^$]+)\$/g)) {
          const vals: number[] = [];
          for (const part of tex!.split("=")) {
            try {
              vals.push(value(part));
            } catch {
              // 문자가 든 조각은 값이 없다.
            }
          }
          if (vals.length < 2) continue;
          checked += 1;
          for (const v of vals)
            expect(near(v, vals[0]!, 1e-6), `${p.content}\n${tex}`).toBe(true);
        }
      }
    // 읽을 수 있는 등식이 실제로 이만큼 견주어졌다(2026-12-22 실측 1,247).
    expect(checked).toBeGreaterThan(1000);
  });
});
