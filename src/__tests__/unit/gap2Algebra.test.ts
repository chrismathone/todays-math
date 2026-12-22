/**
 * 고등 보강 2차(대수 18유형) 값 검산 — 수는 **발문 글자**에서 다시 읽고, 답은 생성기와 다른 길
 * (첫째항 · 공차 · 공비 훑기, 항을 하나씩 늘어놓아 더하기, 부호가 바뀌는 자리 찾기)로 낸다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_ALGEBRA } from "@/lib/high/gap2/algebra";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";

const IDS = [
  "AL-001",
  "AL-002",
  "AL-004",
  "AL-005",
  "AL-010",
  "AL-017",
  "AL-019",
  "AL-020",
  "AL-026",
  "AL-029",
  "AL-031",
  "AL-036",
  "AL-037",
  "AL-038",
  "AL-039",
  "AL-041",
  "AL-042",
  "AL-043",
];
describeGapPages("algebra", GAP2_ALGEBRA, IDS);

// ───────────────────────── 읽는 연장 ─────────────────────────

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7 + 1);
const near = (a: number, b: number, eps = 1e-8) =>
  Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const spansOf = (s: string) =>
  [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1] ?? "");
function grab(s: string, re: RegExp): string[] {
  const m = re.exec(s);
  if (!m) throw new Error(`못 읽었다 ${re}: ${s}`);
  return m.slice(1).map((x) => x ?? "");
}
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const total = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

/** 세제곱근 같은 `\sqrt[n]{…}` 까지 읽는다 — 안쪽부터 값으로 바꾼다. */
function value(tex: string, env: Record<string, number> = {}): number {
  let s = strip(tex);
  for (;;) {
    const m = /\\sqrt\[(\d+)\]\{((?:[^{}]|\{[^{}]*\})*)\}/.exec(s);
    if (!m) break;
    const [n, x] = [Number(m[1]), value(m[2] ?? "", env)];
    if (x < 0 && n % 2 === 0) throw new Error(`음수의 짝수 제곱근: ${tex}`);
    const r = Math.sign(x) * Math.abs(x) ** (1 / n);
    s = s.replace(m[0], `(${r.toFixed(15)})`);
  }
  return latexValue(s, env);
}

type Seq = (n: number) => number;
/** `a_{3}` · `a_{k+1}` 을 수열의 값으로 바꿔 읽는다. */
function withSeq(
  tex: string,
  seqs: Record<string, Seq>,
  env: Record<string, number> = {},
): number {
  const s = tex.replace(/([ab])_\{([^{}]+)\}/g, (_all, name, index) => {
    const seq = seqs[String(name)];
    if (!seq) throw new Error(`모르는 수열 ${name}`);
    return `(${seq(latexValue(String(index), env)).toFixed(14)})`;
  });
  return value(s, env);
}
/** `\sum_{k=m}^{N} 식` */
function readSum(tex: string) {
  const [from, to, body] = grab(
    tex,
    /^\\sum_\{k=(\d+)\}\^\{(\d+|n)\}(.+)$/,
  ) as [string, string, string];
  return { from: Number(from), to, body };
}

function each(id: string, check: (p: GapProblem) => void, seeds = SEEDS) {
  const e = GAP2_ALGEBRA.find((x) => x.rpmType === id);
  if (!e) throw new Error(`없는 유형: ${id}`);
  for (const seed of seeds) {
    const p = makeGap(e, seed);
    try {
      check(p);
    } catch (err) {
      throw new Error(`${id} 씨앗 ${seed}\n${p.content}\n답 ${p.answer}`, {
        cause: err,
      });
    }
  }
}
function expectValue(p: GapProblem, want: number) {
  const got = value(p.answer);
  expect(near(got, want), `${got} ≠ ${want}`).toBe(true);
  for (const d of p.distractors ?? [])
    expect(near(value(d), want), `오답 ${d}`).toBe(false);
}
const only = <T>(xs: readonly T[]): T => {
  expect(xs).toHaveLength(1);
  return xs[0]!;
};
/** 발문 끝 「$…$의 값을 구하시오」 */
const asked = (p: GapProblem) =>
  grab(p.content, /\$([^$]+)\$의 값을 구하시오\.$/)[0]!;

