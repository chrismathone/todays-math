/**
 * 고등 보강 2차 공통수학 둘째 묶음 19유형의 값 검산.
 *
 * 발문 글자에서 수를 다시 읽어 생성기와 다른 길로 답을 낸다 — 이차방정식은 근의 공식,
 * 명제는 모든 집합 배치와 격자의 전수 확인, 최대 · 최소는 탐색, 범위는 표본마다 교점 세기.
 */
import { describe, expect, it } from "vitest";

import { GAP2_COMMON_2 } from "@/lib/high/gap2/common2";
import { type GapProblem, describeGapPages, makeGap } from "../helpers/gapPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

describeGapPages(
  "common2",
  GAP2_COMMON_2,
  "003 007 012 020 026 037 042 051 052 055 060 061 062 065 068 073 076 083 090"
    .split(" ")
    .map((n) => `H1-${n}`),
);

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 13 + 5);
const MARKS = "①②③④⑤";
const JAMO = "ㄱㄴㄷㄹㅁ";

function each(id: string, check: (p: GapProblem, where: string) => void) {
  const e = GAP2_COMMON_2.find((x) => x.rpmType === id);
  if (!e) throw new Error(`없는 유형 ${id}`);
  for (const seed of SEEDS) {
    const p = makeGap(e, seed);
    check(p, `${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`);
  }
}
/** 정규식의 묶음들 — 안 맞으면 던진다. */
function read(re: RegExp, text: string): string[] {
  const m = re.exec(text);
  if (!m) throw new Error(`못 읽는다 ${re}: ${text}`);
  return m.slice(1);
}
const bare = (t: string) => t.trim().replace(/^\$|\$$/g, "");
const close = (a: number, b: number, tol = 1e-6) =>
  Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
/** 정답이 `want` 이고 오답은 값까지 정답 · 서로와 다르다. */
function same(p: GapProblem, want: number, where: string, tol = 1e-6) {
  const got = latexValue(bare(p.answer));
  expect(close(got, want, tol), `${where}\n검산 ${want}`).toBe(true);
  const all = [got, ...(p.distractors ?? []).map((d) => latexValue(bare(d)))];
  expect(new Set(all.map((v) => v.toFixed(6))).size, where).toBe(all.length);
}
const askOf = (p: GapProblem) =>
  read(/\$([^$]+)\$의 값을 구하시오/, p.content)[0]!;

/** `L=R` 을 `x` 의 이차식으로 읽은 계수 [이차, 일차, 상수]. */
function quad(eq: string, env: Record<string, number> = {}) {
  const [l, r] = eq.split("=") as [string, string];
  const at = (x: number) =>
    latexValue(l, { ...env, x }) - latexValue(r, { ...env, x });
  const [m, z, o] = [at(-1), at(0), at(1)];
  return [(o + m) / 2 - z, (o - m) / 2, z] as const;
}
const discOf = ([a, b, c]: readonly [number, number, number]) =>
  b * b - 4 * a * c;

type C = readonly [number, number];
const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
const cmul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const cdiv = (a: C, b: C): C => {
  const n = b[0] ** 2 + b[1] ** 2;
  return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n];
};
const csqrt = (v: number): C =>
  v >= 0 ? [Math.sqrt(v), 0] : [0, Math.sqrt(-v)];
function rootsOf(k: readonly [number, number, number]): [C, C] {
  const [a, b] = k;
  const r = csqrt(discOf(k));
  return [
    [(-b + r[0]) / (2 * a), r[1] / (2 * a)],
    [(-b - r[0]) / (2 * a), -r[1] / (2 * a)],
  ];
}
const firstEq = (p: GapProblem) => read(/방정식 \$([^$]+)\$/, p.content)[0]!;

