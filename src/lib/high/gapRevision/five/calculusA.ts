/**
 * 다섯 과목 새 판 — 미적분1 열두 유형(처음 판은 `gap/algebraCalculusB.ts`).
 */
import { eul, ga as iga, ro } from "../../josa";
import { type Q, q, qMul, qTex, qValue, surd, surdTex } from "../../numbers";
import { coefPrefix, plusConst } from "../../pick";
import { add, evalAt, factorTex, mul, type Poly, polyTex } from "../../poly";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
  type Wrongs,
} from "./shared";

/** 까닭에 쓰는 말 — 식 뒤의 조사를 읽는 소리에 맞춘다. */
const wo = (x: string | number) => `${x}${eul(String(x))}`;
const uro = (x: string | number) => `${x}${ro(String(x))}`;
const iGa = (x: string | number) => `${x}${iga(String(x))}`;

type Numeric = readonly [value: Q | number, why: string];

const val = (v: Q | number) => (typeof v === "number" ? v : qValue(v));
const whole = (v: Q | number) => Number.isInteger(val(v));

/** 정답과 부호가 같고 크기가 가까운 것 · 정수인 것을 앞으로 — 셈하지 않고 지워지는 값을 뒤로 민다. */
function near(answer: Q | number, list: readonly Numeric[]): Wrongs {
  const a = val(answer);
  const rank = (v: Q | number) => {
    const r = val(v) / a;
    const size = Math.abs(r);
    const far = size < 1 / 10 || size > 10 ? 4 : r > 0 ? 0 : 2;
    return far + (whole(answer) && !whole(v) ? 1 : 0);
  };
  return [...list].sort((x, y) => rank(x[0]) - rank(y[0]));
}

/** `3x^{2}+kx-5` → 계수(낮은 차수부터). `k` 는 넘긴 값으로 읽는다. */
function coefs(tex: string, k = 0): number[] {
  const out: number[] = [];
  for (const m of tex.matchAll(/([+-]?)(\d*)(k?)(x?)(?:\^\{(\d+)\})?/g)) {
    if (!m[2] && !m[3] && !m[4]) continue;
    const at = m[4] ? Number(m[5] ?? 1) : 0;
    const size = (m[2] ? Number(m[2]) : 1) * (m[3] ? k : 1);
    while (out.length <= at) out.push(0);
    out[at]! += m[1] === "-" ? -size : size;
  }
  return out;
}

const integer = (p: HighProblem) => {
  const v = Number(p.answer.slice(1, -1));
  if (!Number.isInteger(v)) throw new Error(`정수 답이 아니다: ${p.answer}`);
  return v;
};

// ── CA-006 극한 조건으로 다른 꼴의 미분계수 극한 구하기 ──
type Limit = { k: Q; why: string } & (
  | { kind: "increment"; m: number; n: number; d: number }
  | { kind: "power"; n: number; root: number }
  | { kind: "quotient"; n: number }
);

/** 앞에 붙는 수 — 1 은 적지 않는다. */
const lead = (k: Q) => (k.d === 1 ? coefPrefix(k.n) : qTex(k));

function readLimit(tex: string, c: number): Limit {
  const D = `f'(${c})`;
  const inc = /f\(-?\d+([+-])(\d*)h\)-f\(-?\d+([+-])(\d*)h\)\}\{(\d*)h\}$/.exec(
    tex,
  );
  if (inc) {
    const num = (sign: string, s: string) =>
      (sign === "-" ? -1 : 1) * Number(s || 1);
    const [m, n, d] = [
      num(inc[1]!, inc[2]!),
      num(inc[3]!, inc[4]!),
      Number(inc[5] || 1),
    ];
    const step = (s: number) => {
      const h = `${coefPrefix(s)}h`;
      return `\\dfrac{f(${c}${s > 0 ? "+" : ""}${h})-f(${c})}{${h}}`;
    };
    const by = (s: number) =>
      s === d ? "" : `\\times ${qTex(q(Math.abs(s), d))}`;
    const [k, op] = [q(m - n, d), n > 0 ? "-" : "+"];
    return {
      kind: "increment",
      m,
      n,
      d,
      k,
      why: `$${tex}=\\lim_{h\\to 0} \\left\\{${step(m)}${by(m)}${op}${step(n)}${by(Math.abs(n))}\\right\\}=${lead(q(m, d))}${D}${op}${lead(q(Math.abs(n), d))}${D}=${lead(k)}${D}$`,
    };
  }
  const pow = /f\(x\^\{(\d)\}\)-f\(-?\d+\)\}\{x([+-]\d+)\}$/.exec(tex);
  if (pow) {
    const [n, root] = [Number(pow[1]), -Number(pow[2])];
    const k = q(n * root ** (n - 1));
    const rest = polyTex(
      Array.from({ length: n }, (_, i) => root ** (n - 1 - i)),
    );
    return {
      kind: "power",
      n,
      root,
      k,
      why: `$${tex}=\\lim_{x\\to ${root}} \\left\\{\\dfrac{f(x^{${n}})-f(${c})}{x^{${n}}${plusConst(-c)}}\\times (${rest})\\right\\}=${lead(k)}${D}$`,
    };
  }
  const [deg] = read(/f\(x\)-f\(-?\d+\)\}\{x\^\{(\d)\}/, tex) as [string];
  const n = Number(deg);
  const rest = polyTex(Array.from({ length: n }, (_, i) => c ** (n - 1 - i)));
  const k = q(1, n * c ** (n - 1));
  return {
    kind: "quotient",
    n,
    k,
    why: `$${tex}=\\lim_{x\\to ${c}} \\left\\{\\dfrac{f(x)-f(${c})}{${factorTex(c)}}\\times \\dfrac{1}{${rest}}\\right\\}=${lead(k)}${D}$`,
  };
}

