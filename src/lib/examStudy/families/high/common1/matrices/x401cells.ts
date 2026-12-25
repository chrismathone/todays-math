/**
 * HC10401 행렬 — 확장 판의 새 구조 둘째 묶음(총괄 기준 «차시 750 안팎» · 2026-12-24 저녁).
 *
 * 공개 · 확장 유형과 결정적인 판단이 다른 것만 둔다. 앞 단원과 잇는 것(통합)은 그 판단 없이 풀리는 조건을 거른다.
 * 통과한 98문항이 글자까지 그대로이도록, 정답 번호를 나누어 쓰는 객관식은 두지 않고 차시의 맨 뒤에 붙인다.
 * - 심화중 단답 omega-entries-count: ω³=1 이라 성분의 값이 지수를 3으로 나눈 나머지로 정해진다(통합 — 허근 ω).
 * - 심화하 단답 binary-row-count: 행마다 1을 놓을 열을 고르는 수를 조건에 따라 곱의 법칙 · 순열 · 여사건으로 센다(통합 — 경우의 수).
 * - 심화상 단답 ones-rows-count: 1 이 k 개인 0 · 1 행렬에서 비는 행(과 열)이 없는 것을 여사건 · 포함배제로 센다(통합 — 조합).
 * - 심화중 서술 wrong-value-slip: 학생이 낸 틀린 값에서 세 가지 잘못 읽기 가운데 어느 것인지 거꾸로 가린다(잘못 고치기).
 * - 기본 서술 const-entries-equal: 성분의 식에 상수 c 가 든 A 와 x · y · c 로 쓴 B 가 같을 때, c 를 정하는 성분을 골라 푼다.
 * - 심화상 서술 entry-quad-param: 성분의 크기 비교가 이차부등식과 일차부등식이 되고, 정수의 개수가 정해지도록 하는
 *   상수의 범위를 거꾸로 세운다(통합 — 이차부등식 · 역조건).
 * 행렬의 연산(덧셈 · 실수배 · 곱셈)은 쓰지 않는다. 검산은 모두 성분을 직접 계산한다.
 */
