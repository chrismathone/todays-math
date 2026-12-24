/**
 * HC10208 이차방정식의 판별식 — 확장 판의 «통합 유형» 시범(앞 차시의 판단과 이 차시의 판단을 함께 써야 풀린다).
 *
 * 🔴 등록하지 않는다(어느 확장 판도 이 파일을 읽지 않는다). 방정식과 부등식은 문항이 넉넉하여 통합 유형은 경우의 수와
 * 행렬에만 넣기로 했다(총괄 2026-12-24). 시범의 기록으로 가지에만 남긴다. 조건 시험은 등록과 함께 지웠다 —
 * 커밋 4313f013d 의 `highExpansionMix08.test.ts`.
 *
 * 후보 표와 채택 · 기각의 까닭은 보고서 `docs/planning/tracks/reports/high-common1-expand-g-20261224.md` 13절. 여기에는
 * 채택한 것 가운데 만든 넷만 둔다. 근과 계수의 관계(HC10209) · 이차함수의 그래프(HC10211) · 이차부등식의
 * 풀이(HC10226) · 고차방정식은 쓰지 않는다 — 판별식의 부호에서 나오는 식은 k의 일차부등식까지다.
 */
import { E, coef, eq, int, n, need, put, range, res } from "../../check";
import { P, sgn } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { factored } from "../equations/kit";
import { PRE } from "./kit";

/** 선수 개념(앞 차시) */
const REMAINDER = "h1-01-10-c1"; // 나머지정리
const RADICAL_SIGN = "h1-02-05-c3"; // 음수의 제곱근의 성질과 부호의 조건
const REAL_KINDS = "h1-02-01-c4"; // 실수, 허수, 순허수의 구별
const ABS_EQ = "h1-02-07-c1"; // 절댓값 기호를 포함한 방정식

const sum = (vs: readonly number[]) => vs.reduce((a, v) => a + v, 0);
/** 합을 적은 글. 0은 더하지 않고, 음수는 괄호로 싼다. */
const added = (vs: readonly number[]) =>
  `${vs
    .filter((v) => v)
    .map((v, i) => (i && v < 0 ? `(${v})` : `${v}`))
    .join("+")}=${sum(vs)}`;
/** 부호를 붙인 상수항(0이면 빈 글) */
const tail = (v: number) => (v ? sgn(v) : "");
/** 일차식 x-c의 글 */
const lin = (c: number, letter = "x") => `${letter}${tail(-c)}`;

/* ── 1. 나머지정리 + 계수를 맞바꾼 방정식의 중근 (심화하 단답형) ───────────────── */
/**
 * f(x)=x²+ax+b를 x-p로 나눈 나머지가 r이고 x²+bx+a=0이 중근을 갖는다. 중근을 m이라 하면 x²+bx+a=(x-m)²에서
 * b=-2m, a=m²이고, 나머지정리 f(p)=r은 m에 대한 이차방정식 pm²-2m+p²-r=0이 된다. 두 m(m1, m2)이 모두 답이다.
 * 나머지정리를 빼면 a가 정해지지 않고, 판별식(중근)을 빼면 a, b의 관계가 일차식 하나뿐이다. 중근의 조건을 f에
 * 잘못 대면(a²=4b) 다른 답이 나온다.
 */
