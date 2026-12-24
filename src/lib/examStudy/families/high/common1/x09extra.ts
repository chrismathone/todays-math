/**
 * HC10109 나머지와 인수정리(1) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 모자란 칸에 둔다. `args`는 비우고 `more`로 조건을 고른다. 각 구조의 머리
 * 주석에 «무엇이 새로운가»를 적는다. 나누는 식은 일차식뿐이다 — 이차식으로 나눈 나머지(HC10110), 조립제법, 근과 계수의
 * 관계는 쓰지 않는다.
 *
 * 문항 수(총괄 2026-12-24): 상수만 달라 풀이의 판단이 같은 묶음은 다섯까지 둔다. 갈래가 부호만 다른 꼴이면 한 묶음이다 —
 * 고르는 단계가 한 갈래를 절반 이하로 두므로 그런 구조는 2 : 2로 4문항이다. 판단이 다른 두 갈래이면 5 : 5로 10이다.
 * 배수 · 부호 · 평행이동으로 같아지는 것은 `twin`으로 뺀다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다:
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되도록 쓰고, 수 보기는 가장 가까운 다른 보기에서 12 이하이다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다. 부분 점수는 «덜 한 상태»다.
 * - 발문의 수 하나나 부호 하나를 바꾸어도 답이 그대로인 조건은 쓰지 않는다(`firm` — 변조 시험과 같은 변조).
 * - 묻는 값이 발문에 고정된 인수의 근이 되지 않게 한다(핵심 단계를 건너뛰는 발문).
 */
import {
  E,
  at,
  divide,
  eq,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  plus,
  power,
  put,
  rat,
  res,
  root,
  scale,
  solve,
  times,
} from "../check";
import { seat } from "../more";
import { P, p, sgn, wrap } from "../mp";
import { spec, type Fact, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { C, L, coefs, run, value } from "./linear";
import { p09 } from "./p09";
import { eulOf, iOf, roOf } from "./xkit";

/**
 * 공개한 유형의 조건(고치지 않고 읽기만 한다). 새 유형의 `twin`은 같은 유형 안에서만 견주므로, 공개한 다른 유형과
 * 다항식이 같은 것은 여기서 따로 막는다(둘째 재검토 2026-12-24 — 공개-2와 1).
 */
const publishedArgs = (key: string) =>
  (p09.specs.find((s) => s.key === key)?.args ??
    []) as readonly (readonly number[])[];

const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const EXPAND = "m2-01-08-c1";
const SQUARE = "m3-04-03-c5";

/** 같은 문항으로 볼 열쇠 가운데 사전 순으로 앞의 것 */
const least = (...keys: string[]) => [...keys].sort()[0];
const sorted = (vs: readonly number[]) => [...vs].sort((a, b) => a - b);
const neg = (vs: readonly number[]) => vs.map((v) => -v);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 수 묶음을 최대공약수로 나누고 첫 수가 양수가 되게 한다(상수배 · 부호를 바꾼 짝을 한 열쇠로) */
const unit = (vs: readonly number[]) => {
  const g = vs.reduce((a, b) => gcd(a, b), 0) || 1;
  const s = Math.sign(vs.find((v) => v) ?? 1);
  return vs.map((v) => (v / g) * s).join(",");
};
/** 문자 앞의 계수: 1이면 문자만, -1이면 «-»만 */
const co = (k: number, letter: string) => P.v(letter).times(k).tex;
/** 이어 붙이는 «+계수×문자» */
const more1 = (k: number, letter: string) => {
  const t = co(k, letter);
  return t.startsWith("-") ? t : `+${t}`;
};
/** 식 앞의 수: 1이면 비우고, -1이면 «-»만 */
const lead = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 이어 쓰는 «+수×이름»: 1이면 «+이름», -1이면 «-이름» */
const plusTimes = (k: number, name: string) =>
  `${k > 0 ? "+" : ""}${lead(k)}${name}`;
/** 이차식 x²+bx+c에 v를 넣은 계산의 글 */
const sub2 = (b: number, c: number, v: number) => {
  const bv =
    b === 1
      ? `+${wrap(v)}`
      : b === -1
        ? `-${wrap(v)}`
        : `${sgn(b)}\\times ${wrap(v)}`;
  return `${wrap(v)}^2${b ? bv : ""}${sgn(c)}`;
};
/**
 * 일차식 x-r의 곱의 글. 같은 일차식이 겹치면 거듭제곱으로 쓴다(총괄 2026-12-24 재검토 — «(x+3)(x-2)(x-2)»).
 * r=0이면 «x»로 앞에 둔다.
 */
const factors = (rs: readonly number[]) => {
  const count = new Map<number, number>();
  for (const r of rs) count.set(r, (count.get(r) ?? 0) + 1);
  const keys = [...count.keys()].sort((a, b) =>
    a === 0 ? -1 : b === 0 ? 1 : 0,
  );
  return keys
    .map((r) => {
      const e = count.get(r)!;
      const base = r === 0 ? "x" : `(${L(r)})`;
      return e > 1 ? `${base}^${e}` : base;
    })
    .join("");
};
/** 세 수의 곱의 글 */
const times3 = (a: number, b: number, c: number) =>
  `${a}\\times ${wrap(b)}\\times ${wrap(c)}`;
/** 식을 x+h로 옮긴 식의 계수(평행이동한 짝을 한 열쇠로 모은다) */
const shifted = (tex: string, h: number) =>
  identity(put(E(tex), "x", plus(E("x"), n(h))))
    .map(int)
    .join(",");
/** k개를 고르는 모든 묶음 */
const choose = (vs: readonly number[], k: number): number[][] =>
  k === 0
    ? [[]]
    : vs.flatMap((v, i) =>
        choose(vs.slice(i + 1), k - 1).map((rest) => [v, ...rest]),
      );
/** 수 보기 다섯이 서로 다른 정수이고, 저마다 가장 가까운 다른 보기에서 12 넘게 떨어지지 않는가 */
const close = (answer: number, wrongs: readonly number[]) => {
  const values = [answer, ...wrongs];
  if (wrongs.length !== 4 || new Set(values).size !== 5) return false;
  if (!values.every(Number.isInteger)) return false;
  return values.every(
    (x, i) =>
      Math.min(
        ...values.filter((_, j) => j !== i).map((y) => Math.abs(x - y)),
      ) <= 12,
  );
};
/** 오답 후보에서 `close`를 지키는 넷을 앞의 것부터 고른다. 없으면 앞의 넷(그 조건은 `test`가 버린다). */
function fourClose(answer: number, all: readonly Wrong[]): Wrong[] {
  const seen = new Set([answer]);
  const list = all.filter(([v]) => {
    const x = Number(v);
    if (!Number.isInteger(x) || seen.has(x)) return false;
    seen.add(x);
    return true;
  });
  for (const pick of choose(span(0, list.length - 1), 4)) {
    const four = pick.map((i) => list[i]);
    if (
      close(
        answer,
        four.map(([v]) => Number(v)),
      )
    )
      return four;
  }
  return list.slice(0, 4);
}
/**
 * `fourClose`와 같으나, 서로 가까운 넷 가운데 정답보다 작은 오답의 수(보기는 작은 수부터 놓이므로 정답의 자리)가
 * `target`에 가장 가까운 넷을 고른다. 처음 넷만 고르면 정답이 늘 같은 자리에 놓이는 유형에 쓴다.
 */
function fourAt(
  answer: number,
  all: readonly Wrong[],
  target: number,
): Wrong[] {
  const seen = new Set([answer]);
  const list = all.filter(([v]) => {
    const x = Number(v);
    if (!Number.isInteger(x) || seen.has(x)) return false;
    seen.add(x);
    return true;
  });
  let best: Wrong[] | undefined;
  let gap = Infinity;
  for (const pick of choose(span(0, list.length - 1), 4)) {
    const four = pick.map((i) => list[i]);
    if (
      !close(
        answer,
        four.map(([v]) => Number(v)),
      )
    )
      continue;
    const d = Math.abs(
      four.filter(([v]) => Number(v) < answer).length - target,
    );
    if (d < gap) [best, gap] = [four, d];
  }
  return best ?? list.slice(0, 4);
}
const fine = (answer: number, wrong: readonly Wrong[]) =>
  close(
    answer,
    wrong.map(([v]) => Number(v)),
  );

/** 변조 시험(`scripts/qa/high-items/mutations.ts`)과 같은 변조: 수 하나에 1을 더하거나, 사이의 부호 하나를 바꾼다. */
function changed(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index! + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index! + 1),
  );
  return [...numbers, ...signs];
}
/** 발문의 수 하나나 부호 하나를 바꾸어도 검산의 답이 그대로이면 그 조건에서는 그 수가 답에 닿지 않는다. */
function firm<A extends readonly unknown[]>(
  s: HighSpec<A>,
  a: A,
): string | false {
  const item = s.make(...a);
  const form = item.form ?? 0;
  const text = item.slots.map(String);
  const answer = (slots: string[]) =>
    String(s.check(slots, form, [], undefined as never).answer);
  let base: string;
  try {
    base = answer(text);
  } catch (e) {
    return `검산이 던짐: ${(e as Error).message}`;
  }
  for (const [i, slot] of text.entries())
    for (const t of changed(slot)) {
      let out: string;
      try {
        out = answer(text.map((x, j) => (j === i ? t : x)));
      } catch {
        continue;
      }
      if (out === base) return `변조(${slot} → ${t})에도 답이 같음`;
    }
  return false;
}
/** `spec`에 변조 가드를 더한다. */
function guarded<A extends readonly unknown[]>(s: HighSpec<A>): HighSpec {
  const m = s.more!;
  return spec<A>({
    ...s,
    more: { ...m, audit: (...a: A) => m.audit?.(...a) || firm(s, a) },
  });
}

/* ── 기본 · 객관식 ───────────────────────────────────────────────────────── */
type Comp = [b: number, c: number, m: number, k: number, t: number];
const fq = (b: number, c: number, v: number) => v * v + b * v + c;
function compWrong([b, c, m, k, t]: Comp): Wrong[] {
  const inner = C(m, k).tex;
  const all: Wrong[] = [
    [
      fq(b, c, t),
      `$f(${inner})$ 대신 $f(x)$에 $x=${t}$를 대입하여 $f(${t})$를 구하였다.`,
    ],
    [
      fq(b, c, m * t - k),
      `$x=${t}$일 때 $${inner}$의 값을 상수항의 부호를 반대로 하여 $${m * t - k}$로 계산하였다.`,
    ],
    [
      fq(b, c, -m * t + k),
      `$${L(t)}$로 나누었을 때의 나머지를 $x=${-t}$를 대입하여 구하였다.`,
    ],
    [
      m * fq(b, c, t) + k,
      `$f(${inner})$를 $${m}f(x)${sgn(k)}$로 보아 $${m}f(${t})${sgn(k)}$를 구하였다.`,
    ],
    [
      fq(b, c, m * t),
      `$x=${t}$일 때 $${inner}$의 값에서 상수항 $${k}$를 더하지 않아 $f(${m * t})$를 구하였다.`,
    ],
  ];
  return fourClose(fq(b, c, m * t + k), all);
}

/* ── 기본 · 객관식 (2) ───────────────────────────────────────────────────── */
type Quo = [r: number, b: number, c: number, t: number];
/** f(x)=(x-r)(x²+bx+c)의 계수 [1, A, B, D] */
const quoF = ([r, b, c]: Quo) => [1, b - r, c - r * b, -r * c];
/** f를 x-p로 나눈 몫 x²+q₁x+q₀(조립제법의 차례대로 — 나머지는 버린다) */
const quoOf = (cs: readonly number[], p: number) => {
  const q1 = cs[1] + p;
  return [1, q1, cs[2] + p * q1];
};
const q2 = (qs: readonly number[], t: number) => t * t + qs[1] * t + qs[2];
function quoWrong(s: Quo): Wrong[] {
  const [r, b, c, t] = s;
  const cs = quoF(s);
  const Q = q2([1, b, c], t);
  const [, A, B] = cs;
  const flip = quoOf(cs, -r);
  const q0Slip = [1, b, B - r * b];
  const q1Slip = [1, A - r, B + r * (A - r)];
  const all: Wrong[] = [
    [
      (t - r) * Q,
      `몫 $Q(x)$ 대신 $f(x)$에 $x=${t}$를 대입하여 $f(${t})$를 구하였다.`,
    ],
    [
      q2([1, b, c], -t),
      `몫은 바르게 구하였으나 $Q(${t})$ 대신 $Q(${-t})$를 계산하였다.`,
    ],
    [
      q2(flip, t),
      `$f(${-r})=${run(cs, -r)}$로 $0$이 아닌데 $${L(-r)}$${eulOf(r)} 인수로 보아, $f(x)$를 $${L(-r)}$${roOf(r)} 나눈 몫 $${C(...flip).tex}$에 $x=${t}$를 대입하였다.`,
    ],
    [
      q2(q0Slip, t),
      `조립제법에서 몫의 상수항을 구할 때 $${B}$에 $${wrap(r)}\\times ${wrap(b)}$${eulOf(b)} 더하지 않고 빼서 몫을 $${C(...q0Slip).tex}$로 보았다.`,
    ],
    [
      q2(q1Slip, t),
      `조립제법에서 몫의 일차항의 계수를 구할 때 $${A}$에 $${r}$${eulOf(r)} 더하지 않고 빼서 몫을 $${C(...q1Slip).tex}$로 보았다.`,
    ],
  ];
  // 처음 넷만 고르면 정답 자리가 한곳에 몰린다(공용 시험 «정답 자리가 세 곳 이상»).
  return fourAt(Q, all, seat(s));
}

/* ── 응용 · 객관식 (3) ───────────────────────────────────────────────────── */
type Undo = [a: number, c: number, g: string, r: number, s: number];
/**
 * 공개 유형 undo-a-multiplier의 실제 잘못(곱한 식의 값으로 나누지 않음 · 이항의 부호 · 상수항의 부호 · 세제곱 대신 3배 ·
 * f(r)을 a로 답함)이 낳는 a. 늘린 판은 묻는 것을 다른 나머지로 바꾸었으므로 그 a로 계산한 f(s)가 보기이다.
 */
function undoAs(
  a: number,
  c: number,
  g: string,
  r: number,
): [number, string][] {
  const G = value(p(g), r);
  const f = r ** 3 + a * r + c;
  const ra = P.v("a").times(r).tex;
  return [
    [
      (f + r ** 3 + c) / r,
      `$f(${r})=${f}$에서 $a$가 든 항만 남길 때 이항한 수의 부호를 바꾸지 않아 $${ra}=${f + r ** 3 + c}$로 놓았다.`,
    ],
    [
      (G * f - r ** 3 - c) / r,
      `곱한 식의 값 $${G}$로 나누지 않고 $f(${r})=${G * f}$로 보았다.`,
    ],
    [
      (f - r ** 3 + c) / r,
      `$f(${r})$를 계산할 때 상수항의 부호를 반대로 써서 $${ra}=${f - r ** 3 + c}$로 놓았다.`,
    ],
    [
      (f - 3 * r - c) / r,
      `$x^3$에 $${r}$${eulOf(r)} 대입할 때 세제곱 대신 $3$을 곱하였다.`,
    ],
  ];
}
function undoWrong([a, c, g, r, s]: Undo): Wrong[] {
  const fs = (a2: number) => s ** 3 + a2 * s + c;
  const all: Wrong[] = [
    ...undoAs(a, c, g, r)
      .filter(([a2]) => Number.isInteger(a2) && a2 !== a)
      .map(([a2, why]): Wrong => [
        fs(a2),
        `${why} 이때 $a=${a2}$이고, 이 $a$로 구한 $f(${s})$의 값은 $${fs(a2)}$이다.`,
      ]),
    [
      -(s ** 3) - a * s + c,
      `$a=${a}$를 바르게 구하였으나 $${L(s)}$로 나눈 나머지를 $f(${-s})$로 보았다.`,
    ],
    [
      r ** 3 + a * r + c,
      `$${L(s)}$로 나눈 나머지 대신 앞에서 구한 $f(${r})$의 값을 답하였다.`,
    ],
  ];
  return fourAt(fs(a), all, seat([a, c, g, r, s]));
}

/* ── 응용 · 단답형 / 심화하 · 단답형 — 수의 나머지 ─────────────────────────── */
/** 나누는 수 m에서 몫을 Q(x)로 둔 «m×Q(x₀)+R»를 0 이상 m 미만의 나머지로 고쳐 쓰는 줄 */
function numberRest(m: number, x0: number, R: number): string[] {
  const Qx = `Q(${x0})`;
  if (R >= 0 && R < m)
    return [`$0\\leq ${R}<${m}$이므로 구하는 나머지는 $${R}$이다.`];
  if (R < 0)
    return [
      `나머지는 $0$ 이상 $${m}$ 미만이어야 하므로 $${m}\\times ${Qx}${R}=${m}\\times\\{${Qx}-1\\}+${R + m}$${roOf(R + m)} 고쳐 쓴다. 따라서 구하는 나머지는 $${R + m}$이다.`,
    ];
  return [
    `나머지는 $${m}$보다 작아야 하므로 $${m}\\times ${Qx}+${R}=${m}\\times\\{${Qx}+1\\}+${R - m}$${roOf(R - m)} 고쳐 쓴다. 따라서 구하는 나머지는 $${R - m}$이다.`,
  ];
}
/** 0 이상 m 미만의 나머지 */
const modOf = (v: bigint, m: bigint) => Number(((v % m) + m) % m);
/** 지수의 글: 두 자리 이상이면 중괄호로 */
const ex = (e: number) => (e > 9 ? `{${e}}` : `${e}`);
/** (m, 지수 n, 계수 c, 지수 k, 상수 d): 밑은 m-1 */
type Big = [m: number, n: number, c: number, k: number, d: number];
const bigR = ([, n, c, k, d]: Big) => (-1) ** n + c * (-1) ** k + d;
/** 나머지를 0 이상 m 미만으로 고치는 갈래 */
const restBranch = (m: number, R: number) =>
  R < 0
    ? "나머지가 음수라 나누는 수를 더함"
    : R >= m
      ? "나머지가 나누는 수 이상이라 뺌"
      : "나머지를 그대로 씀";
/** (밑 s, 묶는 지수 j, 나누는 수가 s^j보다 1 큰지(1) 작은지(-1), 묶은 지수 n, 남는 지수 r, 상수 d) */
type Pow = [s: number, j: number, sg: number, n: number, r: number, d: number];
/** s^j ± 1 꼴의 나누는 수 가운데 조사가 «로»인 것(발문의 «$@$로») */
const POWS: [number, number, number][] = [
  [2, 2, 1],
  [2, 3, -1],
  [2, 3, 1],
  [2, 4, -1],
  [2, 4, 1],
  [2, 5, -1],
  [3, 2, -1],
  [3, 3, 1],
  [5, 2, -1],
  [6, 2, -1],
  [6, 2, 1],
  [7, 2, -1],
];
const powR = ([s, , sg, n, r, d]: Pow) => s ** r * (sg > 0 ? (-1) ** n : 1) + d;

/* ── 심화상 · 서술형 (2) ─────────────────────────────────────────────────── */
type Gap = [k: number, u: number, p: number, q: number];
/** 등호가 되는 이차식 k(x-u)(x-w)+M */
const gapF = (k: number, u: number, w: number, M: number) =>
  C(1, -u).times(C(1, -w)).times(k).plus(M);
