/**
 * 기출 보강 2차 공통수학 묶음 1 — 20유형의 지면과 값 검산.
 *
 * 발문 글자(081 은 `figureSpec` 의 곡선과 글자)에서 수를 다시 읽어 생성기와 다른 길로 답을 낸다 —
 * 집합은 부분집합 전수, 경우의 수는 전수 열거, 방정식은 대입과 수치 풀이, 역함수는 이분법.
 */
import { describe, expect, it } from "vitest";

import { GAP2_COMMON_1 } from "@/lib/high/gap2/common1";
import { describeGapPages, type GapProblem, makeGap } from "../helpers/gapPage";
import { latexHolds, latexValue } from "../helpers/latexValue";

const IDS = [
  "001",
  "004",
  "008",
  "010",
  "015",
  "017",
  "018",
  "019",
  "023",
  "036",
  "040",
  "047",
  "048",
  "049",
  "066",
  "072",
  "080",
  "081",
  "086",
  "089",
].map((n) => `H1-${n}`);
describeGapPages("common1", GAP2_COMMON_1, IDS);

const MARKS = [..."①②③④⑤"];
const JAMO = [..."ㄱㄴㄷㄹㅁ"];

function each(id: string, check: (p: GapProblem, where: string) => void) {
  const e = GAP2_COMMON_1.find((x) => x.rpmType === id);
  if (!e) throw new Error(`없는 유형 ${id}`);
  for (let i = 0; i < 80; i += 1) {
    const p = makeGap(e, i * 13 + 5);
    check(p, `${id} 씨앗 ${i * 13 + 5}\n${p.content}\n답 ${p.answer}`);
  }
}
const value = (tex: string) => latexValue(tex.replace(/^\$|\$$/g, ""));
function same(p: GapProblem, want: number, where: string) {
  expect(value(p.answer), where).toBeCloseTo(want, 6);
  for (const d of p.distractors ?? [])
    expect(Math.abs(value(d) - want), `${where}\n${d}`).toBeGreaterThan(1e-6);
}
/** 정규식의 묶음들 — 못 읽으면 던진다. */
function read(text: string, re: RegExp): string[] {
  const m = re.exec(text);
  if (!m) throw new Error(`${re} 를 못 읽었다: ${text}`);
  return m.slice(1).map((s) => s ?? "");
}
const ints = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);
const upto = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const add = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const subsets = (xs: readonly number[]): Set<number>[] =>
  Array.from(
    { length: 2 ** xs.length },
    (_, m) => new Set(xs.filter((_x, i) => (m >> i) & 1)),
  );
const eqSet = (a: ReadonlySet<number>, b: ReadonlySet<number>) =>
  a.size === b.size && [...a].every((x) => b.has(x));
const cup = (a: ReadonlySet<number>, b: ReadonlySet<number>) =>
  new Set([...a, ...b]);
const cap = (a: ReadonlySet<number>, b: ReadonlySet<number>) =>
  new Set([...a].filter((x) => b.has(x)));
const minus = (a: ReadonlySet<number>, b: ReadonlySet<number>) =>
  new Set([...a].filter((x) => !b.has(x)));
/** `$A=\{1, 2\}$` 의 원소. */
const listed = (text: string, name: string) =>
  new Set(
    ints(read(text, new RegExp(`\\$${name}=\\\\\\{([\\d, ]+)\\\\\\}`))[0]!),
  );

