/**
 * 고등 보강 「확률과 통계」 · 「기하」 검산 — 발문 글자에서 수를 다시 읽어 **다른 길**로 답을 낸다.
 * 경우의 수 · 확률은 전수 열거, 회전은 그림의 좌표를 실제로 돌려서, 정규분포는 수치 적분으로 센다.
 */
import { describe, expect, it } from "vitest";

import { createRng } from "@/lib/elementary/rng";
import { finishHighProblem, keySalt } from "@/lib/high/generate";
import { GAP_PROBABILITY_GEOMETRY } from "@/lib/high/gap/probabilityGeometry";
import type { HighProblem } from "@/lib/high/types";

import { latexHolds, latexValue } from "../helpers/latexValue";

const SEEDS = Array.from({ length: 70 }, (_, i) => i * 7 + 1);
const value = (s: string): number =>
  latexValue(
    s.replace(/^\$|\$$/g, "").replace(/(\d+)!/g, (_, n) => `${fact(+n)}`),
  );
const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
const need = (re: RegExp, s: string): RegExpExecArray => {
  const m = re.exec(s);
  if (!m) throw new Error(`발문에서 못 읽었다 ${re}\n${s}`);
  return m;
};
/** `$12$` 하나로 된 수들 */
const ints = (s: string): number[] =>
  [...s.matchAll(/\$(-?\d+)\$/g)].map((m) => Number(m[1]));

/** `n` 가지 값을 `len` 자리에 — 전부 늘어놓는다. */
function* tuples(n: number, len: number): Generator<number[]> {
  const t = Array<number>(len).fill(0);
  for (;;) {
    yield t;
    let i = len - 1;
    while (i >= 0 && t[i] === n - 1) t[i--] = 0;
    if (i < 0) return;
    t[i]! += 1;
  }
}
const countIf = <T>(xs: Iterable<T>, ok: (x: T) => boolean): number => {
  let n = 0;
  for (const x of xs) if (ok(x)) n += 1;
  return n;
};
function* permutations(n: number): Generator<number[]> {
  const a = Array.from({ length: n }, (_, i) => i);
  const c = Array<number>(n).fill(0);
  yield a;
  for (let i = 0; i < n;) {
    if (c[i]! < i) {
      const j = i % 2 ? c[i]! : 0;
      [a[i], a[j]] = [a[j]!, a[i]!];
      yield a;
      c[i]! += 1;
      i = 0;
    } else c[i++] = 0;
  }
}

function each(id: string, check: (p: HighProblem) => number, section = "") {
  const entries = GAP_PROBABILITY_GEOMETRY.filter(
    (e) => e.rpmType === id && e.unitSection.includes(section),
  );
  it(`${id} ${section}`, () => {
    expect(entries).toHaveLength(1);
    const e = entries[0]!;
    for (const seed of SEEDS) {
      const p = finishHighProblem(
        e.handler(createRng(seed + keySalt(e.key))),
        id,
      );
      const where = `씨앗 ${seed}\n${p.content}\n${p.answer}`;
      const want = check(p);
      expect(
        Math.abs(value(p.answer) - want),
        `${where} ≠ ${want}`,
      ).toBeLessThan(1e-7);
      expect(p.distractors, where).toHaveLength(4);
      for (const d of p.distractors!) {
        expect(Math.abs(value(d) - want), `${where} 오답 ${d}`).toBeGreaterThan(
          1e-7,
        );
        if (/확률을 구|\\mathrm\{P\}\([^$]*\$의 값/.test(p.content)) {
          expect(value(d), where).toBeLessThan(1);
          expect(value(d), where).toBeGreaterThan(0);
        }
      }
      // 해설의 마지막 줄은 정답으로 끝난다.
      expect(p.solution.split("\n").at(-1), where).toContain(
        p.answer.slice(1, -1),
      );
    }
  }, 30_000);
}

/** 분포표를 읽는다 — 값과 확률 글자. */
function readTable(content: string): { xs: number[]; ps: string[] } {
  const m = need(
    /X&(.+?)&\\text\{합계\}\\\\\\hline .*?P\}\(X=x\)&(.+?)&1\\end/,
    content,
  );
  return { xs: m[1]!.split("&").map(Number), ps: m[2]!.split("&") };
}

/** 표준정규분포 — 심프슨 적분. */
function phi(a: number, b: number): number {
  const N = 400;
  const h = (b - a) / N;
  let s = 0;
  for (let i = 0; i <= N; i += 1) {
    const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2;
    s += w * Math.exp(-((a + i * h) ** 2) / 2);
  }
  return (s * h) / 3 / Math.sqrt(2 * Math.PI);
}

