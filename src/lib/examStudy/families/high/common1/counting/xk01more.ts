/**
 * HC10301 경우의 수 — 확장 판의 새 구조, 둘째 묶음(2026-12-24 · 차시를 750 안팎으로 늘리는 일).
 *
 * `xk01extra.ts`의 열다섯과 같은 원칙을 따른다. 유형마다 «결정적인 판단»이 공개한 서른 유형 · 첫 묶음과 다르고,
 * 발문 틀(`form`)을 셋 이상 두어 계산의 길이 · 경우가 갈리게 한다. 한 유형은 열 문항까지.
 *
 * - 합의 법칙 · 곱의 법칙 · 수형도 · 빠짐없이 세기만 쓴다. 순열 · 조합의 기호와 공식, 계승은 쓰지 않는다.
 * - 서술형 채점 줄의 흔한 오류는 끝까지 이어져 다른 답이 나오고(`row`의 `final`), 맞는 다른 풀이는 뒤 기준에도 있다.
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import { spec, type HighCase, type HighSpec, type Marked } from "../../spec";
import { grid, span, spread } from "../grid";
import { count, fresh, int, need, range, tuples } from "./check";
import { placed, prodT, row, rows, startOf, sumT, type At } from "./kit";
import {
  AND_RULE,
  CASE,
  DISCRIMINANT,
  DIVISORS,
  FACTORIZE,
  INEQUALITY,
  OR_RULE,
  QUAD_FACTOR,
} from "./names";
import { rubricFault, withAtTurn } from "./xkit";

/** 다항식의 곱셈 — 분배법칙으로 전개(중3) */
const POLY_EXPAND = "m3-02-01-c1";
/** 이차방정식의 근과 계수의 관계(HC10209) */
const VIETA = "h1-02-09-c1";

/** 만들 수 없는 조건은 null(검사에서만 쓴다) */
const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};
/** 서술형의 풀이: 머리 · 채점 줄 · 사이 · 채점 줄 · 맺음 */
const twoRows = (
  head: string,
  first: Marked,
  middle: string,
  second: Marked,
  last: string,
): (string | Marked)[] => {
  const [a, b] = rows(first, second);
  return [head, a, middle, b, last];
};
/** 수 뒤의 «으로/로»: 끝자리가 0 · 3 · 6이면 «으로», 그 밖은 «로» */
const ro = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
/** 수식 안의 차례 `4, 5, \cdots, 9`(넷 이하면 모두 쓴다). 큰 수부터면 거꾸로 */
const seq = (a: number, b: number) => {
  const step = a <= b ? 1 : -1;
  const all = Array.from(
    { length: Math.abs(b - a) + 1 },
    (_, i) => a + i * step,
  );
  return all.length <= 4 ? all.join(", ") : `${a}, ${a + step}, \\cdots, ${b}`;
};

/* ── 심화중 단답형: 이웃한 칸을 다른 색으로 칠하기 ──────────────────────── */
// 결정적인 판단: 이웃 관계가 한 줄로 이어지면 곱의 법칙 하나로 끝나지만, 고리를 이루면(2×2 판 · 가운데 원을 둘러싼
// 바깥 고리) 마주 보는 두 칸이 같은 색인지 다른 색인지로 나누어야 마지막 칸의 색의 수가 정해진다.

const PAINT_TAIL =
  "한 칸에는 한 가지 색만 칠하고 이웃한 두 칸에는 서로 다른 색을 칠한다. 같은 색을 여러 번 써도 될 때, 칠하는 경우의 수를 구하시오.";
const PAINT_FORMS = [
  `가로로 긴 직사각형 판을 세로 선분 세 개로 나누어 칸 A, B, C, D를 왼쪽부터 차례로 만들었다. 서로 다른 $@$가지 색 가운데에서 색을 골라 네 칸을 모두 칠하려고 한다. ${PAINT_TAIL} (단, 변을 맞댄 두 칸을 이웃한 칸이라 한다.)`,
  // 검토(HC10301w 7): 칸마다 이름을 붙이고 이웃을 이름으로 말해, 돌려서 같은 모양을 하나로 볼 까닭을 없앤다.
  `정사각형 판을 가로 선분 하나와 세로 선분 하나로 나누어 크기가 같은 네 칸을 만들고, 왼쪽 위 칸부터 시계 방향으로 칸 A, B, C, D라 하였다. A와 B, B와 C, C와 D, D와 A는 변을 맞대어 이웃하고, A와 C, B와 D는 한 점에서만 만나 이웃하지 않는다. 서로 다른 $@$가지 색 가운데에서 색을 골라 네 칸을 모두 칠하려고 한다. ${PAINT_TAIL}`,
  `원판 안에 작은 원 하나를 그려 가운데 칸 A를 만들고, 작은 원 바깥의 고리를 선분 네 개로 나누어 바깥 칸 B, C, D, E를 시계 방향으로 차례로 만들었다. A는 B, C, D, E와 모두 이웃하고, B와 C, C와 D, D와 E, E와 B는 이웃하며, B와 D, C와 E는 이웃하지 않는다. 서로 다른 $@$가지 색 가운데에서 색을 골라 다섯 칸을 모두 칠하려고 한다. ${PAINT_TAIL}`,
] as const;
const PAINT_BRANCH = [
  "한 줄로 이어짐",
  "네 칸이 고리",
  "가운데 칸과 고리",
] as const;
/** 칸의 이웃: [칸 수, 이웃한 두 칸의 목록] */
const PAINT_MAP: readonly (readonly [
  number,
  readonly (readonly [number, number])[],
])[] = [
  [
    4,
    [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  ],
  [
    4,
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  ],
  [
    5,
    [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
    ],
  ],
];
/** 고리 넷을 k가지 색으로: 마주 보는 두 칸이 같을 때 k(k-1)^2, 다를 때 k(k-1)(k-2)^2 */
const ringSame = (k: number) => k * (k - 1) * (k - 1);
const ringDiff = (k: number) => k * (k - 1) * (k - 2) * (k - 2);
const paintValue = (form: number, n: number) =>
  [
    n * (n - 1) ** 3,
    ringSame(n) + ringDiff(n),
    n * (ringSame(n - 1) + ringDiff(n - 1)),
  ][form];

function makePaint(form: number, n: number): HighCase {
  const v = paintValue(form, n);
  if (form === 0)
    return {
      branch: PAINT_BRANCH[0],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        `A, B, C, D의 차례로 칠하면 A는 $${n}$가지이다.`,
        `B는 A와, C는 B와, D는 C와 이웃하므로 B, C, D는 저마다 바로 앞 칸의 색을 뺀 $${n - 1}$가지씩이다.`,
        `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${prodT([n, n - 1, n - 1, n - 1])}$이다.`,
      ],
    };
  const k = form === 1 ? n : n - 1;
  const [s, d] = [ringSame(k), ringDiff(k)];
  const [P, Q, R, S] = form === 1 ? ["A", "B", "C", "D"] : ["B", "C", "D", "E"];
  const ring = [
    `${P}와 ${R}, ${Q}와 ${S}는 이웃하지 않고, ${Q}와 ${S}는 저마다 ${P}, ${R}와 이웃한다. ${S}를 칠할 때 쓸 수 있는 색의 수가 ${P}와 ${R}가 같은 색인지에 따라 달라지므로 그것으로 나눈다.`,
    `${P}와 ${R}가 같은 색이면 ${P}는 $${k}$가지, ${R}는 $1$가지, ${Q}와 ${S}는 ${P}의 색을 뺀 $${k - 1}$가지씩이므로 $${prodT([k, 1, k - 1, k - 1])}$가지이다.`,
    `${P}와 ${R}가 다른 색이면 ${P}는 $${k}$가지, ${R}는 $${k - 1}$가지, ${Q}와 ${S}는 ${P}, ${R}의 색을 뺀 $${k - 2}$가지씩이므로 $${prodT([k, k - 1, k - 2, k - 2])}$가지이다.`,
  ];
  return {
    branch: PAINT_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps:
      form === 1
        ? [
            ...ring,
            `두 경우는 겹치지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${s}+${d}=${v}$이다.`,
          ]
        : [
            `가운데 칸 A는 다른 네 칸과 모두 이웃하므로 먼저 칠하면 $${n}$가지이고, 바깥 칸에는 A의 색을 뺀 $${k}$가지 색만 쓸 수 있다.`,
            ...ring,
            `바깥 칸을 칠하는 경우는 $${s}+${d}=${s + d}$가지이므로 곱의 법칙에 의하여 구하는 경우의 수는 $${n}\\times ${s + d}=${v}$이다.`,
          ],
  };
}

const paint = spec({
  key: "painting-neighbouring-regions",
  format: "단답형",
  difficulty: "심화중",
  title: "이웃한 칸을 다른 색으로 칠하기",
  ability: "reasoning",
  plan: "이웃한 칸이 많은 칸부터 칠하고, 칸들이 고리를 이루면 마주 보는 두 칸이 같은 색인지 다른 색인지로 나누어 곱의 법칙과 합의 법칙으로 센다.",
  why: "고리를 이루는 칸에서는 마지막 칸이 이웃한 두 칸의 색이 같은지에 따라 고를 수 있는 색의 수가 달라진다.",
  concepts: [1, 2],
  pre: [CASE, OR_RULE, AND_RULE],
  prompt: PAINT_FORMS,
  args: [],
  more: {
    domain: "색 n은 3~7(가운데 칸이 있는 틀은 4~7). 발문 틀 셋",
    when: "가운데 칸이 있는 틀은 바깥 칸에 세 가지 이상의 색이 남아야 «마주 보는 두 칸이 다른 색»인 경우가 생겨 n이 4 이상이다.",
    branch: "한 줄로 이어짐 / 네 칸이 고리 / 가운데 칸과 고리",
    load: "다섯 칸 · 일곱 색 이하",
    each: () =>
      spread(grid([0, 1, 2], span(3, 7)), "painting-neighbouring-regions"),
    // 검토(HC10301w 7 · 150): 한 줄(첫째 틀)은 경우 나누기가 없어 뽑지 않는다(틀 번호를 지키려고 틀은 둔다). 공개 깃발 유형과
    // 판단이 거의 같아 네 문항만 둔다(갈래 둘이라 갈래마다 절반까지 — 다섯은 못 뽑는다). 정사각형 네 색(답 84)은 공개 96과 같다.
    test: (form, n) =>
      (form === 0 && "경우 나누기가 없음") ||
      (form === 1 && n === 4 && "공개 96과 같음") ||
      (form === 2 && n < 4 && "바깥 칸의 색이 둘뿐"),
    twin: (form, n) => [`${form},${n}`, `v:${paintValue(form, n)}`],
    count: 4,
  },
  make: (form: number, n: number) => makePaint(form, n),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 2 && N <= 8, "색의 수가 알맞지 않습니다.");
    const [cells, near] = PAINT_MAP[form];
    const all = tuples(range(1, cells).map(() => range(1, N)));
    return res(count(all, (c) => near.every(([i, j]) => c[i] !== c[j])));
  },
});

/* ── 응용 서술형: 이차방정식의 계수를 고르는 경우 ──────────────────────── */
// 결정적인 판단: 근의 조건을 계수의 부등식(판별식) · 인수분해(두 정수근)로 바꾼 뒤, 한 계수를 정할 때마다 다른 계수의
// 개수를 세어 합의 법칙으로 더한다. 상한 n에 걸리는 계수와 걸리지 않는 계수를 갈라야 한다.

const QUAD_HEAD =
  "$1$부터 $@$까지의 자연수 가운데에서 $a$, $b$를 하나씩 고를 때($a$와 $b$는 같아도 된다),";
const QUAD_FORMS = [
  `${QUAD_HEAD} 이차방정식 $x^{2}+ax+b=0$이 실근을 갖는 순서쌍 $(a, b)$의 개수를 구하고, 그 과정을 서술하시오.`,
  `${QUAD_HEAD} 이차방정식 $x^{2}-ax+b=0$의 두 근이 모두 정수인 순서쌍 $(a, b)$의 개수를 구하고, 그 과정을 서술하시오. (단, 중근은 두 근이 같은 것으로 본다.)`,
  `${QUAD_HEAD} 두 이차방정식 $x^{2}+ax+b=0$, $x^{2}+bx+a=0$이 모두 실근을 갖는 순서쌍 $(a, b)$의 개수를 구하고, 그 과정을 서술하시오.`,
] as const;
const QUAD_BRANCH = [
  "판별식 — 한 방정식",
  "두 정수근 — 인수분해",
  "판별식 — 두 방정식",
] as const;
/** 실근: a마다 b ≤ a²/4 인 b의 수 */
const realFor = (n: number, a: number, strict = false) =>
  Math.min(n, Math.floor((a * a - (strict ? 1 : 0)) / 4));