function otherLimit(p: HighProblem): FivePatch {
  const [c, D] = [fact(p, "c"), fact(p, "D")];
  const [aTex, g, bTex] = read(
    /\$(\\lim[^$]*)=(-?\d+)\$일 때, \$([^$]*)\$의 값/,
    p.content,
  ) as [string, string, string];
  const G = Number(g);
  const [A, B] = [readLimit(aTex, c), readLimit(bTex, c)];
  const answer = qMul(B.k, q(D));
  if (qTex(answer) !== p.answer.slice(1, -1))
    throw new Error(`답이 어긋난다: ${p.answer}`);
  const by = (x: Q | number) => qMul(typeof x === "number" ? q(x) : x, q(D));
  const from = (d: Q) => qMul(B.k, d);

  const inB: Numeric[] = [];
  if (B.kind === "increment") {
    const { m, n, d } = B;
    inB.push(
      [
        by(q(m + n, d)),
        n > 0
          ? "두 항을 빼야 하는데 더했다"
          : "h의 계수가 음수인 항을 더해야 하는데 뺐다",
      ],
      [by(m - n), `분모의 ${uro(d)} 나누지 않았다`],
      [by(q(m, d)), `${wo(`f(${c})`)} 빼고 더한 뒤 앞의 항만 셈했다`],
      [by(q(Math.abs(n), d)), `${wo(`f(${c})`)} 빼고 더한 뒤 뒤의 항만 셈했다`],
      [D, `h의 계수를 맞추지 않고 f'(${c})의 값을 답했다`],
    );
    if (n < 0)
      inB.push([
        2 * D,
        `h의 계수를 맞추지 않고 두 항의 극한값을 모두 ${uro(`f'(${c})`)} 보아 더했다`,
      ]);
  } else if (B.kind === "power") {
    const { root, n, k } = B;
    const rest = polyTex(
      Array.from({ length: n }, (_, i) => root ** (n - 1 - i)),
    );
    if (root < 0)
      inB.push([
        by(-k.n),
        `${rest}에 ${wo(`x=${root}`)} 대입한 값의 부호를 틀렸다`,
      ]);
    inB.push([D, `${wo(rest)} 곱하지 않고 f'(${c})의 값을 답했다`]);
    if (root > 1)
      inB.push([
        by(root),
        `${rest}에 ${wo(`x=${root}`)} 대입하지 않고 ${root}만 곱했다`,
      ]);
  } else {
    inB.push(
      [D, `f'(${c})의 값을 그대로 답했다`],
      [
        by(B.k.d),
        `${qTex(B.k).replace(/\\dfrac\{1\}\{(\d+)\}/, "1/$1")}을 곱해야 하는데 ${wo(B.k.d)} 곱했다`,
      ],
      [by(qMul(B.k, B.k)), "인수분해하고 남은 식의 극한값을 두 번 곱했다"],
    );
  }
  const inA: Numeric[] = [];
  if (A.kind === "increment") {
    const { m, n, d } = A;
    if (d > 1)
      inA.push([
        from(q(G, m - n)),
        `주어진 극한에서 분모의 ${wo(d)} 빠뜨리고 ${wo(`f'(${c})`)} 구했다`,
      ]);
    if (m + n !== 0)
      inA.push([
        from(q(G * d, m + n)),
        `주어진 극한에서 두 항의 부호를 틀려 ${wo(`f'(${c})`)} 잘못 구했다`,
      ]);
  } else {
    if (A.kind === "power" && A.n === 3 && A.root === 1)
      inA.push([
        from(q(G, 2)),
        `x²+x+1의 극한값을 2로 보고 ${wo(`f'(${c})`)} 구했다`,
      ]);
    if (A.kind === "power" && A.root < 0)
      inA.push([
        from(q(G, -A.k.n)),
        `주어진 극한에서 곱한 식의 부호를 틀려 f'(${c})의 부호가 바뀌었다`,
      ]);
    inA.push([from(q(G)), `주어진 극한값을 그대로 f'(${c})의 값으로 보았다`]);
  }
  const last: Numeric[] =
    B.kind === "power"
      ? [[q(D, B.k.n), `곱해야 할 ${uro(B.k.n)} 나누었다`]]
      : [];
  const all = [...inB, ...inA, ...last];
  // x 가 음수로 다가가는 물음은 부호가 핵심이다 — 부호를 틀린 값을 앞에 그대로 둔다.
  const signed = B.kind === "power" && B.root < 0;
  return {
    branch: `${A.kind} → ${B.kind}`,
    solution: [
      A.why,
      `이 값이 $${G}$이므로 $f'(${c})=${D}$`,
      B.why,
      B.k.n === B.k.d
        ? `따라서 구하는 값은 $f'(${c})=${D}$`
        : `따라서 구하는 값은 $${qTex(B.k)}\\times ${D < 0 ? `(${D})` : D}=${qTex(answer)}$`,
    ].join("\n"),
    mistakes: signed
      ? [
          ...inB,
          ...near(answer, [...inA, ...last]).filter(
            ([v]) => typeof v !== "object" || v.d < 3,
          ),
        ]
      : near(answer, all),
  };
}