type Pt = [number, number];
type Spec = {
  points: Record<string, Pt | { x: number; y: number }>;
  segments: Record<string, Pt | { points: [string, string] }>;
  circles?: Record<string, { center: string; radius: number }>;
};
const at = (s: Spec, name: string): Pt => {
  const p = s.points[name]!;
  return Array.isArray(p) ? p : [p.x, p.y];
};
const segs = (s: Spec): [Pt, Pt][] =>
  Object.values(s.segments).map((v) => {
    const [a, b] = (Array.isArray(v) ? v : v.points) as unknown as [
      string,
      string,
    ];
    return [at(s, a), at(s, b)];
  });
const near = (a: Pt, b: Pt, eps = 0.1) =>
  Math.abs(a[0] - b[0]) < eps && Math.abs(a[1] - b[1]) < eps;
const spin = ([x, y]: Pt, [cx, cy]: Pt, t: number): Pt => [
  cx + (x - cx) * Math.cos(t) - (y - cy) * Math.sin(t),
  cy + (x - cx) * Math.sin(t) + (y - cy) * Math.cos(t),
];
/** 그림을 자기 자신에 겹치는 회전각들(0 제외 없이). */
function symmetries(s: Spec, center: Pt): number[] {
  const all = segs(s);
  const rings = Object.values(s.circles ?? {});
  const out: number[] = [];
  for (let d = 0; d < 2520; d += 1) {
    const t = (2 * Math.PI * d) / 2520;
    const okSeg = all.every(([a, b]) => {
      const [p, q] = [spin(a, center, t), spin(b, center, t)];
      return all.some(
        ([u, v]) => (near(p, u) && near(q, v)) || (near(p, v) && near(q, u)),
      );
    });
    const okRing = rings.every((c) => {
      const p = spin(at(s, c.center), center, t);
      return rings.some(
        (r) => r.radius === c.radius && near(p, at(s, r.center)),
      );
    });
    if (okSeg && okRing) out.push(t);
  }
  return out;
}