// ───────── 집합 기호를 글자에서 읽는 작은 해석기 ─────────
type El = string;
/** 집합 글을 원소의 정규형 글자로 — `\{1, \{2\}\}` → `{1,{2}}`. */
function parseSet(tex: string): { key: El; items: El[] | null } {
  const s = tex.replace(/\\varnothing/g, "{}").replace(/\\([{}])/g, "$1");
  let i = 0;
  const go = (): { key: El; items: El[] | null } => {
    while (s[i] === " ") i += 1;
    if (s[i] !== "{") {
      const m = /^\d+/.exec(s.slice(i));
      if (!m) throw new Error(`집합을 못 읽었다: ${tex}`);
      i += m[0].length;
      return { key: m[0], items: null };
    }
    i += 1;
    const items: El[] = [];
    while (s[i] !== "}") {
      if (s[i] === "," || s[i] === " ") i += 1;
      else items.push(go().key);
    }
    i += 1;
    return { key: `{${[...items].sort().join(",")}}`, items };
  };
  const out = go();
  if (s.slice(i).trim() !== "") throw new Error(`남은 글: ${tex}`);
  return out;
}
/** 발문의 집합 A — 나열하거나 조건으로 준 것. */
function setA(text: string): string[] {
  const cond = /A=\\\{x\\mid x\$는 (.*?)\$\\\}\$/.exec(text);
  if (cond) {
    const [a, b] = ints(cond[1]!);
    return upto(a!)
      .filter((x) => (cond[1]!.includes("약수") ? a! % x === 0 : x % b! === 0))
      .map(String);
  }
  return parseSet(read(text, /집합 \$A=(.*?)\$에/)[0]!).items ?? [];
}
function setTruth(A: string[], t: string): boolean {
  const n = /^\$n\(A\)=(\d+)\$$/.exec(t);
  if (n) return Number(n[1]) === A.length;
  const c = /부분집합의 개수는 \$(\d+)\$/.exec(t);
  if (c) return Number(c[1]) === 2 ** A.length;
  const [lhs, op] = read(
    t,
    /^\$(.*?)(\\in|\\notin|\\not\\subset|\\subset) A\$$/,
  );
  const x = parseSet(lhs!);
  if (op === "\\in") return A.includes(x.key);
  if (op === "\\notin") return !A.includes(x.key);
  const inside = x.items !== null && x.items.every((e) => A.includes(e));
  return op === "\\subset" ? inside : !inside;
}
const options = (p: GapProblem) =>
  p.content
    .split("\n")
    .filter((l) => MARKS.includes(l[0]!))
    .map((l) => l.slice(2));
/** 보기 다섯 가운데 `want` 인 것이 정답 하나뿐이다. */
function onlyOne(
  p: GapProblem,
  truth: (t: string) => boolean,
  want: boolean,
  where: string,
) {
  const got = options(p).map(truth);
  expect(
    got.map((g) => g === want),
    where,
  ).toEqual(MARKS.map((m) => m === p.answer));
}

// ───────── 다항식 — 계수를 글자에서 ─────────
/** `x` 의 값을 넣는 함수. */
const poly = (tex: string, env: Record<string, number> = {}) => {
  return (x: number) => latexValue(tex, { ...env, x });
};
type C = [number, number];
const cmul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
/** 정수에서의 값으로 최고차항의 계수가 1인 n차식의 계수(낮은 차수부터)를 되찾는다. */
function coefs(f: (x: number) => number, n: number): number[] {
  // 뉴턴 차분 → 표준형
  let col = Array.from({ length: n + 1 }, (_, i) => f(i));
  let basis = [1];
  let out = Array<number>(n + 1).fill(0);
  let fact = 1;
  for (let k = 0; k <= n; k += 1) {
    if (k > 0) fact *= k;
    const c = col[0]! / fact;
    out = out.map((v, i) => v + c * (basis[i] ?? 0));
    basis = [0, ...basis].map((v, i) => v - k * (basis[i] ?? 0));
    col = col.slice(1).map((v, i) => v - col[i]!);
  }
  return out;
}
/** 듀랑-커너 — 최고차항의 계수가 1인 다항식의 모든 복소수 근. */
function allRoots(c: readonly number[]): C[] {
  const n = c.length - 1;
  let z: C[] = Array.from({ length: n }, (_, i): C => [
    3 * Math.cos(1 + (2 * Math.PI * i) / n),
    3 * Math.sin(1 + (2 * Math.PI * i) / n),
  ]);
  const at = (x: C): C =>
    c.reduceRight<C>(
      (acc, k) => {
        const m = cmul(acc, x);
        return [m[0] + k, m[1]];
      },
      [0, 0],
    );
  for (let step = 0; step < 400; step += 1) {
    z = z.map((x, i) => {
      const num = at(x);
      const den = z.reduce<C>(
        (d, y, j) => (j === i ? d : cmul(d, [x[0] - y[0], x[1] - y[1]])),
        [1, 0],
      );
      const size = den[0] ** 2 + den[1] ** 2;
      const q = cmul(num, [den[0] / size, -den[1] / size]);
      return [x[0] - q[0], x[1] - q[1]];
    });
  }
  return z;
}