import { coef, E, eq, int, need, put, res, type Sum } from "../../check";
import { fitJosa as J, spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { readM } from "./check";
import { at, linT, mat, row, sgn, sumT } from "./kit";
import { putIJ } from "./m01a";
import {
  COMBINATION,
  FACTOR,
  INEQUALITY,
  OMEGA,
  PERMUTATION,
  PRODUCT_RULE,
  QUAD_INEQUALITY,
  SUM_RULE,
  VALUE,
  VIETA,
} from "./names";
import { digits } from "./xkit";
import { steadyTest, sturdy, withTest } from "./x402cells";

const mod3 = (v: number) => ((v % 3) + 3) % 3;
/** 음수는 괄호로 */
const wrapN = (v: number) => (v < 0 ? `(${v})` : `${v}`);
const OMEGA_T = ["1", "\\omega", "\\omega^2"];
const SIZE = /^(\d+)\\times (\d+)$/;

/* ── 심화중 단답형 ───────────────────────────────────────────────────── */

/** 지수: 0 은 pi+qj, 1 은 pij, 2 는 i²+qj */
const expAt = (kind: number, p: number, q: number) => (i: number, j: number) =>
  kind === 1 ? p * i * j : kind === 2 ? i * i + q * j : p * i + q * j;
function omegaCount(
  m: number,
  nn: number,
  kind: number,
  p: number,
  q: number,
  r: number,
) {
  const at = expAt(kind, p, q);
  let N = 0;
  for (const i of span(1, m))
    for (const j of span(1, nn)) if (mod3(at(i, j)) === r) N++;
  return N;
}

/**
 * 통합(허근 ω, 공통수학1 Ⅱ): 공개한 matrix-from-formula · positive-entries-count 는 성분을 하나씩 계산한다. 이 구조는
 * ω³=1 이라 ω^n 이 n 을 3으로 나눈 나머지로만 정해지고 1, ω, ω² 가 서로 다르다는 것을 써서, 지수의 나머지로 센다.
 * 결정적인 판단은 «성분의 값 → 지수의 나머지»다. 지수가 i, j 의 일차식인지 곱인지, i 의 제곱이 드는지에 따라 세는 길이 갈린다.
 */
const omegaEntriesCount = spec({
  key: "omega-entries-count",
  format: "단답형",
  difficulty: "심화중",
  title: "ω의 거듭제곱으로 정한 성분 가운데 한 값인 것의 개수",
  ability: "problem_solving",
  plan: "ω³=1이므로 ω의 거듭제곱의 값은 지수를 3으로 나눈 나머지로 정해진다. 행마다 지수를 3으로 나눈 나머지가 구하는 값의 것인 열을 찾아 센다.",
  why: "ω^n의 값이 n을 3으로 나눈 나머지로만 정해지고 1, ω, ω²가 서로 다르다는 것을 써서, 지수의 나머지로 세어야 한다.",
  concepts: [1, 2],
  pre: [OMEGA],
  prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 하자. $@$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=\\omega^{@}$일 때, 행렬 $A$의 성분 가운데 $@$인 것의 개수를 구하시오.`,
  args: [],
  more: {
    domain:
      "m×n 은 2~7 × 3~7, 지수는 pi+qj · pij · i²+qj(p, q 는 3의 배수가 아닌 1~5), 구하는 값은 1 · ω · ω²",
    when: "구하는 개수가 1 이상이고 성분의 수보다 작으며, 지수의 계수를 빠뜨린 셈 · 나머지 1과 2를 뒤바꾼 셈 · 곱과 합을 바꾼 셈의 답이 모두 정답과 다르다.",
    // 한 계수가 3의 배수인 일차식은 그 계수의 부호를 바꾸어도 답이 같아(변조를 못 막는다) 두지 않았다.
    branch: "지수가 i, j 의 일차식 / 지수가 i, j 의 곱 / 지수에 i 의 제곱",
    load: "ω³=1 과 «1, ω, ω² 가 서로 다르다»의 판단, 행마다 나머지 세기",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("omega-entries-count", t, 6, 15);
        const kind = d[2] % 3;
        // 재검토: 잘못 센 셋을 거르면 작은 행렬에는 곱(pij)이 남지 않는다(4×4 에서도 합으로 센 답과 같다) — 7행 · 7열까지 둔다.
        return [
          (d[0] % 6) + 2,
          (d[1] % 5) + 3,
          kind,
          [1, 2, 4, 5][d[3] % 4],
          [1, 2, 4, 5][d[4] % 4],
          d[5] % 3,
        ] as [number, number, number, number, number, number];
      }),
    test: (
      m: number,
      nn: number,
      kind: number,
      p: number,
      q: number,
      r: number,
    ) => {
      const N = omegaCount(m, nn, kind, p, q, r);
      // 재검토(2026-12-24 밤): 잘못 센 셋의 답이 정답과 같으면 그 판단 없이도 맞는다 — 거른다.
      const count = (at: (i: number, j: number) => number, rr: number) => {
        let n = 0;
        for (const i of span(1, m))
          for (const j of span(1, nn)) if (mod3(at(i, j)) === rr) n++;
        return n;
      };
      const bare =
        kind === 1
          ? (i: number, j: number) => i * j
          : kind === 2
            ? (i: number, j: number) => i * i + j
            : (i: number, j: number) => i + j;
      const swapOp =
        kind === 1
          ? (i: number, j: number) => p * i + p * j
          : kind === 2
            ? (i: number, j: number) => q * i * i * j
            : (i: number, j: number) => p * q * i * j;
      return (
        ((N < 1 || N >= m * nn) && "개수가 맞지 않음") ||
        (count(bare, r) === N && "계수를 빠뜨려도 답이 같다") ||
        (r !== 0 &&
          count(expAt(kind, p, q), 3 - r) === N &&
          "나머지 1과 2를 뒤바꿔도 답이 같다") ||
        (count(swapOp, r) === N && "곱과 합을 바꿔도 답이 같다")
      );
    },
    // i 와 j(행과 열)를 바꾼 것, ω 와 ω² 를 바꾼 것(지수의 부호를 바꾼 것)은 같은 문항이다. 지수의 모양 · 계수의 나머지 ·
    // 행렬의 꼴 · 구하는 나머지를 그 둘로 접은 것을 열쇠로 한다.
    // 지수가 일차식이거나 제곱이 든 것은 구하는 값(1 · ω · ω²)만 바꾸어도 행마다 나머지를 세는 셈이 같아 하나로 본다.
    // 곱(pij)은 1 이면 «i 나 j 가 3의 배수», ω · ω² 이면 «ij 의 나머지»로 세는 길이 달라 값을 열쇠에 둔다.
    // 재검토: 세는 합동식(지수 ≡ 나머지, 양변에 2를 곱한 것 · i 와 j 를 바꾼 것은 같은 식)이 같은 두 문항도 막는다 — 행렬의
    // 꼴과 상관없이 둘째 열쇠로 둔다.
    twin: (
      m: number,
      nn: number,
      kind: number,
      p: number,
      q: number,
      r: number,
    ) => [
      kind === 2
        ? [2, m, nn].join(",")
        : [1, 2]
            .flatMap((s) => [
              [
                kind,
                mod3(s * p),
                mod3(kind ? 0 : s * q),
                m,
                nn,
                kind ? Math.min(mod3(s * r), 1) : "-",
              ].join(","),
              [
                kind,
                mod3(kind ? s * p : s * q),
                mod3(kind ? 0 : s * p),
                nn,
                m,
                kind ? Math.min(mod3(s * r), 1) : "-",
              ].join(","),
            ])
            .sort()[0],
      kind === 2
        ? `c2:${mod3(q)},${r}`
        : kind === 1
          ? [1, 2].map((s) => `c1:${mod3(s * p)},${mod3(s * r)}`).sort()[0]
          : [1, 2]
              .flatMap((s) => [
                `c0:${mod3(s * p)},${mod3(s * q)},${mod3(s * r)}`,
                `c0:${mod3(s * q)},${mod3(s * p)},${mod3(s * r)}`,
              ])
              .sort()[0],
    ],
    // 변조(행이나 열을 하나 늘림 · 계수를 1 늘림)에도 답이 바뀌는 조건이 곱 넷 · 일차식 둘 · 제곱 하나라, 갈래 상한(절반)에 맞춰 여섯.
    count: 6,
  },
  make(m: number, nn: number, kind: number, p: number, q: number, r: number) {
    const expT =
      kind === 1
        ? `${p === 1 ? "" : p}ij`
        : kind === 2
          ? `i^2+${q === 1 ? "" : q}j`
          : linT([p, q, 0], "i", "j");
    const at = expAt(kind, p, q);
    const N = omegaCount(m, nn, kind, p, q, r);
    const rows = span(1, m).map((i) => ({
      i,
      js: span(1, nn).filter((j) => mod3(at(i, j)) === r),
      ex:
        kind === 1
          ? linT([0, p * i, 0], "i", "j")
          : linT([0, q, kind === 2 ? i * i : p * i], "i", "j"),
    }));
    const tell = ({ i, js, ex }: (typeof rows)[number]) =>
      js.length
        ? `$i=${i}$이면 지수는 $${ex}$이므로 $j=${js.join(", ")}$의 $${js.length}$개`
        : `$i=${i}$이면 지수는 $${ex}$이므로 맞는 $j$는 $0$개`;
    return {
      branch: [
        "지수가 i, j 의 일차식",
        "지수가 i, j 의 곱",
        "지수에 i 의 제곱",
      ][kind],
      slots: [`${m}\\times ${nn}`, expT, OMEGA_T[r]],
      answer: `$${N}$`,
      steps: [
        `$\\omega^3=1$이므로 $\\omega^n$의 값은 $n$을 $3$으로 나눈 나머지가 $0$, $1$, $2$일 때 각각 $1$, $\\omega$, $\\omega^2$이다. $\\omega$는 허수이므로 $\\omega\\ne 1$이고, $\\omega^2=1$이면 $\\omega=\\omega^3\\div\\omega^2=1$이 되므로 $\\omega^2\\ne 1$이다. 또 $\\omega^2=\\omega$이면 $\\omega=1$이므로 $\\omega^2\\ne\\omega$이다. 곧 세 값은 서로 다르다.`,
        J(
          `따라서 $a_{ij}=${OMEGA_T[r]}$인 것은 지수 $${expT}$를 $3$으로 나눈 나머지가 $${r}$인 $(i, j)$이고, $i$는 $1$부터 $${m}$까지, $j$는 $1$부터 $${nn}$까지이다.`,
        ),
        J(`행마다 세면 ${rows.map(tell).join(", ")}이다.`),
        // 맞는 j 가 없는 행(0)은 더하지 않는다(«0을 더함»).
        (() => {
          const cs = rows.map((x) => x.js.length).filter(Boolean);
          return cs.length > 1
            ? `따라서 구하는 개수는 $${cs.join("+")}=${N}$이다.`
            : `따라서 구하는 개수는 $${N}$이다.`;
        })(),
      ],
    };
  },
  check([size, ex, target]) {
    const s = SIZE.exec(String(size));
    need(!!s, "행렬의 꼴을 읽을 수 없습니다.");
    const [m, nn] = [Number(s![1]), Number(s![2])];
    need(m <= 8 && nn <= 8, "행렬이 큽니다.");
    const t = String(target);
    const tm = /^\\omega(?:\^\{?(\d+)\}?)?$/.exec(t);
    need(t === "1" || !!tm, "구하는 값을 읽을 수 없습니다.");
    const r = t === "1" ? 0 : mod3(tm![1] ? Number(tm![1]) : 1);
    const e = E(String(ex));
    // 성분마다 지수를 직접 계산해 나머지를 견준다.
    let N = 0;
    for (const i of span(1, m))
      for (const j of span(1, nn))
        if (mod3(int(put(put(e, "i", i), "j", j))) === r) N++;
    return res(N);
  },
});

/* ── 심화하 단답형 ───────────────────────────────────────────────────── */

// 재검토(2026-12-24 밤): 조건이 없는 것은 곱의 법칙 한 번으로 끝나 «서로 같은 두 행이 있는»으로 바꾸고, (1, 1) 성분이 1인 것은
// 순열의 첫 단계만 뺀 꼴이라 «(1, 1) 성분이 0»으로 바꾸었다. 이중 부정(«1이 없는 열이 없는»)은 풀어 쓴다.
const RULE = [
  "서로 같은 두 행이 있는",
  "각 열에 $1$이 많아야 하나씩 있는",
  "$(1, 1)$ 성분이 $0$이고 각 열에 $1$이 많아야 하나씩 있는",
  "각 열에 $1$이 적어도 하나씩 있는",
];
const RULE_NAME = [
  "같은 두 행이 있음(곱의 법칙 · 여사건)",
  "열마다 많아야 하나(순열)",
  "한 성분이 0(순열 · 여사건)",
  "빈 열이 없음(여사건)",
];

/** 행마다 1을 놓을 열을 모두 늘어놓고 조건을 직접 따져 센다. */
function binaryCount(m: number, nn: number, rule: number) {
  let N = 0;
  for (let code = 0; code < nn ** m; code++) {
    const cols = span(0, m - 1).map((i) => Math.floor(code / nn ** i) % nn);
    const used = span(0, nn - 1).map((c) => cols.filter((x) => x === c).length);
    const ok =
      (rule === 0 && used.some((u) => u >= 2)) ||
      (rule === 1 && used.every((u) => u <= 1)) ||
      (rule === 2 && cols[0] !== 0 && used.every((u) => u <= 1)) ||
      (rule === 3 && used.every((u) => u >= 1));
    if (ok) N++;
  }
  return N;
}

/**
 * 통합(경우의 수, 공통수학1 Ⅲ): 공개 · 확장의 세는 유형(ordered-distinct-entries-count · entry-difference-count ·
 * equal-pair-sums-count)은 성분의 크기 조건을 센다. 이 구조는 «m×n 행렬»에서 행이 m 개 · 열이 n 개임을 읽고, 행마다 1 을
 * 놓을 열을 고르는 것으로 바꾸어 조건에 따라 곱의 법칙 · 순열 · 여사건으로 센다. 결정적인 판단은 «행렬 → 행마다 열 고르기»다.
 * 행렬의 꼴만 바뀐 것은 세는 식이 같아 하나로 본다(조건이 열쇠 — 넷).
 */
const binaryRowCount = spec({
  key: "binary-row-count",
  format: "단답형",
  difficulty: "심화하",
  title: "성분이 0 또는 1이고 행마다 1이 하나인 행렬의 개수",
  ability: "problem_solving",
  plan: "행이 m개, 열이 n개임을 읽고, 행마다 1을 놓을 열 하나를 고르는 것으로 바꾸어 조건에 맞게 곱의 법칙, 순열, 여사건으로 센다.",
  why: "행렬을 «행마다 1을 놓을 열을 고르는 것»으로 바꾸어 읽고, 열에 대한 조건이 고르는 방법을 어떻게 줄이는지 따져야 한다.",
  concepts: [1],
  pre: [PRODUCT_RULE, PERMUTATION],
  prompt: RULE.map(
    (rule) =>
      `$@$ 행렬 $A$의 성분은 모두 $0$ 또는 $1$이고, 각 행에는 $1$이 꼭 하나씩 있다. ${rule} 행렬 $A$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "m×n 은 2~4 × 2~4. 같은 두 행 · 열에 많아야 하나인 조건은 m≤n, 빈 열이 없는 조건은 n=2 · m≥3",
    when: "개수가 4 이상이다(같은 두 행이 있는 조건은 m≤n 이라 늘 성립하지 않는다).",
    branch: RULE_NAME.join(" / "),
    load: "행렬의 꼴 읽기, 곱의 법칙 · 순열 · 여사건 가운데 하나",
    each: () =>
      span(0, 1999).map((t) => {
        const d = digits("binary-row-count", t, 3, 12);
        return [(d[0] % 3) + 2, (d[1] % 3) + 2, d[2] % 4] as [
          number,
          number,
          number,
        ];
      }),
    test: (m: number, nn: number, rule: number) =>
      (rule !== 3 && m > nn && "열이 모자람") ||
      (rule === 3 && (nn !== 2 || m < 3) && "빈 열 조건은 2열 · 3행 이상") ||
      (binaryCount(m, nn, rule) < 4 && "개수가 작다"),
    // 행렬의 꼴만 바뀐 것은 세는 식이 같다 — 조건을 열쇠로 한다.
    // «같은 두 행이 있는» 것은 «열마다 많아야 하나»의 여사건이라, 두 문항이 같은 꼴이면 한 문항의 답에서 다른 답이 바로 나온다 — 꼴도 막는다.
    twin: (m: number, nn: number, rule: number) =>
      rule <= 1 ? [`${rule}`, `perm:${m},${nn}`] : [`${rule}`],
    count: 4,
  },
  make(m: number, nn: number, rule: number) {
    const N = binaryCount(m, nn, rule);
    // 순열의 수는 곱으로 풀어 쓴다(«{}_{n}\mathrm{P}_{r}» 의 빈 묶음은 표기 검사에 걸린다).
    const permT = (a: number, b: number) =>
      span(0, b - 1)
        .map((i) => a - i)
        .join("\\times ");
    const P = binaryCount(m, nn, 1);
    const rest = binaryCount(m - 1, nn - 1, 1);
    const restT = m === 2 ? `${nn - 1}` : `${permT(nn - 1, m - 1)}=${rest}`;
    const work = [
      `두 행이 같다는 것은 두 행이 $1$을 같은 열에 놓았다는 뜻이다. 행마다 $1$을 놓을 열을 고르는 방법은 곱의 법칙에 의해 $${nn}^${m}=${nn ** m}$가지이고, 그 가운데 서로 같은 두 행이 없는 것은 행마다 서로 다른 열을 고른 순열의 수 $${permT(nn, m)}=${P}$가지이다. 따라서 $${nn ** m}-${P}=${N}$이다.`,
      `행마다 $1$을 놓을 열을 고르되 서로 다른 열이어야 하므로, $${nn}$개의 열에서 $${m}$개를 골라 차례로 놓는 순열의 수 $${permT(nn, m)}=${N}$이다.`,
      `각 열에 $1$이 많아야 하나씩 있는 것은 행마다 서로 다른 열을 고른 순열의 수 $${permT(nn, m)}=${P}$가지이다. 그 가운데 $(1, 1)$ 성분이 $1$인 것은 첫째 행이 첫째 열로 정해지고 ${m === 2 ? `남은 한 행이 나머지 $${nn - 1}$개의 열 가운데 하나를 고르는` : `남은 $${m - 1}$개의 행이 나머지 $${nn - 1}$개의 열에서 서로 다른 열을 고르는`} $${restT}$가지이다. 따라서 $${P}-${rest}=${N}$이다.`,
      `행마다 $1$을 놓을 열을 고르는 방법은 모두 $2^${m}=${2 ** m}$가지이고, 그 가운데 $1$이 하나도 없는 열이 있는 것은 모든 행이 같은 열을 고른 $2$가지이다. 따라서 $2^${m}-2=${N}$이다.`,
    ];
    return {
      branch: RULE_NAME[rule],
      form: rule,
      slots: [`${m}\\times ${nn}`],
      answer: `$${N}$`,
      steps: [
        `$${m}\\times ${nn}$ 행렬은 행이 $${m}$개, 열이 $${nn}$개이다. 각 행에 $1$이 꼭 하나씩 있으므로, 행렬 $A$ 하나는 행마다 $1$을 놓을 열 하나씩을 고르는 방법 하나와 짝지어진다.`,
        work[rule],
        `따라서 구하는 행렬 $A$의 개수는 $${N}$이다.`,
      ],
    };
  },
  check([size], form) {
    const s = SIZE.exec(String(size));
    need(!!s, "행렬의 꼴을 읽을 수 없습니다.");
    const [m, nn] = [Number(s![1]), Number(s![2])];
    need(m <= 5 && nn <= 5, "행렬이 큽니다.");
    return res(binaryCount(m, nn, form));
  },
});

/* ── 심화상 서술형 ───────────────────────────────────────────────────── */

/** 정수가 꼭 N 개이도록 하는 k 의 범위 lo < k ≤ hi 와 그 정수들 */
function quadParam(al: number, be: number, c: number, c0: number, N: number) {
  const C = Math.abs(c);
  // c>0: β−N−1 < (k−c₀)/c ≤ β−N  ⇒ c₀+c(β−N−1) < k ≤ c₀+c(β−N)
  // c<0: α+N ≤ (c₀−k)/|c| < α+N+1 ⇒ c₀−|c|(α+N+1) < k ≤ c₀−|c|(α+N)
  const inner = c > 0 ? [be - N - 1, be - N] : [al + N, al + N + 1];
  const [lo, hi] =
    c > 0
      ? [c0 + c * (be - N - 1), c0 + c * (be - N)]
      : [c0 - C * (al + N + 1), c0 - C * (al + N)];
  const ks = span(lo + 1, hi);
  return { lo, hi, ks, S: ks.reduce((s, k) => s + k, 0), inner };
}

/**
 * 첫째 조건 (x−α)(x−β) < 0 (strict1 이 아니면 ≤ 0) 과 둘째 조건 cx+c₀ ≥ k (incl2 가 아니면 >) 를 함께 만족시키는 정수 x 가
 * 꼭 N 개인 정수 k 의 합 — 등호를 잘못 붙인 답을 직접 센다.
 */
function kSum(
  al: number,
  be: number,
  c: number,
  c0: number,
  N: number,
  strict1: boolean,
  incl2: boolean,
) {
  let S = 0;
  for (let k = -200; k <= 200; k++) {
    let n = 0;
    for (let x = al - 1; x <= be + 1; x++) {
      const q = (x - al) * (x - be);
      const lin = c * x + c0;
      if ((strict1 ? q < 0 : q <= 0) && (incl2 ? lin >= k : lin > k)) n++;
    }
    if (n === N) S += k;
  }
  return S;
}

