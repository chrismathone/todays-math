/**
 * HC10104 곱셈공식의 변형 — 둘째 회차의 새 유형(2026-12-24 시범: 수가 아니라 유형을 늘린다).
 *
 * 공개 30유형 · 늘린 판 · 첫 회차의 새 구조(`x04extra.ts`)를 풀이의 판단으로 묶어 칸(난도 5 × 형식 3)마다 비어 있는
 * 판단을 찾고, 그 판단을 처음으로 요구하는 유형만 만들었다(보고서 «둘째 회차» 절의 표). 각 유형의 머리 주석에 «어느
 * 칸의 어떤 판단이 비어 있었는가»와 가까운 기존 유형을 적는다. 앞 회차를 모두 고른 뒤에 고르므로(`HighExpansion.second`)
 * 앞 회차의 문항은 글자까지 그대로이고, «같은 수» 열쇠는 공개 · 늘린 판 · 첫 회차의 모든 열쇠를 피한다.
 *
 * 처음부터 지킨 기준: 오답 설명은 그대로 계산한 값이 보기이다 · 서술형은 발문이 요구한 것마다 기준을 두고 기준마다
 * 다른 풀이를 짝짓는다 · 부분 점수는 덜 된 상태, 오류는 정답에 이르지 않는 값이다 · 이차방정식의 근의 공식 · 판별식 ·
 * 인수정리 · 나머지정리(뒤 차시)는 쓰지 않는다.
 */
import { eq, int, need, res, squareRoot } from "../check";
import { rebox, seat } from "../more";
import { sgn, wrap } from "../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { frac, pairOf, triple } from "./same";

const SQUARE_CHANGE = "m3-02-01-c9";
const ROOT = "m3-01-01-c1";
const NONNEGATIVE = "m3-02-02-c5";
const PYTHAGORAS = "m2-08-01-c1";
const BOX = "m1-07-04-c3";

const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 근호 안에 1이 아닌 제곱수의 약수가 없다 */
const squareFree = (v: number) => [4, 9, 16, 25, 36, 49].every((q) => v % q !== 0);
/** 약분한 분수의 TeX(분모 1이면 정수) */
const fracTex = (n: number, d: number) => {
  const g = gcd(n, d) || 1;
  const [p, q] = d < 0 ? [-n / g, -d / g] : [n / g, d / g];
  return q === 1 ? `${p}` : `${p < 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{${q}}`;
};
/** 문자 앞의 계수(1은 쓰지 않는다): +3, -, + */
const coefTex = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
/** n=f²·v(v는 제곱 인수가 없는 수)인 f, v */
const surdParts = (n: number): [number, number] => {
  let f = 1;
  for (let q = 2; q * q <= n; q++) while (n % (f * f * q * q) === 0) f *= q;
  return [f, n / (f * f)];
};
/** t√v의 TeX(v=1이면 정수) */
const surdTex = (t: number, v: number) =>
  v === 1 ? `${t}` : `${t === 1 ? "" : t === -1 ? "-" : t}\\sqrt{${v}}`;
/** 발문에서 읽은 t√v(정수도 읽는다) */
const readSurd = (text: string): [number, number] => {
  const m = /^(-?)(\d*)\\sqrt\{(\d+)\}$/.exec(text.trim());
  if (!m) return [int(text), 1];
  return [(m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1), Number(m[3])];
};
/** 분수 · 정수인 보기의 값(`\dfrac{n}{d}`) */
const fracValue = (t: string): number | null => {
  const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t.replace(/\$/g, "").trim());
  if (m) return (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3]));
  return /^-?\d+$/.test(t.trim()) ? Number(t) : null;
};
/**
 * 보기가 분수인 문항의 정답 번호를 조건마다 돌린다(`aim`은 정수 보기만 읽는다). 보기는 작은 것부터 놓이므로 앞의
 * 서로 다른 오답 넷 가운데 정답보다 작은 것이 `seat(args)`개가 되게 오답의 차례를 바꾼다(값과 까닭은 그대로).
 */
function placeFraction(item: HighCase, args: readonly unknown[]): HighCase {
  const right = fracValue(String(item.answer));
  const list = item.wrong ?? [];
  if (right === null) return item;
  const seen = new Set<number>([right]);
  const lo: Wrong[] = [];
  const hi: Wrong[] = [];
  for (const w of list) {
    const v = fracValue(String(w[0]));
    if (v === null || seen.has(v)) continue;
    seen.add(v);
    (v < right ? lo : hi).push(w);
  }
  const k = Math.max(4 - hi.length, Math.min(seat(args), lo.length));
  if (k < 0 || k > lo.length) return item;
  const head = [...lo.slice(0, k), ...hi.slice(0, 4 - k)];
  return { ...item, wrong: [...head, ...list.filter((w) => !head.includes(w))] };
}

/* ── 기본 · 서술형 ── 비어 있던 판단: 부호를 정할 조건이 없을 때 두 경우로 나누기
 * 가까운 것: 공개 two-squares-from-reciprocal-gap(x-1/x에서 x²+1/x²과 (x+1/x)²까지 — 제곱근을 구하지 않는다),
 * reciprocal-cube-gap-by-range(심화하 — 수의 범위로 부호를 하나로 정한다). 여기는 범위가 없어 두 값을 모두 낸다. */
