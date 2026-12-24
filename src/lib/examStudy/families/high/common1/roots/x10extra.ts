/**
 * HC10210 이차방정식의 식 구하기 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 판단이 다른 구조만 둔다. 차시 전체 «같은 수» 열쇠는 `x10.ts`와 같다(문항이 실제로 다루는 이차방정식의
 * 두 근을 배수 · 부호를 지워 견준다 — `rootsKey`). 늘린 객관식의 오답은 모두 실제 잘못이고, 설명대로 다시 계산한 값과
 * 보기를 견준다(`audit`).
 */
import {
  E,
  eq,
  int,
  minus,
  n,
  need,
  plus,
  put,
  res,
  times,
  type Sum,
} from "../../check";
import { sgn, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec } from "../../spec";
import { mul, quadRoots } from "../equations/check";
import { grid, nonzero, span, spread } from "../grid";
import { equation, sumProduct, through } from "./check";
import { PRE, PROD, SUM, head, paren, tri, vieta } from "./kit";
import {
  aimQ,
  cadd,
  cmul,
  distinctQ,
  keyST,
  mismatch,
  primitive,
  q,
  real,
  rootsKey,
  rootsOf,
  slips,
  wq,
  type C,
} from "./xhkit";

const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
/** 객관식: 정답 자리에 놓을 수 있으면 놓은 문항, 아니면 null */
const placed = (item: HighCase, args: readonly unknown[]) => aimQ(item, args);
const both = (f: Sum) => {
  const [s, p] = sumProduct(f);
  return [eq(SUM, s), eq(PROD, p)];
};
const S_ = (z: readonly [C, C]) => real(cadd(z[0], z[1]));
const T_ = (z: readonly [C, C]) => real(cmul(z[0], z[1]));
/** 정수 두 근으로 세운 x²의 계수가 1인 이차방정식의 글(검산은 `equation`으로 세워 항의 차례와 관계없이 견준다) */
const eqOf = (r: number, s: number) => `$${tri(1, -(r + s), r * s)}=0$`;
const squareFree = (v: number) =>
  v > 1 && span(2, 7).every((d) => v % (d * d) !== 0);
const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));

/* ── 기본 · 객관식: 두 근의 합과 곱을 근으로 하는 이차방정식 ─────────────── */

const SP = {
  vieta: "처음 방정식의 두 근의 합을 일차항의 계수 그대로 썼다.",
  newSign: "새 이차방정식의 일차항의 계수를 새 두 근의 합 그대로 썼다.",
  onlyP: "$p+q$ 대신 $p$만 답했다.",
  onlyQ: "$p+q$ 대신 $q$만 답했다.",
  oldT: "새 두 근의 곱 대신 처음 두 근의 곱 $\\alpha\\beta$를 상수항으로 썼다.",
};
function spItem(b: number, c: number): HighCase {
  const [S, T] = [-b, c];
  const [p, qq] = [-(S + T), S * T];
  const ans = p + qq;
  return {
    branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
    slots: [tri(1, b, c)],
    answer: `$${ans}$`,
    steps: [
      vieta(1, b, c),
      `새 두 근의 합은 $(\\alpha+\\beta)+\\alpha\\beta=${S}+${paren(String(T))}=${S + T}$이고, 새 두 근의 곱은 $(\\alpha+\\beta)\\times \\alpha\\beta=${S}\\times ${paren(String(T))}=${S * T}$이다.`,
      `새 이차방정식은 $${tri(1, p, qq)}=0$이므로 $p=${p}$, $q=${qq}$이고, $p+q=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(-(b + c) + b * c), SP.vieta],
      [String(S + T + qq), SP.newSign],
      [String(p), SP.onlyP],
      [String(qq), SP.onlyQ],
      [String(p + T), SP.oldT],
    ]),
  };
}
const sumProductRoots = spec({
  key: "sum-and-product-as-new-roots",
  format: "객관식",
  difficulty: "기본",
  title: "두 근의 합과 곱을 근으로 하는 이차방정식",
  ability: "calculation",
  plan: "처음 방정식의 두 근의 합과 곱을 구한 뒤 그 두 수의 합과 곱으로 새 방정식의 계수를 정한다.",
  why: "근과 계수의 관계를 처음 방정식과 새 방정식에 차례로 두 번 쓴다.",
  concepts: [1],
  pre: [PRE.sumProduct, PRE.fromRoots],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\alpha+\\beta$, $\\alpha\\beta$를 근으로 하는 이차방정식이 $x^2+px+q=0$이다. 두 상수 $p$, $q$에 대하여 $p+q$의 값은?`,
  args: [],
  more: {
    domain: "방정식 x²+bx+c(b, c는 ±1~9)",
    when: "새 두 근의 합과 답이 0이 아니다. 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 60 이하",
    each: () =>
      spread(grid(nonzero(9), nonzero(9)), "sum-and-product-as-new-roots"),
    test: (b, c) => {
      const [S, T] = [-b, c];
      const ans = -(S + T) + S * T;
      return (
        (b * b === 4 * c && "중근") ||
        (S + T === 0 && "새 합이 0") ||
        (ans === 0 && "답이 0") ||
        (Math.abs(ans) > 60 && "값이 큼") ||
        (!placed(spItem(b, c), [b, c]) && "보기를 놓을 수 없음")
      );
    },
    same: (b, c) => [rootsKey(1, b, c)],
    audit: (b, c) => {
      const z = rootsOf(1, b, c);
      const [S, T] = [S_(z), T_(z)];
      return mismatch(placed(spItem(b, c), [b, c])!, {
        [SP.vieta]: -(-S + T) + -S * T,
        [SP.newSign]: S + T + S * T,
        [SP.onlyP]: -(S + T),
        [SP.onlyQ]: S * T,
        [SP.oldT]: -(S + T) + T,
      });
    },
    count: 4,
  },
  make: (b: number, c: number) => placed(spItem(b, c), [b, c]) ?? spItem(b, c),
  check([s]) {
    const f = E(s);
    const [S, T] = sumProduct(f);
    const [u, v] = sumProduct(through(S, T));
    const p = minus(n(0), u);
    return res(plus(p, v), both(f), [eq("p", p), eq("q", v)]);
  },
});

/* ── 기본 · 단답형: 두 근의 합과 차로 구하는 상수항 ─────────────────────── */

const sqText = (m: number) =>
  isSquare(m) ? `${Math.sqrt(m)}` : `\\sqrt{${m}}`;
const sumDifference = spec({
  key: "constant-from-sum-and-difference",
  format: "단답형",
  difficulty: "기본",
  title: "두 근의 합과 차로 구하는 상수항",
  ability: "understanding",
  plan: "두 근의 차의 제곱을 두 근의 합과 곱으로 나타내어 곱을 구한다.",
  why: "두 근의 차의 제곱이 두 근의 합의 제곱에서 곱의 네 배를 뺀 값임을 한 번 쓴다.",
  concepts: [1, 2],
  pre: [PRE.sumProduct, PRE.symmetric],
  prompt:
    "두 근의 합이 $@$이고 두 근의 차가 $@$인 이차방정식이 $x^2+ax+b=0$일 때, 두 상수 $a$, $b$에 대하여 $b$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "두 근의 합 S는 ±1~12, 두 근의 차의 제곱 m은 1~60(제곱수이거나 제곱인수가 없는 수)",
    when: "b=(S²-m)/4가 0이 아닌 정수이고, 발문의 수(S, 차)와 다르다.",
    branch: "두 근의 부호가 같음 / 다름",
    load: "b의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(12), span(1, 60)).filter(
          ([, m]) => isSquare(m) || squareFree(m),
        ),
        "constant-from-sum-and-difference",
      ),
    test: (S, m) => {
      const T = (S * S - m) / 4;
      return (
        (!Number.isInteger(T) && "정수 아님") ||
        (T === 0 && "b=0") ||
        (Math.abs(T) > 40 && "값이 큼") ||
        ((T === S || T === Math.sqrt(m)) && "발문의 수가 답")
      );
    },
    same: (S, m) => [keyST(S, (S * S - m) / 4)],
    count: 4,
  },
  make(S: number, m: number) {
    const T = (S * S - m) / 4;
    return {
      branch: T > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
      slots: [S, sqText(m)],
      answer: `$${T}$`,
      steps: [
        `두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=${S}$, $\\alpha\\beta=b$이다.`,
        `$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이고, 두 근의 차가 $${sqText(m)}$이므로 $(\\alpha-\\beta)^2=${m}$이다.`,
        `따라서 $${m}=${wrap(S)}^2-4b$에서 $4b=${S * S - m}$이므로 $b=${T}$이다.`,
      ],
    };
  },
  check([s, d]) {
    const S = int(E(String(s)));
    const m = int(mul(E(String(d)), E(String(d))));
    const T = (S * S - m) / 4;
    need(Number.isInteger(T), "b가 정수가 아님");
    // 두 근을 실제로 구해 차의 제곱을 견준다.
    const [z, w] = quadRoots(E(`x^2-(${S})x+(${T})`));
    const gap = minus(z, w);
    need(int(mul(gap, gap)) === m, "두 근의 차가 맞지 않음");
    return res(T, [eq("b", T)]);
  },
});