/** 성분 s 를 «ax²+bx+c+dk» 의 수로 읽는다(그 꼴이 아니면 던진다 — 변조로 지수가 바뀐 글은 거절된다). */
function quadOf(s: Sum) {
  const at = (x: number, k: number) => int(put(put(s, "x", x), "k", k));
  const c = at(0, 0);
  const d = at(0, 1) - c;
  const [p1, m1] = [at(1, 0), at(-1, 0)];
  const a = (p1 + m1) / 2 - c;
  const b = (p1 - m1) / 2;
  const f = (x: number, k: number) => a * x * x + b * x + c + d * k;
  for (const [x, k] of [
    [2, 0],
    [3, 2],
    [-2, -1],
  ])
    need(f(x, k) === at(x, k), "성분이 이차식이 아닙니다.");
  return f;
}

/**
 * 통합(이차부등식 · 일차부등식, 공통수학1 Ⅱ)과 역조건: 공개 · 확장 유형 가운데 성분의 크기를 견주는 것은
 * positive-count-parameter(양수인 성분의 개수 · 일차) · symmetric-entry-range-extremes(범위의 끝 값)이다. 이 구조는 두 성분의
 * 크기 비교가 이차부등식과 일차부등식이 되고, 그 공통부분의 정수가 꼭 N 개이도록 하는 상수 k 의 범위를 거꾸로 세운다.
 * 결정적인 판단은 «개수가 N 개 ⇔ 경계가 두 정수 사이의 어디에 있어야 하는가(끝 값의 포함)»다. 일차 조건이 이차부등식의
 * 구간을 자르지 않는 조건(N 이 구간의 정수 전부)은 그 판단이 필요 없어 거른다.
 */