/** 상한에 걸리기 시작하는 a: a² ≥ 4n */
const bigFrom = (n: number) => range(1, n).find((a) => a * a >= 4 * n) ?? n + 1;
/** 두 자연수 근 p ≤ q: p를 정할 때 q의 수(p + q ≤ n, pq ≤ n) */
const rootsFor = (n: number, p: number) =>
  Math.max(0, Math.min(Math.floor(n / p), n - p) - p + 1);
/** 두 방정식: a < b 일 때 b의 수 */
const bothAbove = (n: number, a: number) =>
  Math.max(0, Math.min(n, Math.floor((a * a) / 4)) - a);
const quadValue = (form: number, n: number) => {
  if (form === 0) return range(1, n).reduce((s, a) => s + realFor(n, a), 0);
  if (form === 1) return range(1, n).reduce((s, p) => s + rootsFor(n, p), 0);
  return n - 3 + 2 * range(1, n).reduce((s, a) => s + bothAbove(n, a), 0);
};
/** `\dfrac{9}{4}`처럼(나누어떨어지면 정수) */
const quarter = (v: number) => (v % 4 === 0 ? `${v / 4}` : `\\dfrac{${v}}{4}`);

function makeQuad(form: number, n: number): HighCase {
  const v = quadValue(form, n);
  const last = `따라서 구하는 순서쌍의 개수는 $${v}$이다.`;
  if (form === 0) {
    const T = bigFrom(n);
    const small = range(1, T - 1);
    const S1 = small.reduce((s, a) => s + realFor(n, a), 0);
    const S1s = small.reduce((s, a) => s + realFor(n, a, true), 0);
    const bigN = n - T + 1;
    const byB = range(1, n).map(
      (b) => [b, range(1, n).find((a) => a * a >= 4 * b) ?? n + 1] as const,
    );
    const perB = byB.map(([, m]) => Math.max(0, n - m + 1));
    const list = small
      .map((a) => {
        const c = realFor(n, a);
        return `$a=${a}$이면 $b\\le ${quarter(a * a)}$${c ? `에서 $${c}$개` : `인 자연수 $b$는 없고`}`;
      })
      .join(", ");
    return {
      branch: QUAD_BRANCH[0],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `실근을 가질 조건은 판별식이 $0$ 이상인 것이므로 $a^{2}-4b\\ge 0$, 곧 $b\\le \\dfrac{a^{2}}{4}$이다. $a$를 정할 때마다 이 식과 $b\\le ${n}$을 함께 만족하는 $b$를 센다.`,
        row(
          `$a^{2}<${4 * n}$인 $a$, 곧 $a\\le ${T - 1}$일 때 ${list}이다. 이 경우는 $${sumT(small.map((a) => realFor(n, a)))}$개이다.`,
          `판별식의 조건을 세웠으나 $a$가 작을 때 $b$의 개수를 바르게 세지 못했다.`,
          startOf(
            `$b$를 먼저 정하면 $a^{2}\\ge 4b$인 $a$를 세면 되므로, $b=1, 2, \\cdots, ${n}$일 때 $a^{2}\\ge 4, 8, \\cdots, ${4 * n}$인 가장 작은 $a$를 각각 구했다.`,
            S1,
          ),
          [
            `판별식의 조건을 $a^{2}-4b>0$으로 세워 중근을 갖는 경우를 빼고 $a\\le ${T - 1}$인 경우를 $${S1s}$개로 셌다.`,
            S1s,
          ],
          S1,
          S1s + bigN * n,
        ),
        `$a^{2}\\ge ${4 * n}$인 $a$는 $b$의 상한 $${n}$에 걸린다.`,
        row(
          `$a\\ge ${T}$이면 $\\dfrac{a^{2}}{4}\\ge ${n}$이므로 $b$는 $1$부터 $${n}$까지 모두 되어, $a=${seq(T, n)}$의 $${bigN}$개마다 $${n}$개씩 $${bigN}\\times ${n}=${bigN * n}$개이다. 합의 법칙에 의하여 $${S1}+${bigN * n}=${v}$이다.`,
          `$a$가 클 때 $b$의 개수를 세었으나 상한 $${n}$을 바르게 쓰지 못했거나, 두 경우를 더하지 못했다.`,
          [
            `$b$마다 그 가장 작은 $a$부터 $${n}$까지의 $a$를 세면 $${sumT(perB)}$개이므로 $${v}$이다.`,
            v,
          ],
          [
            `$a=${T}$를 빠뜨려 $b$가 모두 되는 $a$를 $${bigN - 1}$개로 세어 $${S1}+${(bigN - 1) * n}=${S1 + (bigN - 1) * n}$${ro(S1 + (bigN - 1) * n)} 구했다.`,
            S1 + (bigN - 1) * n,
          ],
          v,
          S1 + (bigN - 1) * n,
        ),
        last,
      ),
    };
  }
  if (form === 1) {
    const ps = range(2, n).filter((p) => rootsFor(n, p) > 0);
    const rest = ps.map((p) => rootsFor(n, p));
    const R = rest.reduce((s, c) => s + c, 0);
    const same = ps.filter((p) => p * p <= n && 2 * p <= n).length;
    const ordered = 2 * (n - 1) - 1;
    const byA = range(2, n).map(
      (a) => range(1, Math.floor(a / 2)).filter((p) => p * (a - p) <= n).length,
    );
    const list = ps
      .map((p) => {
        const top = Math.min(Math.floor(n / p), n - p);
        return `$p=${p}$이면 $${p}\\le q\\le ${top}$에서 $${rootsFor(n, p)}$개`;
      })
      .join(", ");
    return {
      branch: QUAD_BRANCH[1],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `정수인 두 근을 $p$, $q$($p\\le q$)라 하면 $x^{2}-ax+b=(x-p)(x-q)=x^{2}-(p+q)x+pq$이므로 $a=p+q$, $b=pq$이다. $b>0$이고 $a>0$이므로 $p$, $q$는 모두 자연수이고, 두 근이 정해지면 $(a, b)$가 하나로 정해진다. 따라서 $p+q\\le ${n}$, $pq\\le ${n}$인 자연수 $p\\le q$의 쌍을 센다.`,
        row(
          `$p=1$이면 $pq=q\\le ${n}$이고 $1+q\\le ${n}$이므로 $q=${seq(1, n - 1)}$의 $${n - 1}$개이다.`,
          `두 근을 자연수 $p$, $q$로 놓았으나 $p=1$일 때 $q$의 개수를 바르게 세지 못했다.`,
          startOf(
            `$a$를 먼저 정하면 두 근의 합이 $a$이므로, $a=${seq(2, n)}$마다 $p+q=a$, $pq\\le ${n}$인 $p\\le q$를 세기로 했다.`,
            n - 1,
          ),
          [
            `$(1, q)$와 $(q, 1)$을 다른 경우로 세어 $p=1$이거나 $q=1$인 경우를 $${ordered}$개로 셌다.`,
            ordered,
          ],
          n - 1,
          ordered + R,
        ),
        `$p\\ge 2$이면 $p\\le q$이므로 $p^{2}\\le pq\\le ${n}$이다.`,
        row(
          `${list}이므로 $p\\ge 2$인 경우는 $${R}$개이다. 합의 법칙에 의하여 $${n - 1}+${R}=${v}$이다.`,
          // 검토(HC10301w 72 · 75 · 78): p ≥ 2이면 pq ≤ n에서 p + q ≤ n이 저절로 나오므로 합의 조건을 깎지 않는다.
          `$p\\ge 2$인 경우의 개수를 바르게 세지 못했거나, 두 경우를 더하지 못했다.`,
          [
            `$a=${seq(2, n)}$마다 $p+q=a$, $pq\\le ${n}$인 $p\\le q$는 $${sumT(byA)}$개이므로 $${v}$이다.`,
            v,
          ],
          [
            `두 근이 같은 경우 $${same}$개를 빠뜨려 $p\\ge 2$인 경우를 $${R - same}$개로 세고 $${n - 1}+${R - same}=${v - same}$${ro(v - same)} 구했다.`,
            v - same,
          ],
          v,
          v - same,
        ),
        last,
      ),
    };
  }
  const d = n - 3;
  const as = range(5, n).filter((a) => bothAbove(n, a) > 0);
  const o = as.reduce((s, a) => s + bothAbove(n, a), 0);
  const perA = range(1, n).map(
    (a) => range(1, n).filter((b) => a * a >= 4 * b && b * b >= 4 * a).length,
  );
  // b가 없는 a는 앞쪽에 몰려 있다(a = 1, 2, 3). 늘어놓은 a와 더한 항의 수를 맞춘다(검토 HC10301w 69).
  const zeroA = perA.findIndex((c) => c > 0);
  need(
    zeroA > 0 && perA.slice(zeroA).every((c) => c > 0),
    "b가 없는 a가 앞쪽에만 있어야 합니다.",
  );
  const list = as
    .map(
      (a) =>
        `$a=${a}$이면 $${a + 1}\\le b\\le ${Math.min(n, Math.floor((a * a) / 4))}$에서 $${bothAbove(n, a)}$개`,
    )
    .join(", ");
  return {
    branch: QUAD_BRANCH[2],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps: twoRows(
      `두 방정식이 모두 실근을 가질 조건은 $a^{2}-4b\\ge 0$, $b^{2}-4a\\ge 0$이다. 이 조건은 $a$와 $b$를 바꾸어도 같으므로 $a=b$인 경우와 $a<b$인 경우를 세고, $a>b$인 경우는 $a<b$인 경우와 개수가 같다.`,
      row(
        `$a=b=k$이면 $k^{2}-4k\\ge 0$, 곧 $k(k-4)\\ge 0$이므로 $k\\ge 4$이어서 $k=${seq(4, n)}$의 $${d}$개이다.`,
        `$a=b$인 경우를 따로 보았으나 그 개수를 바르게 세지 못했다.`,
        // 검토(HC10301w 69 · 71 · 74 · 77): 기준 2가 허락한 «a마다 바로 세기»의 앞 단계도 받는다.
        startOf(
          `$a$마다 두 조건을 함께 만족하는 $b$의 범위를 바르게 정해 $a$의 값마다 바로 세기로 했다.`,
          d,
        ),
        [
          `$k(k-4)\\ge 0$에서 등호를 빼고 $k>4$로 보아 $${d - 1}$개로 셌다.`,
          d - 1,
        ],
        d,
        d - 1 + 2 * o,
      ),
      `$a<b$이면 $a^{2}\\ge 4b>4a$에서 $a>4$이고, 그러면 $b^{2}>a^{2}>4a$이므로 둘째 조건은 저절로 성립한다.`,
      row(
        `${list}이므로 $a<b$인 경우는 $${o}$개이다. $a>b$인 경우도 $${o}$개이므로 $${d}+2\\times ${o}=${v}$이다.`,
        `$a<b$인 경우를 세었으나 $a>b$인 경우를 더하지 못했거나 그 개수를 잘못 세었다.`,
        [
          `$a$마다 두 조건을 함께 만족하는 $b$를 바로 세면 $a=${seq(1, zeroA)}$이면 없고 $a=${seq(zeroA + 1, n)}$일 때 $${sumT(perA.slice(zeroA))}$개이므로 $${v}$이다.`,
          v,
        ],
        [
          `$a>b$인 경우를 더하지 않아 $${d}+${o}=${d + o}$${ro(d + o)} 구했다.`,
          d + o,
        ],
        v,
        d + o,
      ),
      last,
    ),
  };
}