/* ── 기본 · 서술형: 두 근에 이차항의 계수를 곱한 수를 근으로 하는 이차방정식 ── */

const scaledRoots = spec({
  key: "roots-times-leading-coefficient",
  format: "서술형",
  difficulty: "기본",
  title: "두 근에 같은 수를 곱한 수를 근으로 하는 이차방정식",
  ability: "understanding",
  plan: "처음 두 근의 합과 곱을 구하고, 곱한 수를 반영하여 새 두 근의 합과 곱을 정한다.",
  why: "합에는 곱한 수가 한 번, 곱에는 두 번 들어간다는 것을 구별해야 한다.",
  concepts: [1],
  pre: [PRE.sumProduct, PRE.fromRoots],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $@\\alpha$, $@\\beta$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "ax²+bx+c(a는 2~4, b, c는 ±1~9, 세 계수의 최대공약수 1)",
    when: "b, c 가운데 하나는 a의 배수가 아니다(처음 두 근의 합이나 곱이 분수라 곱한 수가 계수를 정수로 만든다).",
    branch: "두 근의 곱이 양수 / 음수",
    load: "새 상수항 ac의 절댓값 40 이하",
    each: () =>
      spread(
        grid(span(2, 4), nonzero(9), nonzero(9)).filter(([a, b, c]) =>
          primitive(a, b, c),
        ),
        "roots-times-leading-coefficient",
      ),
    test: (a, b, c) =>
      (b % a === 0 && c % a === 0 && "합과 곱이 정수") ||
      (Math.abs(a * c) > 40 && "값이 큼"),
    same: (a, b, c) => [rootsKey(a, b, c)],
    // 오류마다 끝까지 따라 한 방정식 x²+Ux+V의 (U, V). 합의 부호 → (b, ac), 합에 a를 곱하지 않음 → (b/a, ac),
    // 곱에 a를 한 번만 → (b, c).
    audit: (a, b, c) => {
      const item = scaledItem(a, b, c);
      const [e1, e2, e3] = (
        item.steps.filter(
          (l) => typeof l !== "string",
        ) as readonly (readonly string[])[]
      ).map((l) => l[3]);
      const code = (U: number, V: number) => [U, 1000 + V];
      return slips(item, code(b, a * c), {
        [e1]: code(-b, a * c),
        [e2]: code(b / a, a * c),
        [e3]: code(b, c),
      });
    },
    count: 4,
  },
  make: (a: number, b: number, c: number) => scaledItem(a, b, c),
  check([s, k1, k2]) {
    const f = E(s);
    const [z, w] = quadRoots(f);
    const g = through(times(E(String(k1)), z), times(E(String(k2)), w));
    const [u, v] = sumProduct(g);
    return res(equation(g), both(f), [u], [v]);
  },
});
function scaledItem(a: number, b: number, c: number): HighCase {
  const answer = `$${tri(1, b, a * c)}=0$`;
  // 검토(HC10210 전반 2): x=t/a를 넣는 풀이도 기준마다 이어지게 허용한다.
  const put = `처음 방정식에 $x=\\dfrac{t}{${a}}$를 넣고 양변에 $${a}$를 곱하여`;
  return {
    branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
    slots: [tri(a, b, c), a, a],
    answer,
    steps: [
      [
        vieta(a, b, c),
        "처음 두 근의 합과 곱 가운데 하나만 바르게 구했다.",
        `근의 공식으로 두 근을 직접 구하거나, 새 근을 $t$라 하면 $x=\\dfrac{t}{${a}}$가 처음 방정식의 근임을 써도 된다.`,
        "두 근의 합의 부호를 바꾸지 않았다.",
      ],
      [
        `새 두 근의 합은 $${a}\\alpha+${a}\\beta=${a}(\\alpha+\\beta)=${-b}$이다.`,
        "새 두 근의 합을 처음 두 근의 합으로 나타냈으나 값을 잘못 계산했다.",
        `구한 두 근에 각각 $${a}$를 곱하여 더하거나, ${put} 정리한 식의 일차항의 계수로 구해도 된다.`,
        `새 두 근의 합에 $${a}$를 곱하지 않았다.`,
      ],
      [
        `새 두 근의 곱은 $${a}\\alpha\\times ${a}\\beta=${a * a}\\alpha\\beta=${a * c}$이다.`,
        "새 두 근의 곱을 처음 두 근의 곱으로 나타냈으나 값을 잘못 계산했다.",
        `구한 두 근에 각각 $${a}$를 곱하여 곱하거나, ${put} 정리한 식의 상수항으로 구해도 된다.`,
        `새 두 근의 곱에 $${a}$를 한 번만 곱했다.`,
      ],
      `따라서 구하는 이차방정식은 ${answer}이다.`,
      `확인하면 처음 방정식에 $x=\\dfrac{t}{${a}}$를 넣고 양변에 $${a}$를 곱하여 정리한 식 $${tri(1, b, a * c, "t")}=0$과 같다.`,
    ],
  };
}

/* ── 응용 · 객관식: 두 근의 합과 한 함숫값으로 구하는 두 근의 곱 ─────────── */

