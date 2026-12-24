/**
 * HC10210 이차방정식의 식 구하기 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c10a.ts` · `c10b.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는
 * `x10extra.ts`에 둔다. HC10209의 기준을 처음부터 따른다.
 *
 * - 차시 전체 «같은 수» 열쇠(`xhkit.ts`의 `rootsKey`): 문항이 실제로 다루는 이차방정식(주어진 식, 또는 주어진 근으로
 *   정해지는 식)의 두 근을 배수 · 부호(x를 -x로)를 지워 견준다. 같은 방정식을 다른 유형에서 다시 쓰면 «묻는 값만
 *   다른 문항»이므로 차시 전체에서 한 번만 쓴다.
 * - 상수만 다른 묶음은 늘린 문항만 세어 다섯까지 둔다. 늘린 객관식은 이웃한 수로 채운 보기를 쓰지 않고 실제 잘못의
 *   값을 다시 짓는다. 설명마다 두 근을 수치로 구해 그 잘못대로 계산한 값과 보기를 견준다(`audit`). 식이 답인
 *   객관식은 공개한 판의 오답이 모두 실제 잘못이므로 그대로 두고, 그 식을 두 근에서 다시 세워 견준다.
 *
 * 늘리지 않는 유형과 까닭:
 * - claims-on-conjugate-roots: 명제 여덟과 <보기> 묶음 다섯이 공개한 판에 얼려 있어 새 묶음을 더할 수 없다.
 * - count-surd-roots-with-product: 실제 잘못으로 만든 오답이 «무리수가 아닌 경우를 빼지 않음» · «그 경우만 셈» ·
 *   «n이 자연수라는 조건을 쓰지 않음» 셋뿐이고, 곱이 음수이면 셋째가 첫째와 같아진다(보기 넷이 서지 않는다).
 */
import { remark, rewrong, seat, widen } from "../../more";
import { sgn as sg } from "../../mp";
import { basics } from "./c10a";
import { advanced } from "./c10b";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { gcd, tri } from "./kit";
import {
  aimed,
  cadd,
  cdiv,
  cmul,
  cr,
  csub,
  distinctQ,
  isqrt,
  keyST,
  mismatch,
  primitive,
  real,
  rootsKey,
  rootsOf,
  settle,
  slips,
  type C,
} from "./xhkit";
import { x10Extra } from "./x10extra";

type Tri = readonly [a: number, b: number, c: number];
const eqn = (f: Tri) => `$${tri(...f)}=0$`;
const square = (v: number) => v >= 0 && !Number.isNaN(isqrt(v));
/** 1보다 큰 제곱수를 약수로 갖지 않는 수(근호를 그대로 쓰는 발문에서 √8 같은 꼴을 막는다) */
const squareFree = (v: number) =>
  v > 1 && span(2, 6).every((d) => v % (d * d) !== 0);
/** 수치로 구한 계수를 정수로(정수가 아니면 NaN — 견줄 때 어긋난다) */
const whole = (v: number) =>
  Math.abs(v - Math.round(v)) < 1e-7 ? Math.round(v) : NaN;
const S_ = (z: readonly [C, C]) => real(cadd(z[0], z[1]));
const T_ = (z: readonly [C, C]) => real(cmul(z[0], z[1]));

/**
 * 식이 답인 객관식의 검산. `expect`는 설명 → 그 잘못대로 두 근에서 다시 세운 식의 계수. 보기로 나가는 오답마다
 * 글자가 같은지, 정답과 다른지, 오답끼리 다른지 본다.
 */
function eqMismatch(
  item: HighCase,
  right: Tri,
  expect: Readonly<Record<string, Tri>>,
): string | false {
  const ws = item.wrong ?? [];
  if (ws.length < 4) return "서로 다른 오답이 넷이 아님";
  if (item.answer !== eqn(right.map(whole) as unknown as Tri))
    return `정답이 두 근에서 세운 식과 다름: ${item.answer}`;
  const seen = new Set([item.answer]);
  for (const [v, why] of ws) {
    const f = expect[why];
    if (!f) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = eqn(f.map(whole) as unknown as Tri);
    if (want !== v) return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
    if (seen.has(v)) return `같은 보기: ${v}`;
    seen.add(v);
  }
  return false;
}

/* ── coefficients-from-given-pair ── */
const PAIR = {
  sign: "일차항의 계수의 부호를 바꾸지 않고 두 근의 합을 $a$로 썼다.",
  onlyB: "$b-a$ 대신 상수항 $b$만 답했다.",
  onlyA: "$b-a$ 대신 일차항의 계수 $a$만 답했다.",
  rev: "$b-a$ 대신 $a-b$를 구했다.",
};
// 검토(HC10210 전반 9): 근이 무리수이면 «근호가 든 부분», 허수이면 «허수부분이 든 항» · «실수부분».
const pairSq = (v: number) =>
  v > 0
    ? "두 근의 곱을 구할 때 근호가 든 부분의 제곱의 부호를 잘못 썼다."
    : "두 근의 곱을 구할 때 허수부분이 든 항의 제곱의 부호를 잘못 썼다.";
const pairHalf = (v: number) =>
  `두 근의 합을 구할 때 ${v > 0 ? "유리수 부분" : "실수부분"}을 한 번만 더했다.`;
/** equation-from-two-rational-roots: 보기는 바른 식의 두 계수를 맞바꾼 것이다(검토 HC10210 전반 1). */
const SWAP = "일차항의 계수와 상수항의 자리를 바꾸었다.";
/* ── roots-as-reciprocals-of-shifted ── */
const RS = {
  top: "새 두 근의 합의 분자를 $\\alpha+\\beta$로만 계산했다.",
  once: (h: number) =>
    h > 0
      ? `새 두 근의 합의 분자에서 $${h}$만큼 한 번만 뺐다.`
      : `새 두 근의 합의 분자에 $${-h}$만큼 한 번만 더했다.`,
};
/** 채점 줄(표시가 붙은 줄)의 오류 글, 차례대로 */
const errs = (item: HighCase) =>
  item.steps
    .filter((l) => typeof l !== "string")
    .map((l) => (l as readonly string[])[3]);
/** n번째(0부터) 채점 줄의 steps 자리 */
const markAt = (item: HighCase, n: number) => {
  let seen = -1;
  for (const [i, l] of item.steps.entries())
    if (typeof l !== "string" && ++seen === n) return i;
  throw Error(`채점 줄 ${n}이 없습니다.`);
};
/* ── roots-squared-coefficient-sum ── */
const SQ = {
  sign: "일차항의 계수의 부호를 바꾸지 않았다.",
  noTwo: "제곱의 합에서 두 근의 곱의 두 배를 빼지 않았다.",
  plus: "제곱의 합에서 두 근의 곱의 두 배를 빼지 않고 더했다.",
  noSq: "새 두 근의 곱에서 두 근의 곱을 제곱하지 않았다.",
  onlyP: "$p+q$ 대신 일차항의 계수 $p$만 답했다.",
  onlyQ: "$p+q$ 대신 상수항 $q$만 답했다.",
};
/* ── root-from-fractional-part ── */
const FRAC = {
  noFit: "나머지가 정수 부분의 두 배 이하라는 조건을 쓰지 않았다.",
  max: "알맞은 $n$ 가운데 가장 큰 수 하나만 답했다.",
  k2: "$n$ 대신 정수 부분의 제곱 $k^2$만 더했다.",
  strict:
    "나머지가 정수 부분의 두 배보다 작아야 한다고 보아 두 배인 경우를 뺐다.",
  twice: "$ab=-2kr$에서 $kr$을 구할 때 $2$로 나누지 않았다.",
};
/* ── quadratic-taking-reciprocal-values ── */
const RECV = {
  times: "$P(@)$ 대신 $xP(x)$에 $x=@$를 넣은 값을 답했다.",
  noK: "몫의 일차식의 일차항의 계수를 $1$로 보아 이차항의 계수를 쓰지 않았다.",
  // 검토(HC10210 후반 9): 이 보기의 값은 xP(x)+1을 인수분해한 것이다.
  minus:
    "조건을 $\\alpha P(\\alpha)+1=0$으로 잘못 옮겨 $xP(x)+1$을 인수분해했다.",
  flipF:
    "두 근으로 인수를 만들 때 $(x-\\alpha)(x-\\beta)$ 대신 $(x+\\alpha)(x+\\beta)$로 썼다.",
};
const recvText = (why: string, t: number) => why.replaceAll("@", String(t));