const quadPick = spec({
  key: "quadratic-coefficients-from-range",
  format: "서술형",
  difficulty: "응용",
  title: "이차방정식의 계수를 고르는 경우",
  ability: "understanding",
  plan: "근의 조건을 판별식의 부등식이나 인수분해로 계수의 조건으로 바꾼 뒤, 한 계수를 정할 때마다 다른 계수의 개수를 세어 합의 법칙으로 더한다.",
  why: "근의 조건이 계수의 부등식이 되어야 셀 수 있고, 상한 n에 걸리는 계수와 걸리지 않는 계수를 갈라야 빠짐없이 센다.",
  concepts: [1, 2],
  pre: [DISCRIMINANT, QUAD_FACTOR, OR_RULE, CASE],
  prompt: QUAD_FORMS,
  args: [],
  more: {
    domain:
      "상한 n은 판별식 한 방정식 4~9, 두 정수근 4~10, 두 방정식 6~10. 발문 틀 셋",
    when: "두 방정식 틀은 n이 6 이상이어야 a < b인 경우가 생긴다.",
    branch: "판별식 — 한 방정식 / 두 정수근 — 인수분해 / 판별식 — 두 방정식",
    load: "상한 열 이하",
    each: () =>
      spread(grid([0, 1, 2], span(4, 10)), "quadratic-coefficients-from-range"),
    // 검토(HC10301w 70 · 73 · 76): 한 방정식의 실근(첫째 틀)은 공개 dice-coefficients-quadratic-roots 와 판단이 같아 뽑지 않는다.
    // 틀은 지우지 않는다(틀 번호가 문항의 열쇠라서). 남은 두 틀만 둔다 — 갈래 둘이라 갈래마다 절반까지여서 여섯이다.
    test: (form, n) =>
      (form === 0 && "공개한 주사위 계수 유형과 판단이 같음") ||
      (form === 2 && n < 6 && "a < b인 경우가 없음"),
    twin: (form, n) => [`${form},${n}`, `v:${quadValue(form, n)}`],
    audit: (form, n) => rubricFault(tryMake(() => makeQuad(form, n))),
    count: 6,
  },
  make: (form: number, n: number) => makeQuad(form, n),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 2 && N <= 12, "상한이 알맞지 않습니다.");
    const pairs = tuples([range(1, N), range(1, N)]);
    if (form === 0) {
      const ok = count(pairs, ([a, b]) => a * a >= 4 * b);
      const small = count(pairs, ([a, b]) => a * a >= 4 * b && a * a < 4 * N);
      return res(ok, [small], [ok]);
    }
    if (form === 1) {
      // 정수 근 r이 있으면 다른 근 a - r도 정수이다.
      const root = ([a, b]: readonly number[]) =>
        range(-N * N, N * N).some((r) => r * r - a * r + b === 0);
      const ok = count(pairs, root);
      const one = count(pairs, ([a, b]) => 1 - a + b === 0);
      return res(ok, [one], [ok]);
    }
    const ok = count(pairs, ([a, b]) => a * a >= 4 * b && b * b >= 4 * a);
    const diag = count(pairs, ([a, b]) => a === b && a * a >= 4 * b);
    return res(ok, [diag], [ok]);
  },
});

/* ── 심화상 서술형: 절댓값 부등식을 만족하는 정수 순서쌍 ─────────────────── */
// 결정적인 판단: 절댓값 때문에 부호마다 같은 개수가 생기므로 «축 위의 점»과 «사분면 안의 점»을 갈라 0을 두 번 세지
// 않게 하고, 홀짝 조건은 x + y와 |x| + |y|의 홀짝이 같음을 이용해 |x| + |y|의 값마다 센다.

const ABS_FORMS = [
  "부등식 $|x|+|y|\\le @$를 만족하는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
  "부등식 $|x|+2|y|\\le @$를 만족하는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
  "부등식 $|x|+|y|\\le @$를 만족하는 정수 $x$, $y$ 가운데 $x+y$가 짝수인 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
  "부등식 $|x|+|y|\\le @$를 만족하는 정수 $x$, $y$ 가운데 $x+y$가 홀수인 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.",
] as const;
const ABS_BRANCH = [
  "축 위와 사분면",
  "|y|의 값마다",
  "|x|+|y|의 값과 홀짝",
  "|x|+|y|의 값과 홀수",
] as const;
const absValue = (form: number, n: number) => {
  if (form === 0) return 2 * n * n + 2 * n + 1;
  if (form === 1)
    return range(-n, n).reduce(
      (s, y) => s + (2 * Math.abs(y) <= n ? 2 * (n - 2 * Math.abs(y)) + 1 : 0),
      0,
    );
  const odd = form === 3 ? 1 : 0;
  return (
    (odd ? 0 : 1) +
    range(1, n).reduce((s, t) => s + (t % 2 === odd ? 4 * t : 0), 0)
  );
};

function makeAbs(form: number, n: number): HighCase {
  const v = absValue(form, n);
  const last = `따라서 구하는 순서쌍의 개수는 $${v}$이다.`;
  if (form === 0) {
    const axes = 4 * n + 1;
    const q = (n * (n - 1)) / 2;
    const byX = range(0, n).map((k) => 2 * (n - k) + 1);
    return {
      branch: ABS_BRANCH[0],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `$x$나 $y$가 $0$인 점(좌표축 위의 점)과 $x$, $y$가 모두 $0$이 아닌 점으로 나누어 센다.`,
        row(
          `$x=0$이면 $|y|\\le ${n}$이므로 $y$는 $-${n}$부터 $${n}$까지 $${2 * n + 1}$개이고, $y=0$이고 $x\\ne 0$이면 $x$는 $\\pm 1, \\cdots, \\pm ${n}$의 $${2 * n}$개이다. 좌표축 위의 점은 $${2 * n + 1}+${2 * n}=${axes}$개이다.`,
          `좌표축 위의 점을 따로 세었으나 그 개수를 바르게 구하지 못했다.`,
          // 검토(HC10301w 200 · 203 · 205 · 207): 기준 2가 허락한 «x의 값마다 바로 세기»의 앞 단계도 받는다.
          startOf(
            `$x$축 위의 점과 $y$축 위의 점을 더한 뒤 두 번 센 원점을 빼어 좌표축 위의 점을 세거나, $x$의 값마다 $y$의 개수를 바로 세기로 했다.`,
            axes,
          ),
          [
            `$x$축 위의 점과 $y$축 위의 점을 더할 때 원점을 두 번 세어 $${2 * n + 1}+${2 * n + 1}=${4 * n + 2}$개로 셌다.`,
            4 * n + 2,
          ],
          axes,
          4 * n + 2 + 4 * q,
        ),
        `$x$, $y$가 모두 $0$이 아니면 $x$, $y$의 부호에 따라 네 경우가 있고, 경우마다 개수가 같다.`,
        row(
          `$x>0$, $y>0$이면 $x+y\\le ${n}$이므로 $x=${seq(1, n - 1)}$일 때 $y$는 $${seq(n - 1, 1)}$개씩이어서 $${q}$개이다. 부호의 네 경우를 곱하면 $4\\times ${q}=${4 * q}$개이므로 $${axes}+${4 * q}=${v}$이다.`,
          `$x$, $y$가 모두 $0$이 아닌 점을 세었으나 부호의 네 경우를 바르게 합치지 못했다.`,
          [
            `$x$의 값마다 바로 세면 $x=0, \\pm 1, \\cdots, \\pm ${n}$일 때 $y$가 $${byX.join(", ")}$개이므로 $${byX[0]}+2\\times (${byX.slice(1).join("+")})=${v}$이다.`,
            v,
          ],
          [
            `부호를 생각하지 않아 $x>0$, $y>0$인 경우만 더해 $${axes}+${q}=${axes + q}$${ro(axes + q)} 구했다.`,
            axes + q,
          ],
          v,
          axes + q,
        ),
        last,
      ),
    };
  }
  if (form === 1) {
    const ks = range(1, Math.floor(n / 2));
    const per = ks.map((k) => 2 * (n - 2 * k) + 1);
    const R = 2 * per.reduce((s, c) => s + c, 0);
    const half = R / 2;
    const byX = range(0, n).map((x) => 2 * Math.floor((n - x) / 2) + 1);
    const list = ks
      .map(
        (k, i) =>
          `$|y|=${k}$이면 $|x|\\le ${n - 2 * k}$에서 $x$가 $${per[i]}$개`,
      )
      .join(", ");
    return {
      branch: ABS_BRANCH[1],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `$2|y|\\le ${n}$이어야 하므로 $|y|$는 $0$부터 $${Math.floor(n / 2)}$까지이다. $|y|$의 값마다 $x$의 개수를 센다.`,
        row(
          `$y=0$이면 $|x|\\le ${n}$이므로 $x$는 $-${n}$부터 $${n}$까지 $${2 * n + 1}$개이다.`,
          `$y=0$인 경우를 따로 보았으나 $x$의 개수를 바르게 세지 못했다.`,
          // 검토(HC10301w 201 · 204 · 208): x의 값마다 세는 풀이에는 «y = 0일 때»가 따로 나오지 않는다.
          startOf(
            `$y=0$일 때 $x$를 $0$, 양수, 음수로 나누어 세거나, $x$의 값마다 $|y|\\le \\dfrac{${n}-|x|}{2}$인 $y$를 바로 세기로 했다.`,
            2 * n + 1,
          ),
          [
            `$x$의 음수를 빠뜨려 $x=0, 1, \\cdots, ${n}$의 $${n + 1}$개로 셌다.`,
            n + 1,
          ],
          2 * n + 1,
          n + 1 + R,
        ),
        `$|y|=k$($k\\ge 1$)이면 $y=k$, $y=-k$의 두 경우가 있고, 어느 쪽이든 $|x|\\le ${n}-2k$이다.`,
        row(
          `${list}이므로 $y\\ne 0$인 경우는 $2\\times (${per.join("+")})=${R}$개이다. 합의 법칙에 의하여 $${2 * n + 1}+${R}=${v}$이다.`,
          `$y\\ne 0$인 경우를 세었으나 $y$의 부호 두 가지를 바르게 반영하지 못했거나 두 경우를 더하지 못했다.`,
          [
            `$x$의 값마다 세면 $|x|=0, 1, \\cdots, ${n}$일 때 $|y|\\le \\dfrac{${n}-|x|}{2}$인 $y$가 $${byX.join(", ")}$개이고, $x\\ne 0$이면 $x$의 부호가 두 가지이므로 $${byX[0]}+2\\times (${byX.slice(1).join("+")})=${v}$이다.`,
            v,
          ],
          [
            `$y=-k$인 경우를 빠뜨려 $${2 * n + 1}+${half}=${2 * n + 1 + half}$${ro(2 * n + 1 + half)} 구했다.`,
            2 * n + 1 + half,
          ],
          v,
          2 * n + 1 + half,
        ),
        last,
      ),
    };
  }
  // 셋째 틀은 x + y가 짝수, 넷째 틀은 홀수(검토 HC10301w 12 — 홀짝 판단을 늘림)
  const odd = form === 3 ? 1 : 0;
  const word = odd ? "홀수" : "짝수";
  const picked = range(1, n).filter((t) => t % 2 === odd);
  const E = picked.reduce((s, t) => s + 4 * t, 0);
  // 보기로 드는 s는 실제로 더하는 가장 큰 s(짝수 틀의 짝수 n이면 n 그대로).
  const sTop = picked[picked.length - 1];
  const wrongTop = sTop + 3;
  const wrongE = picked.reduce((s, t) => s + t + 3, 0);
  const all = range(0, n).map(
    (x) =>
      range(-(n - x), n - x).filter((y) => Math.abs(x + y) % 2 === odd).length,
  );
  // |x| = n이면 y = 0뿐이라 x + y = n의 홀짝이 맞지 않으면 없다 — 0을 더하지 않고 따로 밝힌다.
  const top = all[n] === 0 ? n - 1 : n;
  const byX = all.slice(0, top + 1);
  const none =
    top < n
      ? `$|x|=${n}$이면 $y=0$뿐이고 $x+y$가 ${word}가 아니므로 없고, `
      : "";
  const sum = picked.map((t) => `4\\times ${t}`).join("+");
  return {
    branch: ABS_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps: twoRows(
      `$x+y$와 $|x|+|y|$는 $x$, $y$의 부호를 바꾸어도 홀짝이 같으므로, $|x|+|y|=s$($s=0, 1, \\cdots, ${n}$)인 점을 $s$마다 세고 $s$가 ${word}인 것만 더한다.`,
      row(
        `$s\\ge 1$일 때 $|x|+|y|=s$인 점은 $x=0$이면 $y=\\pm s$의 $2$개, $y=0$이면 $x=\\pm s$의 $2$개, $x$, $y$가 모두 $0$이 아니면 $|x|=1, \\cdots, s-1$마다 부호가 네 가지여서 $4(s-1)$개이므로 모두 $4s$개이다. 예를 들어 $s=${sTop}$이면 $${4 * sTop}$개이다.`,
        `$|x|+|y|=s$인 점을 세었으나 부호나 좌표축 위의 점을 바르게 반영하지 못했다.`,
        // 검토(HC10301w 202 · 206 · 209): x의 값마다 세는 풀이에는 «4s개»가 나오지 않는다.
        startOf(
          `$|x|=t$로 놓아 $t=0$이나 $t=s$이면 $2$개씩, $0<t<s$이면 $4$개씩으로 $4s$개를 얻거나, $x$의 값마다 $x+y$가 ${word}인 $y$를 바로 세기로 했다.`,
          4 * sTop,
        ),
        [
          `$x$, $y$가 모두 $0$이 아닌 점에서 부호를 생각하지 않아 $s$마다 $4+(s-1)=s+3$개로 세어 $s=${sTop}$이면 $${wrongTop}$개로 셌다.`,
          wrongTop,
        ],
        4 * sTop,
        (odd ? 0 : 1) + wrongE,
      ),
      odd
        ? `$s=0$인 원점은 $x+y=0$이 짝수이므로 들지 않고, $s$가 홀수인 경우만 더한다.`
        : `$s=0$이면 원점 $1$개이고, $s$가 짝수인 경우만 더한다.`,
      odd
        ? row(
            `홀수인 $s$는 ${picked.map((t) => `$${t}$`).join(", ")}이므로 구하는 개수는 $${sum}=${v}$이다.`,
            `$s$가 홀수인 경우를 골랐으나 어느 한 값을 빠뜨렸거나 더하지 못했다.`,
            [
              `$x$의 값마다 $x+y$가 홀수인 $y$를 세면 ${none}$|x|=0, 1, \\cdots, ${top}$일 때 $${byX.join(", ")}$개이고, $x\\ne 0$이면 $x$의 부호가 두 가지이므로 $${byX[0]}+2\\times (${byX.slice(1).join("+")})=${v}$이다.`,
              v,
            ],
            [`원점까지 더해 $1+${sum}=${v + 1}$${ro(v + 1)} 구했다.`, v + 1],
            v,
            v + 1,
          )
        : row(
            `짝수인 $s$는 $0$, ${picked.map((t) => `$${t}$`).join(", ")}이므로 구하는 개수는 $1+${sum}=${v}$이다.`,
            `$s$가 짝수인 경우를 골랐으나 원점이나 어느 한 값을 빠뜨렸거나 더하지 못했다.`,
            [
              `$x$의 값마다 $x+y$가 짝수인 $y$를 세면 ${none}$|x|=0, 1, \\cdots, ${top}$일 때 $${byX.join(", ")}$개이고, $x\\ne 0$이면 $x$의 부호가 두 가지이므로 $${byX[0]}+2\\times (${byX.slice(1).join("+")})=${v}$이다.`,
              v,
            ],
            [`원점을 빠뜨려 $${sum}=${E}$${ro(E)} 구했다.`, E],
            v,
            E,
          ),
      last,
    ),
  };
}