function remainderCase(p: number, m1: number, m2: number) {
  const r = p * p - p * m1 * m2;
  return { r, as: [m1 * m1, m2 * m2], bs: [-2 * m1, -2 * m2] };
}
const remainderSwap: HighSpec = spec({
  key: "remainder-and-swapped-double-root",
  format: "단답형",
  difficulty: "심화하",
  title: "나머지의 조건과 계수를 맞바꾼 방정식의 중근으로 정하는 이차식",
  ability: "reasoning",
  plan: "x²+bx+a=0이 중근을 가지는 조건을 판별식으로 a, b의 관계로 바꾸고, 나머지정리로 얻은 등식과 함께 푼다.",
  why: "판별식의 조건이 f(x)가 아니라 계수를 맞바꾼 방정식에 걸리고, 나머지정리의 등식과 묶어야 a, b가 정해진다.",
  concepts: [1, 3],
  pre: [REMAINDER, PRE.disc, PRE.double],
  prompt:
    "이차식 $f(x)=x^2+ax+b$를 $@$로 나눈 나머지가 $@$이고, $x$에 대한 이차방정식 $x^2+bx+a=0$이 중근을 가질 때, 가능한 모든 실수 $a$의 값의 합을 구하시오. (단, $b$는 실수이다.)",
  args: [],
  more: {
    domain: "나누는 식 x-p에서 p는 ±1, ±2, 중근 m1<m2는 정수이고 m1+m2=2/p",
    when: "m1, m2가 0이 아니다(a가 0이면 맞바꾼 방정식이 x²+bx=0). 나머지 r의 절댓값 30 이하.",
    branch: "나누는 식이 x-1 또는 x+1 / x-2 또는 x+2",
    load: "|r| 30 이하",
    each: () =>
      spread(
        grid([1, -1, 2, -2], span(-9, 9)).flatMap(([p, m1]) => {
          const m2 = 2 / p - m1;
          return Number.isInteger(m2) && m1 < m2
            ? ([[p, m1, m2]] as [number, number, number][])
            : [];
        }),
        "x08-remainder-swap",
      ),
    test: (p: number, m1: number, m2: number) =>
      ((!m1 || !m2) && "중근이 0") ||
      (Math.abs(remainderCase(p, m1, m2).r) > 30 && "나머지가 큼"),
    twin: (p: number, m1: number, m2: number) => `${p}|${m1}|${m2}`,
    same: (p: number, m1: number, m2: number) => [
      `h8:mix-rem:${m1 * m1 + m2 * m2}`,
    ],
    count: 4,
  },
  make(p: number, m1: number, m2: number) {
    const { r, as, bs } = remainderCase(p, m1, m2);
    const M = P.coef([p, -2, p * p - r], "m").tex;
    return {
      branch:
        Math.abs(p) === 1
          ? "나누는 식이 x-1 또는 x+1"
          : "나누는 식이 x-2 또는 x+2",
      slots: [lin(p), r],
      answer: `$${as[0] + as[1]}$`,
      steps: [
        `$x^2+bx+a=0$이 중근을 가지므로 판별식을 $D$라 하면 $D=b^2-4a=0$이다. 중근을 $m$이라 하면 $x^2+bx+a=(x-m)^2$이므로 $b=-2m$, $a=m^2$이다.`,
        `나머지정리에 의하여 $f(${p})=${r}$이므로 $${p * p}${p < 0 ? "-" : "+"}${Math.abs(p) === 1 ? "" : Math.abs(p)}a+b=${r}$이다.`,
        `여기에 $a=m^2$, $b=-2m$을 넣어 정리하면 $${M}=0$${Math.abs(p) === 1 ? "" : `, 곧 $${p}${factored(m1, m2, "m")}=0$`}이므로 ${Math.abs(p) === 1 ? `$${factored(m1, m2, "m")}=0$에서 ` : ""}$m=${m1}$ 또는 $m=${m2}$이다.`,
        `$m=${m1}$이면 $a=${as[0]}$, $b=${bs[0]}$이고, $m=${m2}$이면 $a=${as[1]}$, $b=${bs[1]}$이다.`,
        `따라서 가능한 모든 $a$의 값의 합은 $${as[0]}+${as[1]}=${as[0] + as[1]}$이다.`,
      ],
    };
  },
  check([divisor, rt]) {
    // 나누는 식에서 p를, 나머지 r을 읽는다. 정수 a를 하나씩 넣어 b=r-p²-ap로 정하고, b²-4a=0인 것을 모은다.
    const p = -int(coef(E(String(divisor)), "x", 0));
    const r = Number(rt);
    const found = range(-300, 300).filter((a) => {
      const b = r - p * p - a * p;
      return b * b === 4 * a;
    });
    need(found.length === 2);
    return res(
      n(sum(found)),
      found.map((a) => eq("a", n(a))),
    );
  },
});