const PV = {
  sumSign: "$f(x)$의 일차항의 계수를 두 근의 합 그대로 썼다.",
  noSq: "$f(@)$를 계산할 때 이차항을 빠뜨렸다.",
  kRoot:
    "$@$를 한 근으로 보고 다른 근을 두 근의 합에서 $@$를 뺀 수로 보아 곱했다.",
  constSign: "$f(x)$의 상수항을 두 근의 곱의 부호를 바꾼 수로 썼다.",
};
const pvText = (t: string, k: number) => t.replaceAll("@", String(k));
function pvItem(S: number, k: number, N: number): HighCase {
  const T = N - k * k + S * k;
  return {
    branch: T > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
    slots: [S, k, N],
    answer: `$${T}$`,
    steps: [
      `두 근의 곱을 $t$라 하면 근과 계수의 관계에서 $f(x)=${tri(1, -S, 0)}+t$이다.`,
      `$f(${k})=${N}$이므로 $${k * k}${sgn(-S * k)}+t=${N}$이다.`,
      `따라서 $t=${T}$이고, 두 근의 곱은 $${T}$이다.`,
    ],
    wrong: distinctQ(`$${T}$`, [
      [String(N - k * k - S * k), PV.sumSign],
      [String(N + S * k), pvText(PV.noSq, k)],
      [String(k * (S - k)), pvText(PV.kRoot, k)],
      [String(-T), PV.constSign],
    ]),
  };
}
const productFromValue = spec({
  key: "product-from-sum-and-value",
  format: "객관식",
  difficulty: "응용",
  title: "두 근의 합과 한 함숫값으로 구하는 두 근의 곱",
  ability: "understanding",
  plan: "두 근의 합으로 이차식의 일차항까지 정하고, 함숫값 조건으로 상수항을 구한다.",
  why: "근과 계수의 관계로 이차식의 꼴을 먼저 세워야 함숫값 조건을 쓸 수 있다.",
  concepts: [1, 4],
  pre: [PRE.sumProduct, PRE.linear],
  prompt:
    "$x^2$의 계수가 $1$인 이차식 $f(x)$에 대하여 이차방정식 $f(x)=0$의 두 근의 합이 $@$이고 $f(@)=@$일 때, 두 근의 곱은?",
  args: [],
  more: {
    domain: "두 근의 합 S는 ±1~9, 넣는 수 k는 ±1~5, 함숫값 N은 ±1~20",
    when: "두 근의 곱이 0이 아니고 발문의 수와 다르다. 실제 잘못으로 센 오답이 넷이다.",
    branch: "두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(9), nonzero(5), nonzero(20)),
        "product-from-sum-and-value",
      ),
    test: (S, k, N) => {
      const T = N - k * k + S * k;
      return (
        (T === 0 && "곱이 0") ||
        ([S, k, N].includes(T) && "발문의 수가 답") ||
        (Math.abs(T) > 40 && "값이 큼") ||
        (!placed(pvItem(S, k, N), [S, k, N]) && "보기를 놓을 수 없음")
      );
    },
    same: (S, k, N) => [keyST(S, N - k * k + S * k)],
    audit: (S, k, N) => {
      // 이차식을 문자 t 하나로 두고, 설명대로 바꾼 식에 k를 넣어 t를 다시 푼다.
      const solve = (at: (t: number) => number) => {
        const [v0, v1] = [at(0), at(1)];
        return (N - v0) / (v1 - v0);
      };
      const T = solve((t) => k * k - S * k + t);
      return mismatch(placed(pvItem(S, k, N), [S, k, N])!, {
        [PV.sumSign]: solve((t) => k * k + S * k + t),
        [pvText(PV.noSq, k)]: solve((t) => -S * k + t),
        [pvText(PV.kRoot, k)]: k * (S - k),
        [PV.constSign]: -T,
      });
    },
    count: 4,
  },
  make: (S: number, k: number, N: number) =>
    placed(pvItem(S, k, N), [S, k, N]) ?? pvItem(S, k, N),
  check([s, k0, N0]) {
    const [S, k, N] = [
      int(E(String(s))),
      int(E(String(k0))),
      int(E(String(N0))),
    ];
    const t = N - int(put(E(`x^2-(${S})x`), "x", k));
    const [z, w] = quadRoots(E(`x^2-(${S})x+(${t})`));
    need(int(plus(z, w)) === S);
    return res(mul(z, w), [eq("t", t)]);
  },
});

/* ── 심화하 · 객관식: 계수를 하나씩 잘못 본 두 사람 ────────────────────── */