const reciprocalSquareGap = spec<[number, number, number]>({
  key: "reciprocal-square-gap-both-signs",
  format: "서술형",
  // 검토(HC10104 둘째 회차 42~46): 공개 판은 (x+1/x)²에서 끝나는데 여기는 두 부호와 곱까지 간다 — 응용으로 옮겼다
  // (기본 서술형에는 유형이 넷 남는다).
  difficulty: "응용",
  title: "x±c/x로 구하는 x²-c²/x²의 모든 값",
  ability: "reasoning",
  plan: "주어지지 않은 쪽(x∓c/x)의 제곱을 구해 부호를 둘로 나누고, x²-c²/x²=(x+c/x)(x-c/x)에 넣는다.",
  why: "변형식을 두 번 쓰는 데에 «범위가 없으면 제곱근의 부호를 정할 수 없다»는 판단이 하나 더해진다.",
  concepts: [3],
  pre: [SQUARE_CHANGE, ROOT],
  prompt: [
    "$x-\\dfrac{@}{x}=@$일 때, $x^2-\\dfrac{@}{x^2}$의 값을 모두 구하고, 그 과정을 서술하시오.",
    "$x+\\dfrac{@}{x}=@$일 때, $x^2-\\dfrac{@}{x^2}$의 값을 모두 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "c는 1~12, k는 ±1~9; 차가 주어지면 k²+4c, 합이 주어지면 k²-4c가 양의 제곱수",
    when: "주어지지 않은 쪽의 제곱이 양수여야 두 부호의 x가 모두 있다(합이 주어질 때 k²>4c).",
    branch: "차가 주어짐 / 합이 주어짐, k의 부호",
    load: "답의 절댓값 120 이하",
    each: () =>
      spread(
        grid([0, 1], span(1, 12), nonzero(9)).filter(([f, c, k]) => {
          const q2 = f === 0 ? k * k + 4 * c : k * k - 4 * c;
          return q2 > 0;
        }) as [number, number, number][],
        "reciprocal-square-gap-both-signs",
      ),
    // 두 수 x, -c/x(또는 c/x)가 유리수인 묶음은 차시의 앞 유형이 거의 다 썼다(«같은 수» 열쇠). 무리수인 묶음도 쓴다.
    test: (f, c, k) => {
      const q = Math.sqrt(f === 0 ? k * k + 4 * c : k * k - 4 * c);
      return Math.abs(q * k) > 120 && "값이 큼";
    },
    // x를 -x로 바꾸면 k의 부호만, tx로 바꾸면 c가 t²배 · k가 t배가 된다.
    twin: (f, c, k) => `${f}|${frac(k * k, c)}`,
    same: (f, c, k) => [pairOf(k, f === 0 ? -c : c)],
    count: 5,
  },
  make(f, c, k) {
    const q2 = f === 0 ? k * k + 4 * c : k * k - 4 * c;
    const [qf, qw] = surdParts(q2);
    const q = surdTex(qf, qw);
    const nq = surdTex(-qf, qw);
    const a = qf * Math.abs(k);
    const [G, O] = f === 0 ? [`x-\\dfrac{${c}}{x}`, `x+\\dfrac{${c}}{x}`] : [`x+\\dfrac{${c}}{x}`, `x-\\dfrac{${c}}{x}`];
    const half = f === 0 ? k * k + 2 * c : k * k - 2 * c;
    const op = f === 0 ? "+" : "-";
    const sq = `x^2+\\dfrac{${c * c}}{x^2}`;
    const gap = `x^2-\\dfrac{${c * c}}{x^2}`;
    const all = `$${surdTex(a, qw)}$, $${surdTex(-a, qw)}$`;
    return {
      branch: `${f === 0 ? "차가 주어짐" : "합이 주어짐"} · k가 ${k > 0 ? "양수" : "음수"}`,
      slots: [c, k, c * c],
      form: f,
      answer: all,
      steps: [
        `$x^2-\\dfrac{${c * c}}{x^2}=\\left(x+\\dfrac{${c}}{x}\\right)\\left(x-\\dfrac{${c}}{x}\\right)$이므로 주어지지 않은 $${O}$의 값을 먼저 구한다.`,
        [
          `$\\left(x+\\dfrac{${c}}{x}\\right)^2=${sq}+${2 * c}$, $\\left(x-\\dfrac{${c}}{x}\\right)^2=${sq}-${2 * c}$이므로 $\\left(${O}\\right)^2=\\left(${G}\\right)^2${op}${4 * c}=${wrap(k)}^2${op}${4 * c}=${q2}$이다.`,
          `$\\left(${O}\\right)^2$과 $\\left(${G}\\right)^2$의 관계를 세웠으나 그 값을 구하지 않았다.`,
          // 검토(42~46): 제곱의 차로 바로 가는 풀이와 이차방정식을 푸는 풀이도 이 기준을 받는다.
          `$${sq}=\\left(${G}\\right)^2${f === 0 ? "+" : "-"}${2 * c}=${half}$을 먼저 구하고 $\\left(${O}\\right)^2=${sq}${f === 0 ? "+" : "-"}${2 * c}$로 구해도 된다. $${sq}=${half}$을 구해 $\\left(${gap}\\right)^2=\\left(${sq}\\right)^2-${4 * c * c}$로 제곱의 차를 쓰거나, 이차방정식 $x^2${coefTex(-k)}x${f === 0 ? "-" : "+"}${c}=0$을 풀어 $x=\\dfrac{${k}\\pm ${q}}{2}$를 구하고 $${O}=2x${k < 0 ? "+" : "-"}${Math.abs(k)}$로 구해도 된다.`,
          `$\\left(${G}\\right)^2$에 $${4 * c}$ 대신 $${2 * c}$를 ${f === 0 ? "더하였다" : "빼었다"}.`,
        ],
        [
          `$\\left(${O}\\right)^2=${q2}$이고 $x$의 값의 범위에 대한 조건이 없으므로 $${O}$의 부호를 정할 수 없다. 따라서 $${O}=${q}$ 또는 $${O}=${nq}$이다.`,
          `$\\left(${O}\\right)^2=${q2}$에서 제곱근을 구하려 하였으나 $${O}$의 값을 쓰지 않았다.`,
          `$\\left|${O}\\right|=${q}$로 쓰고 두 부호로 나누어도 된다. 제곱의 차나 이차방정식으로 푼 경우에는 제곱한 값에서 양과 음의 두 제곱근을 모두 택하였거나($\\left(${gap}\\right)^2=${q2 * k * k}$에서 두 값) $x$의 두 값을 모두 썼으면 이 기준을 준다.`,
          `$${O}$가 양수인 경우만 생각하였다.`,
        ],
        [
          `$${gap}=\\left(x+\\dfrac{${c}}{x}\\right)\\left(x-\\dfrac{${c}}{x}\\right)$이고 $${G}=${k}$이므로 그 값은 $${q}\\times ${wrap(k)}=${surdTex(qf * k, qw)}$ 또는 $(${nq})\\times ${wrap(k)}=${surdTex(-qf * k, qw)}$이다.`,
          `$${gap}=\\left(x+\\dfrac{${c}}{x}\\right)\\left(x-\\dfrac{${c}}{x}\\right)$로 나타냈으나 두 값을 모두 구하지는 않았다.`,
          `$\\left(${gap}\\right)^2=\\left(${sq}\\right)^2-${4 * c * c}=${half}^2-${4 * c * c}=${q2 * k * k}$에서 두 값을 구해도 된다.`,
          `$${gap}$을 $\\left(x-\\dfrac{${c}}{x}\\right)^2$으로 계산하였다.`,
        ],
        `따라서 $${gap}$의 값은 ${all}이다.`,
      ],
    };
  },
  check([c0, k0, cc], form) {
    const [c, k] = [int(c0), int(k0)];
    need(c > 0 && int(cc) === c * c);
    // 주어지지 않은 쪽의 제곱을 x²+c²/x²을 거쳐 다시 구한다.
    const sq = form === 0 ? k * k + 2 * c : k * k - 2 * c;
    const q2 = form === 0 ? sq + 2 * c : sq + 2 * c - 4 * c;
    need(q2 > 0 && q2 === (form === 0 ? k * k + 4 * c : k * k - 4 * c));
    const [qf, qw] = surdParts(q2);
    const a = qf * Math.abs(k);
    return res(`$${surdTex(a, qw)}$, $${surdTex(-a, qw)}$`, [q2], [q2], [k]);
  },
});