describe("확률과 통계", () => {
  each("PS-001", (p) => {
    // 네 칸의 도수를 늘어놓아 조건에 맞는 것을 찾는다.
    const given = [
      ...p.content.matchAll(
        /\\mathrm\{P\}\(([^)]*)\)=(\\dfrac\{\d+\}\{\d+\})/g,
      ),
    ].map((m) => [m[1]!, value(m[2]!)] as const);
    expect(given).toHaveLength(3);
    const found = new Set<string>();
    let ans = 0;
    for (let N = 4; N <= 60 && found.size === 0; N += 1)
      for (let x = 0; x < N; x += 1)
        for (let y = 1; x + y <= N; y += 1)
          for (let z = 0; x + y + z <= N; z += 1) {
            const v: Record<string, number> = {
              A: (x + y) / N,
              B: (y + z) / N,
              "A\\cap B": y / N,
              "B\\mid A": y / (x + y),
              "A\\mid B": y / (y + z),
            };
            if (given.every(([k, g]) => Math.abs(v[k]! - g) < 1e-9)) {
              ans = (x + y + z) / N;
              found.add(ans.toFixed(9));
            }
          }
    expect(found.size).toBe(1);
    return ans;
  });

  each("PS-005", (p) => {
    const vars = need(/순서쌍 \$\((\w), (\w), (\w), (\w)\)\$/, p.content).slice(
      1,
    );
    const [eq, cond] = [...p.content.matchAll(/^\([가나]\) \$(.+)\$$/gm)].map(
      (m) => m[1]!,
    );
    const n = Number(need(/=(\d+)$/, eq!)[1]);
    const lo = p.content.includes("자연수") ? 1 : 0;
    return countIf(tuples(n + 1, 4), (t) => {
      if (t.some((v) => v < lo) || t[0]! + t[1]! + t[2]! + t[3]! !== n)
        return false;
      const env = Object.fromEntries(vars.map((v, i) => [v, t[i]!]));
      return cond!.includes("\\ne")
        ? !latexHolds(cond!.replace("\\ne ", "="), env)
        : latexHolds(cond!, env);
    });
  });

  each("PS-006", (p) => {
    const { xs, ps } = readTable(p.content);
    const cell = (s: string, a: number) => latexValue(s, { a });
    const total = (a: number) => ps.reduce((s, c) => s + cell(c, a), 0);
    let [lo, hi] = [0, 1]; // 합은 a 에 대해 커지기만 한다 — 이분법
    for (let i = 0; i < 60; i += 1) {
      const mid = (lo + hi) / 2;
      if (total(mid) < 1) lo = mid;
      else hi = mid;
    }
    expect(xs.length).toBe(ps.length);
    for (const c of ps) expect(cell(c, lo)).toBeGreaterThan(0);
    const ev = /P\}\(X\\(ge|le) (\d+)\)\$의 값/.exec(p.content);
    if (!ev) return lo;
    return xs.reduce(
      (s, x, i) =>
        (ev[1] === "ge" ? x >= +ev[2]! : x <= +ev[2]!)
          ? s + cell(ps[i]!, lo)
          : s,
      0,
    );
  });

  const sets = (c: string) =>
    ["X", "Y"].map(
      (v) =>
        need(new RegExp(`\\$${v}=\\\\\\{([^}]*)\\\\\\}`), c)[1]!.split(", ")
          .length,
    );
  /** 발문의 `f(1)\le f(2)` 사슬이 참인가 */
  const chainOk = (chain: string, f: number[]) => {
    const at = [...chain.matchAll(/f\((\d)\)/g)].map((m) => f[+m[1]! - 1]!);
    const op = chain.match(/<|\\le/g)!;
    return op.every((o, i) =>
      o === "<" ? at[i]! < at[i + 1]! : at[i]! <= at[i + 1]!,
    );
  };

  each("PS-008", (p) => {
    const [m, k] = sets(p.content);
    const chain = need(/\(가\) \$([^$]+)\$/, p.content)[1]!;
    const par = need(/f\((\d)\)\+f\((\d)\)\$[은는] (짝수|홀수)/, p.content);
    const size = /치역의 원소의 개수는 \$(\d)\$/.exec(p.content);
    return countIf(
      tuples(k!, m!),
      (f) =>
        chainOk(chain, f) &&
        (f[+par[1]! - 1]! + f[+par[2]! - 1]!) % 2 ===
          (par[3] === "짝수" ? 0 : 1) &&
        (!size || new Set(f).size === +size[1]!),
    );
  });

  each("PS-012", (p) => {
    const H = (n: number, r: number) =>
      countIf(tuples(n, r), (t) =>
        t.every((v, i) => i === 0 || t[i - 1]! <= v),
      );
    const Pi = (n: number, r: number) => countIf(tuples(n, r), () => true);
    const sym = [
      ...p.content.matchAll(
        /([+-]?)\{\}_\{(\w+)\}(\\mathrm\{H\}|\\Pi)_\{(\d+)\}(?:=(\d+))?/g,
      ),
    ];
    expect(sym).toHaveLength(2);
    if (sym[0]![2] === "n") {
      const n = [2, 3, 4, 5, 6, 7, 8, 9].filter(
        (v) => H(v, +sym[0]![4]!) === +sym[0]![5]!,
      );
      expect(n).toHaveLength(1);
      return Pi(n[0]!, +sym[1]![4]!);
    }
    return sym.reduce((s, m) => {
      const v = (m[3] === "\\Pi" ? Pi : H)(+m[2]!, +m[4]!);
      return m[1] === "-" ? s - v : s + v;
    }, 0);
  });

  each("PS-016", (p) => {
    const N = Number(need(/부터 \$(\d+)\$까지/, p.content)[1]);
    const draw = Number(need(/임의로 \$(\d)\$/, p.content)[1]);
    const m = Number(need(/합이 \$(\d)\$의 배수/, p.content)[1]);
    let [good, all] = [0, 0];
    for (let mask = 0; mask < (draw === 2 ? N * N : N ** 3); mask += 1) {
      const t = [
        mask % N,
        Math.floor(mask / N) % N,
        Math.floor(mask / N / N),
      ].slice(0, draw);
      if (t.some((v, i) => i > 0 && t[i - 1]! >= v)) continue;
      all += 1;
      if (t.reduce((s, v) => s + v + 1, 0) % m === 0) good += 1;
    }
    return good / all;
  });

  each("PS-017", (p) => {
    const [m, k] = sets(p.content);
    const size = Number(need(/개수는 \$(\d)\$이다/, p.content)[1]);
    const chain = need(/\(나\) \$([^$]+)\$/, p.content)[1]!;
    return (
      countIf(
        tuples(k!, m!),
        (f) => new Set(f).size === size && chainOk(chain, f),
      ) /
      k! ** m!
    );
  });

  each("PS-018", (p) => {
    const [, m, s] = need(
      /평균이 \$(\d+)\$[^,]*, 표준편차가 \$(\d+)\$/,
      p.content,
    ).map(Number);
    const sym = /P\}\((?:(\d+)\\le )?X(?:\\(ge|le) (\d+))\)/.exec(p.content);
    let [lo, hi] = [-9, 9];
    const z = (x: string) => (Number(x) - m!) / s!;
    if (sym) {
      if (sym[1]) lo = z(sym[1]);
      if (sym[2] === "ge") lo = z(sym[3]!);
      else hi = z(sym[3]!);
    } else {
      const body = need(
        /정규분포를 따른다고 한다\. (.+)일 확률/,
        p.content,
      )[1]!;
      for (const c of body.matchAll(/\$(\d+)\$\S+ (이상|이하)/g))
        if (c[2] === "이상") lo = z(c[1]!);
        else hi = z(c[1]!);
    }
    // 표는 참값을 넷째 자리에서 끊은 것 — 표의 줄 하나하나와 쓰인 줄이 있는지도 본다.
    const rows = [...p.content.matchAll(/(\d\.\d)&(0\.\d{4})/g)].map((r) => [
      +r[1]!,
      +r[2]!,
    ]);
    expect(rows).toHaveLength(4);
    for (const [t, v] of rows)
      expect(Math.abs(phi(0, t!) - v!)).toBeLessThan(1e-4);
    for (const e of [lo, hi])
      if (Math.abs(e) < 9)
        expect(
          rows.some(([t]) => Math.abs(t! - Math.abs(e)) < 1e-9),
          p.content,
        ).toBe(true);
    expect(Math.abs(phi(lo, hi) - value(p.answer))).toBeLessThan(2e-4);
    const read = (e: number) =>
      Math.abs(e) >= 9
        ? Math.sign(e) * 0.5
        : Math.sign(e) *
          rows.find(([t]) => Math.abs(t! - Math.abs(e)) < 1e-9)![1]!;
    return read(hi) - read(lo);
  });

  each("PS-022", (p) => {
    const bag = (n: string) =>
      need(
        new RegExp(
          `주머니 ${n}에는 (\\S+) 공 \\$(\\d)\\$개와 (\\S+) 공 \\$(\\d)\\$개`,
        ),
        p.content,
      );
    const fill = (m: RegExpExecArray) => [
      ...Array<string>(+m[2]!).fill(m[1]!),
      ...Array<string>(+m[4]!).fill(m[3]!),
    ];
    const [A, B] = [fill(bag("A")), fill(bag("B"))];
    const one = /꺼낸 공이 (\S+) 공일 때/.exec(p.content);
    const both = /모두 (\S+) 공일 때/.exec(p.content);
    const want = need(/주머니 A에서 꺼낸 공이 (\S+) 공일 확률/, p.content)[1]!;
    let [hit, all] = [0, 0];
    for (const moved of A) {
      const box = [...B, moved];
      box.forEach((x, i) =>
        box.forEach((y, j) => {
          const ok = one
            ? i === j && x === one[1]
            : i < j &&
              (both
                ? x === both[1] && y === x
                : p.content.includes("같은 색")
                  ? x === y
                  : x !== y);
          if (!ok) return;
          all += 1;
          if (moved === want) hit += 1;
        }),
      );
    }
    return hit / all;
  });

  each("PS-025", (p) => {
    const [, games, win] = need(
      /^\$(\d)\$번의 경기 중에서 \$(\d)\$번을/,
      p.content,
    ).map(Number);
    const pr = value(need(/이길 확률은 \$([^$]+)\$/, p.content)[1]!);
    const known: Record<string, number[]> = {
      "A가 첫 번째 경기를 이겼을": [1, 0],
      "A가 첫 번째 경기를 졌을": [0, 1],
      "두 번째 경기까지 A와 B가 한 번씩 이겼을": [1, 1],
      "A가 첫 번째 경기와 두 번째 경기를 모두 이겼을": [2, 0],
      "세 번째 경기까지 A가 두 번, B가 한 번 이겼을": [2, 1],
      "세 번째 경기까지 A가 한 번, B가 두 번 이겼을": [1, 2],
    };
    const [a, b] =
      known[need(/진출하였다\. (.+) 때, A가 우승/, p.content)[1]!]!;
    // 승부가 난 뒤에도 끝까지 둔다고 보고 모든 승패열을 더한다.
    let s = 0;
    for (const t of tuples(2, games! - a! - b!)) {
      const w = t.reduce((x, v) => x + v, 0);
      if (a! + w >= win!) s += pr ** w * (1 - pr) ** (t.length - w);
    }
    return s;
  });

  each("PS-027", (p) => {
    const { xs, ps } = readTable(p.content);
    const w = ps.map(value);
    expect(w.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 9);
    const cond = need(
      /\\mathrm\{P\}\(([^)]*\\overline\{X\}[^)]*)\)/,
      p.content,
    )[1]!;
    const parts = /^(\d+)\\le \\overline\{X\}\\le (\d+)$/.exec(cond);
    const ok = (m: number) =>
      parts
        ? +parts[1]! <= m && m <= +parts[2]!
        : latexHolds(cond.replace("\\overline{X}", "m"), { m });
    let s = 0;
    xs.forEach((x, i) =>
      xs.forEach((y, j) => {
        if (ok((x + y) / 2)) s += w[i]! * w[j]!;
      }),
    );
    return s;
  });

  /** 앉은 자리의 좌표를 실제로 180° 돌려 같은 배열을 하나로 센다. */
  const seatCache = new Map<string, number>();
  each("PS-028", (p) => {
    const s = p.figureSpec as unknown as Spec;
    const seats = Object.values(s.circles!).map((c) => at(s, c.center));
    const n = Number(need(/(?:학생|회원|위원) \$(\d+)\$명/, p.content)[1]);
    expect(seats).toHaveLength(n);
    const box = segs(s).flat();
    const [x1, x2] = [
      Math.min(...box.map((q) => q[0])),
      Math.max(...box.map((q) => q[0])),
    ];
    const [y1, y2] = [
      Math.min(...box.map((q) => q[1])),
      Math.max(...box.map((q) => q[1])),
    ];
    const turns = symmetries(s, [(x1 + x2) / 2, (y1 + y2) / 2]);
    const k = /k\\times (\d+)!/.exec(p.content);
    if (n > 8 && !p.content.includes("A와 B")) {
      const v = fact(n) / turns.length;
      return k ? v / fact(+k[1]!) : v;
    }
    const side = ([x, y]: Pt) => (y < y1 ? 0 : y > y2 ? 1 : x < x1 ? 2 : 3);
    const face = (a: Pt, b: Pt) =>
      side(a) >> 1 === side(b) >> 1 &&
      side(a) !== side(b) &&
      Math.abs(side(a) < 2 ? a[0] - b[0] : a[1] - b[1]) < 0.1;
    const gap = Math.min(
      ...seats.flatMap((a, i) =>
        seats
          .slice(i + 1)
          .filter((b) => side(a) === side(b))
          .map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])),
      ),
    );
    const next = (a: Pt, b: Pt) =>
      side(a) === side(b) && Math.hypot(a[0] - b[0], a[1] - b[1]) < gap * 1.2;
    const ok = !p.content.includes("A와 B")
      ? () => true
      : p.content.includes("마주 보고")
        ? face
        : next;
    if (n > 8) {
      // 10명은 A, B 의 두 자리만 늘어놓는다(나머지는 8! 가지로 채운다).
      const two = seats.flatMap((a) =>
        seats.filter((b) => a !== b && ok(a, b)),
      );
      return (two.length * fact(n - 2)) / turns.length;
    }
    const key = `${JSON.stringify(seats)}${p.content.includes("A와 B") ? (ok === face ? 1 : 2) : 0}`;
    if (!seatCache.has(key)) {
      const moves = turns.map((t) =>
        seats.map((q) =>
          seats.findIndex((r) =>
            near(r, spin(q, [(x1 + x2) / 2, (y1 + y2) / 2], t)),
          ),
        ),
      );
      // t 를 돌린 자리마다 앉은 사람 — 가장 작은 꼴 하나만 센다.
      let cnt = 0;
      for (const who of permutations(n)) {
        if (!ok(seats[who.indexOf(0)]!, seats[who.indexOf(1)]!)) continue;
        const least = moves.every((mv) => {
          for (let i = 0; i < n; i += 1) {
            const d = who[mv[i]!]! - who[i]!;
            if (d !== 0) return d > 0;
          }
          return true;
        });
        if (least) cnt += 1;
      }
      seatCache.set(key, cnt);
    }
    const v = seatCache.get(key)!;
    return k ? v / fact(+k[1]!) : v;
  });

  each("PS-029", (p) => {
    const pops = [
      ...p.content.matchAll(
        /평균이 \$(\d+)\$, 표준편차가 \$(\d+)\$인 [^$]*\$(\d+)\$인 표본/g,
      ),
    ].map((m) => ({ m: +m[1]!, s: +m[2]! / Math.sqrt(+m[3]!) }));
    expect(pops).toHaveLength(2);
    const rel = need(
      /P\}\(\\overline\{X\}\\(ge|le) (\d+)\)(=|\+)\\mathrm\{P\}\(\\overline\{Y\}\\(ge|le) a\)/,
      p.content,
    );
    const tail = (op: string, x: number, q: { m: number; s: number }) =>
      op === "ge" ? phi((x - q.m) / q.s, 9) : phi(-9, (x - q.m) / q.s);
    const left = tail(rel[1]!, +rel[2]!, pops[0]!);
    const goal = rel[3] === "=" ? left : 1 - left;
    // a 를 0.5 간격으로 옮겨 가며 맞는 값을 찾는다.
    const hits = Array.from({ length: 400 }, (_, i) => i / 2).filter(
      (a) =>
        Math.abs(a - pops[1]!.m) < 8 * pops[1]!.s &&
        Math.abs(tail(rel[4]!, a, pops[1]!) - goal) < 1e-6,
    );
    expect(hits, p.content).toHaveLength(1);
    return hits[0]!;
  });

  const bits = (v: number): number => (v ? (v & 1) + bits(v >> 1) : 0);
  each("PS-032", (p) => {
    const u = need(/U=\\\{([^}]*)\\\}/, p.content)[1]!.split(", ").length;
    const full = (1 << u) - 1;
    const three = p.content.includes("(A, B, C)");
    const size = need(/n\(A\\(cap B\^\{C\}|cup B|cup C)\)=(\d)/, p.content);
    const conds = p.content.slice(p.content.indexOf("(가)"));
    let n = 0;
    for (let A = 0; A <= full; A += 1)
      for (let B = 0; B <= full; B += 1) {
        if (conds.includes("A\\cap B=\\varnothing") && A & B) continue;
        if (conds.includes("A\\cap B\\ne \\varnothing") && !(A & B)) continue;
        if (conds.includes("공집합이 아니다") && (!A || !B)) continue;
        for (let C = 0; C <= (three ? full : 0); C += 1) {
          const v =
            size[1] === "cup B" ? A | B : size[1] === "cup C" ? A | C : A & ~B;
          if (bits(v) === +size[2]!) n += 1;
        }
      }
    return n;
  });

  each("PS-034", (p) => {
    const lhs = need(/이차방정식 \$(.+)=0\$/, p.content)[1]!;
    const kind = need(
      /(서로 다른 두 실근|서로 다른 두 허근|실근)을 가질/,
      p.content,
    )[1]!;
    let n = 0;
    for (let a = 1; a <= 6; a += 1)
      for (let b = 1; b <= 6; b += 1) {
        // 세 점의 함숫값에서 계수를 되찾는다.
        const f = (x: number) =>
          latexValue(lhs.replace(/x/g, `(${x})`), { a, b });
        const [c, u, v] = [f(0), f(1), f(-1)];
        const A = (u + v) / 2 - c;
        const D = ((u - v) / 2) ** 2 - 4 * A * c;
        expect(A).not.toBe(0);
        if (kind === "실근" ? D >= 0 : kind.includes("실근") ? D > 0 : D < 0)
          n += 1;
      }
    return n / 36;
  });

  /** 그림을 화소로 칠해 영역을 세고, 돌렸을 때 영역이 어디로 가는지로 센다. */
  const colorCache = new Map<string, { n: number; orbits: number }>();
  const countColorings = (s: Spec) => {
    const key = JSON.stringify(s);
    const hit = colorCache.get(key);
    if (hit) return hit;
    const lines = segs(s);
    const rings = Object.values(s.circles ?? {});
    const outer = rings.reduce((r, c) => Math.max(r, c.radius), 0);
    const ends = lines.flat();
    // 삼각형은 외접 상자의 가운데가 중심이 아니다 — 겹치는 회전이 많은 쪽이 중심이다.
    const xs = ends.map((q) => q[0]);
    const ys = ends.map((q) => q[1]);
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
    const cands: Pt[] = outer
      ? [at(s, rings[0]!.center)]
      : [
          [mean(xs), mean(ys)],
          [mid(xs), mid(ys)],
        ];
    const [center, turns] = cands
      .map((c) => [c, symmetries(s, c)] as const)
      .sort((a, b) => b[1].length - a[1].length)[0]!;
    const R =
      Math.max(
        outer,
        ...ends.map((q) => Math.hypot(q[0] - center[0], q[1] - center[1])),
      ) + 6;
    const N = 150;
    const px = (i: number, j: number): Pt => [
      center[0] - R + ((i + 0.5) * 2 * R) / N,
      center[1] - R + ((j + 0.5) * 2 * R) / N,
    ];
    const wall = (q: Pt) =>
      rings.some(
        (c) =>
          Math.abs(
            Math.hypot(q[0] - at(s, c.center)[0], q[1] - at(s, c.center)[1]) -
              c.radius,
          ) < 1.2,
      ) ||
      lines.some(([a, b]) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const t = Math.max(
          0,
          Math.min(
            1,
            ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy),
          ),
        );
        return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy) < 1.2;
      });
    const id = new Int32Array(N * N).fill(-1);
    for (let i = 0; i < N; i += 1)
      for (let j = 0; j < N; j += 1) if (wall(px(i, j))) id[i * N + j] = -2;
    let regions = 0;
    const cells: number[][] = [];
    for (let k = 0; k < N * N; k += 1) {
      if (id[k] !== -1) continue;
      const stack = [k];
      id[k] = regions;
      const own: number[] = [];
      while (stack.length) {
        const c = stack.pop()!;
        own.push(c);
        const [i, j] = [Math.floor(c / N), c % N];
        for (const [a, b] of [
          [i + 1, j],
          [i - 1, j],
          [i, j + 1],
          [i, j - 1],
        ] as Pt[])
          if (a >= 0 && b >= 0 && a < N && b < N && id[a * N + b] === -1) {
            id[a * N + b] = regions;
            stack.push(a * N + b);
          }
      }
      cells.push(own);
      regions += 1;
    }
    // 0 번은 바깥이다. 영역마다 안쪽 화소 여럿을 돌려 어느 영역에 떨어지는지 본다.
    const n = regions - 1;
    const moves = turns.map((t) =>
      cells.slice(1).map((own) => {
        const votes = new Map<number, number>();
        own.forEach((c) => {
          const q = spin(px(Math.floor(c / N), c % N), center, t);
          const i = Math.round(((q[0] - center[0] + R) * N) / (2 * R) - 0.5);
          const j = Math.round(((q[1] - center[1] + R) * N) / (2 * R) - 0.5);
          const v = id[i * N + j]!;
          if (v > 0) votes.set(v - 1, (votes.get(v - 1) ?? 0) + 1);
        });
        return [...votes].sort((a, b) => b[1] - a[1])[0]![0];
      }),
    );
    let orbits = 0;
    for (const c of permutations(n)) {
      const least = moves.every((mv) => {
        for (let i = 0; i < n; i += 1) {
          const d = c[mv[i]!]! - c[i]!;
          if (d !== 0) return d > 0;
        }
        return true;
      });
      if (least) orbits += 1;
    }
    const out = { n, orbits };
    colorCache.set(key, out);
    return out;
  };
  each("PS-035", (p) => {
    const { n, orbits } = countColorings(p.figureSpec as unknown as Spec);
    expect(n, p.content).toBe(
      Number(need(/만든 \$(\d)\$개의 영역/, p.content)[1]),
    );
    const pick = /서로 다른 \$(\d)\$가지 색 중에서 \$(\d)\$가지/.exec(
      p.content,
    );
    if (!pick) {
      expect(p.content).toContain(`서로 다른 $${n}$가지 색을 모두`);
      return orbits;
    }
    expect(+pick[2]!).toBe(n);
    const m = +pick[1]!;
    return (
      orbits * countIf(tuples(2, m), (t) => t.reduce((a, b) => a + b, 0) === n)
    );
  });

  each("PS-036", (p) => {
    const [head, tail] = p.content.split("중에서") as [string, string];
    const set = new Set(ints(head).map(String));
    const word = head.split(" ")[0]!;
    expect({ 네: 4, 다섯: 5, 여섯: 6 }[word]).toBe(set.size);
    const goal = Number(need(/\$(\d+)\$/, tail)[1]);
    const byRank = tail.includes("번째 수를 구");
    let rank = 0;
    for (let v = 1; v < 100000; v += 1) {
      if (![...String(v)].every((d) => set.has(d))) continue;
      rank += 1;
      if (byRank && rank === goal) return v;
      if (!byRank && v === goal) return rank;
    }
    throw new Error("범위 밖");
  });
});