/** 발문의 `a_{…}=수` 조건(또는 「제i항이 v」)을 모두 만족시키는 등차수열을 훑어 찾는다. */
function arithmeticOf(content: string): { a: number; d: number } {
  const fixed = /첫째항이 \$(-?\d+)\$, 공차가 \$(-?\d+)\$/.exec(content);
  if (fixed) return { a: Number(fixed[1]), d: Number(fixed[2]) };
  const conds = spansOf(content)
    .map((s) => /^(a_\{\d+\}(?:\+a_\{\d+\})*)=(-?\d+)$/.exec(s))
    .flatMap((m) => (m ? [[m[1]!, Number(m[2])] as const] : []));
  for (const m of content.matchAll(/제\$(\d+)\$항이 \$(-?\d+)\$/g))
    conds.push([`a_{${m[1]}}`, Number(m[2])]);
  expect(conds.length).toBe(2);
  const need = conds.map(([tex, v]) => ({
    at: [...tex.matchAll(/\d+/g)].map((m) => Number(m[0])),
    v,
  }));
  const found: { a: number; d: number }[] = [];
  for (let a = -120; a <= 120; a += 1)
    for (let d = -12; d <= 12; d += 1)
      if (need.every((c) => total(c.at.map((i) => a + (i - 1) * d)) === c.v))
        found.push({ a, d });
  return only(found);
}

/** 공비 후보 — 분모 · 분자가 6 이하인 유리수 */
const RATIOS = [
  ...new Set(
    range(-6, 6).flatMap((n) => range(1, 6).map((d) => (n === 0 ? 1 : n / d))),
  ),
];
const geoList = (a: number, r: number, n: number) => {
  const out = [a];
  while (out.length < n) out.push(out[out.length - 1]! * r);
  return out;
};
/** `x` 의 `n`제곱근 중 실수 — 후보를 다시 거듭제곱해 확인한다. */
const realRootCount = (x: number, n: number) => {
  const t = Math.abs(x) ** (1 / n);
  return [...new Set([t, -t].map((y) => (y === 0 ? 0 : y)))].filter((y) =>
    near(y ** n, x),
  ).length;
};
/** `S_{n}=…` 을 읽어 이웃한 합의 차로 항을 낸다. */
function termsFromSum(content: string): Seq {
  const [S] = grab(content, /\$S_\{n\}=([^$]+)\$일 때/) as [string];
  const sum = (n: number) => latexValue(S, { n });
  return (n) => (n === 1 ? sum(1) : sum(n) - sum(n - 1));
}

// ───────────────────────── 값 ─────────────────────────