/* ── 응용 · 단답형 ── 비어 있던 판단: 식의 값의 범위(최대 · 최소)
 * 가까운 것: least-value-with-reciprocal-range(심화중 — 역수와의 합의 범위), greatest-of-three-reals(심화상). 두 수의
 * 합이 정해진 곳에서 식을 곱 하나로 고치고 (x-y)²≥0으로 곱의 범위를 정하는 유형은 없었다. 계수의 부호에 따라
 * 최솟값과 최댓값 가운데 하나만 있다. */
// 검토(HC10104 둘째 회차 82~86): 합만 주면 최댓값 · 최솟값이 늘 x=y에서 나와 x=y를 넣기만 해도 답이 나왔다. 두 수의
// 차의 범위 |x-y|≥d를 더해 x=y가 될 수 없게 하고, 곱의 범위를 (x-y)²≥d²에서 얻게 했다.
const quadraticFormExtreme = spec<[number, number, number]>({
  key: "extreme-of-form-with-fixed-sum",
  format: "단답형",
  difficulty: "응용",
  title: "합과 차의 범위가 주어진 두 수의 이차식의 최솟값 · 최댓값",
  ability: "reasoning",
  plan: "x²+y²+kxy=(x+y)²+(k-2)xy로 고치고, (x-y)²≥d²에서 xy≤((x+y)²-d²)/4를 얻어 k-2의 부호로 최대 · 최소를 정한다.",
  why: "식을 곱 하나의 일차식으로 고치는 해석과, 차의 범위를 곱의 범위로 옮기는 판단 두 가지가 필요하다(x=y는 조건에 맞지 않는다).",
  concepts: [1],
  pre: [SQUARE_CHANGE, NONNEGATIVE],
  prompt: [
    "두 실수 $x$, $y$에 대하여 $x+y=@$, $|x-y|\\ge @$일 때, $x^2+y^2@xy$의 최솟값을 구하시오.",
    "두 실수 $x$, $y$에 대하여 $x+y=@$, $|x-y|\\ge @$일 때, $x^2+y^2@xy$의 최댓값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "x+y는 ±4~±8의 짝수, |x-y|의 하한 d는 2 · 4 · 6이고 |x+y|보다 작다, xy의 계수 k는 -5~6(±2, 0 제외)",
    when: "k<2이면 최솟값만, k>2이면 최댓값만 있다. k=2이면 식이 (x+y)²로 일정하고, k=-2이면 (x-y)²이어서 뺀다.",
    branch: "최솟값이 음수(k<-2) / 최솟값이 양수(-2<k<2) / 최댓값(k>2)",
    load: "답의 절댓값 200 이하",
    each: () =>
      spread(
        grid([-8, -6, -4, 4, 6, 8], [-5, -4, -3, -1, 1, 3, 4, 5, 6], [2, 4, 6]).filter(
          ([s, , d]) => d < Math.abs(s),
        ) as [number, number, number][],
        "extreme-of-form-with-fixed-sum",
      ),
    test: (s, k, d) => Math.abs(s * s + ((k - 2) * (s * s - d * d)) / 4) > 200 && "값이 큼",
    // x, y를 같은 배로 늘이거나 부호를 바꾸면 s · d만 바뀐다. 문항은 k로 정해진다.
    twin: (_s, k) => `${k}`,
    same: (_s, k) => [`qf:${k}`],
    count: 5,
  },
  make(s, k, d) {
    const top = (s * s - d * d) / 4;
    const t = k - 2;
    const v = s * s + t * top;
    const form = k < 2 ? 0 : 1;
    return {
      branch: k < -2 ? "최솟값이 음수" : k < 2 ? "최솟값이 양수" : "최댓값",
      slots: [s, d, coefTex(k)],
      form,
      answer: `$${v}$`,
      steps: [
        `$(x+y)^2=${s * s}$이므로 $x^2+y^2${coefTex(k)}xy=(x+y)^2${coefTex(t)}xy=${s * s}${coefTex(t)}xy$이고, 식의 값은 $xy$의 값으로 정해진다.`,
        `$(x-y)^2=(x+y)^2-4xy=${s * s}-4xy$이고 $|x-y|\\ge ${d}$에서 $(x-y)^2\\ge ${d * d}$이므로 $${s * s}-4xy\\ge ${d * d}$, 곧 $xy\\le ${top}$이다. 등호는 $|x-y|=${d}$, 곧 두 수가 $${(s + d) / 2}$, $${(s - d) / 2}$일 때 성립하고, $xy$는 얼마든지 작아질 수 있다.`,
        t < 0
          ? `$xy$의 계수 $${t}$가 음수이므로 $xy$가 클수록 식의 값이 작다. 따라서 $xy=${top}$일 때 최솟값은 $${s * s}-${-t}\\times ${wrap(top)}=${v}$이다.`
          : `$xy$의 계수 $${t}$가 양수이므로 $xy$가 클수록 식의 값이 크다. 따라서 $xy=${top}$일 때 최댓값은 $${s * s}+${t}\\times ${wrap(top)}=${v}$이다.`,
      ],
    };
  },
  check([s0, d0, k0], form) {
    const [s, d] = [int(s0), int(d0)];
    const k = k0 === "+" ? 1 : k0 === "-" ? -1 : int(k0);
    need(s % 2 === 0 && d % 2 === 0 && d > 0 && d < Math.abs(s) && k !== 2 && k !== -2);
    need((form === 0) === k < 2);
    // (x-y)²=(x+y)²-4xy ≥ d² 에서 곱의 상한을 다시 구한다.
    const top = (s * s - d * d) / 4;
    return res(s * s + (k - 2) * top, top, s * s, d * d);
  },
});