const entryQuadParam = spec({
  key: "entry-quad-param",
  format: "서술형",
  difficulty: "심화상",
  title: "성분의 크기 비교로 정한 정수의 개수가 주어질 때의 상수",
  ability: "reasoning",
  plan: "(1, 1) 성분 < (1, 2) 성분을 이차부등식으로 풀어 정수의 후보를 정하고, (2, 1) 성분 ≥ (2, 2) 성분을 x에 대한 일차부등식으로 풀어 경계를 k로 나타낸 뒤, 정수가 꼭 N개가 되도록 경계가 놓일 범위를 세워 k의 범위를 구한다.",
  why: "정수의 개수가 N개라는 조건을 «경계가 어느 두 정수 사이에 있어야 하는가»로 바꾸고, 경계가 정수일 때 그 정수가 드는지(부등호의 등호)까지 따져야 k의 범위의 끝이 정해진다.",
  concepts: [1],
  pre: [QUAD_INEQUALITY, INEQUALITY],
  // 재검토(2026-12-24 밤): 어떤 k 를 더하는지 발문에 밝힌다.
  prompt: `정수 $k$에 대하여 행렬 $A=@$의 $(1, 1)$ 성분이 $(1, 2)$ 성분보다 작고, $(2, 1)$ 성분이 $(2, 2)$ 성분보다 크거나 같은 정수 $x$의 개수가 $@$가 되도록 하는 모든 정수 $k$의 값의 합을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "두 근 α<β 는 −5~3 과 α+4~α+7, (1, 2) 성분은 b₁x+b₀(−4~4), (2, 1) 성분은 cx+c₀(c 는 ±2 · ±3, c₀ 는 −5~5), N 은 1~(구간의 정수 수−1)",
    when: "N 이 구간의 정수 수보다 작고(일차 조건이 구간을 자른다), 구하는 합이 0 이 아니며, 성분의 계수의 절댓값이 40 이하이고, 두 조건의 등호를 바꾸거나 한쪽 등호를 빠뜨린 답이 정답과 다르다.",
    // 재검토(2026-12-24 밤): x 의 계수가 ±1 이면 둘째 조건이 처음부터 x≥k 꼴이라 심화상에 못 미치고, 두 조건의 등호를 바꿔 붙여도
    // 정답이 나온다 — 절댓값 2 · 3 만 둔다.
    branch:
      "x의 계수가 양수 · k가 2개 / 양수 · k가 3개 / 음수 · k가 2개 / 음수 · k가 3개",
    load: "이차부등식 하나, 음수로 나눌 수 있는 일차부등식 하나, 경계의 범위, 정수 k 의 합",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("entry-quad-param", t, 7, 11);
        const al = (d[0] % 9) - 5;
        const be = al + (d[1] % 4) + 4;
        const c = [-3, -2, 2, 3][d[4] % 4];
        const N = (d[6] % (be - al - 2)) + 1;
        return [al, be, (d[2] % 9) - 4, (d[3] % 9) - 4, c, d[5] - 5, N] as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ];
      }),
    test: (
      al: number,
      be: number,
      b1: number,
      b0: number,
      c: number,
      c0: number,
      N: number,
    ) => {
      const { S } = quadParam(al, be, c, c0, N);
      return (
        ((N < 1 || N >= be - al - 1) && "일차 조건이 구간을 자르지 않음") ||
        (S === 0 && "합이 0") ||
        ([b1 - (al + be), b0 + al * be].some((v) => Math.abs(v) > 40) &&
          "계수가 크다") ||
        // 재검토: 두 조건의 등호를 서로 바꾼 답, 한쪽 등호를 빠뜨리거나 더 붙인 답이 정답과 같으면 등호를 따지지 않아도 된다.
        ([
          [false, false],
          [true, false],
          [false, true],
        ].some(([s1, i2]) => kSum(al, be, c, c0, N, s1, i2) === S) &&
          "등호를 잘못 붙여도 답이 같다")
      );
    },
    // 두 근과 경계를 같은 정수만큼 옮긴 것은 같은 문항이다 — 계수의 부호와 크기(k 의 개수와 부등호의 방향), 남길 정수가
    // 하나인지를 열쇠로 한다.
    twin: (
      al: number,
      be: number,
      b1: number,
      b0: number,
      c: number,
      c0: number,
      N: number,
    ) => `${Math.sign(c)}|${Math.abs(c)}|${N === 1 ? 1 : 2}`,
    count: 6,
  },
  make(
    al: number,
    be: number,
    b1: number,
    b0: number,
    c: number,
    c0: number,
    N: number,
  ) {
    const a1 = b1 - (al + be);
    const a0 = b0 + al * be;
    const { lo, hi, ks, S, inner } = quadParam(al, be, c, c0, N);
    const e11 = linT([1, a1, a0], "x^2", "x");
    const e12 = linT([b1, 0, b0], "x");
    const e21 = linT([c, 0, c0], "x");
    const quad = linT([1, -(al + be), al * be], "x^2", "x");
    const fac =
      al === 0
        ? `x(x${sgn(-be)})`
        : be === 0
          ? `x(x${sgn(-al)})`
          : `(x${sgn(-al)})(x${sgn(-be)})`;
    const L = be - al - 1;
    const xs = span(al + 1, be - 1);
    const C = Math.abs(c);
    // 경계: c>0 이면 x ≥ (k−c₀)/c, c<0 이면 x ≤ (c₀−k)/|c|
    const kc = linT([1, 0, -c0], "k");
    const numT = c > 0 ? kc : c0 ? `${c0}-k` : "-k";
    const qT = C === 1 ? numT : `\\frac{${numT}}{${C}}`;
    const lineT = c > 0 ? `x\\ge ${qT}` : `x\\le ${qT}`;
    const [u, w] = inner;
    const boundT = c > 0 ? `${u}<${qT}\\le ${w}` : `${u}\\le ${qT}<${w}`;
    const wrongBound = `${u}\\le ${qT}\\le ${w}`;
    const keep = c > 0 ? xs.slice(L - N) : xs.slice(0, N);
    const [inT, outT] = c > 0 ? [w, u] : [u, w];
    const sumT =
      ks.length > 1
        ? `${ks.map((k, i) => (i && k < 0 ? `(${k})` : `${k}`)).join("+")}=${S}`
        : `${S}`;
    const ops = [
      C === 1 ? "" : `각 변에 $${C}$을 곱하고`,
      c > 0 && c0 ? `$${c0}$을 더하면` : c > 0 ? "" : "정리하면",
    ]
      .filter(Boolean)
      .join(" ");
    return {
      branch: `x의 계수가 ${c > 0 ? "양수" : "음수"}, k가 ${C}개`,
      slots: [
        mat([
          [e11, e12],
          [e21, "k"],
        ]),
        N,
      ],
      answer: `$${S}$`,
      steps: [
        `두 조건은 $${e11}<${e12}$와 $${e21}\\ge k$이다.`,
        row(
          J(
            `첫째 조건을 정리하면 $${quad}<0$, 곧 $${fac}<0$이므로 $${al}<x<${be}$이다. 이 범위의 정수는 $${xs.join(", ")}$의 $${L}$개이다.`,
          ),
          `이차부등식을 세웠으나 해를 바르게 구하지 못했다.`,
          [
            J(
              `$y=${quad}$의 그래프가 $x$축보다 아래에 있는 범위로 읽어도 $${al}<x<${be}$이다.`,
            ),
            `${al}<x<${be}`,
          ],
          [
            J(`$${fac}<0$의 해를 $x<${al}$ 또는 $x>${be}$로 놓았다.`),
            `x<${al}`,
          ],
          `${al}<x<${be}`,
        ),
        row(
          J(
            `${
              `${linT([c, 0, 0], "x")}\\ge ${kc}` === lineT
                ? `둘째 조건은 $${lineT}$이다.`
                : `둘째 조건에서 $${linT([c, 0, 0], "x")}\\ge ${kc}$이므로${c < 0 ? ` 양변을 음수 $${c}$로 나누면 부등호의 방향이 바뀌어` : ""} $${lineT}$이다.`
            } 정수가 꼭 $${N}$개이려면 $${keep.join(", ")}$만 들어야 하므로 경계는 $${boundT}$를 만족시켜야 한다. 경계가 $${inT}$와 같을 때는 등호가 있어 그 정수가 들고, 경계가 $${outT}$ ${c > 0 ? "이하로 내려가면" : "이상으로 올라가면"} 정수 $${outT}$가 더 들어 개수가 $${N + 1}$ 이상이 된다.`,
          ),
          J(
            `일차부등식을 풀었으나 정수가 꼭 $${N}$개가 되는 경계의 범위를 바르게 세우지 못했다.`,
          ),
          [
            // 재검토: 후보 정수를 (2, 1) 성분에 바로 넣어 k 의 범위를 얻는 풀이도 이 기준의 점수를 받는다.
            J(
              `조건에 맞는 정수를 ${c > 0 ? "큰" : "작은"} 쪽부터 $${N}$개 고르면 $${keep.join(", ")}$이므로, 경계가 $${inT}$보다 ${c > 0 ? "크지 않고" : "작지 않고"} $${outT}$보다 ${c > 0 ? "커야" : "작아야"} 한다고 세워도 $${boundT}$이다. 후보 정수를 $(2, 1)$ 성분에 바로 넣어 $x=${inT}$일 때 $${c * inT + c0}\\ge k$, $x=${outT}$일 때 $${c * outT + c0}<k$로 놓고 $${lo}<k\\le ${hi}$를 얻어도 이 기준의 점수를 준다.`,
            ),
            boundT,
          ],
          [`경계의 두 끝 값을 모두 넣어 $${wrongBound}$로 놓았다.`, wrongBound],
          boundT,
        ),
        row(
          J(
            // 경계가 곧 k 이면(계수 1 · 상수 0) «$4<k\le 5$에서 $4<k\le 5$» 로 되풀이된다 — 그때는 범위를 바로 쓴다.
            `${
              boundT === `${lo}<k\\le ${hi}`
                ? `$k$의 범위는 $${lo}<k\\le ${hi}$이다.`
                : `$${boundT}$에서 ${ops ? `${ops} ` : ""}$${lo}<k\\le ${hi}$이다.`
            } ${
              ks.length === 1
                ? `이 범위의 정수 $k$는 $${ks[0]}$ 하나이므로 구하는 합은 $${S}$이다.`
                : `이 범위의 정수 $k$는 $${ks.join(", ")}$이므로 그 합은 $${sumT}$이다.`
            }`,
          ),
          `$k$의 범위를 구했으나 끝 값을 잘못 넣어 정수 $k$를 잘못 골랐다.`,
          [
            J(
              ks.length === 1
                ? `$${lo}$보다 크고 $${hi}$보다 크지 않은 정수는 $${hi}$뿐이라고 읽어도 된다.`
                : `$k$의 범위의 정수는 $${lo}$보다 크고 $${hi}$보다 크지 않은 $${C}$개이므로 $${ks.join(", ")}$을 더해 $${S}$을 얻어도 된다.`,
            ) +
              // 재검토: 끝 값의 등호를 잘못 붙인 한 번의 실수를 기준 2 와 3 에서 두 번 깎지 않는다.
              " 앞 기준에서 경계의 끝 값에 등호를 잘못 붙였더라도, 그 범위로 정수 $k$를 바르게 골라 더했으면 이 기준의 점수를 준다.",
            S,
          ],
          [J(`$k=${lo}$까지 넣어 합을 $${S + lo}$으로 구했다.`), S + lo],
          S,
        ),
        `따라서 구하는 모든 정수 $k$의 값의 합은 $${S}$이다.`,
      ],
    };
  },
  check([a, count]) {
    const A = readM(String(a));
    const N = int(String(count));
    // 성분을 직접 계산해 정수 x 마다 두 조건을 따진다.
    const [f11, f12, f21, f22] = A.flat().map(quadOf);
    const good = (k: number) =>
      span(-40, 40).filter(
        (x) => f11(x, k) < f12(x, k) && f21(x, k) >= f22(x, k),
      );
    const ks = span(-120, 120).filter((k) => good(k).length === N);
    need(ks.length > 0 && ks.length < 10, "k가 맞지 않습니다.");
    // 첫째 조건만의 정수 — 두 근은 그 양 끝의 바깥 정수다.
    const first = span(-40, 40).filter((x) => f11(x, 0) < f12(x, 0));
    need(first.length > 0, "첫째 조건의 정수가 없습니다.");
    const [al, be] = [first[0] - 1, first[first.length - 1] + 1];
    need(
      f11(al, 0) === f12(al, 0) && f11(be, 0) === f12(be, 0),
      "두 근이 정수가 아닙니다.",
    );
    const c = int(coef(A[1][0], "x", 1));
    const xs = good(ks[0]);
    const inner =
      c > 0 ? [xs[0] - 1, xs[0]] : [xs[xs.length - 1], xs[xs.length - 1] + 1];
    const S = ks.reduce((s, k) => s + k, 0);
    return res(S, [al, be], inner, [S]);
  },
});

/* ── 응용 단답형 ─────────────────────────────────────────────────────── */

const ROUTE_ASK = [
  "행렬 $A$의 모든 성분의 합",
  "행렬 $A$의 $(1, 1)$ 성분, $(2, 2)$ 성분, $(3, 3)$ 성분의 합",
  "행렬 $A$의 제$1$행의 모든 성분의 합",
];
const ROUTE_NAME = ["모든 성분의 합", "대각선 성분의 합", "한 행의 성분의 합"];

/** 두 마을 사이의 길의 수 r(i, j) 로, 다른 마을 한 곳을 거쳐 가는 방법의 수 a_ij 를 직접 센다. */
function routeMatrix(a: number, b: number, c: number) {
  const r = [
    [0, a, b],
    [a, 0, c],
    [b, c, 0],
  ];
  return span(0, 2).map((i) =>
    span(0, 2).map((j) =>
      span(0, 2)
        .filter((k) => k !== i && k !== j)
        .reduce((s, k) => s + r[i][k] * r[k][j], 0),
    ),
  );
}
const routeAsk = (A: number[][], form: number) =>
  form === 0
    ? A.flat().reduce((s, v) => s + v, 0)
    : form === 1
      ? A[0][0] + A[1][1] + A[2][2]
      : A[0].reduce((s, v) => s + v, 0);

/**
 * 통합(경우의 수 — 합의 법칙 · 곱의 법칙, 공통수학1 Ⅲ)과 실생활: 공개 · 확장의 실생활 유형(tournament-wins · table-with-swapped-roles)은
 * 표의 수를 그대로 성분으로 읽고, 길 유형(roads-figure-matrix · roads-balanced-count)은 바로 잇는 길을 그림에서 읽는다. 이 구조는 성분이 «세는 것»으로 정의되어, 거쳐 가는 마을마다 길을 차례로 고르는 곱의 법칙과
 * 거쳐 갈 마을이 여럿일 때(되돌아오는 대각선 성분)의 합의 법칙을 함께 써야 한다. 결정적인 판단은 «i ≠ j 이면 거쳐 갈 마을이
 * 하나뿐, i = j 이면 둘»이다. 무엇을 묻는지(모든 성분 · 대각선 · 한 행)에 따라 세는 성분과 식이 갈린다.
 */
const routeEntriesCount = spec({
  key: "route-entries-count",
  format: "단답형",
  difficulty: "응용",
  title: "한 마을을 거쳐 가는 방법의 수를 성분으로 하는 행렬",
  ability: "problem_solving",
  plan: "i ≠ j 이면 거쳐 갈 마을은 남은 한 곳이라 두 길의 수를 곱하고, i = j 이면 다른 두 마을 가운데 하나를 거쳐 되돌아오므로 두 경우를 더한다.",
  why: "성분이 «방법의 수»로 정의되어, 거쳐 가는 마을을 정한 뒤 길을 차례로 고르는 곱의 법칙과 거쳐 갈 마을이 둘인 경우의 합의 법칙을 함께 써야 한다.",
  concepts: [1, 4],
  pre: [SUM_RULE, PRODUCT_RULE],
  prompt: ROUTE_ASK.map(
    (ask) =>
      `세 마을 $\\mathrm{P}_1$, $\\mathrm{P}_2$, $\\mathrm{P}_3$에서 $\\mathrm{P}_1$과 $\\mathrm{P}_2$ 사이에는 길이 $@$개, $\\mathrm{P}_1$과 $\\mathrm{P}_3$ 사이에는 길이 $@$개, $\\mathrm{P}_2$와 $\\mathrm{P}_3$ 사이에는 길이 $@$개 있고, 다른 길은 없다. $3\\times 3$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 마을 $\\mathrm{P}_i$에서 출발하여 다른 마을 한 곳을 거쳐 마을 $\\mathrm{P}_j$에 도착하는 방법의 수라 할 때, ${ask}을 구하시오. (단, 같은 길을 다시 지나도 되고, $i=j$이면 출발한 마을로 되돌아온다.)`,
  ),
  args: [],
  more: {
    domain: "길의 수는 2~6 의 서로 다른 수",
    when: "세 길의 수가 서로 다르다.",
    branch: ROUTE_NAME.join(" / "),
    load: "성분 아홉(또는 셋)의 곱의 법칙 · 합의 법칙과 그 합",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("route-entries-count", t, 4, 5);
        return [d[0] + 2, d[1] + 2, d[2] + 2, d[3] % 3] as [
          number,
          number,
          number,
          number,
        ];
      }),
    test: (a: number, b: number, c: number) =>
      new Set([a, b, c]).size < 3 && "길의 수가 같다",
    // 마을의 이름을 바꾼 것, 길의 수를 모두 같은 수배 한 것은 같은 문항이다: 제1행을 묻는 것은 P₁ 에 닿는 두 길이 맞바뀌어도 같다.
    twin: (a: number, b: number, c: number, form: number) => {
      const g = [a, b, c].reduce((x, y) => {
        let [p, q] = [x, y];
        while (q) [p, q] = [q, p % q];
        return p;
      });
      const v =
        form === 2
          ? [...[a, b].sort((x, y) => x - y), c]
          : [a, b, c].sort((x, y) => x - y);
      return `${form}|${v.map((x) => x / g).join(",")}`;
    },
    count: 6,
  },
  make(a: number, b: number, c: number, form: number) {
    const A = routeMatrix(a, b, c);
    const v = routeAsk(A, form);
    const off = `$i\\ne j$이면 거쳐 갈 마을은 남은 한 곳뿐이므로 $a_{12}=a_{21}=${b}\\times ${c}=${b * c}$, $a_{13}=a_{31}=${a}\\times ${c}=${a * c}$, $a_{23}=a_{32}=${a}\\times ${b}=${a * b}$이다.`;
    const diag = `$i=j$이면 다른 두 마을 가운데 한 곳을 거쳐 같은 두 마을 사이의 길로 되돌아오므로, 거쳐 가는 마을마다 길의 수를 제곱하고 합의 법칙으로 더하면 $a_{11}=${a}^2+${b}^2=${A[0][0]}$, $a_{22}=${a}^2+${c}^2=${A[1][1]}$, $a_{33}=${b}^2+${c}^2=${A[2][2]}$이다.`;
    const diag11 = `$a_{11}$은 $\\mathrm{P}_2$ 또는 $\\mathrm{P}_3$을 거쳐 같은 두 마을 사이의 길로 되돌아오는 방법의 수이므로, 길의 수를 제곱하고 합의 법칙으로 더하면 $a_{11}=${a}^2+${b}^2=${A[0][0]}$이다.`;
    const off1 = `$a_{12}$, $a_{13}$은 거쳐 갈 마을이 남은 한 곳뿐이므로 $a_{12}=${b}\\times ${c}=${A[0][1]}$, $a_{13}=${a}\\times ${c}=${A[0][2]}$이다.`;
    const tail = [
      `모든 성분의 합은 $${A[0][0]}+${A[1][1]}+${A[2][2]}+2\\times (${b * c}+${a * c}+${a * b})=${v}$이다.`,
      `$(1, 1)$ 성분, $(2, 2)$ 성분, $(3, 3)$ 성분의 합은 $${A[0][0]}+${A[1][1]}+${A[2][2]}=${v}$이다.`,
      `제$1$행의 성분의 합은 $${A[0][0]}+${A[0][1]}+${A[0][2]}=${v}$이다.`,
    ];
    return {
      branch: ROUTE_NAME[form],
      form,
      slots: [a, b, c],
      answer: `$${v}$`,
      steps: [
        `$a_{ij}$는 거쳐 갈 마을 $\\mathrm{P}_k$를 정한 뒤 $\\mathrm{P}_i$에서 $\\mathrm{P}_k$로 가는 길과 $\\mathrm{P}_k$에서 $\\mathrm{P}_j$로 가는 길을 차례로 고르는 방법의 수이므로, 곱의 법칙으로 센다.`,
        ...(form === 1 ? [diag] : form === 2 ? [diag11, off1] : [off, diag]),
        tail[form],
        `따라서 구하는 값은 $${v}$이다.`,
      ],
    };
  },
  check([a, b, c], form) {
    const [x, y, z] = [a, b, c].map((s) => int(E(String(s))));
    need(
      [x, y, z].every((v) => v > 0 && v <= 20),
      "길의 수가 맞지 않습니다.",
    );
    return res(routeAsk(routeMatrix(x, y, z), form));
  },
});

/* ── 심화상 단답형 ───────────────────────────────────────────────────── */

const choose = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let v = 1;
  for (let i = 0; i < k; i++) v = (v * (n - i)) / (i + 1);
  return Math.round(v);
};

/** 1 인 성분이 꼭 k 개인 m×n 의 0 · 1 행렬 가운데 조건에 맞는 것을 자리를 모두 늘어놓아 센다. cond 0 은 행, 1 은 행과 열. */
function onesCount(m: number, n: number, k: number, cond: number) {
  let N = 0;
  for (let code = 0; code < 2 ** (m * n); code++) {
    const bits = span(0, m * n - 1).map((p) => (code >> p) & 1);
    if (bits.reduce((s, v) => s + v, 0) !== k) continue;
    const rowOk = span(0, m - 1).every((i) =>
      span(0, n - 1).some((j) => bits[i * n + j]),
    );
    const colOk = span(0, n - 1).every((j) =>
      span(0, m - 1).some((i) => bits[i * n + j]),
    );
    if (rowOk && (cond === 0 || colOk)) N++;
  }
  return N;
}

const ONES_RULE = [
  "각 행에 $1$이 적어도 하나씩 있는",
  "각 행과 각 열에 $1$이 적어도 하나씩 있는",
];
const ONES_SIZE = [
  [2, 3],
  [2, 4],
  [2, 5],
  [3, 3],
  [3, 4],
  [4, 3],
];

/**
 * 통합(경우의 수 — 조합 · 여사건, 공통수학1 Ⅲ): binary-row-count 는 행마다 1 이 꼭 하나라 «행마다 열 고르기»로 센다. 이 구조는
 * 1 의 개수가 정해지고 행(과 열)이 비지 않아야 해, 전체 조합에서 비는 행이 있는 것을 빼되 두 행이 함께 비는 것을 두 번 뺀 만큼
 * 더하거나(포함과 배제), 2행이면 열마다 «위 · 아래 · 둘 다»로 나누어 센다. 결정적인 판단은 «비는 행이 있는 것을 빼면 겹친 것이
 * 두 번 빠진다»와 «1 이 둘인 열의 수 = k − n» 이다.
 */
// 처음에 객관식으로 지었더니 통과한 객관식 둘(equal-quadratic-pick~2 · equal-diagonal-natural-pairs~2)의 문항이 바뀌었다 —
// 이 차시는 «같은 수» 열쇠 때문에 새 구조를 먼저 고르고, 객관식의 정답 번호 수(`places`)는 차시 전체가 나누어 쓴다. 단답형으로 둔다.
const onesRowsCount = spec({
  key: "ones-rows-count",
  format: "단답형",
  difficulty: "심화상",
  title: "1의 개수가 정해진 행렬에서 빈 행이 없는 것의 개수",
  ability: "problem_solving",
  plan: "전체 조합의 수에서 1이 없는 행이 있는 것을 빼고, 두 행이 함께 비는 것은 다시 더한다. 2행에서 열의 조건까지 있으면 1이 둘인 열의 수를 먼저 구한다.",
  why: "«적어도 하나»는 여사건으로 세는데, 비는 행을 하나씩 빼면 두 행이 함께 비는 것이 두 번 빠지므로 다시 더해야 한다.",
  concepts: [1],
  pre: [COMBINATION, SUM_RULE],
  prompt: ONES_RULE.map(
    (rule) =>
      `$@$ 행렬 $A$의 성분은 모두 $0$ 또는 $1$이고, $1$인 성분은 꼭 $@$개이다. ${rule} 행렬 $A$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "행 조건은 3×3 · 3×4 · 4×3 이고 1 의 개수는 행의 수 초과, 행과 열 조건은 2×3 · 2×4 · 2×5 이고 1 의 개수는 열의 수 초과",
    when: "비는 행이 있을 수 있고(조건이 쓰인다), 세 행이 함께 비지 않는다.",
    branch:
      "한 행이 비는 것만 뺌 / 두 행이 함께 비는 것을 더함 / 2행에서 열마다 경우 나누기",
    load: "조합의 수 셋 안팎과 여사건, 또는 조합 · 곱의 법칙",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("ones-rows-count", t, 3, 12);
        const cond = d[0] % 3 === 0 ? 1 : 0;
        const [m, n] = cond ? [2, (d[1] % 3) + 3] : ONES_SIZE[d[1] % 6];
        const k = (d[2] % (m * n - m)) + m;
        return [m, n, k, cond] as [number, number, number, number];
      }),
    test: (m: number, n: number, k: number, cond: number) =>
      (cond === 1 &&
        (m !== 2 || k < n || k >= 2 * n) &&
        "열 조건은 2행 · n ≤ k < 2n") ||
      // 1 의 개수가 행(열)의 수와 같으면 행(열)마다 꼭 하나라 곱의 법칙 한 번으로 끝난다(열은 binary-row-count 의 전치와 같다).
      (k === (cond ? n : m) && "행이나 열마다 1 이 꼭 하나") ||
      (cond === 0 && m === 2 && "2행이면 한 행이 비는 것만 빼면 끝난다") ||
      (cond === 0 &&
        choose((m - 1) * n, k) === 0 &&
        "비는 행이 있을 수 없다") ||
      (cond === 0 &&
        m >= 4 &&
        choose((m - 3) * n, k) > 0 &&
        "세 행이 함께 빈다") ||
      (onesCount(m, n, k, cond) > 999 && "개수가 크다") ||
      // 조건을 빼거나(빈 행 · 빈 열을 따지지 않음) 비는 행을 고르는 수를 곱하지 않은 셈이 정답과 같으면 그 판단이 필요 없다.
      ([
        choose(m * n, k),
        choose(m * n, k) - choose((m - 1) * n, k),
        cond ? onesCount(m, n, k, 0) : -1,
      ].includes(onesCount(m, n, k, cond)) &&
        "잘못 센 답이 정답과 같다"),
    // 행과 열 조건은 전치해도 같다(2행만 둔다). 행 조건은 꼴과 1 의 개수가 셈을 정한다.
    twin: (m: number, n: number, k: number, cond: number) =>
      `${cond}|${m}|${n}|${k}`,
    count: 8,
  },
  make(m: number, n: number, k: number, cond: number) {
    const v = onesCount(m, n, k, cond);
    const mn = m * n;
    const T = choose(mn, k);
    if (cond === 0) {
      const C1 = choose((m - 1) * n, k);
      const C2 = m >= 3 ? choose((m - 2) * n, k) : 0;
      const pairs = choose(m, 2);
      const add = pairs * C2;
      need(T - m * C1 + add === v, "포함과 배제가 맞지 않습니다.");
      return {
        branch: add ? "두 행이 함께 비는 것을 더함" : "한 행이 비는 것만 뺌",
        form: cond,
        slots: [`${m}\\times ${n}`, k],
        answer: `$${v}$`,
        steps: [
          `$${m}\\times ${n}$ 행렬의 성분은 $${mn}$개이므로, $1$인 성분 $${k}$개의 자리를 고르는 방법은 $${mn}$개에서 $${k}$개를 고르는 조합의 수 $${T}$가지이다.`,
          `이 가운데 $1$이 하나도 없는 행이 있는 것을 뺀다. 비는 행을 하나 고르는 $${m}$가지마다 남은 $${(m - 1) * n}$개의 자리에서 $${k}$개를 고르는 $${C1}$가지이므로 $${m}\\times ${C1}=${m * C1}$가지이다.`,
          m === 2
            ? `두 행이 모두 비면 $1$이 하나도 없으므로, 두 번 뺀 것은 없다.`
            : C2
              ? `그런데 두 행이 함께 비는 것은 위에서 두 번 뺐으므로 다시 더한다. 두 행을 고르는 $${pairs}$가지마다 남은 $${(m - 2) * n}$개의 자리에서 $${k}$개를 고르는 $${C2}$가지이므로 $${pairs}\\times ${C2}=${add}$가지이다.`
              : `두 행이 함께 비면 남은 자리가 $${(m - 2) * n}$개뿐이라 $1$을 $${k}$개 놓을 수 없으므로, 두 번 뺀 것은 없다.`,
          `따라서 구하는 개수는 $${T}-${m * C1}${add ? `+${add}` : ""}=${v}$이다.`,
        ],
      };
    }
    const d = k - n;
    const pick = choose(n, d);
    const free = 2 ** (n - d);
    const base = pick * free;
    need(base - (d ? 0 : 2) === v, "열마다 나눈 셈이 맞지 않습니다.");
    return {
      branch: "2행에서 열마다 경우 나누기",
      form: cond,
      slots: [`${m}\\times ${n}`, k],
      answer: `$${v}$`,
      steps: [
        `각 열에 $1$이 적어도 하나 있어야 하므로, 열마다 $1$은 위 · 아래 가운데 한 곳에 있거나 두 곳에 다 있다. $1$이 $${k}$개, 열이 $${n}$개이므로 $1$이 둘인 열은 $${k}-${n}=${d}$개이다.`,
        d
          ? `$1$이 둘인 열을 고르는 방법은 $${n}$개의 열에서 $${d}$개를 고르는 조합의 수 $${pick}$가지이고, 나머지 $${n - d}$개의 열은 $1$을 위 · 아래 가운데 어디에 둘지 $2$가지씩이므로 ${n - d === 1 ? "$2$가지" : `$2^${n - d}=${free}$가지`}이다. 곱의 법칙에 의해 $${pick}\\times ${free}=${base}$가지이다.`
          : `$1$이 둘인 열은 없고, 모든 열은 $1$을 위 · 아래 가운데 어디에 둘지 $2$가지씩이므로 $2^${n}=${free}$가지이다.`,
        d
          ? `$1$이 둘인 열이 있으므로 두 행에는 모두 $1$이 있다.`
          : `그런데 모든 열이 위에만 두거나 아래에만 둔 $2$가지는 한 행이 비므로 뺀다.`,
        `따라서 구하는 개수는 $${d ? `${pick}\\times ${free}` : `2^${n}-2`}=${v}$이다.`,
      ],
    };
  },
  check([size, k], form) {
    const s = SIZE.exec(String(size));
    need(!!s, "행렬의 꼴을 읽을 수 없습니다.");
    const [m, n] = [Number(s![1]), Number(s![2])];
    need(m * n <= 15, "행렬이 큽니다.");
    return res(onesCount(m, n, int(E(String(k))), form));
  },
});