describe("common1 — 집합", () => {
  it("001 원소의 개수", () => {
    each("H1-001", (p, where) => {
      const t = p.content;
      const word =
        /학생 \$(\d+)\$명 가운데 .*?\$(\d+)\$명.*?\$(\d+)\$명.*?\$(\d+)\$명/.exec(
          t,
        );
      const num = (re: RegExp) => {
        const m = re.exec(t);
        return m ? Number(m[1]) : null;
      };
      const [u, a, b, both] = word
        ? word.slice(1).map(Number)
        : [
            num(/n\(U\)=(\d+)/),
            num(/n\(A\)=(\d+)/),
            num(/n\(B\)=(\d+)/),
            num(/n\(A\\cap B\)=(\d+)/),
          ];
      const none = num(/n\(A\^\{C\}\\cap B\^\{C\}\)=(\d+)/);
      const notBoth = num(/n\(A\^\{C\}\\cup B\^\{C\}\)=(\d+)/);
      // 원소의 개수 네 칸을 모두 훑어 조건에 맞는 것을 찾는다
      const found = new Set<number>();
      const askBoth = /\$n\(A\\cap B\)\$의 값/.test(t);
      for (let x = 0; x <= Math.min(a!, b!); x += 1) {
        const out = u! - (a! - x) - (b! - x) - x;
        if (out < 0) continue;
        if (both !== null && both !== x) continue;
        if (none !== null && none !== out) continue;
        if (notBoth !== null && notBoth !== u! - x) continue;
        found.add(askBoth ? x : out);
      }
      expect(found.size, where).toBe(1);
      same(p, [...found][0]!, where);
    });
  });

  it("004 기호의 옳고 그름", () => {
    each("H1-004", (p, where) => {
      const A = setA(p.content);
      onlyOne(
        p,
        (t) => setTruth(A, t),
        !p.content.includes("옳지 않은"),
        where,
      );
      // 약수의 집합에 «26 이 27 의 약수» 같은 뻔한 수를 대지 않는다 — 공약수가 있는 수만
      const of = /x\$는 \$(\d+)\$의 약수/.exec(p.content);
      if (!of) return;
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      for (const t of options(p)) {
        const x = /^\$(\d+)\\(?:not)?in A\$$/.exec(t);
        if (x && !A.includes(x[1]!))
          expect(gcd(Number(x[1]), Number(of[1])), where).toBeGreaterThan(1);
      }
    });
  });

  it("040 집합을 원소로 갖는 집합", () => {
    each("H1-040", (p, where) => {
      const A = setA(p.content);
      expect(
        A.some((x) => x.startsWith("{")),
        where,
      ).toBe(true);
      const good = p.content
        .split("\n")
        .filter((l) => /^[ㄱ-ㅁ]\. /.test(l))
        .filter((l) => setTruth(A, l.slice(3)))
        .map((l) => l[0]!);
      const picked = options(p)[MARKS.indexOf(p.answer)]!;
      expect(picked.split(", "), where).toEqual(
        JAMO.filter((j) => good.includes(j)),
      );
      expect(new Set(options(p)).size, where).toBe(5);
      expect(
        options(p).filter((o) => o.length === 1).length,
        where,
      ).toBeLessThan(3);
      // 보기 하나의 참거짓만 알아서는 선택지가 하나로 안 좁혀진다
      for (const j of JAMO.filter((c) => p.content.includes(`\n${c}. `)))
        expect(
          options(p).filter((o) => o.includes(j) === good.includes(j)).length,
          `${where}\n${j}`,
        ).toBeGreaterThan(1);
    });
  });

  it("010 부분집합 전수", () => {
    each("H1-010", (p, where) => {
      const [U, A, B] = ["U", "A", "B"].map((n) => listed(p.content, n));
      const op = p.content.includes("A\\cup X=B\\cup X") ? cup : cap;
      const size = /n\(X\)=(\d+)/.exec(p.content);
      const n = subsets([...U!]).filter(
        (X) =>
          eqSet(op(A!, X), op(B!, X)) && (!size || X.size === Number(size[1])),
      ).length;
      same(p, n, where);
    });
  });

  it("017 약수의 집합", () => {
    each("H1-017", (p, where) => {
      const [a, b] = [...p.content.matchAll(/\$(\d+)\$의 약수/g)].map((m) =>
        Number(m[1]),
      );
      const D = (n: number) => new Set(upto(n).filter((d) => n % d === 0));
      const [A, B] = [D(a!), D(b!)];
      const n = subsets([...B]).filter((X) => {
        const k = cap(A, X);
        if (p.content.includes("A\\cap X=A")) return eqSet(k, A);
        return p.content.includes("\\ne \\varnothing")
          ? k.size > 0
          : k.size === 0;
      }).length;
      same(p, n, where);
    });
  });

  it("049 집합이 아닌 모임", () => {
    const vague = /가까운|아주|매우|잘하는|재미있는|맛있는|유명한|키가 큰/;
    each("H1-049", (p, where) => {
      onlyOne(p, (t) => !vague.test(t), !p.content.includes("아닌"), where);
    });
  });

  it("066 원소의 합의 최솟값 — 부분집합 전수", () => {
    each("H1-066", (p, where) => {
      const u = Number(read(p.content, /x\$는 \$(\d+)\$ 이하의 자연수/)[0]);
      const k = Number(read(p.content, /n\(X\)=(\d+)/)[0]);
      const [A, B] = ["A", "B"].map((n) => listed(p.content, n));
      const pass = subsets(upto(u)).filter(
        (X) => X.size === k && eqSet(minus(A!, X), minus(B!, X)),
      );
      const least = (xs: Set<number>[]) =>
        Math.min(...xs.map((X) => add([...X])));
      const full = pass.filter((X) => cap(minus(X, A!), minus(X, B!)).size > 0);
      same(p, least(full), where);
      expect(least(pass), `(다) 가 놀고 있다 ${where}`).toBeLessThan(
        least(full),
      );
    });
  });
});