describe("기하", () => {
  const triangle = (p: HighProblem) => {
    const m = need(
      /(?:포물선|타원|쌍곡선) \$(.+)=(.+)\$ 위의 점 \$\((-?\d+), (-?\d+)\)\$/,
      p.content,
    );
    const [x0, y0] = [+m[3]!, +m[4]!];
    // 음함수의 기울기를 수치 미분으로 — 접선 공식을 쓰지 않는다.
    const F = (x: number, y: number) => {
      const put = (s: string) =>
        latexValue(s.replace(/x/g, `(${x})`).replace(/y/g, `(${y})`));
      return put(m[1]!) - put(m[2]!);
    };
    expect(F(x0, y0)).toBeCloseTo(0, 9);
    const h = 0.5; // 이차식이라 중심차분이 정확하다
    const gx = (F(x0 + h, y0) - F(x0 - h, y0)) / (2 * h);
    const gy = (F(x0, y0 + h) - F(x0, y0 - h)) / (2 * h);
    const c = gx * x0 + gy * y0;
    return Math.abs((c / gx) * (c / gy)) / 2;
  };
  each("GE-002", triangle, "포물선");
  each("GE-002", triangle, "타원");
  each("GE-002", triangle, "쌍곡선");

  each("GE-001", (p) => {
    expect(p.content).toContain("영벡터가 아니고 서로 평행하지 않다");
    // 두 벡터를 실제로 잡아 세 점을 좌표로 찍는다.
    const [va, vb]: Pt[] = [
      [3, 1],
      [-1, 2],
    ];
    const area = (k: number) => {
      const v = Object.fromEntries(
        [...p.content.matchAll(/\\overrightarrow\{(\w\w)\}=([^$]+)\$/g)].map(
          (m) => {
            const at = (i: 0 | 1) =>
              latexValue(m[2]!.replace(/\\vec\{(\w)\}/g, "$1"), {
                a: va![i],
                b: vb![i],
                k,
              });
            return [m[1]!, [at(0), at(1)] as Pt];
          },
        ),
      );
      const less = (x: Pt, y: Pt): Pt => [x[0] - y[0], x[1] - y[1]];
      const [u, w] = v.OA
        ? [less(v.OB!, v.OA), less(v.OC!, v.OA)]
        : [v.AB!, v.BC!];
      // 서로 다른 세 점인가
      if (k === value(p.answer))
        for (const q of [u, w]) expect(Math.hypot(...q)).toBeGreaterThan(0.1);
      return u[0] * w[1] - u[1] * w[0];
    };
    const hits = Array.from({ length: 241 }, (_, i) => (i - 120) / 4).filter(
      (k) => Math.abs(area(k)) < 1e-9,
    );
    expect(hits, p.content).toHaveLength(1);
    return hits[0]!;
  });

  each("GE-004", (p) => {
    const root = (f: (a: number) => number, hi: number) => {
      let [l, h] = [1e-6, hi];
      const s = Math.sign(f(l));
      for (let i = 0; i < 100; i += 1) {
        const m = (l + h) / 2;
        if (Math.sign(f(m)) === s) l = m;
        else h = m;
      }
      return l;
    };
    const foc = /F\(([^,]+), ([^)]+)\)\$, \$F'/.exec(p.content);
    const asy = /y=\\pm ([^$]*)x\$/.exec(p.content);
    const pt = /점 \$P?\((-?\d+), (-?\d+)\)\$/.exec(p.content);
    const slope = asy && (asy[1] === "" ? 1 : value(asy[1]!));
    // 주축 방향을 u, 다른 쪽을 v 로 — u²/a² − v²/b² = 1
    if (foc) {
      const [fx, fy] = [value(foc[1]!), value(foc[2]!)];
      const flip = fx === 0;
      const c = flip ? fy : fx;
      const other = (a: number) => Math.sqrt(c * c - a * a);
      if (slope)
        return (
          2 *
          root((a) => (flip ? a / other(a) : other(a) / a) - slope, c - 1e-9)
        );
      const [u, v] = flip ? [+pt![2]!, +pt![1]!] : [+pt![1]!, +pt![2]!];
      return 2 * root((a) => (u / a) ** 2 - (v / other(a)) ** 2 - 1, c - 1e-9);
    }
    const [x, y] = [+pt![1]!, +pt![2]!];
    const flip = Math.abs(y / x) > slope!; // 점이 점근선의 위쪽에 있으면 주축은 y축 위
    const [u, v, k] = flip ? [y, x, 1 / slope!] : [x, y, slope!];
    return 2 * root((a) => (u / a) ** 2 - (v / (a * k)) ** 2 - 1, 100);
  });

  each("GE-003", (p) => {
    const f4 = Number(need(/y\^\{2\}=(\d+)x/, p.content)[1]);
    const read = (re: RegExp) => {
      const m = re.exec(p.content);
      return m ? value(m[1]!) : null;
    };
    const ab = read(/\\overline\{AB\}=(\d+)/);
    const sum = read(/\\overline\{BH_\{2\}\}=(\d+)/);
    const hh = read(/H_\{1\}H_\{2\}\}=([^$]+)\$/);
    // 초점을 지나는 직선 x = ty + p 를 기울여 가며 조건에 맞는 현을 이분법으로 찾는다.
    const chord = (t: number) => {
      const r = Math.sqrt((f4 * t) ** 2 + f4 * f4);
      const ys = [(f4 * t + r) / 2, (f4 * t - r) / 2];
      const q = ys.map((y) => [(y * y) / f4, y] as Pt);
      return {
        q,
        len: Math.hypot(q[0]![0] - q[1]![0], r),
        s: q[0]![0] + q[1]![0],
      };
    };
    let [lo, hi] = [0, 20];
    for (let i = 0; i < 80; i += 1) {
      const mid = (lo + hi) / 2;
      const c = chord(mid);
      if (ab !== null ? c.len < ab : c.s < sum!) lo = mid;
      else hi = mid;
    }
    const c = chord(lo);
    const [A, B] = c.q as [Pt, Pt];
    // 그림의 A, B, H 가 이 현과 같은 모양인가
    const s = p.figureSpec as unknown as Spec;
    const k = at(s, "F")[0] / (f4 / 4);
    for (const [name, [x, y]] of [
      ["A", A],
      ["B", B],
      ["G", [0, A[1]]],
      ["H", [0, B[1]]],
    ] as [string, Pt][]) {
      const q = at(s, name);
      expect(q[0] / k, name).toBeCloseTo(x, 0);
      expect(Math.abs(q[1]) / k, name).toBeCloseTo(Math.abs(y), 0);
    }
    if (hh !== null) {
      expect(hh).toBeCloseTo(A[1] - B[1], 6);
      return ((A[0] + B[0]) * (A[1] - B[1])) / 2;
    }
    if (p.content.includes("중점과")) return (A[0] + B[0]) / 2;
    return p.content.includes("선분 $AB$의 길이") ? c.len : c.s;
  });
});