const MR = {
  swap: "갑이 얻은 두 근의 합과 을이 얻은 두 근의 곱이 바르다고 보았다.",
  sign: "바른 두 근의 합을 일차항의 계수 그대로 썼다.",
  gap: "갑이 얻은 두 근으로 세운 방정식의 $a+b$를 답했다.",
  eul: "을이 얻은 두 근으로 세운 방정식의 $a+b$를 답했다.",
  cSign: "바른 두 근의 곱의 부호를 바꾸어 상수항으로 썼다.",
};
function mrItem(p1: number, p2: number, q1: number, q2: number): HighCase {
  const [b, a] = [p1 * p2, -(q1 + q2)];
  const ans = a + b;
  return {
    branch: b > 0 ? "바른 두 근의 곱이 양수" : "바른 두 근의 곱이 음수",
    slots: [p1, p2, q1, q2],
    answer: `$${ans}$`,
    steps: [
      `갑은 $a$만 잘못 보았으므로 갑이 푼 방정식의 상수항은 바른 $b$이고, 두 근의 곱에서 $b=${p1}\\times ${wrap(p2)}=${b}$이다.`,
      `을은 $b$만 잘못 보았으므로 을이 푼 방정식의 일차항의 계수는 바른 $a$이고, 두 근의 합에서 $a=-(${q1}+${wrap(q2)})=${a}$이다.`,
      `따라서 $a+b=${a}+${wrap(b)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(-(p1 + p2) + q1 * q2), MR.swap],
      [String(-a + b), MR.sign],
      [String(-(p1 + p2) + p1 * p2), MR.gap],
      [String(-(q1 + q2) + q1 * q2), MR.eul],
      [String(a - b), MR.cSign],
    ]),
  };
}
const misread = spec({
  key: "coefficients-from-two-misreadings",
  format: "객관식",
  difficulty: "심화하",
  title: "계수를 하나씩 잘못 본 두 풀이에서 찾는 바른 계수",
  ability: "reasoning",
  plan: "누가 어느 계수를 바르게 보았는지 가려, 바른 계수가 정하는 값(합 또는 곱)만 골라 쓴다.",
  why: "두 풀이에서 각각 믿을 수 있는 값이 무엇인지 해석해야 한다.",
  concepts: [1],
  pre: [PRE.sumProduct],
  prompt:
    "이차방정식 $x^2+ax+b=0$을 푸는데 갑은 $a$만 잘못 보고 풀어 두 근 $@$, $@$를 얻었고, 을은 $b$만 잘못 보고 풀어 두 근 $@$, $@$를 얻었다. 두 상수 $a$, $b$에 대하여 $a+b$의 값은?",
  args: [],
  more: {
    domain:
      "바른 두 근 r<s(±1~7), 갑의 두 근(곱이 rs), 을의 두 근(합이 r+s), 모두 ±1~9",
    when: "갑의 두 근의 합과 을의 두 근의 곱은 바른 값과 다르다(잘못 보았다는 조건이 뜻을 가진다). 같은 바른 방정식은 한 번만 쓴다.",
    branch: "바른 두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(7), nonzero(7), nonzero(9), nonzero(9)).filter(
          ([r, s, p1]) => r < s && (r * s) % p1 === 0,
        ),
        "coefficients-from-two-misreadings",
      ),
    test: (r, s, p1, q1) => {
      const [p2, q2] = [(r * s) / p1, r + s - q1];
      const ok = [p2, q2].every((v) => v !== 0 && Math.abs(v) <= 9);
      if (!ok) return "근이 범위 밖";
      const ans = -(r + s) + r * s;
      return (
        (p1 > p2 && "갑의 근의 순서") ||
        (q1 >= q2 && "을의 근의 순서") ||
        (p1 + p2 === r + s && "갑이 잘못 보지 않음") ||
        (q1 * q2 === r * s && "을이 잘못 보지 않음") ||
        (ans === 0 && "답이 0") ||
        ([p1, p2, q1, q2].includes(ans) && "발문의 수가 답") ||
        (!placed(mrItem(p1, p2, q1, q2), [r, s, p1, q1]) &&
          "보기를 놓을 수 없음")
      );
    },
    // 바른 방정식은 발문에 나오지 않고 두 풀이에서 다시 세우는 것이어서, 차시 전체 열쇠 대신 이 유형 안에서만 방정식마다
    // 한 문항으로 막는다(같은 방정식을 다른 두 풀이로 감싼 문항은 같은 문항이다).
    same: (r, s) => [`misread:${rootsKey(1, -(r + s), r * s)}`],
    audit: (r, s, p1, q1) => {
      const [p2, q2] = [(r * s) / p1, r + s - q1];
      // 바른 방정식의 두 근을 실제로 구해 견준다.
      const z = rootsOf(1, -(q1 + q2), p1 * p2);
      const [S, T] = [S_(z), T_(z)];
      return mismatch(placed(mrItem(p1, p2, q1, q2), [r, s, p1, q1])!, {
        [MR.swap]: -(p1 + p2) + q1 * q2,
        [MR.sign]: S + T,
        [MR.gap]: -(p1 + p2) + p1 * p2,
        [MR.eul]: -(q1 + q2) + q1 * q2,
        [MR.cSign]: -S - T,
      });
    },
    count: 4,
  },
  make: (r: number, s: number, p1: number, q1: number) => {
    const [p2, q2] = [(r * s) / p1, r + s - q1];
    const item = mrItem(p1, p2, q1, q2);
    return placed(item, [r, s, p1, q1]) ?? item;
  },
  check([p1, p2, q1, q2]) {
    const b = int(times(E(String(p1)), E(String(p2))));
    const a = -int(plus(E(String(q1)), E(String(q2))));
    return res(a + b, [eq("b", b)], [eq("a", a)]);
  },
});

/* ── 심화하 · 서술형: 두 근의 비와 차로 구하는 이차방정식(두 경우) ───────── */

const ratioDifference = spec({
  key: "equation-from-ratio-and-difference",
  format: "서술형",
  difficulty: "심화하",
  title: "두 근의 비와 차로 구하는 이차방정식",
  ability: "reasoning",
  plan: "두 근을 비에 맞게 한 문자로 놓고, 차의 조건에서 그 문자의 부호에 따라 두 경우로 나눈다.",
  why: "차는 절댓값이라 두 근이 모두 음수인 경우도 조건을 만족한다는 것을 놓치기 쉽다.",
  concepts: [1],
  pre: [PRE.fromRoots, PRE.absolute],
  prompt:
    "두 근의 비가 $@:@$이고 두 근의 차가 $@$인 이차방정식 가운데 $x^2$의 계수가 $1$인 것을 모두 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "비 m:l(서로소, 1≤m<l≤9), 한 문자 t는 1~4, 차 d=(l-m)t",
    when: "두 근이 정수이다. t와 -t의 두 경우가 모두 조건에 맞는다(서로 다른 두 방정식).",
    branch: "비의 두 수의 차가 1 / 1보다 큼",
    load: "계수의 절댓값 60 이하",
    each: () =>
      spread(
        grid(span(1, 8), span(2, 9), span(1, 4)).filter(
          ([m, l]) => m < l && gcdOf(m, l) === 1,
        ),
        "equation-from-ratio-and-difference",
      ),
    test: (m, l, t) => (m * l * t * t > 80 || (m + l) * t > 30) && "값이 큼",
    // t를 바꾸면 두 근을 같은 배로 늘인 것이어서 비마다 한 문항이다.
    same: (m, l) => [`ratio-diff:${m}:${l}`, rootsKey(1, -(m + l), m * l)],
    // 답은 두 방정식 x²+Bx+C의 묶음. 오류마다 끝까지 따라 한 묶음이 정답과 다른지 본다.
    audit: (m, l, t) => {
      const item = ratioItem(m, l, t);
      const [e1, e2, e3] = (
        item.steps.filter(
          (x) => typeof x !== "string",
        ) as readonly (readonly string[])[]
      ).map((x) => x[3]);
      const code = (B: number, C: number) => B * 10000 + C;
      const [s, p] = [(m + l) * t, m * l * t * t];
      return slips(item, [code(-s, p), code(s, p)], {
        [e1]: [code(-s, p)],
        [e2]: [code(-p, s), code(s, p)],
        [e3]: [code(-s, p), code(s, -p)],
      });
    },
    count: 4,
  },
  make: (m: number, l: number, t: number) => ratioItem(m, l, t),
  check([m0, l0, d0]) {
    return ratioCheck(m0, l0, d0);
  },
});
function ratioItem(m: number, l: number, t: number): HighCase {
  const d = (l - m) * t;
  const [up, down] = [eqOf(m * t, l * t), eqOf(-m * t, -l * t)];
  return {
    branch: l - m === 1 ? "비의 두 수의 차가 1" : "비의 두 수의 차가 1보다 큼",
    slots: [m, l, d],
    answer: `${up} 또는 ${down}`,
    steps: [
      `두 근의 비가 $${m}:${l}$이므로 두 근을 $${head(m)}t$, $${l}t$로 놓을 수 있다. (단, $t\\ne 0$)`,
      [
        `두 근의 차가 $${d}$이므로 $|${l}t-${head(m)}t|=${d}$, 곧 $${head(l - m)}|t|=${d}$에서 $t=${t}$ 또는 $t=${-t}$이다.`,
        "두 근의 차로 식을 세웠으나 $t$의 값을 하나만 구했다.",
        "큰 근에서 작은 근을 뺀 값이 차이므로, $t$가 양수인 경우와 음수인 경우로 나누어 풀어도 된다.",
        "$t$가 음수일 수 있음을 생각하지 않았다.",
      ],
      [
        `$t=${t}$이면 두 근은 $${m * t}$, $${l * t}$이고, 합이 $${(m + l) * t}$, 곱이 $${m * l * t * t}$이므로 ${up}이다.`,
        "한 경우의 두 근은 바르게 구했으나 이차방정식을 세우지 못했다.",
        `두 근이 양수인 경우를 $(x-${m * t})(x-${l * t})=0$으로 놓고 전개해도 된다.`,
        // 검토(HC10210 후반 2): «합의 부호»는 두 경우에 함께 쓰면 두 방정식이 자리만 바뀌어 답이 그대로다.
        "두 근의 합과 곱의 자리를 바꾸어 썼다.",
      ],
      [
        `$t=${-t}$이면 두 근은 $${-m * t}$, $${-l * t}$이고, 합이 $${-(m + l) * t}$, 곱이 $${m * l * t * t}$이므로 ${down}이다.`,
        "다른 경우의 두 근은 바르게 구했으나 이차방정식을 세우지 못했다.",
        `두 근이 음수인 경우를 $(x+${m * t})(x+${l * t})=0$으로 놓고 전개해도 된다.`,
        "두 근이 음수일 때 두 근의 곱의 부호를 음수로 썼다.",
      ],
      `따라서 구하는 이차방정식은 ${up} 또는 ${down}이다.`,
    ],
  };
}
function ratioCheck(m0: unknown, l0: unknown, d0: unknown) {
  const [m, l, d] = [
    int(E(String(m0))),
    int(E(String(l0))),
    int(E(String(d0))),
  ];
  need(l !== m, "비가 같음");
  const t = d / (l - m);
  need(t > 0, "차가 양수가 아님");
  // 두 근 mt, lt의 차가 d인 t는 ±d/(l-m)이다.
  const [up, down] = [t, -t].map((v) =>
    through(times(n(m), E(`${v}`)), times(n(l), E(`${v}`))),
  );
  const [u1, v1] = sumProduct(up);
  const [u2, v2] = sumProduct(down);
  return res(
    `${equation(up)} 또는 ${equation(down)}`,
    [eq("t", t)],
    [u1, v1],
    [u2, v2],
  );
}
function gcdOf(x: number, y: number): number {
  return y ? gcdOf(y, x % y) : Math.abs(x);
}

/* ── 심화중 · 객관식: 이차항의 계수를 잘못 본 풀이에서도 바뀌지 않는 값 ───── */

const ML = {
  gapT: "갑이 얻은 두 근의 곱을 바른 두 근의 곱으로 보았다.",
  eulT: "을이 얻은 두 근의 곱을 바른 두 근의 곱으로 보았다.",
  gapAll: "갑이 얻은 두 근의 합과 곱을 그대로 바른 값으로 보았다.",
  flip: "두 근의 곱을 구할 때 $m$ 대신 그 역수 $\\dfrac{1}{m}$을 두 근의 합에 곱했다.",
  sign: "갑의 풀이에서 바뀌지 않는 값을 $\\dfrac{c}{b}$로 보아 부호를 바꾸었다.",
};
function mlItem(p1: number, p2: number, q1: number, q2: number): HighCase {
  const S = q1 + q2;
  const R = q(p1 * p2, p1 + p2);
  const T = (S * p1 * p2) / (p1 + p2);
  const ans = S + T;
  return {
    branch: T > 0 ? "바른 두 근의 곱이 양수" : "바른 두 근의 곱이 음수",
    slots: [p1, p2, q1, q2],
    answer: `$${ans}$`,
    steps: [
      `이차방정식 $px^2+bx+c=0$의 두 근의 곱을 두 근의 합으로 나눈 값은 $\\dfrac{c}{p}\\div\\left(-\\dfrac{b}{p}\\right)=-\\dfrac{c}{b}$로 이차항의 계수와 관계없다.`,
      `이 값을 $m$이라 하면, 갑은 $a$만 잘못 보았으므로 갑의 두 근에서도 $m$은 바르고, $m=\\dfrac{${p1}\\times ${wrap(p2)}}{${p1}+${wrap(p2)}}=${R}$이다.`,
      `을은 $c$만 잘못 보았으므로 두 근의 합 $-\\dfrac{b}{a}$는 바르다. 바르게 푼 방정식의 두 근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=${q1}+${wrap(q2)}=${S}$이다.`,
      `따라서 $\\alpha\\beta=m(\\alpha+\\beta)=${paren(R)}\\times ${paren(String(S))}=${T}$이고, 두 근의 합과 곱을 더하면 $${S}+${wrap(T)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(S + p1 * p2), ML.gapT],
      [String(S + q1 * q2), ML.eulT],
      [String(p1 + p2 + p1 * p2), ML.gapAll],
      wq(S * p1 * p2 + S * (p1 + p2), p1 * p2, ML.flip),
      [String(S - T), ML.sign],
    ]),
  };
}
const misreadLead = spec({
  key: "product-when-leading-coefficient-misread",
  format: "객관식",
  difficulty: "심화중",
  title: "이차항의 계수를 잘못 본 풀이에서도 바뀌지 않는 값",
  ability: "reasoning",
  plan: "이차항의 계수를 잘못 보아도 두 근의 곱과 합의 비는 바뀌지 않음을 찾아, 다른 풀이의 합과 묶는다.",
  why: "잘못 본 계수가 합과 곱을 모두 바꾸므로, 바뀌지 않는 조합을 스스로 찾아야 한다.",
  concepts: [1],
  pre: [PRE.sumProduct],
  prompt:
    "이차방정식 $ax^2+bx+c=0$을 푸는데 갑은 $a$만 잘못 보고 풀어 두 근 $@$, $@$를 얻었고, 을은 $c$만 잘못 보고 풀어 두 근 $@$, $@$를 얻었다. 바르게 푼 이차방정식의 두 근의 합과 두 근의 곱을 더한 값은? (단, $a$, $b$, $c$는 $0$이 아닌 상수이다.)",
  args: [],
  more: {
    domain:
      "바른 두 근 r<s(±1~8, 합이 0이 아님), 갑의 두 근(곱과 합의 비가 rs:(r+s), ±1~12), 을의 두 근(합이 r+s, ±1~9)",
    when: "갑의 두 근은 바른 두 근과 다르고(이차항의 계수를 실제로 잘못 봄), 을의 두 근의 곱은 바른 곱과 다르다. 실제 잘못으로 센 오답이 넷이다.",
    branch: "바른 두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(8), nonzero(8), nonzero(12), nonzero(9)).filter(
          ([r, s]) => r < s && r + s !== 0,
        ),
        "product-when-leading-coefficient-misread",
      ),
    test: (r, s, p1, q1) => {
      const [S, T] = [r + s, r * s];
      const den = p1 * S - T;
      if (den === 0 || (T * p1) % den !== 0) return "갑의 근이 정수 아님";
      const p2 = (T * p1) / den;
      const q2 = S - q1;
      return (
        ((p2 === 0 || Math.abs(p2) > 12 || q2 === 0 || Math.abs(q2) > 9) &&
          "근이 범위 밖") ||
        (p1 + p2 === 0 && "갑의 두 근의 합이 0") ||
        (p1 > p2 && "갑의 근의 순서") ||
        (q1 >= q2 && "을의 근의 순서") ||
        (p1 * p2 === T && "갑이 잘못 보지 않음") ||
        (q1 * q2 === T && "을이 잘못 보지 않음") ||
        (S + T === 0 && "답이 0") ||
        ([p1, p2, q1, q2].includes(S + T) && "발문의 수가 답") ||
        (Math.abs(T) > 60 && "값이 큼") ||
        (!placed(mlItem(p1, p2, q1, q2), [r, s, p1, q1]) &&
          "보기를 놓을 수 없음")
      );
    },
    // 바른 방정식은 발문에 나오지 않으므로 이 유형 안에서만 방정식마다 한 문항으로 막는다(위 유형과 같은 까닭).
    same: (r, s) => [`misread-lead:${rootsKey(1, -(r + s), r * s)}`],
    audit: (r, s, p1, q1) => {
      const [S0, T0] = [r + s, r * s];
      const p2 = (T0 * p1) / (p1 * S0 - T0);
      const q2 = S0 - q1;
      // 갑의 두 근으로 세운 방정식과 을의 두 근의 합으로 바른 방정식을 다시 세운다.
      const g = rootsOf(1, -(p1 + p2), p1 * p2);
      const m = T_(g) / S_(g);
      const S = S_(rootsOf(1, -(q1 + q2), q1 * q2));
      return mismatch(placed(mlItem(p1, p2, q1, q2), [r, s, p1, q1])!, {
        [ML.gapT]: S + T_(g),
        [ML.eulT]: S + T_(rootsOf(1, -(q1 + q2), q1 * q2)),
        [ML.gapAll]: S_(g) + T_(g),
        [ML.flip]: S + S / m,
        [ML.sign]: S - m * S,
      });
    },
    count: 4,
  },
  make: (r: number, s: number, p1: number, q1: number) => {
    const [S, T] = [r + s, r * s];
    const p2 = (T * p1) / (p1 * S - T);
    const item = mlItem(p1, p2, q1, S - q1);
    return placed(item, [r, s, p1, q1]) ?? item;
  },
  check([p1, p2, q1, q2]) {
    const [a1, a2] = [int(E(String(p1))), int(E(String(p2)))];
    need(a1 + a2 !== 0, "갑의 두 근의 합이 0");
    const m = n(a1 * a2, a1 + a2);
    const S = plus(E(String(q1)), E(String(q2)));
    return res(plus(S, times(m, S)), [eq("m", m)], [eq("\\alpha+\\beta", S)]);
  },
});

