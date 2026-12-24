/**
 * HC10215 삼차방정식과 사차방정식(2) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둔다. `args`는 비우고 `more`로 조건을 고른다. 삼차방정식의
 * 근과 계수의 관계(HC10217, 정밀검토)는 쓰지 않는다 — 이차방정식의 근과 계수의 관계(HC10209)와 계수 비교 · 복소수가
 * 서로 같을 조건(HC10201)만 쓴다. 차시 전체 «같은 수» 열쇠(`xcubic.ts`)로 공개한 문항 · 늘린 문항과 같은 방정식을
 * 다시 쓰지 않는다.
 *
 * 검산(check)은 인쇄된 발문만 읽고 풀이와 다른 길로 값을 구한다: 근은 `rootsOf`(유리수인 근의 후보 대입 · 두
 * 이차식의 곱으로 가르기)로 모두 구해 세고, 주어진 허근의 계수는 복소수가 서로 같을 조건으로, 최솟값은 정수 k를 모두
 * 넣어 수치로 센 근으로 찾는다.
 */
import { E, coef, n, need, put, res, val, type Sum } from "../check";
import { spec, type HighSpec } from "../spec";
import { grid, spread } from "./grid";
import {
  PRE,
  cT,
  discT,
  fx,
  lin,
  linear,
  orList,
  poly,
  sgn,
  sqrtT,
  strictPlaced,
  tm,
  wrap,
} from "./cubics/kit";
import { branch, nest } from "./cubics/c15a";
import {
  coefsOf,
  distinct,
  distinctReals,
  imags,
  mul,
  prodOf,
  reals,
  rootsOf,
  rootsText,
  same,
  sideOf,
  sumOf,
} from "./cubics/check";
import {
  eqKey,
  eqTwin,
  fourFactors,
  levelKey,
  levelTwin,
  nested,
  nonzero,
  ratioKey,
  seated,
  span,
} from "./xcubic";

/** x²+px-t=0의 판별식 */
const discOf = (p: number, t: number) => p * p + 4 * t;
/** 상수항의 합이 같은 두 짝으로 지을 수 있는 네 수(작은 것부터). 바깥 둘과 안쪽 둘의 합이 같다. */
const quads = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi), span(lo, hi))
    .filter(([a, b, c]) => a < b && b < c && b + c - a > c && b + c - a <= hi)
    .map(([a, b, c]) => [a, b, c, b + c - a]);
/** 바깥 둘 · 안쪽 둘의 곱과 일차항의 계수 */
const pairs = (u: readonly number[]) => ({
  P: u[0] * u[3],
  Q: u[1] * u[2],
  s: u[0] + u[3],
});
/** 네 일차식 (x+u)의 곱의 글 */
const fourText = (u: readonly number[]) => linear(u.map((v) => -v));
/** √v i 의 글(v>0) */
const imT = (v: number) => (sqrtT(v) === "1" ? "i" : `${sqrtT(v)}i`);
/** 정답과 같은 값의 오답 · 같은 값을 걷는다(설명대로 하면 정답이 나오는 잘못은 오답이 아니다) */
const clean = (v: number, list: readonly (readonly [number, string])[]) =>
  list.filter(
    ([w], i) =>
      w !== v && Number.isFinite(w) && list.findIndex(([u]) => u === w) === i,
  );
/**
 * `strictPlaced`와 같되, 고른 오답 넷과 정답 사이에 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그
 * 오답을 걷고 다시 놓는다(HC10104 d77aaeef4 재검토 5 — 짝이 하나뿐이면 풀지 않고 그 둘 가운데서 고른다).
 */
function seat(
  v: number,
  list: readonly (readonly [number, string])[],
  place: number,
) {
  const out = strictPlaced(v, list, place);
  const vals = [v, ...out.map(([w]) => Number(w))];
  const pairs = vals.filter((x) => x > 0 && vals.includes(-x)).length;
  if (v === 0 || !vals.includes(-v) || pairs >= 2) return out;
  return strictPlaced(
    v,
    list.filter(([w]) => w !== -v),
    place,
  );
}
/** 인쇄된 x³의 계수의 절반(공통부분 x²+px의 p) */
const halfCubic = (f: Sum) => {
  const top = val(coef(f, "x", 4));
  const c3 = val(coef(f, "x", 3));
  return Number(c3.n * top.d) / Number(c3.d * top.n) / 2;
};
/** 정수인 글 */
const intOf = (text: string) => {
  const v = Number(text.replace(/[{}()]/g, ""));
  need(Number.isInteger(v), "정수가 아닙니다.");
  return v;
};
/** `m+ni` 꼴의 글에서 실수부분과 허수부분 */
function complexOf(text: string): [number, number] {
  const m = /^(-?\d+)?(?:([+-])?(\d*)i)?$/.exec(text.trim());
  need(Boolean(m), "복소수의 글이 아닙니다.");
  const re = m![1] ? Number(m![1]) : 0;
  const im = text.includes("i")
    ? (m![2] === "-" ? -1 : 1) * (m![3] ? Number(m![3]) : 1)
    : 0;
  return [re, im];
}
/** 유리수인 값의 수 */
const num = (z: Sum) => Number(val(z).n) / Number(val(z).d);
/** (t+P)(t+Q)=k의 두 근 ts에서 두 짝의 상수항 P, Q를 되찾는다: P+Q=-(두 근의 합), PQ=k+(두 근의 곱) */
function pairConsts(ts: readonly Sum[], k: number): number[] {
  need(ts.length === 2, "치환한 값이 둘이 아닙니다.");
  const [a, b] = ts.map(num);
  const S = -(a + b);
  const d = Math.sqrt(S * S - 4 * (k + a * b));
  need(Number.isInteger(d), "두 짝의 상수항이 정수가 아닙니다.");
  return [(S - d) / 2, (S + d) / 2];
}
/** 공통부분의 값 t=z²+pz(근마다) */
const commonValues = (roots: readonly Sum[], p: number) =>
  distinct(roots.map((z) => sumOf([mul(z, z), mul(n(p), z)])));

/* ── 기본 ─────────────────────────────────────────────────────────────── */

const realSquareSum = spec({
  key: "real-root-square-sum-of-biquadratic",
  format: "객관식",
  difficulty: "기본",
  title: "복이차방정식의 실근의 제곱의 합",
  ability: "calculation",
  plan: "$x^2=t$로 놓아 $t$의 두 값을 구하고, 양수인 값에서 나온 두 실근만 골라 제곱하여 더한다.",
  why: "치환한 값이 음수이면 허근이 나온다는 것을 가려 실근만 골라야 한다.",
  concepts: [1],
  pre: [PRE.evenQuartic, PRE.factor],
  prompt: `사차방정식 $@=0$의 모든 실근의 제곱의 합은?`,
  args: [],
  more: {
    domain: "x²의 두 값 t1은 2~15, t2는 -12~-1, 정답 자리 0~4",
    when: "t1>0이면 두 실근, t2<0이면 두 허근이다. 실근의 제곱의 합은 2t1이다.",
    branch: "실근이 정수 / 무리수(같은 판단 — 다섯까지)",
    load: "계수의 절댓값 60 이하",
    each: () =>
      seated(spread(grid(span(2, 15), span(-12, -1)), "x15-real-square-sum")),
    test: (t1: number, t2: number) => Math.abs(t1 * t2) > 60 && "계수가 큼",
    twin: (t1: number, t2: number) => ratioKey(t1, t2),
    same: (t1: number, t2: number) => [eqKey([1, 0, -(t1 + t2), 0, t1 * t2])],
    count: 5,
  },
  make(t1: number, t2: number, place: number) {
    const v = 2 * t1;
    const r = sqrtT(t1);
    const z = imT(-t2);
    const wrong: [number, string][] = [
      [
        2 * (t1 + t2),
        `허근 $\\pm ${z}$의 제곱 $${t2}$까지 네 근의 제곱을 모두 더했다.`,
      ],
      [t1, `두 실근 $\\pm ${r}$ 가운데 한 근의 제곱만 구했다.`],
      [
        2 * (t1 - t2),
        `허근 $\\pm ${z}$의 제곱을 양수 $${-t2}$로 보아 네 근의 제곱을 모두 더했다.`,
      ],
      [t1 + t2, `$x^2$의 두 값 $${t1}$, $${t2}$를 한 번씩만 더했다.`],
      [2 * t2, `실근 대신 두 허근 $\\pm ${z}$의 제곱을 더했다.`],
      [
        t1 * t1 + t2 * t2,
        `$t$에 대한 이차방정식의 두 근 $${t1}$, $${t2}$의 제곱의 합을 구했다.`,
      ],
      [
        2 * t1 * t1,
        `$x^2=${t1}$에서 제곱근을 취하지 않고 실근을 $\\pm ${t1}$로 보아 제곱하여 더했다.`,
      ],
    ];
    return {
      branch: `${r.includes("sqrt") ? "실근이 무리수" : "실근이 정수"} · ${z.includes("sqrt") ? "허근의 허수부분이 무리수" : "허근의 허수부분이 정수"}`,
      slots: [poly([1, 0, -(t1 + t2), 0, t1 * t2])],
      answer: `$${v}$`,
      steps: [
        `$x^2=t$로 놓으면 $t^2${tm(-(t1 + t2), "t")}${sgn(t1 * t2)}=0$, 곧 $${linear([t1, t2], "t")}=0$이므로 $x^2=${t1}$ 또는 $x^2=${t2}$이다.`,
        `$x^2=${t1}$에서 $x=\\pm ${r}$이고 이 두 근은 실근이다. $x^2=${t2}$에서 $x=\\pm ${z}$이고 이 두 근은 허근이다.`,
        `따라서 실근은 $\\pm ${r}$ 둘이고, 그 제곱의 합은 $${t1}+${t1}=${v}$이다.`,
      ],
      wrong: seat(v, clean(v, wrong), place),
    };
  },
  check([s]) {
    const roots = reals(rootsOf(sideOf(`${s}=0`)));
    need(roots.length === 2, "실근이 둘이 아닙니다.");
    return res(sumOf(roots.map((z) => mul(z, z))));
  },
});