/* ── 2. 음수의 제곱근의 성질 + 허근의 조건 (심화하 단답형) ──────────────────────── */
/**
 * √(k-p)√(k-q)=-√((k-p)(k-q))(p<q)는 두 수가 모두 음수이거나 어느 하나가 0일 때만 성립한다 — k<p, k=p, k=q.
 * x²-2cx+k+d=0이 허근을 가지려면 D/4=c²-d-k<0, 곧 k>L(L=c²-d). 둘을 함께 만족하는 정수는 L<k≤p와 k=q이다.
 * 0인 경우를 빼면(k<p만) p와 q가 빠지고, 판별식을 빼면 정수가 끝없이 많다.
 */
function radicalCase(p: number, q: number, c: number, d: number) {
  const L = c * c - d;
  const ks = [...range(L + 1, p), q];
  return { L, ks, sum: sum(ks) };
}
const radicalSign: HighSpec = spec({
  key: "radical-sign-condition-and-imaginary-roots",
  format: "단답형",
  difficulty: "심화하",
  title: "음수의 제곱근의 성질로 정한 범위에서 허근을 갖게 하는 정수",
  ability: "reasoning",
  plan: "음수의 제곱근의 성질에서 두 수의 부호의 조건(0인 경우 포함)을 얻고, 판별식이 음수가 되는 조건과 함께 만족하는 정수를 모은다.",
  why: "음수의 제곱근의 성질이 성립하는 경우에 0이 되는 경우가 들어 있고, 판별식의 조건과 겹치는 정수만 골라야 한다.",
  concepts: [1, 2, 3],
  pre: [RADICAL_SIGN, PRE.negative, PRE.disc],
  prompt:
    "등식 $\\sqrt{@}\\sqrt{@}=-\\sqrt{(@)(@)}$를 만족하는 정수 $k$ 가운데, $x$에 대한 이차방정식 $x^2@x+k@=0$이 허근을 갖도록 하는 모든 $k$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "두 근호 안의 식 k-p, k-q(p<q)에서 p는 ±6 이하, q-p는 1~8, 방정식 x²-2cx+k+d=0에서 c는 ±1~4, d는 ±10 이하",
    when: "L=c²-d에 대하여 L<k≤p인 정수가 2~5개(0인 경우 k=p가 범위의 끝에 든다). k=q는 늘 L보다 크다.",
    branch: "p가 양수 / 0 이하",
    load: "|d| 10 이하",
    each: () =>
      spread(
        grid(span(-6, 6), span(1, 8), nonzero(4), span(-10, 10)).map(
          ([p, g, c, d]) =>
            [p, p + g, c, d] as [number, number, number, number],
        ),
        "x08-radical-sign",
      ),
    test: (p: number, q: number, c: number, d: number) => {
      const { L, sum: s } = radicalCase(p, q, c, d);
      return (
        ((p - L < 2 || p - L > 5) && "범위의 정수가 2~5개가 아님") ||
        ((!p || !q) && "근호 안이 k") ||
        (!d && "상수항이 k") ||
        (!s && "답이 0")
      );
    },
    // k를 옮기면 p, q, L이 함께 바뀌고(d도), x를 -x로 바꾸면 c의 부호만 바뀐다. q-p와 p-L이 남는다.
    twin: (p: number, q: number, c: number, d: number) =>
      `${q - p}|${p - radicalCase(p, q, c, d).L}`,
    same: (p: number, q: number, c: number, d: number) => [
      `h8:mix-rad:${radicalCase(p, q, c, d).sum}`,
    ],
    count: 4,
  },
  make(p: number, q: number, c: number, d: number) {
    const { L, ks, sum: s } = radicalCase(p, q, c, d);
    const [A, B] = [lin(p, "k"), lin(q, "k")];
    const inner = ks.slice(0, -1);
    return {
      branch: p > 0 ? "p가 양수" : "p가 0 이하",
      slots: [A, B, A, B, sgn(-2 * c), tail(d)],
      answer: `$${s}$`,
      steps: [
        `$\\sqrt{${A}}\\sqrt{${B}}=-\\sqrt{(${A})(${B})}$는 $${A}<0$, $${B}<0$이거나 $${A}=0$ 또는 $${B}=0$일 때 성립한다. $${p}<${q}$이므로 $k<${p}$ 또는 $k=${p}$ 또는 $k=${q}$이다.`,
        `이차방정식이 허근을 가지려면 판별식을 $D$라 할 때 $\\dfrac{D}{4}=${c < 0 ? `(${c})` : c}^2-(k${tail(d)})<0$이어야 하므로 $k>${L}$이다.`,
        `두 조건을 함께 만족하는 정수는 $${L}<k\\leq ${p}$인 ${inner.map((v) => `$k=${v}$`).join(", ")}와 $k=${q}$이다.`,
        `따라서 구하는 합은 $${added(ks)}$이다.`,
      ],
    };
  },
  check([a1, b1, , , cx, dt]) {
    // 근호 안의 두 식을 읽고, 정수 k마다 음수의 제곱근의 정의(√(-t)=√t i)로 양변을 복소수로 계산해 견준다.
    const [fa, fb] = [E(String(a1)), E(String(b1))];
    const f = E(`x^2${cx}x+k${dt}`);
    const value = (g: ReturnType<typeof E>, k: number) => int(put(g, "k", k));
    /** √t를 (실수부분, 허수부분)으로 */
    const root = (t: number): [number, number] =>
      t >= 0 ? [Math.sqrt(t), 0] : [0, Math.sqrt(-t)];
    const close = (x: number, y: number) => Math.abs(x - y) < 1e-9;
    const ks = range(-60, 60).filter((k) => {
      const [u, v] = [value(fa, k), value(fb, k)];
      const [ur, ui] = root(u);
      const [vr, vi] = root(v);
      const [lr, li] = [ur * vr - ui * vi, ur * vi + ui * vr];
      const [rr, ri] = root(u * v).map((t) => -t);
      if (!(close(lr, rr) && close(li, ri))) return false;
      const g = put(f, "k", k);
      const [B, C] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
      return B * B - 4 * C < 0;
    });
    need(ks.length >= 2);
    return res(
      n(sum(ks)),
      ks.map((k) => eq("k", n(k))),
    );
  },
});