/* ── 응용 · 서술형 ── 비어 있던 판단: 잘못된 풀이를 찾아 고치기(그리고 응용 서술형에 없던 «조건으로 부호 정하기»)
 * 가까운 것: 공개 gap-from-sum-and-product(기본 객관식 — 크기 조건으로 차의 부호를 정한다). 여기는 남의 풀이에서
 * 처음으로 틀린 줄을 찾는다. 잘못은 셋(부호 · 4xy · 제곱근)이고 잘못마다 처음 틀린 줄과 뒤 줄이 다르다. */
const fixGap = spec<[number, number, number]>({
  key: "fix-the-solution-for-square-gap",
  format: "서술형",
  difficulty: "응용",
  title: "x²-y²을 구한 풀이에서 잘못된 줄 찾아 고치기",
  ability: "reasoning",
  plan: "줄마다 변형식과 조건 x<y를 대어 처음으로 틀린 줄을 찾고, (x-y)²에서 x<y로 x-y를 정해 x²-y²=(x+y)(x-y)를 구한다.",
  why: "변형식이 옳은지와 조건이 쓰였는지를 줄마다 따져 처음 틀린 곳을 가려야 하고, 그 뒤 줄은 틀린 값에서 바르게 이어진 것임을 알아야 한다.",
  concepts: [1],
  pre: [SQUARE_CHANGE, ROOT],
  prompt:
    "$x<y$인 두 실수 $x$, $y$에 대하여 $x+y=@$, $xy=@$일 때, 다음은 $x^2-y^2$의 값을 구한 풀이이다.\n\n(가) $(x-y)^2=@$\n(나) $x-y=@$\n(다) $x^2-y^2=(x+y)(x-y)=@$\n\n이 풀이에서 처음으로 잘못된 곳을 찾아 그 까닭을 쓰고, $x^2-y^2$의 값을 바르게 구하시오.",
  args: [],
  more: {
    domain: "x+y는 ±1~15, xy는 ±1~60이고 (x+y)²-4xy≥2; 4xy 대신 2xy를 뺀 잘못은 (x+y)²-2xy가 양수",
    when: "x<y인 서로 다른 두 실수가 있다. (x-y)²=1이면 «제곱근을 구하지 않음»이 값을 바꾸지 않아 뺀다.",
    branch: "부호를 정하지 않음 / 4xy 대신 2xy / 제곱근을 구하지 않음",
    load: "답의 절댓값 300 이하",
    // 두 수가 유리수인 묶음은 차시의 앞 유형이 거의 다 썼다(«같은 수» 열쇠). (x-y)²이 제곱수가 아닌 조건도 쓴다.
    each: () =>
      spread(
        grid([0, 1, 2], nonzero(15), nonzero(60)).filter(([w, s, m]) => {
          const a2 = s * s - 4 * m;
          if (a2 < 2) return false;
          if (w !== 1) return true;
          const b2 = s * s - 2 * m;
          return b2 > 0 && b2 !== a2;
        }) as [number, number, number][],
        "fix-the-solution-for-square-gap",
      ),
    test: (_w, s, m) => Math.abs(s * Math.sqrt(s * s - 4 * m)) > 300 && "값이 큼",
    // 두 수를 같은 배로 늘이거나 모두 부호를 바꾼 것은 같은 문항이다.
    twin: (w, s, m) => `${w}|${pairOf(s, m)}`,
    same: (_w, s, m) => [pairOf(s, m)],
    count: 5,
  },
  make(w, s, m) {
    const A2 = s * s - 4 * m;
    const B2 = s * s - 2 * m;
    const [af, aw] = surdParts(A2);
    const [bf, bw] = surdParts(B2);
    const a = surdTex(af, aw);
    const na = surdTex(-af, aw);
    // 학생의 세 줄
    const line =
      w === 0
        ? [`(x+y)^2-4xy=${A2}`, a, surdTex(s * af, aw)]
        : w === 1
          ? [`(x+y)^2-2xy=${B2}`, surdTex(-bf, bw), surdTex(-s * bf, bw)]
          : [`(x+y)^2-4xy=${A2}`, `${-A2}`, `${-s * A2}`];
    const at = w === 1 ? "(가)" : "(나)";
    const why = [
      `$x<y$이므로 $x-y<0$인데 $(x-y)^2=${A2}$의 양의 제곱근을 $x-y$의 값으로 썼다.`,
      `$(x-y)^2=x^2-2xy+y^2=(x+y)^2-4xy$인데 $(x+y)^2$에서 $2xy$만 빼었다. $(x+y)^2-2xy=${B2}$은 $x^2+y^2$의 값이다.`,
      `$(x-y)^2=${A2}$에서 $x-y$를 구할 때 제곱근을 구하지 않고 $(x-y)^2$의 값에 음의 부호만 붙였다.`,
    ][w];
    const v = surdTex(-s * af, aw);
    return {
      branch: ["부호를 정하지 않음", "4xy 대신 2xy", "제곱근을 구하지 않음"][w],
      slots: [s, m, ...line],
      answer: `${at}, $${v}$`,
      steps: [
        `(가)부터 차례로 변형식과 조건 $x<y$에 맞는지 따진다.`,
        [
          `${at}가 처음으로 잘못되었다. ${why}`,
          `${at}가 처음으로 잘못되었다고 찾았으나 그 까닭을 쓰지 않았다.`,
          // 검토(HC10105 둘째 회차 · HC10104 101~105): 그 줄의 바른 값을 구해 적힌 값과 다름을 보여도 된다.
          [
            `$x<y$에서 $|x-y|=y-x$이므로 $x-y=-|x-y|$로 고쳐 써야 한다고 밝혀도 된다. (나)의 바른 값 $x-y=${na}$를 구해 적힌 값과 다름을 보여도 된다.`,
            `$(x+y)^2-(x-y)^2=4xy$임을 들어 (가)의 식이 옳지 않음을 밝혀도 된다. (가)의 바른 값 $(x-y)^2=${A2}$을 구해 적힌 값과 다름을 보여도 된다.`,
            `(나)의 값을 제곱하면 $(x-y)^2$의 값 $${A2}$이 되지 않음을 들어 잘못을 밝혀도 된다. (나)의 바른 값 $x-y=${na}$를 구해 적힌 값과 다름을 보여도 된다.`,
          ][w],
          w === 1 ? `(나)가 처음으로 잘못되었다고 보았다.` : `(다)가 처음으로 잘못되었다고 보았다.`,
          [],
        ],
        [
          `$(x-y)^2=(x+y)^2-4xy=${wrap(s)}^2-4\\times ${wrap(m)}=${A2}$이고 $x<y$이므로 $x-y=${na}$이다.`,
          `$(x-y)^2=${A2}$까지 바르게 구하였다.`,
          // 검토(101~105): 대입해 x, y를 구하는 풀이는 (x-y)²을 거치지 않고 x-y를 바로 얻는다.
          `$x^2+y^2=(x+y)^2-2xy=${B2}$을 먼저 구하고 $(x-y)^2=x^2+y^2-2xy=${A2}$로 구해도 된다. $y=${s}-x$를 $xy=${m}$에 넣은 $x^2${coefTex(-s)}x${m > 0 ? "+" : ""}${m}=0$을 풀어 $x<y$인 쪽을 골라 $x-y=${na}$를 바로 구해도 된다.`,
          `$x-y=${a}$로 양수를 골랐다.`,
          [],
        ],
        [
          `$x+y=${s}$이므로 $x^2-y^2=(x+y)(x-y)=${wrap(s)}\\times (${na})=${v}$이다.`,
          `$x^2-y^2=(x+y)(x-y)$로 나타냈으나 값을 구하지 않았다.`,
          `$(x^2-y^2)^2=(x+y)^2(x-y)^2=${s * s * A2}$을 구하고, $x+y$와 $x-y$의 부호로 $x^2-y^2$의 부호를 정해도 된다.`,
          `$x^2-y^2$을 $(x-y)^2$으로 계산하였다.`,
          [1],
        ],
        `따라서 처음으로 잘못된 곳은 ${at}이고, $x^2-y^2=${v}$이다.`,
      ],
    };
  },
  check([s0, m0, g, n, d]) {
    const [s, m] = [int(s0), int(m0)];
    // (x-y)²을 x²+y²을 거쳐 다시 구한다.
    const b2 = s * s - 2 * m;
    const a2 = b2 - 2 * m;
    need(a2 >= 2);
    const head = /^\(x\+y\)\^2-([24])xy=(-?\d+)$/.exec(g);
    need(head !== null);
    const [c, gv] = [Number(head![1]), Number(head![2])];
    const [af, aw] = surdParts(a2);
    const [bf, bw] = surdParts(Math.max(b2, 1));
    const is = (t: string, f: number, w: number) => {
      const [u, x] = readSurd(t);
      return u === f && x === w;
    };
    // 학생의 풀이가 셋 가운데 하나의 잘못을 그대로 이은 것인지 본다(인쇄된 줄을 바꾼 발문을 잡는다).
    const kinds = [
      c === 4 && gv === a2 && is(n, af, aw) && is(d, s * af, aw),
      c === 2 && gv === b2 && b2 > 0 && is(n, -bf, bw) && is(d, -s * bf, bw),
      c === 4 && gv === a2 && is(n, -a2, 1) && is(d, -s * a2, 1),
    ];
    need(kinds.filter(Boolean).length === 1);
    // 처음으로 거짓인 줄
    const at = !(c === 4 && gv === a2) ? "(가)" : !is(n, -af, aw) ? "(나)" : "(다)";
    return res(`${at}, $${surdTex(-s * af, aw)}$`, [c === 2 ? b2 : a2], [a2], eq("x+y", s));
  },
});

