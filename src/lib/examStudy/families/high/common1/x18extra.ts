/**
 * HC10218 허근 ω의 성질 x³=±1 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 얇은 칸에 둔다. `args`는 비우고 `more`로 조건을 고른다. 삼차방정식의
 * 근과 계수의 관계(HC10217)는 쓰지 않는다 — 이차방정식의 근과 계수의 관계(HC10209) · 켤레근(HC10203) · 복소수가 서로
 * 같을 조건(HC10201)만 쓴다.
 *
 * 검산(check)은 인쇄된 방정식의 두 허근을 따로 구해, 거듭제곱을 실제로 곱해 가며 센다(나머지 표를 쓰지 않는다).
 * 개수 · 합 문제는 끝 수를 하나 늘려도 답이 같을 수 있으므로, 풀이가 인쇄된 끝 수까지 셌는지 중간값으로 본다.
 */
import { n, need, plus, res, type Sum } from "../check";
import { spec, type HighSpec } from "../spec";
import { grid, spread } from "./grid";
import { PRE, sgn, strictPlaced, tm } from "./cubics/kit";
import { QUAD_MINUS, QUAD_ONE, V, conjText, cyc, pw } from "./cubics/c18a";
import { bothOmega, conj, isReal, mul, omegaValue, same, whole } from "./cubics/check";
import { nonzero, seated, span } from "./xcubic";

/** 1~N 가운데 m으로 나눈 나머지가 r인 수의 개수 */
const cnt = (N: number, r: number, m: number) =>
  Array.from({ length: N }, (_, i) => i + 1).filter((k) => k % m === r).length;
/** 정답과 같은 값의 오답 · 같은 값을 걷는다 */
const clean = (v: number, list: readonly (readonly [number, string])[]) =>
  list.filter(([w], i) => w !== v && Number.isFinite(w) && list.findIndex(([u]) => u === w) === i);
/** `strictPlaced`와 같되, 부호만 다른 짝이 «정답과 그 부호를 바꾼 값» 하나뿐이면 그 오답을 걷고 다시 놓는다. */
function seat(v: number, list: readonly (readonly [number, string])[], place: number) {
  const out = strictPlaced(v, clean(v, list), place);
  const vals = [v, ...out.map(([w]) => Number(w))];
  const pairs = vals.filter((x) => x > 0 && vals.includes(-x)).length;
  if (v === 0 || !vals.includes(-v) || pairs >= 2) return out;
  return strictPlaced(
    v,
    clean(v, list).filter(([w]) => w !== -v),
    place,
  );
}
/** z의 1제곱부터 N제곱까지를 차례로 넘긴다(실제로 곱한다). */
function powers(z: Sum, N: number, at: (p: Sum, k: number) => void) {
  let p = n(1);
  for (let k = 1; k <= N; k++) {
    p = mul(p, z);
    at(p, k);
  }
}
/** ω³=1일 때 ω^r(r=0, 1, 2)끼리의 합. 실수가 아니면 null */
const pairSum = (r: number, s: number) => (r === 0 && s === 0 ? 2 : r + s === 3 ? -1 : null);
/** x²-x+1=0의 근 ω에서 ωⁿ+ω̄ⁿ(n을 6으로 나눈 나머지 0~5) */
const G6 = [2, 1, -1, -2, -1, 1];
/** 표 g(n을 m으로 나눈 나머지)로 1×g(1)+…+N×g(N) */
const weighted = (N: number, g: readonly number[]) => {
  let s = 0;
  for (let k = 1; k <= N; k++) s += k * g[k % g.length];
  return s;
};
/** B·ω+A의 글 */
const linT = (B: number, A: number) => `${tm(B, "\\omega", true)}${B ? sgn(A) : A}`.replace(/\+0$|-0$/, "");

/* ── 기본 ─────────────────────────────────────────────────────────────── */

/** ω̄^a+ω^b+c: ω̄=ω²로 바꾼 뒤의 두 나머지 */
const conjParts = (a: number, b: number) => ({ ra: (2 * a) % 3, rb: b % 3 });