/* ── 심화중 서술형 ───────────────────────────────────────────────────── */

const SLIP_MARK = ["(가)", "(나)", "(다)"];
const SLIP_NAME = ["(i, j) 를 바꾸어 읽음", "i=j 에 첫째 식", "두 식을 바꿈"];
/** 두 경우로 정한 3×3 행렬. slip 0 은 (i, j) 를 바꾸어 읽음, 1 은 i=j 에도 첫째 식, 2 는 두 식을 바꿈, −1 은 바르게. */
function slipGrid(
  f1: (i: number, j: number) => number,
  f2: (i: number, j: number) => number,
  slip: number,
) {
  const right = (i: number, j: number) => (i < j ? f1(i, j) : f2(i, j));
  const at = (i: number, j: number) =>
    slip === 0
      ? right(j, i)
      : slip === 1
        ? i <= j
          ? f1(i, j)
          : f2(i, j)
        : slip === 2
          ? i < j
            ? f2(i, j)
            : f1(i, j)
          : right(i, j);
  return span(1, 3).map((i) => span(1, 3).map((j) => at(i, j) + 0));
}
/** 행렬에서 제k행(line 0) 또는 제k열(line 1)의 성분 */
const lineOf = (A: number[][], line: number, k: number) =>
  line ? A.map((r) => r[k - 1]) : A[k - 1];
const total3 = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);

/**
 * 잘못 고치기(거꾸로): 공개한 piecewise-entries-sum 은 경우를 나눈 식으로 성분을 계산한다. 이 구조는 학생이 얻은 틀린 값을 주고,
 * 세 가지 잘못 읽기((i, j) 를 바꾸어 읽음 · 경계 i=j 에 다른 식 · 두 식을 바꿈) 가운데 어느 것이 그 값을 내는지 거꾸로 가린 뒤
 * 바른 값을 구하게 한다. 결정적인 판단은 «잘못 읽기마다 바뀌는 성분이 어디인가»다 — (가)는 행과 열이 뒤바뀌고(제k행 → 제k열),
 * (나)는 대각선 성분 하나만, (다)는 대각선 밖의 성분과 대각선 성분이 함께 바뀐다. 네 값이 서로 다른 조건만 쓴다.
 */
