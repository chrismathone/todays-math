/**
 * HC10110 나머지와 인수정리(2) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둘 둔다. `args`는 비우고 `more`로 조건을 고른다. 각
 * 구조의 머리 주석에 «무엇이 새로운가»와 가까운 공개 유형을 적는다. 앞 차시 검토에서 배운 것을 처음부터 지킨다:
 * 부분 점수는 «덜 된 상태», 흔한 오류는 정답에 이르지 않는 값, 대안은 정답에 이르는 다른 길, 오답 설명은 그
 * 보기의 값을 계산한 까닭이다.
 *
 * 열쇠: 유형 안(`twin`)은 답에 쓰이는 값만으로 짓고 평행이동과 x를 -x로 바꾼 것을 지운다. 차시 전체의 «같은 수»
 * (`same`)는 «근과 그 근에서의 함숫값»(`points`)으로 지어, 같은 다항식의 자료로 다른 값을 묻는 문항과 조건과 답을
 * 맞바꾼 문항을 막는다.
 *
 * 도구: 조립제법은 HC10106(다항식의 나눗셈(2) — `p06.ts`)에서 배우므로 이 차시의 풀이 · 대안에 쓴다. 인수정리로
 * 하는 인수분해(HC10113) · 세제곱의 합과 차의 인수분해(HC10111) · 미분은 쓰지 않는다.
 */
import {
  E,
  at,
  coef,
  divide,
  eq,
  int,
  ints,
  isNil,
  need,
  plus,
  poly,
  put,
  range,
  res,
  root,
  same,
  times,
  zeros,
} from "../check";
import { P, lin, sgn, wrap } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { tail } from "./kit";
import { C, L, V, X, chain, expand, run, value } from "./linear";
import {
  distinct,
  evalAt,
  least,
  line,
  points,
  quad,
  shape,
  texOf,
  turn,
  zerosKey,
} from "./x10kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const SYSTEM = "m2-03-01-c5";
const FACTOR = "m3-02-02-c2";

/** ra+b 꼴의 글 */
const ab = (r: number) => V("a").times(r).plus(V("b")).tex;
/** 식에서 수 k를 뺀 식 */
const less = (a: ReturnType<typeof E>, k: number) => plus(a, E(`${-k}`));
/**
 * 풀이 갈래의 이름: 어떤 값의 부호. 공용 kit.ts의 `sign`은 «계수이 음수»처럼 조사를 맞추지 않아(독립 검토 (라)),
 * 이 차시에서는 받침을 보고 «이/가»를 고른다(공용 틀은 고치지 않는다).
 */
function sign(v: number, name: string): string {
  const last = name.charCodeAt(name.length - 1);
  const batchim =
    last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return `${name}${batchim ? "이" : "가"} ${v > 0 ? "양수" : "음수"}`;
}
/** 식 글 t를 빼는 글: 항이 하나면 괄호 없이(«-(2x)» 대신 «-2x», 독립 검토 (다) 2.3: 269) */
const minus = (t: string) =>
  /[+-]/.test(t.slice(1))
    ? `-(${t})`
    : t.startsWith("-")
      ? `+${t.slice(1)}`
      : `-${t}`;
/** 오답 목록에서 정답 · 서로 겹치는 것을 걷는다(글로 견준다). */
function clean(
  answer: string,
  list: readonly (readonly [string | undefined, string])[],
): Wrong[] {
  const seen = new Set([answer]);
  const out: Wrong[] = [];
  for (const [w, why] of list) {
    if (w === undefined || seen.has(w)) continue;
    seen.add(w);
    out.push([w, why]);
  }
  return out;
}
const csTex = (cs: readonly number[] | undefined) =>
  cs ? texOf(cs) : undefined;

/** 두 일차식으로 나눈 나머지에서 이차식으로 나눈 나머지 · 그 오답 */
function twoValues(r: number, u: number, s: number, v: number) {
  const [m, b] = line(r, u, s, v)!;
  const answer = texOf([m, b]);
  const wrong = clean(answer, [
    [csTex(line(r, v, s, u)), "두 나머지를 서로 바꾸어 대입했다."],
    [
      csTex(line(-r, u, -s, v)),
      "나누는 식이 0이 되는 값의 부호를 반대로 보았다.",
    ],
    [
      texOf([u - v, u - (u - v) * r]),
      // 대입한 값의 차가 ±1이면 나누지 않아도 같으므로, 그때 이 값은 빼는 순서를 어긋나게 한 것이다(독립 검토 (가) 4).
      Math.abs(r - s) === 1
        ? "두 나머지의 차와 대입한 값의 차를 구할 때 빼는 순서를 다르게 하여 일차항의 계수의 부호가 반대가 되었다."
        : "일차항의 계수를 구할 때 두 나머지의 차를 대입한 값의 차로 나누지 않았다.",
    ],
    [
      texOf([m, u + m * r]),
      "상수항을 구할 때 일차항의 계수와 대입한 값의 곱을 빼지 않고 더했다.",
    ],
    [texOf([u, v]), "두 나머지를 그대로 일차항의 계수와 상수항으로 썼다."],
  ]);
  return { m, b, answer, wrong };
}

/** sp+q 꼴의 글 */
const ab2 = (s: number) => V("p").times(s).plus(V("q")).tex;
/**
 * monic-cubic-with-equal-remainders: f(x)=(x-r)²(x-d)+mx+b에서 f(s)=-f(t)인 경우의 d(정수가 아닐 수 있다)와
 * 두 경우의 답 f(q). `d`는 f(s)=f(t)인 경우의 근이다.
 */
function absCases(
  r: number,
  s: number,
  t: number,
  q: number,
  m: number,
  b: number,
  d: number,
) {
  const at = (x: number, e: number) => (x - r) ** 2 * (x - e) + m * x + b;
  const A2 = (s - r) ** 2 + (t - r) ** 2;
  const B2 = (s - r) ** 2 * s + (t - r) ** 2 * t + m * (s + t) + 2 * b;
  const d2 = B2 / A2;
  return { d2, A2, B2, v1: at(q, d), v2: at(q, d2), at };
}
/** (x-r)²(x-s)의 글 — s=0이면 x(x-r)² */
const cubeDiv = (r: number, s: number) =>
  s === 0 ? `x(${L(r)})^2` : `(${L(r)})^2${lin(s)}`;
/** 다항식의 x^e의 계수(수) */
const coefNum = (a: ReturnType<typeof E>, e: number) =>
  at(coef(a, "x", e), "x", 0);
/** x^n+px^m+e를 (x²+1)(x-1)로 나눈 나머지 a(x²+1)+cx+d · R(-1) */
function sq1(n: number, m: number, p: number, e: number) {
  const pw = (k: number) => (k > 9 ? `x^{${k}}` : `x^${k}`);
  const F = `${pw(n)}${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}${pw(m)}${sgn(e)}`;
  // x^k를 x²+1로 나눈 나머지: k를 4로 나눈 나머지가 0, 1, 2, 3이면 1, x, -1, -x
  const red = (k: number): [number, number] =>
    [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ][k % 4] as [number, number];
  const [c1, d1] = red(n);
  const [c2, d2] = red(m);
  const c = c1 + p * c2;
  const d = d1 + p * d2 + e;
  const left = 1 + p + e - (c + d);
  const a = left / 2;
  return { F, a, c, d, value: Number.isInteger(a) ? 2 * a - c + d : NaN };
}
/** x³-4x로 나눈 나머지(x^n+px^m+e) · a+b+c · 오답 */
function cube4(n: number, m: number, p: number, e: number) {
  const pw = (k: number) => `x^${k}`;
  const F = `${pw(n)}${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}${pw(m)}${sgn(e)}`;
  const red = (k: number): [number, number] =>
    k % 2 ? [4 ** ((k - 1) / 2), 1] : [4 ** ((k - 2) / 2), 2];
  const R = [0, 0, e];
  for (const [k, c] of [
    [n, 1],
    [m, p],
  ]) {
    const [v, ex] = red(k);
    R[2 - ex] += c * v;
  }
  const v = R[0] + R[1] + R[2];
  const wrong = clean(`${v}`, [
    [
      `${1 + p + e}`,
      "$x^3$을 $x^3-4x$로 나눈 나머지를 $x$로 보아 지수를 줄일 때 $4$를 곱하지 않았다.",
    ],
    [
      `${2 ** n + p * 2 ** m + e}`,
      "$a+b+c$ 대신 주어진 식에 $x=2$를 대입한 값을 구했다.",
    ],
    [
      `${4 * (R[0] + R[1]) + R[2]}`,
      `$x^${n}$과 $x^${m}$을 줄인 나머지의 계수에 모두 $4$를 한 번 더 곱했다.`,
    ],
    [`${R[0] - R[1] + R[2]}`, "$a+b+c$ 대신 $a-b+c$를 계산했다."],
    [`${R[0] + R[1]}`, "상수항을 빠뜨렸다."],
  ]).map(([w, why]) => [Number(w), why] as Wrong);
  return { F, R, value: v, wrong, red };
}
/** (x-r)²(px+q)+mx+b와 그것을 (x-s)²으로 나눈 나머지 · 오답 */
function twoSq(
  r: number,
  s: number,
  p: number,
  q: number,
  m: number,
  b: number,
) {
  const d = s - r;
  const R1 = C(m, b);
  const build = (pp: number, g: number) => {
    const G = expand([r, r])
      .times(C(pp, g - pp * s))
      .plus(R1);
    return [3, 2, 1, 0].map((k) => G.at("x", k).n);
  };
  const ans = build(p, p * s + q);
  const g = p * s + q;
  // (x-s)²으로 나눈 나머지는 R'(s)(x-s)+R(s)이다(검산 check 는 나눗셈으로 따로 구한다).
  const at2 = d * d * g + m * s + b;
  const slope = 2 * d * g + d * d * p + m;
  const R2 = [slope, at2 - slope * s];
  const D1 = R2[0] - m;
  const quadG = expand([r, r]).times(g).plus(R1);
  const pick = (num: number, den: number, gg: number) =>
    num % den === 0 ? texOf(build(num / den, gg)) : undefined;
  const wrong = clean(texOf(ans), [
    [
      pick(D1, d * d, g),
      `$y$의 일차항의 계수를 비교할 때 $(y${sgn(d)})^2$의 일차항 $${2 * d}y$에서 나온 항을 빠뜨렸다.`,
    ],
    [
      pick(D1 + 2 * d * g, d * d, -g),
      `상수항을 비교할 때 두 나머지의 값의 차를 거꾸로 빼어 $${ab2(s)}=${-g}$로 구하였다.`,
    ],
    [
      quadG.tex,
      `나머지를 이차 이하의 식으로 보아 $a(${L(r)})^2${tail(R1)}$로 놓고 $x=${s}$의 값만 맞추었다.`,
    ],
    [
      pick(D1 + 2 * d * g, d * d, g),
      `일차항의 계수를 비교할 때 $${s === 0 ? `${2 * d}q` : `${2 * d}(${ab2(s)})`}$를 이항하며 부호를 바꾸지 않았다.`,
    ],
    [
      pick(D1 - 2 * d * d * g, d * d, d * g),
      `상수항을 비교할 때 $(y${sgn(d)})^2$의 상수항을 $${d}$로 계산하였다.`,
    ],
  ]);
  const G1 = [p, p * r + q, m, m * r + b];
  return {
    ans,
    // 열쇠는 삼차항 · 이차항만 본다 — 일차 이하의 식을 더한 것은 같은 판단이다(독립 검토 (다) 2: 321을 뒤집으면
    // 316의 답에 일차식을 더한 것).
    key: G1.slice(0, 2).join(","),
    flip: [-G1[0], G1[1]].join(","),
    R2,
    wrong,
  };
}
/** 수 뒤에 이어 쓰는 +(ra+b) — r=0이면 +b */
const plusAb = (r: number) => (r === 0 ? "+b" : `+(${ab(r)})`);
/** ar²+br+c 꼴의 글 */
const abc = (r: number) =>
  V("a")
    .times(r * r)
    .plus(V("b").times(r))
    .plus(V("c")).tex;

/** 세 일차식으로 나눈 나머지에서 삼차식으로 나눈 나머지 · 그 오답 */
function threeValues(rs: readonly number[], vs: readonly number[]) {
  const answer = texOf(quad(rs, vs)!);
  const [r, s, t] = rs;
  const [u, v, w] = vs;
  const wrong = clean(answer, [
    [
      csTex(quad(rs, [v, u, w])),
      `$f(${r})$와 $f(${s})$의 값을 서로 바꾸어 대입했다.`,
    ],
    [
      csTex(quad(rs, [u, w, v])),
      `$f(${s})$와 $f(${t})$의 값을 서로 바꾸어 대입했다.`,
    ],
    [
      csTex(
        quad(
          rs.map((x) => -x),
          vs,
        ),
      ),
      "나누는 식이 0이 되는 값의 부호를 반대로 보았다.",
    ],
    [
      csTex(line(r, u, s, v)),
      `나머지를 일차식으로 놓고 $f(${r})$, $f(${s})$의 두 조건만 썼다.`,
    ],
    [
      csTex(line(s, v, t, w)),
      `나머지를 일차식으로 놓고 $f(${s})$, $f(${t})$의 두 조건만 썼다.`,
    ],
  ]);
  return { answer, wrong };
}
/** 삼차식으로 나눈 나머지 R을 앞의 두 인수의 곱으로 나눈 나머지 · 그 오답 */
function byFactor(rs: readonly number[], cs: readonly number[]) {
  const [r, s, t] = rs;
  const [a, b, c] = cs;
  const ans = [b + a * (r + s), c - a * r * s];
  const answer = texOf(ans);
  const wrong = clean(answer, [
    [texOf([b, c]), "나머지의 이차항만 버리고 남은 부분을 그대로 썼다."],
    [
      texOf([b + a * (r + s), c + a * r * s]),
      `$${chain([r, s])}$를 전개할 때 상수항의 부호를 반대로 썼다.`,
    ],
    [
      texOf([b - a * (r + s), c - a * r * s]),
      `$${chain([r, s])}$를 전개할 때 일차항의 부호를 반대로 썼다.`,
    ],
    [
      texOf([b + a * (r + t), c - a * r * t]),
      `나머지를 $${chain([r, s])}$ 대신 $${chain([r, t])}$로 나누었다.`,
    ],
  ]);
  return { ans, answer, wrong };
}

/** 삼차식 f(x)(계수 cs)를 x-a로 두 번 나눈 몫 · 나머지와 (x-a)²으로 나눈 나머지 */
function twice(cs: readonly number[], a: number) {
  const F = P.coef(cs);
  const [Q1, R1] = F.div(X.minus(a));
  const r1 = R1.n;
  const r2 = value(Q1, a);
  return { Q1, r1, r2, ans: [r2, r1 - a * r2] };
}
/**
 * f(y+a)의 계수와 -f(-y+a)… 가운데 작은 글(평행이동과 x를 -x로 바꾼 것을 지운 열쇠). 상수항은 넣지 않는다 —
 * 상수만 다른 것은 같은 문항이다(독립 검토 (나) 4: 143과 145).
 */
function around(cs: readonly number[], a: number): string {
  const G = P.coef(cs).put("x", X.plus(a));
  const g = Array.from({ length: G.deg() }, (_, i) => G.at("x", G.deg() - i).n);
  // g[i]는 y^(차수-i)의 계수다.
  const flip = g.map((c, i) => -c * (-1) ** (G.deg() - i));
  return least(g.join(","), flip.join(","));
}
const power2 = (a: number) => poly([1, -2 * a, a * a]);
/** 공통인 근 s가 있는 두 이차식으로 나눈 나머지 · 세 근에서의 값 · 답 · 오답 */
function shared(
  r: number,
  s: number,
  t: number,
  m: number,
  b: number,
  n: number,
) {
  const R1 = C(m, b);
  const R2 = C(n, m * s + b - n * s);
  const vs = [value(R1, r), value(R1, s), value(R2, t)];
  const P1 = (t - r) * (t - s);
  const left = vs[2] - value(R1, t);
  if (left % P1 !== 0) return undefined;
  const a = left / P1;
  const form = (k: number) => expand([r, s]).times(k).plus(R1);
  const ans = [2, 1, 0].map((e) => form(a).at("x", e).n);
  const answer = texOf(ans);
  const bad = left % (t - r) === 0 ? form(left / (t - r)).tex : undefined;
  const wrong = clean(answer, [
    [
      R1.tex,
      "나누는 식이 바뀌어도 나머지가 같다고 보아 첫 나머지를 그대로 썼다.",
    ],
    [
      R2.tex,
      "나누는 식이 바뀌어도 나머지가 같다고 보아 둘째 나머지를 그대로 썼다.",
    ],
    [
      form(-a).tex,
      `$f(${t})$의 식에서 $a$의 계수 $${P1}$의 부호를 반대로 계산했다.`,
    ],
    [
      bad,
      `$a$의 계수 $${wrap(t - r)}\\times ${wrap(t - s)}$에서 $${wrap(t - r)}$로만 나누고 $${wrap(t - s)}$로 나누는 것을 빠뜨렸다.`,
    ],
    [
      csTex(quad([-r, -s, -t], vs)),
      "세 함숫값은 바르게 구했으나 $R(x)$를 정할 때 대입하는 $x$의 부호를 반대로 썼다.",
    ],
  ]);
  return { R1, R2, vs, a, ans, wrong };
}
/** f(x)의 나머지가 mx+b(나누는 식의 근 r², s²)일 때 f(x²)을 (x-r)(x-s)로 나눈 나머지 · 오답 */
function squared(r: number, s: number, m: number, b: number) {
  const [u, v] = [m * r * r + b, m * s * s + b];
  const l = line(r, u, s, v);
  const ans = l ?? [0, 0];
  const answer = texOf(ans);
  const wrong = clean(answer, [
    [texOf([m, b]), "$f(x)$의 나머지를 그대로 썼다."],
    [
      texOf([m * (r + s), b + m * r * s]),
      `$x^2$을 $${chain([r, s])}$로 나눈 나머지를 구할 때 상수항의 부호를 반대로 썼다.`,
    ],
    [
      csTex(line(-r, u, -s, v)),
      "나누는 식이 0이 되는 값의 부호를 반대로 보았다.",
    ],
    [csTex(line(r, v, s, u)), "두 근에서의 값을 서로 바꾸어 대입했다."],
    [
      csTex(line(r * r, u, s * s, v)),
      `$f(x^2)$의 나머지를 $${chain([r * r, s * s])}$로 나눈 나머지로 보았다.`,
    ],
  ]);
  return { ans, wrong: l ? wrong : [] };
}
/** x³=±1을 써서 x^n+ax^k+c를 x²±x+1로 나눈 나머지와 풀이 */
function cubeRest(n: number, k: number, a: number, c: number, j: number) {
  const D = j ? "x^2-x+1" : "x^2+x+1";
  const pw = (e: number) =>
    e > 9 ? `x^{${e}}` : e > 1 ? `x^${e}` : e === 1 ? "x" : "1";
  const F = `${pw(n)}${a > 0 ? "+" : "-"}${Math.abs(a) === 1 ? "" : Math.abs(a)}${pw(k)}${sgn(c)}`;
  /** x^e(e<3)의 나머지 [x의 계수, 상수항] */
  const base = (e: number): [number, number] =>
    e === 0 ? [0, 1] : e === 1 ? [1, 0] : j ? [1, -1] : [-1, -1];
  const red = (e: number): [number, number] => {
    const q = Math.floor(e / 3);
    const sg = j && q % 2 ? -1 : 1;
    const [p, z] = base(e % 3);
    return [sg * p, sg * z];
  };
  const [rn, rk] = [red(n), red(k)];
  const ans = [rn[0] + a * rk[0], rn[1] + a * rk[1] + c];
  const one = (e: number) => {
    const q = Math.floor(e / 3);
    const sg = j && q % 2 ? -1 : 1;
    const head = e % 3 === 0 ? `${sg}` : `${sg < 0 ? "-" : ""}${pw(e % 3)}`;
    return `$${e}=3\\times ${q}${sgn(e % 3)}$이므로 $x^{${e}}=(x^3)^{${q}}${e % 3 ? `\\times ${pw(e % 3)}` : ""}$을 나눈 나머지는 $${head}$${e % 3 === 2 ? "을 나눈 나머지와 같다" : "이다"}`;
  };
  const lines = [
    j
      ? `$x^3+1=(x+1)(x^2-x+1)$이므로 $x^3$을 $x^2-x+1$로 나눈 나머지는 $-1$이다. 자연수 $q$에 대하여 $(x^3)^q-(-1)^q$은 $x^3+1$로 나누어떨어지므로 $(x^3)^q$을 $x^2-x+1$로 나눈 나머지는 $(-1)^q$이다.`
      : `$x^3-1=(x-1)(x^2+x+1)$이므로 $x^3$을 $x^2+x+1$로 나눈 나머지는 $1$이다. 자연수 $q$에 대하여 $(x^3)^q-1$은 $x^3-1$로 나누어떨어지므로 $(x^3)^q$을 $x^2+x+1$로 나눈 나머지도 $1$이다.`,
    `${one(n)}. 또 ${one(k)}.`,
    ...(n % 3 === 2 || k % 3 === 2
      ? [
          `$x^2=(${D})${j ? "+x-1" : "-x-1"}$이므로 $x^2$을 $${D}$로 나눈 나머지는 $${j ? "x-1" : "-x-1"}$이다.`,
        ]
      : []),
    `따라서 $x^{${n}}$, $x^{${k}}$을 나눈 나머지는 ${texOf(rn) === texOf(rk) ? `모두 $${texOf(rn)}$` : `각각 $${texOf(rn)}$, $${texOf(rk)}$`}이고, 구하는 나머지는 $${texOf(ans)}$이다.`,
  ];
  return { F, D, ans, lines };
}