const conjugatePowerSum = spec({
  key: "conjugate-and-root-power-sum-plus-constant",
  format: "객관식",
  difficulty: "기본",
  title: "켤레복소수의 거듭제곱과 근의 거듭제곱의 합에 상수를 더한 값",
  ability: "understanding",
  plan: "$\\omega\\overline{\\omega}=1$과 $\\omega^3=1$에서 $\\overline{\\omega}=\\omega^2$을 밝혀 켤레복소수의 거듭제곱을 $\\omega$의 거듭제곱으로 바꾸고, 지수를 $3$으로 나눈 나머지로 줄인다.",
  why: "켤레복소수를 $\\omega^2$으로 바꾸는 판단 하나가 더해질 뿐, 줄이는 길은 한 가지이다.",
  concepts: [3, 2],
  pre: [PRE.conjRule, PRE.vieta, PRE.iCycle],
  prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, $@$의 값은?`,
  args: [],
  more: {
    domain: "켤레복소수의 지수 a, ω의 지수 b는 4~40, 더하는 수 c는 ±1~9, 정답 자리 0~4",
    when: "ω̄^a=ω^{2a}로 바꾼 두 나머지가 모두 0이거나 1과 2여야 합이 실수이다.",
    branch: "나머지가 모두 0 / 켤레복소수 쪽 나머지가 1 / 2",
    load: "지수 40 이하",
    each: () => {
      const list = seated(
        spread(
          grid(span(4, 40), span(4, 40), nonzero(9)).filter(([a, b]) => {
            const { ra, rb } = conjParts(a, b);
            // 나머지가 1, 2인 갈래는 «ω̄^a를 ω^a로 본» 잘못이 다른 값을 내는 a만 쓴다.
            return a !== b && pairSum(ra, rb) !== null && (ra === 0 || a % 3 !== ra);
          }),
          "x18-conj-power-sum",
        ).slice(0, 300),
      );
      // 두 지수가 모두 3의 배수인 갈래는 공개한 power-sum-plus-constant-by-cycle 의 «1+1+상수»와 판단이 같다. 그 유형이
      // 늘린 판에서 넷을 쓰므로 이 갈래는 뒤로 보내 하나만 뽑히게 한다(검토 msg_f2a8912e1835 의 2 — 차시에서 다섯까지).
      const both = (a: number, b: number) => conjParts(a, b).ra === 0 && conjParts(a, b).rb === 0;
      const zeros = (row: readonly unknown[]) => both(Number(row[0]), Number(row[1]));
      return [...list.filter((row) => !zeros(row)), ...list.filter((row) => zeros(row))];
    },
    twin: (a: number, b: number, c: number) => {
      const { ra, rb } = conjParts(a, b);
      return `${ra},${rb},${a % 3},${c}`;
    },
    count: 5,
  },
  make(a: number, b: number, c: number, place: number) {
    const { ra, rb } = conjParts(a, b);
    const sum = pairSum(ra, rb);
    need(sum !== null, "합이 실수가 아닙니다.");
    const both = sum === 2;
    const v = sum! + c;
    const slip = pairSum(a % 3, rb);
    const C = cyc(2 * a);
    const B = cyc(b);
    return {
      branch: both ? "나머지가 모두 0" : ra === 1 ? "켤레복소수 쪽 나머지가 1" : "켤레복소수 쪽 나머지가 2",
      slots: [`${pw(a, V)}+${pw(b)}${sgn(c)}`],
      answer: `$${v}$`,
      wrong: seat(
        v,
        [
          ...(slip === null
            ? []
            : ([[slip + c, `$\\overline{\\omega}^{${a}}$을 $\\omega^{${a}}$으로 보았다.`]] as const)),
          [sum!, "상수항을 더하지 않았다."],
          [sum! + 2 * c, "상수항을 두 번 더했다."],
          ...(both
            ? ([
                [c, "두 거듭제곱의 합을 $0$으로 보았다."],
                [1 + c, "두 거듭제곱 가운데 하나만 $1$로 보고 다른 하나를 $0$으로 보았다."],
                [-2 + c, "두 거듭제곱을 모두 $-1$로 보았다."],
                [2 - c, "상수항의 부호를 바꾸어 더했다."],
              ] as const)
            : ([
                [2 + c, "두 거듭제곱을 모두 $1$로 보았다."],
                [c, "$\\omega+\\omega^2$를 $0$으로 보았다."],
                [1 + c, "$\\omega+\\omega^2=1$로 부호를 잘못 썼다."],
                [-1 - c, "상수항의 부호를 바꾸어 더했다."],
              ] as const)),
        ],
        place,
      ),
      steps: [
        `${QUAD_ONE} 계수가 실수이므로 $\\overline{\\omega}$도 $x^2+x+1=0$의 근이고, 근과 계수의 관계에서 $\\omega\\overline{\\omega}=1$이므로 $\\overline{\\omega}=\\dfrac{1}{\\omega}=\\dfrac{\\omega^3}{\\omega}=\\omega^2$이다.`,
        `따라서 $\\overline{\\omega}^{${a}}=\\omega^{${2 * a}}$이고, $${C.split}$이므로 $${C.text}$이다.`,
        `$${B.split}$이므로 $${B.text}$이다.`,
        both
          ? `따라서 $\\overline{\\omega}^{${a}}+${pw(b)}=1+1=2$이다.`
          : `따라서 $\\overline{\\omega}^{${a}}+${pw(b)}=\\omega+\\omega^2=-1$이다.`,
        `구하는 값은 $${sum}${sgn(c)}=${v}$이다.`,
      ],
    };
  },
  check([s]) {
    return res(bothOmega("x^2+x+1=0", (w) => omegaValue(s, w)));
  },
});

const conjugateEqualsNext = spec({
  key: "count-where-conjugate-power-equals-next-power",
  format: "단답형",
  // 검토(msg_f2a8912e1835 의 4): 단계가 응용인 count-of-exponents-making-three-term-zero 보다 적지 않아 응용으로 옮겼다.
  difficulty: "응용",
  title: "켤레복소수의 n제곱이 근의 n+1제곱과 같은 n의 개수",
  ability: "understanding",
  plan: "$\\overline{\\omega}=\\omega^2$으로 조건을 $\\omega^{2n}=\\omega^{n+1}$로 바꾸고, 양변을 $\\omega^{n}$으로 나누어 $\\omega^{n}=\\omega$가 되는 $n$을 $3$으로 나눈 나머지로 센다.",
  why: "켤레복소수를 $\\omega^2$으로 바꾸는 판단, 양변을 $\\omega^{n}$으로 나누어 조건을 $\\omega^{n}=\\omega$로 줄이는 판단, 세 값이 서로 다름을 밝혀 나머지를 가리는 판단이 이어진다.",
  concepts: [3, 2],
  pre: [PRE.conjRule, PRE.vieta, PRE.iCycle],
  prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, $\\overline{\\omega}^{n}=\\omega^{n+1}$을 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하시오.`,
  args: [],
  more: {
    domain: "끝 N은 20~200",
    when: "답은 1~N에서 3으로 나눈 나머지가 1인 수의 개수이다.",
    branch: "끝을 3으로 나눈 나머지가 0 / 1 / 2(같은 판단 — 다섯까지)",
    load: "N 200 이하",
    each: () => spread(span(20, 200).map((N) => [N]), "x18-conj-next"),
    twin: (N: number) => `${cnt(N, 1, 3)}`,
    count: 5,
  },
  make(N: number) {
    const c = cnt(N, 1, 3);
    const last = N - ((N - 1) % 3);
    return {
      branch: `끝을 3으로 나눈 나머지가 ${N % 3}`,
      slots: [N],
      answer: `$${c}$`,
      steps: [
        `${QUAD_ONE} 계수가 실수이므로 $\\overline{\\omega}$도 $x^2+x+1=0$의 근이고, 근과 계수의 관계에서 $\\omega\\overline{\\omega}=1$이므로 $\\overline{\\omega}=\\dfrac{1}{\\omega}=\\dfrac{\\omega^3}{\\omega}=\\omega^2$이다.`,
        "따라서 조건은 $\\omega^{2n}=\\omega^{n+1}$이고, $\\omega\\ne 0$이므로 양변을 $\\omega^{n}$으로 나누면 $\\omega^{n}=\\omega$이다.",
        "$n$을 $3$으로 나눈 나머지가 $0$, $1$, $2$일 때 $\\omega^{n}$은 차례로 $1$, $\\omega$, $\\omega^2$이고, $\\omega$는 허수라서 $1$이 아니며 $\\omega^2=\\omega$이면 $\\omega=1$이 되므로 이 셋은 서로 다르다. 곧 $\\omega^{n}=\\omega$인 것은 $n$을 $3$으로 나눈 나머지가 $1$일 때뿐이다.",
        `$${N}$ 이하에서 그런 수는 $1$부터 $3$씩 커져 가장 큰 것이 $${last}=3\\times ${(last - 1) / 3}+1$이므로, 그 개수는 $${c}$이다.`,
        `따라서 구하는 개수는 $${c}$이다.`,
      ],
    };
  },
  check([N]) {
    const count = (w: Sum) => {
      const bars: Sum[] = [];
      powers(conj(w), Number(N), (p) => bars.push(p));
      let c = 0;
      powers(w, Number(N) + 1, (p, k) => {
        if (k >= 2 && same(bars[k - 2], p)) c++;
      });
      return n(c);
    };
    return res(bothOmega("x^2+x+1=0", count), [n(Number(N))]);
  },
});

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** f(x)=x^a+p·x^b+q에서 f(ω)=A+Bω(ω²=-ω-1) */
function normParts(a: number, b: number, p: number, q: number) {
  const unit = (r: number): [number, number] => (r === 0 ? [1, 0] : r === 1 ? [0, 1] : [-1, -1]);
  const [x, y] = [unit(a % 3), unit(b % 3)];
  const A = x[0] + p * y[0] + q;
  const B = x[1] + p * y[1];
  return { A, B, v: A * A - A * B + B * B };
}
const normTest = (a: number, b: number, p: number, q: number) => {
  const { A, B, v } = normParts(a, b, p, q);
  if (A === 0 || B === 0) return "f(ω)가 실수이거나 상수항이 0";
  if (a % 3 === b % 3) return "두 거듭제곱이 같은 꼴";
  // 발문의 수 하나를 1 늘리거나 부호를 바꿔도 답이 같으면, 그 수가 답을 정하지 않는다.
  const near = [
    normParts(a + 1, b, p, q),
    normParts(a, b + 1, p, q),
    normParts(a, b, p + Math.sign(p), q),
    normParts(a, b, p, q + Math.sign(q)),
    normParts(a, b, -p, q),
    normParts(a, b, p, -q),
  ];
  if (near.some((m) => m.v === v)) return "바꿔도 답이 같음";
  return false;
};