export const x10: HighExpansion = {
  lesson: "HC10210",
  more: settle([...basics, ...advanced], {
    /* ── 기본 ── */
    "equation-from-two-rational-roots": more<[number, number, number, number]>({
      domain:
        "분모 d는 2~5, 이차항의 계수 m은 d 또는 2d, 분자 u는 ±1~7(d와 서로소), 정수 근 s는 ±1~6",
      when: "두 근의 합과 곱에 m을 곱하면 정수이다. 합이 0이면 «합의 부호» 오답이 정답과 같고, 곱이 합의 부호를 바꾼 값이면 «자리를 바꿈» 오답이 정답과 같다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(2, 5), [1, 2], nonzero(7), nonzero(6))
            .filter(([d, , u]) => gcd(Math.abs(u), d) === 1)
            .map(
              ([d, t, u, s]) =>
                [d * t, u, d, s] as [number, number, number, number],
            ),
          "equation-from-two-rational-roots",
        ),
      test: (m, u, d, s) => {
        const [S, T] = [(m * (u + s * d)) / d, (m * u * s) / d];
        return (
          (S === 0 && "합이 0") ||
          (T === -S && "자리를 바꾼 오답이 정답") ||
          ((Math.abs(S) > 40 || Math.abs(T) > 40) && "계수가 큼")
        );
      },
      same: (_m, u, d, s) => [rootsKey(d, -(u + s * d), u * s)],
      patch: (item: HighCase) =>
        rewrong(item, "두 근의 합과 곱의 자리를 바꾸었다.", SWAP),
      audit: (m, u, d, s) => {
        const [S, T] = [u / d + s, (u / d) * s];
        const item = x10Base("equation-from-two-rational-roots", m, u, d, s);
        return eqMismatch(item, [m, -m * S, m * T], {
          "두 근의 합의 부호를 바꾸지 않았다.": [m, m * S, m * T],
          "두 근의 곱의 부호를 바꾸었다.": [m, -m * S, -m * T],
          "두 근의 합과 곱의 부호를 모두 잘못 썼다.": [m, m * S, -m * T],
          [SWAP]: [m, m * T, -m * S],
        });
      },
      count: 5,
    }),
    "coefficients-from-given-pair": more<[number, number, number]>({
      domain:
        "유리수 부분 p는 ±1~6, 근호 안의 수 v는 ±2~±15(양수이면 제곱수가 아님)",
      when: "두 근은 p±√v(v가 음수이면 허수)이다. b-a가 0이 아니다.",
      branch: "두 근이 무리수 / 허수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(15), [0]).filter(
            ([, v]) => Math.abs(v) >= 2 && !square(v),
          ),
          "coefficients-from-given-pair",
        ),
      test: (p, v) => {
        const w = p * p - v + 2 * p;
        return (w === 0 && "답이 0") || (Math.abs(w) > 60 && "값이 큼");
      },
      same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
      patch: (item: HighCase, p: number, v: number, less: number) => {
        const [a, b] = [-2 * p, p * p - v];
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [b + a, PAIR.sign],
              [p * p + v - a, pairSq(v)],
              [b, PAIR.onlyB],
              [a, PAIR.onlyA],
              [a - b, PAIR.rev],
              [b + p, pairHalf(v)],
            ]),
          },
          [p, v, less],
        );
      },
      audit: (p, v, less) => {
        const z = rootsOf(1, -2 * p, p * p - v);
        const [S, T] = [S_(z), T_(z)];
        const part = real(cmul(csub(z[0], cr(S / 2)), csub(z[0], cr(S / 2))));
        return mismatch(x10Base("coefficients-from-given-pair", p, v, less), {
          [PAIR.sign]: T - S,
          [pairSq(v)]: (S / 2) ** 2 + part + S,
          [PAIR.onlyB]: T,
          [PAIR.onlyA]: -S,
          [PAIR.rev]: -S - T,
          [pairHalf(v)]: T + S / 2,
        });
      },
      count: 5,
    }),
    "rational-coefficients-one-surd-root": more<[number, number]>({
      domain: "유리수 부분 p는 ±1~7, 근호 안의 수 v는 2~20(제곱수가 아님)",
      when: "계수가 유리수이므로 다른 근은 p-√v이다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(7), span(2, 20)).filter(([, v]) => !square(v)),
          "rational-coefficients-one-surd-root",
        ),
      test: (p, v) => {
        const w = -2 * p + p * p - v;
        return (w === 0 && "답이 0") || (Math.abs(w) > 60 && "값이 큼");
      },
      same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
      count: 5,
    }),
    "two-numbers-with-sum-and-product": more<[number, number]>({
      domain: "큰 수 u와 작은 수 v는 ±1~12",
      when: "u>v. 합이 0이 아니다. 작은 수가 1이면 곱이 답과 같아 발문의 수가 답이 된다.",
      branch: "두 수의 부호가 같음 / 다름",
      load: "곱의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(12), nonzero(12)).filter(([u, v]) => u > v),
          "two-numbers-with-sum-and-product",
        ),
      test: (u, v) =>
        (u + v === 0 && "합이 0") ||
        ((u === u + v || u === u * v) && "발문의 수가 답") ||
        (Math.abs(u * v) > 60 && "곱이 큼"),
      same: (u, v) => [keyST(u + v, u * v)],
      count: 5,
    }),
    "roots-shifted-by-constant": more<[number, number, number]>({
      domain: "방정식 x²+bx+c(b는 ±1~7, c는 ±1~9), 더하는 수 h는 ±1~4",
      when: "새 두 근의 합과 곱이 0이 아니다(허근이어도 된다).",
      branch: "더한 수가 양수 / 음수",
      load: "새 상수항의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(7), nonzero(9), nonzero(4)),
          "roots-shifted-by-constant",
        ),
      test: (b, c, h) => {
        const S = -b;
        const [U, V] = [S + 2 * h, c + h * S + h * h];
        return (
          ((U === 0 || V === 0) && "새 계수가 0") ||
          // 검토(HC10210 전반 6): 중근이면 새 근을 바로 써서 근과 계수의 관계가 필요 없다.
          (b * b === 4 * c && "중근") ||
          (Math.abs(V) > 60 && "값이 큼")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      // 검토(HC10210 전반 3 · 8): 대입하는 풀이와 두 근을 직접 구하는 풀이를 기준마다 이어지게 적는다.
      patch: (item: HighCase, _b: number, _c: number, h: number) => {
        const put = `$x$ 대신 $x${sg(-h)}$를 처음 방정식에 넣어 전개한 식`;
        const [i1, i2, i3] = [0, 1, 2].map((n) => markAt(item, n));
        let next = remark(
          item,
          i1,
          1,
          "처음 두 근의 합과 곱 가운데 하나만 바르게 구했다.",
        );
        next = remark(
          next,
          i1,
          2,
          `${put}을 새 방정식으로 바로 세우거나, 근의 공식으로 두 근을 직접 구해도 된다.`,
        );
        next = remark(
          next,
          i2,
          2,
          `${put}의 일차항의 계수로 새 두 근의 합을 구하거나, 두 근을 직접 구하여 더해도 된다.`,
        );
        return remark(
          next,
          i3,
          2,
          `${put}의 상수항으로 새 두 근의 곱을 구하거나, 두 근을 직접 구하여 곱해도 된다.`,
        );
      },
      // 답 x²-Ux+V를 (U, V)로 적는다. 합의 부호 → S=b, 한 번만 → U=S+h, 합이 든 항을 빠뜨림 → V=c+h².
      audit: (b, c, h) => {
        const item = x10Base("roots-shifted-by-constant", b, c, h);
        const [e1, e2, e3] = errs(item);
        const S = -b;
        const code = (U: number, V: number) => [U, 1000 + V];
        return slips(item, code(S + 2 * h, c + h * S + h * h), {
          [e1]: code(b + 2 * h, c + h * b + h * h),
          [e2]: code(S + h, c + h * S + h * h),
          [e3]: code(S + 2 * h, c + h * h),
        });
      },
      count: 5,
    }),
    "factor-over-complex-numbers": more<[number, number]>({
      domain:
        "유리수 부분 p는 ±1~6, 근호 안의 수 v는 ±1~±15(양수이면 제곱수가 아님)",
      when: "v가 양수이고 제곱수이면 유리수 범위에서 인수분해되어 «복소수의 범위»가 뜻이 없다.",
      branch: "두 근이 실수 / 허수",
      load: "상수항의 절댓값 50 이하",
      each: () =>
        // v=-1 이면 풀이의 «(근호 부분)^2»가 (i)^2 이 되어 괄호 안이 문자 하나이다.
        spread(
          grid(nonzero(6), nonzero(15)).filter(
            ([, v]) => v !== -1 && (v < 0 || !square(v)),
          ),
          "factor-over-complex-numbers",
        ),
      test: (p, v) => Math.abs(p * p - v) > 50 && "값이 큼",
      same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
      // 검토(HC10210 전반 4): 제곱의 차의 꼴로 바로 인수분해한 풀이가 기준 1을 잃지 않게 한다.
      patch: (item: HighCase) =>
        remark(
          item,
          markAt(item, 0),
          2,
          "완전제곱식으로 고쳐 두 근을 구해도 되고, 완전제곱식을 써서 제곱의 차의 꼴로 고쳤으면 두 근을 따로 쓰지 않아도 된다.",
        ),
      // 답 (x-p-√v)(x-p+√v)를 (p, v)로 적는다. 근호 안의 상수항 부호 → 근호 안이 p²+(p²-v), 근의 부호 → -p.
      audit: (p, v) => {
        const item = x10Base("factor-over-complex-numbers", p, v);
        const [e1, e2] = errs(item);
        const code = (x: number, y: number) => x * 1000 + y;
        return slips(item, code(p, v), {
          [e1]: code(p, 2 * p * p - v),
          [e2]: code(-p, v),
        });
      },
      count: 5,
    }),
    /* ── 응용 ── */
    "roots-from-multiple-of-reciprocals": more<[Tri, number]>({
      domain:
        "방정식 ax²+bx+c(a는 1~3, b는 ±1~6, c는 1~6, 세 계수의 최대공약수 1), 곱하는 수 k는 2~4",
      when: "두 근의 곱이 0이 아니다(c≠0). 합이 0이면 «합의 부호» 오답이 정답과 같다(b≠0).",
      branch: "두 근의 합이 양수 / 음수",
      load: "새 상수항 k²a는 48 이하",
      each: () =>
        spread(
          grid(span(1, 3), nonzero(6), span(1, 6), [2, 3, 4])
            .filter(([a, b, c]) => primitive(a, b, c))
            .map(([a, b, c, k]) => [[a, b, c] as const, k] as [Tri, number]),
          "roots-from-multiple-of-reciprocals",
        ),
      same: (f) => [rootsKey(...f)],
      audit: (f, k) => {
        const [a, b, c] = f;
        const z = rootsOf(a, b, c);
        const [S, T] = [S_(z), T_(z)];
        const [U, V] = [(k * S) / T, (k * k) / T];
        return eqMismatch(
          x10Base("roots-from-multiple-of-reciprocals", f, k),
          [c, -c * U, c * V],
          {
            "새 두 근의 합의 부호를 바꾸지 않았다.": [c, c * U, c * V],
            "새 두 근의 곱에서 곱한 수를 한 번만 곱했다.": [
              c,
              -c * U,
              (c * k) / T,
            ],
            "새 두 근의 합에 곱한 수를 빠뜨렸다.": [c, (-c * S) / T, c * V],
            "역수만 근으로 하는 이차방정식을 구했다.": [c, (-c * S) / T, c / T],
          },
        );
      },
      count: 5,
    }),
    "roots-squared-coefficient-sum": more<[number, number, number]>({
      domain: "방정식 x²+bx+c(b는 ±1~8, c는 ±1~8)",
      when: "p+q가 0이 아니다.",
      branch: "제곱의 합이 양수 / 음수",
      load: "답의 절댓값 100 이하",
      // 셋째 수는 정답 자리의 씨앗이다. c가 양수이면 답이 오답보다 크기 쉬워 정답이 ⑤에 몰리므로, 해시가 정한
      // 자리에 그대로 놓을 수 있는 씨앗만 남긴다(같은 방정식은 열쇠가 하나로 막는다).
      each: () =>
        spread(
          grid(nonzero(8), nonzero(8), span(0, 4)),
          "roots-squared-coefficient-sum",
        ),
      test: (b, c, less) => {
        const s = b * b - 2 * c;
        const w = -s + c * c;
        const vals = [
          ...new Set([
            s + c * c,
            -b * b + c * c,
            -(b * b + 2 * c) + c * c,
            -s + c,
            -s,
            c * c,
          ]),
        ].filter((v) => v !== w);
        const at = seat([b, c, less]);
        const [lo, hi] = [
          vals.filter((v) => v < w).length,
          vals.filter((v) => v > w).length,
        ];
        return (
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 100 && "값이 큼") ||
          // 답이 오답 후보 모두보다 크거나 작으면 정답이 늘 끝 번호여서 풀지 않고 고를 수 있다.
          ((lo === 0 || hi === 0) && "답이 끝 번호에만 놓임") ||
          ((lo < at || hi < 4 - at) && "씨앗의 자리에 못 놓음")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      patch: (item: HighCase, b: number, c: number, less: number) => {
        const s = b * b - 2 * c;
        const [p, q] = [-s, c * c];
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [s + q, SQ.sign],
              [-b * b + q, SQ.noTwo],
              [-(b * b + 2 * c) + q, SQ.plus],
              [p + c, SQ.noSq],
              [p, SQ.onlyP],
              [q, SQ.onlyQ],
            ]),
          },
          [b, c, less],
        );
      },
      audit: (b, c, less) => {
        const z = rootsOf(1, b, c);
        const [S, T] = [S_(z), T_(z)];
        const s = real(cadd(cmul(z[0], z[0]), cmul(z[1], z[1])));
        return mismatch(x10Base("roots-squared-coefficient-sum", b, c, less), {
          [SQ.sign]: s + T * T,
          [SQ.noTwo]: -S * S + T * T,
          [SQ.plus]: -(S * S + 2 * T) + T * T,
          [SQ.noSq]: -s + T,
          [SQ.onlyP]: -s,
          [SQ.onlyQ]: T * T,
        });
      },
      // 늘리지 않는다: 답이 끝 번호에만 놓이는 방정식(풀지 않고 ①이나 ⑤를 고를 수 있다)을 빼면 갈래 상한 안에
      // 남는 조건이 없다(--probe 0/2). 빼기 전의 판은 정답이 ⑤에 3/5로 몰렸다.
      count: 0,
    }),
    "root-with-surd-denominator": more<[number, number, number]>({
      domain:
        "유리화한 근의 계수 j는 1~3, 분모 p+√m(p는 1~6, m은 2~30이고 제곱수가 아님)",
      when: "p²-m이 양수여서 분자 k=j(p²-m)가 자연수이다.",
      branch: "유리화한 근의 계수가 1 / 1이 아님",
      load: "답의 절댓값 80 이하",
      each: () =>
        spread(
          grid(span(1, 3), span(1, 6), span(2, 30)).filter(
            ([, p, m]) => squareFree(m) && p * p > m,
          ),
          "root-with-surd-denominator",
        ),
      test: (j, p, m) => {
        const w = -2 * j * p + j * j * (p * p - m);
        return (w === 0 && "답이 0") || (Math.abs(w) > 80 && "값이 큼");
      },
      same: (j, p, m) => [rootsKey(1, -2 * j * p, j * j * (p * p - m))],
      count: 5,
    }),
    "constant-from-sum-and-square-sum": more<[number, number, number]>({
      domain: "두 근의 합 S는 ±1~7, 제곱의 합 N은 1~60, 이차항의 계수 m은 2~5",
      when: "곱 T=(S²-N)/2가 0이 아닌 정수이고, 두 근이 서로 다른 실수이다(2N>S²). 답 mT가 발문의 수와 다르다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "곱의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(7), span(1, 60), span(2, 5)),
          "constant-from-sum-and-square-sum",
        ),
      test: (S, N, m) => {
        const T = (S * S - N) / 2;
        return (
          (!Number.isInteger(T) && "곱이 정수 아님") ||
          (T === 0 && "곱이 0") ||
          (2 * N <= S * S && "실근 아님") ||
          ([S, N, m].includes(m * T) && "발문의 수가 답") ||
          (Math.abs(T) > 60 && "값이 큼")
        );
      },
      same: (S, N) => [keyST(S, (S * S - N) / 2)],
      count: 5,
    }),
    "roots-plus-crossed-reciprocals": more<[number, number]>({
      domain: "방정식 x²+bx+c(b는 ±1~8, c는 1~8)",
      when: "두 근의 합이 0이 아니다(새 일차항의 계수가 0이 아님).",
      branch: "두 근의 합이 양수 / 음수",
      load: "새 일차항의 계수의 절댓값 80 이하",
      each: () =>
        spread(grid(nonzero(8), span(1, 8)), "roots-plus-crossed-reciprocals"),
      test: (b, c) =>
        // 검토(HC10210 전반 7): 곱이 1이면 1/β=α라 새 근이 2α, 2β로 무너진다.
        (c === 1 && "두 근의 곱이 1") ||
        // 재검토(HC10210q 2): 중근이면 새 두 근도 같아 근과 계수의 관계 없이 풀린다.
        (b * b === 4 * c && "중근") ||
        (Math.abs(b * (c + 1)) > 80 && "값이 큼"),
      same: (b, c) => [rootsKey(1, b, c)],
      // 검토(HC10210 전반 5 · 8): 새 근을 통분하는 변형은 새 합을 보는 기준 2의 다른 풀이다.
      patch: (item: HighCase) => {
        const [i1, i2] = [markAt(item, 0), markAt(item, 1)];
        let next = remark(
          item,
          i1,
          1,
          "처음 두 근의 합과 곱 가운데 하나만 바르게 구했다.",
        );
        next = remark(
          next,
          i1,
          2,
          "근의 공식으로 두 근을 직접 구하여 합과 곱을 구해도 된다.",
        );
        return remark(
          next,
          i2,
          2,
          "$\\alpha+\\dfrac{1}{\\beta}=\\dfrac{\\alpha\\beta+1}{\\beta}$처럼 두 수를 각각 통분한 뒤 더해도 된다.",
        );
      },
      // 답 cx²-(c+1)Sx+(c+1)²=0(x²의 계수는 c)을 (일차항, 상수항)으로 적는다.
      audit: (b, c) => {
        const item = x10Base("roots-plus-crossed-reciprocals", b, c);
        const [e1, e2, e3] = errs(item);
        const S = -b;
        const code = (U: number, V: number) => [c * U, 1000 + c * V];
        const [U, V] = [S + S / c, c + 2 + 1 / c];
        return slips(item, code(U, V), {
          [e1]: code(-U, V),
          [e2]: code(S + 1 / S, V),
          [e3]: code(U, c + 1 / c),
        });
      },
      count: 5,
    }),
    "swap-coefficients-after-surd-root": more<[number, number]>({
      domain: "유리수 부분 p는 ±1~8, 근호 안의 수 v는 2~40(제곱수가 아님)",
      when: "계수를 바꾼 방정식 x²+bx+a=0의 두 근이 서로 다른 정수이다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "b의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(8), span(2, 40)).filter(([, v]) => !square(v)),
          "swap-coefficients-after-surd-root",
        ),
      test: (p, v) => {
        const [a, b] = [-2 * p, p * p - v];
        const d = b * b - 4 * a;
        return (
          (Math.abs(b) > 30 && "값이 큼") ||
          ((d <= 0 || !square(d)) && "정수 근이 아님")
        );
      },
      same: (p, v) => {
        const [a, b] = [-2 * p, p * p - v];
        return [rootsKey(1, a, b), rootsKey(1, b, a)];
      },
      // 늘리지 않는다: 계수를 바꾼 방정식이 정수 근을 갖는 조건이 드물고 남는 하나는 «곱이 음수» 갈래인데, 공개한
      // 판이 이미 그 갈래로 절반을 채웠다(공용 시험 «갈래 하나가 절반» 4/3).
      count: 0,
    }),
    /* ── 심화하 ── */
    "roots-as-reciprocals-of-shifted": more<[number, number, number]>({
      domain: "방정식 x²+bx+c(b는 ±1~7, c는 ±1~9), 빼는 수 h는 ±1~3",
      when: "분모의 곱 w=h²+bh+c가 2 이상이고 새 두 근의 합이 0이 아니다. 오답 넷이 서로 다르다(S≠h, 2S≠3h).",
      branch: "새 두 근의 합이 양수 / 음수",
      load: "w는 30 이하",
      each: () =>
        spread(
          grid(nonzero(7), nonzero(9), nonzero(3)),
          "roots-as-reciprocals-of-shifted",
        ),
      test: (b, c, h) => {
        const S = -b;
        const w = h * h + b * h + c;
        const t = S - 2 * h;
        return (
          (w < 2 && "분모의 곱이 2 미만") ||
          (w > 30 && "값이 큼") ||
          (t === 0 && "합이 0") ||
          ((S === h || 2 * S === 3 * h) && "오답이 겹침")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      // 검토(HC10210 후반 11): 더하는 문항에 «뺀 수»라고 적었고, «정리하지 않았다»로는 무엇을 했는지 모른다.
      patch: (item: HighCase, _b: number, _c: number, h: number) =>
        rewrong(
          rewrong(item, "분자에서 뺀 수를 정리하지 않았다.", RS.top),
          "분자에서 수를 한 번만 뺐다.",
          RS.once(h),
        ),
      audit: (b, c, h) => {
        const z = rootsOf(1, b, c);
        const low = cmul(csub(z[0], cr(h)), csub(z[1], cr(h)));
        const W = real(low);
        const top = real(cadd(csub(z[0], cr(h)), csub(z[1], cr(h))));
        const S = S_(z);
        return eqMismatch(
          x10Base("roots-as-reciprocals-of-shifted", b, c, h),
          [W, -top, 1],
          {
            "새 두 근의 합의 부호를 바꾸지 않았다.": [W, top, 1],
            [RS.top]: [W, -S, 1],
            [RS.once(h)]: [W, -(S - h), 1],
            "새 두 근의 곱을 1로 보았다.": [W, -top, W],
          },
        );
      },
      count: 5,
    }),
    "recover-from-misremembered-formula": more<[number, number]>({
      domain: "잘못 얻은 두 근 u>v는 ±1~8",
      when: "잘못 쓴 공식의 두 근의 합은 -a, 곱은 b/4이다. 답이 발문의 두 수와 다르다.",
      branch: "상수항이 양수 / 음수",
      load: "b=4uv의 절댓값 200 이하",
      each: () =>
        spread(
          grid(nonzero(8), nonzero(8)).filter(([u, v]) => u > v),
          "recover-from-misremembered-formula",
        ),
      test: (u, v) => {
        const w = -(u + v) + 4 * u * v;
        return (
          (Math.abs(4 * u * v) > 200 && "값이 큼") ||
          ([u, v].includes(w) && "발문의 수가 답") ||
          (w === 0 && "답이 0")
        );
      },
      same: (u, v) => [rootsKey(1, -(u + v), 4 * u * v)],
      count: 5,
    }),
    "quadratic-with-two-fixed-values": more<
      [number, number, number, number, number]
    >({
      domain:
        "f(x)=x의 두 근 r<s(-4~5), 이차항의 계수 m은 ±1~3, 값을 아는 수 k와 묻는 수 t는 -3~4",
      when: "k, t는 r, s가 아니고 서로 다르다. 같은 f를 다른 수에서 묻는 문항, 두 근을 같은 수만큼 옮긴 것(f(x+a)-a), x를 -x로 바꾼 것(-f(-x))은 같은 문항이다.",
      branch: "이차항의 계수가 양수 / 음수",
      load: "f(k), f(t)의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            span(-4, 5),
            span(-4, 5),
            [1, -1, 2, -2, 3, -3],
            span(-3, 4),
            span(-3, 4),
          ).filter(
            ([r, s, , k, t]) =>
              r < s && k !== t && ![r, s].includes(k) && ![r, s].includes(t),
          ),
          "quadratic-with-two-fixed-values",
        ),
      test: (r, s, m, k, t) => {
        const f = (x: number) => m * (x - r) * (x - s) + x;
        return (Math.abs(f(k)) > 60 || Math.abs(f(t)) > 60) && "값이 큼";
      },
      same: (r, s, m) => [`fixed:${s - r},${Math.abs(m)}`],
      count: 5,
    }),
    "ratio-of-conjugate-roots-as-new-roots": more<[number, number]>({
      domain:
        "유리수 부분 p는 ±1~6, 근호 안의 수 v는 ±1~±15(양수이면 제곱수가 아님)",
      when: "두 근의 곱 b=p²-v와 새 두 근의 합의 분자 2p²+2v가 0이 아니다.",
      branch: "계수가 유리수인 경우 / 실수인 경우",
      load: "계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(15)).filter(([, v]) => v < 0 || !square(v)),
          "ratio-of-conjugate-roots-as-new-roots",
        ),
      test: (p, v) => {
        const [T, U] = [p * p - v, 2 * p * p + 2 * v];
        return (
          ((T === 0 || U === 0) && "계수가 0") ||
          ((Math.abs(T) > 60 || Math.abs(U) > 60) && "값이 큼")
        );
      },
      same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
      // 답 bx²+Lx+C=0을 (L/b, C/b)로 적는다. 부호를 모두 바꾼 수를 다른 근으로 → 새 두 근이 모두 -1이라 x²+2x+1,
      // 제곱의 합을 합의 제곱으로 → 합 S²/T, 상수항에 계수를 곱하지 않음 → C=1.
      audit: (p, v) => {
        const item = x10Base("ratio-of-conjugate-roots-as-new-roots", p, v);
        const [e1, e2, e3] = errs(item);
        const [S, T] = [2 * p, p * p - v];
        const code = (L: number, C: number) => [L, 1000 + C];
        return slips(item, code(-(S * S - 2 * T) / T, 1), {
          [e1]: code(2, 1),
          [e2]: code(-(S * S) / T, 1),
          [e3]: code(-(S * S - 2 * T) / T, 1 / T),
        });
      },
      count: 5,
    }),
    "two-numbers-with-same-relation": more<[number, number]>({
      domain: "방정식 x²+bx+c(b, c는 ±1~12)",
      when: "두 수가 서로 다른 실수이고(b²>4c), 답 (p³+q³)/pq가 정수이며 0이 아니다.",
      branch: "두 수의 곱이 양수 / 음수",
      load: "답의 절댓값 100 이하",
      each: () =>
        spread(
          grid(nonzero(12), nonzero(12)),
          "two-numbers-with-same-relation",
        ),
      test: (b, c) => {
        const S = -b;
        const top = S ** 3 - 3 * c * S;
        return (
          (b * b <= 4 * c && "서로 다른 실수 아님") ||
          (top % c !== 0 && "정수 아님") ||
          (top === 0 && "답이 0") ||
          (Math.abs(top / c) > 100 && "값이 큼")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      // 검토(HC10210 후반 3): «서로 다르다는 조건을 쓰지 않았다»는 까닭을 빠뜨린 것일 뿐 값이 그대로다.
      patch: (item: HighCase) =>
        remark(
          item,
          markAt(item, 0),
          3,
          "$p$, $q$를 같은 근으로 보아 $p=q$로 두고 계산했다.",
        ),
      // p=q이면 값은 2p(두 근 가운데 어느 것이든), 합의 부호 → -답, 세제곱의 합을 (p+q)³으로 → S³/P.
      audit: (b, c) => {
        const item = x10Base("two-numbers-with-same-relation", b, c);
        const [e1, e2, e3] = errs(item);
        const [S, P] = [-b, c];
        const ans = (S ** 3 - 3 * P * S) / P;
        const r = Math.sqrt(b * b - 4 * c);
        return slips(item, ans, {
          [e1]: [-b + r, -b - r],
          [e2]: -ans,
          [e3]: S ** 3 / P,
        });
      },
      // 곱이 양수인 갈래는 앞 유형이 같은 방정식을 먼저 쓰고, 음수 갈래는 공개한 판이 이미 절반이다(--probe 1/5).
      count: 1,
    }),
    /* ── 심화중 ── */
    "cubic-expressions-as-new-roots": more<[number, number, number]>({
      domain: "방정식 x²+bx+c(b, c는 ±1~6), 더하는 일차항의 계수 m은 ±1~6",
      when: "낮춘 식 uα+v의 u가 0이 아니다. 오답 넷과 정답이 모두 다르다.",
      branch: "낮춘 식의 계수가 양수 / 음수",
      load: "새 계수의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6)),
          "cubic-expressions-as-new-roots",
        ),
      test: (b, c, m) => {
        const S = -b;
        const [u, v] = [b * b - c + m, b * c];
        const [U, V] = [u * S + 2 * v, u * u * c + u * v * S + v * v];
        const all = [
          [1, -U, V],
          [1, U, V],
          [1, -(u * S + v), V],
          [1, -U, u * u * c + v * v],
          [1, -u * S, u * u * c],
        ].map((f) => f.join(","));
        return (
          (b * b === 4 * c && "중근") ||
          (u === 0 && "낮춘 식이 상수") ||
          ((Math.abs(U) > 150 || Math.abs(V) > 150) && "값이 큼") ||
          (new Set(all).size < 5 && "보기가 겹침")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      audit: (b, c, m) => {
        const z = rootsOf(1, b, c);
        const up = (x: C) => cadd(cmul(cmul(x, x), x), cmul(cr(m), x));
        const [p, q] = [up(z[0]), up(z[1])];
        const [U, V] = [real(cadd(p, q)), real(cmul(p, q))];
        // 낮춘 식 uα+v의 u, v를 두 값에서 다시 구한다.
        const u = real(cdiv(csub(p, q), csub(z[0], z[1])));
        const v = real(csub(p, cmul(cr(u), z[0])));
        const [S, T] = [S_(z), T_(z)];
        return eqMismatch(
          x10Base("cubic-expressions-as-new-roots", b, c, m),
          [1, -U, V],
          {
            "새 두 근의 합의 부호를 바꾸지 않았다.": [1, U, V],
            "낮춘 식의 상수항을 한 번만 더했다.": [1, -(u * S + v), V],
            "새 두 근의 곱을 전개할 때 가운데의 항을 빠뜨렸다.": [
              1,
              -U,
              u * u * T + v * v,
            ],
            "낮춘 식의 상수항을 빠뜨렸다.": [1, -u * S, u * u * T],
          },
        );
      },
      // 늘리지 않는다: 공개한 판이 «양수» 갈래 넷이라 음수 갈래를 골라야 하는데, 그 방정식은 새 구조와 앞 유형이
      // 먼저 쓴다(--probe 0/1).
      count: 0,
    }),
    "root-from-fractional-part": more<[number, number]>({
      domain:
        "두 계수의 곱 ab=-2h(h는 2~22 — 공개한 판의 풀이가 n을 500까지 넣어 본다)",
      when: "kr=h이고 r≤2k인 (k, r)이 둘이나 셋이다(알맞은 n이 하나이면 «모든 n의 합»이 뜻이 없다). 서로 다른 (k, r)은 서로 다른 n을 낸다.",
      branch: "알맞은 수가 셋 / 둘",
      load: "n의 합 400 이하",
      each: () => span(2, 22).map((h) => [h, 0] as [number, number]),
      test: (h) => {
        const fit = fracPairs(h).filter(([k, r]) => r <= 2 * k);
        return (
          (fit.length < 2 && "알맞은 수가 하나") ||
          (fit.length > 3 && "알맞은 수가 넷 이상") ||
          (fracSum(fit) > 400 && "값이 큼")
        );
      },
      same: (h) => [`frac:${h}`],
      patch: (item: HighCase, h: number, less: number) => {
        const all = fracPairs(h);
        const fit = all.filter(([k, r]) => r <= 2 * k);
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [fracSum(all), fracNoFit(h)],
              [Math.max(...fit.map(([k, r]) => k * k + r)), FRAC.max],
              [fit.reduce((s, [k]) => s + k * k, 0), FRAC.k2],
              [fracSum(all.filter(([k, r]) => r < 2 * k)), FRAC.strict],
              [
                fracSum(fracPairs(2 * h).filter(([k, r]) => r <= 2 * k)),
                FRAC.twice,
              ],
            ]),
          },
          [h, less],
        );
      },
      audit: (h, less) => {
        // 자연수를 하나씩 넣어 소수 부분 t와 짝 -k-√n의 합과 곱으로 a, b를 만든다.
        const by = (T: number) =>
          span(2, 2500).filter((n) => {
            const k = Math.floor(Math.sqrt(n));
            return k * k !== n && 2 * k * (k * k - n) === T;
          });
        const good = by(-2 * h);
        const sum = (ns: number[]) => ns.reduce((s, n) => s + n, 0);
        const k2 = (n: number) => Math.floor(Math.sqrt(n)) ** 2;
        return mismatch(x10Base("root-from-fractional-part", h, less), {
          [fracNoFit(h)]: fracSum(fracPairs(h)),
          [FRAC.max]: Math.max(...good),
          [FRAC.k2]: sum(good.map(k2)),
          [FRAC.strict]: sum(
            good.filter((n) => n - k2(n) < 2 * Math.sqrt(k2(n))),
          ),
          [FRAC.twice]: sum(by(-4 * h)),
        });
      },
      // 알맞은 수가 둘이나 셋인 h는 22까지 열 남짓이고 공개한 판이 다섯을 쓴다(--probe 1/5).
      count: 1,
    }),
    "shifted-roots-swap-coefficients": more<[number]>({
      domain: "더한 수 h는 ±1~9",
      when: "a=h-2, b=-h-2가 0이 아니다(h≠±2). h와 -h는 두 방정식의 이름을 맞바꾼 것이어서 같은 문항이다.",
      branch: "더한 수가 양수 / 음수",
      load: "a, b의 절댓값 12 이하",
      each: () =>
        spread(
          nonzero(9).map((h) => [h] as [number]),
          "shifted-roots-swap-coefficients",
        ),
      test: (h) => (Math.abs(h) === 2 && "계수가 0") || (h === 6 && "답이 0"),
      same: (h) => [`swap:${Math.abs(h)}`, rootsKey(1, h - 2, -h - 2)],
      // |h|가 5~9인 다섯 가운데 답이 0인 6과 발문의 수가 답인 것을 빼면 셋이고, 그 방정식을 새 구조가 먼저 쓴다
      // (--probe 1/3).
      count: 1,
    }),
    "quartic-value-by-dividing": more<[number, number, number, number, number]>(
      {
        domain:
          "넣는 수 p+√v(p는 ±1~5, v는 ±1~±10이고 양수이면 제곱수가 아님), 몫 x²+mx+l(m은 ±1~3, l은 ±1~4), 나머지 r은 ±1~9",
        when: "사차식의 계수가 모두 0이 아니어도 되지만, 나머지가 0이 아니다.",
        branch: "넣는 수가 무리수 / 허수",
        load: "사차식의 계수의 절댓값 60 이하",
        each: () =>
          spread(
            grid(
              nonzero(5),
              nonzero(10),
              nonzero(3),
              nonzero(4),
              nonzero(9),
            ).filter(([, v]) => v < 0 || !square(v)),
            "quartic-value-by-dividing",
          ),
        test: (p, v, m, l, r) => {
          const T = p * p - v;
          const f = [1, -2 * p, T];
          const g = [1, m, l];
          const F = [0, 0, 0, 0, 0];
          for (const [i, x] of f.entries())
            for (const [j, y] of g.entries()) F[i + j] += x * y;
          F[4] += r;
          return (
            (F.some((x) => Math.abs(x) > 60) && "계수가 큼") ||
            (F[1] === 0 && F[2] === 0 && "식이 너무 간단")
          );
        },
        same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
        count: 5,
      },
    ),
    "coefficients-as-new-roots": more<[readonly [number, number], number]>({
      domain: "분모 u+vi(u는 1~4, v는 ±1~4), 분자의 허수부분 m은 ±1~9",
      when: "근이 실수가 되는 k(=mu/v)가 정수이고 버리는 값이다. 남는 k에서 근의 실수부분과 허수부분, 버리는 k에서의 실수 근이 모두 정수이다.",
      branch: "두 근의 합이 양수 / 음수",
      load: "a, b의 절댓값 30 이하",
      each: () =>
        spread(
          grid(span(1, 4), nonzero(4), nonzero(9)).map(
            ([u, v, m]) =>
              [[u, v] as const, m] as [readonly [number, number], number],
          ),
          "coefficients-as-new-roots",
        ),
      test: ([u, v], m) => {
        const N = u * u + v * v;
        const no = (m * u) / v;
        const k = 2 * u - no;
        const z = [(k * u + m * v) / N, (m * u - k * v) / N];
        const [a, b] = [-2 * z[0], z[0] ** 2 + z[1] ** 2];
        const realRoot = (no * u + m * v) / N;
        return (
          (!Number.isInteger(no) && "버리는 k가 정수 아님") ||
          (k === no && "두 k가 같음") ||
          (!z.every(Number.isInteger) && "근이 정수 꼴 아님") ||
          (z[1] === 0 && "근이 실수") ||
          (!Number.isInteger(realRoot) && "버리는 근이 정수 아님") ||
          (a === 0 && "합이 0") ||
          ((Math.abs(a) > 30 || Math.abs(b) > 30) && "값이 큼") ||
          (Math.abs(k) > 50 && "k가 큼")
        );
      },
      same: ([u, v], m) => {
        const N = u * u + v * v;
        const k = 2 * u - (m * u) / v;
        const z = [(k * u + m * v) / N, (m * u - k * v) / N];
        return [rootsKey(1, -2 * z[0], z[0] ** 2 + z[1] ** 2)];
      },
      // 늘리지 않는다: 공개한 판이 «합이 양수» 넷이라 음수 갈래만 더할 수 있는데, 정수 조건을 다 맞추는 음수 갈래의
      // 방정식은 열쇠가 공개한 문항이나 앞 유형과 겹친다(0/1).
      count: 0,
    }),
    "two-squares-from-one-wire": more<[number, number]>({
      domain:
        "두 길이의 평균 p는 2~9, 근호 안의 수 v는 2~40(제곱수가 아니고 p²보다 작음)",
      when: "두 길이 p±√v가 모두 양수이다.",
      branch: "두 길이의 차가 큼 / 작음",
      load: "넓이의 합 200 이하",
      each: () =>
        spread(
          grid(span(2, 9), span(2, 40)).filter(
            ([p, v]) => squareFree(v) && v < p * p,
          ),
          "two-squares-from-one-wire",
        ),
      test: (p, v) => 2 * p * p + 2 * v > 200 && "값이 큼",
      same: (p, v) => [rootsKey(1, -2 * p, p * p - v)],
      // 검토(HC10210 후반 6): «제곱의 합을 합의 제곱과 같다고»는 곱이 사라져 모순이 된다.
      // 재검토(HC10210q 3): «철사의 길이를 두 길이의 합으로»는 판별식이 음수라 끝까지 가지 못한다. 도막의 길이를
      // 구하고 4로 나누지 않은 잘못은 두 양수에 이르러 정답과 다른 끝이 된다.
      patch: (item: HighCase) =>
        remark(
          remark(
            item,
            markAt(item, 1),
            3,
            "곱셈 공식의 $2\\alpha\\beta$를 $4\\alpha\\beta$로 썼다.",
          ),
          markAt(item, 0),
          3,
          "두 도막의 길이를 구하고 $4$로 나누지 않은 채 한 변의 길이로 답했다.",
        ),
      // 답은 두 길이 p±√v. 도막의 길이 → 4(p±√v), 4αβ → 곱 (p²-v)/2, 합의 부호 → 두 길이가 -p±√v.
      audit: (p, v) => {
        const item = x10Base("two-squares-from-one-wire", p, v);
        const [e1, e2, e3] = errs(item);
        const r = Math.sqrt(v);
        const N = 2 * p * p + 2 * v;
        const lengths = (s: number, t: number) => {
          const D = s * s - 4 * t;
          return D < 0
            ? [-1]
            : [(s - Math.sqrt(D)) / 2, (s + Math.sqrt(D)) / 2];
        };
        return slips(item, [p - r, p + r], {
          [e1]: [4 * (p - r), 4 * (p + r)],
          [e2]: lengths(2 * p, (4 * p * p - N) / 4),
          [e3]: [-p - r, -p + r],
        });
      },
      count: 5,
    }),
    /* ── 심화상 ── */
    "quadratic-taking-reciprocal-values": more<
      [number, number, number, number, number]
    >({
      domain:
        "방정식 x²+bx+c(b는 ±1~9, c는 ±1), P(x)의 이차항의 계수 k는 ±1~3, 넣는 수 t는 ±1~3",
      when: "두 근이 서로 다르다(b²≠4c). xP(x)-1을 x=0에서 보면 -1=cm이므로 c는 ±1이다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(9), [1, -1], nonzero(3), nonzero(3), [0]).filter(
            ([b, c]) => b * b !== 4 * c,
          ),
          "quadratic-taking-reciprocal-values",
        ),
      test: (b, c, k, t) => {
        const w = recvAt(b, c, k, -c, t);
        return (w === 0 && "답이 0") || (Math.abs(w) > 60 && "값이 큼");
      },
      // 같은 방정식이면 k만 다른 문항도 같은 판단이다.
      same: (b, c) => [rootsKey(1, b, c)],
      patch: (
        item: HighCase,
        b: number,
        c: number,
        k: number,
        t: number,
        less: number,
      ) => {
        const w = recvAt(b, c, k, -c, t);
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [t * w, recvText(RECV.times, t)],
              [recvAt(b, c, 1, -c, t), RECV.noK],
              [recvAt(b, c, k, c, t), RECV.minus],
              [recvAt(-b, c, k, -c, t), RECV.flipF],
            ]),
          },
          [b, c, k, t, less],
        );
      },
      audit: (b, c, k, t, less) => {
        // P(x)=kx²+ux+e를 두 조건 P(α)=1/α, P(β)=1/β에서 다시 푼다.
        const solve = (z: readonly [C, C], lead: number, rhs: (x: C) => C) => {
          const [p, q] = z;
          const top = csub(
            csub(rhs(p), rhs(q)),
            cmul(cr(lead), csub(cmul(p, p), cmul(q, q))),
          );
          const u = cdiv(top, csub(p, q));
          const e = csub(csub(rhs(p), cmul(cr(lead), cmul(p, p))), cmul(u, p));
          return real(cadd(cadd(cr(lead * t * t), cmul(u, cr(t))), e));
        };
        const inv = (x: C) => cdiv(cr(1), x);
        const z = rootsOf(1, b, c);
        const w = solve(z, k, inv);
        return mismatch(
          x10Base("quadratic-taking-reciprocal-values", b, c, k, t, less),
          {
            [recvText(RECV.times, t)]: t * w,
            [RECV.noK]: solve(z, 1, inv),
            // 1 = cm 으로 보면 xP(x)+1 이 나누어떨어지는 것과 같다: P(α) = -1/α.
            [RECV.minus]: solve(z, k, (x) => cdiv(cr(-1), x)),
            [RECV.flipF]: solve(rootsOf(1, -b, c), k, inv),
          },
        );
      },
      // 상수항이 ±1인 방정식은 b가 ±1~9인 열여덟뿐이고 새 구조와 앞 유형이 먼저 쓴다(--probe 1/3).
      count: 1,
    }),
    "count-surd-roots-with-product": more<[number, number]>({
      domain: "-",
      when: "늘리지 않는다(머리말).",
      branch: "두 근의 곱이 양수 / 음수",
      load: "-",
      each: () => [],
      same: (T) => [`surd-count:${T}`],
      count: 0,
    }),
    "sum-and-product-unknown-together": more<[number, number]>({
      domain: "x+y=u, xy=v(u, v는 ±1~9, 서로 다름)",
      when: "u²>4v(실수), v²<4u(바꾼 짝은 실수가 아님). 실수 조건을 빼면 답이 u²-2v와 v²-2u 둘이 되도록 u+v≠-2.",
      branch: "두 실수의 곱이 양수 / 음수",
      load: "발문의 두 수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(9), nonzero(9)).filter(([u, v]) => u !== v),
          "sum-and-product-unknown-together",
        ),
      test: (u, v) => {
        const [A, B] = [u + v, u * v];
        const w = u * u - 2 * v;
        return (
          (u * u <= 4 * v && "실수 아님") ||
          (v * v >= 4 * u && "바꾼 짝도 실수") ||
          (u + v === -2 && "조건을 빼도 답이 하나") ||
          ([A, B].includes(w) && "발문의 수가 답") ||
          ((Math.abs(A) > 60 || Math.abs(B) > 60) && "값이 큼")
        );
      },
      same: (u, v) => [keyST(u, v), keyST(u + v, u * v)],
      // 늘리지 않는다: 두 방정식(x, y의 것과 합 · 곱의 것)의 열쇠를 모두 막아 앞 유형 · 새 구조와 겹치는 조건이
      // 많고, 남는 하나는 «곱이 양수» 갈래인데 공개한 판이 이미 그 갈래로 절반을 채웠다(공용 시험 4/3).
      count: 0,
    }),
    "rational-quadratic-from-one-surd-value": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "넣는 수 p+√q(p는 ±1~3, q는 2, 3, 5, 6, 7), 값의 무리수 부분의 계수 w는 ±1~3, 유리수 부분 u는 ±1~5, 이차항의 계수 k는 ±1~3, 묻는 수 t는 ±1~3",
      when: "같은 f를 다른 수에서 묻는 문항은 같은 문항이다(열쇠에 t가 없다).",
      branch: "이차항의 계수가 양수 / 음수",
      load: "f(0), f(t)의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            nonzero(3),
            [2, 3, 5, 6, 7],
            nonzero(3),
            nonzero(5),
            nonzero(3),
            nonzero(3),
          ),
          "rational-quadratic-from-one-surd-value",
        ),
      test: (p, q, w, u, k, t) => {
        const T = p * p - q;
        const N = k * T + u - w * p;
        const f = (x: number) =>
          k * (x * x - 2 * p * x + T) + w * x + u - w * p;
        const v = f(t);
        return (
          ((Math.abs(N) > 60 || Math.abs(v) > 60) && "값이 큼") ||
          (N === 0 && "f(0)이 0") ||
          (u - w * p === 0 && "일차식의 상수항이 0") ||
          // 묻는 수를 하나 옮기거나 부호를 바꿔도 같은 값이면(축에 대해 맞선 두 수) 묻는 수를 안 읽고도 답이 맞는다.
          ([t + 1, t - 1, -t].some((x) => f(x) === v) &&
            "묻는 수를 바꿔도 같은 값")
        );
      },
      same: (p, q, w, u, k) => [`rq:${p},${q},${w},${u},${k}`],
      count: 5,
    }),
    "equation-unchanged-by-squaring-roots": more<[number]>({
      domain: "더한 수 q는 ±1~9",
      when: "두 방정식 x²-x+q=0, x²+x+q+1=0의 두 근이 서로 다르다(판별식 1-4q, -3-4q는 정수 q에서 0이 아니다).",
      branch: "더한 수가 양수 / 음수",
      load: "q의 절댓값 9 이하",
      each: () =>
        spread(
          nonzero(9).map((q) => [q] as [number]),
          "equation-unchanged-by-squaring-roots",
        ),
      same: (q) => [`unchanged:${q}`],
      // 검토(HC10210 후반 1 · 4 · 5): 기준 2의 «한 등식을 다른 등식에 대입»은 사차방정식이 되어 뒤 차시 도구다 —
      // 이 차시 안의 풀이로 바꾼다. 오류 둘은 끝까지 따라 하면 정답과 다른 방정식이 나오는 것으로.
      patch: (item: HighCase) => {
        const [i2, i3] = [markAt(item, 1), markAt(item, 2)];
        let next = remark(
          item,
          i2,
          2,
          "$\\alpha^2-\\beta^2=\\beta-\\alpha$를 $(\\alpha-\\beta)(\\alpha+\\beta+1)=0$으로 고친 뒤 $\\alpha-\\beta\\ne 0$에서 합을 구해도 된다.",
        );
        next = remark(
          next,
          i2,
          3,
          "양변을 나눌 때 부호를 빠뜨려 $\\alpha+\\beta=1$로 썼다.",
        );
        return remark(
          next,
          i3,
          3,
          "두 식을 더할 때 상수를 한 번만 더하거나 뺐다.",
        );
      },
      // 답은 x²+Bx+C=0 둘. 한 경우만 → 첫째만, α+β=1 → αβ=q라 첫째와 같은 식 하나, 상수를 한 번만 → αβ=(q+2)/2.
      audit: (q) => {
        const item = x10Base("equation-unchanged-by-squaring-roots", q);
        const [e1, e2, e3] = errs(item);
        const code = (B: number, C: number) => B * 1000 + C;
        return slips(item, [code(-1, q), code(1, q + 1)], {
          [e1]: [code(-1, q)],
          [e2]: [code(-1, q)],
          [e3]: [code(-1, q), code(1, (q + 2) / 2)],
        });
      },
      count: 5,
    }),
    "range-of-third-real-number": more<[number, number]>({
      domain: "가운데 값 h는 ±1~5, 반지름 r은 2, 4, 6, 8",
      when: "세 수를 같은 배로 늘인 것(h:r이 같음), 부호를 바꾼 것(h와 -h)은 같은 문항이다.",
      branch: "세 수의 합이 양수 / 음수",
      load: "|h|+r은 12 이하",
      each: () =>
        spread(grid(nonzero(5), [2, 4, 6, 8]), "range-of-third-real-number"),
      test: (h, r) => Math.abs(h) + r > 12 && "값이 큼",
      same: (h, r) => {
        const g = gcd(Math.abs(h), r);
        return [`third:${Math.abs(h) / g},${r / g}`];
      },
      // 늘리지 않는다(검토 HC10210 후반 «겹침»): 최댓값과 최솟값이 정수가 되게 하면 세 수에 같은 수를 더하거나 같은
      // 배로 늘인 것만 남아 공개한 문항과 한 문항이 된다. 2026-12-24 결정 «겹치는 문항은 채우지 말고 뺀다».
      count: 0,
    }),
  }),
  same: {
    "claims-on-conjugate-roots": ((form: number) => [
      `claims:${form}`,
    ]) as never,
  },
  extra: x10Extra,
};