// ── CA-007 두 극한 조건과 곱의 미분계수 ──
function productDerivative(p: HighProblem): FivePatch {
  const [a, al, ga, f1, g1] = [
    fact(p, "p"),
    fact(p, "al"),
    fact(p, "ga"),
    fact(p, "f1"),
    fact(p, "g1"),
  ];
  const one = (h: string) => {
    const [n = "1", L] = read(
      new RegExp(
        `\\\\dfrac\\{${h}\\(x\\)[+-]\\d+\\}\\{x(?:\\^\\{(\\d)\\})?[+-]\\d+\\}=(-?\\d+)`,
      ),
      p.content,
    ) as [string | undefined, string];
    return { n: Number(n), L: Number(L) };
  };
  const [F, H] = [one("f"), one("g")];
  const answer = f1 * ga + al * g1;
  if (answer !== integer(p)) throw new Error("답이 어긋난다");
  const both = F.n > 1 && H.n > 1;
  const list: Numeric[] = [];
  if (F.n > 1 || H.n > 1)
    list.push([
      F.L * ga + al * H.L,
      `분모를 인수분해하지 않고 주어진 극한값을 그대로 ${uro(both ? `f'(${a}), g'(${a})` : F.n > 1 ? `f'(${a})` : `g'(${a})`)} 썼다`,
    ]);
  list.push(
    [f1 * ga - al * g1, "곱의 미분법에서 두 항을 더하지 않고 뺐다"],
    [f1 * al + ga * g1, "곱하는 함숫값 f와 g를 서로 바꾸었다"],
    [f1 * ga, "곱의 미분법에서 f(x)g'(x)를 빠뜨렸다"],
    [al * g1, "곱의 미분법에서 f'(x)g(x)를 빠뜨렸다"],
    [f1 * g1, "두 미분계수를 곱했다"],
    [-f1 * ga + al * g1, `g(${a})의 부호를 틀렸다`],
    [f1 + g1, "두 미분계수를 더했다"],
  );
  const patch: FivePatch = {
    branch: `분모 ${F.n}차 · ${H.n}차`,
    // 분모를 인수분해하지 않은 값이 이 유형의 으뜸 실수라 부호가 달라도 앞에 둔다.
    mistakes:
      F.n > 1 || H.n > 1
        ? [list[0]!, ...near(answer, list.slice(1))]
        : near(answer, list),
  };
  if (F.n > 1 || H.n === 1) return patch;
  // g 쪽 분모만 일차식이 아닌 것 — 인수분해하여 g'(a)를 구하는 셈이 빠져 있었다.
  const den = `x^{${H.n}}${plusConst(-(a ** H.n))}`;
  const rest = polyTex(
    Array.from({ length: H.n }, (_, i) => a ** (H.n - 1 - i)),
  );
  const k = H.n * a ** (H.n - 1);
  const old = `$g(x)$에서 같은 방법으로 $g(${a})=${ga}$, $g'(${a})=${g1}$`;
  if (!p.solution.includes(old)) throw new Error("고칠 줄을 못 찾았다");
  return {
    ...patch,
    solution: p.solution
      .split(old)
      .join(
        `$g(x)$에서 같은 방법으로 $g(${a})=${ga}$이고, $${den}=(${factorTex(a)})(${rest})$이므로 $\\lim_{x\\to ${a}} \\dfrac{g(x)-g(${a})}{${den}}=${k < 0 ? "-" : ""}\\dfrac{g'(${a})}{${Math.abs(k)}}=${H.L}$에서 $g'(${a})=${g1}$`,
      ),
  };
}

// ── <보기> 고르기의 보기 다섯 ──
const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"];
const MARKS = ["①", "②", "③", "④", "⑤"];

/**
 * <보기>에서 옳은 것을 고르는 보기 다섯을 다시 짓는다(참거짓은 그대로).
 *
 * 하나만 판정해도 정답이 드러나는 배열과, 정답만 길이가 다른 배열을 막는다. 보기마다 정답과 판정이 같은 오답이
 * 둘쯤 되고, 정답과 길이가 같은 오답이 하나는 있다. `want` 는 되도록 정답이 앉을 자리(1 ~ 5)다.
 */
function rechoose(
  p: HighProblem,
  want: number,
): { content: string; answer: string } {
  const [truth, n] = [fact(p, "truth"), fact(p, "n")];
  const bits = Array.from({ length: n }, (_, i) => i);
  const has = (m: number, i: number) => (m >> i) & 1;
  const size = (m: number) => bits.filter((i) => has(m, i)).length;
  const names = (m: number) =>
    bits.filter((i) => has(m, i)).map((i) => JAMO[i]!);
  const order = (a: number, b: number) =>
    size(a) - size(b) || (names(a).join("") < names(b).join("") ? -1 : 1);
  const cost = (four: readonly number[]) => {
    const same = (m: number, i: number) => has(m, i) === has(truth, i);
    let c = 0;
    for (const i of bits) {
      const agree = four.filter((m) => same(m, i)).length;
      if (agree === 0 || agree === 4) return Infinity;
      c += (agree - 2) ** 2;
      // 둘만 판정해도 정답이 하나로 남는 짝은 적을수록 좋다
      for (const j of bits)
        if (j > i && !four.some((m) => same(m, i) && same(m, j))) c += 1;
    }
    const level = four.filter((m) => size(m) === size(truth)).length;
    if (level === 0 || level === 4) return Infinity;
    const at = four.filter((m) => order(m, truth) < 0).length + 1;
    return c + Math.abs(at - want) * 1.5;
  };
  const pool = Array.from({ length: 2 ** n - 1 }, (_, i) => i + 1)
    .filter((m) => m !== truth)
    .sort(order);
  let best: number[] = [];
  let least = Infinity;
  const pick = (from: number, four: number[]) => {
    if (four.length === 4) {
      const c = cost(four);
      if (c < least) [least, best] = [c, four];
      return;
    }
    for (let i = from; i < pool.length; i += 1)
      pick(i + 1, [...four, pool[i]!]);
  };
  pick(0, []);
  if (best.length !== 4) throw new Error("보기 다섯을 못 지었다");
  const five = [...best, truth].sort(order);
  const stem = p.content.split("\n①")[0]!;
  return {
    content: [
      stem,
      ...five.map((m, i) => `${MARKS[i]} ${names(m).join(", ")}`),
    ].join("\n"),
    answer: MARKS[five.indexOf(truth)]!,
  };
}

// ── CA-009 두 그래프로 합 · 곱 · 합성함수의 연속 판정 ──
/** 정답이 앉을 자리 — 한 번호에 몰리지 않게 한다. */
const GRAPHS_AT = [3, 4, 4, 2, 5, 3, 1, 2, 4, 1];

