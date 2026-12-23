/**
 * 고등 보강 유형 묶음 B(공통수학1 · 2) — 값 검산.
 *
 * 발문 글자에서 수를 다시 읽어, 만든 쪽과 다른 길로 답을 낸다: 경우의 수는 전수 열거, 범위는 상수를
 * 훑으며 정수해를 직접 세기, 복소수는 수치 계산, 최솟값은 격자 탐색. `facts` 는 쓰지 않는다.
 */
import { describe, expect, it } from "vitest";

import { createRng } from "@/lib/elementary/rng";
import { GAP_COMMON_B } from "@/lib/high/gap/commonB";
import { finishHighProblem, keySalt } from "@/lib/high/generate";
import type { HighProblem } from "@/lib/high/types";
import { latexHolds, latexValue } from "../helpers/latexValue";

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 13 + 1);

function each(id: string, check: (p: HighProblem) => void): void {
  const e = GAP_COMMON_B.find((x) => x.rpmType === id)!;
  for (const seed of SEEDS) {
    const p = finishHighProblem(
      e.handler(createRng(seed + keySalt(e.key))),
      e.key,
    );
    try {
      check(p);
    } catch (err) {
      throw new Error(
        `씨앗 ${seed}\n${p.content}\n답 ${p.answer}\n${(p.distractors ?? []).join(" ")}\n${String(err)}`,
      );
    }
  }
}

const strip = (s: string) => s.replace(/^\$|\$$/g, "");
const nums = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);
const near = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
function grab(s: string, re: RegExp): string[] {
  const m = re.exec(s);
  if (!m) throw new Error(`발문에서 못 읽었다: ${re}`);
  return m.slice(1);
}
const setOf = (s: string, name: string) =>
  nums(grab(s, new RegExp(`${name}=\\\\\\{([^}]*)\\\\\\}`))[0]!);

/** 수 하나인 답과 오답 — 정답은 `truth` 이고 오답은 값이 모두 다르다. */
function expectNumber(p: HighProblem, truth: number): void {
  expect(near(latexValue(strip(p.answer)), truth), `참값 ${truth}`).toBe(true);
  const vs = [p.answer, ...(p.distractors ?? [])].map((d) =>
    latexValue(strip(d)),
  );
  for (let i = 0; i < vs.length; i += 1)
    for (let j = 0; j < i; j += 1) expect(near(vs[i]!, vs[j]!)).toBe(false);
}

// ───────────────────────────── 복소수 읽기 ─────────────────────────────

type Z = readonly [number, number];
const mulZ = (a: Z, b: Z): Z => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const addZ = (a: Z, b: Z): Z => [a[0] + b[0], a[1] + b[1]];
const invZ = (a: Z): Z => {
  const n = a[0] ** 2 + a[1] ** 2;
  return [a[0] / n, -a[1] / n];
};
function powZ(a: Z, n: number): Z {
  let out: Z = [1, 0];
  for (let i = 0; i < n; i += 1) out = mulZ(out, a);
  return out;
}
const eqZ = (a: Z, b: Z) =>
  Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;

/** `i` · `\omega` · 켤레 · 분수 · 근호 · 거듭제곱만 아는 복소수 셈기. */
function readZ(tex: string, omega: Z = [0, 0]): Z {
  let i = 0;
  const eat = (t: string) => {
    if (!tex.startsWith(t, i)) return false;
    i += t.length;
    return true;
  };
  const group = (): Z => {
    if (!eat("{")) throw new Error(`{ 가 없다: ${tex} @${i}`);
    const v = sum();
    if (!eat("}")) throw new Error(`} 가 없다: ${tex} @${i}`);
    return v;
  };
  const atom = (): Z | null => {
    const d = /^\d+/.exec(tex.slice(i));
    if (d) {
      i += d[0].length;
      return [Number(d[0]), 0];
    }
    if (eat("(")) {
      const v = sum();
      if (!eat(")")) throw new Error(`) 가 없다: ${tex} @${i}`);
      return v;
    }
    if (eat("\\dfrac")) {
      const a = group();
      return mulZ(a, invZ(group()));
    }
    if (eat("\\sqrt")) return [Math.sqrt(group()[0]), 0];
    if (eat("\\overline")) {
      const v = group();
      return [v[0], -v[1]];
    }
    if (eat("\\omega")) return omega;
    if (eat("i")) return [0, 1];
    return null;
  };
  const power = (): Z | null => {
    const v = atom();
    if (v === null || !eat("^")) return v;
    return powZ(v, group()[0]);
  };
  const term = (): Z => {
    let v = power();
    if (v === null) throw new Error(`읽을 수 없다: ${tex} @${i}`);
    for (let w = power(); w !== null; w = power()) v = mulZ(v, w);
    return v;
  };
  function sum(): Z {
    let v: Z = eat("-") ? mulZ([-1, 0], term()) : term();
    for (;;) {
      if (eat("+")) v = addZ(v, term());
      else if (eat("-")) v = addZ(v, mulZ([-1, 0], term()));
      else return v;
    }
  }
  const v = sum();
  if (i !== tex.length) throw new Error(`남은 글: ${tex.slice(i)}`);
  return v;
}