/** `①`~`⑤` 줄에서 참인 것이 정답 하나뿐이다. */
function onlyOne(p: GapProblem, truth: (t: string) => boolean, where: string) {
  const got = p.content
    .split("\n")
    .filter((l) => MARKS.includes(l[0]!))
    .map((l) => truth(l.slice(2)));
  expect(got, where).toEqual([...MARKS].map((m) => m === p.answer));
}
/** `ㄱ.` 줄의 참거짓을 모은 것이 정답 선지와 같고, 다른 선지와는 다르다. */
function boxed(p: GapProblem, truth: (t: string) => boolean, where: string) {
  const lines = p.content.split("\n");
  const right = lines
    .filter((l) => JAMO.includes(l[0]!) && l[1] === ".")
    .filter((l) => truth(l.slice(3)))
    .map((l) => l[0])
    .join(", ");
  const hit = lines.filter(
    (l) => MARKS.includes(l[0]!) && l.slice(2) === right,
  );
  expect(
    hit.map((l) => l[0]),
    `${where}\n검산 ${right}`,
  ).toEqual([p.answer]);
  // 보기 하나의 참거짓만 알아서는 선택지가 하나로 안 좁혀진다
  const options = lines.filter((l) => MARKS.includes(l[0]!));
  expect(options.filter((o) => o.length === 3).length, where).toBeLessThan(3);
  for (const j of [...JAMO].filter((c) => p.content.includes(`\n${c}. `)))
    expect(
      options.filter((o) => o.includes(j) === right.includes(j)).length,
      `${where}\n${j}`,
    ).toBeGreaterThan(1);
}

describe("common2 — 이차방정식", () => {
  it("H1-003 근을 구해 대입한다", () => {
    each("H1-003", (p, w) => {
      const [x, y] = rootsOf(quad(firstEq(p)));
      const v = askOf(p).includes("dfrac")
        ? cadd(cdiv([1, 0], x), cdiv([1, 0], y))
        : cadd(cmul(x, x), cmul(y, y));
      expect(Math.abs(v[1]), w).toBeLessThan(1e-9);
      same(p, v[0], w);
    });
  });

  it("H1-037 정수를 하나씩 넣어 판별식의 부호를 본다", () => {
    each("H1-037", (p, w) => {
      const eq = firstEq(p);
      const [v, word] = read(/정수 \$([a-z])\$의 (최댓값|최솟값)/, p.content);
      const hits: number[] = [];
      for (let k = -60; k <= 60; k += 1)
        if (discOf(quad(eq, { [v!]: k })) < -1e-9) hits.push(k);
      const max = word === "최댓값";
      expect(hits.includes(max ? -60 : 60), w).toBe(true);
      expect(hits.includes(max ? 60 : -60), w).toBe(false);
      same(p, max ? Math.max(...hits) : Math.min(...hits), w);
    });
  });

  it("H1-055 두 근의 합과 곱을 새 방정식에 대입한다", () => {
    each("H1-055", (p, w) => {
      const [x, y] = rootsOf(quad(firstEq(p)));
      const s = cadd(x, y)[0];
      const m = cmul(x, y)[0];
      const lead = Number(read(/계수가 \$(\d+)\$인/, p.content)[0]);
      const fits = (t: string) => {
        const [a, b, c] = quad(bare(t));
        return close(a, lead) && close(-b / a, s + m) && close(c / a, s * m);
      };
      expect(fits(p.answer), w).toBe(true);
      const [a, b, c] = quad(bare(p.answer));
      for (const r of [s, m])
        expect(a * r * r + b * r + c, w).toBeCloseTo(0, 6);
      expect((p.distractors ?? []).some(fits), w).toBe(false);
    });
  });

  it("H1-065 허근을 대입해 실수부와 허수부를 0 으로 놓는다", () => {
    each("H1-065", (p, w) => {
      const root = read(/한 근이 \$([^$]+)\$/, p.content)[0]!;
      const re = latexValue(root, { i: 0 });
      const im = latexValue(root, { i: 1 }) - re;
      expect(Math.abs(im), w).toBeGreaterThan(0.5);
      const lead = quad(firstEq(p), { a: 0, b: 0 })[0];
      const z2 = cmul([re, im], [re, im]);
      const a = (-lead * z2[1]) / im;
      const b = -lead * z2[0] - a * re;
      same(p, latexValue(askOf(p), { a, b }), w);
    });
  });

  it("H1-073 문자에 여러 값을 넣어도 판별식이 0 인 상수는 하나뿐이다", () => {
    each("H1-073", (p, w) => {
      const eq = firstEq(p);
      const v = read(/실수 \$([a-z])\$의 값에 관계없이/, p.content)[0]!;
      const D = (a: number, b: number, t: number) =>
        discOf(quad(eq, { a, b, [v]: t }));
      const found: [number, number][] = [];
      for (let a = -12; a <= 12; a += 0.5) {
        const d0 = D(a, 0, 0);
        const b = -d0 / (D(a, 1, 0) - d0);
        if ([1, 2, -3].every((t) => Math.abs(D(a, b, t)) < 1e-6))
          found.push([a, b]);
      }
      expect(found.length, w).toBe(1);
      const [a, b] = found[0]!;
      same(p, latexValue(askOf(p), { a, b }), w);
    });
  });

  it("H1-090 판별식의 부호로 고른다", () => {
    each("H1-090", (p, w) => {
      const real = p.content.startsWith("실근");
      boxed(p, (t) => discOf(quad(bare(t))) >= -1e-9 === real, w);
    });
  });
});