describe("common1 — 경우의 수", () => {
  it("008 네 자리 자연수 전수", () => {
    each("H1-008", (p, where) => {
      const [head, tail] = p.content.split(" 중에서 ");
      const D = new Set(ints(head!).slice(1).map(String));
      expect(D.size, where).toBe(ints(head!)[0]);
      const k = Number(read(tail!, /\$(\d+)\$의 배수/)[0]);
      const size = Number(read(tail!, /서로 다른 \$(\d)\$개/)[0]);
      expect(tail, where).toContain(size === 4 ? "네 자리" : "세 자리");
      let n = 0;
      for (let v = 10 ** (size - 1); v < 10 ** size; v += 1) {
        const s = [...String(v)];
        if (v % k === 0 && new Set(s).size === size && s.every((c) => D.has(c)))
          n += 1;
      }
      same(p, n, where);
    });
  });

  it("018 조합 등식 — n 을 하나씩 대입", () => {
    const perm = (n: number, r: number) =>
      Array.from({ length: r }, (_, i) => n - i).reduce((a, b) => a * b, 1);
    each("H1-018", (p, where) => {
      const eq = read(p.content, /등식 \$(.*?)\$/)[0]!;
      const holds = upto(80)
        .slice(1)
        .filter((n) => {
          const plain = eq.replace(
            /\{\}_\{([^}]*)\}\\mathrm\{([PC])\}_\{([^}]*)\}/g,
            (_, a: string, kind: string, b: string) => {
              const [N, r] = [latexValue(a, { n }), latexValue(b, { n })];
              return `(${kind === "P" ? perm(N, r) : perm(N, r) / perm(r, r)})`;
            },
          );
          return latexHolds(plain, { n });
        });
      expect(holds, where).toHaveLength(1);
      same(p, holds[0]!, where);
    });
  });

  it("019 약수의 개수", () => {
    each("H1-019", (p, where) => {
      const [head, tail] = p.content.split("약수 중에서 ");
      const ns = ints(head!);
      // 약수를 그냥 세는 벌(중1 수준)은 없다 — 공약수이거나 조건이 붙어 있다
      expect(ns, where).toHaveLength(tail === undefined ? 2 : 1);
      const fits = (d: number) => {
        if (tail === undefined) return true;
        if (tail.startsWith("짝수")) return d % 2 === 0;
        if (tail.startsWith("홀수")) return d % 2 === 1;
        return d % Number(read(tail, /^\$(\d+)\$의 배수/)[0]) === 0;
      };
      const n = upto(Math.min(...ns)).filter(
        (d) => ns.every((v) => v % d === 0) && fits(d),
      ).length;
      same(p, n, where);
      expect(p.solution, where).toContain("곱의 법칙");
    });
  });

  it("023 두 주사위 전수", () => {
    each("H1-023", (p, where) => {
      const faces = p.content.includes("정팔면체")
        ? 8
        : p.content.includes("정십이면체")
          ? 12
          : 6;
      const first = p.content.includes("정육면체") ? 6 : faces;
      const ks = [...p.content.matchAll(/\$(\d+)\$의 배수/g)].map((m) =>
        Number(m[1]),
      );
      const n = upto(first)
        .flatMap((x) => upto(faces).map((y) => x + y))
        .filter((s) => ks.some((k) => s % k === 0)).length;
      same(p, n, where);
    });
  });
});