// ───────────────────────────── 보기형 ─────────────────────────────

/** 보기 넷의 참거짓을 따로 매겨 정답 번호만 그 조합인지 본다. */
function expectBox(p: HighProblem, holds: (t: string) => boolean): void {
  const items = [...p.content.matchAll(/^([ㄱㄴㄷㄹ])\. (.+)$/gm)];
  expect(items).toHaveLength(4);
  const truth = items
    .filter((m) => holds(m[2]!))
    .map((m) => m[1])
    .join(", ");
  const choices = [...p.content.matchAll(/^([①②③④⑤]) (.+)$/gm)];
  expect(choices).toHaveLength(5);
  const right = choices.filter((m) => m[2] === truth).map((m) => m[1]);
  expect(right, `참인 것 ${truth}`).toEqual([p.answer]);
}

/** 0..n-1 에서 X 로 가는 함수 전부. */
function* functions(size: number, Y: readonly number[]): Generator<number[]> {
  const idx = new Array<number>(size).fill(0);
  for (;;) {
    yield idx.map((i) => Y[i]!);
    let k = 0;
    while (k < size && idx[k] === Y.length - 1) {
      idx[k] = 0;
      k += 1;
    }
    if (k === size) return;
    idx[k]! += 1;
  }
}

describe("고등 보강 묶음 B — 값", () => {
  it("039 일대일대응: 기울기를 훑어 치역이 Y 와 같은 것을 모두 찾는다", () => {
    const modes = new Set<string>();
    each("H1-039", (p) => {
      const [p0, e, lo, hi] = grab(
        p.content,
        /\\mid (-?\d+)\\le x\\le (-?\d+).*\\mid (-?\d+)\\le y\\le (-?\d+)/,
      ).map(Number) as [number, number, number, number];
      const found: [number, number][] = [];
      for (let a = -40; a <= 40; a += 1)
        for (let b = -120; b <= 120; b += 1) {
          if (a === 0) continue;
          const ys = [a * p0 + b, a * e + b].sort((x, y) => x - y);
          if (ys[0] === lo && ys[1] === hi) found.push([a, b]);
        }
      expect(found).toHaveLength(2);
      const show = (xs: string[]) => [...xs].sort().join(" ");
      const k = /\$f\((-?\d+)\)\$의 값/.exec(p.content);
      const pairs = p.content.includes("순서쌍");
      modes.add(pairs ? "쌍" : k ? "값" : "곱");
      const truth = found.map(([a, b]) =>
        pairs ? `(${a}, ${b})` : String(k ? a * Number(k[1]) + b : a * b),
      );
      const read = (t: string) =>
        show(strip(t).match(pairs ? /\([^)]*\)/g : /-?\d+/g) ?? []);
      expect(read(p.answer)).toBe(show(truth));
      const all = [p.answer, ...p.distractors!].map(read);
      expect(new Set(all).size).toBe(5);
    });
    expect(modes.size).toBe(3);
  });

  it("041 접선: 점을 지나고 중심까지의 거리가 반지름인 두 직선이다", () => {
    const kinds = new Set<string>();
    each("H1-041", (p) => {
      const [px, py] = grab(p.content, /^점 \$\((-?\d+), (-?\d+)\)\$/).map(
        Number,
      ) as [number, number];
      const [eq] = grab(p.content, /원 \$([^$]+)\$에/);
      const [l, r] = eq!.split("=") as [string, string];
      const F = (x: number, y: number) =>
        latexValue(l, { x, y }) - latexValue(r);
      const f0 = F(0, 0);
      const h = -(F(1, 0) - F(-1, 0)) / 4;
      const k = -(F(0, 1) - F(0, -1)) / 4;
      const r2 = h * h + k * k - f0;
      expect(F(px, py)).toBeGreaterThan(0);
      const read = (t: string) =>
        strip(t)
          .split(", ")
          .map((s) => {
            const [a, b] = s.split("=") as [string, string];
            const G = (x: number, y: number) =>
              latexValue(a, { x, y }) - latexValue(b);
            const c = G(0, 0);
            return [G(1, 0) - c, G(0, 1) - c, c] as const;
          });
      const good = (t: string) => {
        const ls = read(t);
        const [[a, b], [c, d]] = ls as unknown as [
          readonly number[],
          readonly number[],
        ];
        return (
          ls.length === 2 &&
          !near(a! * d!, b! * c!) &&
          ls.every(
            ([A, B, C]) =>
              near(A * px + B * py + C, 0) &&
              near((A * h + B * k + C) ** 2, r2 * (A * A + B * B)),
          )
        );
      };
      expect(good(p.answer)).toBe(true);
      expect(p.distractors!.filter(good)).toEqual([]);
      const ls = read(p.answer);
      kinds.add(
        ls.some(([, B]) => B === 0)
          ? "세로"
          : ls.some(([A]) => A === 0)
            ? "가로"
            : "빗금",
      );
    });
    expect(kinds.size).toBe(3);
  });

  it("045 삼차식: 연립일차방정식을 소거법으로 풀어 값을 낸다", () => {
    const chains = new Set<boolean>();
    each("H1-045", (p) => {
      const lead = Number(grab(p.content, /계수가 \$(\d+)\$/)[0]);
      const t = Number(grab(p.content, /때, \$f\((-?\d+)\)/)[0]);
      const [den, rem] = grab(
        p.content,
        /\(가\) \$f\(x\)\$를 \$([^$]+)\$.*나머지는 \$(-?\d+)\$/,
      );
      const [step, div] = grab(
        p.content,
        /\(나\) \$f\(x\+(\d+)\)-f\(x\)\$는 \$([^$]+)\$/,
      );
      const root = (tex: string) =>
        Array.from({ length: 41 }, (_, i) => i - 20).filter(
          (x) => latexValue(tex, { x }) === 0,
        );
      const s = root(den!)[0]!;
      const ps = root(div!);
      expect(ps).toHaveLength(2);
      chains.add(Math.abs(ps[0]! - ps[1]!) === Number(step));
      // 미지수 b, c, d (x², x, 1)
      const rows = [
        ...ps.map((x) => {
          const y = x + Number(step);
          return [y * y - x * x, y - x, 0, -lead * (y ** 3 - x ** 3)];
        }),
        [s * s, s, 1, Number(rem) - lead * s ** 3],
      ];
      for (let i = 0; i < 3; i += 1) {
        const at = rows.findIndex((r, j) => j >= i && Math.abs(r[i]!) > 1e-9);
        [rows[i], rows[at]] = [rows[at]!, rows[i]!];
        for (let j = 0; j < 3; j += 1) {
          if (j === i) continue;
          const f = rows[j]![i]! / rows[i]![i]!;
          rows[j] = rows[j]!.map((v, c) => v - f * rows[i]![c]!);
        }
      }
      const [b, c, d] = rows.map((r, i) => r[3]! / r[i]!) as [
        number,
        number,
        number,
      ];
      expectNumber(p, lead * t ** 3 + b * t * t + c * t + d);
    });
    expect(chains.size).toBe(2);
  });

  it("046 허근의 성질: 두 허근 모두에서 등식을 수로 계산한다", () => {
    each("H1-046", (p) => {
      expectBox(p, (t) => {
        const [l, r] = strip(t).split("=") as [string, string];
        const res = [1, -1].map((s) => {
          const w: Z = [-0.5, (s * Math.sqrt(3)) / 2];
          const long = /\+\\cdots\+\\omega\^\{(\d+)\}$/.exec(l);
          let lv: Z = [0, 0];
          if (long)
            for (let n = 0; n <= Number(long[1]); n += 1)
              lv = addZ(lv, powZ(w, n));
          else lv = readZ(l, w);
          return eqZ(lv, readZ(r, w));
        });
        expect(res[0]).toBe(res[1]);
        return res[0]!;
      });
    });
  });

  it("056 거듭제곱의 합: 끝까지 하나씩 더한다", () => {
    each("H1-056", (p) => {
      const [zt] = grab(p.content, /^\$z=([^$]+)\$/);
      const last = Number(grab(p.content, /z\^\{(\d+)\}\}?\$의 값/)[0]);
      const z = readZ(zt!);
      const base = p.content.includes("\\dfrac{1}{z}") ? invZ(z) : z;
      let s: Z = [0, 0];
      let w: Z = [1, 0];
      for (let n = 1; n <= last; n += 1) {
        w = mulZ(w, base);
        s = addZ(s, w);
      }
      expect(eqZ(readZ(strip(p.answer)), s)).toBe(true);
      const vs = [p.answer, ...p.distractors!].map((d) => readZ(strip(d)));
      vs.forEach((v, i) =>
        vs.slice(0, i).forEach((u) => expect(eqZ(u, v)).toBe(false)),
      );
    });
  });

  it("059 거리의 합: 그래프 위를 훑어 최솟값을 찾는다", () => {
    each("H1-059", (p) => {
      const [f, from] = grab(p.content, /y=([^$]+)\$ \$\(x>(\d+)\)/);
      const x0 = Number(from);
      const total = (x: number) => x + Math.abs(latexValue(f!, { x }));
      let best = x0 + 1;
      for (let x = x0 + 0.05; x < x0 + 30; x += 0.05)
        if (total(x) < total(best)) best = x;
      for (let h = 0.02; h > 1e-7; h /= 2)
        for (const x of [best - h, best + h])
          if (total(x) < total(best)) best = x;
      const m = p.content.includes("둘레") ? 2 : 1;
      expectNumber(p, m * total(best));
    });
  });

  it("067 순열 · 조합이 계수: 자연수 n, r 을 전부 넣어 본다", () => {
    const perm = (n: number, r: number) => {
      let v = 1;
      for (let i = 0; i < r; i += 1) v *= n - i;
      return v;
    };
    each("H1-067", (p) => {
      const [a, s1, s2, b, x1, x2, ask] = grab(
        p.content,
        /\$(\d*)x\^\{2\}([+-])\{\}_\{n\}\\mathrm\{C\}_\{r\}\\,x([+-])(?:(\d+)\\,)?\{\}_\{n\}\\mathrm\{P\}_\{r\}=0\$의 두 근이 \$(-?\d+)\$, \$(-?\d+)\$일 때, \$([^$]+)\$/,
      );
      const hits: number[] = [];
      for (let n = 1; n <= 30; n += 1)
        for (let r = 1; r <= n; r += 1) {
          const P = perm(n, r);
          const C = P / perm(r, r);
          const f = (x: number) =>
            Number(a || 1) * x * x +
            (s1 === "+" ? C : -C) * x +
            (s2 === "+" ? 1 : -1) * Number(b ?? 1) * P;
          if (f(Number(x1)) === 0 && f(Number(x2)) === 0)
            hits.push(latexValue(ask!, { n, r }));
        }
      expect(hits).toHaveLength(1);
      expectNumber(p, hits[0]!);
    });
  });

  it("071 정수해 개수: a 를 1/4 씩 훑으며 정수해를 센다(끝값 포함)", () => {
    const shapes = new Set<string>();
    each("H1-071", (p) => {
      const [one, two, K] = grab(
        p.content,
        /\\begin\{cases\}(.+)\\\\(.+)\\end\{cases\}.*인 것이 \$(\d+)\$개/,
      );
      const xs = Array.from({ length: 61 }, (_, i) => i - 30).filter((x) =>
        latexHolds(one!, { x }),
      );
      const inside = (t: string, a: number) => {
        const [lo, r1, r2, hi] = grab(
          strip(t),
          /^(-?\d+)(<|\\le )a(<|\\le )(-?\d+)$/,
        ) as [string, string, string, string];
        return (
          (r1 === "<" ? a > Number(lo) : a >= Number(lo)) &&
          (r2 === "<" ? a < Number(hi) : a <= Number(hi))
        );
      };
      const as = Array.from({ length: 161 }, (_, i) => (i - 80) / 4);
      const ok = as.map(
        (a) =>
          xs.filter((x) => latexHolds(two!, { x, a })).length === Number(K),
      );
      expect(as.map((a) => inside(p.answer, a))).toEqual(ok);
      for (const d of p.distractors!)
        expect(as.map((a) => inside(d, a))).not.toEqual(ok);
      shapes.add(
        `${/<0|\\le 0/.test(two!)}${/\\[lg]e/.test(two!)}${/^\$-?\d+</.test(p.answer)}`,
      );
    });
    // 사이 · 바깥 × 등호 있음 · 없음 × 왼쪽 끝 열림 · 닫힘
    expect(shapes.size).toBe(8);
  });

  it("074 부분집합: 전부 늘어놓고 센다", () => {
    each("H1-074", (p) => {
      const A = setOf(p.content, "A");
      const k = Number(grab(p.content, /n\(X\)\\ge (\d+)/)[0]);
      const M = Number(grab(p.content, /곱은 \$(\d+)\$의 배수/)[0]);
      let count = 0;
      for (let m = 0; m < 1 << A.length; m += 1) {
        const X = A.filter((_, i) => (m >> i) & 1);
        if (X.length >= k && X.reduce((s, x) => s * x, 1) % M === 0) count += 1;
      }
      expectNumber(p, count);
    });
  });

  it("075 교점의 개수: 식 = ±t 를 풀어 정의역에 드는 근을 센다", () => {
    each("H1-075", (p) => {
      const [top, c] = grab(p.content, /\\dfrac\{([^{}]+)\}\{x-(\d+)\}/);
      const pole = Number(c);
      const b = latexValue(top!, { x: 0 });
      const a = latexValue(top!, { x: 1 }) - b;
      const ts = [...p.content.matchAll(/g\((\d+)\)/g)].map((m) =>
        Number(m[1]),
      );
      let total = 0;
      for (const t of ts) {
        const roots = new Set<number>();
        for (const s of [t, -t]) {
          if (a === s) continue;
          const x = (-b - s * pole) / (a - s);
          if (x >= 0 && x !== pole) roots.add(x);
        }
        total += roots.size;
      }
      expect(ts.length).toBeGreaterThanOrEqual(4);
      expectNumber(p, total);
    });
  });

  it("077 충분 · 필요: 참거짓 조합 여덟 가지로 늘 성립하는지 본다", () => {
    const read = (t: string) => {
      const [x, y, kind] = grab(
        t,
        /\$([^$]+)\$[은는] \$([^$]+)\$이기 위한 (충분|필요|필요충분)조건/,
      ) as [string, string, string];
      const lit = (s: string, v: number) => {
        const on = ((v >> "pqr".indexOf(s.slice(-1))) & 1) === 1;
        return s.startsWith("\\sim") ? !on : on;
      };
      return (v: number) => {
        const [X, Y] = [lit(x, v), lit(y, v)];
        if (kind === "충분") return !X || Y;
        if (kind === "필요") return !Y || X;
        return X === Y;
      };
    };
    each("H1-077", (p) => {
      const stem = p.content.split("\n")[0]!;
      const given = stem
        .slice(stem.indexOf("대하여") + 3)
        .split("이고,")
        .map(read);
      expect(given).toHaveLength(2);
      const rows = [0, 1, 2, 3, 4, 5, 6, 7].filter((v) =>
        given.every((g) => g(v)),
      );
      // 어느 조건도 늘 참이거나 늘 거짓이 되지 않는다.
      for (let i = 0; i < 3; i += 1)
        expect(new Set(rows.map((v) => (v >> i) & 1)).size).toBe(2);
      expectBox(p, (t) => rows.every(read(t)));
    });
  });

  it("079 거듭 합성: 조건에 맞는 함수를 전부 찾아 하나뿐인지 본다", () => {
    const table = new Map<number, number[][]>();
    each("H1-079", (p) => {
      const X = setOf(p.content, "X");
      if (!table.has(X.length))
        table.set(X.length, [...functions(X.length, X)]);
      const head = p.content.slice(p.content.indexOf("함수 $f:X"));
      const given = [...head.matchAll(/\$f\((\d)\)=(\d)\$/g)].map(
        (m) => [Number(m[1]), Number(m[2])] as const,
      );
      const m = Number(grab(head, /f\^\{(\d)\}=I/)[0]);
      const iter = (f: readonly number[], n: number, x: number) => {
        let y = x;
        for (let i = 0; i < n; i += 1) y = f[y - 1]!;
        return y;
      };
      const fs = table
        .get(X.length)!
        .filter(
          (f) =>
            given.every(([x, y]) => f[x - 1] === y) &&
            X.every((x) => iter(f, m, x) === x),
        );
      expect(fs).toHaveLength(1);
      const g = X.map((y) => fs[0]!.indexOf(y) + 1);
      const [s, u, t, v] = grab(
        head,
        /\$g\^\{(\d+)\}\((\d)\)\+g\^\{(\d+)\}\((\d)\)\$/,
      ).map(Number) as [number, number, number, number];
      expectNumber(p, iter(g, s, u) + iter(g, t, v));
    });
  });

  it("082 세 수: 합 세 개를 뉴턴법으로 풀어 실수 x, y, z 를 얻는다", () => {
    each("H1-082", (p) => {
      const P = [1, 2, 3].map((n) => {
        const v = (x: string) => (n === 1 ? x : `${x}\\^\\{${n}\\}`);
        return Number(
          grab(
            p.content,
            new RegExp(`\\$${v("x")}\\+${v("y")}\\+${v("z")}=(-?\\d+)\\$`),
          )[0],
        );
      });
      const [ask] = grab(p.content, /일 때, \$([^$]+)\$의 값/);
      const rng = createRng(7);
      let sol: number[] | null = null;
      for (let tries = 0; tries < 400 && !sol; tries += 1) {
        let v = [0, 1, 2].map(() => rng() * 16 - 8);
        for (let step = 0; step < 60; step += 1) {
          const M = [1, 2, 3].map((n) => [
            ...v.map((x) => n * x ** (n - 1)),
            P[n - 1]! - v.reduce((s, x) => s + x ** n, 0),
          ]);
          const det = (c: number[][]) =>
            c[0]![0]! * (c[1]![1]! * c[2]![2]! - c[1]![2]! * c[2]![1]!) -
            c[0]![1]! * (c[1]![0]! * c[2]![2]! - c[1]![2]! * c[2]![0]!) +
            c[0]![2]! * (c[1]![0]! * c[2]![1]! - c[1]![1]! * c[2]![0]!);
          const D = det(M);
          v = v.map(
            (x, j) =>
              x +
              det(
                M.map((r) =>
                  r.slice(0, 3).map((e, c) => (c === j ? r[3]! : e)),
                ),
              ) /
                D,
          );
        }
        if (
          v.every(Number.isFinite) &&
          [1, 2, 3].every(
            (n) =>
              Math.abs(v.reduce((s, x) => s + x ** n, 0) - P[n - 1]!) < 1e-8,
          )
        )
          sol = v;
      }
      expect(sol, "실수해가 없다").not.toBeNull();
      const [x, y, z] = sol as [number, number, number];
      const got = latexValue(ask!, { x, y, z });
      expect(Math.abs(got - latexValue(strip(p.answer)))).toBeLessThan(1e-5);
    });
  });

  it("084 일대일함수: 함수를 전부 늘어놓고 센다", () => {
    each("H1-084", (p) => {
      const X = setOf(p.content, "X");
      const Y = setOf(p.content, "Y");
      const cond = grab(p.content, /\(가\) (.+)/)[0]!;
      const pairs = [...cond.matchAll(/\$([^$]+)\$/g)].flatMap((m) => {
        const xs = [...m[1]!.matchAll(/f\((\d)\)/g)].map((k) => Number(k[1]));
        return xs.slice(1).map((x, i) => [xs[i]!, x] as const);
      });
      expect(pairs.length).toBeGreaterThan(0);
      let count = 0;
      const f = new Map<number, number>();
      const go = (i: number): void => {
        if (i === X.length) {
          if (pairs.every(([a, b]) => f.get(a)! < f.get(b)!)) count += 1;
          return;
        }
        for (const y of Y) {
          if ([...f.values()].includes(y)) continue;
          f.set(X[i]!, y);
          go(i + 1);
          f.delete(X[i]!);
        }
      };
      go(0);
      expectNumber(p, count);
    });
  });

  it("085 무게중심: 내분점의 좌표를 직접 구해 평균을 낸다", () => {
    const backs = new Set<boolean>();
    each("H1-085", (p) => {
      const at = (n: string) =>
        grab(p.content, new RegExp(`\\$${n}\\((-?\\d+), (-?\\d+)\\)\\$`)).map(
          Number,
        ) as [number, number];
      const [m, n] = grab(p.content, /\$(\d+):(\d+)\$/).map(Number) as [
        number,
        number,
      ];
      const inner = (P: number[], Q: number[]) =>
        [0, 1].map((i) => (m * Q[i]! + n * P[i]!) / (m + n));
      const center = (T: number[][]) => {
        const [A, B, C] = T as [number[], number[], number[]];
        const D = [inner(A, B), inner(B, C), inner(C, A)];
        return [0, 1].map((i) => D.reduce((s, d) => s + d[i]!, 0) / 3);
      };
      const back = p.content.includes("$C(a, b)$");
      backs.add(back);
      if (!back) {
        const [a, b] = center([at("A"), at("B"), at("C")]);
        expectNumber(p, a! + b!);
        return;
      }
      const G = grab(p.content, /좌표가 \$\((-?\d+), (-?\d+)\)\$/).map(Number);
      const hits: number[] = [];
      for (let a = -40; a <= 40; a += 1)
        for (let b = -40; b <= 40; b += 1) {
          const c = center([at("A"), at("B"), [a, b]]);
          if (near(c[0]!, G[0]!) && near(c[1]!, G[1]!)) hits.push(a + b);
        }
      expect(hits).toHaveLength(1);
      expectNumber(p, hits[0]!);
    });
    expect(backs.size).toBe(2);
  });

  it("087 정삼각형: 원을 돌며 넓이를 재어 최대 · 최소를 찾는다", () => {
    const asks = new Set<string>();
    each("H1-087", (p) => {
      const [c, l] = grab(
        p.content,
        /^원 \$([^$]+)\$ 위.*직선 \$([^$]+)\$ 위/,
      ) as [string, string];
      const [cl, cr] = c.split("=") as [string, string];
      const F = (x: number, y: number) => latexValue(cl, { x, y });
      const h = -(F(1, 0) - F(-1, 0)) / 4;
      const k = -(F(0, 1) - F(0, -1)) / 4;
      const r = Math.sqrt(latexValue(cr));
      const [la, lb] = l.split("=") as [string, string];
      const L = (x: number, y: number) =>
        latexValue(la, { x, y }) - latexValue(lb, { x, y });
      const C = L(0, 0);
      const [A, B] = [L(1, 0) - C, L(0, 1) - C];
      let [max, min] = [0, Infinity];
      for (let i = 0; i < 20000; i += 1) {
        const t = (i * Math.PI) / 10000;
        const [x, y] = [h + r * Math.cos(t), k + r * Math.sin(t)];
        const height = Math.abs(A * x + B * y + C) / Math.hypot(A, B);
        const side = height / Math.sin(Math.PI / 3);
        const area = (side * height) / 2;
        max = Math.max(max, area);
        min = Math.min(min, area);
      }
      expect(min).toBeGreaterThan(0.1);
      const ask = grab(p.content, /넓이의 (.+)을 구하시오/)[0]!;
      asks.add(ask);
      const truth = ask === "최댓값" ? max : ask === "최솟값" ? min : max * min;
      const v = latexValue(strip(p.answer));
      expect(Math.abs(v - truth) / truth).toBeLessThan(1e-5);
      for (const d of p.distractors ?? [])
        expect(Math.abs(latexValue(strip(d)) - truth) / truth).toBeGreaterThan(
          1e-3,
        );
    });
    expect(asks.size).toBe(3);
  });
});