/** 몫을 다시 나눈 나머지로 (x-r)²(x-s)로 나눈 나머지 · 오답 */
function chainExt(r: number, u: number, v: number, s: number, w: number) {
  const d2 = (s - r) ** 2;
  const R1 = C(v, u - v * r);
  const k = (w - value(R1, s)) / d2;
  const form = (a: number, R: ReturnType<typeof C>) => {
    const F = expand([r, r]).times(a).plus(R);
    return [2, 1, 0].map((e) => F.at("x", e).n);
  };
  const ans = form(k, R1);
  const fit = (R: ReturnType<typeof C>, den: number) => {
    const left = w - value(R, s);
    return left % den === 0 ? texOf(form(left / den, R)) : undefined;
  };
  // 앞의 둘은 두 값 f(r)=u, f(s)=w는 맞고 Q(x)의 조건만 어긴 잘못이다 — 보기에 두 값을 넣기만 해서는 정답만
  // 남지 않게 맨 앞에 둔다(독립 검토 (다) 2.1).
  const pass = [
    [
      fit(C(u), d2),
      `$Q(x)$를 나눈 나머지 조건을 쓰지 않고 $(${L(r)})^2$으로 나눈 나머지를 $${u}$로 보았다.`,
    ],
    [
      fit(C(-v, u + v * r), d2),
      `$Q(x)$를 나눈 나머지 $${v}$의 부호를 반대로 써서 $(${L(r)})^2$으로 나눈 나머지를 $${C(-v, u + v * r).tex}$로 보았다.`,
    ],
  ] as const;
  const wrong = clean(texOf(ans), [
    ...pass,
    [
      fit(C(u + v), d2),
      `몫의 나머지 $${v}$를 $f(x)$의 나머지에 그대로 더해 $(${L(r)})^2$으로 나눈 나머지를 $${u + v}$로 보았다.`,
    ],
    [
      fit(C(v, u + v * r), d2),
      `$${v === 1 ? "" : v === -1 ? "-" : v}${lin(r)}${sgn(u)}$을 전개할 때 상수항을 $${u + v * r}$로 계산하였다.`,
    ],
    [
      texOf(form(-k, R1)),
      `$a$를 구할 때 $f(${s})$와 $(${L(r)})^2$으로 나눈 나머지의 값의 차를 거꾸로 빼었다.`,
    ],
    [R1.tex, `$(${L(r)})^2$으로 나눈 나머지를 그대로 답으로 썼다.`],
    [
      fit(R1, s - r),
      `$a$의 계수를 구할 때 $${wrap(s - r)}^2$을 제곱하지 않고 $${s - r}$로 계산하였다.`,
    ],
  ]);
  const passing = pass.filter(
    ([w]) => w !== undefined && w !== texOf(ans),
  ).length;
  return { k, R1, ans, wrong, passing };
}
/** x^n+px^k를 (x-1)²(x+1)로 나눈 나머지 · 오답 */
function powSq(n: number, k: number, p: number) {
  const pw = (e: number) => (e > 9 ? `x^{${e}}` : `x^${e}`);
  const F = `${pw(n)}${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}${pw(k)}`;
  const at1 = (Q: number) => C(Q, 1 + p - Q);
  const solve1 = (Q: number, fm: number) => {
    const R = at1(Q);
    const left = fm - value(R, -1);
    if (left % 4 !== 0) return undefined;
    const a = left / 4;
    const G = expand([1, 1]).times(a).plus(R);
    return [2, 1, 0].map((e) => G.at("x", e).n);
  };
  const Q1 = n + p * k;
  const f1 = (-1) ** n + p * (-1) ** k;
  const ans = solve1(Q1, f1);
  if (!ans) return undefined;
  const a = ans[0];
  const R1 = at1(Q1);
  // 앞의 둘은 f(1), f(-1)은 맞고 (x-1)²으로 나눈 나머지만 틀린 잘못이다 — x=-1을 보기에 넣기만 해서는 정답만
  // 남지 않게 맨 앞에 둔다(독립 검토 (다) 2.1).
  const pass = [
    [
      csTex(solve1(n - 1 + p * (k - 1), f1)),
      "$x^m-1$을 $x-1$로 나눈 몫에 $x=1$을 대입한 값을 $m-1$로 보았다.",
    ],
    [csTex(solve1(1 + p, f1)), "$Q(1)$ 대신 $Q(0)$의 값을 썼다."],
  ] as const;
  const passing = pass.filter(
    ([w]) => w !== undefined && w !== texOf(ans),
  ).length;
  const wrong = clean(texOf(ans), [
    ...pass,
    [
      csTex(solve1(Q1, -((-1) ** n) + p * (-1) ** k)),
      `$x^{${n}}$에 $x=-1$을 대입한 값의 부호를 잘못 보았다.`,
    ],
    [
      csTex(solve1(Q1, (-1) ** n - p * (-1) ** k)),
      `$x^{${k}}$에 $x=-1$을 대입한 값의 부호를 잘못 보았다.`,
    ],
    [R1.tex, "$(x-1)^2$으로 나눈 나머지를 그대로 답으로 썼다."],
    [
      texOf([-a, ans[1] + 4 * a, ans[2] - 2 * a]),
      "$a$를 구할 때 $4a$의 부호를 반대로 보았다.",
    ],
    [texOf(twoA(2 * a)), "$(-1-1)^2$을 $2$로 계산하였다."],
    [
      csTex(Q1 % 2 === 0 ? twoA(Q1 / 2) : undefined),
      "$f(-1)$ 대신 $f(1)$의 값을 썼다.",
    ],
  ]);
  /** 이차항의 계수가 b인 a(x-1)²+R₁ 꼴 */
  function twoA(b: number) {
    const G = expand([1, 1]).times(b).plus(R1);
    return [2, 1, 0].map((e) => G.at("x", e).n);
  }
  return { F, Q1, R1, f1, a, ans, wrong, passing };
}