const absPairs = spec({
  key: "integer-pairs-absolute-inequality",
  format: "서술형",
  difficulty: "심화상",
  title: "절댓값 부등식을 만족하는 정수 순서쌍",
  ability: "reasoning",
  plan: "좌표축 위의 점과 사분면 안의 점, 또는 |y|나 |x| + |y|의 값마다 경우를 나누어 세고, 부호에 따라 같은 개수가 생기는 것을 곱의 법칙으로, 경우끼리는 합의 법칙으로 합친다.",
  why: "절댓값 때문에 부호마다 같은 개수가 생기지만 0은 부호가 하나뿐이어서, 0인 경우를 갈라야 두 번 세지 않는다.",
  concepts: [1, 2],
  pre: [INEQUALITY, CASE, OR_RULE, AND_RULE],
  prompt: ABS_FORMS,
  args: [],
  more: {
    domain: "상한 n은 3~9. 발문 틀 넷",
    when: "n이 3 이상이어야 사분면 안의 점과 |y| ≥ 1인 경우, 0이 아닌 짝수 s가 모두 생긴다.",
    branch:
      "축 위와 사분면 / |y|의 값마다 / |x|+|y|의 값과 홀짝 / |x|+|y|의 값과 홀수",
    load: "상한 아홉 이하",
    each: () =>
      spread(
        grid([0, 1, 2, 3], span(3, 9)),
        "integer-pairs-absolute-inequality",
      ),
    // 검토(HC10301w 12 · 204): 첫째 · 둘째 틀은 공개 lattice-points-under-absolute-sum 과 판단이 같아 둘을 합쳐 다섯만 둔다
    // (이미 검토한 조건 가운데 공개 143과 같은 |x| + 2|y| ≤ 7, 그리고 |x| + |y| ≤ 4를 뺐다). 공개가 쓴 |x| + 2|y| ≤ 6도 피한다.
    test: (form, n) =>
      (form === 0 &&
        ![6, 7, 9].includes(n) &&
        "공개 유형과 판단이 같아 다섯까지") ||
      (form === 1 &&
        ![8, 9].includes(n) &&
        "공개 유형과 판단이 같아 다섯까지") ||
      // 공통 변조 시험(2026-12-24): 홀수 틀에서 n이 홀수이면 n + 1 로 늘려도 짝수인 합만 더해져 답이 같다.
      (form === 3 && n % 2 === 1 && "상한을 하나 늘려도 답이 같음"),
    twin: (form, n) => [`${form},${n}`, `v:${absValue(form, n)}`],
    audit: (form, n) => rubricFault(tryMake(() => makeAbs(form, n))),
    count: 10,
  },
  make: (form: number, n: number) => makeAbs(form, n),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 2 && N <= 12, "상한이 알맞지 않습니다.");
    const pts = tuples([range(-N, N), range(-N, N)]);
    const ok = [
      ([x, y]: readonly number[]) => Math.abs(x) + Math.abs(y) <= N,
      ([x, y]: readonly number[]) => Math.abs(x) + 2 * Math.abs(y) <= N,
      ([x, y]: readonly number[]) =>
        Math.abs(x) + Math.abs(y) <= N && (x + y) % 2 === 0,
      ([x, y]: readonly number[]) =>
        Math.abs(x) + Math.abs(y) <= N && Math.abs(x + y) % 2 === 1,
    ][form];
    const all = count(pts, ok);
    // 홀수 틀은 실제로 더하는 가장 큰 홀수 s에서 |x| + |y| = s 인 점을 센다. 짝수 틀은 N 그대로 둔다 — 짝수 N에서
    // N + 1로 바꾸면 홀수인 합만 더해져 답이 같으므로, 중간값이 N을 따라가야 변조 시험이 그것을 잡는다.
    const top = form === 3 ? N - ((N - 1) % 2) : N;
    const first = [
      count(pts, ([x, y]) => ok([x, y]) && (x === 0 || y === 0)),
      count(pts, ([x, y]) => ok([x, y]) && y === 0),
      count(pts, ([x, y]) => Math.abs(x) + Math.abs(y) === top),
      count(pts, ([x, y]) => Math.abs(x) + Math.abs(y) === top),
    ][form];
    return res(all, [first], [all]);
  },
});

/* ── 심화상 단답형: 제곱의 차로 나타낸 방정식의 해 ──────────────────────── */
// 결정적인 판단: 두 인수 (x - ky)(x + ky)의 합 · 차가 2x · 2ky 이므로 두 인수의 홀짝(또는 4로 나눈 나머지)이 맞아야
// 해가 되고, 자연수 · 정수에 따라 차례와 부호, y = 0 인 해를 따로 본다. 약수 쌍을 세는 것만으로는 답이 아니다.
// (첫 묶음 unit-fraction-sum-pairs 의 «(x - n)(y - n) = n²»처럼 문자를 옮겨 묶는 판단은 쓰지 않는다.)

const FAC_FORMS = [
  "방정식 $x^{2}-y^{2}=@$를 만족하는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.",
  "방정식 $x^{2}-y^{2}=@$를 만족하는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.",
  "방정식 $x^{2}-4y^{2}=@$를 만족하는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.",
] as const;
const FAC_BRANCH = [
  "자연수 — 홀짝이 같은 약수 쌍",
  "정수 — 차례와 부호 · y = 0",
  "x² − 4y² — 두 인수의 차가 4의 배수",
] as const;
const divs = (v: number) => range(1, v).filter((d) => v % d === 0);
/** 차례가 있는 양의 약수 쌍 (d, N/d) 가운데 홀짝이 같은 것의 d */
const sameParity = (N: number) => divs(N).filter((d) => (N / d - d) % 2 === 0);
/** d < e 인 쌍 가운데 e - d 가 step 의 배수인 것의 d */
const lowPairs = (N: number, step: number) =>
  divs(N).filter((d) => d * d < N && (N / d - d) % step === 0);
const facValue = (form: number, N: number) =>
  form === 0
    ? lowPairs(N, 2).length
    : form === 1
      ? 2 * sameParity(N).length
      : lowPairs(N, 4).length;
const pairT = (list: readonly (readonly [number, number])[]) =>
  list.map(([a, b]) => `(${a}, ${b})`).join(", ");
const eulN = (v: number) => ([2, 4, 5, 9].includes(v % 10) ? "를" : "을");

function makeFac(form: number, N: number): HighCase {
  const v = facValue(form, N);
  const low = divs(N).filter((d) => d * d < N);
  const root = Math.round(Math.sqrt(N));
  const square = root * root === N;
  const pairsOf = (ds: readonly number[]) =>
    pairT(ds.map((d) => [d, N / d] as const));
  if (form === 1) {
    const ds = sameParity(N);
    const A = ds.length;
    need(
      A >= 2 && A < divs(N).length,
      "홀짝이 다른 쌍과 같은 쌍이 모두 있어야 합니다.",
    );
    return {
      branch: FAC_BRANCH[1],
      form,
      slots: [N],
      answer: `$${v}$`,
      steps: [
        `$x^{2}-y^{2}=(x-y)(x+y)=${N}$이므로 $x-y=d$, $x+y=e$라 하면 $d$, $e$는 곱이 $${N}$인 정수이고, $d+e=2x$가 짝수이므로 홀짝이 같다.`,
        `$d$, $e$가 모두 양수일 때 차례를 생각한 $(d, e)$ 가운데 홀짝이 같은 것은 $${pairsOf(ds)}$의 $${A}$가지이다${square ? `($d=e=${root}$이면 $y=0$이다)` : ""}.`,
        `$d$, $e$가 모두 음수일 때는 위의 쌍의 부호를 모두 바꾼 $${A}$가지이다.`,
        `$(d, e)$마다 $x=\\dfrac{d+e}{2}$, $y=\\dfrac{e-d}{2}$가 하나씩 정해지므로 구하는 순서쌍의 개수는 $${A}+${A}=${v}$이다.`,
      ],
    };
  }
  const step = form === 0 ? 2 : 4;
  const ds = lowPairs(N, step);
  const left = low.filter((d) => !ds.includes(d));
  need(
    ds.length >= 2 && left.length >= 1,
    "해가 둘 이상이고 걸러지는 쌍이 있어야 합니다.",
  );
  const k = form === 0 ? "" : "2";
  const solve = ds.map(
    (d) => [(d + N / d) / 2, (N / d - d) / (2 * (form === 0 ? 1 : 2))] as const,
  );
  return {
    branch: FAC_BRANCH[form],
    form,
    slots: [N],
    answer: `$${v}$`,
    steps: [
      `$${form === 0 ? "x^{2}-y^{2}" : "x^{2}-4y^{2}"}=(x-${k}y)(x+${k}y)=${N}$이고, $x$, $y$가 자연수이므로 $x+${k}y>0$에서 $x-${k}y>0$이며 $x-${k}y<x+${k}y$이다.`,
      form === 0
        ? `$(x+y)-(x-y)=2y$는 짝수이므로 두 인수 $x-y$, $x+y$는 홀짝이 같다.`
        : `$(x+2y)-(x-2y)=4y$이므로 두 인수의 차는 $4$의 배수이어야 한다(이때 두 인수의 합 $2x$도 짝수이다).`,
      `$${N}$${eulN(N)} 작은 수와 큰 수의 곱으로 나타내는 쌍은 $${pairsOf(low)}$이고${square ? `($${root}\\times ${root}$은 $y=0$이 되어 뺀다)` : ""}, 이 가운데 ${form === 0 ? "홀짝이 같은" : "차가 $4$의 배수인"} 것은 $${pairsOf(ds)}$이다. 나머지 $${left.length}$쌍은 $y$가 자연수가 되지 않는다.`,
      `쌍마다 $x$, $y$가 하나씩 정해지므로 구하는 순서쌍은 $${pairT(solve)}$의 $${v}$개이다.`,
    ],
  };
}