/* ── 응용 · 객관식 ── 비어 있던 판단: 수의 범위로 부호가 갈리는 진술을 가리기(응용 객관식에는 범위 · 진술이 없었다)
 * 가까운 것: reciprocal-cube-gap-by-range(심화하 단답형 — 범위가 x>1 · 0<x<1 둘이고 값을 묻는다),
 * three-statements-on-symmetric-values(심화상 — 세 수의 진술). 여기는 음수 범위까지 넷으로 나누어 x-c/x와 x²-c²/x²의
 * 부호를 x와 c/x의 크기로 정한다. c는 1 · 4 · 9(범위의 경계 √c가 자연수) — x+1/x=k인 두 수는 앞 유형이 거의 다
 * 썼다(«같은 수» 열쇠). */
const RANGE_TEXT = ["$x>@$", "$0<x<@$", "$x<-@$", "$-@<x<0$"];
const rangeOf = (r: number, t: number) => RANGE_TEXT[r].replace("@", `${t}`);
const orderOf = (r: number, t: number, c: number) =>
  [
    `$x>${t}>\\dfrac{${c}}{x}>0$`,
    `$0<x<${t}<\\dfrac{${c}}{x}$`,
    `$x<-${t}<\\dfrac{${c}}{x}<0$`,
    `$\\dfrac{${c}}{x}<-${t}<x<0$`,
  ][r];