/** 연립방정식의 실수해 — 직선 `x=ty` 와 `y=0` 을 훑는 대신 극좌표로 첫 식의 근을 찾는다. */
function solveSystem(text: string): [number, number][] {
  const [e1, e2] = read(text, /\\begin\{cases\}(.*?)\\\\(.*?)\\end\{cases\}/);
  const side = (eq: string) => {
    const [l, r] = eq.split("=");
    return {
      f: (x: number, y: number) => latexValue(l!, { x, y }),
      r: Number(r),
    };
  };
  const [g, h] = [side(e1!), side(e2!)];
  expect(g.r).toBe(0);
  const on = (a: number) => g.f(Math.cos(a), Math.sin(a));
  const out: [number, number][] = [];
  const N = 720;
  for (let i = 0; i < N; i += 1) {
    let lo = 0.0007 + (2 * Math.PI * i) / N;
    let hi = lo + (2 * Math.PI) / N;
    if (on(lo) * on(hi) > 0) continue;
    for (let k = 0; k < 60; k += 1) {
      const mid = (lo + hi) / 2;
      if (on(lo) * on(mid) <= 0) hi = mid;
      else lo = mid;
    }
    const [c, s] = [Math.cos(lo), Math.sin(lo)];
    const r2 = h.r / h.f(c, s);
    if (r2 > 0) out.push([Math.sqrt(r2) * c, Math.sqrt(r2) * s]);
  }
  return out;
}