/** v6 은 y=f(x) 의 -1 이 -2 곁에 붙어 있었다 — 눈금 오른쪽 위로 옮기고 O 는 아래로 비킨다. */
function clearTick(spec: HighProblem["figureSpec"]): Record<string, unknown> {
  const old = spec as { labels: Record<string, Record<string, unknown>> };
  const { flx1, fO } = old.labels;
  if (!flx1 || !fO) throw new Error("옮길 이름표를 못 찾았다");
  return {
    ...old,
    labels: {
      ...old.labels,
      flx1: { ...flx1, dx: 10, dy: -10 },
      fO: { ...fO, dx: -10, dy: 10 },
    },
  };
}

function twoGraphs(p: HighProblem, variant: number): FivePatch {
  const lines = p.solution.split("\n").map((line) => {
    // g(x) 의 극한값이 0 이면 두 값을 적은 식이 빠지고 결과만 남아 있었다.
    const read0 = line.replace(
      /\$\\lim_\{x\\to (-?\d[+-])\} \\\{f\(x\)[+-]g\(x\)\\\}=(-?\d+)\$/g,
      (whole0, side: string, v: string) =>
        `$x\\to ${side}$일 때 $f(x)$, $g(x)$의 극한값이 각각 $${v}$, $0$이므로 ${whole0}`,
    );
    if (read0 === line) return line;
    if (/함숫값은 \$-?\d+\$/.test(line)) throw new Error("함숫값도 비어 있다");
    return read0
      .replace("이므로 극한값은", "이다. 따라서 극한값은")
      .replace(
        "이므로 극한값이 존재하지",
        "이다. 두 값이 다르므로 극한값이 존재하지",
      );
  });
  return {
    branch: "두 그래프",
    mistakes: "built-in",
    ...rechoose(p, GRAPHS_AT[variant]!),
    ...(variant === 6 ? { figureSpec: clearTick(p.figureSpec) } : {}),
    solution: lines
      .join("\n")
      .replace("따라서 알맞은 것은", "따라서 옳은 것은"),
  };
}

// ── CA-012 도함수의 그래프로 증감과 극값 판정하기 ──
/** 같은 구간을 두 번 묻던 보기를 다른 구간의 비교로 바꾼다(참거짓은 그대로). */
const OTHER_SPAN: Readonly<
  Record<
    number,
    { jamo: string; from: string; to: string; why: string; at: number }
  >
> = {
  3: {
    at: 4,
    jamo: "ㄴ",
    from: "$f(-1)<f(1)$",
    to: "$f(-4)>f(-1)$",
    why: "열린구간 $(-4, -1)$에서 $f'(x)<0$이므로 $f(x)$는 닫힌구간 $[-4, -1]$에서 감소한다. 따라서 $f(-4)>f(-1)$이다.",
  },
  4: {
    at: 3,
    jamo: "ㄹ",
    from: "$f(-3)<f(-1)$",
    to: "$f(-1)<f(1)$",
    why: "열린구간 $(-1, 1)$에서 $f'(x)<0$이므로 $f(x)$는 닫힌구간 $[-1, 1]$에서 감소한다. 따라서 $f(-1)>f(1)$이다.",
  },
};
function derivativeGraph(p: HighProblem, variant: number): FivePatch {
  const base = { branch: "도함수의 그래프", mistakes: "built-in" } as const;
  const fix = OTHER_SPAN[variant];
  if (!fix) return base;
  const old = `${fix.jamo}. ${fix.from}`;
  if (!p.content.includes(old)) throw new Error("고칠 보기를 못 찾았다");
  const content = p.content.split(old).join(`${fix.jamo}. ${fix.to}`);
  return {
    ...base,
    ...rechoose({ ...p, content }, fix.at),
    solution: p.solution
      .split("\n")
      .map((l) =>
        l.startsWith(`${fix.jamo}. `) ? `${fix.jamo}. ${fix.why}` : l,
      )
      .join("\n")
      .replace("따라서 알맞은 것은", "따라서 옳은 것은"),
  };
}

// ── CA-014 극한 조건 둘로 다항함수의 도함수 정하기 ──
function derivativeFromLimits(p: HighProblem): FivePatch {
  const [a, m, t, k] = [fact(p, "p"), fact(p, "m"), fact(p, "t"), fact(p, "k")];
  const [den, l] = read(
    /\\dfrac\{f\(x\)\}\{((?:[^{}]|\{\d\})*)\}=(-?\d+)/,
    p.content,
  ) as [string, string];
  const [top, L] = [coefs(den)[3]!, Number(l)];
  if (top * L !== k) throw new Error("최고차항의 계수가 어긋난다");
  const answer = (t - a) * (3 * k * (t - a) + m);
  if (answer !== integer(p)) throw new Error("답이 어긋난다");
  const by = (lead3: number, slope = m) => (t - a) * (lead3 * (t - a) + slope);
  const list: Numeric[] = [
    [by(k), "x³을 미분할 때 3을 곱하지 않아 f'(x)의 최고차항의 계수를 틀렸다"],
  ];
  if (top !== 1)
    list.push([
      by(3 * L),
      "(가)에서 분모의 최고차항의 계수를 곱하지 않고 극한값을 f(x)의 최고차항의 계수로 썼다",
    ]);
  if (a !== 0)
    list.push(
      [(t - a) * (3 * k * t + m), "(나)의 극한값을 그대로 a의 값으로 썼다"],
      [
        (t - a) * (3 * k * t + m + 3 * k * a),
        "a를 구할 때 이항하는 항의 부호를 틀렸다",
      ],
    );
  list.push([by(3 * k, -m), "(나)의 극한값의 부호를 틀렸다"]);
  if (t < 0 && a === 0)
    list.push([
      -3 * k * t * t + m * t,
      `${wo(`x=${t}`)} 대입할 때 음수의 제곱을 음수로 셈했다`,
    ]);
  list.push(
    [by(2 * k), "x³을 미분할 때 3이 아니라 2를 곱했다"],
    [3 * k * t + m - 3 * k * a, `인수 ${wo(factorTex(a))} 빠뜨리고 셈했다`],
    [by(3 * k, 0), "(나)의 극한값을 쓰지 않고 a를 0으로 두었다"],
  );
  return {
    branch: a === 0 ? "x=0에서의 극한" : "x≠0에서의 극한",
    mistakes: near(answer, list),
    // 「a=2이므로 a=2」 처럼 같은 말을 되풀이하던 줄
    ...(a === 0
      ? {
          solution: p.solution.replace(
            /=a=(-?\d+)\$이므로 \$a=\1\$/,
            "=a$이므로 $a=$1$$",
          ),
        }
      : {}),
  };
}