/** 범위마다 x-c/x의 부호 */
const GAP_SIGN = [1, -1, -1, 1];
const reciprocalStatements = spec<[number, number, number, number, number, number]>({
  key: "reciprocal-statements-by-range",
  format: "객관식",
  difficulty: "응용",
  title: "수의 범위로 부호가 정해지는 x±c/x의 세 진술",
  ability: "reasoning",
  plan: "ㄱ은 (x+c/x)²-2c, ㄴ은 (x-c/x)²=(x+c/x)²-4c와 x, c/x의 크기로 부호를 정하고, ㄷ은 (x+c/x)(x-c/x)로 구한다.",
  why: "범위 넷마다 x와 c/x의 크기가 달라 x-c/x의 부호를 스스로 정해야 하고, ㄷ의 부호는 그 부호와 x+c/x의 부호를 함께 본다.",
  concepts: [3],
  pre: [SQUARE_CHANGE, ROOT],
  prompt: RANGE_TEXT.map(
    (r) =>
      `${r}이고 $x+\\dfrac{@}{x}=@$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $x^2+\\dfrac{@}{x^2}=@$\nㄴ. $x-\\dfrac{@}{x}=@$\nㄷ. $x^2-\\dfrac{@}{x^2}=@$`,
  ),
  args: [],
  more: {
    domain: "c는 1 · 4 · 9, x+c/x=k는 k²>4c이고 k²-4c≤140(x>0이면 양수, x<0이면 음수); ㄱ의 값은 k²-2c · k²+2c · k²-4c, ㄴ · ㄷ은 바른 값과 부호를 바꾼 값",
    when: "k²>4c여야 범위의 x가 있다. 옳은 진술이 하나 이상이다.",
    // 검토(HC10104 둘째 회차 77~81): 양수 범위는 공개 판(범위로 x-k/x의 부호 정하기)과 판단이 같다. 음수 범위만
    // 남기고, 갈래가 둘이라 갈래마다 하나씩 두 문항으로 줄였다(갈래 상한은 그대로).
    branch: "음수 범위 둘(x<-√c / -√c<x<0)",
    load: "근호 안 140 이하",
    each: () =>
      spread(
        grid([2, 3], [1, 2, 3], span(3, 20), [0, 1, 2], [0, 1], [0, 1])
          .filter(([, t, k]) => k > 2 * t && k * k - 4 * t * t <= 140)
          .map(([r, t, k, i, j, l]) => [r, t, r < 2 ? k : -k, i, j, l] as [number, number, number, number, number, number]),
        "reciprocal-statements-by-range",
      ),
    test: (_r, _t, _k, i, j, l) => !(i === 0 || j === 0 || l === 0) && "옳은 진술이 없음",
    // x를 -x로 바꾸면 범위와 모든 부호가 함께 바뀌고, x를 sx로 바꾸면 c가 s²배 · k가 s배가 된다.
    twin: (_r, t, k) => frac(k * k, t * t),
    same: (_r, t, k) => [pairOf(k, t * t)],
    count: 2,
  },
  make(r, t, k, i, j, l) {
    const c = t * t;
    const [f, v] = surdParts(k * k - 4 * c);
    const sg = GAP_SIGN[r];
    const gap = sg * f; // x-c/x = gap·√v
    const prod = k * gap; // x²-c²/x² = prod·√v
    const V1 = [k * k - 2 * c, k * k + 2 * c, k * k - 4 * c][i];
    const say = (b: boolean) => (b ? "옳다" : "옳지 않다");
    const nText = surdTex(j === 0 ? gap : -gap, v);
    const dText = surdTex(l === 0 ? prod : -prod, v);
    const ok = [i === 0, j === 0, l === 0];
    const pick = ["ㄱ", "ㄴ", "ㄷ"].filter((_, x) => ok[x]);
    const wrapS = (u: number) => (u < 0 ? `(${surdTex(u, v)})` : surdTex(u, v));
    const P1 = `x+\\dfrac{${c}}{x}`;
    const M1 = `x-\\dfrac{${c}}{x}`;
    const P2 = `x^2+\\dfrac{${c * c}}{x^2}`;
    const M2 = `x^2-\\dfrac{${c * c}}{x^2}`;
    return rebox(
      {
        branch: ["x>√c", "0<x<√c", "x<-√c", "-√c<x<0"][r],
        slots: [t, c, k, c * c, V1, c, nText, c * c, dText],
        form: r,
        answer: pick.join(", "),
        steps: [
          `ㄱ: $${P2}=\\left(${P1}\\right)^2-${2 * c}=${wrap(k)}^2-${2 * c}=${k * k - 2 * c}$이므로 ${ok[0] ? "ㄱ은 옳다" : `ㄱ의 $${P2}=${V1}$은 옳지 않다`}.`,
          `ㄴ: $\\left(${M1}\\right)^2=\\left(${P1}\\right)^2-${4 * c}=${k * k - 4 * c}$이다. ${rangeOf(r, t)}이면 ${orderOf(r, t, c)}이므로 $${M1}${sg > 0 ? ">" : "<"}0$이고 $${M1}=${surdTex(gap, v)}$이다. 따라서 ㄴ은 ${say(ok[1])}.`,
          `ㄷ: $${M2}=\\left(${P1}\\right)\\left(${M1}\\right)=${wrap(k)}\\times ${wrapS(gap)}=${surdTex(prod, v)}$이므로 ㄷ은 ${say(ok[2])}.`,
          `따라서 옳은 것은 ${pick.join(", ")}이다.`,
        ],
      },
      ok,
      [r, t, k, i, j, l],
    );
  },
  check([t0, c0, k0, cc0, V1, c1, n, cc1, d], form) {
    const [t, c, k] = [int(t0), int(c0), int(k0)];
    need(t > 0 && c === t * t && int(c1) === c && int(cc0) === c * c && int(cc1) === c * c);
    need(form >= 0 && form < 4 && (form < 2 ? k > 0 : k < 0) && k * k > 4 * c);
    const [f, v] = surdParts(k * k - 4 * c);
    const gap = GAP_SIGN[form] * f;
    const [nt, nv] = readSurd(n);
    const [dt, dv] = readSurd(d);
    need(nv === v && dv === v);
    // 옳지 않은 진술은 설계한 잘못(2c를 더함 · 4c를 뺌 · 부호를 바꿈)의 값이어야 한다 — 수를 바꾼 발문을 잡는다.
    need([k * k - 2 * c, k * k + 2 * c, k * k - 4 * c].includes(int(V1)));
    need(Math.abs(nt) === Math.abs(gap) && Math.abs(dt) === Math.abs(k * gap));
    const ok = [int(V1) === k * k - 2 * c, nt === gap, dt === k * gap];
    return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, x) => ok[x]).join(", "), k * k - 2 * c, k * k - 4 * c, int(V1));
  },
});