/* ── 3. 제곱이 음의 실수인 복소수 + 근이 하나뿐일 조건 (심화중 단답형) ────────────── */
/**
 * z=(x²-2kx+qk+r)+(x-c)i(x는 실수). z²이 음의 실수 ⇔ z가 0이 아닌 순허수 ⇔ 실수부분이 0이고 x≠c. 그런 x가 오직
 * 하나이려면 (가) 실수부분의 방정식이 중근을 갖고 그 중근이 c가 아니거나, (나) 서로 다른 두 실근 가운데 하나가
 * c이다. D/4=k²-qk-r=(k-k1)(k-k2)이고 중근은 x=k이다. c가 k1, k2가 아니면 (나)의 k3=(c²+r)/(2c-q)도 답이고, c=k2이면
 * k=k2는 중근이 c여서 버리고 (나)도 k2뿐이다.
 */
function squareCase(k1: number, k2: number, c: number) {
  const [q, r] = [k1 + k2, -k1 * k2];
  const k3 = c === k1 || c === k2 ? undefined : (c * c + r) / (2 * c - q);
  const ks = c === k2 ? [k1] : c === k1 ? [k2] : [k1, k2, k3 as number];
  return { q, r, k3, ks, sum: sum(ks) };
}
const squareNegative: HighSpec = spec({
  key: "negative-real-square-with-one-real-x",
  format: "단답형",
  difficulty: "심화중",
  title: "제곱이 음의 실수가 되게 하는 실수가 하나뿐인 조건",
  ability: "reasoning",
  plan: "z²이 음의 실수가 되는 조건을 «실수부분이 0이고 허수부분이 0이 아님»으로 바꾸고, 실수부분의 방정식이 그런 x를 하나만 갖는 경우를 판별식으로 나눈다.",
  why: "중근인 경우와 한 근이 허수부분을 0으로 만들어 빠지는 경우를 나누어야 하고, 중근이 빠지는 값과 같으면 버려야 한다.",
  concepts: [1, 3],
  pre: [REAL_KINDS, PRE.multiply, PRE.disc],
  prompt:
    "실수 $x$에 대하여 복소수 $z=(x^2-2kx@)+(@)i$이다. $z^2$이 음의 실수가 되게 하는 실수 $x$가 오직 하나 존재하도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "실수부분의 판별식이 0이 되는 k1<k2는 ±1~6, 허수부분 x-c에서 c는 ±1~6",
    when: "c가 k1, k2가 아니면 k3=(c²+r)/(2c-q)가 0이 아닌 정수이고 k1, k2와 다르다. c=k2이면 k1만 답(버리는 경우). 상수항의 k의 계수 q가 0이 아니다.",
    branch: "한 근이 빠지는 경우가 답에 듦 / 중근이 빠져 버림",
    load: "상수의 절댓값 36 이하",
    each: () =>
      spread(
        grid(nonzero(6), nonzero(6), nonzero(6)).filter(([a, b]) => a < b),
        "x08-negative-square",
      ),
    test: (k1: number, k2: number, c: number) => {
      const { q, k3, sum: s } = squareCase(k1, k2, c);
      if (!q) return "상수항에 k가 없음";
      if (c === k1) return "버리는 경우는 큰 쪽으로만";
      if (k3 !== undefined && (!Number.isInteger(k3) || k3 === k1 || k3 === k2))
        return "k3이 정수가 아니거나 겹침";
      // k3이 0이면 «한 근이 빠지는 경우»를 빠뜨려도 합이 같다(흔한 오류가 정답을 낸다).
      if (k3 === 0) return "k3이 0";
      return !s && "답이 0";
    },
    // x와 k를 함께 옮기면 k1, k2, c가 같이 바뀌고, x · k의 부호를 함께 바꾸면 모두 부호가 바뀐다.
    twin: (k1: number, k2: number, c: number) =>
      [
        [k1 - c, k2 - c],
        [c - k2, c - k1],
      ]
        .map((v) => v.join("|"))
        .sort()[0],
    same: (k1: number, k2: number, c: number) => [
      `h8:mix-sq:${squareCase(k1, k2, c).sum}`,
    ],
    count: 4,
  },
  make(k1: number, k2: number, c: number) {
    const { q, r, k3, ks, sum: s } = squareCase(k1, k2, c);
    const K = P.coef([1, -q, -r], "k").tex;
    const constant = P.coef([q, r], "k").tex;
    const plus = constant.startsWith("-") ? constant : `+${constant}`;
    const re = `x^2-2kx${plus}`;
    const at = (k: number) => P.coef([1, -2 * k, q * k + r]).tex;
    const last =
      k3 === undefined
        ? `한편 $x=${c}$가 실수부분의 방정식의 근이면 $${c * c}${sgn(-2 * c)}k${plus}=0$에서 $k=${c}$이고, 이때는 위의 중근인 경우와 같다.`
        : `한편 $x=${c}$가 실수부분의 방정식의 근이면 $${c * c}${sgn(-2 * c)}k${plus}=0$에서 $k=${k3}$이다. 이때 방정식은 $${at(k3)}=0$이고 두 근 $${c}$, $${2 * k3 - c}$ 가운데 $x=${c}$는 빠지므로 조건을 만족하는 $x$는 $${2 * k3 - c}$ 하나뿐이다.`;
    return {
      branch:
        k3 === undefined ? "중근이 빠져 버림" : "한 근이 빠지는 경우가 답에 듦",
      slots: [plus, lin(c)],
      answer: `$${s}$`,
      steps: [
        `$z=a+bi$($a$, $b$는 실수)에 대하여 $z^2=a^2-b^2+2abi$가 음의 실수이려면 $ab=0$이고 $a^2-b^2<0$이어야 하므로 $a=0$, $b\\neq 0$이다. 따라서 $${re}=0$이고 $x\\neq ${c}$인 실수 $x$가 오직 하나여야 한다.`,
        `실수부분의 방정식의 판별식을 $D$라 하면 $\\dfrac{D}{4}=k^2-(${constant})=${K}=${factored(k1, k2, "k")}$이다.`,
        `중근을 가지면 $k=${k1}$ 또는 $k=${k2}$이고 중근은 $x=k$이다. ${c === k2 ? `$k=${k2}$이면 중근이 $${c}$여서 조건을 만족하는 $x$가 없으므로 버리고, $k=${k1}$이면 중근 $${k1}$ 하나가 조건을 만족한다.` : `두 중근 $${k1}$, $${k2}$는 모두 $${c}$가 아니므로 두 값 모두 조건을 만족한다.`}`,
        last,
        ks.length === 1
          ? `따라서 조건을 만족하는 $k$는 하나뿐이므로 구하는 합은 $${s}$이다.`
          : `따라서 모든 $k$의 값의 합은 $${added(ks)}$이다.`,
      ],
    };
  },
  check([constant, im]) {
    // 실수부분 x²-2kx+(qk+r)와 허수부분 x-c를 읽는다. 정수 k마다 실수부분의 실근 가운데 c가 아닌 것을 센다.
    const f = E(`x^2-2kx${constant}`);
    const c = -int(coef(E(String(im)), "x", 0));
    const ks = range(-40, 40).filter((k) => {
      const g = put(f, "k", k);
      const [B, C] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
      const D = B * B - 4 * C;
      if (D < 0) return false;
      const atC = c * c + B * c + C === 0;
      const count = D === 0 ? (atC ? 0 : 1) : atC ? 1 : 2;
      return count === 1;
    });
    need(ks.length >= 1);
    return res(
      n(sum(ks)),
      ks.map((k) => eq("k", n(k))),
    );
  },
});