// ── CA-023 미정상수가 있는 곱 꼴 등식과 연속함수의 값 ──
function continuousQuotient(p: HighProblem): FivePatch {
  const [a, k, hide] = [fact(p, "p"), fact(p, "k"), fact(p, "hide")];
  const [rhs] = read(/\)f\(x\)=([^$]*)\$/, p.content) as [string];
  const P = coefs(rhs, k);
  if (evalAt(P, a) !== 0) throw new Error("우변이 나누어떨어지지 않는다");
  /** 조립제법의 몫 — `r` 로 나누고 나머지는 버린다. */
  const quotient = (c: Poly, r: number) => {
    const out: number[] = [];
    let carry = 0;
    for (let i = c.length - 1; i > 0; i -= 1) {
      carry = c[i]! + carry * r;
      out.unshift(carry);
    }
    return out;
  };
  const Qx = quotient(P, a);
  const answer = evalAt(Qx, a);
  if (answer !== integer(p)) throw new Error("답이 어긋난다");
  const [q0, q1] = [Qx[0]!, Qx[1]!];
  const cubic = Qx.length === 3;
  const list: Numeric[] = [
    [answer - 2 * q0, "인수분해할 때 몫의 상수항의 부호를 틀렸다"],
    [evalAt(Qx, -a), `몫에 x=${a} 대신 ${wo(`x=${-a}`)} 대입했다`],
  ];
  if (cubic)
    list.push(
      [answer - 2 * q1 * a, "인수분해할 때 몫의 일차항의 부호를 틀렸다"],
      ...(a < 0
        ? ([
            [
              answer - 2 * a * a,
              `${wo(`x=${a}`)} 대입할 때 음수의 제곱을 음수로 셈했다`,
            ],
          ] as const)
        : []),
      [answer - q0, "몫의 상수항을 빠뜨렸다"],
    );
  else {
    if (hide === 1)
      list.push([
        evalAt(quotient(coefs(rhs, -k), a), a),
        "k의 값을 구할 때 부호를 틀리고, 나누어 생긴 나머지는 버리고 몫만 썼다",
      ]);
    else if (a > 2)
      list.push([
        q1 * a + 2 * q1 + P[1]!,
        `k의 값을 구할 때 ${a}의 제곱을 ${a}×2로 셈하고, 상수항만 맞추어 인수분해했다`,
      ]);
    if (q1 !== 1) list.push([a + q0, `몫의 x의 계수 ${wo(q1)} 빠뜨렸다`]);
    list.push([
      q1 * a + P[1]!,
      "조립제법에서 끌어내려 곱한 수를 더하지 않고 x의 계수를 몫의 상수항으로 썼다",
    ]);
  }
  list.push(
    [
      evalAt(quotient(P, -a), a),
      `${iGa(factorTex(a))} 아니라 ${uro(factorTex(-a))} 나눈 몫을 썼다`,
    ],
    [k, "k의 값을 답했다"],
    [0, `주어진 등식에 ${wo(`x=${a}`)} 대입한 우변의 값 0을 답했다`],
  );
  return {
    branch: cubic ? "삼차식" : hide === 1 ? "이차식, 일차항 미정" : "이차식",
    mistakes: near(answer, list),
  };
}

// ── CA-025 적분 구간과 피적분식에 변수가 있는 등식 ──
function integralEquation(p: HighProblem): FivePatch {
  const [c, t, a, both] = [
    fact(p, "c"),
    fact(p, "t"),
    fact(p, "a"),
    fact(p, "both"),
  ];
  const [cube] = read(/\\,dt=(-?\d*)x\^\{3\}/, p.content) as [string];
  const k = cube === "" ? 1 : cube === "-" ? -1 : Number(cube);
  // 등식의 우변은 (x-c)² 으로 나누어떨어진다 — 두 조건에서 b 와 상수항을 다시 셈한다.
  const b = -(3 * k * c * c + 2 * a * c);
  const d = -(k * c ** 3 + a * c * c + b * c);
  const answer = 6 * k * t + 2 * a;
  if (answer !== integer(p)) throw new Error("답이 어긋난다");
  const again = (n: number): Q => q(6 * k * t * c * c + 2 * n, c * c);
  const list: Numeric[] = [
    [3 * k * t * t + 2 * a * t + b, "양변을 한 번만 미분한 식을 f(x)로 보았다"],
    [6 * k * t + a, "ax²을 두 번 미분한 것을 2a가 아니라 a로 보았다"],
    both
      ? [6 * k * t + 2 * b, "연립하여 구한 a, b의 값을 서로 바꾸어 썼다"]
      : [6 * k * t - 2 * a, "a의 부호를 틀렸다"],
    [
      6 * k * c + 2 * a,
      `${iGa(`f(${t})`)} 아니라 적분의 아래끝을 넣은 f(${c})의 값을 구했다`,
    ],
    [6 * k * t + 2 * a + b, "일차항을 두 번 미분해도 계수가 남는다고 보았다"],
  ];
  if (t !== 0)
    list.push([
      3 * k * t + 2 * a,
      "x³을 두 번 미분한 것을 6x가 아니라 3x로 보았다",
    ]);
  if (!both) {
    list.push([
      again(-(k * c ** 3 + b * c)),
      "a를 구할 때 우변의 상수항을 빠뜨렸다",
    ]);
    if (c < 0)
      list.push([
        again(-(-k * c ** 3 + b * c + d)),
        `a를 구할 때 (${c})³을 양수로 셈했다`,
      ]);
  }
  return {
    branch: both ? "미정상수 둘" : "미정상수 하나",
    mistakes: near(
      answer,
      list.filter(([v]) => whole(v)),
    ),
  };
}