const normOfPowerPolynomial = spec({
  key: "product-of-power-polynomial-values-at-root-and-conjugate",
  format: "단답형",
  difficulty: "응용",
  title: "거듭제곱 다항식에 근과 켤레복소수를 넣은 두 값의 곱",
  ability: "calculation",
  plan: "$\\omega^3=1$로 $f(\\omega)$를 $A+B\\omega$ 꼴로 줄이고, 계수가 실수이므로 $f(\\overline{\\omega})=A+B\\overline{\\omega}$임을 써서 두 근의 합과 곱으로 곱을 구한다.",
  why: "지수를 줄이는 판단과, 실수 계수 다항식에 켤레복소수를 넣으면 값도 켤레가 된다는 판단이 이어진다.",
  concepts: [2, 3],
  pre: [PRE.iCycle, PRE.conjRule, PRE.vieta],
  prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 하고 $f(x)=@$라 할 때, $f(\\omega)f(\\overline{\\omega})$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "두 지수 a≠b는 4~30, p는 ±1~5, q는 ±1~6",
    when: "f(ω)=A+Bω에서 A, B가 모두 0이 아니다(B=0이면 곱이 제곱수로 바로 나온다).",
    branch: "A와 B의 부호가 같음 / 다름",
    load: "답 A²-AB+B²이 150 이하",
    each: () =>
      spread(
        grid(span(4, 30), span(4, 30), nonzero(5), nonzero(6)).filter(([a, b]) => a > b),
        "x18-norm-power",
      ).slice(0, 400),
    test: (a: number, b: number, p: number, q: number) =>
      normTest(a, b, p, q) || (normParts(a, b, p, q).v > 150 && "답이 큼"),
    twin: (a: number, b: number, p: number, q: number) => `${a % 3},${b % 3},${p},${q}`,
    // 갈래가 둘이라 갈래마다 절반(둘)까지 — 넷
    count: 4,
  },
  make(a: number, b: number, p: number, q: number) {
    const { A, B, v } = normParts(a, b, p, q);
    need(A !== 0 && B !== 0, "f(ω)가 실수입니다.");
    const [CA, CB] = [cyc(a), cyc(b)];
    const fw = linT(B, A);
    const fb = fw.replace("\\omega", "\\overline{\\omega}");
    return {
      branch: A * B > 0 ? "A와 B의 부호가 같음" : "A와 B의 부호가 다름",
      slots: [`x^{${a}}${tm(p, `x^{${b}}`)}${sgn(q)}`],
      answer: `$${v}$`,
      steps: [
        `${QUAD_ONE} ${conjText(1)}`,
        `$${CA.split}$, $${CB.split}$이므로 $${CA.text}$, $${CB.text}$이다.`,
        `$\\omega^2=-\\omega-1$을 써서 정리하면 $f(\\omega)=${fw}$이다.`,
        `$f(x)$의 계수가 모두 실수이므로 $f(\\overline{\\omega})$는 $f(\\omega)$의 켤레복소수이고, 같은 방법으로 $f(\\overline{\\omega})=${fb}$이다.`,
        `$f(\\omega)f(\\overline{\\omega})=${A * A}${tm(A * B, "(\\omega+\\overline{\\omega})")}${tm(B * B, "\\omega\\overline{\\omega}")}=${A * A}${sgn(-A * B)}${sgn(B * B)}=${v}$이다.`,
        `따라서 구하는 값은 $${v}$이다.`,
      ],
    };
  },
  check([f]) {
    const at = (z: string, w: Sum) => omegaValue(f.replaceAll("x", `(${z})`), w);
    const value = bothOmega("x^2+x+1=0", (w) => mul(at("\\omega", w), at("\\overline{\\omega}", w)));
    need(isReal(value), "곱이 실수가 아닙니다.");
    return res(value);
  },
});