// ───────── 집합 식 읽기 — 칸 여덟의 비트로 ─────────
type Model = { U: number; sets: Record<string, number> };
/** 벤 다이어그램의 여덟 칸 가운데 어느 칸에 원소가 있는가의 모든 경우. */
const MODELS: Model[] = Array.from({ length: 256 }, (_, U) => ({
  U,
  sets: Object.fromEntries(
    [..."PQR"].map((n, v) => [
      n,
      [0, 1, 2, 3, 4, 5, 6, 7].reduce(
        (m, atom) => ((atom >> v) & 1 ? m | (1 << atom) : m),
        0,
      ) & U,
    ]),
  ),
}));
function setValue(tex: string, m: Model): number {
  const t = tex.trim();
  if (t === "U") return m.U;
  if (t === "\\varnothing") return 0;
  const [, a, ac, op, b, bc] =
    /^([PQR])(\^\{C\})?(?:(\\cap |\\cup |-)([PQR])(\^\{C\})?)?$/.exec(t) ?? [];
  if (!a) throw new Error(`집합을 못 읽는다: ${tex}`);
  const one = (n: string, c?: string) => (c ? m.U & ~m.sets[n]! : m.sets[n]!);
  const x = one(a, ac);
  if (!op || !b) return x;
  const y = one(b, bc);
  return op === "-" ? x & ~y : op.startsWith("\\cap") ? x & y : x | y;
}
function setHolds(tex: string, m: Model): boolean {
  const sub = tex.includes("\\subset");
  const [l, r] = tex.split(sub ? "\\subset" : "=") as [string, string];
  const [x, y] = [setValue(l, m), setValue(r, m)];
  return sub ? (x & ~y) === 0 : x === y;
}
/** 발문의 명제들이(`only` 를 주면 그 하나만) 모두 참인 배치. */
function allowed(content: string, only?: number): Model[] {
  const rules = [
    ...content.matchAll(/\$(\\sim )?([pqr])\\to (\\sim )?([pqr])\$/g),
  ].map((m) => {
    const lit = (neg: string | undefined, c: string) =>
      `${c.toUpperCase()}${neg ? "^{C}" : ""}`;
    return `${lit(m[1], m[2]!)}\\subset ${lit(m[3], m[4]!)}`;
  });
  expect(rules.length, content).toBeGreaterThan(0);
  const used = only === undefined ? rules : [rules[only]!];
  return MODELS.filter((m) => used.every((r) => setHolds(r, m)));
}
/** 발문의 `p\to \sim q` 들을 모두 참으로 만드는 배치에서 늘 성립하는가. */
function alwaysTrue(content: string) {
  const ok = allowed(content);
  return (t: string) => ok.every((m) => setHolds(bare(t), m));
}
/** 집합 식 보기끼리 동치가 아니다 — 거짓 보기는 전제 아래에서도 서로 다르다. */
function noTwins(content: string, where: string) {
  const items = content
    .split("\n")
    .map((l) => /^(?:[ㄱ-ㅁ]\.|[①-⑤]) (\$.+\$)$/.exec(l)?.[1])
    .filter((t) => t !== undefined)
    .map(bare);
  expect(items.length, where).toBeGreaterThanOrEqual(4);
  const row = (t: string, ms: readonly Model[]) =>
    ms.map((m) => Number(setHolds(t, m))).join("");
  const ok = allowed(content);
  expect(new Set(items.map((t) => row(t, MODELS))).size, where).toBe(
    items.length,
  );
  const wrong = items.map((t) => row(t, ok)).filter((r) => r.includes("0"));
  expect(new Set(wrong).size, where).toBe(wrong.length);
}
/** 단서에는 쓰인 문자만 있고, 약수 · 배수가 있으면 정수이다. */
function honestClause(content: string, where: string) {
  const items = content
    .split("\n")
    .filter((l) => l.includes("$p$: "))
    .join("\n");
  const stem = content.split("\n").find((l) => l.includes("조건 $p$가"))!;
  const kind = /약수|배수/.test(items) ? "정수" : "실수";
  expect(stem.includes(kind), where).toBe(true);
  expect(stem.includes(kind === "정수" ? "실수" : "정수"), where).toBe(false);
  expect(stem.includes("$x$"), where).toBe(items.includes("x"));
  expect(stem.includes("$y$"), where).toBe(items.includes("y"));
}