/* ── 심화중 · 서술형: 두 근이 모두 정수가 되는 정수 k ──────────────────── */

const integerRoots = spec({
  key: "integer-roots-with-parameter",
  format: "서술형",
  difficulty: "심화중",
  title: "두 근이 모두 정수가 되도록 하는 계수",
  ability: "reasoning",
  plan: "근과 계수의 관계에서 k를 없애 두 근에 대한 식을 곱의 꼴로 바꾸고, 정수의 곱으로 나누어지는 경우를 모두 센다.",
  why: "곱이 정해진 두 정수의 짝은 음수끼리의 짝도 있으므로 경우를 빠짐없이 나누어야 한다.",
  concepts: [1],
  pre: [PRE.sumProduct, PRE.integerFactor, PRE.divisor],
  prompt:
    "이차방정식 $x^2-kx+@=0$의 두 근이 모두 정수가 되도록 하는 정수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "상수항 mk+n(m은 1~4, n은 ±1~15), N=n+m²",
    when: "N은 제곱수가 아닌 자연수이고 약수의 짝이 하나나 둘이다(두 근이 같은 경우가 없고, k의 값이 둘이나 넷).",
    branch: "k의 값이 둘 / 넷",
    load: "k의 절댓값 30 이하",
    each: () =>
      spread(grid(span(1, 4), nonzero(15)), "integer-roots-with-parameter"),
    test: (m, nn) => {
      const N = nn + m * m;
      const pairs = divisorPairs(N);
      return (
        (N <= 1 && "N이 1 이하") ||
        (isSquare(N) && "N이 제곱수") ||
        (pairs.length > 2 && "경우가 많음") ||
        (pairs.some(([d, e]) => d + e + 2 * m > 30) && "값이 큼")
      );
    },
    same: (m, nn) => [`int-roots:${m}:${nn}`],
    // 오류마다 끝까지 따라 한 k의 값들. 곱이 P인 두 정수 x, y마다 k=x+y+(더한 수).
    audit: (m, nn) => {
      const item = intItem(m, nn);
      const [e1, e2, e3] = (
        item.steps.filter(
          (x) => typeof x !== "string",
        ) as readonly (readonly string[])[]
      ).map((x) => x[3]);
      const ksOf = (P: number, add: number, pos = false) => [
        ...new Set(
          span(-Math.abs(P), Math.abs(P))
            .filter(
              (x) =>
                x !== 0 &&
                P % x === 0 &&
                (!pos || x > 0) &&
                (!pos || P / x > 0),
            )
            .map((x) => x + P / x + add),
        ),
      ];
      const N = nn + m * m;
      return slips(item, ksOf(N, 2 * m), {
        [e1]: ksOf(nn, 2 * m),
        [e2]: ksOf(N, 2 * m, true),
        [e3]: ksOf(N, 0),
      });
    },
    count: 4,
  },
  make: (m: number, nn: number) => intItem(m, nn),
  check([s]) {
    return intCheck(s);
  },
});
function intItem(m: number, nn: number): HighCase {
  const N = nn + m * m;
  const pairs = divisorPairs(N);
  // 검토(HC10210 후반 13): 풀이의 «짝마다 k의 값»은 앞에 적은 짝의 차례대로 쓴다. 답은 작은 수부터.
  const byPair = pairs.flatMap(([d, e]) => [d + e + 2 * m, -(d + e) + 2 * m]);
  const ks = [...byPair].sort((x, y) => x - y);
  const lead = m === 1 ? "" : `${m}`;
  const all = pairs
    .flatMap(([d, e]) => [`$${d}$, $${e}$`, `$${-d}$, $${-e}$`])
    .join(" 또는 ");
  const answer = `$k=${ks.join("$ 또는 $k=")}$`;
  return {
    branch: ks.length === 2 ? "k의 값이 둘" : "k의 값이 넷",
    slots: [`${lead}k${sgn(nn)}`],
    answer,
    steps: [
      `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=k$, $\\alpha\\beta=${lead}k${sgn(nn)}$이다.`,
      [
        `두 식에서 $k$를 없애면 $\\alpha\\beta-${lead}(\\alpha+\\beta)=${nn}$이고, 양변에 $${m * m}$을 더하면 $(\\alpha-${m})(\\beta-${m})=${N}$이다.`,
        "$k$를 없앤 식은 세웠으나 곱의 꼴로 바꾸지 못했다.",
        // 검토(HC10210 후반 12): 판별식이 제곱수여야 함을 쓰는 풀이도 허용한다.
        `$\\alpha$를 $\\beta$의 식으로 나타내어 $\\beta-${m}$의 값이 $${N}$의 약수여야 함을 쓰거나, 판별식 $k^2-4(${lead}k${sgn(nn)})=(k-${2 * m})^2-${4 * N}$이 제곱수여야 함을 써도 된다.`,
        `$k$를 없앤 식의 양변에 더하는 수를 빠뜨리고 $(\\alpha-${m})(\\beta-${m})$의 값을 $${nn}$ 그대로 두었다.`,
      ],
      [
        `$\\alpha-${m}$, $\\beta-${m}$은 곱이 $${N}$인 두 정수이므로 그 짝은 ${all}이다. (두 수의 순서만 바꾼 짝은 같은 $k$를 준다.)`,
        "곱이 주어진 수인 두 정수의 짝을 양수끼리만 찾았다.",
        `$${N}$의 약수를 하나씩 $\\beta-${m}$에 넣어 짝을 찾거나, $(k-${2 * m})^2-${4 * N}=j^2$을 $(k-${2 * m}-j)(k-${2 * m}+j)=${4 * N}$으로 고쳐 곱이 $${4 * N}$인 두 정수의 짝을 찾아도 된다.`,
        "음수끼리의 짝을 빠뜨렸다.",
      ],
      [
        `$k=\\alpha+\\beta=(\\alpha-${m})+(\\beta-${m})+${2 * m}$이므로 짝마다 $k$의 값은 ${byPair.map((v) => `$${v}$`).join(", ")}이다.`,
        "짝은 모두 찾았으나 $k$를 구할 때 틀린 값이 있다.",
        "짝마다 두 근을 구한 뒤 두 근의 합으로 $k$를 구해도 된다.",
        `짝의 두 수의 합을 그대로 $k$로 보아 $${2 * m}$을 더하지 않았다.`,
      ],
      `따라서 구하는 정수 $k$의 값은 ${answer}이다.`,
    ],
  };
}
function intCheck(s: unknown) {
  const c = E(String(s));
  // 상수항 mk+n을 k에 넣어 보며 두 근이 정수인지 판별식으로 직접 가린다.
  const ks = span(-60, 60).filter((k) => {
    const t = int(put(c, "k", k));
    const D = k * k - 4 * t;
    return D >= 0 && isSquare(D) && (k + Math.sqrt(D)) % 2 === 0;
  });
  need(ks.length > 0, "정수 근이 되는 k가 없음");
  const N =
    int(put(c, "k", 0)) +
    Math.pow(int(minus(put(c, "k", 1), put(c, "k", 0))), 2);
  return res(
    `$k=${ks.join("$ 또는 $k=")}$`,
    [n(N)],
    [n(N)],
    ks.map((v) => n(v)),
  );
}
/** 곱이 N인 두 자연수의 짝(작은 수가 앞) */
function divisorPairs(N: number): [number, number][] {
  return span(1, Math.floor(Math.sqrt(N)))
    .filter((d) => N % d === 0)
    .map((d) => [d, N / d] as [number, number]);
}