/* ── 4. 두 절댓값의 합의 방정식이 정한 범위 + 실근의 조건 (응용 단답형) ──────────── */
/**
 * |k-p|+|k-q|=q-p(p<q)는 p≤k≤q인 모든 k에서 성립한다(수직선 위에서 두 점 사이). x²-2cx+k+d=0이 실근을 가지려면
 * D/4=c²-d-k≥0, 곧 k≤L. p<L<q이게 하여 두 끝이 모두 답을 가른다 — 절댓값의 범위를 빼면 정수가 끝없이 많고,
 * 실근을 «서로 다른 두 실근»(D>0)으로 읽으면 k=L이 빠진다.
 */
function absCase(p: number, q: number, c: number, d: number) {
  const L = c * c - d;
  const ks = range(p, Math.min(q, L));
  return { L, ks, sum: sum(ks) };
}
const absRange: HighSpec = spec({
  key: "absolute-range-and-real-roots",
  format: "단답형",
  difficulty: "응용",
  title: "두 절댓값의 합의 방정식을 만족하는 정수 가운데 실근을 갖게 하는 것",
  ability: "reasoning",
  plan: "두 절댓값의 합이 두 경계 사이의 거리와 같으므로 해가 두 경계 사이의 모든 수임을 알고, 판별식이 0 이상인 조건과 함께 만족하는 정수를 모은다.",
  why: "절댓값의 방정식의 해가 한 범위 전체이고, 판별식의 조건이 그 범위의 한쪽 끝을 자른다.",
  concepts: [1, 2, 3],
  pre: [ABS_EQ, PRE.absolute, PRE.disc],
  prompt:
    "방정식 $|@|+|@|=@$를 만족하는 정수 $k$ 가운데, $x$에 대한 이차방정식 $x^2@x+k@=0$이 실근을 갖도록 하는 모든 $k$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "|k-p|+|k-q|=q-p에서 p는 ±8 이하, q-p는 3~10, 방정식 x²-2cx+k+d=0에서 c는 ±1~4, d는 ±12 이하",
    when: "L=c²-d가 p<L<q이다(두 끝이 모두 답을 가른다). 답의 정수가 여섯 이하이고 합이 0이 아니다.",
    branch: "답의 정수가 셋 이하 / 넷 이상",
    load: "|d| 12 이하",
    each: () =>
      spread(
        grid(span(-8, 8), span(3, 10), nonzero(4), span(-12, 12)).map(
          ([p, g, c, d]) =>
            [p, p + g, c, d] as [number, number, number, number],
        ),
        "x08-absolute-range",
      ),
    test: (p: number, q: number, c: number, d: number) => {
      const { L, ks, sum: s } = absCase(p, q, c, d);
      return (
        ((L <= p || L >= q) && "판별식이 범위를 자르지 않음") ||
        (ks.length > 6 && "정수가 여섯보다 많음") ||
        ((!p || !q) && "절댓값 안이 k") ||
        (!d && "상수항이 k") ||
        (!s && "답이 0")
      );
    },
    // k를 옮기면 p, q, L이 함께 바뀌고, x를 -x로 바꾸면 c의 부호만 바뀐다.
    twin: (p: number, q: number, c: number, d: number) =>
      `${q - p}|${absCase(p, q, c, d).L - p}`,
    same: (p: number, q: number, c: number, d: number) => [
      `h8:mix-abs:${absCase(p, q, c, d).sum}`,
    ],
    count: 4,
  },
  make(p: number, q: number, c: number, d: number) {
    const { L, ks, sum: s } = absCase(p, q, c, d);
    const [A, B] = [lin(p, "k"), lin(q, "k")];
    return {
      branch: ks.length <= 3 ? "답의 정수가 셋 이하" : "답의 정수가 넷 이상",
      slots: [A, B, q - p, sgn(-2 * c), tail(d)],
      answer: `$${s}$`,
      steps: [
        `$k<${p}$일 때 좌변은 $-2k${tail(p + q)}$이고 $${q - p}$보다 크며, $k>${q}$일 때 좌변은 $2k${tail(-p - q)}$이고 $${q - p}$보다 크다. $${p}\\leq k\\leq ${q}$일 때 좌변은 늘 $${q - p}$이다. 따라서 방정식의 해는 $${p}\\leq k\\leq ${q}$인 모든 실수이다.`,
        `이차방정식이 실근을 가지려면 판별식을 $D$라 할 때 $\\dfrac{D}{4}=${c < 0 ? `(${c})` : c}^2-(k${tail(d)})\\geq 0$이어야 하므로 $k\\leq ${L}$이다.`,
        `두 조건을 함께 만족하는 정수는 $${p}\\leq k\\leq ${L}$인 ${ks.map((v) => `$k=${v}$`).join(", ")}이다.`,
        `따라서 구하는 합은 $${added(ks)}$이다.`,
      ],
    };
  },
  check([a1, b1, rhs, cx, dt]) {
    // 정수 k마다 절댓값의 방정식을 그대로 계산하고, 이차방정식의 판별식이 0 이상인지 본다.
    const [fa, fb] = [E(String(a1)), E(String(b1))];
    const f = E(`x^2${cx}x+k${dt}`);
    const ks = range(-60, 60).filter((k) => {
      const lhs =
        Math.abs(int(put(fa, "k", k))) + Math.abs(int(put(fb, "k", k)));
      if (lhs !== Number(rhs)) return false;
      const g = put(f, "k", k);
      const [B, C] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
      return B * B - 4 * C >= 0;
    });
    need(ks.length >= 1);
    return res(
      n(sum(ks)),
      ks.map((k) => eq("k", n(k))),
    );
  },
});

export const x08Mix: readonly HighSpec[] = [
  absRange,
  remainderSwap,
  radicalSign,
  squareNegative,
];