const factorSolutions = spec({
  key: "solutions-of-difference-of-squares",
  format: "단답형",
  difficulty: "심화상",
  title: "제곱의 차로 나타낸 방정식의 해",
  ability: "reasoning",
  plan: "식을 두 인수의 곱으로 인수분해하고, 두 인수의 합 · 차가 x, y의 몇 배인지에서 두 인수의 홀짝(4로 나눈 나머지) 조건을 얻어, 그 조건을 만족하는 약수 쌍만 센다. 정수 해는 차례와 부호를 따로 센다.",
  why: "약수 쌍마다 해가 생기는 것이 아니라 두 인수의 합 · 차가 짝수(4의 배수)일 때만 x, y가 자연수가 되고, 정수 해에서는 차례와 부호, y = 0 인 해가 따로 생긴다.",
  concepts: [1, 2],
  pre: [QUAD_FACTOR, FACTORIZE, DIVISORS, CASE],
  prompt: FAC_FORMS,
  args: [],
  more: {
    domain: "우변 N은 첫째 · 셋째 틀 16~200, 둘째 틀 9~100",
    when: "해가 둘 이상이고, 조건에 걸러지는 약수 쌍이 하나 이상 있어야 홀짝(4의 배수) 판단이 답을 바꾼다. 같은 우변은 한 번만 쓴다.",
    branch:
      "자연수 — 홀짝이 같은 약수 쌍 / 정수 — 차례와 부호 · y = 0 / x² − 4y² — 두 인수의 차가 4의 배수",
    load: "우변 이백 이하",
    each: () => [
      ...spread(
        grid([2], span(16, 200)),
        "solutions-of-difference-of-squares:2",
      ),
      ...spread(
        grid([0], span(16, 200)),
        "solutions-of-difference-of-squares:0",
      ),
      ...spread(
        grid([1], span(9, 100)),
        "solutions-of-difference-of-squares:1",
      ),
    ],
    test: (form, N) => {
      const low = divs(N).filter((d) => d * d < N).length;
      if (form === 1)
        return (
          (sameParity(N).length < 2 ||
            sameParity(N).length === divs(N).length) &&
          "홀짝이 한쪽뿐"
        );
      const ok = lowPairs(N, form === 0 ? 2 : 4).length;
      return (ok < 2 || ok === low) && "해가 적거나 걸러지는 쌍이 없음";
    },
    twin: (form, N) => [`N:${N}`, `v:${facValue(form, N)}`],
    // 단답형이라 정답이 서로 달라야 하는데 우변 200 이하에서 답이 여덟 값뿐이다.
    count: 8,
  },
  make: (form: number, N: number) => makeFac(form, N),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 2 && N <= 200, "우변이 알맞지 않습니다.");
    const k = form === 2 ? 4 : 1;
    const xs = form === 1 ? range(-N, N) : range(1, N);
    return res(count(tuples([xs, xs]), ([x, y]) => x * x - k * y * y === N));
  },
});

/* ── 심화중 객관식: 전개식의 서로 다른 항의 개수 ─────────────────────────── */
// 결정적인 판단: 곱의 법칙으로 센 «곱해서 나오는 항»이 서로 다른 항인지 본다 — 두 식에 모두 있는 항은 빼면 지워지고,
// 두 괄호에 같은 문자가 있으면 ab와 ba가 동류항으로 합쳐지며, 차수만 다른 항은 차수의 합이 같으면 합쳐진다.

const EXP_FORMS = [
  "다항식 $(@)(@)-(@)(@)$를 전개하여 동류항끼리 정리했을 때, 서로 다른 항의 개수는?",
  "다항식 $(@)(@)$를 전개하여 동류항끼리 정리했을 때, 서로 다른 항의 개수는?",
  "다항식 $(@)(@)$를 전개하여 동류항끼리 정리했을 때, 서로 다른 항의 개수는?",
] as const;
const EXP_BRANCH = [
  "빼어서 지워지는 항",
  "같은 문자의 곱이 합쳐짐",
  "차수의 합이 같은 항이 합쳐짐",
] as const;
const LETTERS_A = ["a", "b", "c", "d"];
const LETTERS_X = ["x", "y", "z", "w"];
const plus = (list: readonly string[]) => list.join("+");
/** x의 거듭제곱 `x^{3}`(1이면 x, 0이면 1) */
const xp = (e: number) => (e === 0 ? "1" : e === 1 ? "x" : `x^{${e}}`);
/** 첫째 틀 [s, t, s2, t2], 둘째 틀 [k, u, w], 셋째 틀 [m, p, k]의 값 */
const expValue = (form: number, a: number, b: number, c: number, d: number) => {
  if (form === 0) return a * b + c * d - 2 * Math.min(a, c) * Math.min(b, d);
  if (form === 1) return (a * (a + 1)) / 2 + a * (b + c) + b * c;
  return a + (c - 1) * b + 1;
};
const expSlots = (
  form: number,
  a: number,
  b: number,
  c: number,
  d: number,
): string[] => {
  if (form === 0)
    return [
      plus(LETTERS_A.slice(0, a)),
      plus(LETTERS_X.slice(0, b)),
      plus(LETTERS_A.slice(0, c)),
      plus(LETTERS_X.slice(0, d)),
    ];
  if (form === 1) {
    const shared = LETTERS_A.slice(0, a);
    return [
      plus([...shared, ...["p", "q", "r"].slice(0, b)]),
      plus([...shared, ...LETTERS_X.slice(0, c)]),
    ];
  }
  return [
    plus(range(0, a).map(xp)),
    plus(range(0, c - 1).map((j) => xp(j * b))),
  ];
};

function makeExp(
  form: number,
  a: number,
  b: number,
  c: number,
  d: number,
  pick: At,
): HighCase {
  const v = expValue(form, a, b, c, d);
  const slots = expSlots(form, a, b, c, d);
  if (form === 0) {
    const [P, Q, C] = [a * b, c * d, Math.min(a, c) * Math.min(b, d)];
    const steps = [
      `$(${slots[0]})(${slots[1]})$를 전개하면 곱의 법칙에 의하여 $${a}\\times ${b}=${P}$개의 항이 나오고 모두 서로 다르다. $(${slots[2]})(${slots[3]})$도 $${c}\\times ${d}=${Q}$개의 서로 다른 항이 나온다.`,
      `두 전개식에 모두 있는 항은 $${plus(LETTERS_A.slice(0, Math.min(a, c)))}$의 문자와 $${plus(LETTERS_X.slice(0, Math.min(b, d)))}$의 문자를 하나씩 곱한 $${Math.min(a, c)}\\times ${Math.min(b, d)}=${C}$개이고, 빼면 지워진다.`,
      `따라서 남는 항은 첫째 식에만 있는 $${P}-${C}=${P - C}$개와 둘째 식에만 있는 $${Q}-${C}=${Q - C}$개로 $${P - C}+${Q - C}=${v}$개이다.`,
    ];
    const slips: [number, string][] = [
      [
        P + Q,
        `지워지는 항을 생각하지 않아 $${P}+${Q}=${P + Q}$${ro(P + Q)} 구했다.`,
      ],
      [
        P + Q - C,
        `두 식에 모두 있는 항을 한 번만 빼어 $${P}+${Q}-${C}=${P + Q - C}$${ro(P + Q - C)} 구했다.`,
      ],
      [
        Math.abs(P - Q),
        `두 식의 항의 개수를 빼어 $${Math.max(P, Q)}-${Math.min(P, Q)}=${Math.abs(P - Q)}$${ro(Math.abs(P - Q))} 구했다.`,
      ],
      [
        P - C,
        `첫째 식에만 있는 항만 세어 $${P}-${C}=${P - C}$${ro(P - C)} 구했다.`,
      ],
      [
        Q - C,
        `둘째 식에만 있는 항만 세어 $${Q}-${C}=${Q - C}$${ro(Q - C)} 구했다.`,
      ],
      [C, `두 식에 모두 있는 항의 개수 $${C}$${ro(C)} 구했다.`],
      [
        a + b + c + d,
        `곱의 법칙 대신 괄호 안의 문자 수를 모두 더해 $${a}+${b}+${c}+${d}=${a + b + c + d}$${ro(a + b + c + d)} 구했다.`,
      ],
      [
        P + Q + C,
        `지워지는 항을 오히려 한 번 더 세어 $${P}+${Q}+${C}=${P + Q + C}$${ro(P + Q + C)} 구했다.`,
      ],
      [
        (a + c) * (b + d) - 2 * C,
        `두 식의 문자를 모아 $(${a}+${c})\\times (${b}+${d})$개의 항이 나온다고 보고 지워지는 항을 빼어 $${(a + c) * (b + d)}-${2 * C}=${(a + c) * (b + d) - 2 * C}$${ro((a + c) * (b + d) - 2 * C)} 구했다.`,
      ],
    ];
    return {
      branch: EXP_BRANCH[0],
      form,
      slots,
      answer: `$${v}$`,
      steps,
      wrong: placed(v, slips, pick),
    };
  }
  if (form === 1) {
    const [k, u, w] = [a, b, c];
    const shared = LETTERS_A.slice(0, k);
    const mixed: string[] = [];
    for (let i = 0; i < k; i++)
      for (let j = i + 1; j < k; j++) mixed.push(`${shared[i]}${shared[j]}`);
    const M = mixed.length;
    const product = (k + u) * (k + w);
    const steps = [
      `곱의 법칙에 의하여 곱해서 나오는 항은 $${k + u}\\times ${k + w}=${product}$개이지만, 두 괄호에 모두 있는 문자 $${shared.join(", ")}$끼리의 곱에는 동류항이 생긴다.`,
      `$${shared.join(", ")}$끼리의 곱은 제곱인 항 $${shared.map((s) => `${s}^{2}`).join(", ")}$의 $${k}$개와 서로 다른 두 문자의 곱 $${mixed.join(", ")}$의 $${M}$개이다(예를 들어 $${shared[0]}\\times ${shared[1]}$과 $${shared[1]}\\times ${shared[0]}$은 같은 항이다).`,
      `나머지 곱은 두 괄호에 모두 있는 문자와 둘째 괄호에만 있는 문자의 곱, 첫째 괄호에만 있는 문자와 두 괄호에 모두 있는 문자의 곱, 첫째 괄호에만 있는 문자와 둘째 괄호에만 있는 문자의 곱으로 모두 서로 다르므로 $${k}\\times ${w}+${u}\\times ${k}+${u}\\times ${w}=${k * w + u * k + u * w}$개이다.`,
      `따라서 서로 다른 항의 개수는 $${k}+${M}+${k * w + u * k + u * w}=${v}$이다.`,
    ];
    const slips: [number, string][] = [
      [
        product,
        `동류항을 생각하지 않아 $${k + u}\\times ${k + w}=${product}$${ro(product)} 구했다.`,
      ],
      [
        M + k * w + u * k + u * w,
        `제곱인 항 $${k}$개를 빠뜨려 $${M}+${k * w + u * k + u * w}=${M + k * w + u * k + u * w}$${ro(M + k * w + u * k + u * w)} 구했다.`,
      ],
      [
        product - 2 * M,
        `합쳐지는 두 항을 모두 지워 $${product}-2\\times ${M}=${product - 2 * M}$${ro(product - 2 * M)} 구했다.`,
      ],
      [
        k + M + u * w,
        `두 괄호에 모두 있는 문자와 한쪽에만 있는 문자의 곱을 빠뜨려 $${k}+${M}+${u * w}=${k + M + u * w}$${ro(k + M + u * w)} 구했다.`,
      ],
      [
        k + M + k * w + u * w,
        `첫째 괄호에만 있는 문자와 두 괄호에 모두 있는 문자의 곱을 빠뜨려 $${k}+${M}+${k * w}+${u * w}=${k + M + k * w + u * w}$${ro(k + M + k * w + u * w)} 구했다.`,
      ],
      [
        2 * k + u + w,
        `곱의 법칙 대신 괄호 안의 문자 수를 더해 $${k + u}+${k + w}=${2 * k + u + w}$${ro(2 * k + u + w)} 구했다.`,
      ],
      [
        product - k,
        `제곱인 항이 합쳐진다고 보아 $${product}-${k}=${product - k}$${ro(product - k)} 구했다.`,
      ],
      [
        product + M,
        `서로 다른 두 문자의 곱을 따로 한 번 더 세어 $${product}+${M}=${product + M}$${ro(product + M)} 구했다.`,
      ],
    ];
    return {
      branch: EXP_BRANCH[1],
      form,
      slots,
      answer: `$${v}$`,
      steps,
      wrong: placed(v, slips, pick),
    };
  }
  const [m, p, k] = [a, b, c];
  const top = m + (k - 1) * p;
  const product = (m + 1) * k;
  const steps = [
    `곱해서 나오는 항은 $x^{i}\\times x^{${p}j}$ 꼴이므로 차수는 $i+${p}j$($i=${seq(0, m)}$, $j=${seq(0, k - 1)}$)이고, 곱의 법칙에 의하여 $${m + 1}\\times ${k}=${product}$개가 나오지만 차수가 같은 항은 동류항이다.`,
    `$j$를 정하면 차수는 $${p}j$부터 $${p}j+${m}$까지 이어지고, 다음 $j$의 차수는 $${p}(j+1)\\le ${p}j+${m}+1$에서 시작하므로 빈 차수가 없다.`,
    `따라서 차수는 $0$부터 $${top}$까지 모두 나오므로 서로 다른 항의 개수는 $${top}+1=${v}$이다.`,
  ];
  const overlap = m + 1 - p;
  const slips: [number, string][] = [
    [
      product,
      `동류항을 생각하지 않아 $${m + 1}\\times ${k}=${product}$${ro(product)} 구했다.`,
    ],
    [top, `상수항을 빠뜨려 가장 높은 차수 $${top}$${eulN(top)} 답으로 썼다.`],
    [
      m + 1 + k,
      `곱의 법칙 대신 두 괄호의 항의 수를 더해 $${m + 1}+${k}=${m + 1 + k}$${ro(m + 1 + k)} 구했다.`,
    ],
    [
      m + k * p + 1,
      `가장 높은 차수를 $${m}+${p}\\times ${k}=${m + k * p}$로 보아 $${m + k * p}+1=${m + k * p + 1}$${ro(m + k * p + 1)} 구했다.`,
    ],
    [
      product - overlap,
      `겹치는 차수 $${overlap}$개를 한 번만 빼어 $${product}-${overlap}=${product - overlap}$${ro(product - overlap)} 구했다.`,
    ],
    [
      (m + 1) * (k - 1) + 1,
      `둘째 괄호의 상수항이 아닌 항과 곱한 $${m + 1}\\times ${k - 1}$개만 서로 다르고 상수항과 곱한 항은 상수항 하나만 남는다고 보아 $${m + 1}\\times ${k - 1}+1=${(m + 1) * (k - 1) + 1}$${ro((m + 1) * (k - 1) + 1)} 구했다.`,
    ],
    [
      product + 1,
      `상수항을 한 번 더 세어 $${product}+1=${product + 1}$${ro(product + 1)} 구했다.`,
    ],
    [
      m * k,
      `첫째 괄호의 상수항을 빠뜨려 $${m}\\times ${k}=${m * k}$${ro(m * k)} 구했다.`,
    ],
  ];
  return {
    branch: EXP_BRANCH[2],
    form,
    slots,
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick),
  };
}