const drafted: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 두 일차식으로 나눈 나머지에서 이차식으로 나눈 나머지를 구한다(공개한 value-from-a-quadratic-remainder의
   * 조건과 답을 맞바꾼 꼴 — 같은 자료는 «같은 수» 열쇠가 막는다). */
  spec<[number, number, number, number]>({
    key: "remainder-from-two-values",
    format: "객관식",
    difficulty: "기본",
    title: "두 일차식으로 나눈 나머지로 구하는 이차식으로 나눈 나머지",
    ability: "understanding",
    plan: "나머지를 ax+b로 놓고 두 일차식이 0이 되는 값을 대입하여 연립한다.",
    why: "나머지정리로 얻은 두 값으로 연립일차방정식 하나를 푼다.",
    concepts: [1, 3],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain: "두 근 r, s는 -4~4, 두 나머지 u, v는 -9~9",
      when: "나머지의 계수가 정수이고 일차항이 0이 아니며, 실제 잘못 다섯 가운데 넷 이상이 서로 다르고 정답과 다르다.",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "나머지의 계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-9, 9), span(-4, 4), span(-9, 9)),
          "remainder-from-two-values",
        ),
      test: (r, u, s, v) => {
        if (r >= s) return "같은 문항(순서)";
        const l = line(r, u, s, v);
        if (!l) return "계수가 정수가 아님";
        const [m, b] = l;
        return (
          (m === 0 && "나머지가 상수") ||
          (Math.abs(m) > 20 || Math.abs(b) > 20 ? "값이 큼" : false) ||
          (u === 0 || v === 0 ? "나머지가 0(인수정리 유형에 남긴다)" : false) ||
          (twoValues(r, u, s, v).wrong.length < 4 && "오답이 겹침")
        );
      },
      // 판단이 같은 묶음은 다섯까지(총괄 2). 두 갈래에 갈래 상한(절반)이 걸려 넷이다. 아래 «넷»도 같은 까닭이다.
      count: 4,
      twin: (r, u, s, v) => shape([r, s], [u, v]),
      same: (r, u, s, v) => [points([r, s], [u, v])],
    },
    make(r, u, s, v) {
      const { m, b, answer, wrong } = twoValues(r, u, s, v);
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [L(r), u, L(s), v, expand([r, s]).tex],
        answer: `$${answer}$`,
        steps: [
          `$${expand([r, s]).tex}=${chain([r, s])}$이므로 몫을 $Q(x)$, 나머지를 $ax+b$라 하면 $f(x)=${chain([r, s])}Q(x)+ax+b$이다.`,
          `나머지정리에 의해 $f(${r})=${u}$, $f(${s})=${v}$이므로 $${ab(r)}=${u}$, $${ab(s)}=${v}$이다.`,
          `두 식을 변끼리 빼면 $${V("a").times(r - s).tex}=${u - v}$이므로 $a=${m}$, $b=${b}$이다. 따라서 구하는 나머지는 $${answer}$이다.`,
        ],
        wrong,
      };
    },
    check([d1, u, d2, v, D]) {
      const [r, s] = [root(d1), root(d2)];
      need(same(E(D), zeros([r, s])));
      const [a, b] = ints(
        [less(E(`${r}a+b`), int(u)), less(E(`${s}a+b`), int(v))],
        ["a", "b"],
      );
      return res(poly([a, b]), eq("a", a), eq("b", b));
    },
  }),

  /* 새로운 것: 안쪽이 일차식인 f(ax+c)를 일차식으로 나눈 나머지 — 대입한 값이 다시 이차식의 근이 되는지 본다.
   * 가까운 공개 유형 value-from-a-quadratic-remainder는 f(x)를 그대로 나눈다. */
  spec<[number, number, number, number, number, number]>({
    key: "remainder-of-an-inner-linear",
    format: "객관식",
    difficulty: "기본",
    title: "f(ax+c)를 일차식으로 나눈 나머지",
    ability: "understanding",
    plan: "나머지정리로 f(ax+c)에 x의 값을 넣고, 안쪽의 값이 이차식의 근임을 보아 나머지에 대입한다.",
    why: "안쪽 일차식의 값을 구하고 나눗셈의 식에 대입하는 두 번의 대입이다.",
    concepts: [1, 3],
    pre: [FACTOR, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. 다항식 $f(@)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "이차식의 두 근 r, s는 -4~4, 나머지 mx+b는 m이 ±1~4, b가 -7~7, 안쪽 ax+c는 a가 ±2, ±3",
      when: "ar'+c=r인 정수 r'가 있고, 실제 잘못 다섯(그대로 대입, 상수항의 부호, a를 안 곱함, c를 안 더함, 다른 근)이 서로 다르고 정답과 다르다.",
      branch: "안쪽 일차식의 x의 계수가 양수 / 음수",
      load: "답의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(4),
            span(-4, 4),
            nonzero(4),
            span(-7, 7),
            [-3, -2, 2, 3],
            span(-3, 3),
          ).map(
            ([r, s, m, b, a, t]) =>
              [r, s, m, b, a, r - a * t] as [
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "remainder-of-an-inner-linear",
        ),
      test: (r, s, m, b, a, c) => {
        const t = (r - c) / a;
        const ins = [t, a * t - c, t + c, a * t, s];
        return (
          (s === r || s === -r ? "다른 근이 ±r" : false) ||
          (c === 0 && "안쪽에 상수항이 없음") ||
          (Math.abs(m * r + b) > 40 && "값이 큼") ||
          (!distinct([r, ...ins]) && "오답이 겹침")
        );
      },
      count: 4,
      twin: (r, s, m, b, a) =>
        `${Math.abs(a)}|${m * r + b}|${Math.abs(m)}|${Math.abs(r - s)}`,
      same: (r, s, m, b) => [points([r, s], [m * r + b, m * s + b])],
    },
    make(r, s, m, b, a, c) {
      const t = (r - c) / a;
      const R = C(m, b);
      const inner = X.times(a).plus(c);
      const out = value(R, r);
      return turn(
        {
          branch: sign(a, "안쪽 일차식의 x의 계수"),
          slots: [expand([r, s]).tex, R.tex, inner.tex, L(t)],
          answer: `$${out}$`,
          steps: [
            `나머지정리에 의해 $f(${inner.tex})$를 $${L(t)}$로 나누었을 때의 나머지는 $x=${t}$를 대입한 값 $f(${a}\\times ${wrap(t)}${sgn(c)})=f(${r})$이다.`,
            `$${expand([r, s]).tex}=${chain([r, s])}$이므로 $f(x)=${chain([r, s])}Q(x)${tail(R)}$이고, $x=${r}$를 대입하면 $f(${r})=${run([m, b], r)}$이다.`,
            `따라서 구하는 나머지는 $${out}$이다.`,
          ],
          wrong: [
            [value(R, t), `$f(x)$의 나머지에 $x=${t}$를 그대로 대입했다.`],
            [
              value(R, a * t - c),
              `$${inner.tex}$에 $x=${t}$를 대입할 때 상수항의 부호를 반대로 보았다.`,
            ],
            [
              value(R, t + c),
              `$${inner.tex}$에 $x=${t}$를 대입할 때 $${a}$를 곱하지 않았다.`,
            ],
            [
              value(R, a * t),
              `$${inner.tex}$에 $x=${t}$를 대입할 때 상수항을 더하지 않았다.`,
            ],
            [value(R, s), `이차식의 다른 근 $${s}$를 대입했다.`],
          ],
        },
        r,
        s,
        m,
        b,
        a,
        c,
      );
    },
    check([D, R, inner, d]) {
      const t = root(d);
      const k = at(E(inner), "x", t);
      need(at(E(D), "x", k) === 0);
      const out = at(E(R), "x", k);
      return res(out, eq(`f(${k})`, out));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 차수가 높은 다항식을 이차식으로 나눈 나머지를 두 근에서의 값으로 구한다(공개한 기본 단답형은 나머지가
   * 주어진 f(x)의 값을 묻는다). */
  spec<[number, number, number, number, number]>({
    key: "high-degree-over-a-quadratic",
    format: "단답형",
    difficulty: "기본",
    title: "차수가 높은 다항식을 이차식으로 나눈 나머지",
    ability: "calculation",
    plan: "나머지를 ax+b로 놓고 나누는 이차식의 두 근을 대입한다.",
    why: "직접 나누지 않고 두 근에서의 값만으로 나머지를 정한다.",
    concepts: [1, 3],
    pre: [FACTOR, SYSTEM],
    prompt: "다항식 $@$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "f(x)=x^n+ax^k+c(n은 5~9, k는 1~n-1, a는 ±1~3, c는 -5~5), 나누는 식의 두 근은 {1, -1}, {0, -1}, {2, -1}, {-2, 1}",
      when: "나머지의 일차항이 0이 아니고 계수가 정수이다.",
      branch: "지수 n이 홀수 / 짝수",
      load: "나머지의 계수의 절댓값 300 이하",
      each: () =>
        spread(
          grid(
            span(5, 9),
            span(1, 8),
            nonzero(3),
            span(-5, 5),
            span(0, 3),
          ).filter(([n, k]) => k < n),
          "high-degree-over-a-quadratic",
        ),
      test: (n, k, a, c, j) => {
        const [r, s] = PAIRS[j];
        const f = (x: number) => x ** n + a * x ** k + c;
        const l = line(r, f(r), s, f(s));
        return (
          (!l && "계수가 정수가 아님") ||
          (l![0] === 0 && "나머지가 상수") ||
          (Math.abs(l![0]) + Math.abs(l![1]) > 300 && "값이 큼")
        );
      },
      count: 4,
      twin: (n, k, a, c, j) => {
        const [r, s] = PAIRS[j];
        const f = (x: number) => x ** n + a * x ** k + c;
        return `${j}|${f(r)}|${f(s)}`;
      },
      same: (n, k, a, c, j) => {
        const [r, s] = PAIRS[j];
        const f = (x: number) => x ** n + a * x ** k + c;
        return [points([r, s], [f(r), f(s)])];
      },
    },
    make(n, k, a, c, j) {
      const [r, s] = PAIRS[j];
      const F = X.pow(n).plus(X.pow(k).times(a)).plus(c);
      const [fr, fs] = [value(F, r), value(F, s)];
      const [m, b] = line(r, fr, s, fs)!;
      return {
        branch: n % 2 ? "지수 n이 홀수" : "지수 n이 짝수",
        slots: [F.tex, expand([r, s]).tex],
        answer: `$${texOf([m, b])}$`,
        steps: [
          `$f(x)=${F.tex}$라 하면 $${expand([r, s]).tex}=${chain([r, s])}$이므로 몫을 $Q(x)$, 나머지를 $ax+b$라 하면 $f(x)=${chain([r, s])}Q(x)+ax+b$이다.`,
          `$f(${r})=${run(coefsOf(F), r)}$, $f(${s})=${run(coefsOf(F), s)}$이므로 $${ab(r)}=${fr}$, $${ab(s)}=${fs}$이다.`,
          `두 식을 연립하면 $a=${m}$, $b=${b}$이므로 구하는 나머지는 $${texOf([m, b])}$이다.`,
        ],
      };
    },
    check([F, D]) {
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2);
      const [, R] = divide(E(F), E(D));
      return res(
        R,
        eq(`f(${rs[0]})`, at(E(F), "x", rs[0])),
        eq(`f(${rs[1]})`, at(E(F), "x", rs[1])),
      );
    },
  }),

  /* 새로운 것: 이차식으로 나누어떨어지는 삼차식의 두 계수를 구한다. 공개한 which-is-divisible-by-a-quadratic은
   * 보기에서 고르고, two-zeros-make-a-quadratic-factor는 몫을 묻는다. */
  spec<[number, number, number]>({
    key: "two-coefficients-from-divisibility",
    format: "단답형",
    difficulty: "기본",
    title: "이차식으로 나누어떨어지는 삼차식의 두 계수",
    ability: "calculation",
    plan: "인수정리로 두 근을 대입한 식을 세우고 연립한다.",
    why: "두 값을 대입해 얻은 연립일차방정식을 푼다.",
    concepts: [2],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $@$가 $@$로 나누어떨어질 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
    args: [],
    more: {
      domain: "나누는 식의 두 근 r, s는 -4~4, 이차항의 계수 p는 -4~4",
      when: "두 근의 곱이 0이 아니고, 세 번째 근이 두 근과 다르다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "a, b의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), span(-4, 4)),
          "two-coefficients-from-divisibility",
        ),
      test: (r, s, p) => {
        const t = -p - r - s;
        const a = r * s + r * t + s * t;
        const b = -r * s * t;
        return (
          (r >= s && "같은 문항(순서)") ||
          (t === r || t === s ? "세 번째 근이 겹침" : false) ||
          (Math.abs(a) > 60 || Math.abs(b) > 60 ? "값이 큼" : false) ||
          (a + b === 0 && "답이 0") ||
          // 근 하나가 1이면 f(1)=0에서 a+b가 바로 나와 다른 근의 조건을 쓰지 않는다(독립 검토 (가) 3).
          ((r === 1 || s === 1) && "근 1 하나로 답이 나옴")
        );
      },
      // 판단이 같은 묶음은 다섯까지(총괄 2). 두 갈래에 갈래 상한(절반)이 걸려 넷이다.
      count: 4,
      twin: (r, s, p) => {
        const t = -p - r - s;
        const key = (x: number, y: number, z: number) => {
          const lo = Math.min(x, y, z);
          return `${[x - lo, y - lo].sort()}|${z - lo}`;
        };
        return least(key(r, s, t), key(-r, -s, -t));
      },
      same: (r, s, p) => [zerosKey([r, s, -p - r - s])],
    },
    make(r, s, p) {
      const t = -p - r - s;
      const a = r * s + r * t + s * t;
      const b = -r * s * t;
      const head = X.pow(3).plus(X.pow(2).times(p));
      const text = `${head.tex}+ax+b`;
      const left = (x: number) => -value(head, x);
      return {
        branch: sign(r * s, "두 근의 곱"),
        slots: [text, expand([r, s]).tex],
        answer: `$${a + b}$`,
        steps: [
          `$f(x)=${text}$라 하면 $${expand([r, s]).tex}=${chain([r, s])}$이므로 인수정리에 의해 $f(${r})=0$, $f(${s})=0$이다.`,
          `$f(${r})=0$에서 $${ab(r)}=${left(r)}$이고, $f(${s})=0$에서 $${ab(s)}=${left(s)}$이다.`,
          `두 식을 연립하면 $a=${a}$, $b=${b}$이므로 $a+b=${a + b}$이다.`,
        ],
      };
    },
    check([F, D]) {
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2 && same(E(D), zeros(rs)));
      const [a, b] = ints(
        rs.map((r) => put(E(F), "x", r)),
        ["a", "b"],
      );
      return res(a + b, eq("a", a), eq("b", b));
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 최고차항의 계수가 1인 삼차식을 두 근과 한 값으로 정하고 나머지정리로 다른 값을 구한다(공개한
   * two-zeros-make-a-quadratic-factor는 식이 주어진다). */
  spec<[number, number, number, number, number]>({
    key: "cubic-from-two-zeros-and-a-value",
    format: "서술형",
    difficulty: "기본",
    title: "두 근과 한 값으로 정한 삼차식의 나머지",
    ability: "problem_solving",
    plan: "인수정리로 삼차식을 (x-r)(x-s)(x-c)로 놓고, 주어진 값으로 c를 구한 뒤 나머지정리를 쓴다.",
    why: "인수정리로 식의 꼴을 정하고 값 하나로 남은 상수를 구한다.",
    concepts: [1, 2],
    pre: [FACTOR, VALUE],
    prompt:
      "최고차항의 계수가 $1$인 삼차식 $f(x)$에 대하여 $f(@)=0$, $f(@)=0$, $f(@)=@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "두 근 r, s와 남은 근 c는 -4~4, 값을 주는 t와 나누는 식의 근 q는 -4~4",
      when: "r, s, c, t, q가 서로 다르고 f(t)≠0, f(-q)≠f(q)이다(대입하는 값의 부호를 바꾼 오류가 답에 이르지 않는다).",
      branch: "주어진 함숫값이 양수 / 음수",
      load: "f(t), 답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            span(-4, 4),
            span(-4, 4),
            span(-4, 4),
            span(-4, 4),
            span(-4, 4),
          ).map(
            ([r, s, c, t, q]) =>
              [r, s, t, (t - r) * (t - s) * (t - c), q] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "cubic-from-two-zeros-and-a-value",
        ),
      test: (r, s, t, w, q) => {
        if (r >= s) return "같은 문항(순서)";
        const P1 = (t - r) * (t - s);
        if (P1 === 0 || w === 0) return "주어진 값이 0";
        const c = t - w / P1;
        const f = (x: number) => (x - r) * (x - s) * (x - c);
        return (
          (!distinct([r, s, c, t, q]) && "값이 겹침") ||
          (q === 0 && "나누는 식이 x") ||
          (t === 0 && "값을 주는 곳이 0(0-c가 찍힘)") ||
          (f(-q) === f(q) && "부호를 바꾼 오류가 답에 이름") ||
          ([t + 1, t - 1, -t].some((x) => f(x) === w) &&
            "옮긴 곳의 값이 같음") ||
          (Math.abs(w) > 150 || Math.abs(f(q)) > 150 ? "값이 큼" : false)
        );
      },
      count: 4,
      twin: (r, s, t, w) => points([r, s, t], [0, 0, w]),
      same: (r, s, t, w) => [points([r, s, t], [0, 0, w])],
    },
    make(r, s, t, w, q) {
      const P1 = (t - r) * (t - s);
      const c = t - w / P1;
      const f = (x: number) => (x - r) * (x - s) * (x - c);
      const out = f(q);
      const c2 = t + w / P1;
      return {
        branch: sign(w, "주어진 함숫값"),
        slots: [r, s, t, w, L(q)],
        answer: `$${out}$`,
        steps: [
          `주어진 세 값 가운데 두 값이 $0$이므로 인수정리로 식의 꼴을 먼저 정한다.`,
          [
            `$f(${r})=0$, $f(${s})=0$이므로 인수정리에 의해 $f(x)$는 $${chain([r, s])}$로 나누어떨어진다. 최고차항의 계수가 $1$인 삼차식이므로 $f(x)=${chain([r, s])}(x-c)$로 놓을 수 있다.`,
            `인수정리로 $f(x)$가 $${chain([r, s])}$로 나누어떨어짐만 밝혔다.`,
            // 독립 검토 (가) 9: 계수를 문자로 놓고 연립하는 풀이도 같은 점수를 받는다.
            `$f(x)=${chain([r, s])}(x+k)$로 놓고 상수 $k$를 구해도 된다. $f(x)=x^3+px^2+qx+d$로 놓고 주어진 세 값을 대입한 세 식을 세웠으면 이 기준의 점수를 준다.`,
            `$f(x)=${chain([r, s])}(ax+b)$로 놓고 최고차항의 계수가 $1$임을 쓰지 않아 미지수를 정하지 못했다.`,
          ],
          [
            `$f(${t})=${w}$에서 $${wrap(t - r)}\\times ${wrap(t - s)}\\times (${t}-c)=${w}$이므로 $${t}-c=${w / P1}$, $c=${c}$이다.`,
            `$f(${t})=${w}$을 대입한 식을 세웠으나 $c$를 구하지 않았다.`,
            `$f(x)$를 전개한 식에 $x=${t}$를 대입하여 $c$를 구해도 된다. 계수를 문자로 놓은 세 식을 연립하여 $f(x)$의 계수를 모두 구했으면 이 기준의 점수를 준다.`,
            `$${t}-c$를 $c-${wrap(t)}$로 잘못 옮겨 $c=${c2}$로 구하였다.`,
          ],
          [
            `$f(x)=${chain([r, s, c])}$이므로 나머지정리에 의해 구하는 나머지는 $f(${q})=${wrap(q - r)}\\times ${wrap(q - s)}\\times ${wrap(q - c)}=${out}$이다.`,
            `나머지정리에 의해 $f(${q})$를 구하면 됨을 썼으나 값을 구하지 않았다.`,
            `$f(x)$를 전개한 뒤 $${L(q)}$로 직접 나누거나 조립제법으로 나누어 나머지를 구해도 된다.`,
            `$${L(q)}$로 나눈 나머지를 $f(${-q})=${f(-q)}$로 계산하였다.`,
          ],
          `따라서 구하는 나머지는 $${out}$이다.`,
        ],
      };
    },
    check([r, s, t, w, d]) {
      const [R, S, T, W, q] = [int(r), int(s), int(t), int(w), root(d)];
      const P1 = (T - R) * (T - S);
      need(P1 !== 0 && W % P1 === 0);
      const c = T - W / P1;
      const f = times(zeros([R, S]), poly([1, -c]));
      const out = at(f, "x", q);
      return res(
        out,
        times(zeros([R, S]), E("x-c")),
        eq("c", c),
        eq(`f(${q})`, out),
      );
    },
  }),

  /* 새로운 것: 몫을 다시 나눈 나머지로 이차식으로 나눈 나머지를 짓는다. 공개한 rebuild-a-value-from-the-quotient는
   * 이차식으로 나눈 몫에서 값 하나를 묻는다. */
  spec<[number, number, number, number]>({
    key: "remainder-from-a-quotient-chain",
    format: "서술형",
    difficulty: "기본",
    title: "몫을 다시 나눈 나머지로 구하는 이차식으로 나눈 나머지",
    ability: "reasoning",
    plan: "몫의 나눗셈의 식을 원래 나눗셈의 식에 대입하여 이차식으로 나눈 꼴로 정리한다.",
    why: "나눗셈의 식 둘을 이어 붙이고 나머지가 일차 이하임을 본다.",
    concepts: [1, 3],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이다. $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 근 r, s는 -4~4(r≠0), 나머지 u는 -9~9, v는 ±1~6",
      when: "r≠s, r≠0이고(전개의 부호 오류가 답과 다르다) u≠0이다.",
      branch: "몫의 나머지가 양수 / 음수",
      load: "나머지의 상수항의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(4), span(-4, 4), nonzero(9), nonzero(6)),
          "remainder-from-a-quotient-chain",
        ),
      test: (r, s, u, v) =>
        (r === s && "같은 근") ||
        (Math.abs(u - v * r) > 40 && "값이 큼") ||
        (u - v * r === 0 && "상수항이 0"),
      count: 4,
      twin: (r, s, u, v) => least(`${r - s}|${u}|${v}`, `${s - r}|${u}|${-v}`),
      same: (r, s, u, v) => [points([r, s], [u, u + v * (s - r)])],
    },
    make(r, s, u, v) {
      const ans = [v, u - v * r];
      const part = `${v === 1 ? "" : v === -1 ? "-" : v}${lin(r)}${sgn(u)}`;
      const whole = `${chain([r, s])}P(x)${v > 0 ? "+" : ""}${part}`;
      return {
        branch: sign(v, "몫의 나머지"),
        slots: [L(r), u, L(s), v, expand([r, s]).tex],
        answer: `$${texOf(ans)}$`,
        steps: [
          `나눗셈의 식은 $f(x)=${lin(r)}Q(x)${sgn(u)}$이다.`,
          `나누는 식 $${expand([r, s]).tex}$는 $${chain([r, s])}$이므로 나머지는 일차 이하의 식이다.`,
          [
            `$Q(x)$를 $${L(s)}$로 나누었을 때의 몫을 $P(x)$라 하면 $Q(x)=${lin(s)}P(x)${sgn(v)}$이므로 $f(x)=${lin(r)}\\{${lin(s)}P(x)${sgn(v)}\\}${sgn(u)}$, 곧 $f(x)=${whole}$이다.`,
            `$Q(x)=${lin(s)}P(x)${sgn(v)}$로 나타냈으나 $f(x)$의 식에 대입하지 않았다.`,
            `나머지를 $ax+b$로 놓고 $f(${r})=${u}$, $f(${s})=${u + v * (s - r)}$을 구하여 연립해도 된다.`,
            `$Q(x)$의 나머지 $${v}$를 $f(x)$에 그대로 더하여 나머지를 $${u + v}$로 보았다.`,
          ],
          [
            `$${chain([r, s])}P(x)$는 $${expand([r, s]).tex}$로 나누어떨어지고 $${part}$는 일차식이므로 구하는 나머지는 이를 전개한 $${texOf(ans)}$이다.`,
            // 재검토 6: 발문은 전개를 요구하지 않는다 — 전개하지 않은 맞는 나머지는 만점이고, 전개하다 틀린 것만 부분 점수다.
            `나머지가 $${part}$임을 밝혔으나 이를 전개하는 계산에서 틀렸다.`,
            `$f(x)$의 나머지를 $ax+b$로 놓고 $x=${r}$, $x=${s}$를 대입하여 $a$, $b$를 구해도 된다.`,
            // 독립 검토 (가) 9: 값만 적지 않고 까닭(괄호 앞의 수를 상수항에 곱할 때 부호를 반대로 함)을 적는다.
            `$${v === 1 ? "" : v === -1 ? "-" : v}${lin(r)}$을 전개할 때 $${v}$와 $${-r}$의 곱의 부호를 반대로 하여 상수항을 $${u + v * r}$로 계산하였다.`,
          ],
          `따라서 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
      };
    },
    check([d1, u, d2, v, D]) {
      const [r, s, U, Vv] = [root(d1), root(d2), int(u), int(v)];
      need(same(E(D), zeros([r, s])));
      // f(r)=U, f(s)=(s-r)V+U 로 다시 구한다.
      const [m, b] = line(r, U, s, (s - r) * Vv + U)!;
      return res(
        poly([m, b]),
        plus(times(zeros([r, s]), E("P(x)")), poly([Vv, U - Vv * r])),
        poly([m, b]),
      );
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 세 일차식으로 나눈 나머지로 삼차식으로 나눈 나머지(이차식)를 구한다(공개한 three-divisions-in-a-row는
   * 나머지를 차례로 잇는다). */
  spec<[[number, number, number], [number, number, number]]>({
    key: "quadratic-remainder-from-three-values",
    format: "객관식",
    difficulty: "응용",
    title: "세 일차식으로 나눈 나머지로 구하는 삼차식으로 나눈 나머지",
    ability: "problem_solving",
    plan: "나머지를 ax²+bx+c로 놓고 세 근을 대입한 연립방정식을 푼다.",
    why: "나머지의 차수를 정하고 세 조건으로 세 미지수를 정한다.",
    concepts: [1, 3],
    pre: [SYSTEM, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지가 각각 $@$, $@$, $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "세 근은 -3~3에서 서로 다른 셋(작은 차례), 나머지 ax²+bx+c는 a가 ±1~3, b가 -4~4, c가 -5~5",
      when: "세 나머지가 0이 아니고, 실제 잘못(두 값을 바꿈 · 근의 부호 · 일차식으로 놓고 두 조건만 씀) 가운데 넷 이상이 정수 계수로 서로 다르다.",
      branch: "나머지의 이차항의 계수가 양수 / 음수",
      load: "세 나머지의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            span(-3, 3),
            nonzero(3),
            span(-4, 4),
            span(-5, 5),
          )
            .filter(([r, s, t]) => r < s && s < t)
            .map(
              ([r, s, t, a, b, c]) =>
                [
                  [r, s, t],
                  [a, b, c],
                ] as [[number, number, number], [number, number, number]],
            ),
          "quadratic-remainder-from-three-values",
        ),
      test: (rs, cs) => {
        const vs = rs.map((x) => evalAt(cs, x));
        return (
          (vs.some((v) => v === 0) && "나머지가 0") ||
          (vs.some((v) => Math.abs(v) > 40) && "값이 큼") ||
          (threeValues(rs, vs).wrong.length < 4 && "오답이 모자람")
        );
      },
      count: 8,
      // 세 나머지에 같은 수를 더한 것은 답의 상수항만 바뀌는 같은 문항이다(독립 검토 (가) 1: 81과 83).
      twin: (rs, cs) =>
        shape(
          rs,
          rs.map((x) => evalAt(cs, x)),
          true,
        ),
      same: (rs, cs) => [
        points(
          rs,
          rs.map((x) => evalAt(cs, x)),
        ),
      ],
    },
    make(rs, cs) {
      const vs = rs.map((x) => evalAt(cs, x));
      const { answer, wrong } = threeValues(rs, vs);
      const [a, b, c] = cs;
      return {
        branch: sign(a, "나머지의 이차항의 계수"),
        slots: [L(rs[0]), L(rs[1]), L(rs[2]), vs[0], vs[1], vs[2], chain(rs)],
        answer: `$${answer}$`,
        steps: [
          `나누는 식이 삼차식이므로 나머지를 $ax^2+bx+c$로 놓으면 $f(x)=${chain(rs)}Q(x)+ax^2+bx+c$이다.`,
          `나머지정리에 의해 $f(${rs[0]})=${vs[0]}$, $f(${rs[1]})=${vs[1]}$, $f(${rs[2]})=${vs[2]}$이므로 $${abc(rs[0])}=${vs[0]}$, $${abc(rs[1])}=${vs[1]}$, $${abc(rs[2])}=${vs[2]}$이다.`,
          `이 연립방정식을 풀면 $a=${a}$, $b=${b}$, $c=${c}$이므로 구하는 나머지는 $${answer}$이다.`,
        ],
        wrong,
      };
    },
    check([d1, d2, d3, u, v, w, D]) {
      const rs = [root(d1), root(d2), root(d3)];
      need(same(E(D), zeros(rs)));
      const vs = [int(u), int(v), int(w)];
      const [a, b, c] = ints(
        rs.map((r, i) => less(E(`${r * r}a${sgn(r)}b+c`), vs[i])),
        ["a", "b", "c"],
      );
      return res(poly([a, b, c]), eq("a", a), eq("b", b), eq("c", c));
    },
  }),

  /* 새로운 것: 삼차식으로 나눈 나머지를 그 인수인 이차식으로 다시 나눈다(공개한 유형은 모두 나누는 식이 주어진
   * 나머지에서 값을 묻는다). */
  spec<[[number, number, number], [number, number, number]]>({
    key: "remainder-by-a-factor-of-the-divisor",
    format: "객관식",
    difficulty: "응용",
    title: "삼차식으로 나눈 나머지로 구하는 그 인수로 나눈 나머지",
    ability: "understanding",
    plan: "삼차식으로 나눈 몫의 부분이 이차식으로 나누어떨어짐을 보고, 나머지만 이차식으로 다시 나눈다.",
    why: "나누는 식의 인수 관계를 보고 나머지를 한 번 더 나눈다.",
    concepts: [3],
    pre: [FACTOR, EXPAND],
    idle: {
      slots: [0],
      why: "삼차식의 남은 인수는 «몫의 부분이 이차식으로 나누어떨어진다»는 판단에만 쓰이고 값에는 들지 않는다. 이를 알아보는 것이 문항의 목표이다.",
    },
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "세 근은 -3~3에서 서로 다른 셋, 나머지 ax²+bx+c는 a가 ±1~3, b가 -4~4, c가 -5~5",
      when: "실제 잘못 넷(이차항만 버림 · 상수항의 부호 · 일차항의 부호 · 다른 두 인수)이 서로 다르고 정답과 다르다.",
      branch: "나머지의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            span(-3, 3),
            nonzero(3),
            span(-4, 4),
            span(-5, 5),
          )
            .filter(([r, s, t]) => distinct([r, s, t]) && r < s)
            .map(
              ([r, s, t, a, b, c]) =>
                [
                  [r, s, t],
                  [a, b, c],
                ] as [[number, number, number], [number, number, number]],
            ),
          "remainder-by-a-factor-of-the-divisor",
        ),
      test: (rs, cs) => {
        const { ans, wrong } = byFactor(rs, cs);
        return (
          (ans.some((v) => Math.abs(v) > 30) && "값이 큼") ||
          (ans[0] === 0 && "답이 상수") ||
          (wrong.length < 4 && "오답이 겹침")
        );
      },
      count: 4,
      // 다시 나눌 식에 상수만 더한 것은 같은 문항이다(독립 검토 (나) 4: 87과 93).
      twin: (rs, cs) =>
        shape(
          rs.slice(0, 2),
          rs.slice(0, 2).map((x) => evalAt(cs, x)),
          true,
        ),
      same: (rs, cs) => [
        points(
          rs,
          rs.map((x) => evalAt(cs, x)),
        ),
      ],
    },
    make(rs, cs) {
      const [r, s] = rs;
      const { ans, wrong } = byFactor(rs, cs);
      const R = C(...cs);
      const D2 = expand([r, s]);
      return {
        branch: sign(cs[0], "나머지의 이차항의 계수"),
        slots: [chain(rs), R.tex, D2.tex],
        answer: `$${texOf(ans)}$`,
        steps: [
          `몫을 $Q(x)$라 하면 $f(x)=${chain(rs)}Q(x)${tail(R)}$이고, $${D2.tex}=${chain([r, s])}$이므로 $${chain(rs)}Q(x)$는 $${D2.tex}$로 나누어떨어진다.`,
          `따라서 구하는 나머지는 $${R.tex}$를 $${D2.tex}$로 나누었을 때의 나머지와 같다.`,
          `$${R.tex}=${cs[0] === 1 ? "" : cs[0] === -1 ? "-" : cs[0]}(${D2.tex})${tail(C(...ans))}$이므로 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
        wrong,
      };
    },
    check([D3, R, D2]) {
      const rs = range(-9, 9).filter((v) => at(E(D3), "x", v) === 0);
      need(rs.length === 3 && same(E(D3), zeros(rs)));
      const [, left] = divide(E(D3), E(D2));
      need(isNil(left));
      return res(divide(E(R), E(D2))[1]);
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 이차식으로 나눈 나머지와 일차식으로 나눈 나머지로 삼차식으로 나눈 나머지를 짓는다(나머지를
   * a(x-r)(x-s)+mx+b로 놓는 꼴). 공개한 three-divisions-in-a-row는 세 일차식의 나머지를 잇는다. */
  spec<[number, number, number, number, number, number]>({
    key: "quadratic-remainder-then-a-linear",
    format: "단답형",
    difficulty: "응용",
    title: "이차식과 일차식으로 나눈 나머지로 구하는 삼차식으로 나눈 나머지",
    ability: "problem_solving",
    plan: "삼차식으로 나눈 나머지를 이차식으로 나눈 꼴 a(x-r)(x-s)+mx+b로 놓고 남은 값으로 a를 구한다.",
    why: "나머지의 꼴을 이차식으로 나눈 나머지에 맞추어 놓아 미지수를 하나로 줄인다.",
    concepts: [3, 5],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "두 근 r, s와 남은 근 t는 -4~4, 나머지 mx+b는 m이 ±1~4, b가 -6~6, 이차항의 계수 k는 ±1~3",
      when: "r, s, t가 서로 다르다.",
      branch: "나머지의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            span(-4, 4),
            span(-4, 4),
            span(-4, 4),
            nonzero(4),
            span(-6, 6),
            nonzero(3),
          ),
          "quadratic-remainder-then-a-linear",
        ),
      test: (r, s, t, m, b, k) => {
        const R = expand([r, s]).times(k).plus(C(m, b));
        const cs = [0, 1, 2].map((e) => R.at("x", 2 - e).n);
        return (
          (r >= s && "같은 문항(순서)") ||
          (!distinct([r, s, t]) && "근이 겹침") ||
          (cs.some((c) => Math.abs(c) > 40) && "값이 큼")
        );
      },
      count: 4,
      twin: (r, s, t, m, b, k) => {
        const w = k * (t - r) * (t - s) + m * t + b;
        return shape([r, s, t], [m * r + b, m * s + b, w]);
      },
      same: (r, s, t, m, b, k) => {
        const w = k * (t - r) * (t - s) + m * t + b;
        return [points([r, s, t], [m * r + b, m * s + b, w])];
      },
    },
    make(r, s, t, m, b, k) {
      const R = C(m, b);
      const P1 = (t - r) * (t - s);
      const w = k * P1 + m * t + b;
      const ans = expand([r, s]).times(k).plus(R);
      return {
        branch: sign(k, "나머지의 이차항의 계수"),
        slots: [expand([r, s]).tex, R.tex, L(t), w, chain([r, s, t])],
        answer: `$${ans.tex}$`,
        steps: [
          `몫을 $Q(x)$, 나머지를 $R(x)$라 하면 $f(x)=${chain([r, s, t])}Q(x)+R(x)$이고 $R(x)$는 이차 이하의 식이다.`,
          `$${chain([r, s, t])}Q(x)$는 $${expand([r, s]).tex}$로 나누어떨어지므로 $R(x)$를 $${expand([r, s]).tex}$로 나눈 나머지도 $${R.tex}$이다. 따라서 $R(x)=a${chain([r, s])}${tail(R)}$로 놓을 수 있다.`,
          `$f(${t})=R(${t})=${w}$이므로 $${P1}a${sgn(m * t + b)}=${w}$이고 $a=${k}$이다.`,
          `따라서 구하는 나머지는 $${ans.tex}$이다.`,
        ],
      };
    },
    check([D2, R, d, w, D3]) {
      const rs = range(-9, 9).filter((v) => at(E(D2), "x", v) === 0);
      const t = root(d);
      need(rs.length === 2 && same(E(D3), zeros([...rs, t])));
      const P1 = (t - rs[0]) * (t - rs[1]);
      const left = int(w) - at(E(R), "x", t);
      need(left % P1 === 0);
      const a = left / P1;
      return res(plus(times(E(D2), poly([a])), E(R)), eq("a", a));
    },
  }),

  /* 새로운 것: 일차식을 곱한 (x-k)f(x)를 이차식으로 나눈 나머지 — 두 근에서의 값이 곱해진 값으로 바뀐다. 공개한
   * product-of-two-remainders는 두 다항식의 곱을 다룬다. */
  spec<[number, number, number, number, number]>({
    key: "remainder-of-a-linear-times-f",
    format: "단답형",
    difficulty: "응용",
    title: "일차식을 곱한 다항식을 이차식으로 나눈 나머지",
    ability: "understanding",
    plan: "g(x)=(x-k)f(x)의 두 근에서의 값을 구하고, 나머지를 ax+b로 놓아 연립한다.",
    why: "곱한 식의 값이 근마다 달리 곱해짐을 보고 나머지를 다시 정한다.",
    concepts: [1, 3],
    pre: [SYSTEM, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. 다항식 $@f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "두 근 r, s는 -4~4, 나머지 u, v는 ±1~6, 곱하는 일차식의 근 k는 -3~3",
      when: "k가 r, s와 다르고(두 조건을 모두 쓴다) 나머지의 계수가 정수이며 일차항이 0이 아니다.",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "나머지의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-4, 4), nonzero(6), span(-4, 4), nonzero(6), span(-3, 3)),
          "remainder-of-a-linear-times-f",
        ),
      test: (r, u, s, v, k) => {
        if (r >= s) return "같은 문항(순서)";
        if (k === r || k === s) return "곱하는 식이 한 조건을 지움";
        const l = line(r, (r - k) * u, s, (s - k) * v);
        return (
          (!l && "계수가 정수가 아님") ||
          (l![0] === 0 && "나머지가 상수") ||
          (Math.abs(l![0]) > 40 || Math.abs(l![1]) > 40 ? "값이 큼" : false)
        );
      },
      count: 4,
      twin: (r, u, s, v, k) => shape([r, s], [u, v], false, [k]),
      same: (r, u, s, v) => [points([r, s], [u, v])],
    },
    make(r, u, s, v, k) {
      const [gr, gs] = [(r - k) * u, (s - k) * v];
      const [m, b] = line(r, gr, s, gs)!;
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [L(r), u, L(s), v, lin(k), expand([r, s]).tex],
        answer: `$${texOf([m, b])}$`,
        steps: [
          `$g(x)=${lin(k)}f(x)$라 하면 나머지정리에 의해 $f(${r})=${u}$, $f(${s})=${v}$이다.`,
          `따라서 $g(${r})=${wrap(r - k)}\\times ${wrap(u)}=${gr}$, $g(${s})=${wrap(s - k)}\\times ${wrap(v)}=${gs}$이다.`,
          `$${expand([r, s]).tex}=${chain([r, s])}$이므로 $g(x)$를 이 식으로 나눈 나머지를 $ax+b$라 하면 $${ab(r)}=${gr}$, $${ab(s)}=${gs}$이다.`,
          `연립하면 $a=${m}$, $b=${b}$이므로 구하는 나머지는 $${texOf([m, b])}$이다.`,
        ],
      };
    },
    check([d1, u, d2, v, F, D]) {
      const [r, s] = [root(d1), root(d2)];
      need(same(E(D), zeros([r, s])));
      const g = (x: number, fx: number) => at(E(F), "x", x) * fx;
      const [gr, gs] = [g(r, int(u)), g(s, int(v))];
      const [a, b] = ints(
        [less(E(`${r}a+b`), gr), less(E(`${s}a+b`), gs)],
        ["a", "b"],
      );
      return res(
        poly([a, b]),
        eq(`g(${r})`, gr),
        eq(`g(${s})`, gs),
        eq("a", a),
      );
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 최고차항의 계수가 1인 삼차식을 «이차식으로 나눈 나머지»와 한 값으로 정한다(기본 서술형
   * cubic-from-two-zeros-and-a-value는 나머지가 0이다). */
  spec<[number, number, number, number, number, number, number]>({
    key: "cubic-from-a-remainder-and-a-value",
    format: "서술형",
    difficulty: "응용",
    title: "나머지와 한 값으로 정한 삼차식의 나머지",
    ability: "problem_solving",
    plan: "몫이 x-c임을 보아 f(x)=(x-r)(x-s)(x-c)+mx+b로 놓고, 주어진 값으로 c를 구한 뒤 나머지정리를 쓴다.",
    why: "나머지가 있는 나눗셈의 식에서 몫의 꼴을 최고차항의 계수로 정하고 값 하나로 남은 상수를 구한다.",
    concepts: [1, 3, 5],
    pre: [EXPAND, VALUE],
    prompt:
      "최고차항의 계수가 $1$인 삼차식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고 $f(@)=@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "두 근 r, s, 몫의 근 c, 값을 주는 t, 나누는 식의 근 q는 -4~4, 나머지 mx+b는 m이 ±1~3, b가 -5~5",
      when: "r, s, c, t, q가 서로 다르고 t, q는 0이 아니며, 나머지의 t에서의 값이 0이 아니고 f(-q)≠f(q)이다.",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "f(t), 답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            span(-4, 4),
            span(-4, 4),
            span(-4, 4),
            nonzero(3),
            span(-5, 5),
            nonzero(4),
            nonzero(4),
          ).map(
            ([r, s, c, m, b, t, q]) =>
              [r, s, m, b, t, (t - r) * (t - s) * (t - c) + m * t + b, q] as [
                number,
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "cubic-from-a-remainder-and-a-value",
        ),
      test: (r, s, m, b, t, w, q) => {
        if (r >= s) return "같은 문항(순서)";
        const P1 = (t - r) * (t - s);
        if (P1 === 0) return "값을 주는 곳이 근";
        const c = t - (w - m * t - b) / P1;
        const f = (x: number) => (x - r) * (x - s) * (x - c) + m * x + b;
        return (
          (!distinct([r, s, c, t, q]) && "값이 겹침") ||
          (m * t + b === 0 && "나머지를 빠뜨린 오류가 답에 이름") ||
          // 값을 주는 곳을 하나 옮기거나 부호를 바꾸어도 같은 값이면 그 조건이 답을 정하지 않는다(변조 시험).
          ([t + 1, t - 1, -t].some((x) => f(x) === w) &&
            "옮긴 곳의 값이 같음") ||
          (f(-q) === f(q) && "부호를 바꾼 오류가 답에 이름") ||
          (Math.abs(w) > 150 || Math.abs(f(q)) > 150 ? "값이 큼" : false)
        );
      },
      count: 4,
      twin: (r, s, m, b, t, w) => points([r, s, t], [m * r + b, m * s + b, w]),
      same: (r, s, m, b, t, w) => [
        points([r, s, t], [m * r + b, m * s + b, w]),
      ],
    },
    make(r, s, m, b, t, w, q) {
      const R = C(m, b);
      const P1 = (t - r) * (t - s);
      const Rt = m * t + b;
      const c = t - (w - Rt) / P1;
      const f = (x: number) => (x - r) * (x - s) * (x - c) + m * x + b;
      const out = f(q);
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [expand([r, s]).tex, R.tex, t, w, L(q)],
        answer: `$${out}$`,
        steps: [
          `$${expand([r, s]).tex}=${chain([r, s])}$이다.`,
          [
            `삼차식을 이차식으로 나눈 몫은 일차식이고 $f(x)$의 최고차항의 계수가 $1$이므로 몫을 $x-c$로 놓으면 $f(x)=${chain([r, s])}(x-c)${tail(R)}$이다.`,
            `몫을 일차식으로 놓았으나 최고차항의 계수가 $1$임을 쓰지 않았다.`,
            // 독립 검토 (나) 6: 몫 x-c를 쓰지 않고 계수를 문자로 놓아 연립하는 풀이도 같은 점수를 받는다.
            `$f(x)${minus(R.tex)}$가 $${chain([r, s])}$로 나누어떨어짐을 써서 $f(x)${minus(R.tex)}=${chain([r, s])}(x-c)$로 놓아도 된다. $f(x)=x^3+px^2+qx+d$로 놓고 $x=${r}$, $x=${s}$에서의 값(나머지의 값)과 $f(${t})=${w}$으로 세 식을 세웠으면 이 기준의 점수를 준다.`,
            `나머지를 빠뜨리고 $f(x)=${chain([r, s])}(x-c)$로 놓았다.`,
          ],
          [
            `$f(${t})=${w}$에서 $${wrap(t - r)}\\times ${wrap(t - s)}\\times (${t}-c)${sgn(Rt)}=${w}$이므로 $${t}-c=${(w - Rt) / P1}$, $c=${c}$이다.`,
            `$f(${t})=${w}$을 대입한 식을 세웠으나 $c$를 구하지 않았다.`,
            `$f(x)$를 전개한 식에 $x=${t}$를 대입하여 $c$를 구해도 된다. 계수를 문자로 놓은 세 식을 연립하여 $f(x)$의 계수를 모두 구했으면 이 기준의 점수를 준다.`,
            `$f(${t})$를 계산할 때 나머지에 $x=${t}$를 대입한 값 $${Rt}$를 빠뜨렸다.`,
          ],
          [
            `나머지정리에 의해 구하는 나머지는 $f(${q})=${wrap(q - r)}\\times ${wrap(q - s)}\\times ${wrap(q - c)}${sgn(m * q + b)}=${out}$이다.`,
            `나머지정리에 의해 $f(${q})$를 구하면 됨을 썼으나 값을 구하지 않았다.`,
            `$f(x)$를 전개한 뒤 조립제법으로 $${L(q)}$로 나누어 나머지를 구해도 된다.`,
            `$${L(q)}$로 나눈 나머지를 $f(${-q})=${f(-q)}$로 계산하였다.`,
          ],
          `따라서 구하는 나머지는 $${out}$이다.`,
        ],
      };
    },
    check([D, R, t, w, d]) {
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2 && same(E(D), zeros(rs)));
      const [T, W, q] = [int(t), int(w), root(d)];
      const P1 = (T - rs[0]) * (T - rs[1]);
      const left = W - at(E(R), "x", T);
      need(P1 !== 0 && left % P1 === 0);
      const c = T - left / P1;
      const f = plus(times(E(D), poly([1, -c])), E(R));
      const out = at(f, "x", q);
      return res(
        out,
        plus(times(zeros(rs), E("x-c")), E(R)),
        eq("c", c),
        eq(`f(${q})`, out),
      );
    },
  }),

  /* 새로운 것: 주어진 다항식을 일차식의 제곱으로 나눈 나머지를 조립제법 두 번으로 구한다. 공개한
   * powers-by-a-squared-linear는 x^n의 합을 (x-1)²으로 나누고 거듭제곱의 인수분해를 쓴다. */
  spec<[[number, number, number, number], number]>({
    key: "square-divisor-by-two-divisions",
    format: "서술형",
    difficulty: "응용",
    title: "조립제법을 두 번 써서 구하는 일차식의 제곱으로 나눈 나머지",
    ability: "problem_solving",
    plan: "x-a로 나눈 몫을 다시 x-a로 나누어 f(x)=(x-a)²Q₂(x)+r₂(x-a)+r₁의 꼴을 만든다.",
    why: "두 번의 나눗셈을 이어 붙여 제곱으로 나눈 꼴로 바꾸고 나머지를 정리한다.",
    concepts: [4],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)=@$를 $(@)^2$으로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "f(x)=x³+px²+qx+c(p, q는 -4~4, c는 -6~6), a는 ±1, ±2",
      when: "r₁=f(a), r₂(첫 몫의 a에서의 값)가 0이 아니고 서로 다르며 f(-a)≠f(a)이다(부호 오류 · 한 번 더 f를 나눈 오류가 답에 이르지 않는다).",
      branch: "나누는 일차식의 근이 양수 / 음수",
      load: "나머지의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-4, 4), span(-6, 6), [-2, -1, 1, 2]).map(
            ([p, q, c, a]) =>
              [[1, p, q, c], a] as [[number, number, number, number], number],
          ),
          "square-divisor-by-two-divisions",
        ),
      test: (cs, a) => {
        const { r1, r2, ans } = twice(cs, a);
        return (
          (r1 === 0 || r2 === 0 ? "나머지가 0인 단계" : false) ||
          (r1 === r2 && "두 나머지가 같음") ||
          (evalAt(cs, -a) === r1 && "부호 오류가 답에 이름") ||
          (ans.some((v) => Math.abs(v) > 60) && "값이 큼")
        );
      },
      count: 4,
      // f(y+a)의 계수(평행이동을 지운다). x를 -x로 바꾼 -f(-x)는 그 계수의 짝수 번째 부호를 바꾼 것이다.
      twin: (cs, a) => around(cs, a),
      same: (cs, a) => [`sq:${around(cs, a)}`],
    },
    make(cs, a) {
      const F = P.coef(cs);
      const { Q1, r1, r2, ans } = twice(cs, a);
      const ansTex = texOf(ans);
      const part = `${r2 === 1 ? "" : r2 === -1 ? "-" : r2}${lin(a)}${sgn(r1)}`;
      return {
        branch: sign(a, "나누는 일차식의 근"),
        slots: [F.tex, L(a)],
        answer: `$${ansTex}$`,
        steps: [
          `$f(x)$를 $${L(a)}$로 나눈 몫을 $Q(x)$, $Q(x)$를 다시 $${L(a)}$로 나눈 몫을 $P(x)$라 한다.`,
          [
            `조립제법으로 $f(x)$를 $${L(a)}$로 나누면 몫은 $Q(x)=${Q1.tex}$, 나머지는 $f(${a})=${r1}$이다.`,
            // 조립제법은 HC10106에서 배운다. 직접 나눈 풀이도 같은 점수를 받게 짝을 맞춘다(총괄 1 · 독립 검토 (나) 6).
            `$f(x)$를 $${L(a)}$로 나누는 계산(조립제법 또는 직접 나눗셈)을 시작했으나 몫과 나머지를 끝까지 구하지 않았다.`,
            // 재검토 4: «바로 나누었으면»은 계산이 틀려도 점수를 주는 말로 읽힌다 — 맞는 나머지를 얻었을 때로 좁힌다.
            // 나머지를 px+q로 놓는 풀이도 기준마다 짝을 둔다.
            `조립제법 대신 $f(x)$를 $${L(a)}$로 직접 나누거나, 나머지정리로 $f(${a})=${r1}$을 구하고 몫을 직접 나누어 구해도 같은 점수를 준다. $f(x)$를 $(${L(a)})^2$을 전개한 식으로 바르게 나누어 맞는 나머지를 얻었으면 이 기준과 다음 두 기준의 점수를 모두 준다. 나머지를 $px+q$로 놓는 풀이는 $f(${a})=${V("p").times(a).plus(V("q")).tex}=${r1}$을 세웠으면 이 기준의 점수를 준다.`,
            `조립제법에서 $${-a}$를 써서 $f(${-a})=${evalAt(cs, -a)}$을 나머지로 구하였다.`,
          ],
          [
            `$Q(x)$를 다시 $${L(a)}$로 나누면 나머지는 $Q(${a})=${r2}$이므로 $Q(x)=${lin(a)}P(x)${sgn(r2)}$이다.`,
            `$Q(x)$를 다시 $${L(a)}$로 나누어야 함을 썼으나 나머지를 구하지 않았다.`,
            `$Q(x)$를 $${L(a)}$로 조립제법 대신 직접 나누어 나머지 $${r2}$를 구해도 같은 점수를 준다. $f(x)$를 $(${L(a)})^2$을 전개한 식으로 직접 나누어 몫과 나머지를 구해도 된다. 나머지를 $px+q$로 놓는 풀이는 $f(x)-(px+q)$를 $${L(a)}$로 나눈 몫이 다시 $${L(a)}$로 나누어떨어짐을 써서 $p=${r2}$를 구했으면 이 기준의 점수를 준다.`,
            `$Q(x)$ 대신 $f(x)$를 한 번 더 $${L(a)}$로 나눈 것으로 보아 두 번째 나머지를 $${r1}$로 썼다.`,
          ],
          [
            `$f(x)=${lin(a)}Q(x)${sgn(r1)}=(${L(a)})^2P(x)${r2 > 0 ? "+" : ""}${part}$이므로 구하는 나머지는 $${part}$를 전개한 $${ansTex}$이다.`,
            // 재검토 6: 전개하지 않은 맞는 나머지는 만점이다.
            `$f(x)=(${L(a)})^2P(x)${r2 > 0 ? "+" : ""}${part}$로 나타냈으나 나머지를 전개하는 계산에서 틀렸다.`,
            `나머지를 $px+q$로 놓고 $f(x)-(px+q)$가 $(${L(a)})^2$으로 나누어떨어지도록 $p$, $q$를 정하거나, $(${L(a)})^2$을 전개한 식으로 직접 나눈 나머지를 써도 된다.`,
            `나머지를 $${texOf([r2, r1])}$로 썼다.`,
          ],
          `따라서 구하는 나머지는 $${ansTex}$이다.`,
        ],
      };
    },
    check([F, d]) {
      const a = root(d);
      const f = E(F);
      const [Q1, r1] = divide(f, poly([1, -a]));
      const r2 = at(Q1, "x", a);
      return res(
        divide(f, power2(a))[1],
        eq(`f(${a})`, int(r1)),
        eq(`Q(${a})`, r2),
        divide(f, power2(a))[1],
      );
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 공통인 인수가 있는 두 이차식으로 나눈 나머지로 세 일차식의 곱으로 나눈 나머지를 구한다. 공통인
   * 근에서 두 나머지가 같은지 보고(조건 해석 1), 나머지를 a(x-r)(x-s)+R₁로 놓는다(조건 해석 2). */
  spec<[number, number, number, number, number, number]>({
    key: "two-quadratics-sharing-a-factor",
    format: "객관식",
    // 독립 검토(나) 9: 둘째 나머지에 값 하나를 넣는 것 말고는 응용인 quadratic-remainder-then-a-linear와 같아 응용으로 둔다.
    difficulty: "응용",
    title: "공통인 인수가 있는 두 이차식으로 나눈 나머지",
    ability: "problem_solving",
    plan: "두 나누는 식의 공통인 근에서 나머지가 같음을 보고, 세 근에서의 값으로 삼차식으로 나눈 나머지를 정한다.",
    why: "두 나머지의 정보가 겹치는 자리를 가려내고, 나머지의 꼴을 한 나머지에 맞추어 놓아야 한다.",
    concepts: [3, 5],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "세 근 r, s(공통), t는 -3~3, 첫 나머지 mx+b는 m이 ±1~4, b가 -5~5, 둘째 나머지의 일차항의 계수 n은 ±1~4",
      when: "두 나머지가 서로 다르고, 답이 이차식이며 정수 계수이고, 실제 잘못 가운데 넷 이상이 서로 다르다.",
      branch: "답의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            span(-3, 3),
            nonzero(4),
            span(-5, 5),
            nonzero(4),
          ),
          "two-quadratics-sharing-a-factor",
        ),
      test: (r, s, t, m, b, n) => {
        if (!distinct([r, s, t])) return "근이 겹침";
        const sh = shared(r, s, t, m, b, n);
        if (!sh) return "답이 정수 계수가 아님";
        return (
          (n === m && "두 나머지가 같음") ||
          (sh.ans[0] === 0 && "답이 일차식") ||
          (sh.ans.some((v) => Math.abs(v) > 30) && "값이 큼") ||
          (sh.wrong.length < 4 && "오답이 겹침")
        );
      },
      count: 4,
      twin: (r, s, t, m, b, n) => {
        const sh = shared(r, s, t, m, b, n)!;
        return shape([r, s, t], sh.vs);
      },
      same: (r, s, t, m, b, n) => [
        points([r, s, t], shared(r, s, t, m, b, n)!.vs),
      ],
    },
    make(r, s, t, m, b, n) {
      const { R1, R2, vs, a, ans, wrong } = shared(r, s, t, m, b, n)!;
      return {
        branch: sign(a, "답의 이차항의 계수"),
        slots: [
          expand([r, s]).tex,
          R1.tex,
          expand([s, t]).tex,
          R2.tex,
          chain([r, s, t]),
        ],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$${expand([r, s]).tex}=${chain([r, s])}$, $${expand([s, t]).tex}=${chain([s, t])}$이므로 두 나누는 식은 $${L(s)}$를 함께 인수로 갖는다. 두 나머지에 $x=${s}$를 대입하면 모두 $${vs[1]}$이므로 $f(${s})=${vs[1]}$이고, $f(${r})=${vs[0]}$, $f(${t})=${vs[2]}$이다.`,
          `$f(x)$를 $${chain([r, s, t])}$로 나눈 몫을 $Q(x)$, 나머지를 $R(x)$라 하면 $f(x)=${chain([r, s, t])}Q(x)+R(x)$이다. $${chain([r, s, t])}Q(x)$는 $${chain([r, s])}$로 나누어떨어지므로 $R(x)$를 $${chain([r, s])}$로 나눈 나머지는 $f(x)$의 나머지와 같은 $${R1.tex}$이다. 따라서 $R(x)=a${chain([r, s])}${tail(R1)}$로 놓을 수 있다.`,
          `$f(${t})=R(${t})=${vs[2]}$에서 $${wrap(t - r)}\\times ${wrap(t - s)}\\times a${sgn(value(R1, t))}=${vs[2]}$, 즉 $${(t - r) * (t - s)}a${sgn(value(R1, t))}=${vs[2]}$이므로 $a=${a}$이고, 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
        wrong,
      };
    },
    check([D1, R1, D2, R2, D3]) {
      const r1 = range(-9, 9).filter((v) => at(E(D1), "x", v) === 0);
      const r2 = range(-9, 9).filter((v) => at(E(D2), "x", v) === 0);
      const s = r1.filter((v) => r2.includes(v));
      need(s.length === 1);
      need(
        at(E(R1), "x", s[0]) === at(E(R2), "x", s[0]),
        "공통인 근에서 두 나머지가 다릅니다.",
      );
      const rs = [...new Set([...r1, ...r2])];
      need(rs.length === 3 && same(E(D3), zeros(rs)));
      const vs = rs.map((v) =>
        r1.includes(v) ? at(E(R1), "x", v) : at(E(R2), "x", v),
      );
      const [A, B, Cc] = ints(
        rs.map((v, i) => less(E(`${v * v}a${sgn(v)}b+c`), vs[i])),
        ["a", "b", "c"],
      );
      return res(poly([A, B, Cc]), eq(`f(${s[0]})`, at(E(R1), "x", s[0])));
    },
  }),

  /* 새로운 것: f(x²)을 일차식의 곱으로 나눈 나머지 — 근을 제곱한 값에서의 f의 값을 써야 한다(조건 해석 1: x²에
   * 넣는 값, 조건 해석 2: 나머지를 다시 짓기). 공개한 유형은 모두 f(x)를 그대로 나눈다. */
  spec<[number, number, number, number]>({
    key: "remainder-of-f-of-x-squared",
    format: "객관식",
    // 독립 검토(나) 9: f(x²)에 근을 넣는 판단 하나뿐이라 응용으로 둔다(총괄 4).
    difficulty: "응용",
    title: "f(x²)을 이차식으로 나눈 나머지",
    ability: "understanding",
    plan: "f(x²)에 나누는 식의 두 근을 넣으면 f(r²), f(s²)이 되고, 이 값은 주어진 나머지에서 얻는다.",
    why: "$x^2$ 자리에 들어가는 값을 가려 주어진 나머지와 잇고, 두 값으로 나머지를 다시 지어야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. 다항식 $f(x^2)$을 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      // 열쇠가 두 근의 제곱만 쓰게 된 뒤(재검토 7) -3~3으로는 갈래마다 둘을 채우지 못해 근을 -4~4로 넓힌다.
      domain: "두 근 r, s는 -4~4에서 |r|≠|s|, 나머지 mx+b는 m이 ±1~4, b가 -6~6",
      when: "답의 일차항이 0이 아니고, 실제 잘못 넷 이상이 서로 다르다.",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-4, 4), nonzero(4), span(-6, 6)),
          "remainder-of-f-of-x-squared",
        ),
      test: (r, s, m, b) => {
        if (r >= s || Math.abs(r) === Math.abs(s))
          return "같은 문항이거나 제곱이 같음";
        const { ans, wrong } = squared(r, s, m, b);
        return (
          (ans[0] === 0 && "답이 상수") ||
          (ans.some((v) => Math.abs(v) > 40) && "값이 큼") ||
          (wrong.length < 4 && "오답이 겹침")
        );
      },
      count: 4,
      // 재검토 7: 두 나누는 식이 같으면 나머지를 몇 배 하고 상수를 더한 것만 다르다(67 · 70). 둘째 나누는 식의 근의
      // 부호를 바꾸어도 첫 나누는 식과 풀이가 같다(68 · 69) — 열쇠는 첫 나누는 식의 두 근 r², s²만 쓴다.
      twin: (r, s) => `${[r * r, s * s].sort((x, y) => x - y)}`,
      same: (r, s, m, b) => [
        points([r * r, s * s], [m * r * r + b, m * s * s + b]),
      ],
    },
    make(r, s, m, b) {
      const R = C(m, b);
      const { ans, wrong } = squared(r, s, m, b);
      const [u, v] = [m * r * r + b, m * s * s + b];
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [expand([r * r, s * s]).tex, R.tex, expand([r, s]).tex],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$${expand([r * r, s * s]).tex}=${chain([r * r, s * s])}$이므로 $f(${r * r})=${u}$, $f(${s * s})=${v}$이다.`,
          `$g(x)=f(x^2)$이라 하면 $${expand([r, s]).tex}=${chain([r, s])}$이고 $g(${r})=f(${r * r})=${u}$, $g(${s})=f(${s * s})=${v}$이다.`,
          `$g(x)$를 $${expand([r, s]).tex}$로 나눈 나머지를 $ax+b$라 하면 $${ab(r)}=${u}$, $${ab(s)}=${v}$이므로 $a=${ans[0]}$, $b=${ans[1]}$이다. 따라서 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
        wrong,
      };
    },
    check([D1, R, D2]) {
      const roots = range(-9, 9).filter((v) => at(E(D2), "x", v) === 0);
      need(roots.length === 2);
      const g = put(E(R), "x", E("x^2"));
      // f(x²)=D1(x²)Q(x²)+R(x²)이고 D1(x²)은 D2로 나누어떨어진다.
      need(isNil(divide(put(E(D1), "x", E("x^2")), E(D2))[1]));
      return res(divide(g, E(D2))[1]);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 나머지만 아는 f(x)의 제곱 {f(x)}²을 같은 이차식으로 나눈 나머지(조건 해석 1: 제곱한 값, 조건
   * 해석 2: 나머지를 다시 짓기). 공개한 product-of-two-remainders는 서로 다른 두 식의 곱이다. */
  spec<[number, number, number, number]>({
    key: "remainder-of-the-square-of-f",
    format: "단답형",
    // 독립 검토(다) 2.4: 두 값을 제곱해 일차식을 정하면 끝나 응용으로 둔다(총괄 4).
    difficulty: "응용",
    title: "{f(x)}²을 이차식으로 나눈 나머지",
    ability: "problem_solving",
    plan: "두 근에서 f의 값을 제곱한 값을 구해 나머지를 다시 정한다.",
    why: "나머지 그대로를 제곱하면 이차식이 되므로, 근에서의 값으로 일차 이하의 나머지를 다시 지어야 한다.",
    concepts: [1, 3],
    pre: [FACTOR, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $\\{f(x)\\}^2$을 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain: "두 근 r, s는 -4~4, 나머지 mx+b는 m이 ±1~3, b가 -6~6",
      when: "두 근에서의 값의 합이 0이 아니어서(제곱한 값이 같지 않다) 답의 일차항이 0이 아니다.",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 80 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(-4, 4), nonzero(3), span(-6, 6)),
          "remainder-of-the-square-of-f",
        ),
      test: (r, s, m, b) => {
        if (r >= s) return "같은 문항(순서)";
        const [u, v] = [m * r + b, m * s + b];
        const l = line(r, u * u, s, v * v)!;
        return (
          (u + v === 0 && "제곱한 값이 같음") ||
          (u === 0 || v === 0 ? "값이 0" : false) ||
          (l.some((x) => Math.abs(x) > 80) && "값이 큼")
        );
      },
      count: 4,
      twin: (r, s, m, b) => points([r, s], [m * r + b, m * s + b]),
      same: (r, s, m, b) => [points([r, s], [m * r + b, m * s + b])],
    },
    make(r, s, m, b) {
      const R = C(m, b);
      const [u, v] = [m * r + b, m * s + b];
      const ans = line(r, u * u, s, v * v)!;
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [expand([r, s]).tex, R.tex, expand([r, s]).tex],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$${expand([r, s]).tex}=${chain([r, s])}$이므로 $f(${r})=${run([m, b], r)}$, $f(${s})=${run([m, b], s)}$이다.`,
          `$g(x)=\\{f(x)\\}^2$이라 하면 $g(${r})=${wrap(u)}^2=${u * u}$, $g(${s})=${wrap(v)}^2=${v * v}$이다. $(${R.tex})^2$은 이차식이므로 그대로 나머지가 될 수 없다.`,
          `$g(x)$를 $${expand([r, s]).tex}$로 나눈 나머지를 $ax+b$라 하면 $${ab(r)}=${u * u}$, $${ab(s)}=${v * v}$이므로 $a=${ans[0]}$, $b=${ans[1]}$이다.`,
          `따라서 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
      };
    },
    check([D, R, D2]) {
      need(same(E(D), E(D2)));
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2);
      const vs = rs.map((v) => at(E(R), "x", v) ** 2);
      const l = line(rs[0], vs[0], rs[1], vs[1]);
      need(l !== undefined);
      return res(poly(l!), eq(`g(${rs[0]})`, vs[0]), eq(`g(${rs[1]})`, vs[1]));
    },
  }),

  /* 새로운 것: x³=1(또는 x³=-1)을 이용해 x²+x+1(또는 x²-x+1)로 나눈 나머지를 구한다 — 지수를 3으로 나눈 나머지
   * (x²-x+1이면 몫의 홀짝까지)로 경우를 나눈다. 공개한 treat-the-square-as-one-letter는 x²을 한 문자로 본다. */
  spec<[number, number, number, number, number]>({
    key: "powers-over-a-cube-root-quadratic",
    format: "단답형",
    difficulty: "심화하",
    title: "x³-1, x³+1의 인수로 나눈 나머지",
    ability: "problem_solving",
    plan: "$x^3-1=(x-1)(x^2+x+1)$(또는 $x^3+1=(x+1)(x^2-x+1)$)로 $x^3$을 나눈 나머지를 정하고, 지수를 $3$으로 나누어 줄인다.",
    // 난도 근거는 plainMath가 맨 숫자만 수식으로 감싼다 — 식은 통째로 $…$로 쓴다(독립 검토 (라)).
    why: "지수를 $3$으로 나눈 나머지로 경우를 나누고(나누는 식이 $x^2-x+1$이면 몫의 홀짝까지), 남은 $x^2$을 다시 줄여야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, "m1-01-01-c5"],
    prompt: "다항식 $@$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "f(x)=x^n+ax^k+c(n은 7~20, k는 2~n-1, a는 ±1~3, c는 -4~4), 나누는 식은 x²+x+1 또는 x²-x+1",
      when: "답의 일차항이 0이 아니다.",
      branch: "나누는 식이 x²+x+1 / x²-x+1",
      load: "답의 계수의 절댓값 10 이하",
      each: () =>
        spread(
          grid(
            span(7, 20),
            span(2, 19),
            nonzero(3),
            span(-4, 4),
            [0, 1],
          ).filter(([n, k]) => k < n),
          "powers-over-a-cube-root-quadratic",
        ),
      test: (n, k, a, c, j) => {
        const ans = cubeRest(n, k, a, c, j).ans;
        return (
          (ans[0] === 0 && "답이 상수") ||
          (ans.some((v) => Math.abs(v) > 10) && "값이 큼")
        );
      },
      count: 8,
      // 답은 n, k를 3(또는 6)으로 나눈 나머지에만 기댄다.
      twin: (n, k, a, c, j) =>
        `${j}|${n % (j ? 6 : 3)}|${k % (j ? 6 : 3)}|${a}|${c}`,
      same: (n, k, a, c, j) => [
        `c3:${j}|${n % (j ? 6 : 3)}|${k % (j ? 6 : 3)}|${a}|${c}`,
      ],
    },
    make(n, k, a, c, j) {
      const { F, D, ans, lines } = cubeRest(n, k, a, c, j);
      return {
        branch: j ? "나누는 식이 x²-x+1" : "나누는 식이 x²+x+1",
        slots: [F, D],
        answer: `$${texOf(ans)}$`,
        steps: lines,
      };
    },
    check([F, D]) {
      return res(divide(E(F), E(D))[1]);
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: f+g, f-g의 나머지에서 두 근에서의 f, g의 값을 풀어 곱 fg의 나머지를 구한다(조건 해석 1: 합과 차를
   * 풀기, 조건 해석 2: 곱의 나머지를 다시 짓기). 공개한 product-of-two-remainders는 f, g의 나머지가 주어진다. */
  spec<[number, number, number, number, number, number]>({
    key: "sum-and-difference-then-product",
    format: "서술형",
    // 재검토 7: 합과 차에서 두 값을 구해 곱하고 일차식을 정할 뿐 경우 나누기가 없다 — 응용으로 내린다.
    difficulty: "응용",
    title: "합과 차의 나머지로 구하는 곱의 나머지",
    ability: "problem_solving",
    plan: "두 근에서 f+g, f-g의 값을 구해 f, g의 값을 풀고, 곱의 값으로 나머지를 다시 정한다.",
    why: "합과 차의 정보를 각 다항식의 값으로 풀어야 하고, 곱의 나머지는 나머지끼리의 곱이 아니라 근에서의 값으로 다시 지어야 한다.",
    concepts: [1, 3],
    pre: [SYSTEM, VALUE],
    prompt:
      "두 다항식 $f(x)$, $g(x)$에 대하여 $f(x)+g(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $f(x)-g(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)g(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "두 근 r, s는 -3~3, 두 근에서의 f, g의 값은 -5~5",
      when: "f, g, f+g, f-g, fg의 나머지가 모두 정수 계수이고, fg의 나머지의 일차항이 0이 아니며, 곱 대신 f²-g²을 쓴 오류가 답에 이르지 않는다.",
      branch: "곱의 나머지의 일차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            nonzero(5),
            nonzero(5),
            nonzero(5),
            nonzero(5),
          ),
          "sum-and-difference-then-product",
        ),
      test: (r, s, fr, fs, gr, gs) => {
        if (r >= s) return "같은 문항(순서)";
        const lines = [
          line(r, fr, s, fs),
          line(r, gr, s, gs),
          line(r, fr + gr, s, fs + gs),
          line(r, fr - gr, s, fs - gs),
          line(r, fr * gr, s, fs * gs),
        ];
        if (lines.some((l) => !l)) return "계수가 정수가 아님";
        const ans = lines[4]!;
        return (
          (ans[0] === 0 && "답이 상수") ||
          (ans.some((v) => Math.abs(v) > 40) && "값이 큼") ||
          (fr * gr === fr * fr - gr * gr && fs * gs === fs * fs - gs * gs
            ? "f²-g² 오류가 답에 이름"
            : false) ||
          (fr === gr && fs === gs && "f와 g가 같은 값")
        );
      },
      count: 4,
      // f와 g를 맞바꾸거나 g를 -g로 바꾸면(두 나머지가 서로 바뀜) 같은 문항이다.
      twin: (r, s, fr, fs, gr, gs) =>
        least(
          ...[
            [gr, gs],
            [-gr, -gs],
          ].flatMap((g) => [
            points([r, s], [fr, fs, ...g].slice(0, 2)) + points([r, s], g),
            points([r, s], g) + points([r, s], [fr, fs]),
          ]),
        ),
      same: (r, s, fr, fs, gr, gs) => [points([r, s], [fr + gr, fs + gs])],
    },
    make(r, s, fr, fs, gr, gs) {
      const D = expand([r, s]).tex;
      const R1 = C(...line(r, fr + gr, s, fs + gs)!);
      const R2 = C(...line(r, fr - gr, s, fs - gs)!);
      const Rf = texOf(line(r, fr, s, fs)!);
      const Rg = texOf(line(r, gr, s, gs)!);
      const [pr, ps] = [fr * gr, fs * gs];
      const ans = line(r, pr, s, ps)!;
      return {
        branch: sign(ans[0], "곱의 나머지의 일차항의 계수"),
        slots: [D, R1.tex, D, R2.tex, D],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$${D}=${chain([r, s])}$이므로 $x=${r}$, $x=${s}$에서의 값을 구한다.`,
          [
            `$f(${r})+g(${r})=${fr + gr}$, $f(${r})-g(${r})=${fr - gr}$이므로 $f(${r})=${fr}$, $g(${r})=${gr}$이고, 같은 방법으로 $f(${s})+g(${s})=${fs + gs}$, $f(${s})-g(${s})=${fs - gs}$에서 $f(${s})=${fs}$, $g(${s})=${gs}$이다.`,
            `$x=${r}$, $x=${s}$에서 $f(x)+g(x)$, $f(x)-g(x)$의 값을 구했으나 $f$, $g$의 값을 풀지 않았다.`,
            // 독립 검토 (다) 2.2: f, g의 값을 따로 구하지 않는 풀이도 같은 점수를 받는다.
            `두 나머지를 더하고 빼어 $f(x)$, $g(x)$의 나머지 $${Rf}$, $${Rg}$를 먼저 구한 뒤 대입해도 된다. $4f(x)g(x)=\\{f(x)+g(x)\\}^2-\\{f(x)-g(x)\\}^2$을 써서 $f(${r})g(${r})$, $f(${s})g(${s})$를 바로 구해도 이 기준과 다음 기준의 점수를 준다.`,
            `두 식을 더한 뒤 $2$로 나누지 않아 $f(${r})=${2 * fr}$로 구하였다.`,
          ],
          [
            `따라서 $f(${r})g(${r})=${wrap(fr)}\\times ${wrap(gr)}=${pr}$, $f(${s})g(${s})=${wrap(fs)}\\times ${wrap(gs)}=${ps}$이다.`,
            `한 근에서의 곱의 값만 구하였다.`,
            `$f(x)$, $g(x)$의 나머지끼리 곱한 식을 $${D}$로 나눈 나머지로 구해도 된다.`,
            `곱의 값 대신 $\\{f(x)+g(x)\\}\\{f(x)-g(x)\\}$의 값 $${(fr + gr) * (fr - gr)}$, $${(fs + gs) * (fs - gs)}$을 썼다.`,
          ],
          [
            `$f(x)g(x)$를 $${D}$로 나눈 나머지를 $ax+b$라 하면 $${ab(r)}=${pr}$, $${ab(s)}=${ps}$이므로 $a=${ans[0]}$, $b=${ans[1]}$이다.`,
            `나머지를 $ax+b$로 놓고 두 식을 세웠으나 연립하지 않았다.`,
            `$x=${r}$, $x=${s}$에서 각각 $${pr}$, $${ps}$가 되는 일차식을 바로 구하거나, $f(x)$, $g(x)$의 나머지끼리 곱한 이차식을 $${D}$로 직접 나눈 나머지를 구해도 된다.`,
            `두 식을 변끼리 뺄 때 부호를 잘못하여 $a=${-ans[0]}$로 구하였다.`,
          ],
          `따라서 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
      };
    },
    check([D, S1, D2, S2, D3]) {
      need(same(E(D), E(D2)) && same(E(D), E(D3)));
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2);
      const f = rs.map((v) => (at(E(S1), "x", v) + at(E(S2), "x", v)) / 2);
      const g = rs.map((v) => (at(E(S1), "x", v) - at(E(S2), "x", v)) / 2);
      const p = rs.map((_, i) => f[i] * g[i]);
      const l = line(rs[0], p[0], rs[1], p[1]);
      need(l !== undefined);
      return res(
        poly(l!),
        [
          eq(`f(${rs[0]})`, f[0]),
          eq(`g(${rs[0]})`, g[0]),
          eq(`f(${rs[1]})`, f[1]),
          eq(`g(${rs[1]})`, g[1]),
        ],
        [
          eq(`f(${rs[0]})g(${rs[0]})`, p[0]),
          eq(`f(${rs[1]})g(${rs[1]})`, p[1]),
        ],
        [eq("a", l![0]), eq("b", l![1])],
      );
    },
  }),

  /* 새로운 것: (x-r)²으로 나눈 나머지와 x-s로 나눈 나머지로 (x-r)²(x-s)로 나눈 나머지를 짓는다(조건 해석 1: 나머지를
   * a(x-r)²+R₁로 놓기, 조건 해석 2: 남은 값으로 a). 응용 단답형 quadratic-remainder-then-a-linear는 서로 다른 두 근이다. */
  spec<[number, number, number, number, number]>({
    key: "square-remainder-then-a-linear",
    format: "서술형",
    // 재검토 7: R=a(x-r)²+(주어진 나머지)로 놓고 값 하나를 넣는 절차가 응용인 quadratic-remainder-then-a-linear와
    // 같다 — 응용으로 내린다(심화하 서술형에는 유형 셋이 남는다).
    difficulty: "응용",
    title:
      "일차식의 제곱과 일차식으로 나눈 나머지로 구하는 삼차식으로 나눈 나머지",
    ability: "problem_solving",
    plan: "나머지를 a(x-r)²+R₁(x)로 놓고, x=s를 대입한 값으로 a를 구한다.",
    why: "삼차식으로 나눈 나머지를 다시 $(x-r)^2$으로 나눈 나머지가 $R_1(x)$임을 보아 꼴을 정하고, 남은 조건으로 미지수를 정해야 한다.",
    concepts: [3, 4],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $(@)^2$으로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "r는 ±1~3, s는 -3~3, 나머지 mx+b는 m이 ±1~4, b가 -6~6, 이차항의 계수 k는 ±1~3",
      when: "r≠0(제곱의 계산 오류가 답과 다르다), r≠s이다.",
      branch: "나머지의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(4),
            span(-6, 6),
            span(-3, 3),
            nonzero(3),
          ).map(
            ([r, m, b, s, k]) =>
              [r, m, b, s, k * (s - r) ** 2 + m * s + b] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "square-remainder-then-a-linear",
        ),
      test: (r, m, b, s, w) => {
        if (r === s) return "같은 근";
        const k = (w - m * s - b) / (s - r) ** 2;
        const ans = expand([r, r]).times(k).plus(C(m, b));
        return (
          [2, 1, 0].some((e) => Math.abs(ans.at("x", e).n) > 40) && "값이 큼"
        );
      },
      count: 4,
      twin: (r, m, b, s, w) =>
        least(
          `${m}|${m * r + b}|${s - r}|${w}`,
          `${-m}|${m * r + b}|${r - s}|${w}`,
        ),
      same: (r, m, b, s, w) => [
        `sq1:${least(`${m}|${m * r + b}|${s - r}|${w}`, `${-m}|${m * r + b}|${r - s}|${w}`)}`,
      ],
    },
    make(r, m, b, s, w) {
      const R = C(m, b);
      const Rs = m * s + b;
      const k = (w - Rs) / (s - r) ** 2;
      const ans = expand([r, r]).times(k).plus(R);
      const bad = X.pow(2)
        .plus(X.times(2 * r))
        .plus(r * r)
        .times(k)
        .plus(R);
      const sq = `(${L(r)})^2`;
      return {
        branch: sign(k, "나머지의 이차항의 계수"),
        slots: [L(r), R.tex, L(s), w, cubeDiv(r, s)],
        answer: `$${ans.tex}$`,
        steps: [
          `몫을 $Q(x)$, 나머지를 $R(x)$라 하면 $f(x)=${cubeDiv(r, s)}Q(x)+R(x)$이고 $R(x)$는 이차 이하의 식이다.`,
          [
            `$${cubeDiv(r, s)}Q(x)$는 $${sq}$으로 나누어떨어지므로 $R(x)$를 $${sq}$으로 나눈 나머지는 $${R.tex}$이다. 따라서 $R(x)=a${sq}${tail(R)}$로 놓을 수 있다.`,
            `$R(x)$가 이차 이하의 식임을 밝혔으나 꼴을 정하지 않았다.`,
            `$R(x)=px^2+qx+c$로 놓고 $${sq}$으로 나눈 나머지가 $${R.tex}$임을 써서 $q$, $c$를 $p$로 나타내도 된다.`,
            // 마지막 재검토 고칠 흠 3: a(x-r)(x-s)로 놓으면 x=s에서 a가 지워져 R(s)와 모순이다 — 제곱을 빠뜨려
            // a가 정해지고 정답과 다른 일차식이 되는 잘못으로.
            `$R(x)=a${lin(r)}${tail(R)}$로 놓아 제곱을 빠뜨렸다.`,
          ],
          [
            `$f(${s})=${w}$이므로 $R(${s})=${w}$이고, $${(s - r) ** 2}a${sgn(Rs)}=${w}$에서 $a=${k}$이다.`,
            `$f(${s})=${w}$을 대입한 식을 세웠으나 $a$를 구하지 않았다.`,
            // 마지막 글 고침 3: 첫째 기준의 $px^2+qx+c$ 풀이의 짝을 둔다(그 풀이에서 $a$와 같은 일을 하는 것은 $p$).
            `$R(x)$를 전개한 식에 $x=${s}$를 대입하여 $a$를 구해도 된다. 첫째 기준에서 $R(x)=px^2+qx+c$로 놓았으면 $R(${s})=${w}$에서 $p$의 값을 구해도 이 기준의 점수를 준다.`,
            `$(${s}-${wrap(r)})^2$을 $${wrap(s)}^2-${wrap(r)}^2=${s * s - r * r}$로 계산하였다.`,
          ],
          [
            `따라서 $R(x)=${k === 1 ? "" : k === -1 ? "-" : k}${sq}${tail(R)}$이고, 전개하면 $${ans.tex}$이다.`,
            // 전개하지 않은 꼴도 만점 대안이므로 부분 점수는 전개하다 틀린 경우로 둔다(독립 검토 (다) 2.2).
            `$a$의 값을 넣었으나 $R(x)$를 전개하는 계산에서 틀렸다.`,
            `$R(x)$를 전개하지 않은 꼴로 답해도 된다. $px^2+qx+c$로 놓은 풀이는 구한 $p$로 $q$, $c$를 정해 나머지를 나타내면 된다.`,
            `$${sq}$을 전개할 때 일차항의 부호를 반대로 하여 $${bad.tex}$로 썼다.`,
          ],
          `따라서 구하는 나머지는 $${ans.tex}$이다.`,
        ],
      };
    },
    check([d1, R, d2, w, d3]) {
      const [r, s] = [root(d1), root(d2)];
      need(same(E(d3), times(power2(r), poly([1, -s]))));
      const left = int(w) - at(E(R), "x", s);
      need(left % (s - r) ** 2 === 0);
      const a = left / (s - r) ** 2;
      const ans = plus(times(power2(r), poly([a])), E(R));
      return res(ans, plus(times(E("a"), power2(r)), E(R)), eq("a", a), ans);
    },
  }),

  /* ── 심화중 · 객관식 ──
   * 새로운 것: 몫을 다시 나눈 나머지로 (x-r)²으로 나눈 나머지를 만들고(조건 해석 1), 다른 일차식의 나머지로
   * (x-r)²(x-s)로 나눈 나머지까지 넓힌다(조건 해석 2). 공개한 three-divisions-in-a-row는 서로 다른 세 일차식이다. */
  spec<[number, number, number, number, number]>({
    key: "quotient-chain-then-a-linear",
    format: "객관식",
    difficulty: "심화중",
    title: "몫을 다시 나눈 나머지와 다른 일차식의 나머지",
    ability: "problem_solving",
    plan: "몫의 나눗셈을 대입해 (x-r)²으로 나눈 나머지 v(x-r)+u를 얻고, 나머지를 a(x-r)²+v(x-r)+u로 놓아 x=s의 값으로 a를 구한다.",
    why: "두 나눗셈을 이어 $(x-r)^2$으로 나눈 나머지를 만들어야 하고, 이것을 삼차식으로 나눈 나머지의 꼴로 다시 써야 한다.",
    concepts: [3, 4],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이고, $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain: "r는 ±1~3, s는 -3~3, u는 ±1~8, v는 ±1~5, 이차항의 계수 k는 ±1~3",
      when: "r≠s이고, 실제 잘못 넷 이상이 정수 계수로 서로 다르다.",
      branch: "답의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(8), nonzero(5), span(-3, 3), nonzero(3)).map(
            ([r, u, v, s, k]) =>
              [r, u, v, s, k * (s - r) ** 2 + v * (s - r) + u] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "quotient-chain-then-a-linear",
        ),
      test: (r, u, v, s, w) => {
        if (r === s) return "같은 근";
        const c = chainExt(r, u, v, s, w);
        return (
          (c.ans.some((x) => Math.abs(x) > 40) && "값이 큼") ||
          (c.wrong.length < 4 && "오답이 모자람") ||
          (c.passing < 1 && "두 값만 맞춘 오답이 없음")
        );
      },
      count: 4,
      twin: (r, u, v, s, w) =>
        least(`${u}|${v}|${s - r}|${w}`, `${u}|${-v}|${r - s}|${w}`),
      same: (r, u, v, s, w) => [
        `ch:${least(`${u}|${v}|${s - r}|${w}`, `${u}|${-v}|${r - s}|${w}`)}`,
      ],
    },
    make(r, u, v, s, w) {
      const { k, R1, ans, wrong } = chainExt(r, u, v, s, w);
      const sq = `(${L(r)})^2`;
      return {
        branch: sign(k, "답의 이차항의 계수"),
        slots: [L(r), u, L(r), v, L(s), w, cubeDiv(r, s)],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$Q(x)=${lin(r)}P(x)${sgn(v)}$이므로 $f(x)=${lin(r)}Q(x)${sgn(u)}=${sq}P(x)${v > 0 ? "+" : ""}${v === 1 ? "" : v === -1 ? "-" : v}${lin(r)}${sgn(u)}$이고, $f(x)$를 $${sq}$으로 나눈 나머지는 $${R1.tex}$이다.`,
          `$f(x)$를 $${cubeDiv(r, s)}$로 나눈 나머지를 $R(x)$라 하면, $R(x)$를 $${sq}$으로 나눈 나머지도 $${R1.tex}$이므로 $R(x)=a${sq}${tail(R1)}$로 놓을 수 있다.`,
          // 계수가 1이고 더하는 수가 0이면 «a=-1이므로 a=-1»로 되풀이된다(독립 검토 (다) 2.3: 242).
          (s - r) ** 2 === 1 && value(R1, s) === 0
            ? `$f(${s})=R(${s})=${w}$에서 $a=${k}$이고, 구하는 나머지는 $${texOf(ans)}$이다.`
            : `$f(${s})=R(${s})=${w}$에서 $${(s - r) ** 2}a${sgn(value(R1, s))}=${w}$이므로 $a=${k}$이고, 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
        wrong,
      };
    },
    check([d1, u, d2, v, d3, w, d4]) {
      const r = root(d1);
      const s = root(d3);
      need(root(d2) === r && same(E(d4), times(power2(r), poly([1, -s]))));
      const R1 = poly([int(v), int(u) - int(v) * r]);
      const left = int(w) - at(R1, "x", s);
      need(left % (s - r) ** 2 === 0);
      return res(
        plus(times(power2(r), poly([left / (s - r) ** 2])), R1),
        eq("a", left / (s - r) ** 2),
      );
    },
  }),

  /* 새로운 것: x^n+px^k를 (x-1)²(x+1)로 나눈 나머지 — (x-1)²으로 나눈 나머지는 거듭제곱의 인수분해로, x=-1의 값은
   * 지수의 홀짝으로 경우를 나누어 구한다. 공개한 powers-by-a-squared-linear는 (x-1)²에서 멈춘다. */
  spec<[number, number, number]>({
    key: "powers-over-a-square-and-a-linear",
    format: "객관식",
    difficulty: "심화중",
    title: "거듭제곱의 식을 (x-1)²(x+1)로 나눈 나머지",
    ability: "problem_solving",
    // 재검토 (마): 수식은 통째로 $…$에 넣는다(숫자만 감싸 «(x-$1$)»로 찍혔다).
    plan: "$f(x)-f(1)=(x-1)Q(x)$에서 $Q(1)$을 구해 $(x-1)^2$으로 나눈 나머지를 얻고, 나머지를 $a(x-1)^2+\\cdots$로 놓아 $f(-1)$로 $a$를 구한다.",
    why: "$(x-1)^2$으로 나눈 나머지에는 거듭제곱의 인수분해가, $x=-1$에서의 값에는 두 지수의 홀짝에 따른 경우 나누기가 필요하다.",
    concepts: [1, 4],
    pre: ["m1-01-01-c5", FACTOR],
    prompt: "다항식 $@$를 $(x-1)^2(x+1)$로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain: "f(x)=x^n+px^k(n은 5~12, k는 2~n-1, p는 ±1~3)",
      when: "답의 이차항의 계수가 정수이고 0이 아니며, 실제 잘못 넷 이상이 정수 계수로 서로 다르다.",
      branch: "두 지수의 홀짝이 같음 / 다름",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(5, 12), span(2, 11), nonzero(3)).filter(([n, k]) => k < n),
          "powers-over-a-square-and-a-linear",
        ),
      test: (n, k, p) => {
        const pw = powSq(n, k, p);
        return (
          // 재검토 (라): p=-1이면 f(x)=x^k(x^(n-k)-1)이라 x^k를 x-1로 나눈 나머지 하나로 답이 바로 나온다(184).
          (p === -1 && "두 항의 계수가 1, -1") ||
          (!pw && "계수가 정수가 아님") ||
          (pw!.ans[0] === 0 && "답이 일차식") ||
          (pw!.ans.some((x) => Math.abs(x) > 40) && "값이 큼") ||
          (pw!.wrong.length < 4 && "오답이 모자람") ||
          (pw!.passing < 1 && "두 값만 맞춘 오답이 없음")
        );
      },
      count: 4,
      twin: (n, k, p) => `${n % 2}|${k % 2}|${n + p * k}|${p}`,
      same: (n, k, p) => [`pw2:${n % 2}|${k % 2}|${n + p * k}|${p}`],
    },
    make(n, k, p) {
      const { F, Q1, R1, f1, a, ans, wrong } = powSq(n, k, p)!;
      return {
        branch:
          n % 2 === k % 2 ? "두 지수의 홀짝이 같음" : "두 지수의 홀짝이 다름",
        slots: [F],
        answer: `$${texOf(ans)}$`,
        steps: [
          `$f(x)=${F}$라 하면 $f(1)=${1 + p}$이고 $f(x)${sgn(-(1 + p))}=(x^{${n}}-1)${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}(x^{${k}}-1)$이다.`,
          `자연수 $m$에 대하여 $x^m-1$을 $x-1$로 나눈 몫은 $x^{m-1}+x^{m-2}+\\cdots+x+1$이고 항이 $m$개이므로 이 몫에 $x=1$을 대입한 값은 $m$이다. 따라서 $f(x)${sgn(-(1 + p))}=(x-1)Q(x)$로 놓으면 $Q(1)=${n}${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : `${Math.abs(p)}\\times `}${k}=${Q1}$이다. 따라서 $f(x)$를 $(x-1)^2$으로 나눈 나머지는 $${Q1}(x-1)${sgn(1 + p)}$, 곧 $${R1.tex}$이다.`,
          `구하는 나머지를 $R(x)$라 하면 $R(x)=a(x-1)^2${tail(R1)}$로 놓을 수 있다. ${n % 2 === k % 2 ? `$${n}$과 $${k}$는 모두 ${n % 2 ? "홀수" : "짝수"}이므로` : `$${n}$은 ${n % 2 ? "홀수" : "짝수"}, $${k}$는 ${k % 2 ? "홀수" : "짝수"}이므로`} $f(-1)=${f1}$이고, $R(-1)=4a${sgn(value(R1, -1))}=${f1}$에서 $a=${a}$이다.`,
          `따라서 구하는 나머지는 $${texOf(ans)}$이다.`,
        ],
        wrong,
      };
    },
    check([F]) {
      const f = E(F);
      return res(
        divide(f, E("(x-1)^2(x+1)"))[1],
        eq("f(1)", at(f, "x", 1)),
        eq("f(-1)", at(f, "x", -1)),
      );
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: 세 값이 한 직선 위에 있음을 보고 f(x)-(cx+e)를 인수로 나타내 사차식을 정한다(조건 해석 1: 보조식,
   * 조건 해석 2: 남은 값으로 마지막 인수). 공개한 유형에는 보조식을 세우는 구조가 없다. */
  spec<[number, number, number, number, number, number, number, number]>({
    key: "values-on-a-line-quartic",
    format: "단답형",
    difficulty: "심화중",
    title: "세 값이 일차식을 따르는 사차식의 나머지",
    ability: "reasoning",
    plan: "f(r), f(s), f(t)가 일차식 cx+e의 값임을 보고 g(x)=f(x)-(cx+e)를 인수정리로 나타낸 뒤 남은 값으로 마지막 인수를 정한다.",
    why: "주어진 값의 규칙을 찾아 보조식을 세워야 인수정리를 쓸 수 있고, 남은 조건으로 인수 하나를 더 정해야 한다.",
    concepts: [1, 2, 5],
    pre: [FACTOR, VALUE],
    prompt:
      "최고차항의 계수가 $1$인 사차식 $f(x)$가 $f(@)=@$, $f(@)=@$, $f(@)=@$, $f(@)=@$을 만족시킬 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "세 근 r<s<t는 -2~3, 일차식 cx+e는 c가 ±1, ±2, e가 -3~3, 남은 인수의 근 d는 -2~2, 값을 주는 z와 묻는 q는 -2~3",
      when: "r, s, t, d, z, q가 서로 다르다(묻는 값에서 남은 인수가 0이 아니다).",
      branch: "일차식의 기울기가 양수 / 음수",
      load: "값의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            span(-2, 3),
            span(-2, 3),
            span(-2, 3),
            [-2, -1, 1, 2],
            span(-3, 3),
            span(-2, 2),
            span(-2, 3),
            span(-2, 3),
          )
            .filter(
              ([r, s, t, , , d, z, q]) =>
                r < s && s < t && distinct([r, s, t, d, z, q]),
            )
            .map(
              ([r, s, t, c, e, d, z, q]) =>
                [
                  r,
                  s,
                  t,
                  c,
                  e,
                  (z - r) * (z - s) * (z - t) * (z - d) + c * z + e,
                  z,
                  q,
                ] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "values-on-a-line-quartic",
        ),
      test: (r, s, t, c, e, w, z, q) => {
        const P = (z - r) * (z - s) * (z - t);
        const d = z - (w - c * z - e) / P;
        const f = (x: number) =>
          (x - r) * (x - s) * (x - t) * (x - d) + c * x + e;
        return Math.abs(w) > 150 || Math.abs(f(q)) > 150 ? "값이 큼" : false;
      },
      count: 4,
      // 같은 사차식에서 묻는 곳만 바꾼 문항, 일차식만 다른 문항(f(x)-(cx+e)가 같음)은 같은 문항으로 본다 — 열쇠는
      // 보조식의 네 근이다(독립 검토 (나) 3.1: 267의 f(x)는 266의 f(x)에 3x+2를 더한 것).
      twin: (r, s, t, c, e, w, z) =>
        zerosKey([
          r,
          s,
          t,
          z - (w - c * z - e) / ((z - r) * (z - s) * (z - t)),
        ]),
      same: (r, s, t, c, e, w, z) => [
        points([r, s, t, z], [c * r + e, c * s + e, c * t + e, w]),
      ],
    },
    make(r, s, t, c, e, w, z, q) {
      const P = (z - r) * (z - s) * (z - t);
      const d = z - (w - c * z - e) / P;
      const f = (x: number) =>
        (x - r) * (x - s) * (x - t) * (x - d) + c * x + e;
      const Lc = C(c, e);
      return {
        branch: sign(c, "일차식의 기울기"),
        slots: [r, c * r + e, s, c * s + e, t, c * t + e, z, w, L(q)],
        answer: `$${f(q)}$`,
        steps: [
          `$f(${r})=${c * r + e}$, $f(${s})=${c * s + e}$, $f(${t})=${c * t + e}$은 모두 일차식 $${Lc.tex}$에 $x=${r}$, $${s}$, $${t}$를 대입한 값이다.`,
          `$g(x)=f(x)${minus(Lc.tex)}$라 하면 $g(${r})=g(${s})=g(${t})=0$이고 $g(x)$는 최고차항의 계수가 $1$인 사차식이므로 $g(x)=${chain([r, s, t])}(x-d)$로 놓을 수 있다.`,
          `$f(${z})=${w}$에서 $g(${z})=${w - c * z - e}$이므로 $${P}(${z}-d)=${w - c * z - e}$, $d=${d}$이다.`,
          `따라서 구하는 나머지는 $f(${q})=g(${q})${sgn(c * q + e)}=${f(q) - c * q - e}${sgn(c * q + e)}=${f(q)}$이다.`,
        ],
      };
    },
    check([r, u, s, v, t, w0, z, w, d]) {
      const xs = [r, s, t, z].map(int);
      const ys = [u, v, w0, w].map(int);
      const coefs = ints(
        xs.map((x, i) =>
          less(E(`${x ** 3}a${sgn(x * x)}b${sgn(x)}c+e`), ys[i] - x ** 4),
        ),
        ["a", "b", "c", "e"],
      );
      const f = poly([1, ...coefs]);
      const q = root(d);
      // 앞의 세 점이 한 일차식 위에 있어야 하고, f에서 그 일차식을 뺀 식의 남은 근이 d이다.
      const l = line(xs[0], ys[0], xs[1], ys[1]);
      need(l !== undefined && l[0] * xs[2] + l[1] === ys[2]);
      const g = plus(f, poly([-l![0], -l![1]]));
      const rest = range(-30, 30).filter(
        (k) => at(g, "x", k) === 0 && !xs.slice(0, 3).includes(k),
      );
      need(rest.length === 1);
      return res(at(f, "x", q), eq("d", rest[0]));
    },
  }),

  /* 새로운 것: x³-k³=(x-k)(x²+kx+k²)임을 보아 두 나머지로 x³-k³으로 나눈 나머지를 짓는다(조건 해석 1: 나누는 식의
   * 인수, 조건 해석 2: 나머지를 a(x²+kx+k²)+R₁로 놓기). 공개한 유형의 나누는 식은 모두 일차식의 곱이다. */
  spec<[number, number, number, number, number]>({
    key: "remainder-by-a-difference-of-cubes",
    format: "단답형",
    // 독립 검토(다) 2.4: 심화하인 square-remainder-then-a-linear와 판단이 같아 심화하로 둔다(총괄 4).
    difficulty: "심화하",
    title: "x³-k³으로 나눈 나머지",
    ability: "problem_solving",
    plan: "x³-k³=(x-k)(x²+kx+k²)이므로 나머지를 a(x²+kx+k²)+R₁(x)로 놓고 x=k의 값으로 a를 구한다.",
    why: "나누는 삼차식이 주어진 두 나누는 식의 곱임을 알아보고, 실근이 하나뿐인 이차식으로 나눈 나머지를 꼴에 그대로 써야 한다.",
    concepts: [3, 5],
    pre: [EXPAND, VALUE],
    prompt:
      "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
    args: [],
    more: {
      domain:
        "k는 ±1, ±2, 나머지 mx+b는 m이 ±1~4, b가 -6~6, 이차항의 계수 a는 ±1~3",
      when: "답의 계수의 절댓값이 크지 않다.",
      branch: "k가 양수 / 음수",
      load: "답의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([-2, -1, 1, 2], nonzero(4), span(-6, 6), nonzero(3)).map(
            ([k, m, b, a]) =>
              [k, m, b, a, 3 * k * k * a + m * k + b] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "remainder-by-a-difference-of-cubes",
        ),
      test: (k, m, b, a) =>
        [a, a * k + m, a * k * k + b].some((v) => Math.abs(v) > 30) &&
        "값이 큼",
      count: 4,
      // x를 -x로 바꾸면 k, m의 부호가 바뀐다.
      twin: (k, m, b, a, w) =>
        least(`${k}|${m}|${b}|${w}`, `${-k}|${-m}|${b}|${w}`),
      same: (k, m, b, a, w) => [
        `k3:${least(`${k}|${m}|${b}|${w}`, `${-k}|${-m}|${b}|${w}`)}`,
      ],
    },
    make(k, m, b, a, w) {
      const D2 = C(1, k, k * k);
      const R = C(m, b);
      const ans = D2.times(a).plus(R);
      const D3 = C(1, 0, 0, -(k ** 3));
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [D2.tex, R.tex, L(k), w, D3.tex],
        answer: `$${ans.tex}$`,
        steps: [
          `$(${L(k)})(${D2.tex})=${D3.tex}$이므로 나누는 삼차식은 주어진 두 나누는 식의 곱이다.`,
          `$f(x)$를 $${D3.tex}$로 나눈 몫을 $Q(x)$, 나머지를 $R(x)$라 하면 $f(x)=(${D3.tex})Q(x)+R(x)$이다. $(${D3.tex})Q(x)$는 $${D2.tex}$로 나누어떨어지므로 $R(x)$를 $${D2.tex}$로 나눈 나머지는 $f(x)$의 나머지와 같은 $${R.tex}$이다. 따라서 $R(x)=a(${D2.tex})${tail(R)}$로 놓을 수 있다.`,
          `$f(${k})=R(${k})=${w}$에서 $${3 * k * k}a${sgn(m * k + b)}=${w}$이므로 $a=${a}$이다.`,
          `따라서 구하는 나머지는 $${ans.tex}$이다.`,
        ],
      };
    },
    check([D2, R, d, w, D3]) {
      const k = root(d);
      need(
        isNil(divide(E(D3), times(E(D2), poly([1, -k])))[1]) &&
          same(E(D3), times(E(D2), poly([1, -k]))),
      );
      const left = int(w) - at(E(R), "x", k);
      const v = at(E(D2), "x", k);
      need(left % v === 0);
      return res(plus(times(E(D2), poly([left / v])), E(R)), eq("a", left / v));
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 두 이차식으로 나눈 나머지가 «같다»는 조건만 주어진 삼차식 — 공통인 나머지 R에 대해 f-R이 세 일차식의
   * 곱으로 나누어떨어지고(조건 해석 1), 최고차항의 계수로 몫이 1임을 보아(조건 해석 2) 두 값으로 R을 정한다. */
  spec<[number, number, number, number, number, number, number]>({
    key: "same-remainder-for-two-quadratics",
    format: "서술형",
    difficulty: "심화중",
    title: "두 이차식으로 나눈 나머지가 같은 삼차식",
    ability: "reasoning",
    plan: "공통인 나머지를 R(x)라 하면 f(x)-R(x)가 세 근에서 0이 되므로 f(x)=(x-r)(x-s)(x-t)+R(x)이고, 두 값으로 R을 정한다.",
    why: "«나머지가 같다»를 f-R이 두 이차식으로 나누어떨어진다는 뜻으로 옮기고, 차수와 최고차항의 계수로 몫을 정해야 한다.",
    concepts: [2, 3, 5],
    pre: [FACTOR, SYSTEM],
    prompt:
      "최고차항의 계수가 $1$인 삼차식 $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지가 같다. $f(@)=@$, $f(@)=@$일 때, 이 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "세 근 r<s<t는 -3~3(s가 공통), 나머지 mx+b는 m이 ±1~4, b가 -6~6, 값을 주는 z₁<z₂는 -3~4",
      when: "z₁, z₂가 세 근과 다르다(세 근에서 주면 나머지의 값만 준다).",
      branch: "나머지의 일차항의 계수가 양수 / 음수",
      load: "주어진 값의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            span(-3, 3),
            span(-3, 3),
            span(-3, 3),
            nonzero(4),
            span(-6, 6),
            span(-3, 4),
            span(-3, 4),
          )
            .filter(
              ([r, s, t, , , z1, z2]) =>
                r < t &&
                distinct([r, s, t]) &&
                z1 < z2 &&
                distinct([r, s, t, z1, z2]),
            )
            .map(
              ([r, s, t, m, b, z1, z2]) =>
                [r, s, t, m, b, z1, z2] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "same-remainder-for-two-quadratics",
        ),
      test: (r, s, t, m, b, z1, z2) => {
        const f = (x: number) => (x - r) * (x - s) * (x - t) + m * x + b;
        // 값을 주는 곳을 하나 옮기거나 부호를 바꾸어도 같은 값이면 그 조건이 답을 정하지 않는다(변조 시험).
        const moved = [z1, z2].some((z) =>
          [z + 1, z - 1, -z].some((y) => y !== z && f(y) === f(z)),
        );
        return (
          (moved && "옮긴 곳의 값이 같음") ||
          (Math.abs(f(z1)) > 150 || Math.abs(f(z2)) > 150 ? "값이 큼" : false)
        );
      },
      count: 4,
      // 같은 f에서 값을 주는 곳만 바꾼 문항은 같은 문항이다.
      twin: (r, s, t, m, b) =>
        points([r, s, t], [m * r + b, m * s + b, m * t + b]),
      same: (r, s, t, m, b) => [
        points([r, s, t], [m * r + b, m * s + b, m * t + b]),
      ],
    },
    make(r, s, t, m, b, z1, z2) {
      const R = C(m, b);
      const Pz = (x: number) => (x - r) * (x - s) * (x - t);
      const f = (x: number) => Pz(x) + m * x + b;
      const [w1, w2] = [f(z1), f(z2)];
      return {
        branch: sign(m, "나머지의 일차항의 계수"),
        slots: [expand([r, s]).tex, expand([s, t]).tex, z1, w1, z2, w2],
        answer: `$${R.tex}$`,
        steps: [
          `두 나누는 식은 $${expand([r, s]).tex}=${chain([r, s])}$, $${expand([s, t]).tex}=${chain([s, t])}$이고, 공통인 나머지를 $R(x)$라 한다.`,
          [
            `$f(x)-R(x)$는 $${chain([r, s])}$와 $${chain([s, t])}$로 모두 나누어떨어지므로 $x=${r}$, $${s}$, $${t}$에서 모두 $0$이 되고, 인수정리에 의해 $${chain([r, s, t])}$로 나누어떨어진다.`,
            `$f(x)-R(x)$가 두 이차식으로 각각 나누어떨어짐만 밝혔다.`,
            // 재검토 4: 두 몫을 일차식으로 놓고 견주는 풀이도 기준 1 · 2에 짝을 둔다.
            `두 나눗셈의 식에 $x=${r}$, $${s}$, $${t}$를 대입하여 $f(x)-R(x)$가 세 값에서 $0$이 됨을 보여도 된다. 두 몫을 $x+p$, $x+q$로 놓아 $f(x)-R(x)=${chain([r, s])}(x+p)=${chain([s, t])}(x+q)$를 세우고 견주어도 이 기준의 점수를 준다.`,
            `$f(x)-R(x)$가 두 이차식의 곱 $${chain([r, s])}${chain([s, t])}$로 나누어떨어진다고 보았다.`,
          ],
          [
            `$f(x)-R(x)$는 최고차항의 계수가 $1$인 삼차식이므로 몫은 $1$이고 $f(x)=${chain([r, s, t])}+R(x)$이다.`,
            `$f(x)-R(x)=${chain([r, s, t])}Q(x)$로 놓았으나 $Q(x)$를 정하지 않았다.`,
            `양변의 차수와 최고차항의 계수를 비교하여 몫이 $1$임을 밝혀도 된다. 두 몫을 $x+p$, $x+q$로 놓은 풀이는 양변을 $${lin(s)}$로 나눈 식을 견주어 $x+p=${L(t)}$를 얻고 $f(x)=${chain([r, s, t])}+R(x)$로 나타내면 이 기준의 점수를 준다.`,
            // 근 하나가 0이면 «x»와 «x(…)»가 붙어 «xx(…)»로 찍힌다 — 식을 쓰지 않고 말로 적는다(독립 검토 (라)).
            `몫을 $x$로 보아 $f(x)-R(x)$를 $${chain([r, s, t])}$에 $x$를 곱한 사차식으로 놓았다.`,
          ],
          [
            `$R(x)=ax+b$라 하면 $f(${z1})=${Pz(z1)}${plusAb(z1)}=${w1}$, $f(${z2})=${Pz(z2)}${plusAb(z2)}=${w2}$이므로 $${ab(z1)}=${w1 - Pz(z1)}$, $${ab(z2)}=${w2 - Pz(z2)}$이고 $a=${m}$, $b=${b}$이다.`,
            `두 값을 대입한 식을 세웠으나 연립하지 않았다.`,
            `$f(x)$를 전개한 식에 두 값을 대입해도 된다.`,
            `$${chain([r, s, t])}$의 값을 빠뜨리고 $${ab(z1)}=${w1}$로 놓았다.`,
          ],
          `따라서 구하는 나머지는 $${R.tex}$이다.`,
        ],
      };
    },
    check([D1, D2, z1, w1, z2, w2]) {
      const r1 = range(-9, 9).filter((v) => at(E(D1), "x", v) === 0);
      const r2 = range(-9, 9).filter((v) => at(E(D2), "x", v) === 0);
      const rs = [...new Set([...r1, ...r2])];
      need(r1.length === 2 && r2.length === 2 && rs.length === 3);
      const P3 = zeros(rs);
      const [Z1, Z2] = [int(z1), int(z2)];
      const [a, b] = ints(
        [
          less(E(`${Z1}a+b`), int(w1) - at(P3, "x", Z1)),
          less(E(`${Z2}a+b`), int(w2) - at(P3, "x", Z2)),
        ],
        ["a", "b"],
      );
      return res(poly([a, b]), P3, plus(P3, E("R(x)")), [
        eq("a", a),
        eq("b", b),
      ]);
    },
  }),

  /* 새로운 것: xf(x)의 나머지에서 f의 값을 나누어 얻고(조건 해석 1), f(x)의 나머지를 삼차식으로 넓힌다(조건 해석 2).
   * 공개한 유형은 f(x) 자체의 나머지를 준다. */
  spec<[number, number, number, number, number, number]>({
    key: "remainder-from-x-times-f",
    format: "서술형",
    // 독립 검토(라) 5: 응용인 quadratic-remainder-then-a-linear에 한 단계만 더해 심화하로 둔다(총괄 4).
    difficulty: "심화하",
    title: "xf(x)의 나머지로 구하는 f(x)의 나머지",
    ability: "problem_solving",
    plan: "xf(x)의 나머지에 두 근을 대입해 rf(r), sf(s)를 얻고 r, s로 나누어 f의 값을 구한 뒤, 나머지를 a(x-r)(x-s)+…로 놓는다.",
    why: "곱해진 $x$를 나누어 $f$의 값으로 바꾸어야 하고, 그 값을 삼차식으로 나눈 나머지의 꼴로 다시 써야 한다.",
    concepts: [1, 3, 5],
    pre: [SYSTEM, VALUE],
    prompt:
      "다항식 $xf(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "두 근 r, s는 ±1~3, 셋째 근 t는 -3~3, 두 근에서의 f의 값과 이차항의 계수 k는 작은 정수",
      when: "r, s가 0이 아니고(0이면 그 값을 알 수 없다) 세 근이 서로 다르며, xf(x)와 f(x)의 이차식으로 나눈 나머지가 정수 계수이다.",
      branch: "답의 이차항의 계수가 양수 / 음수",
      load: "답의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            nonzero(3),
            span(-3, 3),
            nonzero(5),
            nonzero(5),
            nonzero(2),
          ).filter(([r, s, t]) => r < s && distinct([r, s, t])),
          "remainder-from-x-times-f",
        ),
      test: (r, s, t, fr, fs, k) => {
        const lx = line(r, r * fr, s, s * fs);
        const lf = line(r, fr, s, fs);
        if (!lx || !lf) return "계수가 정수가 아님";
        const ans = expand([r, s])
          .times(k)
          .plus(C(...lf));
        return (
          ([2, 1, 0].some((e) => Math.abs(ans.at("x", e).n) > 40) &&
            "값이 큼") ||
          (lx[0] === 0 && lx[1] === 0 ? "xf(x)의 나머지가 0" : false) ||
          (fr === r * fr && fs === s * fs ? "x로 나누지 않아도 같음" : false)
        );
      },
      count: 4,
      twin: (r, s, t, fr, fs, k) =>
        points(
          [r, s, t],
          [
            fr,
            fs,
            value(
              expand([r, s])
                .times(k)
                .plus(C(...line(r, fr, s, fs)!)),
              t,
            ),
          ],
        ),
      same: (r, s, t, fr, fs, k) => [
        points(
          [r, s, t],
          [
            fr,
            fs,
            value(
              expand([r, s])
                .times(k)
                .plus(C(...line(r, fr, s, fs)!)),
              t,
            ),
          ],
        ),
      ],
    },
    make(r, s, t, fr, fs, k) {
      const Rx = C(...line(r, r * fr, s, s * fs)!);
      const Lf = C(...line(r, fr, s, fs)!);
      const ans = expand([r, s]).times(k).plus(Lf);
      const w = value(ans, t);
      const D = expand([r, s]).tex;
      const bad = line(r, r * fr, s, s * fs)!;
      return {
        branch: sign(k, "답의 이차항의 계수"),
        slots: [D, Rx.tex, L(t), w, chain([r, s, t])],
        answer: `$${ans.tex}$`,
        steps: [
          `$${D}=${chain([r, s])}$이고, 구하는 나머지를 $R(x)$라 한다.`,
          [
            `$xf(x)$에 $x=${r}$, $x=${s}$를 대입하면 $${r}f(${r})=${r * fr}$, $${s}f(${s})=${s * fs}$이므로 $f(${r})=${fr}$, $f(${s})=${fs}$이다.`,
            `$${r}f(${r})=${r * fr}$, $${s}f(${s})=${s * fs}$까지 구하였다.`,
            `$xf(x)$의 나머지 $${Rx.tex}$에서 $x=${r}$, $${s}$의 값을 바로 읽어 $${r}$, $${s}$로 나누어도 된다.`,
            `$x$로 나누지 않고 $f(${r})=${r * fr}$, $f(${s})=${s * fs}$로 보았다.`,
          ],
          [
            // 두 값이 같으면 나머지는 상수다 — «일차식»이라 쓰지 않는다(독립 검토 (라) 1).
            `$f(x)$를 $${D}$로 나눈 나머지는 일차 이하의 식이고 $x=${r}$, $x=${s}$에서의 값이 ${fr === fs ? `모두 $${fr}$이므로 상수` : `각각 $${fr}$, $${fs}$이므로`} $${Lf.tex}$이다. $R(x)$를 $${D}$로 나눈 나머지도 이와 같으므로 $R(x)=a${chain([r, s])}${tail(Lf)}$로 놓을 수 있다.`,
            `$f(x)$를 $${D}$로 나눈 나머지 $${Lf.tex}$를 구하였다.`,
            `$R(x)=px^2+qx+c$로 놓고 세 값 $f(${r})$, $f(${s})$, $f(${t})$로 연립해도 된다.`,
            `$f(x)$를 $${D}$로 나눈 나머지를 $xf(x)$의 나머지 $${texOf(bad)}$로 보았다.`,
          ],
          [
            `$f(${t})=${w}$에서 $${(t - r) * (t - s)}a${sgn(value(Lf, t))}=${w}$이므로 $a=${k}$이고, $R(x)=${ans.tex}$이다.`,
            `$f(${t})=${w}$을 대입한 식을 세웠으나 $a$를 구하지 않았다.`,
            // 재검토 (가): 기준 2에서 허용한 R(x)=px²+qx+c 풀이의 뒷부분도 같은 점수로 둔다.
            `$R(x)$를 전개한 식에 $x=${t}$를 대입하여 $a$를 구해도 된다. 둘째 기준에서 $R(x)=px^2+qx+c$로 놓았으면 세 값 $f(${r})=${fr}$, $f(${s})=${fs}$, $f(${t})=${w}$으로 세운 세 식을 연립하여 $p$, $q$, $c$를 구해도 이 기준의 점수를 준다.`,
            `$a$의 계수 $${(t - r) * (t - s)}$의 부호를 반대로 계산하였다.`,
          ],
          `따라서 구하는 나머지는 $${ans.tex}$이다.`,
        ],
      };
    },
    check([D, Rx, d, w, D3]) {
      const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
      need(rs.length === 2 && !rs.includes(0));
      const t = root(d);
      need(same(E(D3), zeros([...rs, t])));
      const fv = rs.map((v) => at(E(Rx), "x", v) / v);
      need(fv.every(Number.isInteger));
      const vals = [...fv, int(w)];
      const [A, B, Cc] = ints(
        [...rs, t].map((v, i) => less(E(`${v * v}a${sgn(v)}b+c`), vals[i])),
        ["a", "b", "c"],
      );
      const l = line(rs[0], fv[0], rs[1], fv[1]);
      need(l !== undefined);
      return res(
        poly([A, B, Cc]),
        [eq(`f(${rs[0]})`, fv[0]), eq(`f(${rs[1]})`, fv[1])],
        poly(l!),
        eq("a", A),
      );
    },
  }),

  /* ── 심화상 · 객관식 ──
   * 새로운 것: x³-4x로 나눈 나머지 — x³을 4x로 바꾸는 규칙을 일반화하고(조건 해석 1), 두 지수의 홀짝으로 경우를
   * 나누며(경우 2), 묻는 값 a+b+c가 f(1)과 다름을 가려야 한다(1은 나누는 식의 근이 아니다). */
  spec<[number, number, number, number]>({
    key: "powers-over-x-cubed-minus-4x",
    format: "객관식",
    // 독립 검토(라) 5: 경우 나누기 없이 지수를 줄이는 일이라 심화하로 두었다(총괄 4). 재검토 7: «지수를 2 줄일
    // 때마다 4를 곱한다»는 규칙 하나를 두 항에 쓰면 끝나 심화하의 «조건 해석이나 경우 나누기 둘»에 못 미친다 —
    // 응용으로 내린다(심화하 객관식에는 유형 둘이 남는다).
    difficulty: "응용",
    title: "x³-4x로 나눈 나머지의 계수의 합",
    ability: "problem_solving",
    plan: "$x^{e+2}-4x^e=x^{e-1}(x^3-4x)$에서 $x^{e+2}$과 $4x^e$을 나눈 나머지가 같음을 써서 지수를 줄인다.",
    why: "지수를 줄이는 규칙 하나를 두 항에 쓰고, 계수의 합이 $f(1)$이 아님을 가려야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, "m1-01-01-c5"],
    prompt:
      "다항식 $@$를 $x^3-4x$로 나누었을 때의 나머지를 $ax^2+bx+c$라 할 때, $a+b+c$의 값은?",
    args: [],
    more: {
      domain: "f(x)=x^n+px^m+e(n은 4~9, m은 2~n-1, p는 ±1~2, e는 -4~4)",
      when: "실제 잘못 넷 이상(규칙을 x³=x로 봄, x=2의 값, 4의 거듭제곱을 하나 크게, a-b+c, 상수항을 빠뜨림)이 서로 다르고 정답과 다르다.",
      branch: "두 지수의 홀짝이 같음 / 다름",
      load: "답의 절댓값 300 이하",
      each: () =>
        spread(
          grid(span(4, 9), span(2, 8), [-2, -1, 1, 2], span(-4, 4)).filter(
            ([n, m]) => m < n,
          ),
          "powers-over-x-cubed-minus-4x",
        ),
      test: (n, m, p, e) => {
        const x4 = cube4(n, m, p, e);
        return (
          (Math.abs(x4.value) > 300 && "값이 큼") ||
          (x4.wrong.length < 4 && "오답이 겹침") ||
          (e === 0 && "상수항이 없음")
        );
      },
      count: 8,
      twin: (n, m, p, e) => cube4(n, m, p, e).R.join(","),
      same: (n, m, p, e) => [`x4:${cube4(n, m, p, e).R.join(",")}`],
    },
    make(n, m, p, e) {
      const { F, R, value: v, wrong, red } = cube4(n, m, p, e);
      const say = (k: number) => {
        const [c, ex] = red(k);
        return k % 2
          ? `$${k}$이 홀수이므로 $x^{${k}}$을 나눈 나머지는 $4^{${(k - 1) / 2}}x=${c}x$`
          : `$${k}$가 짝수이므로 $x^{${k}}$을 나눈 나머지는 $4^{${(k - 2) / 2}}x^2=${c === 1 ? "" : c}x^${ex}$`;
      };
      return turn(
        {
          branch:
            n % 2 === m % 2 ? "두 지수의 홀짝이 같음" : "두 지수의 홀짝이 다름",
          slots: [F],
          answer: `$${v}$`,
          steps: [
            `자연수 $k$에 대하여 $x^{k+2}-4x^k=x^{k-1}(x^3-4x)$이므로 $x^{k+2}$을 $x^3-4x$로 나눈 나머지는 $4x^k$을 나눈 나머지와 같다. 곧 지수를 $2$ 줄일 때마다 $4$를 곱한다.`,
            `${say(n)}이고, ${say(m)}이다.`,
            `따라서 나머지는 $${texOf(R)}$이므로 $a+b+c=${v}$이다. $x=1$은 $x^3-4x$를 $0$으로 만들지 않으므로 이 값을 주어진 식에 $x=1$을 대입한 값과 같다고 할 수 없다.`,
          ],
          wrong,
        },
        n,
        m,
        p,
        e,
      );
    },
    check([F]) {
      const R = divide(E(F), E("x^3-4x"))[1];
      return res(at(R, "x", 1));
    },
  }),

  /* 새로운 것: 서로 다른 두 일차식의 제곱으로 나눈 나머지로 (x-r)²(x-s)²으로 나눈 나머지(삼차식)를 구한다 —
   * 나머지를 (x-r)²(px+q)+R₁로 놓고(조건 해석 1), x-s=y로 바꾸어 (x-s)²으로 나눈 나머지를 맞춘다(조건 해석 2). */
  spec<[number, number, number, number, number, number]>({
    key: "two-square-divisors-cubic-remainder",
    format: "객관식",
    difficulty: "심화상",
    title: "두 일차식의 제곱으로 나눈 나머지로 구하는 삼차식의 나머지",
    ability: "problem_solving",
    plan: "나머지를 (x-r)²(px+q)+R₁(x)로 놓고, x-s=y로 바꾸어 y의 일차 이하 부분이 R₂와 같도록 p, q를 정한다.",
    why: "나머지의 꼴을 한 조건으로 정한 뒤, 다른 제곱식으로 나눈 나머지를 맞추려면 식을 $y=x-s$로 바꾸어 낮은 차수의 항을 비교해야 한다.",
    concepts: [3, 4],
    pre: [EXPAND, SYSTEM],
    prompt:
      "다항식 $f(x)$를 $(@)^2$으로 나누었을 때의 나머지가 $@$이고, $(@)^2$으로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $(@)^2(@)^2$으로 나누었을 때의 나머지는?",
    args: [],
    more: {
      domain:
        "r, s는 ±1, ±2(|r-s|≤2), 나머지 (x-r)²(px+q)+mx+b는 p가 ±1~2, q가 -3~3, m이 ±1~3, b가 -4~4",
      when: "답이 삼차식이고 실제 잘못 넷 이상이 정수 계수로 서로 다르다.",
      branch: "답의 삼차항의 계수가 양수 / 음수",
      load: "두 나머지와 답의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            nonzero(2),
            nonzero(2),
            [-2, -1, 1, 2],
            span(-3, 3),
            nonzero(3),
            span(-4, 4),
          ).filter(([r, s]) => r !== s && Math.abs(r - s) <= 2),
          "two-square-divisors-cubic-remainder",
        ),
      test: (r, s, p, q, m, b) => {
        const t = twoSq(r, s, p, q, m, b);
        return (
          ([...t.ans, ...t.R2].some((v) => Math.abs(v) > 60) && "값이 큼") ||
          (t.R2[0] === 0 && "둘째 나머지가 상수") ||
          (t.wrong.length < 4 && "오답이 모자람")
        );
      },
      count: 4,
      twin: (r, s, p, q, m, b) => {
        const t = twoSq(r, s, p, q, m, b);
        return least(`${s - r}|${t.key}`, `${r - s}|${t.flip}`);
      },
      same: (r, s, p, q, m, b) => {
        const t = twoSq(r, s, p, q, m, b);
        return [`ss:${least(`${s - r}|${t.key}`, `${r - s}|${t.flip}`)}`];
      },
    },
    make(r, s, p, q, m, b) {
      const t = twoSq(r, s, p, q, m, b);
      const d = s - r;
      const R1 = C(m, b);
      const R2 = C(...t.R2);
      const g = p * s + q;
      return {
        branch: sign(p, "답의 삼차항의 계수"),
        slots: [L(r), R1.tex, L(s), R2.tex, L(r), L(s)],
        answer: `$${texOf(t.ans)}$`,
        steps: [
          `구하는 나머지를 $R(x)$라 하면 $R(x)$는 삼차 이하의 식이고, $R(x)$를 $(${L(r)})^2$으로 나눈 나머지는 $${R1.tex}$이므로 $R(x)=(${L(r)})^2(px+q)${tail(R1)}$로 놓을 수 있다.`,
          `$${L(s)}=y$로 놓으면 $${L(r)}=y${sgn(d)}$, $px+q=py${s === 0 ? "+q" : `+(${ab2(s)})`}$이다. $R(x)-(${R2.tex})$는 $y^2$으로 나누어떨어져야 하므로 $y$에 대한 상수항과 일차항의 계수가 모두 $0$이다.`,
          `상수항에서 $${d * d === 1 ? "" : d * d}${s === 0 ? "q" : `(${ab2(s)})`}${sgn(value(R1, s) - value(R2, s))}=0$이므로 $${ab2(s)}=${g}$이고, 일차항의 계수에서 $${2 * d}${s === 0 ? "q" : `(${ab2(s)})`}+${d * d === 1 ? "" : d * d}p${sgn(m - t.R2[0])}=0$이므로 $p=${p}$, $q=${q}$이다.`,
          `따라서 구하는 나머지는 $${q === 0 ? `${p === 1 ? "" : p === -1 ? "-" : p}x(${L(r)})^2` : `(${L(r)})^2(${C(p, q).tex})`}${tail(R1)}=${texOf(t.ans)}$이다.`,
        ],
        wrong: t.wrong,
      };
    },
    check([d1, R1, d2, R2, d3, d4]) {
      const [r, s] = [root(d1), root(d2)];
      need(root(d3) === r && root(d4) === s && r !== s);
      // R(x)=px³+qx²+cx+e를 (x-k)²으로 나눈 나머지는 R'(k)(x-k)+R(k)이므로, 두 제곱식마다 값과 기울기를 맞추어 연립한다.
      const row = (w: number[], k: number) =>
        plus(
          ["p", "q", "c", "e"].reduce(
            (acc, l, i) => plus(acc, times(E(l), poly([w[i]]))),
            poly([0]),
          ),
          poly([-k]),
        );
      const eqs = [
        [r, E(R1)],
        [s, E(R2)],
      ].flatMap(([k, R]) => {
        const v = k as number;
        const S = R as ReturnType<typeof E>;
        const slope = at(S, "x", 1) - at(S, "x", 0);
        return [
          row([v ** 3, v * v, v, 1], at(S, "x", v)),
          row([3 * v * v, 2 * v, 1, 0], slope),
        ];
      });
      const [P3, Q2, C1, E0] = ints(eqs, ["p", "q", "c", "e"]);
      return res(poly([P3, Q2, C1, E0]));
    },
  }),

  /* ── 심화상 · 단답형 ──
   * 새로운 것: (x²+1)(x-1)로 나눈 나머지 — x^(k+2)+x^k=x^k(x²+1)에서 지수를 2 줄일 때마다 부호가 바뀌는 규칙을 세우고
   * 지수를 4로 나눈 나머지로 경우를 나누며(조건 해석 1 · 경우), x=1의 값으로 남은 계수를 정한다(조건 해석 2).
   * 묻는 R(-1)은 -1이 나누는 식의 근이 아니라서 주어진 식에 -1을 대입한 값과 다르다. */
  spec<[number, number, number, number]>({
    key: "powers-over-x-squared-plus-one-times-linear",
    format: "단답형",
    difficulty: "심화상",
    title: "(x²+1)(x-1)로 나눈 나머지의 값",
    ability: "problem_solving",
    plan: "$x^2+1$로 나눈 나머지를 지수를 $4$로 나눈 나머지로 구하고, 나머지를 $a(x^2+1)+(cx+d)$로 놓아 $x=1$의 값으로 $a$를 정한다.",
    why: "지수를 줄이는 규칙을 스스로 세워 경우를 나누어야 하고, 이차식의 나머지를 삼차식의 나머지의 꼴로 다시 써야 하며, 묻는 값이 주어진 식의 값이 아님을 알아야 한다.",
    concepts: [1, 3],
    pre: [EXPAND, "m1-01-01-c5"],
    prompt:
      "다항식 $@$를 $(x^2+1)(x-1)$로 나누었을 때의 나머지를 $R(x)$라 할 때, $R(-1)$의 값을 구하시오.",
    args: [],
    more: {
      domain: "f(x)=x^n+px^m+e(n은 5~13, m은 2~n-1, p는 ±1~3, e는 -4~4)",
      when: "두 지수를 4로 나눈 나머지가 다르고, R(-1)이 주어진 식에 -1을 대입한 값과 다르며, x²+1로 나눈 나머지의 일차항이 0이 아니다.",
      branch: "x²+1로 나눈 나머지의 일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            span(5, 13),
            span(2, 12),
            [-3, -2, -1, 1, 2, 3],
            span(-4, 4),
          ).filter(([n, m]) => m < n && n % 4 !== m % 4),
          "powers-over-x-squared-plus-one-times-linear",
        ),
      test: (n, m, p, e) => {
        const w = sq1(n, m, p, e);
        return (
          (!Number.isInteger(w.a) && "계수가 정수가 아님") ||
          (w.c === 0 && "일차항이 없음") ||
          (w.value === (-1) ** n + p * (-1) ** m + e &&
            "주어진 식의 값과 같음") ||
          (w.a === 0 && "x=1의 조건이 쓰이지 않음") ||
          (Math.abs(w.value) > 60 && "값이 큼")
        );
      },
      count: 8,
      twin: (n, m, p, e) => {
        const w = sq1(n, m, p, e);
        return `${w.a}|${w.c}|${w.d}`;
      },
      same: (n, m, p, e) => {
        const w = sq1(n, m, p, e);
        return [`q4:${w.a}|${w.c}|${w.d}`];
      },
    },
    make(n, m, p, e) {
      const w = sq1(n, m, p, e);
      const red = (k: number) => {
        const t = [`1`, `x`, `-1`, `-x`][k % 4];
        return `$${k}$을 $4$로 나눈 나머지가 $${k % 4}$이므로 $x^{${k}}$을 나눈 나머지는 $${t}$`;
      };
      const S = C(w.c, w.d);
      return {
        branch: sign(w.c, "x²+1로 나눈 나머지의 일차항의 계수"),
        slots: [w.F],
        answer: `$${w.value}$`,
        steps: [
          `자연수 $k$에 대하여 $x^{k+2}+x^k=x^k(x^2+1)$이므로 $x^{k+2}$을 $x^2+1$로 나눈 나머지는 $-x^k$을 나눈 나머지와 같다. 곧 지수를 $2$ 줄일 때마다 부호가 바뀌고, 지수를 $4$ 줄이면 그대로이다. 또 $x^2=(x^2+1)-1$이므로 $x^2$을 $x^2+1$로 나눈 나머지는 $-1$이다.`,
          `${red(n)}이고, ${red(m)}이다. 따라서 주어진 식을 $x^2+1$로 나눈 나머지는 $${S.tex}$이다.`,
          `$R(x)$는 이차 이하의 식이고 $R(x)$를 $x^2+1$로 나눈 나머지도 $${S.tex}$이므로 $R(x)=a(x^2+1)${tail(S)}$로 놓을 수 있다. 주어진 식에 $x=1$을 대입하면 $${1 + p + e}$이므로 $2a${sgn(w.c + w.d)}=${1 + p + e}$, $a=${w.a}$이다.`,
          `따라서 $R(-1)=2\\times ${wrap(w.a)}${sgn(-w.c + w.d)}=${w.value}$이다.`,
        ],
      };
    },
    check([F]) {
      const R = divide(E(F), E("(x^2+1)(x-1)"))[1];
      return res(at(R, "x", -1), eq("a", coefNum(R, 2)));
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: 최고차항의 계수가 1인 삼차식이라는 조건으로 몫을 x-d로 정하고(조건 해석 1), «두 일차식으로 나눈
   * 나머지의 절댓값이 같다»를 f(s)=f(t) 또는 f(s)=-f(t)의 두 경우로 나누어(경우 나누기) 경우마다 d에 대한 방정식으로
   * 옮긴다(조건 해석 2). 두 일차식의 근이 r에 대하여 대칭이면 첫 경우의 d가 지워져 정해지지 않으므로 그런 경우는 뺀다.
   * 재검토 7: «나머지가 같다»만 주면 몫을 x-d로 놓고 일차방정식 하나를 풀면 끝나 심화상에 못 미쳤다 — 심화상 서술형에
   * 유형 둘을 남겨야 해서 옮기지 않고 경우 나누기를 더했다. */
  spec<[number, number, number, number, number, number, number]>({
    key: "monic-cubic-with-equal-remainders",
    format: "서술형",
    difficulty: "심화상",
    title: "제곱식의 나머지와 절댓값이 같은 두 나머지로 정하는 삼차식",
    ability: "reasoning",
    plan: "$f(x)=(x-r)^2(x-d)+mx+b$로 놓고, $f(s)=f(t)$인 경우와 $f(s)=-f(t)$인 경우로 나누어 $d$에 대한 일차방정식을 풀고 경우마다 $f(q)$를 구한다.",
    why: "차수와 최고차항의 계수로 몫의 꼴을 정해야 하고, 값이 주어지지 않은 «절댓값이 같은 나머지» 조건을 두 경우로 나누어 방정식으로 옮겨야 한다.",
    concepts: [1, 4, 5],
    pre: [EXPAND, VALUE],
    prompt:
      "최고차항의 계수가 $1$인 삼차식 $f(x)$를 $@$으로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지의 절댓값이 같을 때, $f(x)$를 $@$로 나누었을 때의 나머지가 될 수 있는 값을 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "r는 ±1~2, s, t, q는 -3~3, 나머지 mx+b는 m이 ±1~4, b가 -5~5, 첫 경우의 몫의 근 d는 -3~3",
      when: "s, t, q, r가 서로 다르고 (s-r)²≠(t-r)²(첫 경우의 d가 정해진다)이며, 두 경우의 d가 모두 정수이고 서로 다르며 답 둘이 다르다. 몫을 1로 본 잘못과 대입하는 값의 부호를 바꾼 잘못이 답에 이르지 않는다.",
      branch: "f(s)=f(t)인 경우의 d가 양수 / 0 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            nonzero(2),
            span(-3, 3),
            span(-3, 3),
            span(-3, 3),
            nonzero(4),
            span(-5, 5),
            span(-3, 3),
          ).filter(
            ([r, s, t, q]) =>
              s < t && distinct([r, s, t, q]) && (s - r) ** 2 !== (t - r) ** 2,
          ),
          "monic-cubic-with-equal-remainders",
        ),
      test: (r, s, t, q, m, b, d) => {
        const A = (t - r) ** 2 - (s - r) ** 2;
        const B = (t - r) ** 2 * t - (s - r) ** 2 * s + m * (t - s);
        if (B % A !== 0) return "d가 정수가 아님";
        if (B / A !== d) return "d가 어긋남";
        const { d2, v1, v2, at } = absCases(r, s, t, q, m, b, d);
        return (
          (!Number.isInteger(d2) && "둘째 경우의 d가 정수가 아님") ||
          (d2 === d && "두 경우의 d가 같음") ||
          (v1 === v2 && "두 답이 같음") ||
          (Math.max(Math.abs(v1), Math.abs(v2)) > 150 && "값이 큼") ||
          ([d, d2].includes(r) && "몫이 나누는 식의 인수와 같음") ||
          ([d, d2].includes(q) && "답이 나머지의 값과 같음") ||
          ([d, d2].some((e) => q - e === 1) &&
            "몫을 1로 본 잘못이 답에 이름") ||
          ((at(-q, d) === v1 || at(-q, d2) === v2) &&
            "부호를 바꾼 잘못이 답에 이름")
        );
      },
      // 몫의 근 d의 부호로 세 갈래(양수 / 0 / 음수)라 다섯까지 둔다.
      count: 5,
      // 같은 f(평행이동 · x를 -x로 바꾸어 -f(-x)로 본 것 포함)에서 묻는 곳이나 짝 (s, t)만 바꾼 것은 같은 문항으로 본다.
      // 나머지의 상수만 다른 것(f에 상수를 더한 것 — 평행이동하면 생긴다)도 같은 문항이다(독립 검토 (다) 2: 353의
      // f(x+1)은 347의 f(x)에 6을 더한 것).
      twin: (r, s, t, q, m, b, d) => least(`${d - r}|${m}`, `${r - d}|${m}`),
      same: (r, s, t, q, m, b, d) => [
        `mc:${least(`${d - r}|${m}|${m * r + b}`, `${r - d}|${m}|${-(m * r + b)}`)}`,
      ],
    },
    make(r, s, t, q, m, b, d) {
      const R = C(m, b);
      const sq = `(${L(r)})^2`;
      const [as, at_] = [(s - r) ** 2, (t - r) ** 2];
      const A = at_ - as;
      const B = at_ * t - as * s + m * (t - s);
      const { d2, v1, v2, A2, B2 } = absCases(r, s, t, q, m, b, d);
      const cube = (x: number, k: number) =>
        x === 0 ? `${k === 1 ? "-" : -k}d` : `${k === 1 ? "" : k}(${x}-d)`;
      const [fs, ft] = [
        `${cube(s, as)}${sgn(m * s + b)}`,
        `${cube(t, at_)}${sgn(m * t + b)}`,
      ];
      const value = (e: number, v: number) =>
        `$d=${e}$이면 $f(${q})=${(q - r) ** 2}\\times ${wrap(q - e)}${sgn(m * q + b)}=${v}$`;
      const [lo, hi] = [Math.min(v1, v2), Math.max(v1, v2)];
      return {
        branch:
          d > 0
            ? "f(s)=f(t)인 경우의 d가 양수"
            : d === 0
              ? "f(s)=f(t)인 경우의 d가 0"
              : "f(s)=f(t)인 경우의 d가 음수",
        slots: [sq, R.tex, L(s), L(t), L(q)],
        answer: `$${lo}$, $${hi}$`,
        steps: [
          `구하는 나머지는 $f(${q})$이다.`,
          [
            `$f(x)$를 $${sq}$으로 나눈 몫은 일차식이고, $f(x)$의 최고차항의 계수가 $1$이므로 몫의 최고차항의 계수도 $1$이다. 따라서 $f(x)=${sq}(x-d)${tail(R)}$로 놓을 수 있다.`,
            `$f(x)=${sq}Q(x)${tail(R)}$로 놓았으나 $Q(x)$의 꼴을 정하지 않았다.`,
            `$f(x)=x^3+ax^2+bx+c$로 놓고 $${sq}$으로 나눈 나머지의 조건으로 미지수를 하나로 줄여도 된다.`,
            // 마지막 글 고침 2: 미지수가 없어지는 «몫을 1로 봄»은 뒤 기준으로 이어지지 않는다 — 이어지는 잘못으로.
            `몫의 최고차항의 계수가 $1$임을 쓰지 않고 몫을 $px+k$로 놓아 미지수가 둘 남았다.`,
          ],
          [
            `나머지정리에 의해 두 나머지는 $f(${s})=${fs}$, $f(${t})=${ft}$이다. 두 나머지의 절댓값이 같으므로 $f(${s})=f(${t})$ 또는 $f(${s})=-f(${t})$이다.`,
            // 마지막 글 고침 1: 부분 점수 문장에 «점수를 주지 않는다»를 함께 두지 않는다(두 경우의 값이 달라 한 경우만
            // 세우면 답도 틀린다 — 249~253의 문구를 옮겨 온 것이었다).
            `두 나머지를 $d$로 나타냈으나 두 경우 가운데 하나만 세웠다.`,
            `$\\{f(${s})\\}^2=\\{f(${t})\\}^2$에서 $\\{f(${s})-f(${t})\\}\\{f(${s})+f(${t})\\}=0$으로 두 경우를 나누어도 된다. 첫째 기준에서 $f(x)=x^3+ax^2+bx+c$로 놓았으면 줄인 미지수 하나로 두 나머지를 나타내어 같은 두 경우를 세워도 이 기준의 점수를 준다.`,
            // 재검토 (막는 흠 4): 다음 단계로 이어지는 잘못으로 적는다.
            `$f(${s})$를 구할 때 $(${s}${sgn(-r)})^2$의 값을 잘못 계산하였다.`,
          ],
          [
            `$f(${s})=f(${t})$이면 $${A}d=${B}$이므로 $d=${d}$이고, $f(${s})=-f(${t})$이면 $${A2}d=${B2}$이므로 $d=${d2}$이다.`,
            `한 경우의 $d$만 구하였다.`,
            `$f(${s})-f(${t})=0$, $f(${s})+f(${t})=0$을 각각 바로 정리하여 $d$를 구해도 된다. $f(x)=x^3+ax^2+bx+c$로 놓은 풀이는 줄인 미지수의 값을 경우마다 구하면 이 기준의 점수를 준다.`,
            `$f(${s})=-f(${t})$인 경우에 $-f(${t})$의 부호를 첫 항에만 붙여 방정식을 세웠다.`,
          ],
          [
            `${value(d, v1)}이고, ${value(d2, v2)}이다. 따라서 구하는 나머지가 될 수 있는 값은 $${lo}$, $${hi}$이다.`,
            `한 경우의 $f(${q})$만 구하였다.`,
            `경우마다 $f(x)$를 전개한 식에 $x=${q}$를 대입해도 된다.`,
            `$${L(q)}$로 나눈 나머지를 $f(${-q})$로 구하였다.`,
          ],
        ],
      };
    },
    check([sqd, R, ds, dt, dq]) {
      const r = root(String(sqd).replace(/^\((.*)\)\^2$/, "$1"));
      const [s, t, q] = [root(ds), root(dt), root(dq)];
      // f(x)=(x-r)²(x-d)+R(x)에서 f(s)=f(t)와 f(s)=-f(t)를 각각 d에 대해 푼다.
      const fs = (x: number) =>
        plus(
          times(
            poly([(x - r) ** 2]),
            plus(poly([x]), times(E("d"), poly([-1]))),
          ),
          poly([at(E(R), "x", x)]),
        );
      const [d1] = ints([plus(fs(s), times(fs(t), poly([-1])))], ["d"]);
      const [d2] = ints([plus(fs(s), fs(t))], ["d"]);
      need(d1 !== d2);
      const val = (d: number) =>
        at(plus(times(power2(r), poly([1, -d])), E(R)), "x", q);
      const [v1, v2] = [val(d1), val(d2)].sort((a, b) => a - b);
      need(v1 !== v2);
      return res(
        `$${v1}$, $${v2}$`,
        plus(times(power2(r), E("x-d")), E(R)),
        [fs(s), fs(t)],
        [eq("d", d1), eq("d", d2)],
        [val(d1), val(d2)],
      );
    },
  }),
];

/** {r, s}: 기본 단답형의 나누는 이차식의 두 근 */
const PAIRS = [
  [1, -1],
  [0, -1],
  [2, -1],
  [-2, 1],
] as const;
const coefsOf = (F: ReturnType<typeof C>) =>
  Array.from({ length: F.deg() + 1 }, (_, i) => F.at("x", F.deg() - i).n);

export const x10Extra: readonly HighSpec[] = drafted;