// ───────── 조건 읽기 — 격자의 모든 점에서 ─────────
const XS = [...Array.from({ length: 33 }, (_, i) => i - 8), -1.5, 0.5, 1.5];
const YS = [...Array.from({ length: 21 }, (_, i) => i - 8), -1.5, 0.5, 1.5];
const POINTS = XS.flatMap((x) => YS.map((y) => ({ x, y })));
const table = new Map<string, boolean[]>();
function truthTable(cond: string): boolean[] {
  const hit = table.get(cond);
  if (hit) return hit;
  const num = /^\$x\$는 \$(\d+)\$의 (양의 약수|배수)$/.exec(cond);
  const at = (e: { x: number; y: number }): boolean => {
    if (num) {
      const n = Number(num[1]);
      return num[2] === "배수" ? e.x % n === 0 : e.x > 0 && n % e.x === 0;
    }
    if (cond.includes(" 또는 "))
      return cond.split(" 또는 ").some((c) => latexHolds(bare(c), e));
    return cond.split("이고 ").every((c) => latexHolds(bare(c), e));
  };
  const out = POINTS.map(at);
  table.set(cond, out);
  return out;
}
function oneWay(content: string) {
  const enough = content.includes("충분조건이지만 필요조건은 아닌");
  expect(enough || content.includes("필요조건이지만 충분조건은 아닌")).toBe(
    true,
  );
  return (t: string) => {
    const [a, b] = read(/^\$p\$: (.+), \$q\$: (.+)$/, t).map(truthTable);
    const pq = a!.every((v, i) => !v || b![i]);
    const qp = b!.every((v, i) => !v || a![i]);
    return enough ? pq && !qp : qp && !pq;
  };
}