const expandTerms = spec({
  key: "distinct-terms-of-expansion",
  format: "객관식",
  difficulty: "심화중",
  title: "전개식의 서로 다른 항의 개수",
  ability: "reasoning",
  plan: "곱의 법칙으로 곱해서 나오는 항을 센 뒤, 지워지는 항 · 같은 문자의 곱 · 차수의 합이 같은 항처럼 동류항이 되는 것을 가려 서로 다른 항만 센다.",
  why: "곱의 법칙의 수가 곧 항의 수가 되는 것은 곱해서 나오는 항이 모두 다를 때뿐이다.",
  concepts: [2, 1],
  pre: [AND_RULE, OR_RULE, POLY_EXPAND],
  prompt: EXP_FORMS,
  args: [],
  more: {
    domain:
      "첫째 틀은 문자 수 (s, t), (s2, t2)가 엇갈림(한쪽은 a 쪽이, 다른 쪽은 x 쪽이 많음), 둘째 틀은 같은 문자 k가 2~3 · 다른 문자 u, w가 1~3, 셋째 틀은 첫째 괄호의 가장 높은 차수 m이 2~4 · 둘째 괄호의 간격 p가 2~m · 항 k가 2~3",
    when: "엇갈려야 지워지지 않는 항이 두 식에 모두 남고, p ≤ m이어야 차수가 겹친다.",
    branch:
      "빼어서 지워지는 항 / 같은 문자의 곱이 합쳐짐 / 차수의 합이 같은 항이 합쳐짐",
    load: "항 서른 개 이하",
    each: () =>
      withAtTurn([
        ...spread(
          grid([0], span(2, 4), span(1, 3), span(1, 4), span(1, 3)),
          "distinct-terms-of-expansion:0",
        ),
        ...spread(
          grid([1], span(2, 3), span(1, 3), span(1, 3), [0]),
          "distinct-terms-of-expansion:1",
        ),
        ...spread(
          grid([2], span(2, 4), span(2, 4), span(2, 3), [0]),
          "distinct-terms-of-expansion:2",
        ),
      ]),
    test: (form, a, b, c, d) =>
      (form === 0 &&
        !((a > c && b < d) || (a < c && b > d)) &&
        "엇갈리지 않음") ||
      (form === 0 &&
        (Math.min(a, c) < 1 || Math.min(b, d) < 1 || a * b + c * d > 24) &&
        "항이 많거나 겹침 없음") ||
      (form === 1 && b === c && "다른 문자의 수가 같음") ||
      (form === 2 && b > a && "차수가 겹치지 않음") ||
      // 검토(HC10301w 11 · 134 · 137): 셋째 틀은 «차수가 빠짐없이 나온다»는 판단 하나라 난도(심화중)에 못 미친다.
      (form === 2 && "판단이 하나뿐"),
    twin: (form, a, b, c, d) => [
      `${form},${a},${b},${c},${d}`,
      `v:${expValue(form, a, b, c, d)}`,
    ],
    // 셋째 틀을 빼면 두 갈래이고 갈래마다 절반까지라 여섯이 최대다.
    count: 6,
  },
  make: (form: number, a: number, b: number, c: number, d: number, pick: At) =>
    makeExp(form, a, b, c, d, pick),
  check(slots, form) {
    fresh();
    const terms = slots.map((s) => s.split("+"));
    if (form === 0) {
      const mono = (A: readonly string[], X: readonly string[]) =>
        A.flatMap((p) => X.map((q) => `${p}${q}`));
      const P = new Set(mono(terms[0], terms[1]));
      const Q = new Set(mono(terms[2], terms[3]));
      return res(
        [...P].filter((t) => !Q.has(t)).length +
          [...Q].filter((t) => !P.has(t)).length,
      );
    }
    if (form === 1) {
      const all = terms[0].flatMap((p) =>
        terms[1].map((q) => [p, q].sort().join("")),
      );
      return res(new Set(all).size);
    }
    const deg = (t: string) =>
      t === "1" ? 0 : t === "x" ? 1 : int(t.replace(/^x\^\{(\d+)\}$/, "$1"));
    const all = terms[0].flatMap((p) => terms[1].map((q) => deg(p) + deg(q)));
    // 해설이 적는 가장 높은 차수도 발문에서 다시 구한다(괄호 안의 차수 하나를 바꾸면 답이 같아도 이 값이 바뀐다).
    return res(new Set(all).size, Math.max(...all));
  },
});

/* ── 심화하 단답형: 두 근의 부호로 정하는 계수의 순서쌍 ──────────────────── */
// 결정적인 판단: 근의 부호를 근과 계수의 관계(합 -a · 곱 b)의 부호로 바꾸고, 곱이 음수이면 판별식이 저절로 양수라
// 판별식을 따로 따지지 않아도 되지만, 두 근이 같은 부호이면 판별식이 상한과 함께 b의 개수를 정한다.

// 검토(HC10301w 8 · 11): a의 범위가 0에 대하여 대칭이면 합의 부호를 거꾸로 읽어도 답이 같아, 범위를 «-p 이상 q 이하»로
// 비대칭으로 둔다(p ≠ q). 두 틀 모두 a < 0 쪽(p)만 답에 닿고, 부호를 거꾸로 읽은 학생은 q 쪽을 쓴다.
// 첫째 틀(곱만 음수)은 경우 나누기가 없어 난도에 못 미쳐 뽑지 않는다(틀 번호를 지키려고 틀은 둔다).
const SIGN_HEAD =
  "$a$는 $-@$ 이상 $@$ 이하인 정수이고 $b$는 절댓값이 $@$ 이하인 정수일 때,";
const SIGN_FORMS = [
  `${SIGN_HEAD} 이차방정식 $x^{2}+ax+b=0$이 부호가 서로 다른 두 실근을 갖도록 하는 순서쌍 $(a, b)$의 개수를 구하시오.`,
  `${SIGN_HEAD} 이차방정식 $x^{2}+ax+b=0$의 두 근이 모두 양수가 되도록 하는 순서쌍 $(a, b)$의 개수를 구하시오. (단, 중근도 두 근으로 본다.)`,
  `${SIGN_HEAD} 이차방정식 $x^{2}+ax+b=0$이 부호가 서로 다른 두 실근을 갖고 양수인 근이 음수인 근의 절댓값보다 크도록 하는 순서쌍 $(a, b)$의 개수를 구하시오.`,
] as const;
const SIGN_BRANCH = [
  "곱이 음수 — 판별식이 저절로 양수",
  "합 · 곱이 양수 — 판별식과 상한",
  "곱이 음수이고 합이 양수",
] as const;
/** 두 근이 모두 양수: a = -t (t = 1..p), 1 ≤ b ≤ min(k, ⌊t²/4⌋) */
const posRoots = (p: number, k: number) =>
  range(1, p).map((t) => Math.min(k, Math.floor((t * t) / 4)));
const signValue = (form: number, p: number, q: number, k: number) =>
  form === 0
    ? (p + q + 1) * k
    : form === 1
      ? posRoots(p, k).reduce((s, c) => s + c, 0)
      : p * k;
/** 합의 부호를 거꾸로 읽은 수(a > 0 쪽을 쓴 것) */
const signReversed = (form: number, p: number, q: number, k: number) =>
  signValue(form, q, p, k);