/* ── 심화상 · 단답형: 한 근이 다른 근의 제곱인 이차방정식의 상수항 ──────────── */

const squarePair = spec({
  key: "constant-when-one-root-is-square-of-other",
  format: "단답형",
  difficulty: "심화상",
  title: "한 근이 다른 근의 제곱일 때의 상수항",
  ability: "reasoning",
  plan: "두 근을 t, t²으로 놓아 t가 만족하는 새 이차방정식을 세우고, t³을 차수를 낮춰 일차식으로 바꾼 뒤 두 경우를 더한다.",
  why: "t가 될 수 있는 수가 둘이어서 경우가 둘로 갈리고, 각 경우의 상수항을 따로 구하지 않고 근과 계수의 관계로 한꺼번에 더할 수 있다.",
  concepts: [1, 2],
  pre: [PRE.sumProduct],
  prompt:
    "이차방정식 $x^2-@x+q=0$의 두 근 가운데 한 근이 다른 근의 제곱일 때, 가능한 상수 $q$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain: "일차항의 계수의 부호를 바꾼 수 S는 1~20(S=2는 두 근이 같아 뺀다)",
    when: "t²+t-S=0의 판별식 1+4S가 양수이고 제곱수가 아니어서 t가 서로 다른 두 무리수이고, t와 t²이 다르다(S≠0, 2).",
    branch: "일차항의 계수가 홀수 / 짝수",
    load: "답의 절댓값 61 이하",
    each: () =>
      spread(
        span(1, 20).map((S) => [S]),
        "constant-when-one-root-is-square-of-other",
      ),
    // 검토(HC10210 후반 14): t가 정수이면 t²+t=S를 바로 인수분해해 세제곱을 더하면 끝나 차수를 낮추는 판단이
    // 없어진다. t가 무리수인 것만 둔다.
    test: (S) =>
      (S === 2 && "두 근이 같음") ||
      (isSquare(1 + 4 * S) && "t가 정수") ||
      (-3 * S - 1 === S && "발문의 수가 답"),
    same: (S) => [`square-pair:${S}`],
    count: 4,
  },
  make(S: number) {
    return {
      branch: S % 2 ? "일차항의 계수가 홀수" : "일차항의 계수가 짝수",
      slots: [S],
      answer: `$${-3 * S - 1}$`,
      steps: [
        `한 근을 $t$라 하면 다른 근은 $t^2$이고, 근과 계수의 관계에서 $t+t^2=${S}$, $q=t\\times t^2=t^3$이다.`,
        `$t$는 이차방정식 $t^2+t-${S}=0$의 근이고, 이 방정식의 판별식이 $1+4\\times ${S}=${1 + 4 * S}>0$이므로 $t$가 될 수 있는 실수는 둘이다. 그 둘을 $t_1$, $t_2$라 하면 $t_1+t_2=-1$이다.`,
        `$t^2=${S}-t$이므로 $t^3=t\\times t^2=${S}t-t^2=${S}t-(${S}-t)=${S + 1}t-${S}$이다.`,
        `$t_1\\ne t_2$이므로 두 경우의 $q$는 $${S + 1}t_1-${S}$, $${S + 1}t_2-${S}$로 서로 다르다.`,
        `따라서 $q$의 값의 합은 $${S + 1}(t_1+t_2)-${2 * S}=${-(S + 1)}-${2 * S}=${-3 * S - 1}$이다.`,
      ],
    };
  },
  check([s]) {
    const S = int(E(String(s)));
    need(S !== 2 && 1 + 4 * S > 0, "t가 서로 다른 두 실수가 아님");
    // t를 실제로 구하고 t³을 거듭 곱해 더한다.
    const [z, w] = quadRoots(E(`x^2+x-(${S})`));
    for (const t of [z, w])
      need(
        int(minus(plus(t, mul(t, t)), n(S))) === 0,
        "t+t²이 일차항의 계수와 다름",
      );
    const q = plus(mul(z, mul(z, z)), mul(w, mul(w, w)));
    return res(q, [n(1 + 4 * S)]);
  },
});