/* ── 심화하 ───────────────────────────────────────────────────────────── */

const negativePowerSum = spec({
  key: "count-where-power-sum-for-minus-one-is-negative",
  format: "객관식",
  difficulty: "심화하",
  title: "x²-x+1=0의 근과 켤레복소수의 n제곱의 합이 음수인 n의 개수",
  ability: "problem_solving",
  plan: "두 근의 합과 곱으로 $n=1$, $2$, $3$일 때의 값을 구하고, $\\omega^3=-1$에서 $g(n+3)=-g(n)$임을 밝혀 여섯 개마다 되풀이되는 값의 표로 음수인 것을 센다.",
  why: "앞의 세 값을 구하는 판단, 세 칸마다 부호가 바뀌어 여섯 칸마다 되풀이된다는 판단, 그 표에서 음수인 나머지를 골라 세는 판단이 함께 든다.",
  concepts: [2, 3],
  pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
  prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 할 때, $\\omega^{n}+\\overline{\\omega}^{n}$의 값이 음수가 되도록 하는 $@$ 이하의 자연수 $n$의 개수는?`,
  args: [],
  more: {
    domain: "끝 N은 20~150, 정답 자리 0~4",
    when: "음수인 것은 n을 6으로 나눈 나머지가 2, 3, 4일 때이다.",
    branch: "끝을 6으로 나눈 나머지가 0, 1 / 2, 3, 4 / 5",
    load: "N 150 이하",
    each: () => seated(spread(span(20, 150).map((N) => [N]), "x18-negative-sum")),
    twin: (N: number) => `${cnt(N, 2, 6) + cnt(N, 3, 6) + cnt(N, 4, 6)}`,
    count: 5,
  },
  make(N: number, place: number) {
    const c = [0, 1, 2, 3, 4, 5].map((r) => cnt(N, r, 6));
    const v = c[2] + c[3] + c[4];
    return {
      // 끝 묶음이 음수 칸에 못 미침 / 음수 칸 안에서 끊김 / 음수 칸을 지나 끊김
      branch: N % 6 < 2 ? "끝을 6으로 나눈 나머지가 0, 1" : N % 6 < 5 ? "끝을 6으로 나눈 나머지가 2, 3, 4" : "끝을 6으로 나눈 나머지가 5",
      slots: [N],
      answer: `$${v}$`,
      wrong: seat(
        v,
        [
          [c[3], "값이 $-2$인 경우만 셌다."],
          [c[2] + c[4], "값이 $-1$인 경우만 셌다."],
          [N - v, "값이 음수가 아닌 경우를 셌다."],
          [cnt(N, 2, 3) + cnt(N, 0, 3), "$\\omega^3=-1$에서 부호가 바뀌는 것을 빠뜨려 $3$개마다 같은 값이 되풀이된다고 보았다."],
          [N - c[0] - c[3], "$\\omega^3=1$로 보아 $n$이 $3$의 배수가 아닌 경우를 셌다."],
        ],
        place,
      ),
      steps: [
        `${QUAD_MINUS} ${conjText(-1)}`,
        "$g(n)=\\omega^{n}+\\overline{\\omega}^{n}$이라 하면 $g(1)=1$, $g(2)=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=-1$이다. $\\overline{\\omega}$도 같은 이차방정식의 근이므로 $\\overline{\\omega}^3=-1$이고 $g(3)=-1-1=-2$이다.",
        "$\\omega^{n+3}=-\\omega^{n}$, $\\overline{\\omega}^{n+3}=-\\overline{\\omega}^{n}$이므로 $g(n+3)=-g(n)$이고, $g(1)$부터 $g(6)$까지는 차례로 $1$, $-1$, $-2$, $-1$, $1$, $2$이며 $g(n+6)=g(n)$이다.",
        "따라서 $g(n)$이 음수인 것은 $n$을 $6$으로 나눈 나머지가 $2$, $3$, $4$일 때이다.",
        `$${N}$ 이하에서 $6$으로 나눈 나머지가 $2$, $3$, $4$인 수는 차례로 $${c[2]}$개, $${c[3]}$개, $${c[4]}$개이므로 구하는 개수는 $${c[2]}+${c[3]}+${c[4]}=${v}$이다.`,
      ],
    };
  },
  check([N]) {
    const count = (w: Sum) => {
      const bars: Sum[] = [];
      powers(conj(w), Number(N), (p) => bars.push(p));
      let c = 0;
      powers(w, Number(N), (p, k) => {
        if (whole(plus(p, bars[k - 1])) < 0) c++;
      });
      return n(c);
    };
    return res(bothOmega("x^2-x+1=0", count), [n(Number(N))]);
  },
});

/* ── 심화상 ───────────────────────────────────────────────────────────── */

/** g(n)의 값을 잘못 본 표 */
const G6_PERIOD3 = [-2, 1, -1];
const G6_SQUARE = [2, 1, 1, -2, -1, -1];

const weightedPowerPairs = spec({
  key: "weighted-sum-of-power-pairs-for-minus-one",
  format: "객관식",
  difficulty: "심화상",
  title: "x²-x+1=0의 근과 켤레복소수의 거듭제곱의 합에 번호를 곱해 더한 값",
  ability: "problem_solving",
  plan: "$g(n)$의 값이 여섯 개마다 되풀이되고 그 합이 $0$임을 밝힌 뒤, 여섯 항씩 묶으면 번호의 앞부분이 지워져 묶음마다 같은 값이 남는 것을 쓰고, 남는 항은 번호를 그대로 곱해 더한다.",
  why: "여섯 칸의 표를 세우는 판단, 묶음의 합이 0이라 번호의 앞부분이 지워진다는 판단, 남는 항에서는 번호를 그대로 곱해야 한다는 판단이 이어진다.",
  concepts: [2, 3],
  pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
  prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 하고, 자연수 $n$에 대하여 $g(n)=\\omega^{n}+\\overline{\\omega}^{n}$이라 할 때, $1\\times g(1)+2\\times g(2)+3\\times g(3)+\\cdots+@\\times g(@)$의 값은?`,
  args: [],
  more: {
    domain: "끝 N은 13~60(6의 배수가 아님), 정답 자리 0~4",
    when: "N이 6의 배수이면 답이 N 자신이라 발문에 답이 드러난다. 그 끝은 쓰지 않는다.",
    branch: "남는 항이 하나 · 둘 / 셋 / 넷 · 다섯",
    load: "N 60 이하",
    each: () => seated(spread(span(13, 60).filter((N) => N % 6).map((N) => [N]), "x18-weighted-pairs")),
    twin: (N: number) => `${N}`,
    count: 5,
  },
  make(N: number, place: number) {
    const v = weighted(N, G6);
    const m = Math.floor(N / 6);
    const t = N % 6;
    const tail = Array.from({ length: t }, (_, i) => i + 1);
    const R = tail.reduce((s, r) => s + r * G6[r], 0);
    const G = tail.reduce((s, r) => s + G6[r], 0);
    const terms = tail
      .map((r) => `${6 * m + r}\\times ${G6[r] < 0 ? `(${G6[r]})` : G6[r]}`)
      .join("+");
    return {
      // 남는 항이 음수 칸(g(2), g(3))에서 끊김 / g(3)까지 / g(4)를 지나서 끊김
      branch: t <= 2 ? "남는 항이 하나 · 둘" : t === 3 ? "남는 항이 셋" : "남는 항이 넷 · 다섯",
      slots: [N, N],
      answer: `$${v}$`,
      wrong: seat(
        v,
        [
          ...(t
            ? ([
                [6 * m, "남는 항을 빠뜨렸다."],
                [6 * m + R, `남는 항에서 번호를 $${6 * m}$만큼 큰 수가 아니라 $1$부터 다시 센 수로 곱했다.`],
                [6 * m * G + R, "여섯 항씩 묶은 합을 모두 $0$으로 보았다."],
              ] as const)
            : ([[0, "여섯 항씩 묶은 합을 모두 $0$으로 보았다."]] as const)),
          [weighted(N, G6_PERIOD3), "$\\omega^3=-1$에서 부호가 바뀌는 것을 빠뜨려 $g(n+3)=g(n)$으로 보았다."],
          [weighted(N, G6_SQUARE), "$\\omega^2+\\overline{\\omega}^2$을 $(\\omega+\\overline{\\omega})^2$으로 계산해 $g(2)=1$로 보았다."],
          [-v, "$g(1)$부터 $g(6)$까지의 값의 부호를 모두 거꾸로 썼다."],
          ...(m >= 2 ? ([[v - 6, `묶음의 수를 $${m - 1}$개로 하나 적게 셌다.`]] as const) : []),
          [v + 6, `묶음의 수를 $${m + 1}$개로 하나 많게 셌다.`],
        ],
        place,
      ),
      steps: [
        `${QUAD_MINUS} ${conjText(-1)}`,
        "$g(1)=1$, $g(2)=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=-1$이고, $\\overline{\\omega}^3=-1$이므로 $g(3)=-2$이다. $\\omega^{n+3}=-\\omega^{n}$, $\\overline{\\omega}^{n+3}=-\\overline{\\omega}^{n}$이므로 $g(n+3)=-g(n)$이고, $g(1)$부터 $g(6)$까지는 차례로 $1$, $-1$, $-2$, $-1$, $1$, $2$이며 $g(n+6)=g(n)$이다.",
        "$g(1)$부터 $g(6)$까지의 합은 $0$이므로, $0$ 이상의 정수 $j$에 대하여 $(6j+1)g(1)+\\cdots+(6j+6)g(6)=6j\\times 0+(1-2-6-4+5+12)=6$이다. 곧 여섯 항씩 묶은 합은 모두 $6$이다.",
        t
          ? `$${N}=6\\times ${m}+${t}$이므로 묶음 $${m}$개의 합은 $${6 * m}$이고, 남는 항은 $${terms}=${v - 6 * m}$이다.`
          : `$${N}=6\\times ${m}$이므로 묶음 $${m}$개의 합은 $${6 * m}$이다.`,
        t ? `따라서 구하는 값은 $${6 * m}${sgn(v - 6 * m)}=${v}$이다.` : `따라서 구하는 값은 $${v}$이다.`,
      ],
    };
  },
  check([N, N2]) {
    need(Number(N) === Number(N2), "끝 번호가 다릅니다.");
    const total = (w: Sum) => {
      const bars: Sum[] = [];
      powers(conj(w), Number(N), (p) => bars.push(p));
      let s = 0;
      powers(w, Number(N), (p, k) => {
        s += k * whole(plus(p, bars[k - 1]));
      });
      return n(s);
    };
    return res(bothOmega("x^2-x+1=0", total), [n(Number(N))]);
  },
});