function makeSign(form: number, p: number, q: number, k: number): HighCase {
  need(form !== 0, "첫째 틀은 쓰지 않습니다.");
  const v = signValue(form, p, q, k);
  const head = `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$이다.`;
  if (form === 2)
    return {
      branch: SIGN_BRANCH[2],
      form,
      slots: [p, q, k],
      answer: `$${v}$`,
      steps: [
        head,
        `부호가 서로 다른 두 실근이려면 $\\alpha\\beta=b<0$이고, 이때 판별식 $a^{2}-4b$는 $a^{2}\\ge 0$, $-4b>0$이므로 언제나 양수이다.`,
        `양수인 근이 음수인 근의 절댓값보다 크면 두 근의 합이 양수이므로 $\\alpha+\\beta=-a>0$, 곧 $a<0$이다.`,
        `따라서 $a$는 $-${p}$부터 $-1$까지 $${p}$가지, $b$는 $-${k}$부터 $-1$까지 $${k}$가지이므로 곱의 법칙에 의하여 $${p}\\times ${k}=${v}$이다.`,
      ],
    };
  const m = p;
  const per = posRoots(m, k);
  const capT = range(1, m).find((t) => Math.floor((t * t) / 4) >= k);
  need(
    capT !== undefined && capT <= m - 1 && per.filter((c) => c > 0).length >= 2,
    "상한에 걸리는 a와 안 걸리는 a가 모두 있어야 합니다.",
  );
  const free = range(1, m).filter(
    (t) => Math.floor((t * t) / 4) < k && Math.floor((t * t) / 4) > 0,
  );
  return {
    branch: SIGN_BRANCH[1],
    form,
    slots: [p, q, k],
    answer: `$${v}$`,
    steps: [
      head,
      `두 근이 모두 양수이려면 판별식 $a^{2}-4b\\ge 0$이고 $\\alpha+\\beta=-a>0$, $\\alpha\\beta=b>0$이어야 하므로 $a<0$, $b\\ge 1$, $4b\\le a^{2}$이다.`,
      `$a=-t$($t=${seq(1, m)}$)로 놓으면 $1\\le b\\le \\dfrac{t^{2}}{4}$이고 $b\\le ${k}$이다. $t=1$이면 $b$가 없고, ${free.length ? `$t=${free.join(", ")}$이면 $b$는 ${free.length > 1 ? "차례로 " : ""}$${free.map((t) => Math.floor((t * t) / 4)).join(", ")}$가지, ` : ""}$t\\ge ${capT}$이면 $\\dfrac{t^{2}}{4}\\ge ${k}$이므로 $b$는 $${k}$가지씩이다.`,
      `따라서 구하는 순서쌍의 개수는 $${per.filter((c) => c > 0).join("+")}=${v}$이다.`,
    ],
  };
}

const rootSigns = spec({
  key: "coefficient-pairs-by-root-signs",
  format: "단답형",
  difficulty: "심화하",
  title: "두 근의 부호로 정하는 계수의 순서쌍",
  ability: "reasoning",
  plan: "두 근의 부호 조건을 근과 계수의 관계로 계수의 부호 조건으로 바꾸고, 같은 부호의 두 근이면 판별식과 범위의 상한을 함께 보아 a의 값마다 b를 센다.",
  why: "두 근의 곱이 음수이면 판별식이 저절로 양수이므로 곱의 법칙 하나로 세지만, 두 근이 모두 양수이면 a의 값마다 판별식이 허락하는 b의 수가 달라 합의 법칙으로 센다.",
  concepts: [1, 2],
  pre: [VIETA, DISCRIMINANT, INEQUALITY],
  prompt: SIGN_FORMS,
  args: [],
  idle: {
    slots: [1],
    why: "두 틀 모두 근의 합의 부호에서 a < 0이어야 하므로 a의 양수 쪽 끝 q는 답에 닿지 않는다 — 합의 부호를 거꾸로 읽은 학생이 이 끝을 써서 다른 답을 내게 하는 자리이다(검토 HC10301w 8).",
  },
  more: {
    domain:
      "a는 -p 이상 q 이하(p, q는 2~8, p ≠ q), b의 절댓값 상한 k는 2~9. 발문 틀은 둘째 · 셋째",
    when: "둘째 틀은 판별식이 b를 정하는 a와 상한 k가 b를 정하는 a가 모두 있어야 한다(p가 4 이상). 부호를 거꾸로 읽은 수가 정답과 달라야 한다.",
    branch: "합 · 곱이 양수 — 판별식과 상한 / 곱이 음수이고 합이 양수",
    load: "순서쌍 이백 개 이하",
    each: () =>
      spread(
        grid([1, 2], span(2, 8), span(2, 8), span(2, 9)),
        "coefficient-pairs-by-root-signs",
      ),
    test: (form, p, q, k) =>
      (p === q && "a의 범위가 대칭") ||
      (p === k && "상한이 같음") ||
      (signReversed(form, p, q, k) === signValue(form, p, q, k) &&
        "부호를 거꾸로 읽은 수가 정답과 같음") ||
      (form === 1 &&
        tryMake(() => makeSign(form, p, q, k)) === null &&
        "상한에 걸리는 a가 없음") ||
      (form === 2 && p > 6 && "범위가 넓음"),
    // q는 답에 닿지 않으므로 q만 다른 조건은 같은 문항이다.
    twin: (form, p, q, k) => [
      `${form},${p},${k}`,
      `v:${signValue(form, p, q, k)}`,
    ],
    count: 8,
  },
  make: (form: number, p: number, q: number, k: number) =>
    makeSign(form, p, q, k),
  check(slots, form) {
    fresh();
    const [p, q, k] = slots.map(int);
    need(
      p >= 1 && q >= 1 && k >= 1 && p <= 30 && q <= 30 && k <= 30,
      "범위가 알맞지 않습니다.",
    );
    const box = tuples([range(-p, q), range(-k, k)]);
    const ok = ([a, b]: readonly number[]) => {
      const D = a * a - 4 * b;
      if (D < 0) return false;
      const r1 = (-a - Math.sqrt(D)) / 2;
      const r2 = (-a + Math.sqrt(D)) / 2;
      if (form === 0) return D > 0 && r1 < 0 && r2 > 0;
      if (form === 1) return r1 > 0;
      return D > 0 && r1 < 0 && r2 > 0 && r2 > -r1;
    };
    return res(count(box, ok));
  },
});

/* ── 심화중 서술형: 디지털 시계의 시각 ─────────────────────────────────── */
// 결정적인 판단: 시(00 ~ 23)와 분(00 ~ 59)은 자리마다 쓸 수 있는 숫자의 범위가 다르다. 그래서 숫자 네 개를 한꺼번에
// 세지 않고 시와 분을 따로 세어 짝짓거나(합), 시의 십의 자리와 «시의 일의 자리가 분의 십의 자리 범위(0 ~ 5) 안인가»로
// 나누거나(모두 다른 숫자), 시마다 나누어떨어지는 분을 센다(나누어떨어짐 — 0분 포함). 범위가 같은 숫자 카드 유형과 다르다.

const CLOCK_HEAD =
  "디지털 시계는 하루의 시각을 $00:00$부터 $23:59$까지 시를 나타내는 두 숫자와 분을 나타내는 두 숫자로 나타낸다. 예를 들어 오후 $3$시 $7$분은 $15:07$로 나타낸다.";
const CLOCK_FORMS = [
  `${CLOCK_HEAD} 이 시계에 나타나는 시각 가운데 네 숫자의 합이 $@$인 시각의 수를 구하고, 그 과정을 서술하시오.`,
  `${CLOCK_HEAD} 이 시계에 나타나는 시각 가운데 네 숫자가 모두 다르고 숫자 $@$를 쓰지 않는 시각의 수를 구하고, 그 과정을 서술하시오.`,
  `${CLOCK_HEAD} 이 시계가 $1$시 $0$분부터 $@$시 $59$분까지 나타내는 시각 가운데 분을 나타내는 수가 시를 나타내는 수로 나누어떨어지는 시각의 수를 구하고, 그 과정을 서술하시오. (단, $0$은 어떤 자연수로도 나누어떨어진다.)`,
] as const;
const CLOCK_BRANCH = [
  "시와 분의 숫자의 합을 짝짓기",
  "시의 일의 자리가 분의 십의 자리 범위 안인가",
  "시마다 나누어떨어지는 분",
] as const;
const digitSum = (v: number) => Math.floor(v / 10) + (v % 10);
/** 시(00 ~ last)와 분(00 ~ 59)의 두 숫자의 합이 s인 것의 개수 */
const hourSums = (last = 23) =>
  range(0, 18).map(
    (s) => range(0, last).filter((h) => digitSum(h) === s).length,
  );
const MINUTE_SUMS = range(0, 18).map(
  (s) => range(0, 59).filter((m) => digitSum(m) === s).length,
);
/** 네 숫자의 합이 k인 시각의 수(시를 00 ~ last로 볼 때) */
const clockSum = (k: number, last = 23) => {
  const H = hourSums(last);
  return range(0, 18).reduce(
    (t, a) => t + H[a] * (a <= k && k - a <= 18 ? MINUTE_SUMS[k - a] : 0),
    0,
  );
};
/** 네 숫자가 모두 다르고 d를 쓰지 않는 시각: 시의 십의 자리 p마다 [q ≤ 5인 q의 수, q ≥ 6인 q의 수, 분의 십의 자리 가짓수] */
const distinctParts = (
  d: number,
  qTop: (p: number) => number = (p) => (p === 2 ? 3 : 9),
) =>
  [0, 1, 2]
    .filter((p) => p !== d)
    .map((p) => {
      const qs = range(0, qTop(p)).filter((q) => q !== p && q !== d);
      const r = 5 - (d <= 5 ? 1 : 0);
      return {
        p,
        low: qs.filter((q) => q <= 5).length,
        high: qs.filter((q) => q >= 6).length,
        r,
      };
    });
const distinctValue = (d: number, qTop?: (p: number) => number, flat = false) =>
  distinctParts(d, qTop).reduce(
    (t, { low, high, r }) =>
      t + (flat ? (low + high) * r : low * (r - 1) + high * r) * 6,
    0,
  );
/** 네 숫자가 모두 다른 시각의 수(쓰지 않는 숫자의 조건 없이) — 조건을 거꾸로 읽은 수를 셀 때 쓴다. */
const ALL_DISTINCT = range(0, 23).reduce(
  (t, h) =>
    t +
    range(0, 59).filter(
      (m) =>
        new Set([Math.floor(h / 10), h % 10, Math.floor(m / 10), m % 10])
          .size === 4,
    ).length,
  0,
);
/** 1시부터 n시까지, 분(0 ~ top)이 시로 나누어떨어지는 시각의 수 */
const divisibleValue = (n: number, top = 59, zero = true) =>
  range(1, n).reduce((t, h) => t + Math.floor(top / h) + (zero ? 1 : 0), 0);