/** quadratic-taking-reciprocal-values: xP(x)-1=(x²+bx+c)(kx+m)일 때 P(t) */
function recvAt(b: number, c: number, k: number, m: number, t: number): number {
  return k * t * t + (k * b + m) * t + (k * c + m * b);
}
/** root-from-fractional-part: kr=h인 자연수의 짝 (k, r) */
function fracPairs(h: number): [number, number][] {
  return span(1, h)
    .filter((k) => h % k === 0)
    .map((k) => [k, h / k]);
}
const fracSum = (pairs: readonly (readonly [number, number])[]) =>
  pairs.reduce((s, [k, r]) => s + k * k + r, 0);
/**
 * 검토(HC10210 후반 10): k²+r이 제곱수인 짝(r=2k+1이면 (k+1)², r=4k+4이면 (k+2)² …)은 발문이 이미 뺀 수다 — 그 수까지
 * 더한 값이면 그렇게 적고, 재검토(HC10210q 4)대로 그 수를 적는다.
 */
function fracNoFit(h: number): string {
  const sq = fracPairs(h)
    .map(([k, r]) => k * k + r)
    .filter((n) => square(n));
  return sq.length
    ? `나머지의 조건을 쓰지 않고, 제곱수인 ${sq.map((n) => `$${n}$`).join(", ")}도 빼지 않았다.`
    : FRAC.noFit;
}

/** 공개한 유형의 풀이 함수에 늘린 판의 손질까지 한 문항(`audit`이 쓴다 — 보기로 나가는 오답을 그대로 견준다) */
function x10Base(key: string, ...args: unknown[]): HighCase {
  const s = [...basics, ...advanced].find((v) => v.key === key);
  if (!s) throw Error(key);
  return (widen(s, x10.more[key]).make as (...a: unknown[]) => HighCase)(
    ...args,
  );
}
void remark;