// ── CA-026 일차식의 제곱으로 나눈 나머지 구하기 ──
function squareRemainder(p: HighProblem, variant: number): FivePatch {
  const [a, n, t, v, d, asPoly] = [
    fact(p, "p"),
    fact(p, "n"),
    fact(p, "t"),
    fact(p, "v"),
    fact(p, "d"),
    fact(p, "asPoly"),
  ];
  const branch = asPoly ? "나머지 구하기" : "나머지의 값";
  if (variant === 8) return { branch, mistakes: "first" };
  const [body] = read(/다항식 \$([^$]*)\$/, p.content) as [string];
  const P = coefs(body);
  const line = (value: number, slope: number) => [value - slope * a, slope];
  const list: [number[], string][] = [];
  const low = P[1]
    ? ([d - P[1], "미분할 때 일차항의 미분을 빠뜨렸다"] as const)
    : ([d - P[2]! * a, "이차항을 미분할 때 2를 곱하지 않았다"] as const);
  const other = P.reduce((s, c, i) => s + (i ? c * i * (-a) ** (i - 1) : 0), 0);
  const swapped = line(d, v);
  const top = d - (n - 1) * a ** (n - 1);
  if (asPoly) {
    list.push(
      [line(v, low[0]), low[1]],
      [[v + d * a, d], "b를 구할 때 이항하는 항의 부호를 틀렸다"],
    );
    if (a < 0)
      list.push([
        line(v, other),
        `${wo(`P'(${a})`)} 셈할 때 음수의 거듭제곱의 부호를 틀렸다`,
      ]);
    list.push(
      [swapped, `P(${a}), P'(${a})의 값을 서로 바꾸어 썼다`],
      [[v, d], `P(${a})의 값을 그대로 나머지의 상수항으로 썼다`],
      [line(v, top), "최고차항을 미분할 때 지수를 곱하지 않았다"],
    );
    return {
      branch,
      mistakes: list.map(([r, why]): [Wrong, string] => [polyTex(r), why]),
    };
  }
  list.push(
    [line(v, low[0]), low[1]],
    [[v + d * a, d], "b를 구할 때 이항하는 항의 부호를 틀렸다"],
    [[v, d], `P(${a})의 값을 그대로 나머지의 상수항으로 썼다`],
    [line(v, top), "최고차항을 미분할 때 지수를 곱하지 않았다"],
    [swapped, `P(${a}), P'(${a})의 값을 서로 바꾸어 썼다`],
    [[v - d * a, -d], `P'(${a})의 부호를 틀려 R(x)의 일차항의 부호가 바뀌었다`],
  );
  return {
    branch,
    mistakes: near(
      integer(p),
      list.map(([r, why]): Numeric => [evalAt(r, t), why]),
    ),
  };
}

// ── CA-027 삼차방정식 근의 부호 조건과 정수 개수 ──
function signedRoots(p: HighProblem): FivePatch {
  const [m, a, b, twoNeg] = [
    fact(p, "m"),
    fact(p, "a"),
    fact(p, "b"),
    fact(p, "twoNeg"),
  ];
  const g = [0, 3 * m * a * b, (-3 * m * (a + b)) / 2, m];
  const [hi, lo] = [evalAt(g, a), -evalAt(g, b)];
  const count = (twoNeg ? hi : lo) - 1;
  if (count !== integer(p)) throw new Error("답이 어긋난다");
  return {
    branch: twoNeg ? "양수 1개, 음수 2개" : "양수 2개, 음수 1개",
    mistakes: near(count, [
      [
        hi + lo - 1,
        "근의 부호는 따지지 않고 서로 다른 세 실근을 가질 조건만 썼다",
      ],
      [
        (twoNeg ? lo : hi) - 1,
        "양수인 근의 개수와 음수인 근의 개수를 서로 바꾸어 보았다",
      ],
      [count + 1, "두 근이 같아지는 극값에서의 k의 값도 세었다"],
      [count - 1, "k의 범위의 양 끝 값의 차에서 1이 아니라 2를 뺐다"],
      [count + 2, "k의 범위의 양 끝의 값을 모두 넣어 세었다"],
    ]),
  };
}