describe("common2 — 명제", () => {
  it("H1-020 모든 집합 배치에서 늘 참인 식을 모은다", () => {
    each("H1-020", (p, w) => boxed(p, alwaysTrue(p.content), w));
  });
  it("H1-061 모든 집합 배치에서 늘 참인 식은 하나다", () => {
    each("H1-061", (p, w) => onlyOne(p, alwaysTrue(p.content), w));
  });
  it("H1-020 두 명제를 이어 써야만 참인 보기가 있다", () => {
    each("H1-020", (p, w) => {
      const [both, one, two] = [undefined, 0, 1].map((i) =>
        allowed(p.content, i),
      );
      const holds = (t: string, ms: readonly Model[]) =>
        ms.every((m) => setHolds(t, m));
      const chained = p.content
        .split("\n")
        .filter((l) => /^[ㄱ-ㅁ]\. /.test(l))
        .map((l) => bare(l.slice(3)))
        .filter((t) => holds(t, both!) && !holds(t, one!) && !holds(t, two!));
      expect(chained.length, w).toBeGreaterThan(0);
    });
  });
  it("H1-076 반대 방향만 성립하는 오답이 있다", () => {
    each("H1-076", (p, w) => {
      const [a, b] = ["충분조건이지만 필요조건은", "필요조건이지만 충분조건은"];
      const flipped = p.content.includes(a!)
        ? p.content.replace(a!, b!)
        : p.content.replace(b!, a!);
      const hit = p.content
        .split("\n")
        .filter((l) => MARKS.includes(l[0]!))
        .filter((l) => oneWay(flipped)(l.slice(2)));
      expect(hit.length, w).toBeGreaterThan(0);
    });
  });
  it("H1-020 · H1-061 보기끼리 동치가 아니다", () => {
    for (const id of ["H1-020", "H1-061"])
      each(id, (p, w) => noTwins(p.content, w));
  });
  it("H1-062 격자의 모든 점에서 두 방향을 본다", () => {
    each("H1-062", (p, w) => boxed(p, oneWay(p.content), w));
  });
  it("H1-076 한쪽 방향만 참인 쌍은 하나다", () => {
    each("H1-076", (p, w) => onlyOne(p, oneWay(p.content), w));
  });
  it("H1-062 · H1-076 단서가 실제로 쓰인 문자와 수의 종류에 맞다", () => {
    for (const id of ["H1-062", "H1-076"])
      each(id, (p, w) => honestClause(p.content, w));
  });

  it("H1-051 식의 값을 훑어 최솟값과 그 자리를 찾는다", () => {
    each("H1-051", (p, w) => {
      const [h, expr] = read(/^\$x>(-?\d+)\$일 때, \$([^$]+)\$/, p.content);
      const f = (x: number) => latexValue(expr!, { x });
      let lo = Number(h) + 1e-6;
      let hi = Number(h) + 60;
      for (let i = 0; i < 90; i += 1) {
        const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
        if (f(a) < f(b)) hi = b;
        else lo = a;
      }
      const a = (lo + hi) / 2;
      for (const d of [0.01, 0.5, 3, 20])
        expect(f(a + d), w).toBeGreaterThan(f(a));
      same(p, latexValue(askOf(p), { a, b: f(a) }), w, 1e-4);
    });
  });
});