describe("algebra — 값", () => {
  it("AL-001 합이 맞는 두 수열을 실제로 세워 더한다", () => {
    each("AL-001", (p) => {
      const conds = spansOf(p.content)
        .filter((s) => s.startsWith("\\sum") && /=-?\d+$/.test(s))
        .map((s) => {
          const i = s.lastIndexOf("=");
          return { ...readSum(s.slice(0, i)), v: Number(s.slice(i + 1)) };
        });
      expect(conds).toHaveLength(2);
      const N = Number(conds[0]!.to);
      const flat = (body: string, x: number, y: number) =>
        total(
          range(1, N).map(() =>
            withSeq(body, { a: () => x, b: () => y }, { k: 1 }),
          ),
        );
      // 각 조건은 (A, B) 의 일차식이다 — 계수를 넣어 보고 읽는다.
      const rows = conds.map(({ body, v }) => {
        const c = flat(body, 0, 0);
        return [flat(body, 1, 0) - c, flat(body, 0, 1) - c, v - c] as const;
      });
      const [[a1, b1, c1], [a2, b2, c2]] = [rows[0]!, rows[1]!];
      const det = a1 * b2 - a2 * b1;
      expect(Math.abs(det)).toBeGreaterThan(1e-9);
      const [x, y] = [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
      // 들쭉날쭉하지만 합은 같은 수열
      const bump = (n: number) => (n === N ? -((N - 1) * N) / 2 : n);
      const target = readSum(asked(p));
      expect(Number(target.to)).toBe(N);
      expectValue(
        p,
        total(
          range(1, N).map((k) =>
            withSeq(
              target.body,
              { a: (n) => x + bump(n), b: (n) => y - 2 * bump(n) },
              { k },
            ),
          ),
        ),
      );
    });
  });

  it("AL-002 · AL-031 · AL-038 첫째항과 공차를 훑어 찾는다", () => {
    each("AL-002", (p) => {
      const { a, d } = arithmeticOf(p.content);
      expect(d).not.toBe(0);
      expectValue(p, withSeq(asked(p), { a: (n) => a + (n - 1) * d }));
    });
    each("AL-031", (p) => {
      const { a, d } = arithmeticOf(p.content);
      const at: Seq = (n) => a + (n - 1) * d;
      if (p.content.includes("일반항")) {
        const same = (tex: string) =>
          range(1, 9).every((n) =>
            near(latexValue(strip(tex).replace("a_{n}=", ""), { n }), at(n)),
          );
        expect(same(p.answer)).toBe(true);
        expect(p.distractors?.some(same)).toBe(false);
        return;
      }
      const eq = /\$a_\{m\}=(-?\d+)\$/.exec(p.content);
      if (eq) {
        const v = Number(eq[1]);
        return expectValue(p, only(range(1, 200).filter((n) => at(n) === v)));
      }
      const cmp = /\$a_\{n\}([<>])0\$/.exec(p.content);
      if (cmp) {
        const ok = (n: number) => (cmp[1] === "<" ? at(n) < 0 : at(n) > 0);
        return expectValue(p, range(1, 200).find(ok)!);
      }
      expectValue(p, withSeq(asked(p), { a: at }));
    });
    each("AL-038", (p) => {
      const { a, d } = arithmeticOf(p.content);
      const [N] = grab(p.content, /\\cdots \+\|a_\{(\d+)\}\|\$/);
      const xs = range(1, Number(N)).map((n) => a + (n - 1) * d);
      expect(xs.some((x) => x > 0) && xs.some((x) => x < 0)).toBe(true);
      expectValue(p, total(xs.map(Math.abs)));
    });
  });

  it("AL-004 · AL-026 공비를 훑어 항을 늘어놓는다", () => {
    each("AL-004", (p) => {
      const conds = [...p.content.matchAll(/\$S_\{(\d+)\}=(-?\d+)\$/g)].map(
        (m) => [Number(m[1]), Number(m[2])] as const,
      );
      const [[n1, s1], [n2, s2]] = [conds[0]!, conds[1]!];
      const positive = p.content.includes("모든 항이 양수");
      const S = (a: number, r: number, n: number) => total(geoList(a, r, n));
      const fits = RATIOS.filter((r) => !positive || r > 0)
        .filter((r) => Math.abs(S(1, r, n1)) > 1e-9)
        .map((r) => ({ r, a: s1 / S(1, r, n1) }))
        .filter(({ a, r }) => near(S(a, r, n2), s2));
      const { a, r } = only(fits);
      const [kind, m] = grab(asked(p), /^([aS])_\{(\d+)\}$/) as [
        string,
        string,
      ];
      const xs = geoList(a, r, Number(m));
      expectValue(p, kind === "S" ? total(xs) : xs[xs.length - 1]!);
    });
    each("AL-026", (p) => {
      const [i, V] = grab(p.content, /\$a_\{(\d+)\}=(\d+)\$/).map(Number);
      const [lhs, R] = grab(p.content, /, \$(\\dfrac\{a.+)=([^=$]+)\$일 때/);
      // 두 항의 비만 묻는다 — 세 항의 합의 비가 섞이면 난이도가 갈린다.
      expect(lhs).toMatch(/^\\dfrac\{a_\{\d+\}\}\{a_\{\d+\}\}$/);
      expect(p.difficulty).toBe("기본");
      const positive = p.content.includes("모든 항이 양수");
      const seq =
        (r: number): Seq =>
        (n) =>
          V! * r ** (n - i!);
      const r = only(
        RATIOS.filter((x) => !positive || x > 0).filter((x) => {
          const [top, bottom] = grab(lhs!, /^\\dfrac\{(.+\})\}\{(a.+)\}$/);
          return near(
            withSeq(top!, { a: seq(x) }) / withSeq(bottom!, { a: seq(x) }),
            value(R!),
            1e-7,
          );
        }),
      );
      expectValue(p, withSeq(asked(p), { a: seq(r) }));
    });
  });

  it("AL-005 등비 조건의 부호가 바뀌는 자리를 훑는다", () => {
    each("AL-005", (p) => {
      const triples = [
        ...p.content.matchAll(
          /세 수 ([^가-힣]+?)[이가] 이 순서대로 등([차비])수열/g,
        ),
      ].map((m) => ({
        xs: spansOf(m[1]!).flatMap((s) => s.split(", ")),
        kind: m[2],
      }));
      const [ap, gp] = [
        triples.find((t) => t.kind === "차")!,
        triples.find((t) => t.kind === "비")!,
      ];
      const read = (t: string, a: number, b: number) =>
        t === "a" ? a : t === "b" ? b : Number(t);
      const AP = (a: number, b: number) => {
        const [u, v, w] = ap.xs.map((t) => read(t, a, b));
        return 2 * v! - u! - w!;
      };
      const aOf = (b: number) => -AP(0, b) / (AP(1, b) - AP(0, b));
      const G = (b: number) => {
        const [u, v, w] = gp.xs.map((t) => read(t, aOf(b), b));
        return v! * v! - u! * w!;
      };
      const roots: number[] = [];
      const step = 0.0137;
      for (let b = -120.005; b < 120; b += step) {
        if (G(b) * G(b + step) > 0) continue;
        let [lo, hi] = [b, b + step];
        for (let t = 0; t < 60; t += 1) {
          const mid = (lo + hi) / 2;
          if (G(lo) * G(mid) <= 0) hi = mid;
          else lo = mid;
        }
        roots.push(lo);
      }
      const pairs = roots
        .map((b) => [aOf(b), b] as const)
        .filter(([a, b]) => !p.content.includes("두 양수") || (a > 0 && b > 0));
      const sums = pairs.map(([a, b]) => a + b);
      if (p.content.includes("최댓값")) {
        expect(sums).toHaveLength(2);
        expectValue(p, Math.max(...sums));
      } else expectValue(p, only(sums));
    });
  });

  it("AL-010 거듭제곱근을 소수로 계산한다", () => {
    each("AL-010", (p) => {
      expectValue(p, value(asked(p)));
      // 두 수를 한 번 곱하면 끝나는 문항이 아니다.
      expect(asked(p)).toMatch(/\\div|[+-]\d*\\sqrt/);
      // 정답 근호 안에 n제곱인 약수가 남아 있지 않다.
      const left = /\\sqrt\[(\d)\]\{(\d+)\}/.exec(p.answer);
      if (left)
        expect(
          range(2, 9).some((t) => Number(left[2]) % t ** Number(left[1]) === 0),
        ).toBe(false);
    });
  });

  it("AL-017 공비를 이분법으로 찾아 항을 더한다", () => {
    const PART =
      /첫째항부터 제\$(\d+)\$항까지의 합|제\$(\d+)\$항부터 제\$(\d+)\$항까지의 합/g;
    each("AL-017", (p) => {
      const parts = [...p.content.matchAll(PART)].map((m) =>
        m[1]
          ? ([1, Number(m[1])] as const)
          : ([Number(m[2]), Number(m[3])] as const),
      );
      expect(parts).toHaveLength(3);
      const [v1, v2] = [...p.content.matchAll(/합이 \$(\d+)\$/g)].map((m) =>
        Number(m[1]),
      );
      const part = (r: number, [u, w]: readonly [number, number]) =>
        total(geoList(1, r, w).slice(u - 1));
      const ratio = (r: number) => part(r, parts[1]!) / part(r, parts[0]!);
      let [lo, hi] = [1e-3, 20];
      for (let i = 0; i < 100; i += 1) {
        const mid = (lo + hi) / 2;
        if (ratio(mid) < v2! / v1!) lo = mid;
        else hi = mid;
      }
      expect(near(lo, 1, 1e-6)).toBe(false);
      expectValue(p, (v1! / part(lo, parts[0]!)) * part(lo, parts[2]!));
    });
  });

  it("AL-019 · AL-020 합의 차로 항을 낸다", () => {
    each("AL-019", (p) => {
      const a = termsFromSum(p.content);
      const { from, to, body } = readSum(asked(p));
      expect(body).toBe("\\dfrac{1}{a_{k}a_{k+1}}");
      expectValue(
        p,
        total(range(from, Number(to)).map((k) => 1 / (a(k) * a(k + 1)))),
      );
    });
    each("AL-020", (p) => {
      const a = termsFromSum(p.content);
      // 첫째항이 나머지 항의 규칙에서 벗어나야 이 유형이다.
      expect(near(a(2) - a(1), a(3) - a(2))).toBe(false);
      const idx = [...asked(p).matchAll(/a_\{(\d+)\}/g)].map((m) =>
        Number(m[1]),
      );
      expect(idx[0]).toBe(1);
      expectValue(p, total(idx.map(a)));
    });
  });

  it("AL-029 · AL-043 실수인 거듭제곱근을 하나씩 센다", () => {
    each("AL-029", (p) => {
      const [g] = grab(p.content, /대하여 \$([^$]+)\$의 \$n\$제곱근/) as [
        string,
      ];
      const f = (n: number) => realRootCount(latexValue(g, { n }), n);
      const upTo = (n: number) => total(range(2, n).map(f));
      const find = /\+f\(k\)=(\d+)\$/.exec(p.content);
      if (!find) {
        const [N] = grab(p.content, /\+f\((\d+)\)\$의 값을/);
        return expectValue(p, upTo(Number(N)));
      }
      const ks = range(2, 90).filter((k) => upTo(k) === Number(find[1]));
      expect(p.content.includes("모든 자연수 $k$의 값의 합")).toBe(
        ks.length > 1,
      );
      expectValue(p, total(ks));
    });
    const ORDER: Record<string, number> = { 세: 3, 네: 4, 여섯: 6 };
    const sums = new Map<string, number>();
    each("AL-043", (p) => {
      sums.set(p.answer, (sums.get(p.answer) ?? 0) + 1);
      const many = /^(세|네|다섯) 수 (.+?) 각각에/.exec(p.content);
      if (many) {
        const xs = spansOf(many[2]!).map((s) => value(s));
        expect(xs).toHaveLength({ 세: 3, 네: 4, 다섯: 5 }[many[1]!]!);
        // 값이 같은 수를 다른 꼴로 두 번 늘어놓지 않는다.
        expect(new Set(xs.map((x) => x.toFixed(9))).size).toBe(xs.length);
        const count = (n: number) => total(xs.map((x) => realRootCount(x, n)));
        return expectValue(p, count(3) + count(4));
      }
      const items = [
        ...p.content.matchAll(
          /\$([^$]+)\$의 (세|네|여섯)제곱근 중에서 실수인 것의 개수를 \$([abc])\$/g,
        ),
      ];
      expect(items.map((m) => m[3]).join("+")).toBe(asked(p));
      expectValue(
        p,
        total(items.map((m) => realRootCount(value(m[1]!), ORDER[m[2]!]!))),
      );
    });
    expect(sums.size, "답의 가짓수").toBeGreaterThanOrEqual(8);
    expect(Math.max(...sums.values()), "한 답에 몰림").toBeLessThan(
      SEEDS.length / 3,
    );
  });

  it("AL-036 관계식으로 다음 항을 하나씩 푼다", () => {
    each("AL-036", (p) => {
      const [a1] = grab(p.content, /\$a_\{1\}=(-?\d+)\$/);
      const [lhs, rhs] = grab(
        p.content,
        /\$(a_\{n\+1\}(?:\+a_\{n\})?)=([^$]+)\$ \(/,
      ) as [string, string];
      const xs = [Number(a1)];
      for (let n = 1; n < 6; n += 1) {
        const gap = (next: number) => {
          const a: Seq = (i) => (i === n + 1 ? next : xs[i - 1]!);
          return withSeq(lhs, { a }, { n }) - withSeq(rhs, { a }, { n });
        };
        xs.push(-gap(0) / (gap(1) - gap(0)));
      }
      expectValue(p, withSeq(asked(p), { a: (i) => xs[i - 1]! }));
    });
  });

  it("AL-037 증명의 식에 수를 넣어 빈칸을 되찾는다", () => {
    const NA = "\\boxed{\\text{(나)}}";
    const DA = "\\boxed{\\text{(다)}}";
    each("AL-037", (p) => {
      const lines = p.content.split("\n");
      const [left, cmp, right] = grab(
        lines[1]!,
        /^\$(.+\{(?:n|\(n\+1\))\^\{2\}\})([<>])([^$]+)\$ \$\\cdots\$ ㉠$/,
      ) as [string, string, string];
      const from = p.content.includes("n\\ge 2") ? 2 : 1;
      const shift = left.includes("(n+1)") ? 1 : 0;
      const L = (n: number) =>
        (left.startsWith("1+") ? 1 : 0) +
        total(range(2, n + shift).map((j) => 1 / (j * j)));
      const R = (n: number) => latexValue(right, { n });
      for (const n of range(from, 40))
        expect(cmp === "<" ? L(n) < R(n) : L(n) > R(n), `n=${n}`).toBe(true);
      const [first] = grab(p.content, /\(우변\)\$=([^$]+)\$/);
      expect(near(value(first!), R(from))).toBe(true);
      const f = (k: number) => L(k + 1) - L(k);
      const [ident] = grab(p.content, /이때 \$([^$]+?)[<>]0\$이므로/) as [
        string,
      ];
      const cut = ident.lastIndexOf("=");
      const g = (k: number) => {
        const lhs = latexValue(
          ident.slice(0, cut).replaceAll(NA, `(${f(k).toFixed(16)})`),
          { k },
        );
        const slope = latexValue(ident.slice(cut + 1).replace(DA, "(1)"), {
          k,
        });
        return lhs / slope;
      };
      const ask = asked(p)
        .replace(
          /([fg])\((\d+)\)/g,
          (_a, name, n) => `(${(name === "f" ? f : g)(Number(n)).toFixed(15)})`,
        )
        .replace("p", `(${L(from)})`);
      const got = value(p.answer);
      expect(near(got, latexValue(ask), 1e-6), `${got} ≠ ${ask}`).toBe(true);
    });
  });

  it("AL-039 넣은 개수를 하나씩 늘려 본다", () => {
    const kinds = new Set<string>();
    each("AL-039", (p) => {
      const [x, y] = grab(
        p.content,
        /두 수 \$(-?\d+)\$[과와] \$(-?\d+)\$ 사이/,
      ).map(Number) as [number, number];
      const row = grab(
        p.content,
        /수열 \$(-?\d+)\$, \$a_\{1\}\$.*?\$a_\{n\}\$, \$(-?\d+)\$/,
      );
      expect(row.map(Number)).toEqual([x, y]);
      // 단원이 «등비수열»이다 — 등차수열로 푸는 문항은 나오지 않는다.
      expect(p.content).toContain("등비수열");
      expect(p.content).not.toMatch(/등차|공차/);
      const step = /공비가 \$([^$]+)\$/.exec(p.content);
      const product = /수의 곱이 \$(\d+)\^\{(\d+)\}\$일 때/.exec(p.content);
      const cond = /이룬다\. \$(a_\{\d+\})=([^$]+)\$일 때/.exec(p.content);
      kinds.add(
        step
          ? "공비"
          : product
            ? "곱"
            : cond![2]!.includes("a_")
              ? "관계"
              : "항",
      );
      if (!step) expect(p.content).toContain("$n$개의 양수를");
      const fits = range(3, 60).filter((n) => {
        if (step) {
          const s = value(step[1]!);
          let v = x;
          for (let i = 0; i <= n; i += 1) v *= s;
          return near(v, y);
        }
        // 양 끝이 정해지면 양수인 공비는 하나다.
        const a: Seq = (i) => x * (y / x) ** (i / (n + 1));
        if (product)
          return near(
            total(range(1, n).map((i) => Math.log(a(i)))),
            Number(product[2]) * Math.log(Number(product[1])),
          );
        return near(withSeq(cond![1]!, { a }), withSeq(cond![2]!, { a }), 1e-7);
      });
      expectValue(p, only(fits));
    });
    expect(kinds).toEqual(new Set(["공비", "곱", "관계", "항"]));
  });

  it("AL-041 무리식을 소수로 더한다", () => {
    each("AL-041", (p) => {
      const g = /일반항이 \$a_\{n\}=([^$]+)\$/.exec(p.content);
      const { a, d } = g ? { a: 0, d: 0 } : arithmeticOf(p.content);
      const seq: Seq = g
        ? (n) => latexValue(g[1]!, { n })
        : (n) => a + (n - 1) * d;
      const upTo = (N: number) =>
        total(
          range(1, N).map(
            (k) => 1 / (Math.sqrt(seq(k)) + Math.sqrt(seq(k + 1))),
          ),
        );
      const back = /\\sum_\{k=1\}\^\{n\}[^$]+\}=([^$=]+)\$일 때/.exec(
        p.content,
      );
      if (back) {
        const V = value(back[1]!);
        return expectValue(
          p,
          only(range(1, 90).filter((n) => near(upTo(n), V))),
        );
      }
      expectValue(p, upTo(Number(readSum(asked(p)).to)));
    });
  });

  it("AL-042 이차방정식을 하나씩 풀어 더한다", () => {
    each("AL-042", (p) => {
      const [eq] = grab(p.content, /이차방정식 \$(.+?)=0\$의/) as [string];
      const { from, to, body } = readSum(asked(p));
      expect(body).toBe("(\\alpha_{k}^{2}+\\beta_{k}^{2})");
      expectValue(
        p,
        total(
          range(from, Number(to)).map((k) => {
            const F = (x: number) => latexValue(eq, { x, k });
            const c = F(0);
            const b = (F(1) - F(-1)) / 2;
            expect(near(F(1) - b - c, 1)).toBe(true);
            const D = b * b - 4 * c;
            expect(D).toBeGreaterThanOrEqual(0);
            const roots = [(-b + Math.sqrt(D)) / 2, (-b - Math.sqrt(D)) / 2];
            for (const x of roots) expect(Math.abs(F(x))).toBeLessThan(1e-6);
            return total(roots.map((x) => x * x));
          }),
        ),
      );
    });
  });

  it("해설의 수로만 된 등식은 모두 참이다", () => {
    let seen = 0;
    for (const id of IDS)
      each(id, (p) => {
        for (const span of spansOf(p.solution)) {
          if (/\\ge|\\le(?!ft)|<|>|\\ne|\\cdots|\\sum/.test(span)) continue;
          const sides = span
            .split("=")
            .filter(
              (s) =>
                s !== "" &&
                !/[a-zA-Z]/.test(
                  s.replace(/\\(?:dfrac|sqrt|times|div|left|right)/g, ""),
                ),
            );
          for (const s of sides.slice(1)) {
            seen += 1;
            expect(near(value(s), value(sides[0]!), 1e-7), span).toBe(true);
          }
        }
      });
    expect(seen).toBeGreaterThan(2000);
  });
});