// ── CA-034 불연속인 두 함수의 곱이 연속일 조건 ──
function productContinuous(p: HighProblem): FivePatch {
  const [a0, a, shift] = [fact(p, "p"), fact(p, "a"), fact(p, "shift")];
  const cases = (h: string, edge: string) =>
    read(
      new RegExp(
        `${h}\\(x\\)=\\\\begin\\{cases\\}([^&]*) & \\(x<${edge}\\)\\\\\\\\([^&]*) & `,
      ),
      p.content,
    ).map((s) => coefs(s)) as [number[], number[]];
  const [fl, fr] = cases("f", String(a0 + shift));
  const [gl, gr] = cases("g", "a");
  /** 옮긴 함수 f(x+s) 의 조각 */
  const moved = (h: number[]) => [h[0]! + h[1]! * shift, h[1]!];
  const right = a > a0;
  const [zero, rest] = (right ? [fr, fl] : [fl, fr]).map(moved) as [
    number[],
    number[],
  ];
  const jump = right ? gr : gl;
  const root = (h: number[]) => q(-h[0]!, h[1]!);
  if (qValue(root(zero)) !== a) throw new Error("답이 어긋난다");
  const arg = shift ? `f(${factorTex(-shift)})` : "f(x)";
  const list: Numeric[] = [
    [a0, `${iGa(arg)} 불연속인 x의 값을 그대로 a로 보았다`],
  ];
  if (shift)
    list.push(
      [a + shift, `f(x)를 ${uro(arg)} 옮기지 않고 f(a)=0으로 구했다`],
      [a + 2 * shift, "그래프를 반대 방향으로 옮겼다"],
    );
  list.push(
    [root(rest), `${arg}에서 x=a가 속하지 않는 쪽의 식을 0으로 놓았다`],
    [-a, "일차방정식을 풀 때 이항하는 항의 부호를 틀렸다"],
    [root(jump), `g(${a0})=0이 되지 않는 쪽의 g(x)의 식을 0으로 놓았다`],
  );
  if (Math.abs(zero[1]!) > 1)
    list.push([-zero[0]!, "일차방정식에서 x의 계수로 나누지 않았다"]);
  list.push([
    right ? a0 + 1 : a0 - 1,
    `x=${a0}에서의 조건 a${right ? ">" : "<"}${a0}만 쓰고 그 범위의 가장 ${right ? "작은" : "큰"} 정수를 답했다`,
  ]);
  if (zero[1] !== rest[1])
    list.push([
      q(rest[0]! - zero[0]!, zero[1]! - rest[1]!),
      `${arg}의 두 식의 값이 같아지는 x의 값을 a로 보았다`,
    ]);
  // 자리를 묻는 물음이라 음수도 그럴듯하다 — 정수인 것만 앞으로 민다.
  return {
    branch: shift ? "옮긴 함수와의 곱" : "두 함수의 곱",
    mistakes: [
      ...list.filter(([v]) => whole(v)),
      ...list.filter(([v]) => !whole(v)),
      // 위의 넷이 모자랄 때만 쓴다
      [evalAt(moved(fr), a0), `x=${a0}에서의 ${arg}의 값을 a로 보았다`],
    ],
  };
}

// ── CA-042 입체에 내접하는 원기둥의 부피 최대 ──
function inscribedCylinder(p: HighProblem): FivePatch {
  if (fact(p, "solid") === 0) return { branch: "원뿔", mistakes: "first" };
  const [k, irr] = [fact(p, "k"), fact(p, "irr")];
  const c = k ** 3;
  const pi = (...s: Parameters<typeof surd>) => `${surdTex(surd(...s))}\\pi`;
  if (fact(p, "solid") === 2) {
    // 반구 — 반지름의 길이가 k√3 이고 높이가 k 일 때 최대인 것만 쓴다.
    if (!irr || `$${pi(2 * c, 0, 1)}$` !== p.answer)
      throw new Error("답이 어긋난다");
    return {
      branch: "반구",
      mistakes: [
        [pi(4 * c, 0, 1), "구에 내접할 때처럼 원기둥의 높이를 2x로 두었다"],
        [
          pi(3 * c, 0, 1),
          "밑면의 반지름의 길이를 반구의 반지름의 길이와 같게 두고 부피를 구했다",
        ],
        [
          pi(0, 3 * c, 6, 4),
          "밑면의 반지름의 길이와 높이가 같을 때 부피가 최대라고 보았다",
        ],
        [
          pi(q(2 * c, 3).n, 0, 1, q(2 * c, 3).d),
          "원기둥의 부피에 1/3을 곱했다",
        ],
      ],
    };
  }
  const right = irr ? pi(4 * c, 0, 1) : pi(0, 4 * c, 3, 9);
  if (`$${right}$` !== p.answer) throw new Error("답이 어긋난다");
  // 구의 부피(정답의 √3 배)보다 큰 값은 내접하는 원기둥의 부피가 될 수 없다.
  return {
    branch: "구",
    mistakes: [
      [
        irr ? pi(2 * c, 0, 1) : pi(0, 2 * c, 3, 9),
        "원기둥의 높이를 2x가 아니라 x로 두었다",
      ],
      [
        irr ? pi(6 * c, 0, 1) : pi(0, 2 * c, 3, 3),
        "밑면의 반지름의 길이를 구의 반지름의 길이와 같게 두고 부피를 구했다",
      ],
      [
        irr ? pi(0, 3 * c, 6, 2) : pi(0, c, 2, 2),
        "밑면의 지름의 길이와 높이가 같을 때 부피가 최대라고 보았다",
      ],
      [
        irr ? pi(0, 9 * c, 3, 4) : pi(3 * c, 0, 1, 4),
        "x가 구의 반지름의 길이의 절반일 때 부피가 최대라고 보았다",
      ],
    ],
  };
}