const imaginaryProductOfProduct = spec({
  key: "imaginary-product-of-common-part-product",
  format: "단답형",
  difficulty: "기본",
  title: "공통부분이 있는 두 이차식의 곱으로 된 방정식의 두 허근의 곱",
  ability: "calculation",
  plan: "되풀이되는 $x^2+px$를 한 문자로 놓아 이차방정식을 풀고, 판별식으로 허근을 가지는 쪽을 골라 두 근의 곱을 구한다.",
  why: "우변을 옮겨 전개해야 치환한 이차방정식이 서고, 되돌린 두 이차방정식 가운데 허근인 쪽을 가려야 한다.",
  concepts: [1],
  pre: [PRE.commonPart, PRE.disc, PRE.vieta],
  prompt: `방정식 $@=@$의 두 허근의 곱을 구하시오.`,
  args: [],
  more: {
    domain:
      "p는 ±1~5, 실근을 주는 값 tr과 허근을 주는 값 ti는 ±1~12(서로 다름), 왼쪽 괄호의 상수 a는 ±1~6",
    when: "우변이 0이 아니고 두 괄호의 상수가 서로 다르고 0이 아니다. tr에서 실근, ti에서 허근이 나온다.",
    branch: "실근인 쪽이 서로 다른 두 실근 / 중근",
    load: "우변의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(12), nonzero(12), nonzero(6)).filter(
          ([, a, b]) => a !== b,
        ),
        "x15-imaginary-product-of-product",
      ),
    test: (p: number, tr: number, ti: number, a: number) => {
      const b = -(tr + ti) - a;
      const k = a * b - tr * ti;
      if (b === 0 || a === b || k === 0 || Math.abs(k) > 60)
        return "괄호 · 우변";
      return (
        !(discOf(p, tr) >= 0 && discOf(p, ti) < 0) &&
        "tr이 실근, ti가 허근이 아님"
      );
    },
    twin: (p: number, tr: number, ti: number) =>
      eqTwin(nested(p, -(tr + ti), tr * ti)),
    same: (p: number, tr: number, ti: number) => [
      eqKey(nested(p, -(tr + ti), tr * ti)),
    ],
    count: 5,
  },
  make(p: number, tr: number, ti: number, a: number) {
    const b = -(tr + ti) - a;
    const k = a * b - tr * ti;
    const inner = `x^2${tm(p, "x")}`;
    const D = discOf(p, tr);
    return {
      branch: `${D > 0 ? "실근인 쪽이 서로 다른 두 실근" : "실근인 쪽이 중근"} · 일차항 ${p > 0 ? "양수" : "음수"}`,
      slots: [`(${inner}${sgn(a)})(${inner}${sgn(b)})`, k],
      answer: `$${-ti}$`,
      steps: [
        `두 이차식에 $${inner}$가 되풀이되므로 $${inner}=t$로 놓으면 $(t${sgn(a)})(t${sgn(b)})=${k}$이다. 전개하여 정리하면 $t^2${tm(a + b, "t")}${sgn(a * b - k)}=0$, 곧 $${linear([tr, ti], "t")}=0$이므로 $t=${tr}$ 또는 $t=${ti}$이다.`,
        `$t=${tr}$일 때 $x^2${tm(p, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, p, -tr)}$${D > 0 ? "로 양수이므로 서로 다른 두 실근" : "이므로 중근"}을 가진다.`,
        `$t=${ti}$일 때 $x^2${tm(p, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, p, -ti)}$로 음수이므로 두 허근을 가지고, 이차방정식의 근과 계수의 관계에서 두 허근의 곱은 $${-ti}$이다.`,
        `따라서 구하는 두 허근의 곱은 $${-ti}$이다.`,
      ],
    };
  },
  check([lhs, k]) {
    const f = sideOf(`${lhs}=${k}`);
    const roots = distinct(rootsOf(f));
    const ims = imags(roots);
    need(ims.length === 2, "허근이 둘이 아닙니다.");
    return res(prodOf(ims), commonValues(roots, halfCubic(f)));
  },
});

// «복이차방정식의 실근과 허근»(all-roots-of-biquadratic)은 HC10215 검토(msg_ff43f6a7dc91) 1에서 뺐다 — 기본 단답형
// imaginary-product-of-biquadratic의 풀이(x²=t, 양수 하나 · 음수 하나)를 그대로 되풀이한다. 빈자리는 채우지 않는다.

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** 네 일차식의 곱 = k에서 한쪽은 실근, 한쪽은 허근인 조건 */
function fourCase(u: readonly number[], tr: number) {
  const { P, Q, s } = pairs(u);
  const ti = -(P + Q) - tr;
  const k = (tr + P) * (tr + Q);
  return { P, Q, s, ti, k };
}
const fourTest = (u: readonly number[], tr: number) => {
  const { P, Q, s, ti, k } = fourCase(u, tr);
  if (P === 0 || Q === 0) return "짝의 상수항이 0";
  if (!(discOf(s, tr) > 0 && discOf(s, ti) < 0)) return "갈리지 않음";
  if (k === 0 || Math.abs(k) > 200) return "우변";
  if (s === 0 || tr === 0) return "일차항 · 치환값";
  return false;
};
const fourEq = (u: readonly number[], k: number) => {
  const cs = fourFactors(u);
  cs[4] -= k;
  return cs;
};