describe("common1 — 방정식과 인수분해", () => {
  it("015 해의 합의 최댓값", () => {
    each("H1-015", (p, where) => {
      const sols = solveSystem(p.content);
      expect(sols, where).toHaveLength(4);
      same(p, Math.max(...sols.map(([x, y]) => x + y)), where);
    });
  });

  it("089 곱 · 차의 최솟값", () => {
    each("H1-089", (p, where) => {
      const sols = solveSystem(p.content);
      expect(sols, where).toHaveLength(4);
      const ask = p.content.includes("$xy$의 최솟값")
        ? (x: number, y: number) => x * y
        : (x: number, y: number) => x - y;
      if (p.content.includes("정수"))
        for (const v of sols.flat())
          expect(Math.abs(v - Math.round(v)), where).toBeLessThan(1e-6);
      same(p, Math.min(...sols.map(([x, y]) => ask(x, y))), where);
    });
  });

  it("036 두 허근의 거듭제곱의 합 — 근을 수치로", () => {
    each("H1-036", (p, where) => {
      const f = poly(read(p.content, /사차방정식 \$(.*?)=0\$/)[0]!);
      const e = Number(read(p.content, /\\alpha\^\{(\d)\}/)[0]);
      const roots = allRoots(coefs(f, 4));
      const im = roots.filter((z) => Math.abs(z[1]) > 1e-6);
      expect(im, where).toHaveLength(2);
      const pow = (z: C) => (e === 2 ? cmul(z, z) : cmul(cmul(z, z), z));
      same(p, add(im.map((z) => pow(z)[0])), where);
    });
  });

  it("072 허근을 대입해 계수를 푼다", () => {
    each("H1-072", (p, where) => {
      const eq = read(p.content, /삼차방정식 \$(.*?)=0\$/)[0]!;
      const root = read(p.content, /한 근이 \$(.*?)\$일/)[0]!;
      const re = latexValue(root, { i: 0 });
      const z: C = [re, latexValue(root, { i: 1 }) - re];
      // 계수는 a, b 에 대하여 일차 — 각 항의 계수를 대입으로 읽는다
      const at = (a: number, b: number): C => {
        const c = coefs(poly(eq, { a, b }), 3);
        return c.reduceRight<C>(
          (acc, k) => {
            const m = cmul(acc, z);
            return [m[0] + k, m[1]];
          },
          [0, 0],
        );
      };
      const [o, da, db] = [at(0, 0), at(1, 0), at(0, 1)];
      const [p1, p2] = [da[0] - o[0], da[1] - o[1]];
      const [q1, q2] = [db[0] - o[0], db[1] - o[1]];
      const det = p1 * q2 - p2 * q1;
      const a = (-o[0] * q2 + o[1] * q1) / det;
      const b = (-p1 * o[1] + p2 * o[0]) / det;
      const ask = read(p.content, /대하여 \$(.*?)\$의 값/)[0]!;
      same(p, latexValue(ask, { a, b }), where);
    });
  });

  it("047 사차식의 인수분해", () => {
    each("H1-047", (p, where) => {
      const [shown, form] = read(
        p.content,
        /다항식 \$(.*?)\$[이가] \$(.*?)\$로 인수분해될/,
      );
      const known = shown!.includes("ax");
      let a = 0;
      if (known) {
        const zero = -latexValue(read(form!, /^\((.*?)\)/)[0]!, { x: 0 });
        const [p0, p1] = [0, 1].map((v) => poly(shown!, { a: v })(zero));
        a = -p0! / (p1! - p0!);
      }
      const roots = allRoots(coefs(poly(shown!, { a }), 4));
      const real = roots.filter((z) => Math.abs(z[1]) < 1e-6).map((z) => -z[0]);
      const im = roots.filter((z) => Math.abs(z[1]) >= 1e-6);
      expect([real.length, im.length], where).toEqual([2, 2]);
      const c = -(im[0]![0] + im[1]![0]);
      const d = cmul(im[0]!, im[1]!)[0];
      const s = known ? latexValue(read(form!, /^\((.*?)\)/)[0]!, { x: 0 }) : 0;
      same(p, (known ? a - s : 0) + add(real) + c + d, where);
    });
  });

  it("086 완전제곱식 — k 를 하나씩 넣어 본다", () => {
    each("H1-086", (p, where) => {
      const body = read(p.content, /다항식 \$(.*?)\+k\$가/)[0]!;
      const c = coefs(poly(body), 4);
      // (x²+sx+h)² 와 견주어 s, h 를 정하고 일차항으로 확인한다
      const s = c[3]! / 2;
      const h = (c[2]! - s * s) / 2;
      expect(2 * s * h, where).toBeCloseTo(c[1]!, 6);
      const k = h * h - c[0]!;
      const [withK, t] = read(p.content, /\$(k\+)?f\((-?\d+)\)\$의 값/);
      const x = Number(t);
      same(p, (withK ? k : 0) + x * x + s * x + h, where);
      const f = poly(body);
      for (const v of [0.3, 1.7, -2.4])
        expect(f(v) + k, where).toBeCloseTo((v * v + s * v + h) ** 2, 5);
    });
  });
});