function makeClock(form: number, x: number): HighCase {
  const last = (v: number) => `따라서 구하는 시각의 수는 $${v}$이다.`;
  if (form === 0) {
    const k = x;
    const v = clockSum(k);
    const H = hourSums();
    const as = range(0, 10).filter(
      (a) => a <= k && k - a <= 14 && H[a] > 0 && MINUTE_SUMS[k - a] > 0,
    );
    const hs = as.map((a) => H[a]);
    const ms = as.map((a) => MINUTE_SUMS[k - a]);
    const wrongH = hourSums(29);
    const vWide = clockSum(k, 29);
    const vAdd = as.reduce((t, a) => t + H[a] + MINUTE_SUMS[k - a], 0);
    const terms = as.map((_, i) => `${hs[i]}\\times ${ms[i]}`).join("+");
    const added = as.map((_, i) => `${hs[i]}+${ms[i]}`).join("+");
    const aList = seq(as[0], as[as.length - 1]);
    return {
      branch: CLOCK_BRANCH[0],
      form,
      slots: [k],
      answer: `$${v}$`,
      steps: twoRows(
        `시각은 시를 나타내는 $00$부터 $23$까지의 두 자리 수와 분을 나타내는 $00$부터 $59$까지의 두 자리 수를 하나씩 짝지은 것이다. 시의 두 숫자의 합을 $a$라 하면 분의 두 숫자의 합은 $${k}-a$이어야 한다. 시의 두 숫자의 합은 $0$부터 $10$까지($19$의 $1+9$가 가장 크다), 분의 두 숫자의 합은 $0$부터 $14$까지($59$의 $5+9$)이므로 $a$는 $${as[0]}$부터 $${as[as.length - 1]}$까지이고, $a$마다 시의 개수와 분의 개수를 곱하고 $a$끼리 더한다.`,
        row(
          `시의 두 숫자의 합이 $a$인 시는 십의 자리가 $2$이면 $20$부터 $23$까지뿐이므로, $a=${aList}$일 때 차례로 $${hs.join(", ")}$개이다.`,
          `$a$마다 시의 개수를 세었으나 $20$시부터 $23$시까지뿐임을 반영하지 못했거나 어느 하나를 잘못 셌다.`,
          startOf(
            `시의 십의 자리가 $0$, $1$, $2$인 경우로 나누어 일의 자리마다 바로 세기로 했다.`,
            hs.join(", "),
          ),
          [
            `시를 $00$부터 $29$까지로 보아 $a=${aList}$일 때 시를 차례로 $${as.map((a) => wrongH[a]).join(", ")}$개로 세었다.`,
            as.map((a) => wrongH[a]).join(", "),
          ],
          hs.join(", "),
          vWide,
        ),
        `분의 두 숫자의 합이 $${k}-a$인 분은 십의 자리가 $0$부터 $5$까지이므로, $a=${aList}$일 때 차례로 $${ms.join(", ")}$개이다.`,
        row(
          `$a$마다 시와 분을 짝짓는 경우는 곱의 법칙에 의하여 시의 개수와 분의 개수의 곱이고, $a$끼리는 합의 법칙으로 더하므로 $${terms}=${v}$이다.`,
          `$a$마다 시와 분의 개수를 구했으나 곱하지 않았거나 어느 한 $a$를 빠뜨렸다.`,
          [
            `분의 두 숫자의 합 $b$마다 시의 두 숫자의 합이 $${k}-b$인 시의 개수를 곱해 더해도 $${v}$이다.`,
            v,
          ],
          [
            `$a$마다 시의 개수와 분의 개수를 곱하지 않고 더해 $${added}=${vAdd}$${ro(vAdd)} 구했다.`,
            vAdd,
          ],
          v,
          vAdd,
        ),
        last(v),
      ),
    };
  }
  if (form === 1) {
    const d = x;
    const v = distinctValue(d);
    const parts = distinctParts(d);
    const r = parts[0].r;
    const each = parts.map(({ low, high }) => (low * (r - 1) + high * r) * 6);
    const flat = distinctValue(d, undefined, true);
    const wide = distinctValue(d, () => 9);
    const [first, ...rest] = parts;
    const line = ({ p, low, high }: (typeof parts)[number], i: number) =>
      high
        ? `$p=${p}$이면 $q$가 $5$ 이하인 것이 $${low}$가지(이때 $r$는 $${r - 1}$가지), $6$ 이상인 것이 $${high}$가지(이때 $r$는 $${r}$가지)이므로 $(${low}\\times ${r - 1}+${high}\\times ${r})\\times 6=${each[i]}$가지`
        : `$p=${p}$이면 $q$는 $3$ 이하여서 $5$ 이하인 것만 $${low}$가지이고 $r$는 $${r - 1}$가지이므로 $${low}\\times ${r - 1}\\times 6=${each[i]}$가지`;
    const ps = parts.map((x) => x.p);
    return {
      branch: CLOCK_BRANCH[1],
      form,
      slots: [d],
      answer: `$${v}$`,
      steps: twoRows(
        `시각을 $pq:rs$로 나타내면 $p$는 $${ps.join(", ")}$ 가운데 하나이고($${d}$를 쓰지 않는다) $p=2$이면 $q\\le 3$, 언제나 $r\\le 5$이다. $r$는 $0$부터 $5$까지에서 $p$${d <= 5 ? `, $${d}$` : ""}와 $q$를 빼야 하는데, $q$가 $5$ 이하이면 $r$에서 빠지고 $6$ 이상이면 빠지지 않으므로 $p$마다 $q$가 $5$ 이하인지로 나눈다. $s$는 $p$, $q$, $r$와 $${d}$를 뺀 $6$가지이다.`,
        row(
          `${line(first, 0)}이다.`,
          `$p$를 정한 뒤 $q$, $r$, $s$를 세었으나 $q$가 $5$ 이하인지에 따라 $r$의 가짓수가 달라짐을 반영하지 못했다.`,
          startOf(
            `$p$마다 $r$를 먼저 정한 뒤 $q$, $s$를 정하는 순서로 세기로 했다.`,
            each[0],
          ),
          [
            `$q$가 $5$ 이하일 때도 $r$를 $${r}$가지로 세어 $p=${first.p}$이면 $${first.low + first.high}\\times ${r}\\times 6=${(first.low + first.high) * r * 6}$가지로 셌다.`,
            (first.low + first.high) * r * 6,
          ],
          each[0],
          flat,
        ),
        `같은 방법으로 ${rest.map((x, i) => line(x, i + 1)).join(", ")}이다.`,
        row(
          `합의 법칙에 의하여 구하는 시각의 수는 $${each.join("+")}=${v}$이다.`,
          `$p$마다 센 수를 구했으나 더하지 못했거나 $p=2$일 때 $q\\le 3$임을 반영하지 못했다.`,
          [
            `$q$를 먼저 $5$ 이하와 $6$ 이상으로 나누고 그 안에서 $p$마다 세어 더해도 $${v}$이다.`,
            v,
          ],
          [
            `$p=2$일 때도 $q$를 $0$부터 $9$까지로 보아 $${wide}$${ro(wide)} 구했다.`,
            wide,
          ],
          v,
          wide,
        ),
        last(v),
      ),
    };
  }
  const n = x;
  const v = divisibleValue(n);
  const per = range(1, n).map((h) => Math.floor(59 / h) + 1);
  const noZero = divisibleValue(n, 59, false);
  const sixty = divisibleValue(n, 60);
  return {
    branch: CLOCK_BRANCH[2],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps: twoRows(
      `시를 나타내는 수를 $h$($h=${seq(1, n)}$)라 하면, 분을 나타내는 수 $0, 1, \\cdots, 59$ 가운데 $h$로 나누어떨어지는 것은 $0, h, 2h, \\cdots$이므로 $h$마다 그 개수를 세어 더한다.`,
      row(
        `$h$로 나누어떨어지는 분은 $0$과 $59$ 이하인 $h$의 배수이므로 $h=${seq(1, n)}$일 때 차례로 $${per.join(", ")}$개이다.`,
        `$h$마다 나누어떨어지는 분을 세었으나 $0$분을 빠뜨렸거나 어느 하나를 잘못 셌다.`,
        startOf(
          `분을 나타내는 수마다 그 수를 나누어떨어지게 하는 $h$를 세기로 했다.`,
          per.join(", "),
        ),
        [
          `$0$분을 빠뜨리고 $59$ 이하인 $h$의 배수만 세어 차례로 $${per.map((c) => c - 1).join(", ")}$개로 셌다.`,
          per.map((c) => c - 1).join(", "),
        ],
        per.join(", "),
        noZero,
      ),
      `$h$가 다르면 시각이 다르므로 $h$마다 센 수는 겹치지 않는다.`,
      row(
        `합의 법칙에 의하여 구하는 시각의 수는 $${per.join("+")}=${v}$이다.`,
        `$h$마다 센 수를 구했으나 더하지 못했거나 어느 한 $h$를 빠뜨렸다.`,
        [
          `분을 나타내는 수 $m$마다 $m$을 나누어떨어지게 하는 $${n}$ 이하의 자연수 $h$의 개수를 더해도 $${v}$이다.`,
          v,
        ],
        [
          `분을 $0$부터 $60$까지로 보아 $60$분까지 세어 $${sixty}$${ro(sixty)} 구했다.`,
          sixty,
        ],
        v,
        sixty,
      ),
      last(v),
    ),
  };
}

const clockTimes = spec({
  key: "digital-clock-times",
  format: "서술형",
  difficulty: "심화중",
  title: "디지털 시계에 나타나는 시각",
  ability: "reasoning",
  plan: "시와 분은 자리마다 쓸 수 있는 숫자의 범위가 다르므로 네 숫자를 한꺼번에 세지 않는다. 시와 분을 따로 세어 짝짓거나, 시의 십의 자리와 시의 일의 자리가 분의 십의 자리 범위 안인지로 나누거나, 시마다 나누어떨어지는 분을 세어 합의 법칙과 곱의 법칙으로 합친다.",
  why: "시의 십의 자리가 2이면 일의 자리가 3 이하이고, 분의 십의 자리는 5 이하라서 같은 숫자라도 놓이는 자리에 따라 셀 수 있는 수가 달라진다.",
  concepts: [1, 2],
  pre: [CASE, OR_RULE, AND_RULE, DIVISORS],
  prompt: CLOCK_FORMS,
  args: [],
  more: {
    domain:
      "합 k는 4~20, 쓰지 않는 숫자 d는 0~9, 마지막 시 n은 4~12. 발문 틀 셋",
    when: "합이 4 이상 20 이하이면 시의 두 숫자의 합이 여러 값이 되고, 마지막 시가 4 이상이면 시마다 나누어떨어지는 분의 개수가 갈린다.",
    branch:
      "시와 분의 숫자의 합을 짝짓기 / 시의 일의 자리가 분의 십의 자리 범위 안인가 / 시마다 나누어떨어지는 분",
    load: "시각 1440개를 늘어놓는다",
    each: () =>
      spread(
        [
          ...[7, 9, 16, 20, 12].map((k) => [0, k]),
          ...[3, 5, 9, 1].map((d) => [1, d]),
          ...[6, 9, 12, 5, 8].map((n) => [2, n]),
        ],
        "digital-clock-times",
      ),
    // 공통 변조 시험(2026-12-24): d와 d + 1의 답이 같은 d(0 · 4 · 6 ~ 8)는 쓰지 않는다 — 고정표로 고른다.
    test: (form, x) =>
      (form === 0 && x < 6 && "시를 29시까지로 본 오류가 같은 값을 냄") ||
      (form === 1 &&
        x === 2 &&
        "시의 십의 자리 2가 빠져 q ≤ 3 조건이 쓰이지 않음") ||
      (form === 1 &&
        distinctValue(x) === (x < 9 ? distinctValue(x + 1) : -1) &&
        "쓰지 않는 숫자를 하나 바꾸어도 답이 같음") ||
      (form === 1 &&
        2 * distinctValue(x) === ALL_DISTINCT &&
        "쓰는 경우와 쓰지 않는 경우가 같음") ||
      (form === 2 &&
        2 * divisibleValue(x) === 60 * x &&
        "나누어떨어지는 시각과 아닌 시각이 같음"),
    twin: (form, x) => [
      `${form},${x}`,
      `v:${[clockSum, distinctValue, divisibleValue][form](x)}`,
    ],
    audit: (form, x) => rubricFault(tryMake(() => makeClock(form, x))),
    count: 10,
  },
  make: (form: number, x: number) => makeClock(form, x),
  check([x], form) {
    fresh();
    const X = int(x);
    need(
      [X >= 0 && X <= 30, X >= 0 && X <= 9, X >= 1 && X <= 23][form],
      "발문의 수가 알맞지 않습니다.",
    );
    const times = tuples([range(0, 23), range(0, 59)]);
    const digits = ([h, m]: readonly number[]) => [
      Math.floor(h / 10),
      h % 10,
      Math.floor(m / 10),
      m % 10,
    ];
    const ok = [
      (t: readonly number[]) => digits(t).reduce((s, v) => s + v, 0) === X,
      (t: readonly number[]) =>
        new Set(digits(t)).size === 4 && !digits(t).includes(X),
      ([h, m]: readonly number[]) => h >= 1 && h <= X && m % h === 0,
    ][form];
    const all = count(times, ok);
    const sumOf = (v: number) => Math.floor(v / 10) + (v % 10);
    if (form === 0) {
      // 시의 두 숫자의 합 a마다의 시의 개수(분이 짝지어지는 a만)
      const hs = range(0, 18)
        .filter((a) => range(0, 59).some((m) => sumOf(m) === X - a))
        .map((a) => range(0, 23).filter((h) => sumOf(h) === a).length)
        .filter((c) => c > 0);
      return res(all, hs, [all]);
    }
    if (form === 1) {
      // 시의 십의 자리가 가장 작은 경우의 시각 수
      const p0 = [0, 1, 2].find((p) => p !== X)!;
      return res(
        all,
        [count(times, (t) => ok(t) && Math.floor(t[0] / 10) === p0)],
        [all],
      );
    }
    return res(
      all,
      range(1, X).map((h) => range(0, 59).filter((m) => m % h === 0).length),
      [all],
    );
  },
});

export const xk01More: readonly HighSpec[] = [
  paint,
  quadPick,
  absPairs,
  factorSolutions,
  expandTerms,
  rootSigns,
  clockTimes,
];