const imaginarySquareSum = spec({
  key: "imaginary-square-sum-of-four-factor-product",
  format: "객관식",
  difficulty: "응용",
  title: "네 일차식의 곱으로 된 방정식의 두 허근의 제곱의 합",
  ability: "understanding",
  plan: "상수항의 합이 같은 두 일차식끼리 짝지어 공통부분을 만들고, 허근을 가지는 이차방정식을 골라 두 근의 합과 곱으로 제곱의 합을 구한다.",
  why: "공통부분이 생기게 짝지어야 하고, 허근인 쪽을 판별식으로 가린 뒤 근과 계수의 관계를 써야 한다.",
  concepts: [1],
  pre: [PRE.fourFactors, PRE.disc, PRE.vieta],
  prompt: `방정식 $@=@$의 두 허근을 $\\alpha$, $\\beta$라 할 때, $\\alpha^2+\\beta^2$의 값은?`,
  args: [],
  more: {
    domain:
      "네 수 u는 -6~8에서 바깥 둘과 안쪽 둘의 합이 같은 것, 실근을 주는 값 tr은 ±1~15, 정답 자리 0~4",
    when: "치환한 한 값에서 두 실근, 다른 값에서 두 허근이 나온다. 공통부분의 일차항이 0이 아니다.",
    branch: "공통부분의 일차항이 양수 / 음수(같은 판단 — 다섯까지)",
    load: "우변의 절댓값 200 이하",
    each: () =>
      seated(
        spread(grid(quads(-6, 8), nonzero(15)), "x15-imaginary-square-sum"),
      ),
    test: (u: number[], tr: number) => fourTest(u, tr),
    twin: (u: number[], tr: number) => eqTwin(fourEq(u, fourCase(u, tr).k)),
    same: (u: number[], tr: number) => [eqKey(fourEq(u, fourCase(u, tr).k))],
    count: 5,
  },
  make(u: number[], tr: number, place: number) {
    const { P, Q, s, ti, k } = fourCase(u, tr);
    const inner = `x^2${tm(s, "x")}`;
    const v = s * s + 2 * ti;
    const wrong: [number, string][] = [
      [
        s * s - 2 * ti,
        `두 허근의 곱을 상수항의 부호를 바꾸지 않은 $${ti}$로 보았다.`,
      ],
      [
        s * s + 2 * tr,
        `허근이 아닌 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 두 근으로 계산했다.`,
      ],
      [
        s * s,
        `$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 보아 $2\\alpha\\beta$를 빼지 않았다.`,
      ],
      [2 * ti, `두 허근의 합을 $0$으로 보아 $-2\\alpha\\beta$만 구했다.`],
      [2 * s * s + 2 * (tr + ti), `실근까지 네 근의 제곱을 모두 더했다.`],
      [s * s + 4 * ti, `$(\\alpha+\\beta)^2$에서 $4\\alpha\\beta$를 뺐다.`],
    ];
    return {
      branch: `${s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수"} · 실근 쪽 값 ${tr > 0 ? "양수" : "음수"}`,
      slots: [fourText(u), k],
      answer: `$${v}$`,
      steps: [
        `상수항의 합이 같도록 $${lin(-u[0])}${lin(-u[3])}=${inner}${sgn(P)}$, $${lin(-u[1])}${lin(-u[2])}=${inner}${sgn(Q)}$로 짝지어 곱하고 $${inner}=t$로 놓으면 $(t${sgn(P)})(t${sgn(Q)})=${k}$이다.`,
        `전개하여 정리하면 $t^2${tm(P + Q, "t")}${sgn(P * Q - k)}=0$, 곧 $${linear([tr, ti], "t")}=0$이므로 $t=${tr}$ 또는 $t=${ti}$이다.`,
        `$t=${tr}$일 때 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, s, -tr)}$로 양수이고, $t=${ti}$일 때 $x^2${tm(s, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, s, -ti)}$로 음수이다. 따라서 $\\alpha$, $\\beta$는 $x^2${tm(s, "x")}${sgn(-ti)}=0$의 두 근이고 $\\alpha+\\beta=${-s}$, $\\alpha\\beta=${-ti}$이다.`,
        `따라서 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${s * s}${sgn(2 * ti)}=${v}$이다.`,
      ],
      wrong: seat(v, clean(v, wrong), place),
    };
  },
  check([lhs, k]) {
    const ims = imags(distinct(rootsOf(sideOf(`${lhs}=${k}`))));
    need(ims.length === 2, "허근이 둘이 아닙니다.");
    return res(sumOf(ims.map((z) => mul(z, z))));
  },
});