type Fn = (x: number) => number;
/** 단조함수의 역함수 — 이분법. */
const inverse =
  (f: Fn, lo: number, hi: number): Fn =>
  (y) => {
    let [a, b] = [lo, hi];
    const up = f(b) > f(a);
    for (let i = 0; i < 90; i += 1) {
      const m = (a + b) / 2;
      if (f(m) < y === up) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
/** `f\circ (g\circ f)^{-1}` 을 글자 그대로 해석한다. 오른쪽 것부터 적용한다. */
function compose(tex: string, fns: Record<string, Fn>, lo: number, hi: number) {
  const s = tex.replace(/\\circ/g, "").replace(/\s/g, "");
  let i = 0;
  const seq = (): Fn => {
    const parts: Fn[] = [];
    while (i < s.length && s[i] !== ")") {
      let h: Fn;
      if (s[i] === "(") {
        i += 1;
        h = seq();
        i += 1;
      } else {
        const f = fns[s[i]!];
        if (!f) throw new Error(`모르는 함수: ${tex}`);
        h = f;
        i += 1;
      }
      if (s.startsWith("^{-1}", i)) {
        i += 5;
        h = inverse(h, lo, hi);
      }
      parts.push(h);
    }
    return (x) => parts.reduceRight((v, f) => f(v), x);
  };
  return seq();
}

describe("common1 — 함수와 행렬", () => {
  it("080 합성함수의 역함수 — 식 그대로 계산", () => {
    each("H1-080", (p, where) => {
      const [f, g] = ["f", "g"].map((n) =>
        poly(read(p.content, new RegExp(`\\$${n}\\(x\\)=(.*?)\\$`))[0]!),
      );
      const [expr, at] = read(p.content, /대하여 \$(\(.*\))\((-?\d+)\)\$의 값/);
      const h = compose(expr!, { f: f!, g: g! }, -1e4, 1e4);
      same(p, h(Number(at)), where);
    });
  });

  it("081 그래프 읽기 — 그림의 곡선에서 계산", () => {
    type Spec = {
      curves: { coefficients: number[]; domain: [number, number] }[];
      labels: { at: [number, number]; text: string }[];
      segments: { from: number[]; to: number[]; dashed?: boolean }[];
    };
    each("H1-081", (p, where) => {
      const spec = p.figureSpec as Spec;
      const { coefficients, domain } = spec.curves[0]!;
      const f: Fn = (x) => coefficients.reduce((v, c) => v * x + c, 0);
      const pos = Object.fromEntries(
        spec.labels
          .filter((l) => /^\$[a-e]\$$/.test(l.text))
          .map((l) => [l.text[1]!, l.at[0]]),
      );
      expect(Object.keys(pos).join(""), where).toBe("abcde");
      const expr = read(p.content, /같을 때, \$(.*?)\$의 값/)[0]!;
      const total = (tex: string) =>
        add(
          tex.split("+").map((t) => {
            const m = /^(.*)\(([a-e])\)$/.exec(t);
            if (!m) return pos[t]!;
            return compose(m[1]!, { f }, 0, 10.5)(pos[m[2]!]!);
          }),
        );
      const want = total(expr);
      const got = (tex: string) => total(tex.replace(/\$/g, ""));
      expect(Math.abs(got(p.answer) - want), where).toBeLessThan(0.02);
      for (const d of p.distractors ?? [])
        expect(Math.abs(got(d) - want), `${where} ${d}`).toBeGreaterThan(0.02);
      // 점선은 모두 축에 평행하고, 가로 점선은 곡선에서 직선 y=x 로 간다
      for (const s of spec.segments.filter((v) => v.dashed)) {
        const [dx, dy] = [s.from[0]! - s.to[0]!, s.from[1]! - s.to[1]!];
        expect(dx === 0 || dy === 0, where).toBe(true);
        if (dx === 0) continue;
        expect(f(s.from[0]!), where).toBeCloseTo(s.from[1]!, 2);
        expect(s.to[0], where).toBe(s.to[1]);
        expect(s.from[0]! >= domain[0] && s.from[0]! <= domain[1]).toBe(true);
      }
    });
  });

  it("048 모든 성분의 합 — 성분마다 식을 푼다", () => {
    each("H1-048", (p, where) => {
      const [A, B] = ["A", "B"].map((n) =>
        ints(
          read(
            p.content,
            new RegExp(`\\$${n}=\\\\begin\\{pmatrix\\}(.*?)\\\\end`),
          )[0]!,
        ),
      );
      expect(A!.length, where).toBe(B!.length);
      const tail = p.content.split("에 대하여 ")[1]!;
      const eq = [...tail.matchAll(/\$([^$]*=[^$]*)\$/g)].map((m) => m[1]!);
      const low = (t: string) => t.toLowerCase();
      const cell = A!.map((a, i) => {
        const b = B![i]!;
        if (eq.length === 0)
          return latexValue(low(read(tail, /행렬 \$(.*?)\$의/)[0]!), { a, b });
        // 정수 전부를 넣어 등식이 모두 서는 x 를 찾는다
        const xs: number[] = [];
        for (let x = -90; x <= 90; x += 1) {
          const ys = eq.length === 1 ? [0] : [a - x];
          if (
            ys.some((y) => eq.every((e) => latexHolds(low(e), { a, b, x, y })))
          )
            xs.push(x);
        }
        expect(xs, where).toHaveLength(1);
        return xs[0]!;
      });
      same(p, add(cell), where);
    });
  });
});