/** 기약분수의 글(분모가 1이면 정수) */
const ratio = (n: number, d: number) => {
  const g = gcd(n, d);
  const [a, b] = [n / g, d / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
};
/**
 * 기준 1(결합 찾기)의 흔한 오류 가운데 끝까지 풀면 틀린 M이 나오는 것. 하나는 간격이 같을 때의 결합 f(u)-2f(c)+f(w)에서
 * a가 없어진다고 보아 상수항만으로 범위를 구하는 것(상수가 양수일 때만 범위가 나온다), 다른 하나는 결합의 값을 셀 때
 * x²의 계수를 곱하지 않는 것(계수가 1이 아닐 때만). 둘 다 정답의 M과 같으면 없음.
 */
function gapSlip(
  k: number,
  u: number,
  p: number,
  q: number,
): { value: number; text: string } | null {
  const [c, w] = [u + p, u + p + q];
  const M = (k * p * q) / 2;
  const X = k * (u * u - 2 * c * c + w * w);
  if (X > 0 && X / 4 !== M)
    return {
      value: X / 4,
      text: `간격이 다른데 $f(${u})-2f(${c})+f(${w})$에서 $a$가 없어진다고 잘못 보아 $${X}\\leq 4M$, 곧 $M\\geq ${ratio(X, 4)}$로 구하였다.`,
    };
  const g = gcd(p, q);
  const [wq, wp, ws] = [q / g, p / g, (p + q) / g];
  const weighted = `${lead(wq)}f(${u})-${ws}f(${c})+${lead(wp)}f(${w})`;
  if (k > 1)
    return {
      value: (p * q) / 2,
      text: `결합의 값을 셀 때 $x^2$의 계수 $${k}$를 곱하지 않아 $${weighted}=${(p * q * (p + q)) / g}$로 보고 $M\\geq ${ratio(p * q, 2)}$로 구하였다.`,
    };
  return null;
}

/* ── 응용 · 객관식 (1) ───────────────────────────────────────────────────── */
type Two = [u: number, A: number, v: number, B: number, t: number, m: number];
function twoWrong([, A, , B, t]: Two): Wrong[] {
  const all: Wrong[] = [
    [
      A + B,
      `곱한 $x$에 $${t}$를 대입하지 않아 $${A}${sgn(B)}=${A + B}$로 계산하였다.`,
    ],
    [
      B + t * A,
      `두 나머지 $${A}$, $${B}$를 서로 바꾸어 넣어 $${B}+${wrap(t)}\\times ${wrap(A)}$로 계산하였다.`,
    ],
    [
      t * (A + B),
      `$x$를 두 항 모두에 곱하여 $${wrap(t)}\\times(${A}${sgn(B)})$로 계산하였다.`,
    ],
    [
      A + t + B,
      `$x$와 뒤의 함숫값을 곱하지 않고 더하여 $${A}${sgn(t)}${sgn(B)}$로 계산하였다.`,
    ],
    [
      A - t * B,
      `곱한 $x$에 넣는 값의 부호를 반대로 하여 $${A}-${wrap(t)}\\times ${wrap(B)}$로 계산하였다.`,
    ],
  ];
  return fourClose(A + t * B, all);
}

/* ── 응용 · 객관식 (2) ───────────────────────────────────────────────────── */
type Frac = [m: number, sg: number, q: number, s: number, X: number];
const frac = ([m, sg, q, s, X]: Frac) => {
  const K = sg * (1 + q) + s;
  return {
    a: m * m * X,
    R: X + K,
    K,
    fr: `${sg < 0 ? "-" : ""}\\frac{1}{${m}}`,
  };
};
/** 구하는 값 f(1) = m³ + a + mq + s (총괄 2026-12-24 재검토 — a를 물으면 보기를 넣어 보아 답이 나온다) */
const fracAt1 = ([m, , q, s]: Frac, a: number) => m ** 3 + a + m * q + s;
function fracWrong(f: Frac): Wrong[] {
  const [m, sg, q, s, X] = f;
  const { a, R, fr } = frac(f);
  const back = `${sg > 0 ? "-" : ""}\\frac{1}{${m}}`;
  // 잘못마다 그 잘못으로 얻은 a로 f(1)을 계산한 값이 보기가 된다.
  const via = (a2: number, why: string): Wrong => [
    fracAt1(f, a2),
    `${why} 이 $a$로 구한 $f(1)$의 값은 $${fracAt1(f, a2)}$이다.`,
  ];
  const all: Wrong[] = [
    via(
      m * X,
      `$a\\times\\left(${fr}\\right)^2$을 $\\frac{a}{${m}}$로 계산하여 $\\frac{a}{${m}}=${X}$에서 $a=${m * X}$로 풀었다.`,
    ),
    via(
      X,
      `$\\frac{a}{${m * m}}=${X}$에서 $${m * m}$을 곱하지 않고 $a=${X}$로 보았다.`,
    ),
    via(
      m * m * (R + sg * (1 + q) - s),
      `나누는 식이 $0$이 되는 값을 $${back}$로 보아 $f\\left(${back}\\right)=${R}$에서 $a=${m * m * (R + sg * (1 + q) - s)}$로 풀었다.`,
    ),
    via(
      m * m * (X + 2 * s),
      `상수항 $${s}$를 이항할 때 부호를 바꾸지 않아 $a=${m * m * (X + 2 * s)}$로 풀었다.`,
    ),
    via(
      m * m * (X + sg),
      `$${m ** 3}x^3$에 넣은 값 $${sg}$을 빠뜨리고 식을 세워 $a=${m * m * (X + sg)}$로 풀었다.`,
    ),
    [
      -(m ** 3) + a - m * q + s,
      `$a=${a}$를 바르게 구하였으나 $x-1$로 나눈 나머지를 $f(-1)$로 보았다.`,
    ],
  ];
  return fourClose(fracAt1(f, a), all);
}

/* ── 심화하 · 객관식 (1) ─────────────────────────────────────────────────── */
type Size = [u: number, v: number, b: number];
const size = ([u, v, b]: Size) => {
  const a1 = -(u + v);
  const a2 = -(u * u + v * v + 2 * b) / (u + v);
  return { a1, a2, ans: a1 + a2 };
};
/** 둘째 경우의 a를 잘못 구한 값 a'(정수일 때만)에 첫 경우의 a를 더한 오답 */
const slipped = (a1: number, a: number, how: string): Wrong[] =>
  Number.isInteger(a) && a !== a1
    ? [
        [
          a1 + a,
          `${how} $a=${a}$로 보고, 다른 경우의 $a=${a1}$${eulOf(a1)} 더하였다.`,
        ],
      ]
    : [];
function sizeWrong(s: Size): Wrong[] {
  const [u, v, b] = s;
  const { a1, a2, ans } = size(s);
  const all: Wrong[] = [
    [a1, `$f(${u})=f(${v})$인 경우만 생각하여 $a=${a1}$로 답하였다.`],
    [a2, `$f(${u})=-f(${v})$인 경우만 생각하여 $a=${a2}$로 답하였다.`],
    [a1 * a2, `두 경우의 $a$의 값을 더하지 않고 곱하였다.`],
    // 총괄 2026-12-24 재검토: «이항한 항의 부호를 바꾸지 않아»로는 그 값이 나오지 않는다 — 정리한 식의 a의 계수의
    // 음의 부호를 빠뜨린 잘못이다(u<v이므로 계수 u-v는 늘 음수).
    // 둘째 재검토(2026-12-24 — 104 ⑤): 잘못 구한 a가 다른 경우의 a와 같으면 «가능한 a는 하나»라 그 합은 6이 아니라
    // 3이다 — 설명이 그 보기까지 이어지지 않으므로 그때는 이 오답을 쓰지 않는다.
    ...(u + v === a2
      ? []
      : [
          [
            u + v + a2,
            `$f(${u})=f(${v})$를 정리한 $${co(u - v, "a")}=${v * v - u * u}$에서 $a$의 계수의 음의 부호를 빠뜨려 $a=${u + v}$로 보고, 다른 경우의 $a=${a2}$${eulOf(a2)} 더하였다.`,
          ] as Wrong,
        ]),
    // 둘째 재검토(2026-12-24 — 101 ⑤ · 103 ②): 상수항을 빠뜨려 얻은 a에 다른 경우의 a를 더하는 데까지 적는다.
    ...slipped(
      a1,
      -(u * u + v * v) / (u + v),
      `$f(${u})+f(${v})=0$을 정리할 때 두 상수항 $${b}$를 빠뜨려`,
    ),
    ...slipped(
      a1,
      -(u * u + v * v + b) / (u + v),
      `$f(${u})+f(${v})=0$을 정리할 때 상수항 $${b}$를 한 번만 더하여`,
    ),
  ];
  return fourClose(ans, all);
}
/** x를 kx로 바꾼 짝: f(kx)/k²도 x²+ax+b의 꼴이고 대입하는 값은 1/k배, 상수항은 1/k²배이다. */
function sizeKey([u, v, b]: Size): string {
  let k = gcd(u, v);
  while (k > 1 && b % (k * k)) k--;
  while (k > 1 && (u % k || v % k || b % (k * k))) k--;
  const [p, q, c] = [u / k, v / k, b / (k * k)];
  return least(`${sorted([p, q])}|${c}`, `${sorted([-p, -q])}|${c}`);
}

/* ── 심화하 · 객관식 (2) ─────────────────────────────────────────────────── */
type Mirror = [c: number, p: number, q: number, t: number];
const mirror = ([c, p, q, t]: Mirror) => {
  const s = c - t;
  const f = (v: number) => v * v + p * v + q;
  const [F, G] = [f(t), f(s)];
  const g = C(1, 1 - 2 * c - p, p + c * c + p * c + q, q);
  return { s, F, G, g, g1: value(g, t), g2: value(g, s) };
};
function mirrorWrong(m: Mirror): Wrong[] {
  const [, , , t] = m;
  const { s, F, G, g1, g2 } = mirror(m);
  // 총괄 2026-12-24 재검토: 정답 f(t)를 써야 값이 나오는 설명(«f(s)를 f(t)로 보고 g1-t·f(t)»)과 설명대로 하면 그 값이
  // 나오지 않는 설명(«빼야 할 식을 더함»)을 걷고, 그대로 따라 하면 그 보기가 되는 잘못으로 바꾸었다.
  const all: Wrong[] = [
    [G, `연립하여 구한 두 값 가운데 $f(${s})$의 값을 답하였다.`],
    [
      g1,
      `$x=${t}$를 대입한 식에서 $f(${s})$가 든 항을 빠뜨려 $f(${t})=${g1}$로 보았다.`,
    ],
    [
      g2,
      `$x=${s}$를 대입한 식에서 $f(${t})$가 든 항을 빠뜨려 $f(${t})$ 대신 $f(${s})=${g2}$를 답하였다.`,
    ],
    [
      (g1 + t * g2) / (1 - t * s),
      `첫째 식에서 둘째 식의 $${t}$배를 빼어 $f(${s})$를 없앨 때 우변의 $${t}\\times ${wrap(g2)}$를 더하여 $${lead(1 - t * s)}f(${t})=${g1 + t * g2}$로 놓았다.`,
    ],
    [
      g1 / (1 + t),
      `$f(${s})$와 $f(${t})$가 같다고 보아 $${lead(1 + t)}f(${t})=${g1}$로 풀었다.`,
    ],
    [
      s === 1 ? NaN : (g2 - g1) / (s - 1),
      `$x=${t}$를 대입한 식에서 $f(${s})$에 곱한 $${t}$를 빠뜨려 $f(${t})+f(${s})=${g1}$로 놓고 둘째 식과 연립하였다.`,
    ],
  ];
  return fourClose(F, all);
}

/* ── 심화중 · 객관식 ─────────────────────────────────────────────────────── */
type Parity = [N: number, k: number, dir: number];
const parity = ([N, k]: Parity) => {
  const odd = Math.ceil(N / 2);
  return { odd, even: N - odd, ans: N * k + odd };
};
function parityWrong(s: Parity): Wrong[] {
  const [N, k, dir] = s;
  const { odd, even, ans } = parity(s);
  const e = -dir;
  const kx = more1(k, "x");
  const all: Wrong[] = [
    [N * (k + 1), `$n$이 짝수일 때도 $Q_n(${e})=${k + 1}$로 보았다.`],
    [N * k, `$n$이 홀수일 때도 $Q_n(${e})=${k}$로 보았다.`],
    [N * k + even, `$1$부터 $${N}$까지의 홀수의 개수를 $${even}$로 세었다.`],
    // 둘째 재검토(2026-12-24 — 145~148): 해설은 f_n으로 바꾸었는데 오답 설명이 옛 이름 f로 남아 있었다.
    [
      odd + even * k,
      `$n$이 홀수일 때 $f_n(-1)$에서 $${kx.replace(/^\+/, "")}$의 부호를 바꾸지 않아 $f_n(-1)=-1${sgn(k)}$로 보았다.`,
    ],
    [
      odd * (k + 1),
      `$n$이 짝수일 때 $f_n(-1)$에서 $${kx.replace(/^\+/, "")}$의 부호를 바꾸지 않아 $f_n(-1)=1${sgn(k)}$로 보았다.`,
    ],
    [
      odd,
      `$x^n${kx}$에서 $${kx.replace(/^\+/, "")}$를 빠뜨리고 $x^n$만 나누었다.`,
    ],
  ];
  // 처음 넷만 고르면 정답이 ③ · ④에만 놓인다(공용 시험 «정답 자리가 세 곳 이상»).
  return fourAt(ans, all, seat(s));
}

/* ── 심화상 · 객관식 ─────────────────────────────────────────────────────── */
type Three = [u: number, v: number, w: number, t: number];
/**
 * 세 경우(어느 하나만 부호가 반대)의 a, b와 f(t). f(x)=2x²+ax+b이면 b가 늘 정수이다.
 * 총괄 2026-12-24 재검토: b의 합을 물으면 부호를 거꾸로 읽어도 같은 합이 나와 — 묻는 것을 넷째 값 t에서의 나머지의
 * 합으로 바꾸었다(경우마다 a와 b가 모두 쓰인다).
 */
const three = ([u, v, w, t]: Three) => {
  const f = (x: number, a: number) => 2 * x * x + a * x;
  const one = (p: number, q: number, r: number) => {
    const a = -2 * (p + q);
    const b = -(f(p, a) + f(r, a)) / 2;
    return { p, q, r, a, b, ft: f(t, a) + b };
  };
  const cases = [one(u, v, w), one(u, w, v), one(v, w, u)];
  return { cases, sum: cases.reduce((s, c) => s + c.ft, 0) };
};
function threeWrong(s: Three): Wrong[] {
  const [, , , t] = s;
  const { cases, sum } = three(s);
  const bs = cases.reduce((x, c) => x + c.b, 0);
  const as = cases.reduce((x, c) => x + c.a, 0);
  const all: Wrong[] = [
    ...cases.map((c): Wrong => [
      sum - c.ft,
      `$f(${c.p})=f(${c.q})=-f(${c.r})$인 경우를 빠뜨리고 남은 두 경우의 $f(${t})$만 더하였다.`,
    ]),
    [
      sum + bs,
      `부호가 반대인 두 나머지의 합이 $0$인 식에서 $2b$를 $b$로 보아 각 경우의 $b$를 두 배로 구한 뒤 $f(${t})$를 더하였다.`,
    ],
    [
      sum - 2 * t * as,
      `각 경우의 $a$, $b$를 바르게 구하였으나 $${L(t)}$로 나눈 나머지를 $f(${-t})$로 보아 더하였다.`,
    ],
    [bs, `각 경우의 $f(${t})$ 대신 상수항 $b$의 값만 더하였다.`],
  ];
  return fourAt(sum, all, seat(s));
}
/**
 * three-remainders-of-equal-size 가 고르는 네 조건(총괄 2026-12-24). 한 경우의 값이 0인 문항(x+3, x, x-1 · x+2)을 걷자
 * 맨 첫 후보가 빠져 두 갈래를 고르는 차례가 바뀌었고, 정답 번호 고르기가 ③을 먼저 찾아 이미 고른 [x, x-2, x-3 · x+1]
 * (정답 ④)까지 밀어냈다. 고르지 않는 후보의 정답 자리를 박는 길은 그 후보가 보기 간격 때문에 ③ 밖에 설 수 없어 막혔다.
 * 그래서 앞 판의 세 조건과 걷은 자리에 든 [x+1, x, x-5 · x-1]만 후보로 둔다 — 범위와 거름(test · 검산)은 그대로 지난다.
 */
const CHOSEN: Three[] = [
  [-3, 0, 5, 2],
  [-5, -1, 0, 1],
  [-1, 0, 5, 1],
  [0, 2, 3, -1],
];

export const x09Extra: HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 일차식을 넣은 다항식 f(mx+k)를 일차식으로 나눈 나머지 — x의 값을 안쪽 일차식에 먼저 넣어야 한다. 공개한
   * 기본 객관식은 인수 고르기와 ax+b로 나눈 나머지와 같은 함숫값 고르기이다. */
  guarded<Comp>({
    key: "remainder-of-a-composite",
    format: "객관식",
    difficulty: "기본",
    title: "안에 일차식을 넣은 다항식의 나머지",
    ability: "understanding",
    plan: "나누는 식이 0이 되는 x의 값을 안쪽 일차식에 넣어 f에 넣을 값을 정한다.",
    why: "f(일차식)을 일차식으로 나눈 나머지는 x의 값을 f에 바로 넣는 것이 아니라 안쪽 식의 값을 넣어야 함을 알아야 한다.",
    concepts: [1],
    pre: [VALUE, PUT],
    prompt: "다항식 $f(x)=@$에 대하여 $f(@)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "f(x)=x²+bx+c(b는 절댓값 1~4, c는 절댓값 1~6), 안쪽 식 mx+k(m은 2, 3, -2, k는 절댓값 1~4), 나누는 식 x-t(t는 절댓값 1~2)",
      when: "안쪽 식의 값 mt+k가 0이거나 t와 같으면 뺀다.",
      branch: "나누는 식이 0이 되는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "답의 절댓값 50 이하, 보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(6), [2, 3, -2], nonzero(4), [-2, -1, 1, 2]),
          "remainder-of-a-composite",
        ) as Comp[],
      test(b, c, m, k, t) {
        const u = m * t + k;
        if (u === 0 || u === t) return "안쪽 식의 값이 0이거나 t";
        const ans = fq(b, c, u);
        if (Math.abs(ans) > 50) return "답이 큼";
        if (!fine(ans, compWrong([b, c, m, k, t])))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // 답은 f와 넣는 값 mt+k로 정해진다. 평행이동한 짝(안쪽 식과 나누는 식을 함께 옮김)과 x를 -x로 바꾼 짝을 한 열쇠로.
      twin: (b, c, m, k, t) =>
        least(`${b}|${c}|${m * t + k}`, `${-b}|${c}|${-(m * t + k)}`),
    },
    make(b, c, m, k, t) {
      const F = C(1, b, c);
      const inner = C(m, k).tex;
      const u = m * t + k;
      const ans = fq(b, c, u);
      return {
        branch:
          t > 0
            ? "나누는 식이 0이 되는 값이 양수"
            : "나누는 식이 0이 되는 값이 음수",
        slots: [F.tex, inner, L(t)],
        answer: `$${ans}$`,
        steps: [
          `$f(${inner})$를 $${L(t)}$로 나누었을 때의 나머지는 $f(${inner})$에 $x=${t}$를 대입한 값이다.`,
          `$x=${t}$일 때 $${inner}=${m}\\times ${wrap(t)}${sgn(k)}=${u}$이므로 나머지는 $f(${u})$이다.`,
          `따라서 구하는 나머지는 $f(${u})=${sub2(b, c, u)}=${ans}$이다.`,
        ],
        wrong: compWrong([b, c, m, k, t]),
      };
    },
    check([f, inner, d]) {
      const t = root(d);
      const u = at(E(inner), "x", t);
      return res(at(E(f), "x", u), eq(inner.replace(/\s/g, ""), u));
    },
  }),

  /* ── 기본 · 객관식 (총괄 2026-12-24 재검토 — 늘린 which-linear-factor 를 대신한다) ──
   * 새로운 것: 인수인 일차식이 발문에 없다 — 상수항의 약수를 넣어 0이 되는 정수 k를 스스로 찾고, 그 일차식으로 나눈
   * 몫의 함숫값을 구한다. 공개한 기본 객관식의 인수 고르기는 보기를 하나씩 대입하면 끝나고, 묻는 것이 인수 자체이다. */
  guarded<Quo>({
    key: "quotient-value-after-finding-a-factor",
    format: "객관식",
    difficulty: "기본",
    title: "찾은 인수로 나눈 몫의 값",
    ability: "understanding",
    plan: "상수항의 약수를 대입하여 $f(k)=0$인 정수 $k$를 찾고, 조립제법으로 $x-k$로 나눈 몫을 구해 값을 넣는다.",
    why: "인수인 일차식이 주어지지 않으므로 $f(k)=0$이 되는 $k$를 상수항의 약수에서 찾아야 하고, 묻는 것이 나머지가 아니라 몫의 값임을 구별해야 한다.",
    concepts: [2, 4],
    pre: [VALUE, PUT],
    prompt:
      "다항식 $f(x)=@$는 $k$가 정수인 일차식 $x-k$를 인수로 갖는다. $f(x)$를 $x-k$로 나누었을 때의 몫을 $Q(x)$라 할 때, $Q(@)$의 값은?",
    args: [],
    more: {
      domain:
        "f(x)=(x-r)(x²+bx+c)(r는 절댓값 1~3, b는 절댓값 4 이하, c는 절댓값 1~6, x²+bx+c는 정수인 근이 없음), 묻는 값 t는 절댓값 1~2(r 아님)",
      when: "이차식이 정수인 근을 가지면 k가 하나로 정해지지 않아 뺀다. 계수가 0인 항이 있으면 «0x»로 찍혀 뺀다.",
      branch: "인수의 k가 양수 / 음수(판단이 같은 한 묶음)",
      load: "f의 계수의 절댓값 12 이하, 답의 절댓값 30 이하, 보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(
            [-3, -2, -1, 1, 2, 3],
            span(-4, 4),
            nonzero(6),
            [-2, -1, 1, 2],
          ).filter(([r, b, c, t]) => {
            if (t === r) return false;
            const d = b * b - 4 * c;
            return d < 0 || Math.sqrt(d) % 1 !== 0;
          }),
          "quotient-value-after-finding-a-factor",
        ) as Quo[],
      test(...s) {
        const [r, b, c, t] = s;
        const cs = quoF(s);
        if (cs.some((x) => x === 0) || cs.some((x) => Math.abs(x) > 12))
          return "계수가 0이거나 큼";
        if (cs.length !== 4) return "삼차식이 아님";
        const Q = q2([1, b, c], t);
        if (Math.abs(Q) > 30) return "답이 큼";
        if (r === -r) return "r가 0";
        // 공개한 «인수 고르기»의 f(x)=(x-r)(x²+bx+c)와 같은 다항식(x를 -x로 바꾼 것 포함)이면 그 문항의 답이 k를 준다.
        const shown = publishedArgs("which-linear-factor").some(
          ([pr, pb, pc]) =>
            pc === c && ((pr === r && pb === b) || (pr === -r && pb === -b)),
        );
        if (shown) return "공개 문항과 같은 다항식";
        const wrong = quoWrong(s);
        if (wrong.length !== 4 || !fine(Q, wrong))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // f를 정하는 (r, b, c)와 묻는 값 t. x를 -x로 바꾼 짝(r, -b, c, -t — f의 부호만 바뀐다)을 한 열쇠로. 몫과 묻는 값이
      // 같으면 r만 바꾼 것도 같은 문항이다.
      twin: (r, b, c, t) => [
        least(`${r}|${b}|${c}|${t}`, `${-r}|${-b}|${c}|${-t}`),
        least(`q:${b}|${c}|${t}`, `q:${-b}|${c}|${-t}`),
      ],
    },
    make(...s) {
      const [r, b, c, t] = s;
      const cs = quoF(s);
      const F = C(...cs);
      const Q = C(1, b, c);
      const ans = q2([1, b, c], t);
      return {
        branch: r > 0 ? "인수의 k가 양수" : "인수의 k가 음수",
        slots: [F.tex, t],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$가 $x-k$를 인수로 가지면 $f(k)=0$이고, 정수 $k$는 상수항 $${cs[3]}$의 약수이다.`,
          `약수를 차례로 대입하면 $f(${r})=${run(cs, r)}$이므로 $k=${r}$이다.`,
          `조립제법으로 $f(x)$를 $${L(r)}$${roOf(r)} 나누면 몫은 $Q(x)=${Q.tex}$이다.`,
          `따라서 $Q(${t})=${run([1, b, c], t)}$이다.`,
        ],
        wrong: quoWrong(s),
      };
    },
    check([f, tt]) {
      const F = E(f);
      const d = Math.abs(at(F, "x", 0));
      const roots = span(-d, d).filter(
        (k) => k !== 0 && d % k === 0 && at(F, "x", k) === 0,
      );
      need(roots.length === 1, "정수인 k가 하나가 아닙니다.");
      const k = roots[0];
      const [Q, R] = divide(F, E(`x-(${k})`));
      need(isNil(R));
      return res(at(Q, "x", Number(tt)), [eq("k", k)], [eq("Q(x)", Q)]);
    },
  }),

  /* ── 응용 · 단답형 (총괄 2026-12-24 재검토로 기본에서 옮김) ──
   * 새로운 것: x-1, x+1로 나눈 나머지로 차수가 짝수인(또는 홀수인) 항의 계수의 합을 구한다 — 나머지 f(1), f(-1)을
   * 계수의 합으로 읽어야 한다. 짝수 쪽은 두 값을 더하고 홀수 쪽은 빼는, 판단이 다른 두 갈래이다. 공개한 기본 단답형은
   * 지수가 큰 식의 나머지와 인수를 가진 식이 섞인 나머지이다. 풀이의 까닭은 주어진 나머지에서 시작한다. */
  guarded<[number, number, number]>({
    key: "coefficient-sums-from-two-remainders",
    format: "단답형",
    difficulty: "응용",
    title: "두 나머지로 구하는 짝수 · 홀수 차수의 계수의 합",
    ability: "understanding",
    plan: "$x-1$, $x+1$로 나눈 나머지를 $f(1)$, $f(-1)$로 읽고, 두 값을 더하거나 빼어 한쪽 차수의 항만 남긴다.",
    why: "$f(1)$은 모든 계수와 상수항의 합이고 $f(-1)$은 홀수 차수의 항의 부호가 바뀐 합임을 알아야 한다.",
    concepts: [1],
    pre: [VALUE],
    prompt: [
      "다항식 $f(x)$를 $x-1$로 나누었을 때의 나머지가 $@$이고, $x+1$로 나누었을 때의 나머지가 $@$이다. $f(x)$의 차수가 짝수인 항의 계수와 상수항을 모두 더한 값을 구하시오.",
      "다항식 $f(x)$를 $x-1$로 나누었을 때의 나머지가 $@$이고, $x+1$로 나누었을 때의 나머지가 $@$이다. $f(x)$의 차수가 홀수인 항의 계수를 모두 더한 값을 구하시오.",
    ],
    args: [],
    more: {
      domain:
        "두 나머지 R, S는 절댓값 2~15이고 홀짝이 같다. 묻는 것은 짝수 차수 쪽(0) · 홀수 차수 쪽(1)",
      when: "R=S이거나 R=-S이면 한쪽 합이 0이 되어 뺀다.",
      branch: "짝수 차수의 항 / 홀수 차수의 항",
      load: "답의 절댓값 15 이하",
      each: () =>
        spread(
          grid(span(-15, 15), span(-15, 15), [0, 1]).filter(
            ([r, s]) =>
              Math.abs(r) >= 2 &&
              Math.abs(s) >= 2 &&
              (r + s) % 2 === 0 &&
              r !== s &&
              r + s !== 0,
          ),
          "coefficient-sums-from-two-remainders",
        ) as [number, number, number][],
      count: 10,
      // x를 -x로 바꾸면 두 나머지가 바뀌고, -f(x)와 상수배한 f(x)는 나머지를 함께 상수배한다.
      twin: (r, s, odd) => `${odd}|${least(unit([r, s]), unit([s, r]))}`,
    },
    make(r, s, odd) {
      const ans = odd ? (r - s) / 2 : (r + s) / 2;
      return {
        branch: odd ? "홀수 차수의 항" : "짝수 차수의 항",
        form: odd,
        slots: [r, s],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$를 $x-1$로 나누었을 때의 나머지가 $${r}$이므로 $f(1)=${r}$이고, 이 값은 $f(x)$의 모든 항의 계수와 상수항의 합이다.`,
          `$f(x)$를 $x+1$로 나누었을 때의 나머지가 $${s}$이므로 $f(-1)=${s}$이고, 이 값은 차수가 짝수인 항의 계수와 상수항의 합에서 차수가 홀수인 항의 계수의 합을 뺀 값이다.`,
          odd
            ? `두 값을 빼면 차수가 짝수인 항의 계수와 상수항이 없어지므로 구하는 값은 $\\frac{f(1)-f(-1)}{2}=\\frac{${r}-${wrap(s)}}{2}=${ans}$이다.`
            : `두 값을 더하면 차수가 홀수인 항의 계수가 없어지므로 구하는 값은 $\\frac{f(1)+f(-1)}{2}=\\frac{${r}${sgn(s)}}{2}=${ans}$이다.`,
        ],
      };
    },
    check([r, s], form) {
      const sum = form ? Number(r) - Number(s) : Number(r) + Number(s);
      need(sum % 2 === 0);
      return res(sum / 2);
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: (x-a)f(x)가 미정계수가 든 식과 항등식일 때 — x=a를 넣어 계수를 먼저 정하고, x=b를 넣은 식을 곱한 일차식의
   * 값으로 나누어 f(b)를 얻는다. 공개한 기본 서술형은 나머지가 함숫값인 까닭과 한 나머지로 정하는 계수이다. */
  guarded<[number, number, number, number]>({
    key: "remainder-from-a-product-identity",
    format: "서술형",
    difficulty: "기본",
    title: "일차식을 곱한 항등식에서 구하는 나머지",
    ability: "understanding",
    plan: "좌변이 0이 되는 x의 값을 넣어 상수를 정하고, 구할 나머지의 x의 값을 넣어 곱한 일차식의 값으로 나눈다.",
    why: "항등식에 수를 넣는 두 가지 쓰임(미정계수 정하기 · 함숫값 구하기)과 나머지가 함숫값임을 함께 써야 한다.",
    concepts: [1, 2],
    pre: [VALUE, EQUATION],
    prompt:
      "다항식 $f(x)$에 대하여 등식 $(@)f(x)=@+k$가 $x$에 대한 항등식일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오. (단, $k$는 상수이다.)",
    args: [],
    more: {
      domain:
        "곱한 식 x-a(a는 절댓값 1~3), 숨은 f(x)=x²+ux+v(u는 절댓값 1~3, v는 절댓값 1~5), 나누는 식 x-b(b는 절댓값 1~3)",
      when: "우변에 빠진 항이 있으면 뺀다. |b-a|가 1이면 곱한 일차식의 값으로 나누는 단계가 없어져 뺀다.",
      branch: "곱한 일차식이 0이 되는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "답의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(5), nonzero(3)).filter(
            ([a, , , b]) => Math.abs(b - a) >= 2,
          ),
          "remainder-from-a-product-identity",
        ) as [number, number, number, number][],
      test(a, u, v, b) {
        if (u - a === 0 || v - a * u === 0) return "우변에 빠진 항";
        const ans = b * b + u * b + v;
        if (!ans || Math.abs(ans) > 30) return "답이 0이거나 큼";
        return false;
      },
      count: 4,
      // 답은 f(b)이다. f를 b만큼 옮긴 식 x²+(2b+u)x+f(b)가 같으면 평행이동한 짝이고, x를 -x로 바꾸면 일차항의 부호만 바뀐다.
      twin: (_a, u, v, b) => `${Math.abs(2 * b + u)}|${b * b + u * b + v}`,
      audit(a, u, v, b) {
        const k = -a * v;
        // 오류(좌변이 0이 되는 값 대신 -a를 넣음)는 다른 k를 낸다.
        const k2 = a ** 3 - (u - a) * a * a + (v - a * u) * a;
        if (k2 === k) return "부호를 반대로 넣어도 같은 k";
        const [f, r] = divide(E(C(1, u - a, v - a * u, k).tex), E(L(a)));
        if (!isNil(r) || at(f, "x", b) !== b * b + u * b + v) return "f가 다름";
        return false;
      },
    },
    make(a, u, v, b) {
      const G0 = C(1, u - a, v - a * u, 0);
      const k = -a * v;
      const ans = b * b + u * b + v;
      const gb = (b - a) * ans;
      const k2 = a ** 3 - (u - a) * a * a + (v - a * u) * a;
      const F = C(1, u, v);
      return {
        branch:
          a > 0
            ? "곱한 일차식이 0이 되는 값이 양수"
            : "곱한 일차식이 0이 되는 값이 음수",
        slots: [L(a), G0.tex, L(b)],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$를 $${L(b)}$로 나누었을 때의 나머지는 $f(${b})$이므로, 항등식에서 $k$와 $f(${b})$를 차례로 구한다.`,
          [
            `양변에 $x=${a}$를 대입하면 좌변은 $0$이므로 $${-k}+k=0$이고, $k=${k}$이다.`,
            `$x=${a}$를 대입한 식을 세웠으나 $k$의 값을 구하지 못하였다.`,
            `우변이 $${L(a)}$로 나누어떨어져야 하므로 우변을 $${L(a)}$로 직접 나누어 나머지가 $0$이 되는 $k$를 구해도 된다.`,
            `좌변이 $0$이 되는 값 대신 $x=${-a}$를 대입하여 $k=${k2}$로 구하였다.`,
          ],
          [
            `양변에 $x=${b}$를 대입하면 $(${b}-${wrap(a)})f(${b})=${run(coefs(C(1, u - a, v - a * u, k)), b)}$이므로 $${lead(b - a)}f(${b})=${gb}$이다.`,
            `$x=${b}$를 대입한 식을 세웠으나 우변의 값을 끝까지 계산하지 않았다.`,
            `우변을 $${L(a)}$로 나누어 $f(x)=${F.tex}$를 구한 뒤 $x=${b}$를 대입해도 된다.`,
            `좌변의 $${b - a}$를 빠뜨려 $f(${b})=${gb}$로 보았다.`,
          ],
          [
            `구하는 나머지는 $f(${b})$이므로 $f(${b})=${gb}\\div ${wrap(b - a)}=${ans}$이다.`,
            `$f(${b})$를 구하는 나눗셈의 식을 세웠으나 계산하지 않았다.`,
            `$f(x)=${F.tex}$에 $x=${b}$를 대입하여 $${sub2(u, v, b)}=${ans}$로 구해도 된다.`,
            `$${L(b)}$로 나누었을 때의 나머지를 $f(${-b})$로 보았다.`,
          ],
          `구하는 나머지는 $${ans}$이다.`,
        ],
      };
    },
    check([la, g, lb]) {
      const a = root(la);
      const b = root(lb);
      const G = plus(E(g), E("k"));
      const [k] = ints([put(G, "x", a)], ["k"]);
      const Gk = put(G, "k", k);
      const [f, r] = divide(Gk, E(la));
      need(isNil(r));
      const ans = at(f, "x", b);
      return res(ans, [eq("k", k)], [n(at(Gk, "x", b))], [n(ans)]);
    },
  }),

  /* ── 응용 · 객관식 (1) ──
   * 새로운 것: 두 나머지만 알고 f(x+p)+xf(mx+q)의 나머지를 구한다 — 두 안쪽 식이 각각 주어진 두 값이 되는지 보고, 곱한
   * x의 값도 함께 넣어야 한다. 공개한 응용 객관식은 합과 차의 조건으로 구하는 곱의 나머지와 곱한 식으로 정하는 계수이다. */
  guarded<Two>({
    key: "remainder-of-shifted-copies",
    format: "객관식",
    difficulty: "응용",
    title: "두 나머지로 구하는 옮긴 식의 나머지",
    ability: "reasoning",
    plan: "나누는 식이 0이 되는 x의 값을 두 안쪽 식에 넣어 주어진 두 함숫값과 맞추고, 곱한 x의 값과 함께 계산한다.",
    why: "f를 모르는 채로 나머지를 구하려면 안쪽 식의 값이 주어진 값이 되는지 확인하고 곱한 x도 대입해야 한다.",
    concepts: [1],
    pre: [VALUE, PUT],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(@)+xf(@)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "두 나누는 식 x-u, x-v(u, v는 절댓값 1~3), 두 나머지 A, B(절댓값 1~8), 나누는 식 x-t(t는 ±2, ±3), 둘째 안쪽 식의 일차항의 계수 m은 2, 3, -2",
      when: "첫째 안쪽 식 x+p에서 p=0이면 뺀다. A=B이면 두 나머지를 바꾼 잘못이 드러나지 않아 뺀다.",
      branch: "곱한 x에 넣는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(8),
            nonzero(3),
            nonzero(8),
            [-3, -2, 2, 3],
            [2, 3, -2],
          ).filter(([u, A, v, B, t]) => u !== v && A !== B && u !== t),
          "remainder-of-shifted-copies",
        ) as Two[],
      test(...s) {
        const [, A, , B, t] = s;
        if (!fine(A + t * B, twoWrong(s)))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // 답은 두 나머지와 t로 정해진다(안쪽 식은 t를 두 값으로 보내는 길이다). -f와 상수배한 f는 두 나머지를 함께 바꾼다.
      // 둘째 재검토(2026-12-24 — 44 · 45): x를 -x로 바꾸면 안쪽 식과 나누는 식이 같은 짜임(f(x+2)+xf(3x+6)을 x+3으로 ↔
      // f(x-2)+xf(3x-6)을 x-3으로)이 되고 두 나머지만 다른 짝이 있었다. 짜임(쓰는 자리 · 계수)도 열쇠로 둔다.
      twin: (u, A, v, B, t, m) => {
        const s = Math.sign(t);
        return [`${t}|${unit([A, B])}`, `s:${s * t}|${m}|${s * u}|${s * v}`];
      },
    },
    make(u, A, v, B, t, m) {
      const p = u - t;
      const q = v - m * t;
      const in1 = C(1, p).tex;
      const in2 = C(m, q).tex;
      const ans = A + t * B;
      return {
        branch: t > 0 ? "곱한 x에 넣는 값이 양수" : "곱한 x에 넣는 값이 음수",
        slots: [L(u), A, L(v), B, in1, in2, L(t)],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$를 $${L(u)}$, $${L(v)}$로 나누었을 때의 나머지가 각각 $${A}$, $${B}$이므로 $f(${u})=${A}$, $f(${v})=${B}$이다.`,
          `$f(${in1})+xf(${in2})$를 $${L(t)}$로 나누었을 때의 나머지는 $x=${t}$를 대입한 값이다.`,
          `$x=${t}$일 때 $${in1}=${t}${sgn(p)}=${u}$, $${in2}=${m}\\times ${wrap(t)}${sgn(q)}=${v}$이므로 나머지는 $f(${u})+${wrap(t)}\\times f(${v})$이다.`,
          `따라서 구하는 나머지는 $${A}+${wrap(t)}\\times ${wrap(B)}=${ans}$이다.`,
        ],
        wrong: twoWrong([u, A, v, B, t, m]),
      };
    },
    check([du, A, dv, B, in1, in2, dt]) {
      const values = new Map([
        [root(du), Number(A)],
        [root(dv), Number(B)],
      ]);
      need(values.size === 2);
      const t = root(dt);
      const [w1, w2] = [at(E(in1), "x", t), at(E(in2), "x", t)];
      need(values.has(w1) && values.has(w2));
      return res(values.get(w1)! + t * values.get(w2)!);
    },
  }),

  /* ── 응용 · 객관식 (2) ──
   * 새로운 것: 일차항의 계수가 1이 아닌 일차식으로 나눈 나머지로 계수를 정한다 — 분수를 넣어 a의 계수가 분수가 된 식을
   * 풀어야 한다. 공개한 응용 객관식은 곱한 식의 나머지로 정하는 계수(정수를 넣음)이다. */
  guarded<Frac>({
    key: "coefficient-from-a-fractional-root",
    format: "객관식",
    difficulty: "응용",
    title: "일차항의 계수가 1이 아닌 일차식으로 나눈 나머지로 정하는 계수",
    ability: "calculation",
    plan: "나누는 식이 0이 되는 분수를 넣어 나머지와 같게 놓고 a가 든 분수의 식을 푼 뒤, 구한 식에 1을 넣는다.",
    why: "나누는 식 $mx\\mp 1$이 0이 되는 값이 분수임을 알고, 거듭제곱을 바르게 계산해 $a$의 계수 $\\frac{1}{m^2}$을 다루어야 한다. 묻는 것이 $a$가 아니어서 보기를 넣어 볼 수 없다.",
    concepts: [3],
    pre: [VALUE, EQUATION],
    // 총괄 2026-12-24 재검토: a를 물으면 보기를 조건에 넣어 보아 답이 나온다 — 묻는 것을 x-1로 나눈 나머지로 바꾸었다.
    prompt:
      // a가 든 항은 발문에 고정한다 — 칸에 두면 변조 «+ax² → -ax²»가 a의 부호만 바꾸어 f(1)이 그대로이다.
      "다항식 $f(x)=@x^3+ax^2@$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $x-1$로 나누었을 때의 나머지는? (단, $a$는 상수이다.)",
    args: [],
    more: {
      domain:
        "f(x)=m³x³+ax²+mqx+s(m은 2, 3, q는 절댓값 1~4, s는 절댓값 1~6), 나누는 식 mx-1 또는 mx+1, a=m²X(X는 절댓값 1~3)",
      when: "a를 뺀 항들의 값의 합 K가 0이면 뺀다. q=-1이면 나누는 식의 부호를 바꾸어도 답이 같아 뺀다.",
      branch: "나누는 식이 0이 되는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid([2, 3], [1, -1], nonzero(4), nonzero(6), nonzero(3)),
          "coefficient-from-a-fractional-root",
        ) as Frac[],
      test(...f) {
        const { a, K } = frac(f);
        if (!K || f[2] === -1) return "a를 뺀 항의 합이 0이거나 q=-1";
        if (!fine(fracAt1(f, a), fracWrong(f)))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // -f(-x)도 같은 꼴(a, s, 나머지의 부호와 나누는 식이 0이 되는 값의 부호가 바뀜)이다.
      twin: (m, sg, q, s, X) =>
        least(`${m}|${sg}|${q}|${s}|${X}`, `${m}|${-sg}|${q}|${-s}|${-X}`),
    },
    make(m, sg, q, s, X) {
      const { a, R, K, fr } = frac([m, sg, q, s, X]);
      const rest = `${more1(m * q, "x")}${sgn(s)}`;
      const D = C(m, -sg).tex;
      const Fa = C(m ** 3, a, m * q, s);
      return {
        branch:
          sg > 0
            ? "나누는 식이 0이 되는 값이 양수"
            : "나누는 식이 0이 되는 값이 음수",
        slots: [m ** 3, rest, D, R],
        answer: `$${fracAt1([m, sg, q, s, X], a)}$`,
        steps: [
          `$${D}=0$이 되는 $x$의 값은 $${fr}$이므로 나머지는 $f\\left(${fr}\\right)$이다.`,
          `$f\\left(${fr}\\right)=${m ** 3}\\times\\left(${fr}\\right)^3+a\\times\\left(${fr}\\right)^2${sgn(m * q)}\\times\\left(${fr}\\right)${sgn(s)}=\\frac{a}{${m * m}}${sgn(K)}$이다.`,
          `$\\frac{a}{${m * m}}${sgn(K)}=${R}$에서 $\\frac{a}{${m * m}}=${X}$이므로 $a=${a}$이다.`,
          `따라서 $f(x)=${Fa.tex}$이고, $f(x)$를 $x-1$로 나누었을 때의 나머지는 $f(1)=${run(coefs(Fa), 1)}$이다.`,
        ],
        wrong: fracWrong([m, sg, q, s, X]),
      };
    },
    check([c3, rest, d, r]) {
      const F = E(`${c3}x^3+ax^2${rest}`);
      const [x0] = solve([E(d)], ["x"]);
      const [a] = ints([minus(put(F, "x", rat(x0)), n(Number(r)))], ["a"]);
      return res(at(put(F, "a", a), "x", 1), eq("a", a));
    },
  }),

  /* ── 응용 · 객관식 (총괄 2026-12-24 재검토 — 늘린 undo-a-multiplier 를 대신한다) ──
   * 새로운 것: 곱한 식의 나머지에서 f(r)을 되찾아 a를 정한 뒤, 다른 일차식으로 나눈 나머지를 묻는다. 공개한 판은 a를
   * 물어 보기를 하나씩 넣어 보면 끝났다 — 여기서는 보기가 a가 아니라 다른 나머지여서 거꾸로 넣어 볼 수 없다. */
  guarded<Undo>({
    key: "undo-a-multiplier-then-another-remainder",
    format: "객관식",
    difficulty: "응용",
    title: "곱한 식의 나머지로 정한 계수와 다른 나머지",
    ability: "problem_solving",
    plan: "곱한 식의 나머지를 곱한 식의 값으로 나누어 $f(r)$를 되찾아 $a$를 구하고, 다른 값을 대입한다.",
    why: "곱의 나머지에서 한 식의 함숫값을 되찾아 계수를 정한 뒤, 정해진 식으로 다른 나머지를 구해야 한다.",
    concepts: [1],
    pre: [VALUE, EQUATION],
    prompt:
      "다항식 $f(x)=x^3+ax@$에 대하여 $(@)f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는? (단, $a$는 상수이다.)",
    args: [],
    more: {
      domain:
        "a는 절댓값 1~6, 상수항 c는 절댓값 1~6, 곱한 식은 아홉, 대입하는 값 r은 절댓값 1~3, 묻는 값 s는 ±1(r 아님)",
      when: "곱한 식의 값의 절댓값이 2 이상이다(1이면 «곱한 식으로 나누지 않음»이 잘못이 아니다).",
      branch: "대입하는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "주어진 나머지의 절댓값 80 이하, 보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(
            nonzero(6),
            nonzero(6),
            [
              "x^2+1",
              "x+3",
              "2x-1",
              "x^2-6",
              "x^2+2",
              "x+4",
              "3x-2",
              "x^2+x",
              "x-5",
            ],
            nonzero(3),
            [-1, 1],
          ).filter(([a, c, g, r, s]) => {
            if (s === r) return false;
            const G = value(p(g), r);
            const f = r ** 3 + a * r + c;
            return Math.abs(G) >= 2 && Math.abs(G * f) <= 80 && G * f !== 0;
          }),
          "undo-a-multiplier-then-another-remainder",
        ) as Undo[],
      test(...u) {
        const [a, c, , , s] = u;
        const ans = s ** 3 + a * s + c;
        const wrong = undoWrong(u);
        if (wrong.length !== 4 || !fine(ans, wrong))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // x를 -x로 바꾼 짝은 c, r, s의 부호가 함께 바뀐다. 곱한 식은 그 값만 답에 닿는다.
      // 주어진 식 x³+ax+c가 같으면(x를 -x로 바꾸면 c의 부호만 바뀐다) a만 다른 같은 문항으로 읽힌다(마지막 재검토
      // 2026-12-24 — 두 문항이 함께 f(x)=x³+ax-6이었다).
      twin: (a, c, _g, r, s) => [
        least(`${a}|${c}|${r}|${s}`, `${a}|${-c}|${-r}|${-s}`),
        `주어진 식|${Math.abs(c)}`,
      ],
    },
    make(...u) {
      const [a, c, g, r, s] = u;
      const G = value(p(g), r);
      const f = r ** 3 + a * r + c;
      const inA = P.v("a")
        .times(r)
        .plus(r ** 3 + c);
      const ans = s ** 3 + a * s + c;
      return {
        branch: r > 0 ? "대입하는 값이 양수" : "대입하는 값이 음수",
        slots: [sgn(c), g, L(r), G * f, L(s)],
        answer: `$${ans}$`,
        steps: [
          `$(${g})f(x)$를 $${L(r)}$${roOf(r)} 나누었을 때의 나머지는 $x=${r}$를 대입한 값이므로 $${G}f(${r})=${G * f}$이고 $f(${r})=${f}$이다.`,
          `$f(${r})=${inA.tex}$이므로 $${inA.tex}=${f}$에서 $a=${a}$이다.`,
          `따라서 $f(x)=${C(1, 0, a, c).tex}$이고, $${L(s)}$${roOf(s)} 나누었을 때의 나머지는 $f(${s})=${run([1, 0, a, c], s)}$이다.`,
        ],
        wrong: undoWrong(u),
      };
    },
    check([cc, g, lr, R, ls]) {
      const r = root(lr);
      const s = root(ls);
      const F = E(`x^3+ax${cc}`);
      const G = at(E(g), "x", r);
      const [a] = ints(
        [minus(times(n(G), put(F, "x", r)), n(Number(R)))],
        ["a"],
      );
      return res(at(put(F, "a", a), "x", s), eq("a", a));
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 미정계수 둘을 두 나머지로 정한 뒤 셋째 나머지를 구한다 — 두 나머지 조건을 연립해야 한다. 공개한 응용
   * 단답형은 부호가 반대인 두 값에서의 나머지와 두 문자의 일차식을 인수로 갖는 식이다. */
  guarded<[number, number, number, number, number, number]>({
    key: "two-remainders-fix-two-coefficients",
    format: "단답형",
    difficulty: "응용",
    title: "두 나머지로 정하는 두 계수와 셋째 나머지",
    ability: "calculation",
    plan: "두 나머지를 함숫값으로 놓아 a, b에 대한 연립방정식을 세워 풀고, 셋째 값을 대입한다.",
    why: "나머지 조건마다 계수에 대한 일차방정식이 하나씩 생기므로 둘을 연립해야 계수가 정해진다.",
    concepts: [1, 4],
    pre: [VALUE, SYSTEM],
    prompt:
      "다항식 $f(x)=x^3+ax^2+bx@$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오. (단, $a$, $b$는 상수이다.)",
    args: [],
    more: {
      domain:
        "나누는 식 x-u, x-v, x-w(u, v, w는 절댓값 1~3인 서로 다른 수), 숨은 a, b(절댓값 1~4), 상수항 c(절댓값 1~6)",
      when: "나머지가 0이면 인수 조건이 되어 뺀다.",
      branch:
        "두 나누는 식이 0이 되는 값의 부호가 같음 / 다름(판단이 같은 한 묶음)",
      load: "나머지와 답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(4),
            nonzero(4),
            nonzero(6),
          ).filter(([u, v, w]) => u < v && w !== u && w !== v),
          "two-remainders-fix-two-coefficients",
        ) as [number, number, number, number, number, number][],
      test(u, v, w, a, b, c) {
        const F = C(1, a, b, c);
        const vs = [value(F, u), value(F, v), value(F, w)];
        if (vs.some((x) => !x || Math.abs(x) > 60))
          return "나머지가 0이거나 큼";
        return false;
      },
      count: 4,
      // 평행이동한 짝(f를 u만큼 옮긴 식과 세 값의 간격)과, x를 -x로 바꾸고 -1을 곱한 짝을 한 열쇠로.
      twin: (u, v, w, a, b, c) => {
        const F = C(1, a, b, c).tex;
        const G = C(1, -a, b, -c).tex;
        return least(
          `${shifted(F, u)}|${v - u}|${w - u}`,
          `${shifted(G, -v)}|${v - u}|${v - w}`,
        );
      },
    },
    make(u, v, w, a, b, c) {
      const F = C(1, a, b, c);
      const [R1, R2] = [value(F, u), value(F, v)];
      const eqOf = (x: number, R: number) =>
        `${co(x * x, "a")}${more1(x, "b")}=${R - x ** 3 - c}`;
      return {
        branch:
          u * v > 0
            ? "두 나누는 식이 0이 되는 값의 부호가 같음"
            : "두 나누는 식이 0이 되는 값의 부호가 다름",
        slots: [sgn(c), L(u), R1, L(v), R2, L(w)],
        answer: `$${value(F, w)}$`,
        steps: [
          `$f(x)$를 $${L(u)}$로 나누었을 때의 나머지는 $f(${u})$이므로 $f(${u})=${R1}$에서 $${eqOf(u, R1)}$이다.`,
          `$f(x)$를 $${L(v)}$로 나누었을 때의 나머지는 $f(${v})$이므로 $f(${v})=${R2}$에서 $${eqOf(v, R2)}$이다.`,
          `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
          `따라서 $f(x)=${F.tex}$이고, 구하는 나머지는 $f(${w})=${run(coefs(F), w)}$이다.`,
        ],
      };
    },
    check([c, du, r1, dv, r2, dw]) {
      const F = E(`x^3+ax^2+bx${c}`);
      const [a, b] = ints(
        [
          minus(put(F, "x", root(du)), n(Number(r1))),
          minus(put(F, "x", root(dv)), n(Number(r2))),
        ],
        ["a", "b"],
      );
      return res(
        at(put(put(F, "a", a), "b", b), "x", root(dw)),
        eq("a", a),
        eq("b", b),
      );
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 일차식을 곱한 두 식의 나머지로 f, g의 함숫값을 연립해 구한다 — 곱한 식에도 x의 값을 넣어 계수가 된다.
   * 공개한 응용 서술형은 나머지가 같은 두 일차식과 나머지가 정해진 일차식의 몫이다. */
  guarded<[number, number, number, number]>({
    key: "values-of-two-polynomials",
    format: "서술형",
    difficulty: "응용",
    title: "곱한 식이 섞인 두 나머지로 구하는 두 함숫값",
    ability: "reasoning",
    plan: "두 식에 나누는 식이 0이 되는 값을 넣어 f, g의 함숫값에 대한 연립방정식을 세운다.",
    why: "곱한 일차식에도 같은 x의 값이 들어가 계수가 되므로, 함숫값 둘을 미지수로 하는 연립방정식을 세워야 한다.",
    concepts: [1],
    pre: [VALUE, SYSTEM],
    prompt:
      "두 다항식 $f(x)$, $g(x)$에 대하여 $(@)f(x)+g(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $f(x)+xg(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)+g(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "나누는 식 x-t(t는 ±2, ±3), 곱한 식 x+p(t+p=k는 절댓값 2~4), 숨은 f(t), g(t)(절댓값 1~6, 서로 다름)",
      when: "k가 0이나 1이면 곱한 식이 없어지거나 f+g가 바로 보여 뺀다. k=t이면 곱한 식이 x가 되어 뺀다.",
      branch: "나누는 식이 0이 되는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "두 나머지의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            [-3, -2, 2, 3],
            [-4, -3, -2, 2, 3, 4],
            nonzero(6),
            nonzero(6),
          ).filter(([t, k, F, G]) => F !== G && k !== t),
          "values-of-two-polynomials",
        ) as [number, number, number, number][],
      test(t, k, F, G) {
        const [A, B] = [k * F + G, F + t * G];
        if (!A || !B || Math.abs(A) > 40 || Math.abs(B) > 40)
          return "나머지가 0이거나 큼";
        if (!(F + G) || F * G === F + G) return "답이 0이거나 곱과 같음";
        // 오류(두 식을 빼면 g가 없어진다고 봄)대로 끝까지 풀어도 정답이 나오면 그 오류는 잡히지 않는다.
        const f2 = (A - B) / (k - 1);
        if (f2 + (A - k * f2) === F + G) return "오류대로 해도 답이 같음";
        return false;
      },
      count: 4,
      // -f, -g와 상수배한 f, g는 두 나머지를 함께 바꾼다.
      twin: (t, k, F, G) => `${t}|${k}|${unit([F, G])}`,
    },
    make(t, k, F, G) {
      const p = k - t;
      const [A, B] = [k * F + G, F + t * G];
      const ans = F + G;
      return {
        branch:
          t > 0
            ? "나누는 식이 0이 되는 값이 양수"
            : "나누는 식이 0이 되는 값이 음수",
        slots: [C(1, p).tex, L(t), A, L(t), B, L(t)],
        answer: `$${ans}$`,
        steps: [
          `구하는 나머지는 $f(${t})+g(${t})$이므로, 두 조건에서 $f(${t})$와 $g(${t})$를 구한다.`,
          [
            `두 식을 $${L(t)}$로 나누었을 때의 나머지는 각각 $x=${t}$를 대입한 값이므로 $${lead(k)}f(${t})+g(${t})=${A}$, $f(${t})${plusTimes(t, `g(${t})`)}=${B}$이다.`,
            `한 식에만 $x=${t}$를 대입하여 식을 세웠다.`,
            `두 식을 $(${L(t)})\\times(\\text{몫})+(\\text{나머지})$의 꼴로 쓴 뒤 $x=${t}$를 대입해도 된다.`,
            `곱한 식 $${C(1, p).tex}$에 $x=${t}$를 대입하지 않고 $f(${t})+g(${t})=${A}$로 놓았다.`,
          ],
          [
            `두 식을 연립하여 풀면 $f(${t})=${F}$, $g(${t})=${G}$이다.`,
            `연립방정식을 세웠으나 두 값 가운데 하나만 구하였다.`,
            // 총괄 2026-12-24 재검토: 기준 3이 허용하는 «두 식을 묶어 f+g를 바로 만드는» 풀이를 기준 2에서도 받는다.
            `첫째 식에 $${t - 1}$, 둘째 식에 $${k - 1}$${eulOf(k - 1)} 곱해 더하면 $f(${t})$와 $g(${t})$의 계수가 모두 $${k * t - 1}$이 되므로, $f(${t})$, $g(${t})$를 따로 구하지 않고 $${k * t - 1}\\{f(${t})+g(${t})\\}=${(t - 1) * A + (k - 1) * B}$를 얻어도 된다.`,
            `두 식을 빼면 $g(${t})$가 없어진다고 보아 $${lead(k - 1)}f(${t})=${A - B}$로 놓았다.`,
          ],
          [
            `$f(x)+g(x)$를 $${L(t)}$로 나누었을 때의 나머지는 $f(${t})+g(${t})=${F}${sgn(G)}=${ans}$이다.`,
            `나머지가 $f(${t})+g(${t})$임을 썼으나 계산하지 않았다.`,
            `앞의 식 $${k * t - 1}\\{f(${t})+g(${t})\\}=${(t - 1) * A + (k - 1) * B}$에서 $f(${t})+g(${t})=${ans}$로 구해도 된다.`,
            `$f(${t})g(${t})=${F * G}$를 나머지로 답하였다.`,
          ],
          `구하는 나머지는 $${ans}$이다.`,
        ],
      };
    },
    check([mul, d1, A, d2, B, d3]) {
      const t = root(d1);
      need(root(d2) === t && root(d3) === t);
      const k = at(E(mul), "x", t);
      const [F, G] = ints(
        [
          minus(plus(scale(E("a"), k), E("b")), n(Number(A))),
          minus(plus(E("a"), scale(E("b"), t)), n(Number(B))),
        ],
        ["a", "b"],
      );
      return res(
        F + G,
        [n(Number(A)), n(Number(B))],
        [eq(`f(${t})`, F), eq(`g(${t})`, G)],
        [n(F + G)],
      );
    },
  }),

  /* ── 심화하 · 객관식 (1) ──
   * 새로운 것: 두 나머지의 절댓값이 같다는 조건 — 같은 경우와 부호가 반대인 경우로 나누어 a를 둘 구한다. 공개한 심화하
   * 객관식은 세 나머지에 숨은 일차식과 두 나머지가 모두 양수가 되는 정수이다. */
  guarded<Size>({
    key: "remainders-of-equal-size",
    format: "객관식",
    difficulty: "심화하",
    title: "절댓값이 같은 두 나머지",
    ability: "reasoning",
    plan: "두 나머지를 a의 식으로 쓰고, 절댓값이 같다는 조건을 «같다» · «부호가 반대이다» 두 경우로 나누어 푼다.",
    why: "절댓값 조건을 두 경우로 나누어야 하고, 부호가 반대인 경우는 상수항이 두 번 더해짐을 놓치지 않아야 한다.",
    concepts: [1, 4],
    pre: [VALUE, EQUATION],
    prompt:
      "다항식 $f(x)=x^2+ax@$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지의 절댓값이 같을 때, 가능한 모든 상수 $a$의 값의 합은?",
    args: [],
    more: {
      domain:
        "나누는 식 x-u, x-v(u, v는 절댓값 1~4, u+v≠0), 상수항 b(절댓값 1~9)",
      when: "부호가 반대인 경우의 a가 정수가 아니거나 두 경우의 a가 같으면 뺀다.",
      branch:
        "두 나누는 식이 0이 되는 값의 부호가 같음 / 다름(판단이 같은 한 묶음)",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(9)).filter(
            ([u, v]) => u < v && u + v !== 0,
          ),
          "remainders-of-equal-size",
        ) as Size[],
      test(...s) {
        const { a1, a2, ans } = size(s);
        if (!Number.isInteger(a2) || a1 === a2)
          return "둘째 경우의 a가 정수가 아니거나 같음";
        if (!fine(ans, sizeWrong(s))) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // x를 -x로 바꾼 짝과 x를 kx로 바꾼 짝을 한 열쇠로. 나누는 두 식이 같고 상수항만 다른 것도 나눈다(총괄
      // 2026-12-24 재검토 — 95 · 97).
      twin: (u, v, b) => [
        sizeKey([u, v, b]),
        `d:${least(`${sorted([u, v])}`, `${sorted([-u, -v])}`)}`,
      ],
    },
    make(u, v, b) {
      const { a1, a2, ans } = size([u, v, b]);
      const at1 = (x: number) =>
        P.v("a")
          .times(x)
          .plus(x * x + b).tex;
      return {
        branch:
          u * v > 0
            ? "두 나누는 식이 0이 되는 값의 부호가 같음"
            : "두 나누는 식이 0이 되는 값의 부호가 다름",
        slots: [sgn(b), L(u), L(v)],
        answer: `$${ans}$`,
        steps: [
          `두 나머지는 $f(${u})=${at1(u)}$, $f(${v})=${at1(v)}$이다.`,
          `두 나머지의 절댓값이 같으므로 $f(${u})=f(${v})$ 또는 $f(${u})=-f(${v})$이다.`,
          `$f(${u})=f(${v})$이면 $${at1(u)}=${at1(v)}$에서 $a=${a1}$이다.`,
          `$f(${u})=-f(${v})$이면 $${at1(u)}=-(${at1(v)})$에서 $a=${a2}$이다.`,
          `따라서 가능한 모든 $a$의 값의 합은 $${a1}${sgn(a2)}=${ans}$이다.`,
        ],
        wrong: sizeWrong([u, v, b]),
      };
    },
    check([b, du, dv]) {
      const F = E(`x^2+ax${b}`);
      const [fu, fv] = [put(F, "x", root(du)), put(F, "x", root(dv))];
      const [a1] = ints([minus(fu, fv)], ["a"]);
      const [a2] = ints([plus(fu, fv)], ["a"]);
      need(a1 !== a2);
      return res(a1 + a2, eq("a", a1), eq("a", a2));
    },
  }),

  /* ── 심화하 · 객관식 (2) ──
   * 새로운 것: f(x)와 f(c-x)가 함께 든 항등식 — x=t와 x=c-t를 둘 다 넣어야 f(t), f(c-t)에 대한 연립방정식이 된다. 공개한
   * 심화하 객관식은 세 나머지에 숨은 일차식과 두 나머지가 모두 양수가 되는 정수이다. */
  guarded<Mirror>({
    key: "remainder-from-a-mirrored-identity",
    format: "객관식",
    difficulty: "심화하",
    title: "f(x)와 f(c-x)가 함께 든 항등식의 나머지",
    ability: "reasoning",
    plan: "x=t와 x=c-t를 넣은 두 식에서 f(t), f(c-t)를 미지수로 하는 연립방정식을 푼다.",
    why: "한 값만 넣으면 모르는 함숫값이 둘 남으므로, 서로 짝이 되는 두 값을 넣어야 함을 찾아야 한다.",
    concepts: [1, 4],
    pre: [PUT, SYSTEM],
    prompt:
      "다항식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)+xf(@)=@$를 만족시킬 때, $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "숨은 f(x)=x²+px+q(p는 절댓값 3 이하, q는 절댓값 1~5), 짝 c(절댓값 1~3), 나누는 식 x-t(t는 절댓값 1~3)",
      when: "c-t가 0이거나 t와 같으면, 또는 1-t(c-t)=0이면 연립방정식이 풀리지 않아 뺀다.",
      branch: "나누는 식이 0이 되는 값이 양수 / 음수(판단이 같은 한 묶음)",
      load: "우변의 계수와 보기의 절댓값 40 이하, 보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(3), span(-3, 3), nonzero(5), nonzero(3)),
          "remainder-from-a-mirrored-identity",
        ) as Mirror[],
      test(...m) {
        const [c, , , t] = m;
        const s = c - t;
        if (!s || s === t || 1 - t * s === 0) return "짝이 맞지 않음";
        const { F, G, g } = mirror(m);
        // 재검토(2026-12-24): 짝의 함숫값 f(c-t)가 0이면 x=t를 넣은 식의 둘째 항이 사라져, 그 항을 빠뜨린 풀이로도
        // 정답이 나온다.
        if (G === 0) return "짝의 함숫값이 0";
        if (coefs(g).some((x) => Math.abs(x) > 40)) return "우변의 계수가 큼";
        if (!fine(F, mirrorWrong(m))) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // 답은 f(t)이다. c는 우변만 바꾼다.
      twin: (_c, p, q, t) => `${p}|${q}|${t}`,
    },
    make(c, p, q, t) {
      const { s, F, G, g, g1, g2 } = mirror([c, p, q, t]);
      return {
        branch:
          t > 0
            ? "나누는 식이 0이 되는 값이 양수"
            : "나누는 식이 0이 되는 값이 음수",
        slots: [`${c}-x`, g.tex, L(t)],
        answer: `$${F}$`,
        steps: [
          `구하는 나머지는 $f(${t})$이다. $x=${t}$를 대입하면 $${c}-${wrap(t)}=${s}$이므로 $f(${t})${plusTimes(t, `f(${s})`)}=${g1}$이다.`,
          `$x=${s}$를 대입하면 $${c}-${wrap(s)}=${t}$이므로 $f(${s})${plusTimes(s, `f(${t})`)}=${g2}$이다.`,
          `두 식을 $f(${t})$, $f(${s})$에 대한 연립방정식으로 풀면 $f(${t})=${F}$, $f(${s})=${G}$이다.`,
          `따라서 $f(x)$를 $${L(t)}$로 나누었을 때의 나머지는 $${F}$이다.`,
        ],
        wrong: mirrorWrong([c, p, q, t]),
      };
    },
    check([inner, g, dt]) {
      const t = root(dt);
      const s = at(E(inner), "x", t);
      need(at(E(inner), "x", s) === t && s !== t);
      const [g1, g2] = [at(E(g), "x", t), at(E(g), "x", s)];
      const [F, G] = ints(
        [
          minus(plus(E("a"), scale(E("b"), t)), n(g1)),
          minus(plus(E("b"), scale(E("a"), s)), n(g2)),
        ],
        ["a", "b"],
      );
      return res(F, eq(`f(${t})`, F), eq(`f(${s})`, G));
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 최고차항의 계수를 모르는 이차식을 인수 하나와 두 나머지로 되찾는다 — 인수로 (x-r)(ax+b)라 놓아야
   * 미지수가 둘로 줄어든다. 공개한 심화하 단답형은 두 인수와 나머지로 정하는 삼차식(최고차항의 계수 1)과 자연수에서
   * 0이 되는 삼차식이다. */
  guarded<[number, number, number, number, number, number]>({
    key: "quadratic-from-a-factor-and-two-remainders",
    format: "단답형",
    difficulty: "응용",
    title: "인수 하나와 두 나머지로 되찾는 이차식",
    ability: "reasoning",
    plan: "인수로 f(x)=(x-r)(ax+b)라 놓고, 두 나머지 조건을 a, b에 대한 연립방정식으로 푼다.",
    why: "최고차항의 계수를 모르는 이차식에서 인수 조건을 식의 꼴로 바꾸어야 조건 두 개로 식이 정해진다.",
    concepts: [2, 4],
    pre: [VALUE, SYSTEM, EXPAND],
    prompt:
      "이차식 $f(x)$가 $@$로 나누어떨어지고, $f(x)$를 $@$로 나누었을 때의 나머지가 $@$, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "인수 x-r(r은 절댓값 1~3), 숨은 ax+b(a는 절댓값 1~3, b는 절댓값 4 이하), 나누는 식 x-u, x-v, x-w(절댓값 1~3, r과 서로 다름)",
      when: "나머지가 0이면 인수가 하나 더 생겨 뺀다.",
      branch: "최고차항의 계수가 양수 / 음수(판단이 같은 한 묶음)",
      load: "나머지와 답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            span(-4, 4),
            nonzero(3),
            nonzero(3),
            nonzero(3),
          ).filter(
            ([r, , , u, v, w]) => new Set([r, u, v, w]).size === 4 && u < v,
          ),
          "quadratic-from-a-factor-and-two-remainders",
        ) as [number, number, number, number, number, number][],
      test(r, p, q, u, v, w) {
        const f = (x: number) => (x - r) * (p * x + q);
        if ([u, v, w].some((x) => !f(x) || Math.abs(f(x)) > 40))
          return "나머지가 0이거나 큼";
        return false;
      },
      count: 4,
      // 평행이동한 짝(인수가 0이 되는 값에서 잰 자리)과 x를 -x로 바꾼 짝, 상수배한 짝을 한 열쇠로.
      twin: (r, p, q, u, v, w) => {
        const f = (x: number) => (x - r) * (p * x + q);
        const k = unit([f(u), f(v), f(w)]);
        return least(
          `${u - r},${v - r},${w - r}|${k}`,
          `${r - v},${r - u},${r - w}|${unit([f(v), f(u), f(w)])}`,
        );
      },
    },
    make(r, p, q, u, v, w) {
      const f = (x: number) => (x - r) * (p * x + q);
      const [A, B, ans] = [f(u), f(v), f(w)];
      const row = (x: number, F: number) =>
        `$f(${x})=(${x}-${wrap(r)})(${co(x, "a")}+b)=${F}$이므로 $${co(x, "a")}+b=${p * x + q}$이다.`;
      return {
        branch: p > 0 ? "최고차항의 계수가 양수" : "최고차항의 계수가 음수",
        slots: [L(r), L(u), A, L(v), B, L(w)],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$가 $${L(r)}$로 나누어떨어지므로 $f(x)=(${L(r)})(ax+b)$ (단, $a\\ne0$)로 놓을 수 있다.`,
          row(u, A),
          row(v, B),
          `두 식을 연립하여 풀면 $a=${p}$, $b=${q}$이다.`,
          `따라서 $f(x)=(${L(r)})(${C(p, q).tex})$이고, 구하는 나머지는 $f(${w})=${w - r}\\times ${wrap(p * w + q)}=${ans}$이다.`,
        ],
      };
    },
    check([dr, du, A, dv, B, dw]) {
      const G = E(`(${dr})(ax+b)`);
      const [a, b] = ints(
        [
          minus(put(G, "x", root(du)), n(Number(A))),
          minus(put(G, "x", root(dv)), n(Number(B))),
        ],
        ["a", "b"],
      );
      need(a !== 0);
      return res(
        at(put(put(G, "a", a), "b", b), "x", root(dw)),
        eq("a", a),
        eq("b", b),
      );
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 인수 하나와 «두 나머지의 곱이 0»이라는 조건 — 두 경우로 나누어 삼차식을 둘 되찾고, 가능한 값을 모두
   * 더한다. 공개한 심화하 서술형은 자신을 대입한 식의 나머지와 인수 하나와 같은 두 나머지로 정하는 계수이다. */
  guarded<[number, number, number, number, number]>({
    key: "factor-and-a-zero-product-of-remainders",
    format: "서술형",
    difficulty: "심화하",
    title: "곱이 0인 두 나머지로 나누는 경우",
    ability: "reasoning",
    plan: "두 나머지의 곱이 0이면 둘 중 하나가 0이므로 두 경우로 나누고, 경우마다 인수 둘로 삼차식을 놓아 x²의 계수를 견준다.",
    why: "곱이 0인 조건을 두 경우로 나누어야 하고, 경우마다 나누어떨어지는 두 일차식으로 식의 꼴을 정해 계수를 견주어야 한다.",
    concepts: [2, 4],
    pre: [VALUE, EXPAND, EQUATION],
    prompt:
      "다항식 $f(x)=x^3@x^2+ax+b$가 $@$로 나누어떨어지고, $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지의 곱이 $0$이다. 가능한 모든 $f(@)$의 값의 합을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)",
    args: [],
    more: {
      domain:
        "x²의 계수 p(절댓값 1~3), 인수 x-r, 두 나누는 식 x-u, x-v, 묻는 값 w(r, u, v, w는 절댓값 1~3인 서로 다른 수)",
      when: "두 경우가 같은 식이 되거나(p=-(r+u+v)), 묻는 값에서 0이 되거나, 두 경우의 값이 같으면 뺀다.",
      branch: "두 경우의 값의 부호가 같음 / 다름(판단이 같은 한 묶음)",
      load: "f(w)의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(3),
          ).filter(
            ([, r, u, v, w]) => new Set([r, u, v, w]).size === 4 && u < v,
          ),
          "factor-and-a-zero-product-of-remainders",
        ) as [number, number, number, number, number][],
      test(p, r, u, v, w) {
        const c = -(p + r + u);
        const d = -(p + r + v);
        if (c === v) return "두 경우가 같은 식";
        const f1 = (w - r) * (w - u) * (w - c);
        const f2 = (w - r) * (w - v) * (w - d);
        if (!f1 || !f2 || f1 === f2 || Math.abs(f1) > 60 || Math.abs(f2) > 60)
          return "값이 0이거나 같거나 큼";
        // 오류대로 끝까지 풀어도 정답이 나오면 그 오류는 잡히지 않는다(총괄 2026-12-24 재검토 — 116은 «두 나머지가
        // 모두 0»으로 본 f(x)=(x-r)(x-u)(x-v)의 값이 정답과 같았다).
        const cErr = p - r - u;
        const errs = [
          (w - r) * (w - u) * (w - v), // 두 나머지가 모두 0이라고 봄
          (w - r) * (w - u) * (w - cErr) + f2, // x²의 계수를 r+u+c로 봄
          f1, // 둘째 경우를 빠뜨림
        ];
        if (errs.includes(f1 + f2)) return "오류대로 해도 답이 같음";
        return false;
      },
      count: 4,
      // f를 r만큼 옮기면 x²의 계수가 p+3r이 되고 세 값은 r에서 잰 자리가 된다. -f(-x)는 그 부호를 모두 바꾼다.
      // 둘째 재검토(2026-12-24 — 127 · 130): x²의 계수 · 인수 · 한 나누는 식이 같아 한 경우의 f(x)=(x-1)(x+1)²이 똑같은
      // 두 문항이 있었다. 경우마다의 f(x)(세 근, x를 -x로 바꾼 것 포함)도 열쇠로 둔다.
      twin: (p, r, u, v, w) => {
        const cases = [
          [r, u, -(p + r + u)],
          [r, v, -(p + r + v)],
        ].map((roots) =>
          least(`f:${sorted(roots)}`, `f:${sorted(neg(roots))}`),
        );
        return [
          least(
            `${p + 3 * r}|${sorted([u - r, v - r])}|${w - r}`,
            `${-(p + 3 * r)}|${sorted([r - u, r - v])}|${r - w}`,
          ),
          ...cases,
        ];
      },
    },
    make(p, r, u, v, w) {
      const c = -(p + r + u);
      const d = -(p + r + v);
      const f1 = (w - r) * (w - u) * (w - c);
      const f2 = (w - r) * (w - v) * (w - d);
      const ans = f1 + f2;
      const F1 = C(1, -r).times(C(1, -u)).times(C(1, -c));
      const head = (s: number, letter: string) =>
        s === 0 ? `-${letter}` : `${-s}-${letter}`;
      const cErr = p - r - u;
      return {
        branch:
          f1 * f2 > 0
            ? "두 경우의 값의 부호가 같음"
            : "두 경우의 값의 부호가 다름",
        slots: [p === 1 ? "+" : p === -1 ? "-" : sgn(p), L(r), L(u), L(v), w],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$는 최고차항의 계수가 $1$이고 $x^2$의 계수가 $${p}$인 삼차식이다.`,
          [
            `$f(x)$가 $${L(r)}$로 나누어떨어지므로 $f(${r})=0$이고, $f(x)$를 $${L(u)}$, $${L(v)}$로 나누었을 때의 나머지는 각각 $f(${u})$, $f(${v})$이므로 $f(${u})f(${v})=0$, 곧 $f(${u})=0$ 또는 $f(${v})=0$이다.`,
            `$f(${r})=0$과 $f(${u})f(${v})=0$을 썼으나 두 경우로 나누지 않았다.`,
            `두 나머지의 곱이 $0$이므로 $f(x)$가 $${L(u)}$, $${L(v)}$ 가운데 적어도 하나로 나누어떨어진다고 써도 된다.`,
            `두 나머지가 모두 $0$이라고 보아 $f(${u})=f(${v})=0$으로 놓았다.`,
          ],
          [
            `$f(${u})=0$이면 $f(x)=(${L(r)})(${L(u)})(x-c)$로 놓을 수 있고, $x^2$의 계수를 견주면 $${head(r + u, "c")}=${p}$이므로 $c=${c}$이다. 이때 $f(${w})=${times3(w - r, w - u, w - c)}=${f1}$이다.`,
            `$f(x)=(${L(r)})(${L(u)})(x-c)$로 놓았으나 $c$를 구하지 못하였다.`,
            `$f(${r})=0$, $f(${u})=0$을 $a$, $b$에 대한 연립방정식으로 풀어 $f(x)=${F1.tex}$를 구한 뒤 $x=${w}$를 대입해도 된다.`,
            `$x^2$의 계수를 $${r + u}+c$로 보아 $c=${cErr}$로 구하였다.`,
          ],
          [
            `$f(${v})=0$이면 같은 방법으로 $f(x)=(${L(r)})(${L(v)})(x-d)$에서 $${head(r + v, "d")}=${p}$이므로 $d=${d}$이고, $f(${w})=${times3(w - r, w - v, w - d)}=${f2}$이다.`,
            `$f(${v})=0$인 경우의 식을 세웠으나 $f(${w})$를 구하지 못하였다.`,
            `$f(${r})=0$, $f(${v})=0$을 연립하여 $a$, $b$를 구한 뒤 $x=${w}$를 대입해도 된다.`,
            `$f(${v})=0$인 경우를 빠뜨리고 $f(${w})=${f1}$만 답하였다.`,
          ],
          `따라서 가능한 모든 $f(${w})$의 값의 합은 $${f1}${sgn(f2)}=${ans}$이다.`,
        ],
      };
    },
    check([ps, dr, du, dv, w]) {
      const F = E(`x^3${ps}x^2+ax+b`);
      const r = root(dr);
      const value1 = (z: number) => {
        const [a, b] = ints([put(F, "x", r), put(F, "x", z)], ["a", "b"]);
        return at(put(put(F, "a", a), "b", b), "x", Number(w));
      };
      const [f1, f2] = [value1(root(du)), value1(root(dv))];
      need(f1 !== f2);
      return res(f1 + f2, [eq(`f(${r})`, 0)], [n(f1)], [n(f2)]);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: x^n+kx를 x∓1로 나눈 몫 Q_n의 값을 n=1부터 N까지 더한다 — 몫의 값을 나눗셈의 식에서 f(1), f(-1)로 나타내고
   * n의 홀짝으로 나누어 세어야 한다. 공개한 심화중 객관식은 계수가 정수인 다항식의 가능한 나머지와 공통인 일차식 인수이다. */
  guarded<Parity>({
    key: "sum-of-quotient-values-by-parity",
    format: "객관식",
    difficulty: "심화중",
    title: "홀짝으로 갈리는 몫의 값의 합",
    ability: "reasoning",
    plan: "나눗셈의 식에 몫의 값을 구할 $x$를 넣어 몫의 값을 $f(1)$, $f(-1)$로 나타내고, $n$의 홀짝으로 나누어 더한다.",
    why: "몫의 값을 직접 나누지 않고 나눗셈의 식으로 구해야 하고, $(-1)^n$이 $n$의 홀짝으로 갈리는 것을 세어야 한다.",
    concepts: [1],
    pre: [VALUE, PUT],
    prompt:
      "자연수 $n$에 대하여 다항식 $x^n@$를 $@$로 나누었을 때의 몫을 $Q_n(x)$라 할 때, $Q_1(@)+Q_2(@)+\\cdots+Q_{@}(@)$의 값은?",
    args: [],
    more: {
      domain:
        "더하는 개수 N은 7~15의 홀수, kx의 k는 절댓값 1~4(-1 아님), 나누는 식은 x-1(몫의 값은 x=-1) 또는 x+1(몫의 값은 x=1)",
      when: "N이 짝수이면 홀수와 짝수의 개수가 같아 «홀수의 개수를 잘못 셈»과 «홀짝을 바꿈»이 정답과 같은 꼴이 되어 뺀다.",
      branch: "kx의 계수가 양수 / 음수(판단이 같은 한 묶음)",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        // k=-1이면 n=1일 때 x^n-x가 0이 되어 «0을 나눈 몫»이 생긴다(총괄 2026-12-24 재검토 — 132). k=-1은 뺀다.
        spread(
          grid(
            [7, 9, 11, 13, 15],
            nonzero(4).filter((k) => k !== -1),
            [1, -1],
          ),
          "sum-of-quotient-values-by-parity",
        ) as Parity[],
      test(...s) {
        if (!fine(parity(s).ans, parityWrong(s)))
          return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // 나누는 식 x-1과 x+1은 같은 답을 낸다(몫의 값이 모두 (f(1)-f(-1))/2).
      // 둘째 재검토(2026-12-24 — 146 · 148): 끝 번호가 같고 k만 다르면 홀수 · 짝수의 개수가 같아 계산이 같다 — 끝 번호도 열쇠로.
      twin: (N, k) => [`${N}|${k}`, `N:${N}`],
    },
    make(N, k, dir) {
      const { odd, even, ans } = parity([N, k, dir]);
      const e = -dir;
      const kx = more1(k, "x");
      return {
        branch: k > 0 ? "kx의 계수가 양수" : "kx의 계수가 음수",
        slots: [kx, L(dir), e, e, N, e],
        answer: `$${ans}$`,
        steps: [
          // 총괄 2026-12-24 재검토(132): 나누는 식이 n마다 다르므로 f에도 n을 붙여 쓴다(«f(x)»는 n에 따라 바뀌는 식을 한
          // 이름으로 써서 나머지 f(-1)이 하나의 값처럼 읽혔다).
          `$f_n(x)=x^n${kx}$라 하면, $f_n(x)$를 $${L(dir)}$로 나누었을 때의 나머지는 $f_n(${dir})$이므로 $f_n(x)=(${L(dir)})Q_n(x)+f_n(${dir})$이다.`,
          `$x=${e}$를 대입하면 $f_n(${e})=${-2 * dir}Q_n(${e})+f_n(${dir})$이므로 $Q_n(${e})=\\frac{f_n(1)-f_n(-1)}{2}$이다.`,
          `$f_n(1)=1${sgn(k)}=${1 + k}$이고, $n$이 홀수이면 $f_n(-1)=-1${sgn(-k)}=${-1 - k}$, $n$이 짝수이면 $f_n(-1)=1${sgn(-k)}=${1 - k}$이다.`,
          `따라서 $n$이 홀수이면 $Q_n(${e})=${k + 1}$, $n$이 짝수이면 $Q_n(${e})=${k}$이다.`,
          `$1$부터 $${N}$까지 홀수는 $${odd}$개, 짝수는 $${even}$개이므로 구하는 값은 $${wrap(k + 1)}\\times ${odd}+${wrap(k)}\\times ${even}=${ans}$이다.`,
        ],
        wrong: parityWrong([N, k, dir]),
      };
    },
    check([kx, d, e1, e2, N, e3]) {
      need(e1 === e2 && e2 === e3);
      let sum = 0;
      for (let i = 1; i <= Number(N); i++) {
        const [q] = divide(plus(power(E("x"), i), E(`${kx}`)), E(d));
        sum += at(q, "x", Number(e1));
      }
      return res(sum);
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 나누는 차례를 바꾼다 — f를 x-a로 나눈 몫을 x-b로 나눈 나머지를 알 때, f를 x-b로 나눈 몫의 x=a에서의 값을
   * 나눗셈의 식 두 개를 맞대어 구한다. 공개한 심화중 단답형은 나머지와 대입한 값의 곱이 일정한 이차식과 나머지가
   * 나누는 식에 다시 쓰이는 이차식이다. */
  guarded<[number, number, number, number]>({
    key: "divide-in-the-other-order",
    format: "단답형",
    difficulty: "심화중",
    title: "나누는 차례를 바꾼 몫과 나머지",
    ability: "reasoning",
    plan: "f(x)=(x-a)P(x)+R₀에 x=b를 넣어 새 나머지를 구하고, f(x)=(x-b)Q(x)+R에 x=a를 넣어 Q(a)를 구한다.",
    why: "몫을 모르는 채로 몫의 값을 구하려면 두 나눗셈의 식을 세우고 서로의 나누는 식이 0이 되는 값을 넣어야 한다.",
    concepts: [1],
    pre: [VALUE, EQUATION],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, 그 몫을 $@$로 나누었을 때의 나머지는 $@$이다. $f(x)$를 $@$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 할 때, $Q(@)+R$의 값을 구하시오.",
    args: [],
    more: {
      domain:
        "나누는 식 x-a, x-b(a, b는 절댓값 1~3), 첫 나머지 R₀(절댓값 1~9), 몫을 나눈 나머지 S(절댓값 1~6)",
      when: "b-a=-1이면 답의 계수가 0이 되어 뺀다. 답이 0이면 뺀다.",
      branch:
        "둘째 나누는 식이 0이 되는 값이 더 큼 / 더 작음(판단이 같은 한 묶음)",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(9), nonzero(3), nonzero(6)).filter(
            ([a, , b]) => a !== b && b - a !== -1,
          ),
          "divide-in-the-other-order",
        ) as [number, number, number, number][],
      test(a, R0, b, S) {
        const ans = (b - a + 1) * S + R0;
        if (!ans || Math.abs(ans) > 40) return "답이 0이거나 큼";
        return false;
      },
      count: 4,
      // 평행이동한 짝은 b-a만 남기고, 상수배한 짝은 R₀, S를 함께 나눈다. x를 -x로 바꾼 짝은 b-a와 S의 부호가 바뀐다.
      twin: (a, R0, b, S) =>
        least(`${b - a}|${unit([R0, S])}`, `${a - b}|${unit([R0, -S])}`),
    },
    make(a, R0, b, S) {
      const R = (b - a) * S + R0;
      const ans = S + R;
      return {
        branch:
          b > a
            ? "둘째 나누는 식이 0이 되는 값이 더 큼"
            : "둘째 나누는 식이 0이 되는 값이 더 작음",
        slots: [L(a), R0, L(b), S, L(b), a],
        answer: `$${ans}$`,
        steps: [
          `$f(x)$를 $${L(a)}$로 나누었을 때의 몫을 $P(x)$라 하면 $f(x)=(${L(a)})P(x)${sgn(R0)}$이고, $P(x)$를 $${L(b)}$로 나누었을 때의 나머지가 $${S}$이므로 $P(${b})=${S}$이다.`,
          `$R=f(${b})=(${b}-${wrap(a)})P(${b})${sgn(R0)}=${b - a}\\times ${wrap(S)}${sgn(R0)}=${R}$이다.`,
          `$f(x)=(${L(b)})Q(x)${sgn(R)}$에 $x=${a}$를 대입하면 $f(${a})=(${a}-${wrap(b)})Q(${a})${sgn(R)}$이다.`,
          `$f(${a})=${R0}$이므로 $${R0}=${lead(a - b)}Q(${a})${sgn(R)}$에서 $Q(${a})=${S}$이다.`,
          `따라서 $Q(${a})+R=${S}${sgn(R)}=${ans}$이다.`,
        ],
      };
    },
    check([da, R0, db, S, db2, a2]) {
      const a = root(da);
      const b = root(db);
      need(root(db2) === b && Number(a2) === a);
      // 몫을 P(x)=(x-b)+S로 잡은 한 예로 실제로 나누어 본다(답은 P의 꼴에 닿지 않는다).
      const f = plus(times(E(da), plus(E(db), n(Number(S)))), n(Number(R0)));
      const [q, r] = divide(f, E(db));
      const R = int(r);
      return res(at(q, "x", a) + R, eq("R", R));
    },
  }),

  /* ── 심화하 · 서술형 (총괄 2026-12-24 재검토로 심화중에서 옮김) ──
   * 새로운 것: 두 나머지로 이차식을 정한 뒤, x-k로 나눈 나머지 f(k)의 최솟값을 완전제곱식으로 구한다. 공개한 심화하
   * 서술형은 자신을 대입한 식의 나머지와 인수 하나와 같은 두 나머지로 정하는 계수이다. 나머지를 f(-u), f(-v)로 본
   * 오류는 a의 부호만 바꾸어 최솟값이 같으므로, 최솟값을 주는 k도 함께 묻는다. */
  guarded<[number, number, number, number]>({
    key: "least-remainder-over-all-divisors",
    format: "서술형",
    difficulty: "심화하",
    title: "나누는 식을 바꿀 때 나머지의 최솟값",
    ability: "reasoning",
    plan: "두 나머지로 a, b를 정하고, x-k로 나눈 나머지 f(k)를 k에 대한 이차식으로 보아 완전제곱식으로 고친다.",
    why: "나누는 식이 바뀌면 나머지가 k의 함수가 됨을 읽고, 두 나머지 조건으로 식을 정한 뒤 최솟값을 구해야 한다.",
    concepts: [1, 4],
    pre: [VALUE, SYSTEM, SQUARE],
    prompt:
      "이차식 $f(x)=x^2+ax+b$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. 실수 $k$에 대하여 $f(x)$를 $x-k$로 나누었을 때의 나머지가 가장 작게 되는 $k$의 값과 그때의 나머지를 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)",
    args: [],
    more: {
      domain:
        "나누는 식 x-u, x-v(u, v는 절댓값 3 이하, u<v), 숨은 a(0이 아닌 짝수, 절댓값 6 이하), b(절댓값 6 이하)",
      when: "u+v=0이면 «부호» 오류가 a를 바꾸지 않아 뺀다. 최솟값을 주는 k가 u나 v이면 답이 발문에 있어 뺀다.",
      branch: "최솟값을 주는 k가 양수 / 음수(판단이 같은 한 묶음)",
      load: "나머지의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            [-6, -4, -2, 2, 4, 6],
            span(-6, 6),
          ).filter(([u, v]) => u < v && u + v !== 0),
          "least-remainder-over-all-divisors",
        ) as [number, number, number, number][],
      test(u, v, a, b) {
        const f = (x: number) => x * x + a * x + b;
        if ([u, v].includes(-a / 2)) return "최솟값의 자리가 발문에 있음";
        if ([f(u), f(v)].some((x) => Math.abs(x) > 30)) return "나머지가 큼";
        return false;
      },
      count: 4,
      // f가 이차항의 계수 1로 고정되어 평행이동한 짝은 두 자리의 간격과 두 나머지로 정해진다. x를 -x로 바꾸면 두 나머지가 바뀐다.
      // 둘째 재검토(2026-12-24 — 137 · 138): x를 -x로 바꾸면 f(x)=x²-4x-1과 x²+4x-1이 같은 식이고 주는 나머지 하나와
      // 최솟값도 같았다. 이차항의 계수가 1이면 좌우로 옮기거나 뒤집은 식은 최솟값 b-a²/4 하나로 정해지므로 그것도 열쇠로 둔다.
      twin: (u, v, a, b) => {
        const f = (x: number) => x * x + a * x + b;
        return [
          least(`${v - u}|${f(u)}|${f(v)}`, `${v - u}|${f(v)}|${f(u)}`),
          `m:${b - (a * a) / 4}`,
        ];
      },
    },
    make(u, v, a, b) {
      const f = (x: number) => x * x + a * x + b;
      const [R, S] = [f(u), f(v)];
      const m = b - (a * a) / 4;
      const h = a / 2;
      const eqOf = (x: number, F: number) =>
        x === 0 ? `b=${F}` : `${co(x, "a")}+b=${F - x * x}`;
      const aErr = a + 2 * (u + v);
      return {
        branch: -h > 0 ? "최솟값을 주는 k가 양수" : "최솟값을 주는 k가 음수",
        slots: [L(u), R, L(v), S],
        answer: `$k=${-h}$, 나머지 $${m}$`,
        steps: [
          `$f(x)$를 $x-k$로 나누었을 때의 나머지는 $f(k)$이므로, $f(k)$의 최솟값을 구한다.`,
          [
            `$f(x)$를 $${L(u)}$, $${L(v)}$로 나누었을 때의 나머지는 각각 $f(${u})$, $f(${v})$이므로 $${eqOf(u, R)}$, $${eqOf(v, S)}$이다.`,
            `두 나머지 가운데 하나만 $a$, $b$의 식으로 나타내었다.`,
            `$f(x)${sgn(-R)}$${iOf(R)} $${L(u)}$로 나누어떨어지므로 $f(x)=${u ? `(${L(u)})` : "x"}(x+m)${sgn(R)}$으로 놓고 $f(${v})=${S}$에서 $m$을 구해도 된다.`,
            `나머지를 $f(${-u})$, $f(${-v})$로 보아 식을 세웠다.`,
          ],
          [
            `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이므로 $f(x)=${C(1, a, b).tex}$이다.`,
            // 둘째 재검토(2026-12-24): 나누는 식에 x가 있으면 기준 1의 식이 이미 b를 주므로, «하나만 구함»은 이 기준의
            // 일을 하나도 하지 않은 답안에 1점을 더 준다.
            u === 0 || v === 0
              ? `$b=${b}$를 다른 식에 대입하였으나 $a$를 구하지 못하였다.`
              : `연립방정식을 세웠으나 $a$, $b$ 가운데 하나만 구하였다.`,
            `두 식을 빼어 $a$를 먼저 구한 뒤 한 식에 대입하여 $b$를 구해도 된다.`,
            `두 식을 빼어 $a$를 구할 때 이항한 항의 부호를 바꾸지 않아 $a=${aErr}$로 구하였다.`,
          ],
          [
            `$f(k)=${C(1, a, b).tex.replace(/x/g, "k")}=\\left(k${sgn(h)}\\right)^2${sgn(m)}$이므로 $k=${-h}$일 때 나머지가 가장 작고, 최솟값은 $${m}$이다.`,
            `나머지를 $f(k)=${C(1, a, b).tex.replace(/x/g, "k")}$로 나타내었으나 최솟값을 구하지 못하였다.`,
            `$f(k)$는 $k$에 대한 이차함수이고 그래프의 꼭짓점의 $k$좌표가 $${-h}$이므로 $f(${-h})=${m}$이 최솟값이라고 해도 된다.`,
            `$f(k)$의 최솟값을 상수항 $${b}$로 보았다.`,
          ],
          `따라서 $k=${-h}$일 때 나머지가 가장 작고, 그때의 나머지는 $${m}$이다.`,
        ],
      };
    },
    check([du, R, dv, S]) {
      const F = E("x^2+ax+b");
      const [u, v] = [root(du), root(dv)];
      const [a, b] = ints(
        [
          minus(put(F, "x", u), n(Number(R))),
          minus(put(F, "x", v), n(Number(S))),
        ],
        ["a", "b"],
      );
      need(a % 2 === 0);
      const m = b - (a * a) / 4;
      return res(
        `$k=${-a / 2}$, 나머지 $${m}$`,
        [n(Number(R) - u * u), n(Number(S) - v * v)],
        [eq("a", a), eq("b", b)],
        [n(m)],
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: 세 나머지의 절댓값이 모두 같다 — 이차식은 같은 값을 세 번 가질 수 없으므로 «둘은 같고 하나는 부호가 반대»인
   * 세 경우로 나누어야 하고, 경우마다 a, b를 따로 구한다. 공개한 심화상 객관식은 일차식인 인수의 후보와 네 인수로
   * 나누기이다. */
  guarded<Three>({
    key: "three-remainders-of-equal-size",
    format: "객관식",
    difficulty: "심화상",
    title: "절댓값이 모두 같은 세 나머지",
    ability: "reasoning",
    plan: "세 나머지가 모두 같을 수 없음을 보이고, 부호가 반대인 하나를 고르는 세 경우마다 a, b를 구한다.",
    why: "«절댓값이 같다»를 세 값의 부호 배치로 바꾸고, 이차식이 같은 값을 세 번 가질 수 없음으로 경우를 줄인 뒤 남은 세 경우를 빠짐없이 풀어야 한다.",
    concepts: [1, 2, 4],
    pre: [VALUE, SYSTEM],
    prompt:
      "다항식 $f(x)=2x^2+ax+b$를 $@$, $@$, $@$로 나누었을 때의 나머지의 절댓값이 모두 같다. 이를 만족시키는 상수 $a$, $b$에 대하여 $f(x)$를 $@$로 나누었을 때의 나머지가 될 수 있는 모든 값의 합은?",
    args: [],
    more: {
      domain:
        "세 나누는 식 x-u, x-v, x-w(u<v<w, 절댓값 5 이하, 하나는 x), 묻는 나누는 식 x-t(t는 절댓값 3 이하, 세 값이 아님)",
      when: "세 경우의 a가 서로 다르지 않거나(u<v<w이면 늘 다르다) 세 경우의 f(t)가 서로 다르지 않으면 뺀다(«될 수 있는 모든 값»을 셀 때 겹친다). 한 경우의 f(t)가 0이어도 뺀다(그 경우를 빠뜨려도 합이 같다).",
      branch: "나머지의 합이 0 이상 / 음수(판단이 같은 한 묶음)",
      load: "보기의 절댓값 80 이하, 보기 사이의 간격 12 이하",
      each: () => {
        const all = spread(
          grid(span(-5, 5), span(-5, 5), span(-5, 5), span(-3, 3)).filter(
            // 늘 x를 나누는 식 하나로 쓴다 — largest-of-three-unequal-remainders는 x를 쓰지 않아 나누는 세 식이 겹치지 않는다
            // (둘째 재검토 2026-12-24 — 204 · 190, 202 · 191).
            ([u, v, w, t]) =>
              u < v && v < w && ![u, v, w].includes(t) && [u, v, w].includes(0),
          ),
          "three-remainders-of-equal-size",
        ) as Three[];
        const inside = new Set(all.map((a) => JSON.stringify(a)));
        return CHOSEN.filter((c) => inside.has(JSON.stringify(c)));
      },
      test(...s) {
        const { cases, sum } = three(s);
        // 세 나누는 식의 간격이 같으면 세 경우 가운데 하나가 공개한 largest-of-three-remainders의 답(나머지가 번갈아
        // ±M)이다. 이차항의 계수 c와 간격 g에서 c·g²이 같으면 평행이동 · 실수배로 같은 식이 되고, 공개한 다섯의 c·g²은
        // 2, 4, 8이므로 계수 2에서는 간격 1, 2가 겹친다(마지막 재검토 195 · 공개 150 — 2x²-4x+1).
        const [u, v, w] = s;
        if (v - u === w - v && (v - u === 1 || v - u === 2))
          return "한 경우의 식이 공개 문항의 답";
        if (new Set(cases.map((c) => c.a)).size !== 3) return "a가 겹침";
        if (new Set(cases.map((c) => c.ft)).size !== 3) return "f(t)가 겹침";
        const wrong = threeWrong(s);
        if (
          [sum, ...wrong.map(([v]) => Number(v))].some((v) => Math.abs(v) > 80)
        )
          return "보기가 큼";
        if (!fine(sum, wrong)) return "보기가 넷이 아니거나 동떨어짐";
        return false;
      },
      count: 4,
      // 평행이동 · x를 -x로 바꾼 짝 · x를 kx로 바꾼 짝은 세 값과 묻는 값의 간격(의 비)이 같다.
      // 묻는 값만 다르고 세 나누는 식의 간격(의 비)이 같거나 뒤집힌 것도 같은 문항이다 — 세 경우의 (a, b)가 a의 부호까지
      // 같아져 한쪽의 오답이 다른 쪽의 정답이 된다(마지막 재검토 192 · 194: x+3, x, x-5와 x+5, x, x-3).
      twin: (u, v, w, t) => [
        least(unit([v - u, w - v, t - u]), unit([w - v, v - u, w - t])),
        `세 자리|${least(unit([v - u, w - v]), unit([w - v, v - u]))}`,
      ],
    },
    make(u, v, w, t) {
      const { cases, sum } = three([u, v, w, t]);
      const at = (x: number) =>
        P.v("a")
          .times(x)
          .plus(2 * x * x)
          .plus(P.v("b")).tex;
      const line = ({ p, q, r, a, b, ft }: (typeof cases)[number]) => {
        const c = 2 * p * p + 2 * r * r + a * (p + r);
        return `$f(${p})=f(${q})=-f(${r})$인 경우: $f(${p})=f(${q})$에서 $${at(p)}=${at(q)}$이므로 $a=${a}$이고, $f(${p})+f(${r})=0$에서 $${c ? `${c}+` : ""}2b=0$이므로 $b=${b}$이다. 이때 $f(${t})=${run([2, a, b], t)}$이다.`;
      };
      return {
        branch: sum >= 0 ? "나머지의 합이 0 이상" : "나머지의 합이 음수",
        slots: [L(u), L(v), L(w), L(t)],
        answer: `$${sum}$`,
        steps: [
          `세 나머지는 $f(${u})$, $f(${v})$, $f(${w})$이다. 세 나머지가 모두 같은 값 $c$이면 이차식 $f(x)-c$가 $${L(u)}$, $${L(v)}$, $${L(w)}$로 모두 나누어떨어져야 하므로 그럴 수 없다. 따라서 두 나머지는 같고, 남은 하나는 그와 부호가 반대이다.`,
          ...cases.map(line),
          `$f(x)$를 $${L(t)}$로 나누었을 때의 나머지는 $f(${t})$이고, 세 경우의 값이 서로 다르므로 구하는 합은 $${cases.map((c, i) => (i ? sgn(c.ft) : `${c.ft}`)).join("")}=${sum}$이다.`,
        ],
        wrong: threeWrong([u, v, w, t]),
      };
    },
    check([du, dv, dw, dt]) {
      const F = E("2x^2+ax+b");
      const [fu, fv, fw] = [du, dv, dw].map((d) => put(F, "x", root(d)));
      const one = (p: typeof fu, q: typeof fu, r: typeof fu) =>
        ints([minus(p, q), plus(p, r)], ["a", "b"]);
      const abs = [one(fu, fv, fw), one(fu, fw, fv), one(fv, fw, fu)];
      need(new Set(abs.map(([a]) => a)).size === 3);
      const t = root(dt);
      const fts = abs.map(([a, b]) => 2 * t * t + a * t + b);
      need(new Set(fts).size === 3);
      // 한 경우의 값이 0이면 그 경우를 빠뜨려도 합이 그대로 정답이다(총괄 2026-12-24 — x+3, x, x-1에서 x+2로 나눈 세 값
      // -8, -3, 0). 검산에 두어 고르기(`guarded`의 audit)와 검증이 함께 거른다. 고르는 차례는 `CHOSEN`이 지킨다.
      need(fts.every((v) => v !== 0));
      return res(
        fts.reduce((s, x) => s + x, 0),
        abs.map(([a, b]) => [eq("a", a), eq("b", b)]).flat(),
      );
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: 최고차항의 계수가 1인 삼차식에서 두 나머지를 지나는 일차식 g를 스스로 만들어 f-g를 인수 둘로 쓰고, 남은
   * 인수 하나를 «나누어떨어진다»는 조건으로 정한다. 공개한 심화상 단답형은 한 칸 옮긴 식과의 관계에 숨은 인수와 두
   * 나머지만으로 되찾는 다항식(계수가 정수)이다. */
  guarded<[number, number, number, number, number, number]>({
    key: "cubic-through-two-remainders-and-a-factor",
    format: "단답형",
    difficulty: "심화하",
    title: "두 나머지를 지나는 일차식으로 되찾는 삼차식",
    ability: "reasoning",
    plan: "두 나머지를 함숫값으로 갖는 일차식 g를 만들어 f(x)-g(x)=(x-u)(x-v)(x-s)로 놓고, 인수 조건으로 s를 정한다.",
    why: "나머지 둘만으로는 미지수가 셋인 삼차식이 정해지지 않으므로, 두 나머지를 지나는 일차식을 빼어 인수 꼴을 스스로 만들고 셋째 조건을 써야 한다.",
    concepts: [2, 4],
    pre: [VALUE, EXPAND, EQUATION],
    prompt:
      "최고차항의 계수가 $1$인 삼차식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$, $@$로 나누었을 때의 나머지는 $@$이고, $f(x)$는 $@$로 나누어떨어진다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "두 나누는 식 x-u, x-v(u<v), 인수 x-w, 묻는 값 t(u, v, w, t는 절댓값 1~3인 서로 다른 수), 두 나머지를 지나는 일차식 mx+c₀(m은 절댓값 1~3, c₀는 절댓값 6 이하)",
      when: "남은 인수가 0이 되는 값 s가 정수가 아니면 뺀다. 나머지가 0이면 인수가 되어 뺀다.",
      branch: "남은 인수가 0이 되는 값이 0 이상 / 음수(판단이 같은 한 묶음)",
      load: "답의 절댓값 80 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(3),
            span(-6, 6),
          ).filter(([u, v, w, t]) => u < v && new Set([u, v, w, t]).size === 4),
          "cubic-through-two-remainders-and-a-factor",
        ) as [number, number, number, number, number, number][],
      test(u, v, w, t, m, c0) {
        const g = (x: number) => m * x + c0;
        if (!g(u) || !g(v) || !g(w)) return "나머지가 0이거나 s=w";
        const s = w + g(w) / ((w - u) * (w - v));
        if (!Number.isInteger(s) || !s) return "s가 정수가 아니거나 0";
        const ans = (t - u) * (t - v) * (t - s) + g(t);
        if (!ans || Math.abs(ans) > 80) return "답이 0이거나 큼";
        return false;
      },
      count: 4,
      // 평행이동한 짝은 u에서 잰 자리로, -f(-x)는 자리와 나머지의 부호를 바꾼 것으로 한 열쇠에 모은다.
      twin: (u, v, w, t, m, c0) => {
        const [A, B] = [m * u + c0, m * v + c0];
        return least(
          `${v - u}|${A}|${B}|${w - u}|${t - u}`,
          `${v - u}|${-B}|${-A}|${v - w}|${v - t}`,
        );
      },
    },
    make(u, v, w, t, m, c0) {
      const g = (x: number) => m * x + c0;
      const [A, B] = [g(u), g(v)];
      const pq = (w - u) * (w - v);
      const s = w + g(w) / pq;
      const ans = (t - u) * (t - v) * (t - s) + g(t);
      const G = C(m, c0).tex;
      return {
        branch:
          s >= 0
            ? "남은 인수가 0이 되는 값이 0 이상"
            : "남은 인수가 0이 되는 값이 음수",
        slots: [L(u), A, L(v), B, L(w), L(t)],
        answer: `$${ans}$`,
        steps: [
          `$f(${u})=${A}$, $f(${v})=${B}$이다. 일차식 $g(x)=${G}$는 $g(${u})=${A}$, $g(${v})=${B}$를 만족시킨다.`,
          `$f(x)-g(x)$는 최고차항의 계수가 $1$인 삼차식이고 $x=${u}$, $x=${v}$일 때 $0$이므로 $f(x)-g(x)=(${L(u)})(${L(v)})(x-s)$로 놓을 수 있다.`,
          `$f(${w})=0$이므로 $(${w}-${wrap(u)})(${w}-${wrap(v)})(${w}-s)+g(${w})=0$, 곧 $${lead(pq)}(${w}-s)${sgn(g(w))}=0$에서 $s=${s}$이다.`,
          `따라서 $f(x)=${factors([u, v, s])}+${G.startsWith("-") ? `(${G})` : G}$이다.`,
          `구하는 나머지는 $f(${t})=${times3(t - u, t - v, t - s)}${sgn(g(t))}=${ans}$이다.`,
        ],
      };
    },
    check([du, A, dv, B, dw, dt]) {
      const F = E("x^3+ax^2+bx+c");
      const [a, b, c] = ints(
        [
          minus(put(F, "x", root(du)), n(Number(A))),
          minus(put(F, "x", root(dv)), n(Number(B))),
          put(F, "x", root(dw)),
        ],
        ["a", "b", "c"],
      );
      return res(at(put(put(put(F, "a", a), "b", b), "c", c), "x", root(dt)));
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: (x-a)f(x)=(x-b)g(x)와 f(x)+g(x)가 주어진 두 다항식 — x=a, x=b를 넣어 서로의 인수를 찾고, 공통인 몫 P(x)를
   * f+g에서 나누어 얻는다. 공개한 심화상 서술형은 두 나머지가 정하는 모든 나머지의 홀짝과 세 나머지의 절댓값을 가장
   * 작게 하는 이차식이다.
   * 총괄 2026-12-24 재검토: 묻는 값 t를 두 등식에 바로 넣으면 f(t), g(t)의 연립방정식이 되어 풀린다(197~200). 그래서
   * t를 a와 b의 가운데로 둔다 — 그때 바로 넣으면 f(t)+g(t)=0만 남아 f(t)가 정해지지 않는다(`test`가 확인한다).
   * 둘째 재검토(2026-12-24 — 206~209): g(x)=(f+g)-f(x)를 첫 등식에 넣으면 (2x-a-b)f(x)=(x-b)(f+g)가 되어 f(x)가 바로
   * 나온다. 이 길은 수로 막을 수 없다(두 등식이 f, g에 대해 일차라 늘 없앨 수 있다). 조건 해석이나 경우 나누기가 둘이
   * 되지 않으므로 심화상에서 응용으로 옮기고, 그 풀이를 모든 기준의 허용 풀이에 넣었다. */
  guarded<[number, number, number, number, number]>({
    key: "two-polynomials-sharing-factors",
    format: "서술형",
    difficulty: "응용",
    title: "서로의 인수를 품은 두 다항식",
    ability: "reasoning",
    plan: "항등식에 $x=a$, $x=b$를 넣어 $g(a)=0$, $f(b)=0$을 얻고, $f(x)=(x-b)P(x)$, $g(x)=(x-a)P(x)$로 놓아 $f(x)+g(x)$에서 $P(x)$를 구한다.",
    why: "묻는 값을 두 등식에 바로 넣으면 함숫값이 정해지지 않으므로, 한 항등식에서 두 다항식의 인수를 각각 찾고 두 식이 같은 몫 $P(x)$를 가짐을 보인 뒤 다른 조건으로 $P$를 정해야 한다.",
    concepts: [2, 4],
    pre: [PUT, EXPAND, "m3-02-02-c3"],
    prompt:
      "두 다항식 $f(x)$, $g(x)$가 모든 실수 $x$에 대하여 $(@)f(x)=(@)g(x)$, $f(x)+g(x)=@$를 만족시킨다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "곱한 두 식 x-a, x-b(a, b는 절댓값 3 이하인 서로 다른 수, a+b는 짝수), 공통인 몫 P(x)=mx+n(m은 절댓값 1~2, n은 절댓값 4 이하), 나누는 식 x-t(t=(a+b)/2)",
      when: "P(t)=0이면 답이 0이 되어 뺀다. t가 a와 b의 가운데가 아니면 t를 두 등식에 바로 넣어 답이 나오므로 뺀다.",
      branch: "구하는 나머지가 양수 / 음수(판단이 같은 한 묶음)",
      load: "f+g의 계수와 답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            [-2, -1, 1, 2],
            span(-4, 4),
            span(-2, 2),
          ).filter(([a, b, , , t]) => a !== b && 2 * t === a + b),
          "two-polynomials-sharing-factors",
        ) as [number, number, number, number, number][],
      test(a, b, m, nn, t) {
        const P = (x: number) => m * x + nn;
        const ans = (t - b) * P(t);
        if (!ans || Math.abs(ans) > 40) return "답이 0이거나 큼";
        // 바로 넣은 풀이: (t-a)F=(t-b)G, F+G=H(t)의 계수 행렬식이 (t-a)+(t-b)=2t-a-b이다. 0이 아니면 그 풀이로 끝난다.
        if (t - a + (t - b) !== 0)
          return "묻는 값을 두 등식에 바로 넣어 답이 나옴";
        const H = C(2, -a - b).times(C(m, nn));
        if (coefs(H).some((x) => Math.abs(x) > 40)) return "f+g의 계수가 큼";
        return false;
      },
      count: 4,
      // f, g, P를 b만큼 옮긴 짝과 x를 -x로 바꾼 짝, 상수배한 짝을 한 열쇠로.
      twin: (a, b, m, nn, t) =>
        least(
          `${a - b}|${unit([m, m * b + nn])}|${t - b}`,
          `${b - a}|${unit([-m, m * b + nn])}|${b - t}`,
        ),
    },
    make(a, b, m, nn, t) {
      const P = C(m, nn);
      const D = C(2, -a - b);
      const H = D.times(P);
      const pt = m * t + nn;
      const ans = (t - b) * pt;
      return {
        branch: ans > 0 ? "구하는 나머지가 양수" : "구하는 나머지가 음수",
        slots: [L(a), L(b), H.tex, L(t)],
        answer: `$${ans}$`,
        steps: [
          `두 등식에 $x=${t}$를 바로 대입하면 $${lead(t - a)}f(${t})=${lead(t - b)}g(${t})$, $f(${t})+g(${t})=0$이 되어 $f(${t})$가 정해지지 않는다. 그래서 먼저 $f(x)$를 구한다.`,
          [
            `등식에 $x=${a}$를 대입하면 $0=(${a}-${wrap(b)})g(${a})$이므로 $g(${a})=0$이고, $x=${b}$를 대입하면 $(${b}-${wrap(a)})f(${b})=0$이므로 $f(${b})=0$이다.`,
            `한 값만 대입하여 $g(${a})=0$과 $f(${b})=0$ 가운데 하나만 얻었다.`,
            `$g(x)=${H.tex}-f(x)$를 첫 등식에 넣어 $g(x)$를 없애면 $(${D.tex})f(x)=(${L(b)})(${H.tex})$이므로, 이 식으로 다음 단계를 이어도 된다. 또 $${L(a)}$와 $${L(b)}$는 공통인 인수가 없으므로 $f(x)$는 $${L(b)}$를, $g(x)$는 $${L(a)}$를 인수로 가진다고 해도 된다.`,
            `$x=${a}$를 대입하여 $f(${a})=0$으로 보았다.`,
          ],
          [
            `따라서 $f(x)=(${L(b)})P(x)$로 놓으면 $(${L(a)})(${L(b)})P(x)=(${L(b)})g(x)$이므로 $g(x)=(${L(a)})P(x)$이고, $f(x)+g(x)=(${D.tex})P(x)$이다. $${H.tex}$를 $${D.tex}$로 나누면 $P(x)=${P.tex}$이다.`,
            `$f(x)=(${L(b)})P(x)$로 놓았으나 $g(x)$를 $P(x)$로 나타내지 못하였다.`,
            `$(${D.tex})f(x)=(${L(b)})(${H.tex})$의 양변을 $${D.tex}$로 나누면 $${H.tex}$를 $${D.tex}$로 나눈 몫이 $${P.tex}$이므로 $f(x)=(${L(b)})(${P.tex})$를 바로 구해도 된다. $f(x)=(${L(b)})(px+q)$, $g(x)=(${L(a)})(px+q)$로 놓고 $f(x)+g(x)$와 계수를 견주어 $P(x)=${P.tex}$를 구해도 된다.`,
            `$f(x)=(${L(a)})P(x)$, $g(x)=(${L(b)})P(x)$로 인수를 바꾸어 놓았다.`,
          ],
          [
            `따라서 $f(x)=(${L(b)})(${P.tex})$이므로 $f(x)$를 $${L(t)}$로 나누었을 때의 나머지는 $f(${t})=${t - b}\\times ${wrap(pt)}=${ans}$이다.`,
            `$P(x)=${P.tex}$를 구하였으나 $f(${t})$를 구하지 않았다.`,
            `$f(x)=(${L(b)})(${P.tex})$를 전개한 $${C(1, -b).times(P).tex}$에 $x=${t}$를 대입하여 구해도 되고, $g(x)$를 없애 바로 구한 $f(x)$에 $x=${t}$를 대입해도 된다.`,
            `나머지를 $g(${t})=${(t - a) * pt}$로 구하였다.`,
          ],
          `구하는 나머지는 $${ans}$이다.`,
        ],
      };
    },
    check([la, lb, h, lt]) {
      const a = root(la);
      const b = root(lb);
      const [P, r] = divide(E(h), E(`2x-(${a + b})`));
      need(isNil(r));
      const f = put(E(`(${lb})(p)`), "p", P);
      const t = root(lt);
      need(2 * t === a + b);
      const ans = at(f, "x", t);
      return res(
        ans,
        [eq(`g(${a})`, 0), eq(`f(${b})`, 0)],
        [eq("P(x)", P)],
        [n(ans)],
      );
    },
  }),

  /* ── 심화상 · 서술형 (총괄 2026-12-24 재검토 — 늘린 largest-of-three-remainders 를 대신한다) ──
   * 새로운 것: 세 값의 간격이 다르다 — a, b를 함께 없애는 결합의 계수를 간격으로 스스로 찾아야 한다(f(u)-2f(c)+f(w)는
   * 문자가 남는다). 범위는 그 계수를 곱해 더하여 얻고, 등호가 되는 f(x)를 정한 뒤 셋째 나머지까지 확인한다. 공개한 판은
   * 간격이 같아 결합이 늘 1, -2, 1이고, 늘린 판은 공개한 문항을 평행이동하거나 상수배한 것뿐이었다(총괄 2026-12-24). */
  guarded<Gap>({
    key: "largest-of-three-unequal-remainders",
    format: "서술형",
    difficulty: "심화상",
    title: "간격이 다른 세 나머지의 절댓값을 가장 작게 하는 이차식",
    ability: "reasoning",
    plan: "세 나머지에서 $a$, $b$를 함께 없애는 결합의 계수를 간격으로 정해 범위를 구하고, 등호가 되는 이차식을 만들어 셋째 나머지를 확인한다.",
    why: "간격이 다르면 가운데 나머지를 두 번 빼는 결합으로는 문자가 남으므로, 계수를 스스로 정해 문자를 없애고 등호가 실제로 됨까지 보여야 한다.",
    concepts: [1, 4],
    pre: ["m2-02-02-c1", PUT, EXPAND],
    prompt:
      "$x^2$의 계수가 $@$인 이차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지의 절댓값이 모두 $M$ 이하이다. $M$의 최솟값과 그때의 $f(x)$를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "x²의 계수 k는 1~3, 세 값 u<c<w(절댓값 5 이하, 0이 아님), 두 간격 p=c-u, q=w-c는 1~4이고 서로 다름",
      when: "kpq가 홀수이면 M이 정수가 아니어서 뺀다. 세 값에 0이 있으면(나누는 식 x) 뺀다. 기준 1의 흔한 오류가 끝까지 이어지지 않으면 뺀다.",
      branch: "왼쪽 간격이 좁음 / 넓음(판단이 같은 한 묶음)",
      load: "M 18 이하, f의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid([1, 2, 3], span(-5, 4), span(1, 4), span(1, 4)).filter(
            ([k, u, p, q]) =>
              p !== q && u + p + q <= 5 && (k * p * q) % 2 === 0,
          ),
          "largest-of-three-unequal-remainders",
        ) as Gap[],
      test(k, u, p, q) {
        const M = (k * p * q) / 2;
        if (M > 18) return "M이 큼";
        const w = u + p + q;
        if (coefs(gapF(k, u, w, M)).some((x) => Math.abs(x) > 40))
          return "계수가 큼";
        // 둘째 재검토(2026-12-24 — 204 · 190, 202 · 191): 세 나머지의 절댓값이 같은 유형(three-remainders-of-equal-size)과
        // 나누는 세 식이 같아 한쪽 해설이 다른 쪽의 답을 주었다. 그 유형은 늘 x를 나누는 식으로 쓰므로 여기서는 x를 쓰지 않는다.
        if ([u, u + p, w].includes(0)) return "나누는 식에 x가 있음";
        if (!gapSlip(k, u, p, q)) return "끝까지 이어지는 오류가 없음";
        return false;
      },
      count: 4,
      // 평행이동 · x를 -x로 바꾼 짝 · x를 λx로 바꾼 짝 · k를 바꾼 짝은 두 간격의 비가 같다.
      twin: (_k, _u, p, q) => unit(sorted([p, q])),
    },
    make(k, u, p, q) {
      const c = u + p;
      const w = c + q;
      const M = (k * p * q) / 2;
      const F = gapF(k, u, w, M);
      const at = (x: number) =>
        P.v("a")
          .times(x)
          .plus(k * x * x)
          .plus(P.v("b")).tex;
      // 결합의 계수는 두 간격의 최대공약수로 나누어 쓴다(2, -6, 4 대신 1, -3, 2).
      const g = gcd(p, q);
      const [wq, wp, ws] = [q / g, p / g, (p + q) / g];
      const gap = (k * p * q * (p + q)) / g;
      const weighted = `${lead(wq)}f(${u})-${ws}f(${c})+${lead(wp)}f(${w})`;
      return {
        branch: p < q ? "왼쪽 간격이 좁음" : "왼쪽 간격이 넓음",
        slots: [k, L(u), L(c), L(w)],
        answer: `$M=${M}$, $f(x)=${F.tex}$`,
        steps: [
          `$f(x)=${lead(k)}x^2+ax+b$로 놓으면 세 나머지는 $f(${u})=${at(u)}$, $f(${c})=${at(c)}$, $f(${w})=${at(w)}$이다.`,
          [
            `$a$와 $b$를 함께 없애도록 계수를 정하면 $${weighted}=${gap}$이다.`,
            `세 나머지를 $a$, $b$의 식으로 나타내었으나 $a$와 $b$를 함께 없애는 결합을 찾지 못하였다.`,
            `$f(x)=${lead(k)}${c ? `(${L(c)})` : "x"}^2+m${c ? `(${L(c)})` : "x"}+n$으로 놓으면 $f(${u})=${k * p * p}-${lead(p)}m+n$, $f(${c})=n$, $f(${w})=${k * q * q}+${lead(q)}m+n$이므로 $m$, $n$을 없애어 $${weighted}=${gap}$를 얻어도 된다.`,
            // 둘째 재검토(2026-12-24 — 202~205): «a가 남았다»에서 멈추면 틀린 최종 답이 나오지 않는다. 끝까지 이어지는
            // 오류로 바꾸고 그때 나오는 M을 적는다.
            gapSlip(k, u, p, q)!.text,
          ],
          [
            `$f(${u})\\leq M$, $f(${w})\\leq M$이고 $f(${c})\\geq -M$이므로 $${gap}\\leq ${lead(wq)}M+${ws}M+${lead(wp)}M=${2 * ws}M$이다. 따라서 $M\\geq ${M}$이다.`,
            `세 나머지의 범위를 부등식으로 나타내었으나 결합의 계수를 곱해 더하지 못하였다.`,
            `세 나머지의 절댓값이 모두 $${M}$보다 작다고 하면 $${weighted}$가 $${gap}$보다 작아져 모순임을 보여도 된다.`,
            `$-${ws}f(${c})$의 가장 큰 값을 $${ws}M$이 아니라 $M$으로 보았다.`,
          ],
          [
            `$M=${M}$이려면 $f(${u})=${M}$, $f(${w})=${M}$, $f(${c})=${-M}$이어야 한다. $f(x)-${M}$은 $${L(u)}$와 $${L(w)}$를 인수로 가지므로 $f(x)=${lead(k)}${factors([u, w])}+${M}=${F.tex}$이고, 이때 $f(${c})=${run(coefs(F), c)}$이므로 셋째 조건도 만족시킨다.`,
            `$f(x)=${F.tex}$를 구하였으나 $f(${c})=${-M}$임을 확인하지 않았다.`,
            `$f(${u})=${M}$, $f(${w})=${M}$을 연립하여 $a$, $b$를 구한 뒤 $f(${c})=${-M}$임을 확인해도 된다.`,
            k === 1
              ? `$f(${u})=f(${w})=${-M}$, $f(${c})=${M}$으로 부호를 바꾸어 놓았다.`
              : `$f(x)-${M}$을 인수로 쓸 때 이차항의 계수 $${k}$${eulOf(k)} 빠뜨려 $f(x)=${factors([u, w])}+${M}$으로 놓았다.`,
          ],
          `따라서 $M$의 최솟값은 $${M}$이고, 그때 $f(x)=${F.tex}$이다.`,
        ],
      };
    },
    check([kk, lu, lc, lw]) {
      const k = int(kk);
      const [u, c, w] = [lu, lc, lw].map(root);
      const [p, q] = [c - u, w - c];
      need(p > 0 && q > 0 && p !== q);
      const d = gcd(p, q);
      const g = plus(scale(E("x^2"), k), E("ax+b"));
      const gap = int(
        plus(
          plus(
            scale(put(g, "x", u), q / d),
            scale(put(g, "x", c), -(p + q) / d),
          ),
          scale(put(g, "x", w), p / d),
        ),
      );
      need(gap % ((2 * (p + q)) / d) === 0);
      const M = gap / ((2 * (p + q)) / d);
      const [y, z] = ints(
        [minus(put(g, "x", u), n(M)), minus(put(g, "x", w), n(M))],
        ["a", "b"],
      );
      need(k * c * c + y * c + z === -M);
      return res(
        `$M=${M}$, $f(x)=${C(k, y, z).tex}$`,
        [n(gap)],
        [n(M)],
        [eq(`f(${c})`, -M)],
      );
    },
  }),

  /* ── 응용 · 단답형 (새 유형 찾기 2026-12-24) ──
   * 새로운 것: 수의 나눗셈을 다항식의 나눗셈으로 옮긴다 — 밑을 x로 놓아 나누는 수가 x+1이 되게 하고, 다항식의 나머지
   * f(-1)을 구한 뒤 «몫의 계수가 정수»를 써서 수의 식 m×Q(x₀)+R로 돌아오고, R이 0 이상 m 미만이 아니면 고쳐 쓴다.
   * 공개한 remainder-with-large-exponents는 다항식을 x+1로 나눈 나머지만 묻고 수로 돌아오지 않는다. 앞 차시(HC10106)의
   * «식을 고쳐 쓰고 구하는 큰 수의 값»은 나머지가 아니라 값을 구한다. 갈래는 R을 그대로 쓰는가 · 음수라 m을 더하는가 ·
   * m 이상이라 빼는가이다. 밑은 늘 m-1이다(m+1이면 지수가 답에 닿지 않아 변조 시험이 막는다). */
  guarded<Big>({
    key: "remainder-of-a-large-number",
    format: "단답형",
    difficulty: "응용",
    title: "다항식의 나머지로 구하는 큰 수의 나머지",
    ability: "problem_solving",
    plan: "밑을 $x$로 놓아 나누는 수를 $x+1$로 보고, 다항식의 나머지 $f(-1)$을 수의 나머지로 고쳐 쓴다.",
    why: "수의 나눗셈을 다항식의 나눗셈으로 옮기고, 몫의 계수가 정수임을 써서 수로 돌아온 뒤 나머지가 $0$ 이상 나누는 수 미만이 되게 고쳐야 한다.",
    concepts: [1],
    pre: [VALUE, "m1-01-01-c5"],
    prompt: "$@$의 값을 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "나누는 수 m은 7 · 9 · 11 · 12 · 15 · 19 · 21 · 25(조사 «로»), 밑은 m-1, 지수 n은 10 · 15 · 20 · 21, 계수 c는 절댓값 2~4, 지수 k는 3 · 5 · 8, 상수 d는 1~15",
      when: "다항식의 나머지 R이 0이면(답이 0) 빼고, R이 -m 미만이거나 2m 이상이면(한 번 고쳐 쓰기로 끝나지 않음) 뺀다.",
      branch:
        "나머지를 그대로 씀 / 나머지가 음수라 나누는 수를 더함 / 나머지가 나누는 수 이상이라 뺌",
      load: "수의 자릿수는 40 이하",
      each: () =>
        spread(
          grid(
            [7, 9, 11, 12, 15, 19, 21, 25],
            [10, 15, 20, 21],
            [-4, -3, -2, 2, 3, 4],
            [3, 5, 8],
            [1, 2, 4, 6, 9, 12, 15],
          ),
          "remainder-of-a-large-number",
        ) as Big[],
      test(...g) {
        const [m] = g;
        const R = bigR(g);
        if (R === 0 || R === m) return "나머지가 0";
        if (R < -m || R >= 2 * m) return "한 번 고쳐 쓰기로 끝나지 않음";
        return false;
      },
      count: 5,
      // 나누는 수가 같으면 계수 · 지수 · 상수만 다른 같은 문항으로 본다.
      twin: (m) => `${m}`,
    },
    make(...g) {
      const [m, n, c, k, d] = g;
      const b = m - 1;
      const R = bigR(g);
      const [t1, t2] = [(-1) ** n, c * (-1) ** k];
      const F = `x^${ex(n)}${c > 0 ? "+" : "-"}${Math.abs(c)}x^${k}+${d}`;
      return {
        branch: restBranch(m, R),
        slots: [
          `${b}^${ex(n)}${c > 0 ? "+" : "-"}${Math.abs(c)}\\times ${b}^${k}+${d}`,
          m,
        ],
        answer: `$${modOf(BigInt(R), BigInt(m))}$`,
        steps: [
          `$x=${b}$${roOf(b)} 놓으면 주어진 수는 $f(x)=${F}$에 $x=${b}$${eulOf(b)} 넣은 값이고, 나누는 수 $${m}$${iOf(m) === "이" ? "은" : "는"} $x+1$에 $x=${b}$${eulOf(b)} 넣은 값이다.`,
          `$f(x)$를 $x+1$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하면 $R=f(-1)$이다. $f(-1)=(-1)^${ex(n)}${c > 0 ? "+" : "-"}${Math.abs(c)}\\times(-1)^${k}+${d}=${t1}${sgn(t2)}+${d}=${R}$이다.`,
          `$f(x)$의 계수가 모두 정수이고 $x$의 계수가 $1$인 일차식 $x+1$로 나누므로 몫 $Q(x)$의 계수도 모두 정수이다. $f(x)=(x+1)Q(x)${sgn(R)}$에 $x=${b}$${eulOf(b)} 넣으면 주어진 수는 $${m}\\times Q(${b})${sgn(R)}$이고, $Q(${b})$는 정수이다.`,
          ...numberRest(m, b, R),
        ],
      };
    },
    check([N, M]) {
      const g =
        /^(\d+)\^\{?(\d+)\}?([+-])(\d+)\\times (\d+)\^\{?(\d+)\}?([+-])(\d+)$/.exec(
          N,
        );
      need(g !== null, "수의 꼴을 읽지 못했습니다.");
      const [b1, n, s1, c, b2, k, s2, d] = g!.slice(1);
      const big = (v: string) => BigInt(v);
      const value =
        big(b1) ** big(n) +
        big(s1 === "+" ? "1" : "-1") * big(c) * big(b2) ** big(k) +
        big(s2 === "+" ? "1" : "-1") * big(d);
      const m = Number(M);
      const facts =
        Number(b1) === m - 1 && Number(b2) === m - 1
          ? [
              eq(
                "f(-1)",
                (-1) ** Number(n) +
                  (s1 === "+" ? 1 : -1) * Number(c) * (-1) ** Number(k) +
                  (s2 === "+" ? 1 : -1) * Number(d),
              ),
            ]
          : [];
      return res(modOf(value, BigInt(m)), ...facts);
    },
  }),

  /* ── 심화하 · 단답형 (새 유형 찾기 2026-12-24) ──
   * 새로운 것: 밑이 나누는 수에 가깝지 않다 — 지수를 묶어 s^e = s^r×(s^j)^n으로 고쳐 써서 s^j가 나누는 수보다 1 크거나
   * 작은 꼴을 먼저 찾아야 한다. 그다음은 remainder-of-a-large-number처럼 x = s^j로 놓은 다항식의 나머지를 수로 고쳐
   * 쓴다. 나누는 수가 s^j-1이면 x-1로, s^j+1이면 x+1로 나누어 지수의 홀짝이 부호를 정한다 — 갈래는 셋이다. */
  guarded<Pow>({
    key: "remainder-after-regrouping-a-power",
    format: "단답형",
    difficulty: "심화하",
    title: "지수를 묶어 구하는 거듭제곱의 나머지",
    ability: "reasoning",
    plan: "지수를 묶어 나누는 수보다 $1$ 크거나 작은 거듭제곱을 만들고, 그 거듭제곱을 $x$로 놓아 다항식의 나머지로 구한다.",
    why: "밑을 그대로 $x$로 놓으면 나누는 수가 $x$의 일차식이 되지 않으므로, 먼저 지수를 나누어 나누는 수에 가까운 거듭제곱을 찾아야 한다.",
    concepts: [1],
    pre: [VALUE, "m1-01-01-c5"],
    prompt: "$@$의 값을 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "나누는 수 s^j±1은 열둘(5 · 7 · 9 · 15 · 17 · 31 · 8 · 28 · 24 · 35 · 37 · 48 — 조사 «로»), 묶은 지수 n은 5~12, 남는 지수 r은 1~j-1, 상수 d는 ±1~12",
      // 재검토(2026-12-24): 다섯 문항 모두 다항식의 나머지가 처음부터 0 이상 나누는 수 미만이어서 «나머지를 범위에 맞게
      // 고치는» 판단이 한 번도 쓰이지 않았고, 둘은 지수가 나누어떨어져 남는 거듭제곱도 없었다. 둘 다 반드시 쓰게 한다.
      when: "남는 지수 r이 0이면(지수가 나누어떨어짐) 뺀다. 다항식의 나머지 R이 0 이상 나누는 수 미만이면(고쳐 쓸 일이 없음) 뺀다. 한 번 고쳐 쓰기로 끝나지 않거나 답이 0이면 뺀다. 지수가 40을 넘으면 뺀다.",
      branch:
        "나누는 수가 거듭제곱보다 1 작음 / 1 큼 · 묶은 지수가 짝수 / 1 큼 · 묶은 지수가 홀수",
      load: "지수 40 이하",
      each: () =>
        spread(
          POWS.flatMap(([s, j, sg]) =>
            grid(span(5, 12), span(1, j - 1), nonzero(12)).map(
              ([nn, r, d]): Pow => [s, j, sg, nn, r, d],
            ),
          ),
          "remainder-after-regrouping-a-power",
        ) as Pow[],
      test(...w) {
        const [s, j, sg, nn, r] = w;
        const m = s ** j + sg;
        const R = powR(w);
        if (j * nn + r > 40) return "지수가 큼";
        if (R >= 0 && R < m) return "나머지를 고쳐 쓸 일이 없음";
        if (R === 0 || R < -m || R >= 2 * m)
          return "한 번 고쳐 쓰기로 끝나지 않음";
        if (modOf(BigInt(R), BigInt(m)) === 0) return "나머지가 0";
        return false;
      },
      count: 5,
      // 나누는 수가 같으면 지수 · 상수만 다른 같은 문항으로 본다.
      twin: (s, j, sg) => `${s}|${j}|${sg}`,
    },
    make(...w) {
      const [s, j, sg, nn, r, d] = w;
      const x0 = s ** j;
      const m = x0 + sg;
      const e = j * nn + r;
      const R = powR(w);
      const head = s ** r;
      const z = sg > 0 ? -1 : 1;
      const F = `${lead(head)}x^${ex(nn)}${sgn(d)}`;
      const D = sg > 0 ? "x+1" : "x-1";
      const regroup =
        r === 0
          ? `$${s}^${ex(e)}=(${s}^${j})^${ex(nn)}=${x0}^${ex(nn)}$`
          : r === 1
            ? `$${s}^${ex(e)}=${s}\\times(${s}^${j})^${ex(nn)}=${s}\\times ${x0}^${ex(nn)}$`
            : `$${s}^${ex(e)}=${s}^${r}\\times(${s}^${j})^${ex(nn)}=${head}\\times ${x0}^${ex(nn)}$`;
      const fv =
        sg > 0
          ? `${lead(head)}${head === 1 ? "" : "\\times "}(-1)^${ex(nn)}${sgn(d)}`
          : `${head}${sgn(d)}`;
      return {
        branch:
          sg < 0
            ? "나누는 수가 거듭제곱보다 1 작음"
            : nn % 2
              ? "1 큼 · 묶은 지수가 홀수"
              : "1 큼 · 묶은 지수가 짝수",
        slots: [`${s}^${ex(e)}${sgn(d)}`, m],
        answer: `$${modOf(BigInt(R), BigInt(m))}$`,
        steps: [
          `나누는 수 $${m}$${iOf(m) === "이" ? "은" : "는"} $${s}^${j}=${x0}$보다 $1$ ${sg > 0 ? "크다" : "작다"}. 지수를 묶으면 ${regroup}이다.`,
          `$x=${x0}$${roOf(x0)} 놓으면 주어진 수는 $f(x)=${F}$에 $x=${x0}$${eulOf(x0)} 넣은 값이고, 나누는 수는 $${D}$에 $x=${x0}$${eulOf(x0)} 넣은 값이다.`,
          `$f(x)$를 $${D}$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하면 $R=f(${z})$이다. $f(${z})=${fv}=${R}$이다.`,
          `$f(x)$의 계수가 모두 정수이고 $x$의 계수가 $1$인 일차식 $${D}$로 나누므로 몫 $Q(x)$의 계수도 모두 정수이다. $f(x)=(${D})Q(x)${sgn(R)}$에 $x=${x0}$${eulOf(x0)} 넣으면 주어진 수는 $${m}\\times Q(${x0})${sgn(R)}$이고, $Q(${x0})$는 정수이다.`,
          ...numberRest(m, x0, R),
        ],
      };
    },
    check([N, M]) {
      const g = /^(\d+)\^\{?(\d+)\}?([+-])(\d+)$/.exec(N);
      need(g !== null, "수의 꼴을 읽지 못했습니다.");
      const [s, e, sign, d] = g!
        .slice(1)
        .map((v, i) => (i === 2 ? v : Number(v))) as [
        number,
        number,
        string,
        number,
      ];
      const m = Number(M);
      const value = BigInt(s) ** BigInt(e) + BigInt(sign === "+" ? d : -d);
      // 나누는 수보다 1 크거나 작은 s의 거듭제곱을 따로 찾아 다항식의 나머지를 사실로 둔다.
      const j = span(1, 8).find((t) => Math.abs(s ** t - m) === 1);
      const facts: Fact[] = [];
      if (j) {
        const sg = m - s ** j;
        const [nn, r] = [Math.floor(e / j), e % j];
        const R = s ** r * (sg > 0 ? (-1) ** nn : 1) + (sign === "+" ? d : -d);
        facts.push(eq(`f(${sg > 0 ? -1 : 1})`, R));
      }
      return res(modOf(value, BigInt(m)), ...facts);
    },
  }),
];