describe("common2 — 다항식 · 복소수", () => {
  it("H1-007 두 수를 실제로 찾아 대입한다", () => {
    each("H1-007", (p, w) => {
      const [x, y, s, given, v, ask] = read(
        /두 실수 \$(\w)\$, \$(\w)\$에 대하여 \$[^=$]+=(-?\d+)\$, \$([^=$]+)=(-?\d+)\$일 때, \$([^$]+)\$의 값/,
        p.content,
      );
      const S = Number(s);
      const at = (t: string, d: number) =>
        latexValue(t, { [x!]: S / 2 + d, [y!]: S / 2 - d });
      const target = Number(v);
      // 합이 같으면 거듭제곱의 합은 두 수의 차에 따라 한쪽으로만 변한다
      let lo = 0;
      let hi = 40;
      const up = at(given!, hi) > at(given!, lo);
      expect(at(given!, 0) < target, w).toBe(up);
      for (let i = 0; i < 100; i += 1) {
        const mid = (lo + hi) / 2;
        if (at(given!, mid) < target === up) lo = mid;
        else hi = mid;
      }
      same(p, at(ask!, lo), w);
    });
  });

  it("H1-012 두 문자에 수를 넣어 견준다", () => {
    each("H1-012", (p, w) => {
      const [A, B, ask] = read(
        /\$A=([^$]+)\$, \$B=([^$]+)\$에 대하여 \$([^$]+)\$/,
        p.content,
      );
      const pts = [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
        { x: 2, y: -3 },
      ];
      const fits = (t: string) =>
        pts.every((e) =>
          close(
            latexValue(bare(t), e),
            latexValue(ask!.toLowerCase(), {
              a: latexValue(A!, e),
              b: latexValue(B!, e),
            }),
          ),
        );
      expect(fits(p.answer), w).toBe(true);
      expect((p.distractors ?? []).some(fits), w).toBe(false);
    });
  });

  it("H1-026 음수의 제곱근을 허수로 읽어 계산한다", () => {
    each("H1-026", (p, w) => {
      const [expr] = read(/^\$([^=]+)=a\+bi\$/, p.content);
      let sum: C = [0, 0];
      let used = "";
      for (const m of expr!.matchAll(
        /([+-]?)(?:\\dfrac\{\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\}|\\sqrt\{(-?\d+)\}\\sqrt\{(-?\d+)\})/g,
      )) {
        used += m[0];
        const v = m[2]
          ? cdiv(csqrt(Number(m[2])), csqrt(Number(m[3])))
          : cmul(csqrt(Number(m[4])), csqrt(Number(m[5])));
        sum = cadd(sum, cmul([m[1] === "-" ? -1 : 1, 0], v));
      }
      expect(used, w).toBe(expr);
      same(p, latexValue(askOf(p), { a: sum[0], b: sum[1] }), w);
    });
  });

  it("H1-083 함숫값에서 계수를 되찾는다", () => {
    /** 정수 점 일곱의 값에서 다항식(6차 이하)의 계수 — 연립방정식을 푼다. */
    const coefs = (f: (x: number) => number): number[] => {
      const m = [-3, -2, -1, 0, 1, 2, 3].map((x) => [
        ...[0, 1, 2, 3, 4, 5, 6].map((k) => x ** k),
        f(x),
      ]);
      for (let c = 0; c < 7; c += 1) {
        const piv = m.findIndex((r, i) => i >= c && Math.abs(r[c]!) > 1e-9);
        [m[c], m[piv]] = [m[piv]!, m[c]!];
        m.forEach((r, i) => {
          if (i === c) return;
          const k = r[c]! / m[c]![c]!;
          m[i] = r.map((v, j) => v - k * m[c]![j]!);
        });
      }
      return m.map((r, i) => r[7]! / r[i]!);
    };
    each("H1-083", (p, w) => {
      const [expr, pw] = read(
        /다항식 \$([^$]+)\$의 전개식에서 \$x(?:\^\{(\d)\})?\$의 계수/,
        p.content,
      );
      const k = Number(pw ?? 1);
      const at = (a: number) => coefs((x) => latexValue(expr!, { x, a }))[k]!;
      const given = /계수가 \$(-?\d+)\$일 때/.exec(p.content);
      if (!given) return same(p, at(0), w);
      const [c0, c1] = [at(0), at(1)];
      return same(p, (Number(given[1]) - c0) / (c1 - c0), w);
    });
  });
});