/* ── 응용 · 객관식 ── 비어 있던 판단: 도형의 양을 식으로 옮기기(응용 객관식에는 도형이 없었다)
 * 가까운 것: 공개 box-diagonal-from-edges-and-surface(응용 서술형 — 모서리의 합과 겉넓이로 대각선), box-cube-sum
 * (심화중 — 세 정육면체의 부피의 합). 여기는 모서리의 합 · 대각선 · 부피를 세 기본 대칭식으로 옮기고, 묻는 것이
 * 모서리의 역수의 합(또는 역수의 제곱의 합)이라 통분한 분자를 곱의 합으로 읽어야 한다. */
const boxReciprocal = spec<[number, number, number, number]>({
  key: "box-reciprocal-edges",
  format: "객관식",
  difficulty: "응용",
  title: "모서리의 합 · 대각선 · 부피로 구하는 모서리의 역수의 합",
  ability: "problem_solving",
  plan: "모서리의 합에서 a+b+c, 대각선에서 a²+b²+c², 둘에서 ab+bc+ca를 얻고, 역수의 합을 (ab+bc+ca)/abc로 통분한다.",
  why: "도형의 세 양을 기본 대칭식으로 옮기고, 묻는 식을 통분해 곱의 합과 곱의 비로 읽어야 한다.",
  concepts: [4],
  pre: [BOX, PYTHAGORAS, "m2-02-01-c3"],
  prompt: [
    "모든 모서리의 길이의 합이 $@$, 대각선의 길이가 $@$, 부피가 $@$인 직육면체의 가로, 세로, 높이의 길이를 각각 $a$, $b$, $c$라 할 때, $\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}$의 값은?",
    "모든 모서리의 길이의 합이 $@$, 대각선의 길이가 $@$, 부피가 $@$인 직육면체의 가로, 세로, 높이의 길이를 각각 $a$, $b$, $c$라 할 때, $\\dfrac{1}{a^2}+\\dfrac{1}{b^2}+\\dfrac{1}{c^2}$의 값은?",
  ],
  args: [],
  more: {
    domain: "세 모서리는 1~8의 자연수(셋이 모두 같지는 않음), 대각선은 자연수이거나 근호 안에 제곱 인수가 없는 무리수",
    when: "세 모서리가 양의 실수인 직육면체가 있다(자연수 모서리에서 만든다).",
    branch: "역수의 합 / 역수의 제곱의 합(대각선이 자연수인지는 수만 다른 것이라 갈래로 치지 않는다)",
    load: "부피 200 이하",
    each: () =>
      spread(
        grid([0, 1], span(1, 8), span(1, 8), span(1, 8)).filter(
          ([, a, b, c]) => a >= b && b >= c && !(a === b && b === c),
        ) as [number, number, number, number][],
        "box-reciprocal-edges",
      ),
    test: (_f, a, b, c) => {
      const Q = a * a + b * b + c * c;
      return (a * b * c > 200 && "값이 큼") || (!isSquare(Q) && !squareFree(Q) && "근호를 더 간단히 할 수 있음");
    },
    // 세 모서리를 같은 배로 늘인 직육면체는 같은 문항이다.
    twin: (f, a, b, c) => `${f}|${triple(a + b + c, a * b + b * c + c * a, a * b * c).join(";")}`,
    same: (_f, a, b, c) => triple(a + b + c, a * b + b * c + c * a, a * b * c),
    // 갈래가 둘이라 갈래의 상한(절반)으로 넷이다. 셋째 갈래를 지어 다섯을 채우지 않는다.
    count: 4,
  },
  make(f, a, b, c) {
    const [s, Q, e, V] = [a + b + c, a * a + b * b + c * c, a * b + b * c + c * a, a * b * c];
    const L = 4 * s;
    const r = squareRoot(Q);
    const D = r === undefined ? `\\sqrt{${Q}}` : `${r}`;
    const Dsq = r === undefined ? `(\\sqrt{${Q}})^2` : `${r}^2`;
    const one = fracTex(e, V);
    const inv = fracTex(s, V);
    const ans = f === 0 ? one : fracTex(e * e - 2 * s * V, V * V);
    const steps = [
      `모든 모서리의 길이의 합에서 $4(a+b+c)=${L}$이므로 $a+b+c=${s}$이다. 대각선의 길이에서 $a^2+b^2+c^2=${Dsq}=${Q}$이다.`,
      `$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)$이므로 $ab+bc+ca=\\dfrac{${s}^2-${Q}}{2}=${e}$이다. 부피에서 $abc=${V}$이다.`,
      f === 0
        ? `$\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}=\\dfrac{bc+ca+ab}{abc}=\\dfrac{${e}}{${V}}$이므로 구하는 값은 $${ans}$이다.`
        : `$\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}=\\dfrac{ab+bc+ca}{abc}=${one}$, $\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}=\\dfrac{a+b+c}{abc}=${inv}$이다. $\\dfrac{1}{a^2}+\\dfrac{1}{b^2}+\\dfrac{1}{c^2}=\\left(\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}\\right)^2-2\\left(\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}\\right)$이므로 구하는 값은 $${ans}$이다.`,
    ];
    const wrong: Wrong[] =
      f === 0
        ? [
            [fracTex(2 * e, V), "$ab+bc+ca$를 구할 때 $2$로 나누지 않았다."],
            [fracTex(V, e), "$\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}$를 $\\dfrac{abc}{ab+bc+ca}$로 뒤집어 썼다."],
            [fracTex(s, V), "$\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}$를 $\\dfrac{a+b+c}{abc}$로 통분하였다."],
            [fracTex(L * L - Q, 2 * V), "모든 모서리의 길이의 합을 $a+b+c$로 보았다."],
            [fracTex(s * s + Q, 2 * V), "$ab+bc+ca$를 $\\dfrac{(a+b+c)^2+(a^2+b^2+c^2)}{2}$로 구하였다."],
          ]
        : [
            [fracTex(e * e, V * V), "$\\left(\\dfrac{1}{a}+\\dfrac{1}{b}+\\dfrac{1}{c}\\right)^2$을 그대로 답으로 썼다."],
            [fracTex(e * e + 2 * s * V, V * V), "$2\\left(\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}\\right)$를 빼지 않고 더하였다."],
            [fracTex(e * e - s * V, V * V), "$\\dfrac{1}{ab}+\\dfrac{1}{bc}+\\dfrac{1}{ca}$를 두 번이 아니라 한 번만 뺐다."],
            [fracTex(Q, V * V), "분자에 $a^2b^2+b^2c^2+c^2a^2$ 대신 $a^2+b^2+c^2$을 썼다."],
            [fracTex(4 * e * e - 2 * s * V, V * V), "$ab+bc+ca$를 구할 때 $2$로 나누지 않았다."],
          ];
    return placeFraction(
      {
        branch: f === 0 ? "역수의 합" : "역수의 제곱의 합",
        slots: [L, D, V],
        form: f,
        answer: `$${ans}$`,
        steps,
        wrong: wrong.filter(([w]) => w !== ans),
      },
      [f, a, b, c],
    );
  },
  check([L0, D0, V0], form) {
    const L = int(L0);
    need(L % 4 === 0);
    const s = L / 4;
    const [t, v] = readSurd(D0);
    const Q = t * t * v;
    const V = int(V0);
    need((s * s - Q) % 2 === 0 && V > 0);
    const e = (s * s - Q) / 2;
    need(e > 0 && Q > 0);
    const ans = form === 0 ? fracTex(e, V) : fracTex(e * e - 2 * s * V, V * V);
    return res(`$${ans}$`, eq("a+b+c", s), Q, eq("ab+bc+ca", e));
  },
});

/** HC10104 둘째 회차의 새 유형 */
export const x04Second: readonly HighSpec[] = [
  reciprocalSquareGap,
  quadraticFormExtreme,
  fixGap,
  reciprocalStatements,
  boxReciprocal,
];