const wrongValueSlip = spec({
  key: "wrong-value-slip",
  format: "서술형",
  difficulty: "심화중",
  title: "틀린 값에서 잘못 읽은 곳을 찾고 바른 성분의 합 구하기",
  ability: "reasoning",
  plan: "제k행(열)의 성분을 바르게 구해 합을 낸 뒤, 세 가지 잘못 읽기대로 다시 계산해 학생의 값과 같은 것을 고른다.",
  why: "잘못 읽기마다 바뀌는 성분이 다르므로(행과 열이 뒤바뀜 · 대각선 성분 하나 · 경우가 통째로 바뀜), 하나씩 계산해 학생의 값과 맞대어야 한다.",
  concepts: [2],
  pre: [VALUE],
  prompt: ["행", "열"].map(
    (line) =>
      `$3\\times 3$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=\\begin{cases} @ & (i<j) \\\\ @ & (i\\ge j) \\end{cases}$이다. 한 학생이 구한 행렬 $A$의 제$@$${line}의 모든 성분의 합은 $@$이다. 이 학생은 덧셈과 곱셈은 바르게 했으나 다음 세 가지 가운데 꼭 한 가지를 잘못했다. (가) $(i, j)$ 성분을 제$j$행 제$i$열의 성분으로 읽었다. (나) $i=j$일 때에도 $i<j$일 때의 식을 썼다. (다) 두 경우의 식을 서로 바꾸어 썼다. 학생이 한 잘못을 찾고, 행렬 $A$의 제$@$${line}의 모든 성분의 합을 바르게 구하는 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "첫째 식 pi+qj(p 는 1~3, q 는 ±1~3), 둘째 식 ri+sj(r 는 1~4, s 는 ±1~3), 묻는 줄은 제1~3행 · 제1~3열, 학생의 잘못은 (가) · (나) · (다) 가운데 하나",
    when: "바른 값과 세 가지 잘못 읽기의 값 넷이 서로 다르다(학생의 값으로 잘못이 하나로 정해진다).",
    branch: SLIP_NAME.join(" / "),
    load: "성분 세 개의 계산을 네 번(바르게 · 세 가지 잘못), 값 맞대기",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("wrong-value-slip", t, 7, 12);
        const signed = [-3, -2, -1, 1, 2, 3];
        return [
          (d[0] % 3) + 1,
          signed[d[1] % 6],
          (d[2] % 4) + 1,
          signed[d[3] % 6],
          d[4] % 2,
          (d[5] % 3) + 1,
          d[6] % 3,
        ] as [number, number, number, number, number, number, number];
      }),
    test: (
      p: number,
      q: number,
      r: number,
      s: number,
      line: number,
      k: number,
      slip: number,
    ) => {
      const f1 = (i: number, j: number) => p * i + q * j;
      const f2 = (i: number, j: number) => r * i + s * j;
      const v = [-1, 0, 1, 2].map((e) =>
        total3(lineOf(slipGrid(f1, f2, e), line, k)),
      );
      return (
        (new Set(v).size < 4 && "네 값이 서로 같은 것이 있음") ||
        // 두 식이 같은 꼴(계수가 같음)이면 경우를 나눈 뜻이 없다.
        (p === r && q === s && "두 식이 같음") ||
        (v.some((x) => x === 0) && "값이 0") ||
        (slip < 0 && "잘못이 없음")
      );
    },
    // 묻는 줄이 행인지 열인지는 전치로 바뀌므로 하나로 본다. 학생의 잘못 · 몇째 줄(대각선 성분이 줄의 앞 · 가운데 · 끝)을 열쇠로 한다.
    twin: (
      p: number,
      q: number,
      r: number,
      s: number,
      line: number,
      k: number,
      slip: number,
    ) => `${slip}|${k}`,
    count: 6,
  },
  make(
    p: number,
    q: number,
    r: number,
    s: number,
    line: number,
    k: number,
    slip: number,
  ) {
    const f1T = linT([p, q, 0], "i", "j");
    const f2T = linT([r, s, 0], "i", "j");
    const f1 = (i: number, j: number) => p * i + q * j;
    const f2 = (i: number, j: number) => r * i + s * j;
    const [A, T, B, X] = [-1, 0, 1, 2].map((e) => slipGrid(f1, f2, e));
    const [S, vT, vB, vX] = [A, T, B, X].map((g) => total3(lineOf(g, line, k)));
    const W = [vT, vB, vX][slip];
    const L = line ? "열" : "행";
    const O = line ? "행" : "열";
    // 줄의 (i, j)
    const cells = span(1, 3).map(
      (t) => (line ? [t, k] : [k, t]) as [number, number],
    );
    const show = (i: number, j: number, useFirst: boolean) => {
      return `${at("a", i, j)}=${putIJ(useFirst ? f1T : f2T, i, j)}=${useFirst ? f1(i, j) : f2(i, j)}`;
    };
    const rightCells = cells.map(([i, j]) => show(i, j, i < j)).join("$, $");
    const sumOf = (vs: readonly number[]) => `${sumT(vs)}=${total3(vs)}`;
    const tLine = lineOf(T, line, k);
    const bLine = lineOf(B, line, k);
    const xLine = lineOf(X, line, k);
    const diag = k;
    return {
      branch: SLIP_NAME[slip],
      form: line,
      slots: [f1T, f2T, k, W, k],
      answer: `$${S}$`,
      steps: [
        `$a_{ij}$는 제$i$행 제$j$열의 성분이므로, 제$${k}$${L}의 성분은 ${cells.map(([i, j]) => `$${at("a", i, j)}$`).join(", ")}이고 행의 번호와 열의 번호를 견주어 식을 고른다.`,
        row(
          J(
            `$${rightCells}$이므로 바른 값은 $${sumOf(lineOf(A, line, k))}$이다.`,
          ),
          `성분을 구했으나 경우를 나누는 조건에 맞지 않는 식을 넣었다.`,
          [
            J(
              `행렬 $A=${mat(A)}$를 모두 쓴 뒤 제$${k}$${L}을 읽어 더해도 $${S}$이다.`,
            ),
            S,
          ],
          [
            J(`제$${k}$${L} 대신 제$${k}$${O}의 성분을 더해 $${vT}$로 구했다.`),
            vT,
          ],
          S,
        ),
        row(
          J(
            `(가)대로 읽으면 학생이 쓴 제$${k}$${L}은 바른 행렬의 제$${k}$${O}이 되어 그 합은 $${sumOf(tLine)}$이다. (나)대로 하면 대각선 성분 $${at("a", diag, diag)}$만 $${f1T}$로 바뀌어 합은 $${sumOf(bLine)}$이다. (다)대로 하면 성분마다 다른 경우의 식이 들어가 합은 $${sumOf(xLine)}$이다. 학생의 값 $${W}$와 같은 것은 ${SLIP_MARK[slip]}뿐이므로 학생은 ${SLIP_MARK[slip]}의 잘못을 했다.`,
          ),
          `세 가지 잘못 가운데 일부만 계산해 보아 학생의 잘못을 하나로 정하지 못했다.`,
          [
            J(
              `바른 값을 먼저 구한 뒤 학생의 값과의 차 $${W - S}$를 세 가지 잘못의 차 $${[vT, vB, vX].map((v) => v - S).join("$, $")}$와 차례로 견주어 ${SLIP_MARK[slip]}를 골라도 된다.`,
            ),
            SLIP_MARK[slip],
          ],
          [
            `학생의 값을 ${SLIP_MARK[(slip + 1) % 3]}의 잘못으로 보았다.`,
            SLIP_MARK[(slip + 1) % 3],
          ],
          SLIP_MARK[slip],
        ),
        J(
          `곧 학생의 값 $${W}$는 바른 값 $${S}$에서 ${SLIP_MARK[slip]}의 잘못으로 ${slip === 1 ? "대각선 성분 하나가" : slip === 0 ? "행과 열이 뒤바뀌어 성분이" : "경우마다 식이 바뀌어 성분이"} 달라진 값이다.`,
        ),
        `따라서 학생의 잘못은 ${SLIP_MARK[slip]}이고, 행렬 $A$의 제$${k}$${L}의 모든 성분의 합은 $${S}$이다.`,
      ],
    };
  },
  check([e1, e2, kk, w, k2], form) {
    const k = int(String(kk));
    need(
      k >= 1 && k <= 3 && String(k2) === String(kk),
      "줄의 번호가 알맞지 않습니다.",
    );
    const [g1, g2] = [E(String(e1)), E(String(e2))];
    const f1 = (i: number, j: number) => int(put(put(g1, "i", i), "j", j));
    const f2 = (i: number, j: number) => int(put(put(g2, "i", i), "j", j));
    // 성분을 직접 계산해 바른 값과 세 가지 잘못의 값을 낸다.
    const [S, vT, vB, vX] = [-1, 0, 1, 2].map((e) =>
      total3(lineOf(slipGrid(f1, f2, e), form, k)),
    );
    const W = int(String(w));
    need(new Set([S, vT, vB, vX]).size === 4, "값이 서로 같은 것이 있습니다.");
    need(
      [vT, vB, vX].filter((v) => v === W).length === 1,
      "학생의 값이 잘못 하나로 정해지지 않습니다.",
    );
    return res(S, [S], [vT, vB, vX]);
  },
});

/* ── 심화중 단답형(둘째) ─────────────────────────────────────────────── */

const VIETA_FORM = [
  "\\alpha^{i}+\\beta^{j}",
  "\\alpha^{i}\\beta^{j}",
  "\\alpha^{i+j}+\\beta^{i+j}",
  "\\alpha^{i}+\\beta^{j}",
];
const VIETA_SIZE = [2, 2, 2, 3];
const VIETA_NAME = [
  "2×2 · 거듭제곱의 합",
  "2×2 · 거듭제곱의 곱",
  "2×2 · 지수가 i+j",
  "3×3 · 거듭제곱의 합",
];
/** α+β=s, αβ=t 일 때 αⁿ+βⁿ */
const powSum = (s: number, t: number, n: number): number =>
  n === 0 ? 2 : n === 1 ? s : s * powSum(s, t, n - 1) - t * powSum(s, t, n - 2);
function vietaTotal(f: number, s: number, t: number) {
  const P = (n: number) => powSum(s, t, n);
  return f === 0
    ? 2 * (P(1) + P(2))
    : f === 1
      ? t * (1 + s + t)
      : f === 2
        ? P(2) + 2 * P(3) + P(4)
        : 3 * (P(1) + P(2) + P(3));
}

/**
 * 통합(이차방정식의 근과 계수의 관계, 공통수학1 Ⅱ): 성분이 두 근 α, β 의 거듭제곱으로 정해진다. 두 근은 무리수이거나 허수라
 * 하나씩 구해 넣는 길은 막혀 있고, 모든 성분의 합이 α, β 의 대칭식이 됨을 보고 α+β, αβ 로 나타내야 한다. 결정적인 판단은
 * «합을 대칭식으로 묶기»다 — 합의 꼴(거듭제곱의 합 · 곱 · 지수 i+j · 3×3)에 따라 쓰는 곱셈 공식의 변형이 다르다.
 */
const vietaEntriesSum = spec({
  key: "vieta-entries-sum",
  format: "단답형",
  difficulty: "심화중",
  title: "두 근의 거듭제곱으로 정한 성분의 합",
  ability: "problem_solving",
  plan: "모든 성분의 합을 α, β 의 대칭식으로 묶은 뒤, 근과 계수의 관계로 α+β, αβ 를 넣어 곱셈 공식의 변형으로 계산한다.",
  why: "두 근이 무리수 · 허수라 하나씩 구해 넣지 않고, 성분의 합이 대칭식이 됨을 보아 α+β, αβ 로 나타내야 한다.",
  concepts: [2],
  pre: [VIETA],
  prompt: `이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 하자. $@$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$일 때, 행렬 $A$의 모든 성분의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "x²−sx+t=0(s 는 ±1~5, t 는 ±1~6, 판별식이 제곱수가 아님), 성분은 α^i+β^j · α^iβ^j · α^{i+j}+β^{i+j}(2×2) · α^i+β^j(3×3)",
    when: "두 근이 유리수가 아니고(판별식이 제곱수가 아님), 합의 절댓값이 999 이하이며, α²+β² 을 (α+β)² 으로 잘못 본 답이 정답과 다르다.",
    branch: VIETA_NAME.join(" / "),
    load: "대칭식으로 묶기, 근과 계수의 관계, 곱셈 공식의 변형(거듭제곱의 합 둘 ~ 넷)",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("vieta-entries-sum", t, 3, 12);
        const S = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5][d[0] % 10];
        const T = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6][d[1] % 12];
        return [S, T, d[2] % 4] as [number, number, number];
      }),
    test: (s: number, t: number, f: number) => {
      const D = s * s - 4 * t;
      const v = vietaTotal(f, s, t);
      // α²+β² 을 (α+β)² 로 본 잘못: t 를 0 으로 본 셈과 같지 않게 — 곱의 꼴은 αβ 를 직접 쓰므로 그 잘못을 2αβ 를 빼지 않은 것으로 센다.
      const slip = f === 1 ? t * (1 + s) : vietaTotal(f, s, 0);
      return (
        (D >= 0 && Number.isInteger(Math.sqrt(D)) && "두 근이 유리수") ||
        (Math.abs(v) > 999 && "합이 크다") ||
        (v === 0 && "합이 0") ||
        (slip === v && "잘못 본 답이 같다") ||
        // 거듭제곱의 합이 0 이면 풀이에 «0을 더함»이 생긴다.
        ([2, 3, 4].some(
          (k) =>
            (f === 2 || k < 4) && (f !== 1 || k < 2) && powSum(s, t, k) === 0,
        ) &&
          "거듭제곱의 합이 0") ||
        (f === 1 && 1 + s + t === 0 && "1+α+β+αβ 가 0")
      );
    },
    // 계수만 다른 것은 같은 문항이다 — 합의 꼴(갈래)이 열쇠다.
    twin: (s: number, t: number, f: number) => `${f}`,
    count: 4,
  },
  make(s: number, t: number, f: number) {
    const quad = linT([1, -s, t], "x^2", "x");
    const n = VIETA_SIZE[f];
    const v = vietaTotal(f, s, t);
    const P = (k: number) => powSum(s, t, k);
    const p2 = `\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${wrapN(s)}^2-2\\times ${wrapN(t)}=${P(2)}`;
    const p3 = `\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)=${wrapN(s)}^3-3\\times ${wrapN(t)}\\times ${wrapN(s)}=${P(3)}`;
    const p4 = `\\alpha^4+\\beta^4=(\\alpha^2+\\beta^2)^2-2(\\alpha\\beta)^2=${wrapN(P(2))}^2-2\\times ${wrapN(t)}^2=${P(4)}`;
    const body =
      f === 0
        ? [
            `모든 성분의 합은 $(\\alpha+\\beta)+(\\alpha+\\beta^2)+(\\alpha^2+\\beta)+(\\alpha^2+\\beta^2)=2(\\alpha+\\beta)+2(\\alpha^2+\\beta^2)$이다.`,
            `$${p2}$이다.`,
            `따라서 구하는 합은 $2\\times ${wrapN(s)}+2\\times ${wrapN(P(2))}=${v}$이다.`,
          ]
        : f === 1
          ? [
              `모든 성분의 합은 $\\alpha\\beta+\\alpha\\beta^2+\\alpha^2\\beta+\\alpha^2\\beta^2=(\\alpha+\\alpha^2)(\\beta+\\beta^2)=\\alpha\\beta(1+\\alpha)(1+\\beta)$이다.`,
              `$(1+\\alpha)(1+\\beta)=1+(\\alpha+\\beta)+\\alpha\\beta=1${sgn(s)}${sgn(t)}=${1 + s + t}$이다.`,
              `따라서 구하는 합은 $${wrapN(t)}\\times ${wrapN(1 + s + t)}=${v}$이다.`,
            ]
          : f === 2
            ? [
                `$a_{11}=\\alpha^2+\\beta^2$, $a_{12}=a_{21}=\\alpha^3+\\beta^3$, $a_{22}=\\alpha^4+\\beta^4$이므로 모든 성분의 합은 $(\\alpha^2+\\beta^2)+2(\\alpha^3+\\beta^3)+(\\alpha^4+\\beta^4)$이다.`,
                `$${p2}$, $${p3}$, $${p4}$이다.`,
                `따라서 구하는 합은 $${P(2)}+2\\times ${wrapN(P(3))}+${wrapN(P(4))}=${v}$이다.`,
              ]
            : [
                `모든 성분을 더하면 $\\alpha$의 거듭제곱은 행마다 세 번, $\\beta$의 거듭제곱은 열마다 세 번 더해지므로 모든 성분의 합은 $3(\\alpha+\\alpha^2+\\alpha^3)+3(\\beta+\\beta^2+\\beta^3)=3\\{(\\alpha+\\beta)+(\\alpha^2+\\beta^2)+(\\alpha^3+\\beta^3)\\}$이다.`,
                `$${p2}$, $${p3}$이다.`,
                `따라서 구하는 합은 $3\\times (${sumT([s, P(2), P(3)])})=${v}$이다.`,
              ];
    return {
      branch: VIETA_NAME[f],
      slots: [quad, `${n}\\times ${n}`, VIETA_FORM[f]],
      answer: `$${v}$`,
      steps: [
        `이차방정식의 근과 계수의 관계에 의해 $\\alpha+\\beta=${s}$, $\\alpha\\beta=${t}$이다. 두 근은 ${s * s - 4 * t < 0 ? "허수" : "무리수"}이므로 하나씩 구해 넣지 않고 성분의 합을 $\\alpha$, $\\beta$에 대한 대칭식으로 묶는다.`,
        ...body,
      ],
    };
  },
  check([eqn, size, form]) {
    const g = E(String(eqn));
    const c0 = int(put(g, "x", 0));
    const b = int(put(g, "x", 1)) - 1 - c0;
    need(int(put(g, "x", -1)) === 1 - b + c0, "이차식이 아닙니다.");
    const sz = SIZE.exec(String(size));
    need(!!sz && sz[1] === sz[2], "행렬이 정사각이 아닙니다.");
    const n = Number(sz![1]);
    const k = VIETA_FORM.findIndex(
      (x, i) => x === String(form) && VIETA_SIZE[i] === n,
    );
    need(k >= 0, "성분의 식을 읽을 수 없습니다.");
    // 두 근을 복소수로 직접 구해 성분을 하나씩 더한다(근과 계수의 관계를 쓰지 않는다).
    const D = b * b - 4 * c0;
    const re = -b / 2;
    const im = Math.sqrt(Math.abs(D)) / 2;
    const roots: [number, number][] =
      D < 0
        ? [
            [re, im],
            [re, -im],
          ]
        : [
            [re + im, 0],
            [re - im, 0],
          ];
    const mul = (
      u: [number, number],
      w: [number, number],
    ): [number, number] => [
      u[0] * w[0] - u[1] * w[1],
      u[0] * w[1] + u[1] * w[0],
    ];
    const pw = (u: [number, number], e: number) =>
      span(1, e).reduce<[number, number]>((acc) => mul(acc, u), [1, 0]);
    const [al, be] = roots;
    let tot: [number, number] = [0, 0];
    for (const i of span(1, n))
      for (const j of span(1, n)) {
        const e =
          VIETA_FORM[k] === "\\alpha^{i}\\beta^{j}"
            ? mul(pw(al, i), pw(be, j))
            : VIETA_FORM[k] === "\\alpha^{i+j}+\\beta^{i+j}"
              ? [
                  pw(al, i + j)[0] + pw(be, i + j)[0],
                  pw(al, i + j)[1] + pw(be, i + j)[1],
                ]
              : [pw(al, i)[0] + pw(be, j)[0], pw(al, i)[1] + pw(be, j)[1]];
        tot = [tot[0] + e[0], tot[1] + e[1]];
      }
    const v = Math.round(tot[0]);
    need(
      Math.abs(tot[0] - v) < 1e-6 && Math.abs(tot[1]) < 1e-6,
      "합이 정수가 아닙니다.",
    );
    return res(v);
  },
});