/* ── 심화상 · 객관식: 계수를 바꾼 두 방정식의 네 근으로 정하는 계수 ─────────── */

const FR = {
  one: (a: number, b: number) => `$a=${a}$, $b=${b}$인 경우만 생각했다.`,
  plus: "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2+2\\alpha\\beta$로 보았다.",
  square: "$\\alpha^2+\\beta^2$ 대신 $(\\alpha+\\beta)^2$의 값을 더했다.",
  half: "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2-\\alpha\\beta$로 보았다.",
};
/** a<b → 네 근의 합 s=-(a+b), 곱 p=ab, 두 경우의 α²+β²의 합 */
function frItem(a: number, b: number): HighCase {
  const [s, p] = [-(a + b), a * b];
  const [v1, v2] = [a * a - 2 * b, b * b - 2 * a];
  const ans = v1 + v2;
  return {
    branch: p > 0 ? "a, b의 부호가 같음" : "a, b의 부호가 다름",
    slots: [s, p],
    answer: `$${ans}$`,
    steps: [
      "근과 계수의 관계에서 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$, $\\gamma+\\delta=-b$, $\\gamma\\delta=a$이다.",
      `따라서 $\\alpha+\\beta+\\gamma+\\delta=-(a+b)=${s}$에서 $a+b=${-s}$이고, $\\alpha\\beta\\gamma\\delta=ab=${p}$이다.`,
      `$a$, $b$는 두 수의 합이 $${-s}$, 곱이 $${p}$이므로 이차방정식 $${tri(1, s, p, "t")}=0$의 두 근이고, 이 방정식을 풀면 $t=${a}$ 또는 $t=${b}$이다.`,
      `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=a^2-2b$이므로 $a=${a}$, $b=${b}$이면 $${wrap(a)}^2-2\\times ${wrap(b)}=${v1}$이고, $a=${b}$, $b=${a}$이면 $${wrap(b)}^2-2\\times ${wrap(a)}=${v2}$이다.`,
      `두 값이 서로 다르므로 구하는 합은 $${v1}${sgn(v2)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(v1), FR.one(a, b)],
      [String(v2), FR.one(b, a)],
      [String(a * a + 2 * b + b * b + 2 * a), FR.plus],
      [String(a * a + b * b), FR.square],
      [String(a * a - b + b * b - a), FR.half],
    ]),
  };
}
const fourRoots = spec({
  key: "coefficients-from-four-roots",
  format: "객관식",
  difficulty: "심화상",
  title: "계수를 바꾼 두 방정식의 네 근으로 정하는 계수",
  ability: "reasoning",
  plan: "두 방정식에 근과 계수의 관계를 써서 네 근의 합과 곱을 a+b, ab로 바꾸고, a, b를 두 근으로 하는 이차방정식을 세워 a, b를 구한 뒤 a, b가 바뀌는 두 경우를 모두 계산한다.",
  why: "네 근의 합과 곱만으로는 a와 b 가운데 어느 쪽이 어느 수인지 정해지지 않아 두 경우가 생기고, 묻는 식이 a, b에 대칭이 아니어서 두 경우의 값이 다르다.",
  concepts: [1],
  pre: [PRE.sumProduct, PRE.fromRoots],
  prompt:
    "이차방정식 $x^2+ax+b=0$의 두 근을 $\\alpha$, $\\beta$라 하고, 이차방정식 $x^2+bx+a=0$의 두 근을 $\\gamma$, $\\delta$라 하자. $\\alpha+\\beta+\\gamma+\\delta=@$, $\\alpha\\beta\\gamma\\delta=@$일 때, $\\alpha^2+\\beta^2$의 값이 될 수 있는 모든 수의 합은? (단, $a$, $b$는 상수이다.)",
  args: [],
  more: {
    domain: "두 계수 a<b는 ±1~7",
    when: "두 경우의 α²+β²(a²-2b와 b²-2a)가 서로 다르다(a+b≠-2). 답이 0이 아니고 발문의 수와 다르다. 실제 잘못으로 센 오답이 넷 이상이다. a, b를 바꾼 것은 같은 문항이다(a<b로만 고른다).",
    branch: "a, b의 부호가 같음 / 다름",
    load: "답의 절댓값 80 이하",
    each: () =>
      spread(
        grid(nonzero(7), nonzero(7)).filter(([a, b]) => a < b),
        "coefficients-from-four-roots",
      ),
    test: (a, b) => {
      const ans = a * a + b * b - 2 * (a + b);
      return (
        (a + b === -2 && "두 경우의 값이 같음") ||
        (a + b === 0 && "네 근의 합이 0") ||
        (ans === 0 && "답이 0") ||
        (Math.abs(ans) > 80 && "값이 큼") ||
        ([-(a + b), a * b].includes(ans) && "발문의 수가 답") ||
        (!placed(frItem(a, b), [a, b]) && "보기를 놓을 수 없음")
      );
    },
    same: (a, b) => [`four-roots:${a},${b}`],
    audit: (a, b) => {
      // 경우마다 x²+ax+b=0의 두 근을 실제로 구해 설명대로 다시 계산한다.
      const sq = (
        A: number,
        B: number,
        how: "right" | "plus" | "square" | "half",
      ) => {
        const z = rootsOf(1, A, B);
        const [S, T] = [S_(z), T_(z)];
        return how === "right"
          ? S * S - 2 * T
          : how === "plus"
            ? S * S + 2 * T
            : how === "square"
              ? S * S
              : S * S - T;
      };
      const both = (how: "right" | "plus" | "square" | "half") =>
        sq(a, b, how) + sq(b, a, how);
      return mismatch(placed(frItem(a, b), [a, b])!, {
        [FR.one(a, b)]: sq(a, b, "right"),
        [FR.one(b, a)]: sq(b, a, "right"),
        [FR.plus]: both("plus"),
        [FR.square]: both("square"),
        [FR.half]: both("half"),
      });
    },
    count: 4,
  },
  make: (a: number, b: number) => placed(frItem(a, b), [a, b]) ?? frItem(a, b),
  check([ss, ps]) {
    const [s, p] = [int(E(String(ss))), int(E(String(ps)))];
    // a, b를 정수에서 모두 찾고(a+b=-s, ab=p), 경우마다 두 방정식의 근을 실제로 구해 네 근의 합과 곱을 견준다.
    const pairs = span(-20, 20).flatMap((a) =>
      span(-20, 20)
        .filter((b) => a + b === -s && a * b === p)
        .map((b) => [a, b] as const),
    );
    need(pairs.length === 2, "a, b가 두 경우로 정해지지 않음");
    let total: Sum = n(0);
    for (const [a, b] of pairs) {
      const [z, w] = quadRoots(E(`x^2+(${a})x+(${b})`));
      const [g, h] = quadRoots(E(`x^2+(${b})x+(${a})`));
      need(
        int(plus(plus(z, w), plus(g, h))) === s &&
          int(mul(mul(z, w), mul(g, h))) === p,
        "네 근의 합과 곱이 맞지 않음",
      );
      total = plus(total, plus(mul(z, z), mul(w, w)));
    }
    return res(total, [eq("a+b", -s)], [eq("\\alpha\\beta\\gamma\\delta", p)]);
  },
});

export const x10Extra: readonly HighSpec[] = [
  sumProductRoots,
  sumDifference,
  scaledRoots,
  productFromValue,
  misread,
  ratioDifference,
  misreadLead,
  integerRoots,
  squarePair,
  fourRoots,
];