const pairsSummingToMinusOne = spec({
  key: "ordered-pairs-with-two-powers-summing-to-minus-one",
  format: "단답형",
  difficulty: "심화상",
  title: "x²-x+1=0의 근의 두 거듭제곱의 합이 -1인 순서쌍의 개수",
  ability: "problem_solving",
  plan: "$\\omega^3=-1$에서 $\\omega^{n}$이 여섯 값 $1$, $\\omega$, $\\omega-1$, $-1$, $-\\omega$, $1-\\omega$를 되풀이함을 밝히고, 두 값의 합이 $-1$이 되려면 $\\omega$의 계수가 지워져야 함을 써서 가능한 짝을 모두 따진다.",
  why: "여섯 값을 $a+b\\omega$ 꼴로 정리하는 판단, 복소수가 서로 같을 조건으로 짝을 가르는 판단, 순서쌍의 차례까지 세는 판단이 함께 든다.",
  concepts: [2, 1],
  pre: [PRE.complexEqual, PRE.iCycle],
  prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 할 때, $\\omega^{m}+\\omega^{n}=-1$을 만족시키는 $@$ 이하의 두 자연수 $m$, $n$의 순서쌍 $(m, n)$의 개수를 구하시오.`,
  args: [],
  more: {
    domain: "끝 N은 8~40",
    when: "답은 6으로 나눈 나머지가 2인 수와 4인 수의 개수를 곱해 두 배 한 것이다.",
    branch: "나머지가 2, 4인 수의 개수가 같음 / 다름",
    load: "N 40 이하(검산이 순서쌍 N²개를 센다)",
    each: () => spread(span(8, 40).map((N) => [N]), "x18-pairs-minus-one"),
    twin: (N: number) => `${2 * cnt(N, 2, 6) * cnt(N, 4, 6)}`,
    // 갈래가 둘이라 갈래마다 절반(둘)까지 — 넷
    count: 4,
  },
  make(N: number) {
    const [c2, c4] = [cnt(N, 2, 6), cnt(N, 4, 6)];
    const v = 2 * c2 * c4;
    return {
      branch: c2 === c4 ? "나머지가 2, 4인 수의 개수가 같음" : "나머지가 2, 4인 수의 개수가 다름",
      slots: [N],
      answer: `$${v}$`,
      steps: [
        `${QUAD_MINUS} 양변을 제곱하면 $\\omega^6=1$이다.`,
        "$\\omega^2=\\omega-1$이므로 $\\omega^{n}$은 $n$을 $6$으로 나눈 나머지가 $0$, $1$, $2$, $3$, $4$, $5$일 때 차례로 $1$, $\\omega$, $\\omega-1$, $-1$, $-\\omega$, $1-\\omega$이다.",
        "$\\omega$는 허수이므로, 두 값의 합 $a+b\\omega$($a$, $b$는 실수)가 $-1$이려면 $b=0$, $a=-1$이어야 한다. 두 값이 모두 실수인 $1$, $-1$이면 합은 $2$, $0$, $-2$ 가운데 하나라서 $-1$이 아니다.",
        "$\\omega$의 계수가 지워지려면 하나는 $\\omega$, $\\omega-1$ 가운데에서, 다른 하나는 $-\\omega$, $1-\\omega$ 가운데에서 골라야 한다. 네 짝의 합은 $0$, $1$, $-1$, $0$이고, $-1$인 것은 $(\\omega-1)+(-\\omega)$뿐이다. 곧 $m$, $n$을 $6$으로 나눈 나머지가 하나는 $2$, 다른 하나는 $4$이다.",
        `$${N}$ 이하에서 $6$으로 나눈 나머지가 $2$인 수는 $${c2}$개, $4$인 수는 $${c4}$개이고, $m$, $n$의 차례를 바꾼 것도 따로 세므로 구하는 개수는 $2\\times ${c2}\\times ${c4}=${v}$이다.`,
      ],
    };
  },
  check([N]) {
    const count = (w: Sum) => {
      const list: Sum[] = [];
      powers(w, Number(N), (p) => list.push(p));
      let c = 0;
      for (const a of list) for (const b of list) if (same(plus(a, b), n(-1))) c++;
      return n(c);
    };
    return res(bothOmega("x^2-x+1=0", count), [n(Number(N))]);
  },
});

export const x18Extra: readonly HighSpec[] = [
  conjugatePowerSum,
  conjugateEqualsNext,
  normOfPowerPolynomial,
  negativePowerSum,
  weightedPowerPairs,
  pairsSummingToMinusOne,
];