const realRootCount = spec({
  key: "distinct-real-root-count-of-common-part-quartic",
  format: "단답형",
  // 이미 공통부분으로 묶인 식이라 전개까지 해야 하는 기본 단답형보다 단계가 적다(검토 3 — 응용에서 옮김).
  difficulty: "기본",
  title: "공통부분이 있는 사차방정식의 서로 다른 실근의 개수",
  ability: "understanding",
  plan: "공통부분을 한 문자로 놓아 그 값을 구하고, 값마다 되돌린 이차방정식의 판별식으로 실근의 개수를 세어 더한다.",
  why: "치환한 값마다 실근이 둘, 하나(중근), 없음으로 갈리므로 판별식의 부호를 셋으로 나누어 세야 한다.",
  concepts: [1, 2],
  pre: [PRE.commonPart, PRE.disc],
  prompt: `사차방정식 $@=0$의 서로 다른 실근의 개수를 구하시오.`,
  args: [],
  more: {
    domain: "p는 ±1~6, 치환한 두 값 t1>t2는 -12~12",
    when: "두 값 가운데 적어도 하나에서 중근이 나오거나 허근이 나온다(모두 두 실근이면 4로 정해져 판단이 없다). 실근이 하나 이상 있다.",
    branch: "중근이 있음 / 허근이 있음 / 둘 다 있음 — 세는 판단이 다르다",
    load: "계수의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(6), span(-12, 12), span(-12, 12)).filter(
          ([, a, b]) => a > b,
        ),
        "x15-real-count",
      ),
    test: (p: number, t1: number, t2: number) => {
      const ds = [t1, t2].map((t) => discOf(p, t));
      if (ds.every((d) => d > 0)) return "모두 두 실근";
      if (ds.every((d) => d < 0)) return "실근 없음";
      if (t1 + t2 === 0 || t1 * t2 === 0) return "항이 빠짐";
      return Math.abs(t1 * t2) > 60 && "계수가 큼";
    },
    twin: (p: number, t1: number, t2: number) =>
      eqTwin(nested(p, -(t1 + t2), t1 * t2)),
    same: (p: number, t1: number, t2: number) => [
      eqKey(nested(p, -(t1 + t2), t1 * t2)),
    ],
    // 답은 1, 2, 3뿐이다(0은 «실근이 없다», 4는 판단이 없다). 같은 답이 삼분의 일을 넘지 않으려면 셋까지다.
    count: 3,
  },
  make(p: number, t1: number, t2: number) {
    const inner = `x^2${tm(p, "x")}`;
    const ds = [t1, t2].map((t) => discOf(p, t));
    const cnt = ds.map((d) => (d > 0 ? 2 : d === 0 ? 1 : 0));
    const total = cnt[0] + cnt[1];
    const line = (t: number, d: number) => {
      const head = `$t=${t}$일 때 $x^2${tm(p, "x")}${sgn(-t)}=0$의 판별식은 $${discT(1, p, -t)}$`;
      if (d > 0) return `${head}로 양수이므로 서로 다른 실근이 $2$개이다.`;
      if (d === 0) return `${head}이므로 중근 하나, 곧 실근이 $1$개이다.`;
      return `${head}로 음수이므로 실근이 없다.`;
    };
    const hasDouble = ds.includes(0);
    const hasImag = ds.some((d) => d < 0);
    return {
      branch:
        hasDouble && hasImag
          ? "중근과 허근이 모두 있음"
          : hasDouble
            ? "중근이 있음"
            : "허근이 있음",
      slots: [nest(inner, -(t1 + t2), t1 * t2)],
      answer: `$${total}$`,
      steps: [
        `$${inner}=t$로 놓으면 $t^2${tm(-(t1 + t2), "t")}${sgn(t1 * t2)}=0$, 곧 $${linear([t1, t2], "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
        line(t1, ds[0]),
        line(t2, ds[1]),
        `$t$의 값이 다르면 $${inner}$의 값이 다르므로 두 이차방정식에 같은 근은 없다. 따라서 서로 다른 실근의 개수는 ${
          cnt.every((c) => c > 0)
            ? `$${cnt[0]}+${cnt[1]}=${total}$`
            : `$${total}$`
        }이다.`,
      ],
    };
  },
  check([s]) {
    const f = sideOf(`${s}=0`);
    const roots = distinct(rootsOf(f));
    return res(reals(roots).length, commonValues(roots, halfCubic(f)));
  },
});

const realRootsOfFour = spec({
  key: "real-roots-of-four-factor-product",
  format: "서술형",
  difficulty: "응용",
  title: "네 일차식의 곱으로 된 방정식의 실근",
  ability: "problem_solving",
  plan: "상수항의 합이 같은 두 일차식끼리 짝지어 공통부분을 만들고, 치환한 이차방정식의 두 값마다 실근이 있는지 판별식으로 가려 실근만 구한다.",
  why: "짝을 바르게 지어 공통부분을 만들고, 우변을 옮겨 치환한 방정식을 푼 뒤 실근이 없는 쪽을 판별식으로 버려야 한다.",
  concepts: [1, 2],
  pre: [PRE.fourFactors, PRE.disc, PRE.formula],
  prompt: `방정식 $@=@$의 실근을 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "네 수 u는 -6~8에서 바깥 둘과 안쪽 둘의 합이 같은 것, 실근을 주는 값 tr은 ±1~15",
    when: "치환한 한 값에서 두 실근, 다른 값에서 두 허근이 나온다. 우변 · 공통부분의 일차항 · tr이 0이 아니다(0이면 «우변을 옮기지 않은» · «이항하지 않은» 오류가 정답이 된다).",
    branch: "실근이 유리수 / 무리수(같은 판단 — 다섯까지)",
    load: "우변의 절댓값 200 이하",
    each: () =>
      spread(grid(quads(-6, 8), nonzero(15)), "x15-real-roots-of-four"),
    test: (u: number[], tr: number) => {
      const { P, Q, k } = fourCase(u, tr);
      // 우변을 옮기지 않은 오류(t=k-P 또는 t=k-Q)가 실근을 주는 값과 같으면 그 오류가 정답에 닿는다.
      return (
        fourTest(u, tr) || ((k - P === tr || k - Q === tr) && "오류가 정답")
      );
    },
    twin: (u: number[], tr: number) => eqTwin(fourEq(u, fourCase(u, tr).k)),
    same: (u: number[], tr: number) => [eqKey(fourEq(u, fourCase(u, tr).k))],
    count: 5,
  },
  make(u: number[], tr: number) {
    const { P, Q, s, ti, k } = fourCase(u, tr);
    const inner = `x^2${tm(s, "x")}`;
    const br = branch(s, tr);
    const answer = orList(br.z.list);
    // 치환하지 않고 바로 인수분해하는 길(검토 5)이 뒤 기준마다 이어지게 둔다.
    const [gr, gi] = [poly([1, s, -tr]), poly([1, s, -ti])];
    const direct = `바로 인수분해했으면`;
    return {
      branch: `${br.z.rational ? "실근이 유리수" : "실근이 무리수"} · 일차항 ${s > 0 ? "양수" : "음수"}`,
      slots: [fourText(u), k],
      answer,
      steps: [
        [
          `상수항의 합이 같도록 $${lin(-u[0])}${lin(-u[3])}=${inner}${sgn(P)}$, $${lin(-u[1])}${lin(-u[2])}=${inner}${sgn(Q)}$로 짝지어 곱하고 $${inner}=t$로 놓으면 $(t${sgn(P)})(t${sgn(Q)})=${k}$이다.`,
          `일차식을 둘씩 짝지어 곱했으나 공통부분이 생기도록 짝짓지 못했다.`,
          // 별책 풀이 높이(228.6mm — 233.3mm이던 것): 다른 풀이와 기준 2의 «곧»으로 이은 식을 뜻을 그대로 짧게 쓴다.
          `좌변을 전개한 뒤 $${inner}$로 묶거나, 전개한 $${poly(fourEq(u, k))}=0$을 $(${gr})(${gi})=0$으로 바로 인수분해해도 된다.`,
          `$${lin(-u[0])}${lin(-u[1])}$, $${lin(-u[2])}${lin(-u[3])}$끼리 짝지어 공통부분이 생기지 않았는데 같은 문자로 놓았다.`,
          [],
        ],
        [
          `전개하여 정리한 $t^2${tm(P + Q, "t")}${sgn(P * Q - k)}=${linear([tr, ti], "t")}=0$에서 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t$에 대한 방정식을 세웠으나 우변을 옮겨 정리한 이차방정식의 근을 바르게 구하지 못했다.`,
          `근의 공식으로 $t$의 값을 구해도 된다. ${direct} 두 이차식 $${gr}$, $${gi}$를 바르게 얻은 것으로 본다.`,
          `우변의 $${k}$를 옮기지 않고 $t${sgn(P)}=${k}$ 또는 $t${sgn(Q)}=${k}$로 풀었다.`,
        ],
        [
          `$t=${tr}$일 때 ${br.text}`,
          `$t=${tr}$을 되돌려 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
          `${br.z.rational ? `인수분해 대신 근의 공식을 써도 된다.` : `완전제곱식으로 고쳐 풀어도 된다.`} ${direct} 인수 $${gr}$에서 같은 이차방정식을 푼다.`,
          `$${inner}=${tr}$에서 이항하지 않고 $${inner}=0$을 풀었다.`,
        ],
        [
          `$t=${ti}$일 때 $x^2${tm(s, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, s, -ti)}$로 음수이므로 실근이 없다.`,
          `$t=${ti}$을 되돌려 이차방정식을 세웠으나 실근이 있는지 판별식으로 따지지 않았다.`,
          `$x^2${tm(s, "x")}${sgn(-ti)}$를 완전제곱식으로 고쳐 그 값이 언제나 양수임을 보여도 된다. ${direct} 인수 $${gi}$에 대해 같은 판단을 한다.`,
          `판별식이 음수인 이 이차방정식의 허근까지 실근으로 적었다.`,
          [1],
        ],
        `따라서 구하는 실근은 ${answer}이다.`,
      ],
    };
  },
  check([lhs, k]) {
    const f = sideOf(`${lhs}=${k}`);
    const roots = distinct(rootsOf(f));
    const real = reals(roots);
    need(real.length === 2, "실근이 둘이 아닙니다.");
    const p = halfCubic(f);
    const ts = commonValues(roots, p);
    const sides = pairConsts(ts, intOf(k)).map((c) => E(poly([1, p, c])));
    const ti = ts.find(
      (t) => !real.some((z) => same(sumOf([mul(z, z), mul(n(p), z)]), t)),
    )!;
    return res(rootsText(real), sides, ts, real, [p * p + 4 * num(ti)]);
  },
});

/* ── 심화하 ─────────────────────────────────────────────────────────────── */

const biquadraticFromRoot = spec({
  key: "coefficient-sum-of-biquadratic-from-imaginary-root",
  format: "객관식",
  // 근을 넣어 실수부분과 허수부분을 견주면 a, b가 바로 나와 조건 해석 · 경우 나누기가 없다(검토 3 — 심화하에서 옮김).
  difficulty: "응용",
  title: "한 허근이 주어진 복이차방정식의 두 계수의 합",
  ability: "problem_solving",
  plan: "주어진 허근의 켤레와, $x$를 $-x$로 바꾸어도 근이 되는 두 수까지 네 근을 모두 찾아 두 이차식의 곱으로 식을 세운다.",
  why: "계수가 실수라서 켤레가 근이라는 판단과, 홀수 차수의 항이 없어 부호를 바꾼 수도 근이라는 판단을 함께 써야 네 근이 정해진다.",
  concepts: [1, 5],
  pre: [PRE.conjPair, PRE.evenQuartic, PRE.squareDiff],
  idle: {
    slots: [0],
    why: "계수가 실수이고 홀수 차수의 항이 없으므로 주어진 근의 허수부분의 부호를 바꾼 수도 근이고, 같은 방정식을 나타낸다.",
  },
  prompt: `사차방정식 $x^4+ax^2+b=0$의 한 근이 $@$일 때, $a+b$의 값은? (단, $a$, $b$는 실수이다.)`,
  args: [],
  more: {
    domain: "허근 c+di의 c는 1~4, d는 1~5(c≠d), 정답 자리 0~4",
    when: "c=d이면 x²의 계수가 0이 되어 «b만 구한» 오답이 정답과 같아진다.",
    branch: "x²의 계수가 양수(d>c) / 음수(d<c)",
    load: "b=(c²+d²)² 900 이하",
    each: () =>
      seated(
        spread(
          grid(span(1, 4), span(1, 5)).filter(([c, d]) => c !== d),
          "x15-biquadratic-from-root",
        ),
      ),
    test: (c: number, d: number) => (c * c + d * d) ** 2 > 900 && "계수가 큼",
    twin: (c: number, d: number) => ratioKey(c, d),
    same: (c: number, d: number) => {
      const s = c * c + d * d;
      return [eqKey([1, 0, 2 * d * d - 2 * c * c, 0, s * s])];
    },
    count: 5,
  },
  make(c: number, d: number, place: number) {
    const s = c * c + d * d;
    const a = 2 * s - 4 * c * c;
    const b = s * s;
    const v = a + b;
    const z = cT(c, d);
    const s2 = c * c - d * d;
    const wrong: [number, string][] = [
      [
        2 * s + 4 * c * c + b,
        `$(x^2+${s})^2$에서 $${4 * c * c}x^2$을 빼지 않고 더했다.`,
      ],
      [
        2 * s2 - 4 * c * c + s2 * s2,
        `두 켤레근의 곱을 $${c * c}-${d * d}$로 계산했다.`,
      ],
      [a + s, `$b$를 두 허근 $${z}$, $${cT(c, -d)}$의 곱 $${s}$로만 보았다.`],
      [a, `$b$를 빠뜨리고 $a$만 구했다.`],
      [b, `$a$를 빠뜨리고 $b$만 구했다.`],
      [-a + b, `$x^2$의 계수의 부호를 바꾸어 $a=${-a}$로 썼다.`],
      [
        s - 2 * c,
        `$x^2=t$로 놓은 $t$에 대한 이차방정식의 두 근을 $${z}$, $${cT(c, -d)}$로 보아 $a=${-2 * c}$, $b=${s}$로 구했다.`,
      ],
    ];
    return {
      branch: `${a > 0 ? "x²의 계수가 양수" : "x²의 계수가 음수"} · 실수부분 ${c % 2 ? "홀수" : "짝수"}`,
      slots: [z],
      answer: `$${v}$`,
      steps: [
        `계수가 실수이므로 $${cT(c, -d)}$도 근이다. 또 홀수 차수의 항이 없어 $x$에 $-x$를 넣어도 같은 식이므로 $${cT(-c, -d)}$, $${cT(-c, d)}$도 근이다.`,
        `$${z}$, $${cT(c, -d)}$를 근으로 하는 이차방정식은 두 근의 합이 $${2 * c}$, 곱이 $${s}$이므로 $x^2${tm(-2 * c, "x")}+${s}=0$이고, $${cT(-c, d)}$, $${cT(-c, -d)}$를 근으로 하는 이차방정식은 $x^2${tm(2 * c, "x")}+${s}=0$이다.`,
        `따라서 $x^4+ax^2+b=(x^2+${s}${tm(-2 * c, "x")})(x^2+${s}${tm(2 * c, "x")})=(x^2+${s})^2-${4 * c * c}x^2=x^4${tm(a, "x^2")}+${b}$이다.`,
        `$a=${a}$, $b=${b}$이므로 $a+b=${v}$이다.`,
      ],
      wrong: seat(v, clean(v, wrong), place),
    };
  },
  check([z]) {
    // 복소수가 서로 같을 조건: z⁴+az²+b=0의 허수부분과 실수부분
    const [c, d] = complexOf(z);
    need(d !== 0 && c !== 0, "허근이 아닙니다.");
    const [r2, i2] = [c * c - d * d, 2 * c * d];
    const [r4, i4] = [r2 * r2 - i2 * i2, 2 * r2 * i2];
    const a = -i4 / i2;
    const b = -r4 - a * r2;
    return res(a + b);
  },
});

/** p·r 의 글(p=±1이면 계수를 쓰지 않는다) */
const timesT = (p: number, r: number) => {
  const body =
    p === 1 || p === -1 ? wrap(r) : `${Math.abs(p)}\\times ${wrap(r)}`;
  return p < 0 ? `-${body}` : `+${body}`;
};

const productFromGivenRoot = spec({
  key: "imaginary-product-from-given-root-of-common-part-quartic",
  format: "단답형",
  difficulty: "심화하",
  title: "한 실근이 주어진 공통부분 꼴의 사차방정식의 두 허근의 곱",
  ability: "problem_solving",
  plan: "주어진 근으로 공통부분의 값 하나를 구하고, 치환한 이차방정식의 두 근의 합으로 다른 값을 구한 뒤 그 값에서 나오는 허근의 곱을 구한다.",
  why: "모르는 상수 $k$를 구하지 않고도 두 근의 합으로 다른 값을 찾을 수 있다는 판단과, 그 값에서 허근이 나오는지 판별식으로 가리는 판단이 이어진다.",
  concepts: [1],
  pre: [PRE.commonPart, PRE.vieta, PRE.disc],
  // k는 발문의 틀에 둔다(칸에 두면 +k를 -k로 바꾼 변조도 같은 답이라 변조가 드러나지 않는다).
  prompt: `사차방정식 $@+k=0$의 한 근이 $@$일 때, 이 방정식의 두 허근의 곱을 구하시오. (단, $k$는 실수이다.)`,
  args: [],
  more: {
    domain:
      "공통부분 x²+px의 p는 ±1~5, (x²+px)의 계수 A는 ±1~20, 주어진 근 r는 ±1~6",
    when: "r가 주는 값 t0=r²+pr와 다른 값 t'=-A-t0가 다르고, t'에서 허근이 나온다.",
    branch: "주어진 근 쪽이 서로 다른 두 실근 / 중근",
    load: "k의 절댓값 400 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(20), nonzero(6)),
        "x15-product-from-root",
      ),
    test: (p: number, A: number, r: number) => {
      const t0 = r * r + p * r;
      const tp = -A - t0;
      if (tp === t0 || discOf(p, tp) >= 0) return "다른 값에서 허근이 아님";
      return Math.abs(t0 * tp) > 400 && "k가 큼";
    },
    twin: (p: number, A: number, r: number) => {
      const t0 = r * r + p * r;
      return eqTwin(nested(p, A, t0 * (-A - t0)));
    },
    same: (p: number, A: number, r: number) => {
      const t0 = r * r + p * r;
      return [eqKey(nested(p, A, t0 * (-A - t0)))];
    },
    count: 5,
  },
  make(p: number, A: number, r: number) {
    const inner = `x^2${tm(p, "x")}`;
    const t0 = r * r + p * r;
    const tp = -A - t0;
    return {
      branch: `${discOf(p, t0) > 0 ? "주어진 근 쪽이 서로 다른 두 실근" : "주어진 근 쪽이 중근"} · 일차항 ${p > 0 ? "양수" : "음수"}`,
      slots: [`(${inner})^2${tm(A, `(${inner})`)}`, r],
      answer: `$${-tp}$`,
      steps: [
        `$${inner}=t$로 놓으면 $t^2${tm(A, "t")}+k=0$이다.`,
        `$x=${r}$이 근이므로 $t=${wrap(r)}^2${timesT(p, r)}=${t0}$은 이 이차방정식의 한 근이다. 이차방정식의 근과 계수의 관계에서 두 근의 합이 $${-A}$이므로 다른 한 근은 $t=${-A}${sgn(-t0)}=${tp}$이다.`,
        `$t=${t0}$일 때 $x^2${tm(p, "x")}${sgn(-t0)}=0$은 실근 $x=${r}$을 가지고 계수가 실수인 이차방정식이므로 다른 근도 실근이다.`,
        `$t=${tp}$일 때 $x^2${tm(p, "x")}${sgn(-tp)}=0$의 판별식은 $${discT(1, p, -tp)}$로 음수이므로 두 허근을 가지고, 그 곱은 $${-tp}$이다.`,
        `따라서 구하는 두 허근의 곱은 $${-tp}$이다.`,
      ],
    };
  },
  check([lhs, r]) {
    lhs = `${lhs}+k`;
    const g = put(E(lhs), "x", n(intOf(r)));
    const kv = val(coef(g, "k", 0))
      .neg()
      .div(val(coef(g, "k", 1)));
    const f = put(E(lhs), "k", n(Number(kv.n), Number(kv.d)));
    const ims = imags(distinct(rootsOf(f)));
    need(ims.length === 2, "허근이 둘이 아닙니다.");
    return res(prodOf(ims));
  },
});

/**
 * 다른 한 값을 구할 때의 흔한 잘못과 그 값. 그대로 해도 나머지 실근이 정답과 같으면 그 잘못은 쓰지 않는다(검토 4 —
 * «두 근의 합의 부호»로 얻은 값이 주어진 근 쪽의 값과 같으면 실근이 더 나오지 않아 정답이 된다). 둘 다 정답이 되면 null.
 */
function slipOf(u: readonly number[], r: number): [number, string] | null {
  const { P, Q, s } = pairs(u);
  const t0 = r * r + s * r;
  const tp = -(P + Q) - t0;
  const ok = (w: number) =>
    w !== t0 && w !== tp && !(discOf(s, w) < 0 && discOf(s, tp) < 0);
  const a = P + Q - t0;
  if (ok(a))
    return [
      a,
      `두 근의 합을 $${P + Q}$로 보아 다른 한 값을 $t=${a}$로 구했다.`,
    ];
  const b = -(P + Q) + t0;
  if (ok(b))
    return [
      b,
      `두 근의 합에서 $${t0}$을 빼지 않고 더하여 다른 한 값을 $t=${-(P + Q)}${sgn(t0)}=${b}$로 구했다.`,
    ];
  return null;
}
/** 내림차순 계수 cs를 x-r로 나눈 몫(조립제법) */
const divideBy = (cs: readonly number[], r: number) =>
  cs
    .slice(0, -1)
    .reduce<number[]>(
      (q, c) => [...q, c + (q.length ? r * q[q.length - 1] : 0)],
      [],
    );

const restOfFour = spec({
  key: "remaining-real-roots-of-four-factor-product-with-given-root",
  format: "서술형",
  difficulty: "심화하",
  title: "한 근이 주어진 네 일차식의 곱으로 된 방정식의 나머지 실근",
  ability: "problem_solving",
  plan: "짝지어 공통부분을 만든 뒤 주어진 근으로 공통부분의 값 하나를 구하고, 두 근의 합으로 다른 값을 구해 값마다 실근을 구한다.",
  why: "우변의 $k$를 구하지 않고 두 근의 합으로 다른 값을 찾는 판단, 주어진 근 쪽의 다른 근을 빠뜨리지 않는 판단, 다른 값에서 실근이 있는지 가리는 판단이 이어진다.",
  concepts: [1, 2],
  pre: [PRE.fourFactors, PRE.vieta, PRE.disc],
  prompt: `방정식 $@=k$의 한 근이 $@$일 때, 이 방정식의 나머지 실근을 모두 구하고, 그 과정을 서술하시오. (단, $k$는 실수이다.)`,
  args: [],
  more: {
    domain:
      "네 수 u는 -6~8에서 바깥 둘과 안쪽 둘의 합이 같은 것, 주어진 근 r는 -8~8",
    when: "공통부분의 일차항 s, 두 짝의 상수항의 합, 주어진 근이 주는 값 t0이 0이 아니다(0이면 «합의 부호» · «이항하지 않은» 오류가 정답이 된다). r는 x=-s/2가 아니다. 다른 값 t'이 t0과 다르고 중근을 주지 않는다. 다른 값에서 허근이 나오면 «부호를 바꾼 합»으로 얻은 값에서는 실근이 나와야 그 오류가 정답과 다르다.",
    branch: "다른 값에서 실근이 나옴 / 나오지 않음 — 버리는 판단이 있고 없음",
    load: "k의 절댓값 300 이하",
    each: () => spread(grid(quads(-6, 8), span(-8, 8)), "x15-rest-of-four"),
    test: (u: number[], r: number) => {
      const { P, Q, s } = pairs(u);
      const t0 = r * r + s * r;
      const tp = -(P + Q) - t0;
      if (s === 0 || P + Q === 0 || P * Q === 0 || t0 === 0 || 2 * r === -s)
        return "0인 값";
      // 주어진 근이 한 일차식의 근이면 k=0이라 나머지 근을 식에서 그대로 읽는다(검토 2).
      if ((t0 + P) * (t0 + Q) === 0) return "주어진 근이 인수의 근";
      if (tp === t0 || discOf(s, tp) === 0) return "다른 값";
      if (slipOf(u, r) === null) return "오류가 정답";
      return Math.abs((t0 + P) * (t0 + Q)) > 300 && "k가 큼";
    },
    // 같은 방정식에서 주어진 근만 같은 쪽의 다른 근으로 바꾼 것(r → -s-r)은 같은 문항이다.
    twin: (u: number[], r: number) => {
      const { P, Q, s } = pairs(u);
      const t0 = r * r + s * r;
      return eqTwin(fourEq(u, (t0 + P) * (t0 + Q)));
    },
    same: (u: number[], r: number) => {
      const { P, Q, s } = pairs(u);
      const t0 = r * r + s * r;
      return [eqKey(fourEq(u, (t0 + P) * (t0 + Q)))];
    },
    count: 5,
  },
  make(u: number[], r: number) {
    const { P, Q, s } = pairs(u);
    const t0 = r * r + s * r;
    const tp = -(P + Q) - t0;
    const o = -s - r;
    const inner = `x^2${tm(s, "x")}`;
    const real = discOf(s, tp) > 0;
    const bp = branch(s, tp);
    const answer = orList(real ? [o, ...bp.z.list] : [o]);
    // 근을 넣어 k를 구하고 전개해 조립제법으로 묶는 길(검토 8)이 뒤 기준마다 이어지게 둔다.
    const k = (t0 + P) * (t0 + Q);
    const quartic = fourEq(u, k);
    const cubic = divideBy(quartic, r);
    const rest = poly([1, s, -tp]);
    const slip = slipOf(u, r)!;
    return {
      branch: `${real ? "다른 값에서 실근이 나옴" : "다른 값에서 실근이 나오지 않음"} · 일차항 ${s > 0 ? "양수" : "음수"}`,
      slots: [fourText(u), r],
      answer,
      steps: [
        [
          `상수항의 합이 같도록 $${lin(-u[0])}${lin(-u[3])}=${inner}${sgn(P)}$, $${lin(-u[1])}${lin(-u[2])}=${inner}${sgn(Q)}$로 짝지어 곱하고 $${inner}=t$로 놓으면 $(t${sgn(P)})(t${sgn(Q)})=k$이다.`,
          `일차식을 둘씩 짝지어 곱했으나 공통부분이 생기도록 짝짓지 못했다.`,
          // 별책 풀이 높이(228.6mm — 244.3 ~ 249.5mm이던 것): 기준 1은 t에 대한 방정식 (t+P)(t+Q)=k에서 멈추고(두 근의
          // 합은 기준 2가 이 식에서 읽는다), 기준 2 · 3은 까닭(주어진 근의 t · 두 근의 합 · 인수분해)과 결론만 남기고,
          // 다른 풀이(k를 구해 전개하는 길)는 뜻을 그대로 짧게 쓴다. 검산이 읽는 값은 그대로 그 줄에 있다.
          `좌변을 전개한 뒤 $${inner}$로 묶거나, $x=${r}$을 넣은 $k=${k}$로 좌변을 전개하여 $${poly(quartic)}=0$으로 정리해도 된다.`,
          `$${lin(-u[0])}${lin(-u[1])}$, $${lin(-u[2])}${lin(-u[3])}$끼리 짝지어 공통부분이 생기지 않았는데 같은 문자로 놓았다.`,
          [],
        ],
        [
          `$x=${r}$이 근이므로 $t=${wrap(r)}^2${timesT(s, r)}=${t0}$이 한 근이고, 두 근의 합이 $${-(P + Q)}$이므로 다른 근은 $t=${-(P + Q)}${sgn(-t0)}=${tp}$이다.`,
          `주어진 근에서 $t$의 값 $${t0}$을 구했으나 다른 한 값을 구하지 못했다.`,
          `$k=${k}$를 구해 $t$에 대한 이차방정식을 풀거나, 전개한 식을 조립제법으로 $x${sgn(-r)}$로 나눈 $(x${sgn(-r)})(${poly(cubic)})=0$을 얻어도 된다.`,
          slip[1],
        ],
        [
          `$t=${t0}$일 때 $x^2${tm(s, "x")}${sgn(-t0)}=${linear([r, o])}=0$이므로 주어진 근 말고 $x=${o}$이 근이다.`,
          `$t=${t0}$을 되돌려 이차방정식을 세웠으나 주어진 근 말고 다른 한 근을 구하지 못했다.`,
          `두 근의 합 $${-s}$에서 $${-s}-${wrap(r)}=${o}$로 구하거나, 전개했으면 $${poly(cubic)}$에 $x=${o}$을 넣은 값이 $0$이므로 조립제법으로 $(x${sgn(-o)})(${rest})$를 얻어도 된다.`,
          `$${inner}=${t0}$에서 이항하지 않고 $${inner}=0$을 풀었다.`,
          [1],
        ],
        real
          ? [
              `$t=${tp}$일 때 ${bp.text.replace("=0$에서 근의 공식으로 ", "=0$에서 ")}`,
              `$t=${tp}$을 되돌려 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
              `${bp.z.rational ? `인수분해 대신 근의 공식을 써도 된다.` : `완전제곱식으로 고쳐 풀어도 된다.`} 전개했으면 나눈 몫 $${rest}=0$을 같은 방법으로 푼다.`,
              `$x^2${tm(s, "x")}${sgn(-tp)}=0$의 두 근의 부호를 바꾸어 읽었다.`,
              [1],
            ]
          : [
              `$t=${tp}$일 때 $x^2${tm(s, "x")}${sgn(-tp)}=0$의 판별식은 $${discT(1, s, -tp)}$로 음수이므로 실근이 없다.`,
              `$t=${tp}$을 되돌려 이차방정식을 세웠으나 실근이 있는지 판별식으로 따지지 않았다.`,
              `$x^2${tm(s, "x")}${sgn(-tp)}$를 완전제곱식으로 고쳐 그 값이 언제나 양수임을 보여도 된다. 전개했으면 나눈 몫 $${rest}$에 대해 같은 판단을 한다.`,
              `판별식이 음수인 이 이차방정식의 허근까지 실근으로 적었다.`,
              [1],
            ],
        `따라서 나머지 실근은 ${answer}이다.`,
      ],
    };
  },
  check([lhs, r]) {
    const x0 = intOf(r);
    const kv = val(put(sideOf(lhs), "x", n(x0)));
    const f = sideOf(`${lhs}=${Number(kv.n) / Number(kv.d)}`);
    const roots = distinct(rootsOf(f));
    const rest = reals(roots).filter((z) => !same(z, n(x0)));
    need(rest.length >= 1, "나머지 실근이 없습니다.");
    const p = halfCubic(f);
    const t = (z: Sum) => sumOf([mul(z, z), mul(n(p), z)]);
    const ts = commonValues(roots, p);
    const t0 = t(n(x0));
    const sides = pairConsts(ts, Number(kv.n) / Number(kv.d)).map((c) =>
      E(poly([1, p, c])),
    );
    const mate = rest.filter((z) => same(t(z), t0));
    const far = rest.filter((z) => !same(t(z), t0));
    const tp = ts.find((v) => !same(v, t0))!;
    return res(
      rootsText(rest),
      sides,
      ts,
      mate,
      far.length ? far : [p * p + 4 * num(tp)],
    );
  },
});