/* ── 기본 서술형 ─────────────────────────────────────────────────────── */

const CONST_NAME = [
  "수로 준 성분으로 c",
  "c 가 양쪽에 든 성분",
  "c 의 이차식인 성분 — (2, 2) 로 가림",
  "c 와 x 가 함께 든 성분 — x 먼저",
];

/**
 * 성분의 식에 모르는 상수 c 가 든 행렬 A 와, x · y · c 로 쓴 행렬 B 가 같다. 공개한 formula-with-unknowns 는 식의 계수 둘을 조건 둘로
 * 정하고, equal-with-three-letters 는 두 행렬을 성분으로 다 써 준다. 이 구조는 A 를 성분의 식으로 먼저 써야 같은 자리를 맞댈 수
 * 있고, 결정적인 판단은 «어느 성분이 c 를 정하는가»와 «남는 성분으로 확인(또는 가림)»이다. 갈래마다 c 를 정하는 길이 다르다.
 * - (1, 1) 이 수: c 를 바로 / (1, 1) 이 2c+K: c 가 양쪽에 / (1, 1) 이 c²+K: 두 값 가운데 (2, 2) 를 만족시키는 것 /
 *   (1, 1) 이 c+x: c 가 지워져 x 가 먼저, 나머지 둘을 더해 c
 */