describe("common2 — 원 · 무리함수", () => {
  it("H1-042 정수를 하나씩 넣어 만나는 점을 센다", () => {
    each("H1-042", (p, w) => {
      const [circle, line] = read(
        /원 \$([^$]+)\$[과와] 직선 \$([^$]+)\$/,
        p.content,
      );
      const val = (eq: string, e: Record<string, number>) => {
        const [l, r] = eq.split("=") as [string, string];
        return latexValue(l, e) - latexValue(r, e);
      };
      const two = p.content.includes("서로 다른 두 점");
      const L = (x: number, y: number, k: number) => val(line!, { x, y, k });
      let count = 0;
      for (let k = -60; k <= 60; k += 1) {
        const z = L(0, 0, k);
        const [a, b] = [L(1, 0, k) - z, L(0, 1, k) - z];
        const n = a * a + b * b;
        // 직선 위의 점을 한 매개변수로 놓고 원의 식에 넣는다
        const on = (t: number) =>
          val(circle!, { x: (-z * a) / n + b * t, y: (-z * b) / n - a * t });
        const [m, o, q] = [on(-1), on(0), on(1)];
        const D = ((q - m) / 2) ** 2 - 4 * ((q + m) / 2 - o) * o;
        if (two ? D > 1e-6 : D > -1e-6) count += 1;
      }
      same(p, count, w);
    });
  });

  it("H1-052 일반형에서 가운데와 그 자리의 값을 읽는다", () => {
    each("H1-052", (p, w) => {
      const eq = read(/원 \$([^=$]+)=0\$/, p.content)[0]!;
      const F = (x: number, y: number) => latexValue(eq, { x, y });
      const lead = (F(1, 0) + F(-1, 0)) / 2 - F(0, 0);
      const a = -(F(1, 0) - F(-1, 0)) / 4 / lead;
      const b = -(F(0, 1) - F(0, -1)) / 4 / lead;
      const r = Math.sqrt(-F(a, b) / lead);
      for (const t of [0, 1, 2.5])
        expect(F(a + r * Math.cos(t), b + r * Math.sin(t)), w).toBeCloseTo(
          0,
          6,
        );
      same(p, latexValue(askOf(p), { a, b, r }), w);
    });
  });

  it("H1-060 상수를 하나씩 넣어 알려 준 극값에 맞는 것을 찾는다", () => {
    each("H1-060", (p, w) => {
      const [lo, hi, f, w1, known, w2, v] = read(
        /\\\{x\\mid (-?\d+)\\le x\\le (-?\d+)\\\}\$인 함수 \$y=([^$]+)\$의 (\S+)이 \$(-?\d+)\$일 때, 이 함수의 (\S+)을 구하시오\. \(단, \$([a-z])\$/,
        p.content,
      );
      const [l, h] = [Number(lo), Number(hi)];
      const found: number[] = [];
      for (let c = -60; c <= 60; c += 1) {
        const ys = Array.from({ length: 41 }, (_, i) =>
          latexValue(f!, { x: l + ((h - l) * i) / 40, [v!]: c }),
        );
        if (ys.some((y) => Number.isNaN(y))) continue;
        const [mn, mx] = [Math.min(...ys), Math.max(...ys)];
        if (close(w1 === "최솟값" ? mn : mx, Number(known)))
          found.push(w2 === "최솟값" ? mn : mx);
      }
      expect(found.length, w).toBe(1);
      same(p, found[0]!, w);
    });
  });

  it("H1-068 k 를 옮겨 가며 두 그래프의 교점을 센다", () => {
    const member = (t: string, k: number) => {
      const parts = bare(t).split(/(\\le|<|>)/);
      return parts.every((_, i) =>
        i % 2 === 0
          ? true
          : latexHolds(`${parts[i - 1]}${parts[i]}${parts[i + 1]}`, { k }),
      );
    };
    each("H1-068", (p, w) => {
      const f = read(/f\(x\)=([^$]+)\$/, p.content)[0]!;
      const [, rad, out] = /^\\sqrt\{([^{}]+)\}(.+)$/.exec(f)!;
      const count = (k: number) => {
        const c = latexValue(rad!, { x: 0, k });
        const m = latexValue(rad!, { x: 1, k }) - c;
        const up = latexValue(out!.replace(/^\+/, ""), { k });
        // 그래프 위의 점 ((t²-c)/m, t+up) 이 역함수의 그래프에도 있는가
        const g = (t: number) => t + up - (t * t - c) / m;
        let n = Math.abs(g(0)) < 1e-9 ? 1 : 0;
        for (let t = 1e-5; t < 15; t += 0.01)
          if (g(t) * g(t + 0.01) < 0) n += 1;
        return n;
      };
      const [L, H] = read(/^(.+)<k\\le (.+)$/, bare(p.answer)).map((t) =>
        latexValue(t),
      ) as [number, number];
      const ks = [L - 1, L - 0.02, L, L + 0.02, (L + H) / 2, H - 0.02, H];
      ks.push(H + 0.02, H + 0.2, H + 1);
      const truth = ks.map((k) => count(k) === 2);
      const says = (t: string) => ks.map((k) => member(t, k));
      expect(says(p.answer), w).toEqual(truth);
      for (const d of p.distractors ?? [])
        expect(says(d), w).not.toEqual(truth);
    });
  });
});