/* ── 심화중 ─────────────────────────────────────────────────────────────── */

/** 실근이 없도록 하는 정수 k의 최솟값(공통부분 꼴): h는 t의 경계, 축은 -A/2 */
function noRealCommon(p: number, A: number) {
  const h = -(p * p) / 4;
  const axis = -A / 2;
  const bD = (A * A) / 4;
  const bH = -h * h - A * h;
  const right = axis >= h;
  const bound = right ? bD : bH;
  return { h, axis, bD, bH, right, bound, v: Math.floor(bound) + 1 };
}
/** 같은 판단을 경계 hh로 한 최솟값 */
const minWith = (A: number, hh: number) =>
  Math.floor(-A / 2 >= hh ? (A * A) / 4 : -hh * hh - A * hh) + 1;

const noRealCommonMin = spec({
  key: "smallest-integer-for-no-real-root-of-common-part-quartic",
  format: "객관식",
  difficulty: "심화중",
  title: "공통부분 꼴의 사차방정식이 실근을 갖지 않는 정수의 최솟값",
  ability: "problem_solving",
  plan: "공통부분을 $t$로 놓고, $x$가 실수일 때 $t$가 가지는 값의 범위를 완전제곱식으로 구한 뒤, 치환한 이차방정식이 그 범위의 근을 갖지 않을 조건을 축의 위치로 나누어 세운다.",
  why: "실근의 유무가 $t$의 범위의 경곗값에 달려 있다는 판단과, 축이 경곗값의 어느 쪽에 있느냐에 따라 판별식 또는 경곗값에서의 함숫값으로 조건이 갈리는 판단이 함께 필요하다.",
  concepts: [1, 2],
  pre: [PRE.commonPart, PRE.disc, PRE.minMax],
  prompt: `사차방정식 $@+k=0$이 실근을 갖지 않도록 하는 정수 $k$의 최솟값은?`,
  args: [],
  more: {
    domain:
      "공통부분 x²+px의 p는 ±1~6, (x²+px)의 계수 A는 ±1~12, 정답 자리 0~4",
    when: "축이 경곗값의 오른쪽이면 판별식, 왼쪽이면 경곗값에서의 함숫값으로 정한다. 두 조건이 같은 최솟값을 주면 판단이 갈리지 않아 뺀다.",
    branch:
      "축이 경곗값의 오른쪽(판별식) / 왼쪽(경곗값에서의 함숫값) — 세우는 조건이 다르다",
    load: "답의 절댓값 200 이하",
    each: () =>
      seated(spread(grid(nonzero(6), nonzero(12)), "x15-no-real-common")),
    test: (p: number, A: number) => {
      const { v, bD, bH } = noRealCommon(p, A);
      if (Math.abs(v) > 200) return "답이 큼";
      return Math.floor(bD) === Math.floor(bH) && "두 조건의 답이 같음";
    },
    twin: (p: number, A: number) => levelTwin(nested(p, A, 0)),
    same: (p: number, A: number) => [levelKey(nested(p, A, 0))],
    count: 5,
  },
  make(p: number, A: number, place: number) {
    const inner = `x^2${tm(p, "x")}`;
    const { h, axis, bD, bH, right, bound, v } = noRealCommon(p, A);
    const H = fx(h);
    const fH = H.includes("frac") ? `f\\left(${H}\\right)` : `f(${H})`;
    const half = `\\left(x${p > 0 ? "+" : "-"}${fx(Math.abs(p) / 2)}\\right)^2`;
    const wrong: [number, string][] = [
      right
        ? [
            Math.floor(bH) + 1,
            `판별식을 따지지 않고 $t=${H}$에서의 함숫값이 양수인 것만으로 구했다.`,
          ]
        : [
            Math.floor(bD) + 1,
            `축의 위치를 따지지 않고 판별식이 음수인 것만으로 구했다.`,
          ],
      ...(Number.isInteger(bound)
        ? [
            [
              bound,
              right
                ? `판별식이 $0$일 때도 실근이 없다고 보았다.`
                : `$t=${H}$에서의 함숫값이 $0$일 때도 실근이 없다고 보았다.`,
            ] as [number, string],
          ]
        : []),
      [minWith(A, 0), `$t=${inner}$가 $0$ 이상의 값만 가진다고 보았다.`],
      right
        ? [A * A + 1, `판별식에서 $4$를 빠뜨려 $${A * A}-k<0$으로 세웠다.`]
        : [
            Math.floor(h * h - A * h) + 1,
            `$${fH}$를 계산할 때 $${H}$의 제곱을 $-${fx(h * h)}$로 계산했다.`,
          ],
      [
        minWith(A, -p / 2),
        `$y=${inner}$의 그래프의 꼭짓점의 $x$좌표 $${fx(-p / 2)}$를 $t$의 경곗값으로 썼다.`,
      ],
      [
        Math.ceil(bound) - 1,
        `실근을 갖지 않을 조건의 부등호를 거꾸로 세워 그 범위에서 가장 큰 정수를 골랐다.`,
      ],
      [
        minWith(A, -h),
        `$${inner}=${half}-${fx(-h)}$에서 $t$의 경곗값의 부호를 바꾸어 $${fx(-h)}$로 썼다.`,
      ],
    ];
    const gh = h * h + A * h;
    // 축의 위치를 따지지 않은 값(이 유형의 핵심 잘못)은 늘 보기에 둔다(검토 11 — 빠지면 틀린 학생이 스스로 알아챈다).
    // 그 값은 축이 왼쪽이면 정답보다 크고 오른쪽이면 작으므로, 놓을 수 없는 정답 자리의 후보는 버린다.
    const choices = seat(v, clean(v, wrong), place);
    if (!choices.some(([w]) => Number(w) === wrong[0][0]))
      throw Error("축의 위치를 따지지 않은 값이 보기에 없습니다.");
    return {
      branch: `${right ? "축이 경곗값의 오른쪽" : "축이 경곗값의 왼쪽"} · 일차항 ${p > 0 ? "양수" : "음수"}`,
      slots: [`(${inner})^2${tm(A, `(${inner})`)}`],
      answer: `$${v}$`,
      steps: [
        `$${inner}=t$로 놓으면 $t^2${tm(A, "t")}+k=0$이다. $${inner}=${half}-${fx(-h)}$이므로 $x$가 실수이면 $t\\geq ${H}$이고, $t>${H}$이면 $${inner}=t$가 서로 다른 두 실근을, $t=${H}$이면 중근을 가진다. 따라서 $t$에 대한 이차방정식이 $${H}$ 이상인 실근을 갖지 않아야 한다.`,
        right
          ? `$f(t)=t^2${tm(A, "t")}+k$라 하면 $y=f(t)$의 그래프의 축은 $t=${fx(axis)}$이고 $${fx(axis)}\\geq ${H}$이다. 이차방정식이 실근을 가지면 큰 근은 축 이상이므로 $${H}$ 이상이 된다. 따라서 실근이 없어야 하고, 판별식 $${A * A}-4k<0$에서 $k>${fx(bD)}$이다.`
          : `$f(t)=t^2${tm(A, "t")}+k$라 하면 $y=f(t)$의 그래프의 축은 $t=${fx(axis)}$이고 $${fx(axis)}<${H}$이다. $${fH}>0$이면 실근이 있어도 두 근이 모두 $${H}$보다 작고, $${fH}\\leq 0$이면 $${H}$ 이상인 근이 있다. 따라서 $${fH}=${fx(gh)}+k>0$에서 $k>${fx(bH)}$이다.`,
        `따라서 정수 $k$의 최솟값은 $${v}$이다.`,
      ],
      wrong: choices,
    };
  },
  check([s]) {
    const at = (k: number) => coefsOf(sideOf(`${s}+(${k})=0`));
    // 사차항의 계수가 양수이므로 k를 키우면 그래프가 위로 올라갈 뿐이다. 실근이 없는 k는 한 경계보다 큰 것
    // 전부이므로 이분 탐색으로 가장 작은 정수를 찾는다.
    const none = (k: number) => distinctReals(at(k)).length === 0;
    need(none(400) && !none(-400), "최솟값이 없습니다.");
    let [lo, hi] = [-400, 400];
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (none(mid)) hi = mid;
      else lo = mid;
    }
    const best: number | undefined = hi;
    // 발문을 (x²+px)²+A(x²+px)로 다시 읽어 t의 경곗값과 k의 경계를 중간값으로 맞춘다. 축이 경곗값의 오른쪽이면
    // 답이 p에 매이지 않으므로 경곗값이 p를 붙든다.
    const [, c3, c2, c1, c0] = at(0);
    const p = c3 / 2;
    const A = c2 - p * p;
    need(
      Number.isInteger(p) && c1 === A * p && c0 === 0,
      "공통부분 꼴이 아닙니다.",
    );
    const right = -A / 2 >= -(p * p) / 4;
    // 축 t=−A/2도 맞춘다(축이 오른쪽이면 답이 A의 부호에 매이지 않는다).
    return res(best!, [
      n(-p * p, 4),
      n(-A, 2),
      right ? n(A * A, 4) : n(4 * A * p * p - p ** 4, 16),
    ]);
  },
});