const constEntriesEqual = spec({
  key: "const-entries-equal",
  format: "서술형",
  difficulty: "기본",
  title: "성분의 식에 상수가 든 두 행렬이 같을 때의 상수와 미지수",
  ability: "understanding",
  plan: "식으로 정한 행렬의 성분을 모두 c 로 나타내고 같은 자리끼리 맞댄다. c 를 정하는 성분을 먼저 풀고, 남는 성분으로 확인한다.",
  why: "행렬 A 를 성분의 식으로 먼저 써야 같은 자리의 성분을 맞댈 수 있고, 어느 등식이 c 를 정하는지 골라 차례를 세워야 한다.",
  concepts: [2, 3],
  pre: [VALUE, FACTOR],
  prompt: `$2\\times 2$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$이고, 행렬 $B=@$이다. $A=B$일 때, 상수 $c$와 두 실수 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "a_{ij}=pi+qj+c(p, q 는 ±1~4 · p≠q · p+q 는 짝수, c 는 −6~6), B 의 (1, 2) · (2, 1) 성분은 x+y · x−y, (2, 2) 성분은 수, (1, 1) 성분은 갈래에 따라 수 · 2c+K · c²+K · c+x",
    when: "x, y 가 정수이고 y≠0, c≠0 이며, (1, 1) 이 c²+K 이면 다른 근이 (2, 2) 성분을 만족시키지 않는다.",
    branch: CONST_NAME.join(" / "),
    load: "성분 넷을 c 로 나타내기, 일차방정식 하나(또는 이차방정식) · 연립일차방정식 하나, 남는 성분으로 확인",
    each: () =>
      span(0, 3999).map((t) => {
        const d = digits("const-entries-equal", t, 4, 13);
        const signed = [-4, -3, -2, -1, 1, 2, 3, 4];
        return [
          signed[d[0] % 8],
          signed[d[1] % 8],
          (d[2] % 13) - 6,
          d[3] % 4,
        ] as [number, number, number, number];
      }),
    test: (p: number, q: number, c0: number, b: number) => {
      const c = b === 3 ? -(p + q) / 2 : c0;
      const a11 = p + q + c;
      return (
        (((p + q) % 2 !== 0 || p === q) && "p+q 가 홀수이거나 p=q") ||
        // p+q=0 이면 a₁₁=a₂₂=c 라 (2, 2) 성분의 확인이 (1, 1) 의 되풀이가 된다.
        (p + q === 0 && "p+q 가 0") ||
        (c === 0 && "c 가 0") ||
        (b === 3 && c0 !== 0 && "c 는 p, q 로 정해진다(한 번만 쓴다)") ||
        (b === 1 && a11 - 2 * c === 0 && "2c 만 남음") ||
        (b === 2 && a11 - c * c === 0 && "c² 만 남음") ||
        (b === 2 && c === 1 && "다른 근이 0") ||
        (b === 0 && a11 === 0 && "(1, 1) 이 0")
      );
    },
    // 계수 · 부호만 다른 것은 같은 문항이다 — c 를 정하는 길(갈래)이 열쇠다.
    twin: (p: number, q: number, c0: number, b: number) => `${b}`,
    count: 4,
  },
  make(p: number, q: number, c0: number, b: number) {
    const c = b === 3 ? -(p + q) / 2 : c0;
    const fT = `${linT([p, q, 0], "i", "j")}+c`;
    const a = (i: number, j: number) => p * i + q * j + c;
    const [a11, a12, a21, a22] = [a(1, 1), a(1, 2), a(2, 1), a(2, 2)];
    const x = (a12 + a21) / 2;
    const y = (a12 - a21) / 2;
    const K = b === 1 ? a11 - 2 * c : b === 2 ? a11 - c * c : 0;
    const e11 =
      b === 0
        ? `${a11}`
        : b === 1
          ? linT([2, 0, K], "c")
          : b === 2
            ? `c^2${K ? sgn(K) : ""}`
            : "c+x";
    const B = mat([
      [e11, "x+y"],
      ["x-y", `${a22}`],
    ]);
    // a_{ij} 를 c 로: «p\times i+q\times j+c» 를 정리한 «(p i + q j)+c»
    const cT = (i: number, j: number) =>
      `${putIJ(linT([p, q, 0], "i", "j"), i, j)}+c=${linT([0, 1, p * i + q * j], "x", "c")}`;
    const sameT = `$a_{11}=${cT(1, 1)}$, $a_{12}=${cT(1, 2)}$, $a_{21}=${cT(2, 1)}$, $a_{22}=${cT(2, 2)}$`;
    const pq = p + q;
    const cTxt = (v: number) => linT([0, 1, v], "x", "c"); // «c+v»
    const xyRow = row(
      J(
        `$(1, 2)$, $(2, 1)$ 성분에서 $x+y=${a12}$, $x-y=${a21}$이다. 두 식을 더하면 $2x=${a12 + a21}$, 빼면 $2y=${a12 - a21}$이므로 $x=${x}$, $y=${y}$이다.`,
      ),
      `연립방정식을 세웠으나 $x$, $y$ 가운데 하나만 바르게 구했다.`,
      [
        J(
          `$x+y=${a12}$에서 $y=${a12}-x$를 $x-y=${a21}$에 넣어 풀어도 $x=${x}$, $y=${y}$이다.`,
        ),
        `x=${x}, y=${y}`,
      ],
      [
        J(
          `$a_{12}$를 $i$, $j$를 바꾸어 $${a21}$로 계산해 $x+y=${a21}$로 놓았다.`,
        ),
        `x=${a21}, y=0`,
      ],
      `x=${x}, y=${y}`,
    );
    const checkRow = row(
      J(
        `구한 $c=${c}$를 $a_{22}=${cTxt(2 * pq)}$에 넣으면 $a_{22}=${a22}$이므로 $(2, 2)$ 성분도 같다.`,
      ),
      `$c$를 구했으나 $(2, 2)$ 성분이 같은지 확인하지 않았다.`,
      [
        J(
          `$A=${mat([
            [a11, a12],
            [a21, a22],
          ])}$를 모두 써서 $B$와 견주어도 $(2, 2)$ 성분이 $${a22}$로 같다.`,
        ),
        a22,
      ],
      [J(`$a_{22}$를 $a_{12}$의 식으로 계산해 $${a12}$로 놓았다.`), a12],
      a22,
    );
    let rows: ReturnType<typeof row>[];
    if (b === 0 || b === 1) {
      const cRow = row(
        J(
          b === 0
            ? `$(1, 1)$ 성분에서 $${cTxt(pq)}=${a11}$이므로 $c=${c}$이다.`
            : `$(1, 1)$ 성분에서 $${cTxt(pq)}=${e11}$이므로 $c$를 한쪽으로 모으면 ${K ? `$c=${pq}${sgn(-K)}=${c}$` : `$c=${c}$`}이다.`,
        ),
        `$(1, 1)$ 성분의 등식을 세웠으나 $c$를 바르게 구하지 못했다.`,
        [
          J(
            b === 0
              ? `$(1, 1)$ 성분 $a_{11}$을 먼저 $${putIJ(linT([p, q, 0], "i", "j"), 1, 1)}+c$로 두고 $${a11}$과 같게 놓아 풀어도 $c=${c}$이다.`
              : `양변에서 $c$를 빼 $${pq}=${linT([0, 1, K], "x", "c")}$로 놓고 풀어도 $c=${c}$이다.`,
          ),
          `c=${c}`,
        ],
        [J(`$c$를 옮길 때 부호를 잘못해 $c=${-c}$로 놓았다.`), `c=${-c}`],
        `c=${c}`,
      );
      rows = [cRow, xyRow, checkRow];
    } else if (b === 2) {
      const r2 = 1 - c;
      const [lo, hi] = [Math.min(c, r2), Math.max(c, r2)];
      const quad = linT([1, -1, K - pq], "c^2", "c");
      const cRow = row(
        J(
          `$(1, 1)$ 성분에서 $${cTxt(pq)}=${e11}$이므로 $${quad}=0$, 곧 $(c${sgn(-lo)})(c${sgn(-hi)})=0$이고 $c=${lo}$ 또는 $c=${hi}$이다.`,
        ),
        `$c$에 대한 이차방정식을 세웠으나 바르게 풀지 못했다.`,
        [
          J(`근의 공식으로 풀어도 $c=${lo}$ 또는 $c=${hi}$이다.`),
          `c=${lo}, ${hi}`,
        ],
        [
          J(
            `인수분해의 부호를 거꾸로 하여 $c=${-hi}$ 또는 $c=${-lo}$로 놓았다.`,
          ),
          `c=${-hi}, ${-lo}`,
        ],
        `c=${lo}, ${hi}`,
      );
      const pick = row(
        J(
          `$(2, 2)$ 성분에서 $${cTxt(2 * pq)}=${a22}$이어야 한다. $c=${c}$이면 성립하고, $c=${r2}$이면 $${2 * pq + r2}\\ne ${a22}$이므로 $c=${c}$이다.`,
        ),
        `$c$의 두 값을 구했으나 $(2, 2)$ 성분으로 하나를 고르지 못했다.`,
        [
          J(
            `$(2, 2)$ 성분에서 먼저 $c=${a22}-${wrapN(2 * pq)}=${c}$를 얻고 $(1, 1)$ 성분에 넣어 확인해도 된다.`,
          ),
          c,
        ],
        [
          J(`두 값을 모두 답으로 하여 $c=${lo}$ 또는 $c=${hi}$로 놓았다.`),
          `${lo}|${hi}`,
        ],
        c,
      );
      rows = [cRow, pick, xyRow];
    } else {
      const xRow = row(
        J(
          `$(1, 1)$ 성분에서 $${cTxt(pq)}=c+x$이므로 $c$가 지워져 $x=${pq}$이다.`,
        ),
        `$(1, 1)$ 성분의 등식을 세웠으나 $x$를 바르게 구하지 못했다.`,
        [J(`양변에서 $c$를 빼면 $x=${pq}$이다.`), `x=${pq}`],
        [
          J(`$c$를 지우고 $x$를 옮길 때 부호를 잘못해 $x=${-pq}$로 놓았다.`),
          `x=${-pq}`,
        ],
        `x=${pq}`,
      );
      const cyRow = row(
        J(
          `$(1, 2)$, $(2, 1)$ 성분에서 $x+y=${cTxt(p + 2 * q)}$, $x-y=${cTxt(2 * p + q)}$이다. 두 식을 더하면 $2x=2c${sgn(3 * pq)}$이고 $x=${x}$이므로 $${2 * x}=2c${sgn(3 * pq)}$, 곧 $c=${c}$이다. 이때 $x+y=${a12}$이므로 $y=${y}$이다.`,
        ),
        `$c$, $y$ 가운데 하나만 바르게 구했다.`,
        [
          J(
            `두 식을 빼서 $2y=${q - p}$로 $y=${y}$를 먼저 얻고 $x+y$의 식에 넣어 $c=${c}$를 구해도 된다.`,
          ),
          `c=${c}, y=${y}`,
        ],
        [
          J(
            `$a_{12}$를 $i$, $j$를 바꾸어 계산해 $x+y=${cTxt(2 * p + q)}$로 놓았다.`,
          ),
          `c=${-p}, y=0`,
        ],
        `c=${c}, y=${y}`,
      );
      rows = [xRow, cyRow, checkRow];
    }
    return {
      branch: CONST_NAME[b],
      slots: [fT, B],
      answer: `$c=${c}$, $x=${x}$, $y=${y}$`,
      steps: [
        J(
          `두 행렬이 같으려면 같은 자리의 성분끼리 같아야 하므로, 먼저 $A$의 성분을 $c$로 나타내면 ${sameT}이다.`,
        ),
        ...rows,
        `따라서 $c=${c}$, $x=${x}$, $y=${y}$이다.`,
      ],
    };
  },
  check([f, bm]) {
    const g = E(String(f));
    const Bt = readM(String(bm));
    need(
      Bt.length === 2 && Bt.every((r) => r.length === 2),
      "행렬이 2×2 가 아닙니다.",
    );
    const at2 = (i: number, j: number, c: number) =>
      int(put(put(put(g, "i", i), "j", j), "c", c));
    // readM 은 성분을 식(Sum)으로 읽어 준다.
    const ev = (s: Sum, c: number, x: number, y: number) =>
      int(put(put(put(s, "c", c), "x", x), "y", y));
    // c 를 정수 −60~60 에서 고르고, (1, 2) · (2, 1) 성분의 일차식으로 x, y 를 풀어 네 성분을 모두 맞대 본다.
    const sols: [number, number, number][] = [];
    for (let c = -60; c <= 60; c++) {
      const lin = (s: Sum) => {
        const z = ev(s, c, 0, 0);
        return [ev(s, c, 1, 0) - z, ev(s, c, 0, 1) - z, z];
      };
      const [u, v] = [lin(Bt[0][1]), lin(Bt[1][0])];
      const det = u[0] * v[1] - u[1] * v[0];
      if (!det) continue;
      const [r1, r2] = [at2(1, 2, c) - u[2], at2(2, 1, c) - v[2]];
      const x = (r1 * v[1] - u[1] * r2) / det;
      const y = (u[0] * r2 - r1 * v[0]) / det;
      if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
      if (
        ev(Bt[0][0], c, x, y) === at2(1, 1, c) &&
        ev(Bt[1][1], c, x, y) === at2(2, 2, c)
      )
        sols.push([c, x, y]);
    }
    need(sols.length === 1, "해가 하나로 정해지지 않습니다.");
    const [c, x, y] = sols[0];
    const facts = (() => {
      // 갈래는 (1, 1) 성분의 글로 가린다: c² 이 들면 (2, 2) 로 고르는 차례, x 가 들면 x 먼저.
      const top = String(bm).replace("\\begin{pmatrix}", "").split("&")[0];
      if (top.includes("^"))
        return [[eq("c", c)], [at2(2, 2, c)], [eq("x", x), eq("y", y)]];
      if (top.includes("x"))
        return [[eq("x", x)], [eq("c", c), eq("y", y)], [at2(2, 2, c)]];
      return [[eq("c", c)], [eq("x", x), eq("y", y)], [at2(2, 2, c)]];
    })();
    return { answer: `$c=${c}$, $x=${x}$, $y=${y}$`, facts };
  },
});

export const x401Cells: readonly HighSpec[] = [
  withTest(omegaEntriesCount, steadyTest),
  withTest(binaryRowCount, steadyTest),
  withTest(entryQuadParam, sturdy),
  withTest(routeEntriesCount, steadyTest),
  withTest(onesRowsCount, steadyTest),
  withTest(wrongValueSlip, steadyTest),
  withTest(constEntriesEqual, steadyTest),
  withTest(vietaEntriesSum, steadyTest),
];