// ── CA-045 두 점의 속도와 다시 만날 때까지 거리 ──
function meetAgain(p: HighProblem): FivePatch {
  const [T, s, m, turn, askP] = [
    fact(p, "T"),
    fact(p, "s"),
    fact(p, "m"),
    fact(p, "turn"),
    fact(p, "askP"),
  ];
  const at = (h: Poly, x: number) => h.reduce((y, c, i) => y + c * x ** i, 0);
  const derive = (h: Poly) => h.slice(1).map((c, i) => c * (i + 1));
  const gap = mul([0, 1], mul([-T, 1], [s, 1]));
  const xQ = [0, -m * turn, m / 2];
  const xP = add(xQ, gap);
  const path = (x: Poly) => {
    const v = derive(x);
    const cuts: number[] = [];
    if (v.length === 2) cuts.push(-v[0]! / v[1]!);
    else {
      const D = v[1]! ** 2 - 4 * v[2]! * v[0]!;
      if (D > 0)
        for (const g of [-1, 1])
          cuts.push((-v[1]! + g * Math.sqrt(D)) / (2 * v[2]!));
    }
    const marks = [0, ...cuts.filter((r) => r > 0 && r < T), T];
    const parts = marks
      .slice(1)
      .map((b, i) => Math.abs(at(x, b) - at(x, marks[i]!)));
    return { marks, parts, total: parts.reduce((u, w) => u + w, 0) };
  };
  const [name, other] = askP ? ["P", "Q"] : ["Q", "P"];
  const mine = path(askP ? xP : xQ);
  const yours = path(askP ? xQ : xP);
  const { total, parts, marks } = mine;
  if (total !== integer(p)) throw new Error("답이 어긋난다");
  const last = parts[parts.length - 1]!;
  const first = parts[0]!;
  const x = askP ? xP : xQ;
  // 일차항을 적분할 때 1/2을 빠뜨린 부정적분으로 셈한 거리
  const wrong = x.map((c, i) => (i === 2 ? c + derive(x)[1]! / 2 : c));
  const noHalf = marks
    .slice(1)
    .reduce((u, b, i) => u + Math.abs(at(wrong, b) - at(wrong, marks[i]!)), 0);
  const after = [last, "운동 방향을 바꾼 뒤에 움직인 거리만 구했다"] as const;
  const before = [
    first,
    "운동 방향을 바꾸기 전까지 움직인 거리만 구했다",
  ] as const;
  // 앞뒤 두 거리를 다 보기에 넣으면 더해서 정답을 알 수 있다 — 하나는 맨 뒤로 민다.
  const [one, two] = last >= first ? [after, before] : [before, after];
  const list: Numeric[] = [
    [Math.abs(at(x, T)), "움직인 거리가 아니라 위치의 변화량의 크기를 구했다"],
    one,
    [noHalf, "속도의 일차항을 적분할 때 1/2을 곱하지 않았다"],
  ];
  if (!askP)
    list.push([
      2 * total,
      "속도의 그래프와 t축이 이루는 삼각형의 넓이에 1/2을 곱하지 않았다",
    ]);
  if (Math.abs(yours.total - Math.round(yours.total)) < 1e-9)
    list.push([
      Math.round(yours.total),
      `점 ${name}가 아니라 점 ${other}가 움직인 거리를 구했다`,
    ]);
  list.push(two);
  const patch: FivePatch = {
    branch: `점 ${name}가 움직인 거리`,
    mistakes: near(total, list),
  };
  if (!askP) return patch;
  // 이차식의 정적분 둘을 값만 적어 두었다 — 부정적분과 대입한 값을 보인다.
  const lines = p.solution.split("\n");
  const [ints] = read(/^\$(.*\\,dt)=[\d+]+=\d+\$$/, lines[3]!) as [string];
  lines[3] = `$F(t)=${polyTex(xP, "t")}$라 하면 ${marks.map((x) => `$F(${x})=${at(xP, x)}$`).join(", ")}이므로 $${ints}=${parts.join("+")}=${total}$`;
  return { ...patch, solution: lines.join("\n") };
}

export const BOOK: FiveBook = {
  "CA-006": {
    section: "미분계수",
    patch: otherLimit,
    drop: {
      3: "두 번째 극한이 f'(1) 그대로라 f'(1)만 구하고 멈추어도 맞는다",
      6: "v0 과 두 극한식이 글자까지 같고 주어진 값만 다르다",
    },
    extra: [109, 113],
  },
  "CA-007": { section: "도함수와 미분법(2)", patch: productDerivative },
  "CA-009": { section: "연속함수의 성질", patch: twoGraphs },
  "CA-012": {
    section: "함수의 극대와 극소",
    patch: derivativeGraph,
    drop: {
      3: "이미 연 v1 과 그래프의 생김새가 같고 왼쪽 점만 하나 옮긴 것이다",
    },
  },
  "CA-014": { section: "도함수와 미분법(1)", patch: derivativeFromLimits },
  "CA-023": { section: "함수의 연속", patch: continuousQuotient },
  "CA-025": {
    section: "정적분으로 정의된 함수",
    patch: integralEquation,
    shortOnly: { 4: "v3 과 구하는 함수와 묻는 값이 모두 같다" },
  },
  "CA-026": { section: "도함수와 미분법(2)", patch: squareRemainder },
  "CA-027": {
    section: "도함수의 방정식에서의 활용",
    patch: signedRoots,
    drop: {
      7: "v2 와 k 의 부호만 다르고 근의 조건과 답이 같다",
      11: "v4 와 k 의 부호만 다르고 근의 조건과 답이 같다",
    },
    extra: [110, 134],
  },
  "CA-034": {
    section: "연속함수의 성질",
    patch: productContinuous,
    shortOnly: {
      6: "f(x)의 두 식이 모두 x=3에서 0이라 다른 쪽 식을 0으로 놓아도 맞는다",
    },
  },
  "CA-042": {
    section: "함수의 그래프",
    patch: inscribedCylinder,
    shortOnly: {
      0: "v2 와 구의 반지름의 길이만 다르고 풀이와 오답의 까닭이 같다",
      4: "v2 와 구의 반지름의 길이만 다르고 풀이와 오답의 까닭이 같다",
      5: "v2 와 구의 반지름의 길이만 다르고 풀이와 오답의 까닭이 같다",
    },
    extra: [119],
  },
  "CA-045": {
    section: "정적분의 활용_속도와 거리",
    patch: meetAgain,
    drop: {
      1: "v0 과 두 속도의 차가 같아 다시 만나는 시각의 풀이가 같다",
      5: "v4 와 두 속도의 차가 같아 다시 만나는 시각의 풀이가 같다",
      7: "v8 과 두 속도의 차가 같아 다시 만나는 시각의 풀이가 같다",
    },
    extra: [114, 146, 453],
  },
};