const noRealSymmetricMin = spec({
  key: "smallest-integer-for-no-real-root-of-symmetric-quartic",
  format: "단답형",
  difficulty: "심화중",
  title: "계수가 대칭인 사차방정식이 실근을 갖지 않는 정수의 최솟값",
  ability: "problem_solving",
  plan: "$x+\\dfrac{1}{x}=t$로 치환하고, $t$의 절댓값이 $2$ 이상일 때만 실근이 나온다는 것으로 조건을 옮긴 뒤 축의 위치에 따라 판별식 또는 $t=\\pm 2$에서의 값으로 범위를 구한다.",
  why: "치환한 값과 실근의 관계를 밝혀야 하고, 축이 $-2$와 $2$ 사이에 있는지에 따라 세울 조건이 판별식과 경곗값 둘로 갈린다.",
  concepts: [4, 2],
  pre: [PRE.symmetricQuartic, PRE.disc, PRE.minMax],
  prompt: `사차방정식 $x^4@+kx^2@+1=0$이 실근을 갖지 않도록 하는 정수 $k$의 최솟값을 구하시오.`,
  args: [],
  more: {
    domain: "x³ · x의 계수 a는 ±1~12",
    when: "|a|<4이면 축이 -2와 2 사이에 있어 t=±2에서의 값으로, |a|≥4이면 판별식으로 정한다.",
    branch: "축이 -2와 2 사이 / 바깥 — 세우는 조건이 다르다",
    load: "답 40 이하",
    each: () =>
      spread(nonzero(12), "x15-no-real-symmetric").map((a) => [a] as [number]),
    twin: (a: number) => `${Math.abs(a)}`,
    same: (a: number) => [`sym4a:${Math.abs(a)}`],
    count: 5,
  },
  make(a: number) {
    const inside = Math.abs(a) < 4;
    const v = inside ? 2 * Math.abs(a) - 1 : Math.floor((a * a) / 4) + 3;
    return {
      branch: `${inside ? "축이 -2와 2 사이" : "축이 -2와 2 바깥"} · ${a > 0 ? "양수" : "음수"}`,
      slots: [tm(a, "x^3"), tm(a, "x")],
      answer: `$${v}$`,
      steps: [
        `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누고 $x+\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2-2$이므로 $t^2${tm(a, "t")}+k-2=0$이다. 이 식의 좌변을 $f(t)$로 나타낸다.`,
        `$x+\\dfrac{1}{x}=t$에서 $x^2-tx+1=0$이고 그 판별식은 $t^2-4$이므로, $x$가 실수인 것은 $t\\leq -2$ 또는 $t\\geq 2$일 때뿐이다. 따라서 $f(t)=0$이 $t\\leq -2$ 또는 $t\\geq 2$인 실근을 갖지 않아야 한다.`,
        inside
          ? `$y=f(t)$의 그래프의 축 $t=${fx(-a / 2)}$가 $-2$와 $2$ 사이에 있으므로, $f(2)>0$이고 $f(-2)>0$이면 실근이 있어도 모두 $-2$와 $2$ 사이에 있고, 둘 가운데 하나라도 $0$ 이하이면 그 바깥에 근이 있다. $f(2)=k${sgn(2 + 2 * a)}>0$, $f(-2)=k${sgn(2 - 2 * a)}>0$에서 $k>${2 * Math.abs(a) - 2}$이다.`
          : `$y=f(t)$의 그래프의 축 $t=${fx(-a / 2)}$가 ${a > 0 ? "$-2$ 이하" : "$2$ 이상"}이므로, $f(t)=0$이 실근을 가지면 ${a > 0 ? "작은 근은 $-2$ 이하가" : "큰 근은 $2$ 이상이"} 된다. 따라서 실근이 없어야 하고, 판별식 $${a * a}-4(k-2)<0$에서 $k>${fx((a * a) / 4 + 2)}$이다.`,
        `따라서 정수 $k$의 최솟값은 $${v}$이다.`,
      ],
    };
  },
  check([x3, x1]) {
    const at = (k: number) => coefsOf(E(`x^4${x3}+(${k})x^2${x1}+1`));
    // x=0은 근이 아니고 x≠0에서 kx²는 k를 키울수록 커지므로, 실근이 없는 k는 한 경계보다 큰 것 전부이다.
    const none = (k: number) => distinctReals(at(k)).length === 0;
    need(none(200) && !none(-200), "최솟값이 없습니다.");
    let [lo, hi] = [-200, 200];
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (none(mid)) hi = mid;
      else lo = mid;
    }
    return res(hi);
  },
});

export const x15Extra: readonly HighSpec[] = [
  realSquareSum,
  imaginaryProductOfProduct,
  imaginarySquareSum,
  realRootCount,
  realRootsOfFour,
  biquadraticFromRoot,
  productFromGivenRoot,
  restOfFour,
  noRealCommonMin,
  noRealSymmetricMin,
] as readonly HighSpec[];
