/**
 * HC10205 음수의 제곱근 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `equations/c05.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x205extra.ts`에 둔다. HC10104 검토 뒤의 기준과 총괄의 2026-12-24 기준(유형마다 다섯 · 변조 시험)을 따른다.
 * - 유형 안의 열쇠(`twin`): 근호 안의 수를 같은 제곱수 배로 바꾼 조건은 «상수배만 다른 묶음»이다. 열쇠는 근호 밖으로
 *   나오는 수와 부호로 짓는다(근호 안에 남는 수는 열쇠에 넣지 않는다).
 * - 객관식에서 공개한 판이 이웃한 값(`nearz` · `split`)이나 «잘못 계산했다»만 적은 보기는 늘린 판에서 실제로 그렇게
 *   풀어 본 값으로 다시 짓는다(`patch`).
 * - 판별식과 이차부등식은 뒤 차시라 쓰지 않는다.
 *
 * 늘리지 않은 유형과 까닭은 보고서(`high-common1-expand-f-20261224.md`)에 적는다.
 */
import { remark, retext } from "../more";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, span, spread } from "./grid";
import { pull, surd, zadd, zsub, zt, type S, type Z } from "./equations/kit";
import { sumText, x205Extra } from "./x205extra";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 공개 판의 첫 줄에 붙은 «1/i=-i». 양수를 음수의 제곱근으로 나누는 몫이 없으면 쓰지 않으므로 뺀다(검토 11~14 · 26 · 28). */
const INV_LINE = " 또 $\\dfrac{1}{i}=\\dfrac{i}{i^2}=-i$이다.";
const noInv = (item: HighCase, used: boolean) =>
  used ? item : retext(item, INV_LINE, "");
/** «1+2+⋯+4» 꼴을 «1+2+3+4»로 쓴다(검토 59 · 62 · 71). */
const ellipsis = (item: HighCase) =>
  [2, 3, 4].reduce(
    (it, n) =>
      retext(
        it,
        new RegExp(`1\\+2\\+(?:3\\+)?\\\\cdots\\+${n}(?!\\d)`, "g"),
        sumText(n),
      ),
    retext(item, "$1$부터 $2$까지일 때", "$1$, $2$일 때"),
  );

const SQUAREFREE = [2, 3, 5, 6, 7];
const by = (c: number, [k, m]: S): S => [c * k, m];
const integer = ([k, m]: S) => {
  if (m !== 1) throw Error("근호가 남습니다.");
  return k;
};
const isSquare = (v: number) => v > 0 && pull(v)[1] === 1;
const mulZ = (a: number, b: number): Z => {
  const k = integer(pull(Math.abs(a * b)));
  return a < 0 && b < 0 ? [-k, 0] : a < 0 || b < 0 ? [0, k] : [k, 0];
};
const divZ = (a: number, b: number): Z => {
  const k = integer(pull(Math.abs(a / b)));
  return a > 0 && b < 0 ? [0, -k] : a < 0 && b > 0 ? [0, k] : [k, 0];
};
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};
/** 곱의 절댓값이 제곱수인 두 수(적어도 하나는 음수) */
const PRODUCT_PAIRS: readonly (readonly [number, number])[] =
  SQUAREFREE.flatMap((s) =>
    [1, 2, 3].flatMap(
      (t) =>
        [
          [-s, -s * t * t],
          [-s, s * t * t],
          [s, -s * t * t],
          [-s * t * t, -s],
        ] as [number, number][],
    ),
  ).filter(([a, b]) => Math.abs(a) <= 63 && Math.abs(b) <= 63 && a !== b);
/** 몫이 정수의 제곱인 두 수(적어도 하나는 음수) */
const QUOTIENT_PAIRS: readonly (readonly [number, number])[] =
  SQUAREFREE.flatMap((s) =>
    [2, 3, 4].flatMap(
      (t) =>
        [
          [-s * t * t, -s],
          [-s * t * t, s],
          [s * t * t, -s],
        ] as [number, number][],
    ),
  ).filter(([a]) => Math.abs(a) <= 98);
/** n개를 고르는 모든 경우 */
const choose = <T>(list: readonly T[], n: number): T[][] =>
  n === 0
    ? [[]]
    : list.flatMap((v, i) =>
        choose(list.slice(i + 1), n - 1).map((rest) => [v, ...rest]),
      );

/** 값이 정해진 식을 고르는 문항의 보기 */
type Form = readonly ["곱" | "몫", number, number];
const formValue = ([k, a, b]: Form) => (k === "곱" ? mulZ(a, b) : divZ(a, b));
/** 보기의 꼴: 곱은 두 수의 순서를 따지지 않는다. */
const formKind = ([k, a, b]: Form) =>
  k === "곱"
    ? `곱${[Math.sign(a), Math.sign(b)].sort().join("")}`
    : `몫${Math.sign(a)}${Math.sign(b)}`;

/** z=√a√b+k√e의 zz̄와 실제로 잘못 풀어 본 값 */
const conj = (a: number, b: number, k: number, e: number) => {
  const A = mulZ(a, b);
  const [t, m] = pull(-e);
  if (A[1]) {
    const [A1, c] = [A[1], k * t];
    const P = A1 + c;
    return {
      v: P * P,
      list: [
        [-P * P, "$i^2=-1$을 쓰지 않아 $z\\overline{z}$의 부호를 반대로 썼다."],
        [
          A1 * A1 + c * c,
          "허수부분의 두 항을 하나로 모으지 않고 각각 제곱하여 더했다.",
        ],
        [
          (A1 - c) ** 2,
          "한 수만 음수인 곱에도 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$를 썼다.",
        ],
        // 재검토 42 · 43 · 45 ⑤: 앞의 곱에도 그렇게 하면 다른 값이 된다. 어느 근호인지 적는다.
        [
          (A1 + k * t * t) ** 2,
          `$\\sqrt{${e}}$에서 근호 안의 제곱인 인수 $${t * t}$를 꺼낼 때 그 제곱근 $${t}$ 대신 $${t * t}$를 그대로 꺼냈다.`,
        ],
      ] as Wrong[],
    };
  }
  const r = A[0];
  const sq = k * k * t * t * m;
  return {
    v: r * r + sq,
    list: [
      [r * r - sq, "허수부분의 제곱을 더하지 않고 뺐다."],
      [
        r * r + Math.abs(k) * t * t * m,
        `$\\sqrt{${e}}$ 앞의 수를 제곱하지 않았다.`,
      ],
      [
        r * r + k * k * t * t * m * m,
        `$(\\sqrt{${m}})^2$을 $${m * m}$으로 계산했다.`,
      ],
      [
        r * r + k * k * t ** 4 * m,
        `$\\sqrt{${e}}$에서 근호 안의 제곱인 인수 $${t * t}$를 꺼낼 때 그 제곱근 $${t}$ 대신 $${t * t}$를 그대로 꺼냈다.`,
      ],
    ] as Wrong[],
  };
};

/** 곱의 등식을 만족하고 절댓값이 N 이하인 정수의 개수와 실제로 잘못 세어 본 값 */
const zeroCount = (form: number, a: number, b: number, N: number) => {
  const run = form ? N - b + 1 : a + N + 1;
  const v = run + 1;
  const pos = form ? a + N : N - b;
  const mid = b - a - 1;
  const [lone, zeros, both, one, all]: Wrong[] = [
    [v - 1, "떨어져 있는 정수 하나를 빠뜨렸다."],
    [v - 2, "값이 0이 되는 두 정수를 모두 빠뜨렸다."],
    [v + pos, "두 식이 모두 양수일 때에도 등식이 성립한다고 보았다."],
    [v + mid, "한 식만 음수일 때에도 등식이 성립한다고 보았다."],
    [2 * N + 1, "부호의 조건을 살피지 않고 모든 정수를 세었다."],
  ];
  // 실제로 잘못 센 값은 정답보다 작은 것이 둘뿐이라, 정답 자리가 ②와 ③으로 갈리게 두 묶음을 번갈아 쓴다.
  return {
    run,
    pos,
    v,
    list: (a + b + N) % 2 ? [lone, both, one, all] : [lone, zeros, both, all],
  };
};

/** 곱이 N인 두 자연수의 쌍(작은 수가 앞) */
const factorPairs = (N: number) =>
  span(1, N)
    .filter((d) => N % d === 0 && d * d <= N)
    .map((d) => [d, N / d] as const);

/** 부호와 곱이 주어진 두 정수의 합(차)의 모든 값의 합과 실제로 잘못 풀어 본 값 */
const signSums = (form: number, v: number) => {
  const N = Math.abs(v);
  const values = factorPairs(N).map(([a, b]) => (form ? 1 : -1) * (a + b));
  const t = values.reduce((p, q) => p + q, 0);
  const [v0, last] = [values[0], values[values.length - 1]];
  // 재검토 77~81: «쌍 가운데 하나»로는 값이 하나로 정해지지 않는다. 뺀 쌍을 적는다.
  const near = factorPairs(N)[values.length - 1];
  const [flip, drop, one, twice, only]: Wrong[] = [
    [-t, "두 수의 부호를 반대로 정했다."],
    [t - last, `약수의 쌍 가운데 $${near[0]}$과 $${near[1]}$의 쌍을 빠뜨렸다.`],
    [t - v0, "1이 들어 있는 약수의 쌍을 빠뜨렸다."],
    [2 * t, "순서를 바꾼 쌍의 값을 두 번 더했다."],
    [v0, `$1$과 $${N}$의 쌍만 생각했다.`],
  ];
  // 두 번 더한 값만 정답과 다른 쪽에 있어, 이 값을 넣은 묶음과 뺀 묶음을 번갈아 써서 정답 자리를 고르게 한다.
  return {
    t,
    list: N % 2 ? [flip, drop, one, only] : [flip, drop, one, twice],
  };
};

/** m+n+√(mn)=k인 두 자연수 m ≥ n이 있는가 */
const rootPairs = (k: number) =>
  span(1, Math.floor(k / 3)).filter((r) => {
    const d2 = (k - 3 * r) * (k + r);
    const d = Math.round(Math.sqrt(d2));
    return d * d === d2;
  });

export const x205: HighExpansion = {
  lesson: "HC10205",
  more: {
    /* ── 기본 ── */
    "sum-of-roots-of-negatives": more<[number, number, number]>({
      domain:
        "근호 안은 -k²m(m은 1, 2, 3, 5, 6, 7, k는 1~5, 절댓값 100 이하), 뒤의 계수 ±1~3",
      when: "두 근호 안의 m이 같고 k가 달라 같은 꼴끼리 더해진다. 결과가 0이 아니다.",
      branch: "근호가 모두 없어짐 / 근호가 남음",
      load: "근호 안의 절댓값 100 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3, 5, 6, 7],
            span(1, 5),
            [-3, -2, -1, 1, 2, 3],
            span(1, 5),
          )
            .filter(
              ([m, x, , y]) => x !== y && x * x * m <= 100 && y * y * m <= 100,
            )
            .map(
              ([m, x, c, y]) =>
                [-x * x * m, c, -y * y * m] as [number, number, number],
            ),
          "sum-of-roots-of-negatives",
        ),
      test: (a, c, b) => pull(-a)[0] + c * pull(-b)[0] === 0 && "값이 0",
      twin: (a, c, b) => [pull(-a)[0], c, pull(-b)[0]].join(","),
      patch: (item: HighCase, a: number, c: number, b: number) => {
        const [A, B] = [pull(-a), pull(-b)];
        const m = A[1];
        const r: S = [A[0] + c * B[0], m];
        const list: Wrong[] = [
          [surd(r), "$i$를 빠뜨렸다."],
          [surd([A[0] - c * B[0], m], true), "뒤의 항의 부호를 반대로 보았다."],
          [surd(by(-1, r), true), "전체의 부호를 반대로 썼다."],
          [surd(by(-1, r)), "$\\sqrt{-a}$를 $-\\sqrt{a}$로 보았다."],
          [
            surd([A[0] * A[0] + c * B[0] * B[0], m], true),
            // 재검토 «가»: 어느 근호인지 정해지게 적는다(여기서는 두 근호 모두).
            "두 근호 모두에서 근호 안의 제곱인 인수를 꺼낼 때 그 제곱근 대신 제곱인 수를 그대로 꺼냈다.",
          ],
        ];
        return { ...item, wrong: distinct(surd(r, true), list) };
      },
      count: 5,
    }),
    "sum-of-two-root-products": more<[number, number, number, number]>({
      domain: "곱의 절댓값이 제곱수인 두 수의 짝 둘(근호 안의 절댓값 63 이하)",
      when: "두 곱이 모두 정수이거나 순허수이고, 결과가 0이 아니다.",
      branch: "값이 실수 / 순허수 / 두 부분이 모두 0이 아님",
      load: "근호 안의 절댓값 63 이하",
      each: () =>
        spread(
          grid(PRODUCT_PAIRS, PRODUCT_PAIRS).map(
            ([[a, b], [c, d]]) =>
              [a, b, c, d] as [number, number, number, number],
          ),
          "sum-of-two-root-products",
        ),
      test: (a, b, c, d) =>
        zt(zadd(mulZ(a, b), mulZ(c, d))) === "0" && "값이 0",
      twin: (a, b, c, d) => [zt(mulZ(a, b)), zt(mulZ(c, d))].join(","),
      count: 5,
    }),
    "sum-of-two-root-quotients": more<[number, number, number, number]>({
      domain:
        "몫의 절댓값이 정수의 제곱인 두 수의 짝 둘(분자의 절댓값 98 이하)",
      when: "두 몫이 모두 정수이거나 순허수이고, 결과가 0이 아니다.",
      branch: "값이 실수 / 순허수 / 두 부분이 모두 0이 아님",
      load: "근호 안의 절댓값 98 이하",
      each: () =>
        spread(
          grid(QUOTIENT_PAIRS, QUOTIENT_PAIRS).map(
            ([[a, b], [c, d]]) =>
              [a, b, c, d] as [number, number, number, number],
          ),
          "sum-of-two-root-quotients",
        ),
      test: (a, b, c, d) =>
        zt(zadd(divZ(a, b), divZ(c, d))) === "0" && "값이 0",
      twin: (a, b, c, d) => [zt(divZ(a, b)), zt(divZ(c, d))].join(","),
      patch: (item: HighCase, a: number, b: number, c: number, d: number) =>
        noInv(item, (a > 0 && b < 0) || (c > 0 && d < 0)),
      count: 5,
    }),
    "all-square-roots-of-negative": more<[number]>({
      domain: "-k²m(m은 제곱인 인수가 없는 6~23, k는 1~3, 절댓값 99 이하)",
      when: "근호 안에 남는 수 m이 공개한 문항과 다르다.",
      branch: "근호 밖으로 꺼내는 수가 있음 / 없음",
      load: "절댓값 99 이하",
      each: () =>
        spread(
          grid([6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23], [1, 2, 3])
            .filter(([m, k]) => k * k * m <= 99)
            .map(([m, k]) => [-k * k * m] as [number]),
          "all-square-roots-of-negative",
        ),
      // 근호 안에 남는 수가 같으면 상수배만 다르다.
      twin: (v) => String(pull(-v)[1]),
      // 검토 16~20: q=0을 버리는 까닭을 기준 2에 넣고(«모두»를 묻는다), 두 일차식의 곱으로 푸는 길을 기준 1에도
      // 둔다. 뜻을 정하지 않은 z 대신 구하는 수를 x라 하고, z²-(-23) 꼴을 x²+23으로 쓴다. 채점 줄의 수는 검산의
      // 중간값의 줄 수와 같아야 하므로 q=0의 줄은 기준 2의 만점 문장에 이어 쓴다.
      patch: (item: HighCase, v: number) => {
        const [intro, compare, drop, values, last] = item.steps as [
          string,
          readonly [string, string, string, string],
          string,
          readonly [string, string, string, string],
          string,
        ];
        const r = surd(pull(-v), true);
        const factor = `구하는 수를 $x$라 하여 $x^2+${-v}=(x-${r})(x+${r})=0$으로 나타내어 구해도 된다`;
        const [head, tail] = last.split("이다. ");
        return {
          ...item,
          branch:
            pull(-v)[0] > 1
              ? "근호 밖으로 꺼내는 수가 있음"
              : "근호 밖으로 꺼내는 수가 없음",
          steps: [
            intro,
            [
              compare[0],
              compare[1],
              `${compare[2].replace(/ 된다\.$/, " 되고")}, ${factor}.`,
              compare[3],
            ],
            [
              `${drop} ${values[0]}`,
              `$p=0$일 때의 $q$의 값은 바르게 구했으나 $q=0$인 경우를 버리는 까닭을 쓰지 않았다.`,
              `${factor}.`,
              values[3],
            ],
            `${head}이다.`,
            tail,
          ],
        };
      },
      count: 5,
    }),
    "two-ways-of-multiplying-roots": more<[number, number]>({
      domain:
        "a는 ±sx², b는 -sy²(s는 2, 3, 5, 6, 7, x · y는 서로소인 1~4, 절댓값 100 이하)",
      when: "두 수의 곱의 절댓값이 제곱수이다.",
      branch: "근호 안의 두 수가 모두 음수 / 한 수만 음수",
      load: "근호 안의 절댓값 100 이하",
      each: () =>
        spread(
          grid([2, 3, 5, 6, 7], span(1, 4), span(1, 4), [1, -1])
            .filter(
              ([s, x, y]) =>
                x !== y &&
                gcd(x, y) === 1 &&
                s * x * x <= 100 &&
                s * y * y <= 100,
            )
            .map(
              ([s, x, y, e]) => [e * s * x * x, -s * y * y] as [number, number],
            ),
          "two-ways-of-multiplying-roots",
        ),
      // 검토 21 · 22 · 24: 두 수의 비가 같으면 배수만 다른 문항이다. 열쇠는 부호와 절댓값의 비로 짓는다.
      twin: (a, b) => {
        const g = gcd(a, b);
        return [
          Math.sign(a),
          [Math.abs(a) / g, Math.abs(b) / g].sort((p, q) => p - q).join(":"),
        ].join(",");
      },
      // 검토 21~25: «제곱근을 각각 i로»는 양수의 제곱근에 맞지 않는다. 까닭(i가 곱해지는 횟수)을 기준 2에 넣고,
      // 이 차시의 성질로 바로 구한 풀이를 기준 1의 다른 풀이로 둔다. 한 수만 음수이면 «계산하지 않았다»가 정답과
      // 같으므로 그 오류를 «근호 안의 곱의 부호를 빠뜨렸다»로 바꾼다.
      patch: (item: HighCase, a: number, b: number) => {
        const [def, first, second, why, last] = retext(
          item,
          "앞의 식은 제곱근을 각각 $i$로 나타낸 뒤",
          "앞의 식은 음수의 제곱근을 $i$로 나타낸 뒤",
        ).steps as [
          string,
          readonly [string, string, string, string],
          readonly [string, string, string, string],
          string,
          string,
        ];
        const both = a < 0;
        const size = integer(pull(Math.abs(a * b)));
        return {
          ...item,
          steps: [
            def,
            [
              first[0],
              // 재검토(12-24 셋째) 28~32: 부분 점수에 빠진 것을 적는다.
              "음수의 제곱근을 $i$로 바르게 나타냈으나 곱의 값을 구하지 못했다.",
              "두 수를 먼저 간단한 꼴로 고친 뒤 곱해도 되고, 두 수가 모두 음수이면 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$, 그렇지 않으면 $\\sqrt{a}\\sqrt{b}=\\sqrt{ab}$임을 써서 바로 구해도 된다.",
              first[3],
            ],
            [
              `${second[0]} ${why}`,
              `뒤의 식의 값은 바르게 구했으나 두 값이 ${both ? "다른" : "같은"} 까닭을 $i$가 곱해지는 횟수로 설명하지 못했다.`,
              // 재검토 28~32: 기준 1이 허용한 «성질로 바로 구한» 답은 그 성질을 까닭으로 들어도 이 기준의 점수를 받는다.
              `${second[2]} ${both ? "«두 수가 모두 음수이면 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$»" : "«한 수만 음수이면 $\\sqrt{a}\\sqrt{b}=\\sqrt{ab}$»"}라는 성질을 까닭으로 들어 두 값이 ${both ? "다름" : "같음"}을 밝혀도 이 기준의 점수를 준다.`,
              both
                ? second[3]
                : `근호 안의 곱의 부호를 빠뜨려 $\\sqrt{${Math.abs(a * b)}}=${size}$로 썼다.`,
            ],
            last,
            both
              ? "곧 근호 안의 두 수가 모두 음수일 때는 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$이다."
              : "곧 근호 안의 한 수만 음수일 때는 $\\sqrt{a}\\sqrt{b}=\\sqrt{ab}$가 그대로 성립한다.",
          ],
        };
      },
      count: 5,
    }),
    "expression-with-given-value": more<[Form, Form, Form, Form, Form]>({
      domain:
        "값의 절댓값 k는 2~9, 곱은 절댓값의 곱이 k²인 두 수, 몫은 k²w와 w(w는 2, 3, 5)에 부호를 붙인 여덟 식 가운데 정답 하나와 값이 다른 넷",
      when: "정답과 값이 같은 보기가 없다. 보기마다 근호 안의 부호가 달라 값이 실수인지 순허수인지와 그 부호를 가려야 한다.",
      branch: "두 제곱근의 곱 / 두 제곱근의 몫",
      load: "근호 안의 절댓값 98 이하",
      each: () => {
        const out: [Form, Form, Form, Form, Form][] = [];
        for (const k of span(2, 9))
          // √1은 쓰지 않는다.
          for (const x of span(2, k).filter((x) => (k * k) % x === 0))
            for (const w of [2, 3, 5]) {
              const [y, u] = [(k * k) / x, k * k * w];
              if (y > 81 || u > 98) continue;
              const all: Form[] = [
                ["곱", -x, -y],
                ["곱", x, y],
                ["곱", -x, y],
                ["곱", x, -y],
                ["몫", -u, -w],
                ["몫", u, -w],
                ["몫", -u, w],
                ["몫", u, w],
              ];
              for (const right of all) {
                const v = zt(formValue(right));
                const rest = all.filter((f) => zt(formValue(f)) !== v);
                // 꼴이 같은 보기(√-7√7과 √7√-7)를 둘 두지 않는다.
                for (const [p, q, r, s] of choose(rest, 4))
                  if (new Set([right, p, q, r, s].map(formKind)).size === 5)
                    out.push([right, p, q, r, s]);
              }
            }
        return spread(out, "expression-with-given-value");
      },
      // 수가 달라도 정답의 꼴과 나머지 넷의 꼴(근호 안의 부호)이 같으면 같은 판단이다.
      twin: (...forms) =>
        [
          formKind(forms[0]),
          forms.slice(1).map(formKind).sort().join("/"),
        ].join(","),
      // 양수를 음수의 제곱근으로 나누는 보기가 없으면 «1/i=-i»를 쓰지 않는다.
      patch: (item: HighCase, ...forms: Form[]) =>
        noInv(
          item,
          forms.some(([k, a, b]) => k === "몫" && a > 0 && b < 0),
        ),
      // 발문에는 값 하나만 보이므로 값이 서로의 배수이면 같은 발문으로 본다(`Taken`). 공개한 다섯 값의 배수를 피하면
      // 갈래의 상한 안에서 셋까지다.
      count: 3,
    }),

    /* ── 응용 ── */
    "root-number-times-conjugate": more<
      [number, number, number, number, number]
    >({
      domain:
        "√a√b는 곱의 절댓값이 제곱수인 두 수, 뒤의 항은 k√e(z가 순허수이면 e=-t², 아니면 e=-t²m, t는 2~5, k는 ±1~3)",
      when: "zz̄가 0이 아니고, 실제로 잘못 풀어 본 네 값이 서로 다르며 정답과도 다르다.",
      branch: "z가 순허수 / 두 부분이 모두 0이 아님",
      load: "근호 안의 절댓값 63 이하",
      each: () =>
        spread(
          [
            ...grid(
              PRODUCT_PAIRS.filter(([a, b]) => a < 0 && b < 0),
              [-3, -2, 2, 3],
              [2, 3],
              [2, 3, 5, 6, 7, 10, 11],
            )
              .filter(([, , t, m]) => t * t * m <= 50)
              .map(
                ([[a, b], k, t, m]) =>
                  [a, b, k, -t * t * m, 0] as [
                    number,
                    number,
                    number,
                    number,
                    number,
                  ],
              ),
            ...grid(
              PRODUCT_PAIRS.filter(([a, b]) => a < 0 !== b < 0),
              [-3, -2, -1, 1, 2, 3],
              span(2, 5),
            ).map(
              ([[a, b], k, t]) =>
                [a, b, k, -t * t, 0] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          ],
          "root-number-times-conjugate",
        ),
      test: (a, b, k, e) => {
        const { v, list } = conj(a, b, k, e);
        return (
          (v === 0 && "값이 0") ||
          (list.some(([w]) => w === 0) && "오답이 0") ||
          (new Set([v, ...list.map(([w]) => w)]).size < 5 && "오답이 겹침")
        );
      },
      // 두 부분을 같은 수배 한 z는 zz̄가 제곱수배만 다르다.
      twin: (a, b, k, e) => {
        const A = mulZ(a, b);
        const [t, m] = pull(-e);
        if (A[1]) {
          const g = gcd(A[1], k * t);
          return [1, A[1] / g, (k * t) / g].join(",");
        }
        const c = Math.abs(k * t);
        const g = gcd(A[0], c);
        return [0, A[0] / g, c / g, m].join(",");
      },
      // 공개 판의 «잘못 계산했다»와 이웃한 값 대신 실제로 잘못 풀어 본 값으로 오답을 짓는다.
      // 재검토 44: 양의 순허수를 곱할 때의 괄호는 필요 없다(«-4i×(4i)» → «-4i×4i»).
      patch: (item: HighCase, a: number, b: number, k: number, e: number) => ({
        ...retext(item, /\\times \((\d*i)\)/g, "\\times $1"),
        wrong: conj(a, b, k, e).list,
      }),
      count: 5,
    }),
    "product-quotient-and-multiple": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "곱의 두 수와 몫의 두 수는 절댓값의 비가 제곱수, 마지막 근호 안은 -1, -4, -9, -16, -25, 계수 ±1~3",
      when: "곱과 몫이 정수이거나 순허수이다. 오답은 실제로 잘못 계산한 값이다.",
      branch: "곱이 순허수 / 곱이 음의 실수",
      load: "근호 안의 절댓값 98 이하",
      each: () =>
        spread(
          grid(
            PRODUCT_PAIRS.filter(([a, b]) => a < 0 || b < 0),
            QUOTIENT_PAIRS,
            [-3, -2, -1, 1, 2, 3],
            [-1, -4, -9, -16, -25],
          ).map(
            ([[a, b], [c, d], k, e]) =>
              [a, b, c, d, k, e] as [
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "product-quotient-and-multiple",
        ),
      twin: (a, b, c, d, k, e) =>
        [zt(mulZ(a, b)), zt(divZ(c, d)), k * integer(pull(-e))].join(","),
      patch: (
        item: HighCase,
        a: number,
        b: number,
        c: number,
        d: number,
        k: number,
        e: number,
      ) => {
        const [A, B] = [mulZ(a, b), divZ(c, d)];
        const D: Z = [0, k * integer(pull(-e))];
        const r = zadd(zadd(A, B), D);
        const less = (z: Z) => zt(zsub(r, [2 * z[0], 2 * z[1]]));
        const drop = (z: Z) => zt(zadd(zsub(r, z), [z[1], 0]));
        const list: Wrong[] = [
          [less(A), "곱의 부호를 반대로 정했다."],
          [less(B), "몫의 부호를 반대로 정했다."],
          [less(zadd(A, B)), "곱과 몫의 부호를 모두 반대로 정했다."],
          [less(D), "마지막 항의 부호를 반대로 보았다."],
          [drop(D), "마지막 항에서 $i$를 빠뜨렸다."],
          ...(B[1] ? ([[drop(B), "몫에서 $i$를 빠뜨렸다."]] as Wrong[]) : []),
          ...(A[1] ? ([[drop(A), "곱에서 $i$를 빠뜨렸다."]] as Wrong[]) : []),
        ];
        return noInv({ ...item, wrong: distinct(zt(r), list) }, c > 0 && d < 0);
      },
      count: 5,
    }),
    "expand-root-binomials": more<[number, number, number, number]>({
      domain:
        "a=sx², c=sy², b=-tu², d=-tw²(s, t는 1, 2, 3, 5, 6, 7, x, y, u, w는 1~3, 절댓값 63 이하)",
      when: "네 곱이 정수이거나 같은 근호의 순허수라 실수부분과 허수부분으로 모인다.",
      branch: "허수부분이 남음 / 허수부분이 없어짐",
      load: "근호 안의 절댓값 63 이하",
      each: () =>
        spread(
          grid(
            [1, 2, 3, 5, 6, 7],
            [1, 2, 3, 5, 6, 7],
            span(1, 3),
            span(1, 3),
            span(1, 3),
            span(1, 3),
          )
            .filter(
              ([s, t, x, y, u, w]) =>
                s !== t &&
                x !== y &&
                Math.max(s * x * x, s * y * y, t * u * u, t * w * w) <= 63 &&
                !(s === 1 && x === 1),
            )
            .map(
              ([s, t, x, y, u, w]) =>
                [s * x * x, -t * u * u, s * y * y, -t * w * w] as [
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "expand-root-binomials",
        ),
      test: (a, b, c, d) =>
        (isSquare(a) && isSquare(c) && "근호가 없는 두 수") ||
        (a === c && "같은 수"),
      twin: (a, b, c, d) =>
        [pull(a)[0], pull(-b)[0], pull(c)[0], pull(-d)[0]].join(","),
      count: 5,
    }),
    "radicand-from-product": more<[number, number]>({
      domain: "a는 ±2, ±3, ±5, ±6, ±7, x는 ±|a|t²(t는 1~5, 절댓값 150 이하)",
      when: "곱이 정수이거나 순허수이고, 우변의 꼴로 x의 부호가 정해진다(a가 양수이면 x는 음수).",
      branch: "x가 음수 / x가 양수",
      load: "x의 절댓값 150 이하",
      each: () =>
        spread(
          grid([2, 3, 5, 6, 7, -2, -3, -5, -6, -7], [1, -1], span(1, 5))
            .filter(
              ([a, s, t]) => Math.abs(a) * t * t <= 150 && !(a > 0 && s > 0),
            )
            .map(
              ([a, s, t]) => [a, s * Math.abs(a) * t * t] as [number, number],
            ),
          "radicand-from-product",
          // 재검토 53은 공개-48과 겹친 한 문항만 바꾼다. 나머지 둘은 그대로 남게 앞에 둔다.
        ).sort(
          (u, v) =>
            Number(["6,-150", "-6,150"].includes(v.join(","))) -
            Number(["6,-150", "-6,150"].includes(u.join(","))),
        ),
      // 검토 39: a와 x의 부호와 x/a의 제곱근 t가 같으면 a만 다른 같은 계산이다.
      // 재검토 53(공개-48): 앞의 근호 √a가 같으면 우변만 다른 같은 문항이다.
      twin: (a, x) => [
        [
          Math.sign(a),
          Math.sign(x),
          Math.round(Math.sqrt(Math.abs(x / a))),
        ].join(","),
        `a:${a}`,
      ],
      // 검토 36 · 37 · 39: x가 양수라는 판단에서 x=0인 경우가 빠졌다.
      patch: (item: HighCase) =>
        retext(
          item,
          "$x$가 음수이면 $i$가 두 번 곱해져 좌변이 실수가 되므로",
          "$x$가 $0$이면 좌변이 $0$이고, 음수이면 $i$가 두 번 곱해져 좌변이 실수가 되므로",
        ),
      // 위 열쇠로 «x가 양수» 갈래에 남는 조건이 둘뿐이라, 공개 판과 합친 갈래의 상한(절반)을 지키면 셋까지다.
      count: 3,
    }),
    "quotient-of-root-binomials": more<[number, number, number]>({
      domain:
        "분자 · 분모의 실수부분 1~6, 근호 안은 -m(m은 2, 3, 5, 6, 7, 10, 11)",
      when: "답의 실수부분이 0이 아니고, 허수부분의 분모가 1이 아니다.",
      branch: "분자가 분모의 켤레복소수 / 분자와 분모의 실수부분이 다름",
      load: "분모 q²+m이 50 이하",
      each: () =>
        spread(
          grid(span(1, 6), [2, 3, 5, 6, 7, 10, 11], span(1, 6)).filter(
            ([, m, q]) => q * q + m <= 50,
          ),
          "quotient-of-root-binomials",
        ),
      test: (p, m, q) => {
        const [k, d] = [p + q, q * q + m];
        return (
          (p * q === m && "실수부분이 0") ||
          (d / gcd(k, d) === 1 && "허수부분의 분모가 1")
        );
      },
      twin: (p, m, q) => [p, m, q].join(","),
      // 검토 44: 공개 틀은 2~8 가운데 나누는 가장 큰 수로 약분해 9/18을 3/6으로 남긴다. 최대공약수로 다시 약분한다.
      // 검토 41~45: a+bi로 놓고 분모를 곱해 두 부분을 견주는 풀이를 기준 1 · 2의 다른 풀이로 둔다.
      patch: (item: HighCase, p: number, m: number, q: number) => {
        const [k, d] = [p + q, q * q + m];
        const old =
          [2, 3, 4, 5, 6, 7, 8]
            .filter((v) => k % v === 0 && d % v === 0)
            .at(-1) ?? 1;
        const g = gcd(k, d);
        const part = (c: number) => `\\dfrac{${surd([k / c, m])}}{${d / c}}i`;
        const fixed =
          g === old
            ? item
            : {
                ...retext(item, part(old), part(g)),
                answer: item.answer.split(part(old)).join(part(g)),
              };
        const Q = q === 1 ? "" : String(q);
        return remark(
          remark(
            fixed,
            2,
            2,
            `분모를 그대로 전개하여 $i^2=-1$을 대입해도 되고, 구하는 값을 $a+bi$로 놓고 양변에 분모를 곱하여 $(a+bi)(${q}-\\sqrt{${m}}i)=${p}+\\sqrt{${m}}i$로 세워도 된다.`,
          ),
          3,
          2,
          `실수부분과 허수부분을 따로 계산하여 모아도 되고, $a+bi$로 놓고 세운 식의 좌변을 전개하여 두 부분을 견준 $${Q}a+\\sqrt{${m}}b=${p}$, $${Q}b-\\sqrt{${m}}a=\\sqrt{${m}}$을 풀어도 된다.`,
        );
      },
      count: 5,
    }),
    "simplify-with-sign-condition": more<[number, number, number, number]>({
      domain: "곱의 등식(a, b가 모두 음수), 세 계수 ±2~5",
      when: "a+b의 부호가 정해져 «절댓값 기호만 없앤» 채점 기준의 오류가 정답과 다르다(몫의 등식은 a-b가 양수라 같아 뺀다).",
      branch: "a와 b가 모두 음수",
      load: "계수 5 이하",
      each: () =>
        spread(
          grid(
            [0],
            span(2, 5),
            [-5, -4, -3, -2, 2, 3, 4, 5],
            [-5, -4, -3, -2, 2, 3, 4, 5],
          ),
          "simplify-with-sign-condition",
        ),
      // 같은 부호의 계수만 다른 조건은 판단이 같다. 남은 열쇠는 하나인데 그 갈래(a, b가 모두 음수)는 공개한 판이 이미
      // 셋이라 하나를 더하면 갈래의 상한(절반)을 넘는다 — 늘리지 않는다(보고서에 적는다).
      twin: (form, _p, q, r) => [form, Math.sign(q), Math.sign(r)].join(","),
      count: 0,
    }),

    /* ── 심화하 ── */
    "chain-of-root-products": more<[number[]]>({
      domain:
        "세 수 [p, q, pq], 네 수 [p, q, pr, qr], 다섯 수 [p, q, pq, r, r](p, q, r은 2, 3, 5, 6, 7)에 부호를 붙인 것",
      when: "근호 안의 절댓값의 곱이 제곱수이고, 음수가 적어도 하나 있다.",
      branch: "음수가 홀수 개 / 음수가 짝수 개",
      load: "근호 안의 절댓값 50 이하",
      each: () => {
        const bases = [
          ...grid([2, 3, 5, 7], [2, 3, 5, 7])
            .filter(([p, q]) => p < q)
            .map(([p, q]) => [p, q, p * q]),
          ...grid([2, 3, 5], [2, 3, 5], [2, 3, 5, 7])
            .filter(([p, q, r]) => p < q && r !== p && r !== q && q * r <= 50)
            .map(([p, q, r]) => [p, q, p * r, q * r]),
          ...grid([2, 3], [3, 5], [2, 3, 5, 7])
            .filter(([p, q, r]) => p < q && r !== p && r !== q)
            .map(([p, q, r]) => [p, q, p * q, r, r]),
        ];
        const signed = bases.flatMap((vs) =>
          span(1, 2 ** vs.length - 1).map((mask) =>
            vs.map((v, j) => ((mask >> j) & 1 ? -v : v)),
          ),
        );
        return spread(
          signed.map((vs) => [vs] as [number[]]),
          "chain-of-root-products",
        );
      },
      // 검토 50: 음수가 하나이면 «i를 1번 곱한다. i¹=i이다»가 남는다. 이 줄의 i¹은 공개 틀의 검산이 해설에서 찾는
      // 중간값이라 글만 고칠 수 없어, 음수가 하나인 조건을 뺀다.
      test: (vs) => vs.filter((v) => v < 0).length === 1 && "음수가 하나",
      // 수의 개수와 음수의 개수가 같으면 판단이 같다. 남은 열쇠 가운데 갈래의 상한 안에서 셋만 고를 수 있다.
      twin: (vs) => [vs.length, vs.filter((v) => v < 0).length].join(","),
      count: 3,
    }),
    "constant-from-root-condition": more<[number, number, number]>({
      domain: "두 일차식 x-a, x-b(a, b는 0이 아닌 -9~9), 몫의 등식이면 a < b",
      when: "등식이 성립하는 x가 넷 이상 있어 식의 값이 일정함을 확인할 수 있다(몫의 등식이면 b-a가 2 이상).",
      branch: "앞의 식만 0 이상 / 두 식이 모두 음수",
      load: "상수항의 절댓값 9 이하",
      each: () =>
        spread(
          grid([0, 1], span(-9, 9), span(-9, 9)).filter(
            ([f, a, b]) => a && b && a !== b && (f === 1 || b - a >= 2),
          ),
          "constant-from-root-condition",
        ),
      // 두 일차식을 함께 옮긴 조건은 같은 판단이고 값만 같다. 값(두 상수항의 차)이 같으면 같은 문항으로 본다.
      // 재검토 65 · 66(공개-77 · 78): 두 일차식 가운데 하나가 같고 다른 하나의 상수만 다르면 같은 문항이다.
      twin: (form, a, b) => [
        [form, form ? a - b : b - a].join(","),
        `${form},a:${a}`,
        `${form},b:${b}`,
      ],
      count: 5,
    }),
    "real-unknowns-with-root-values": more<
      [number, number, number, number, number, number, number]
    >({
      domain:
        "x의 계수는 두 음수의 제곱근의 곱과 √(-t²)(t는 2~4), y의 계수는 몫의 절댓값이 정수의 제곱인 두 수, x · y는 ±1~3",
      when: "우변이 0이 아니다. 한 부분의 식에 x만 남아 차례로 풀린다.",
      branch: "y의 계수가 순허수 / y의 계수가 실수",
      load: "근호 안의 절댓값 98 이하",
      each: () =>
        spread(
          grid(
            PRODUCT_PAIRS.filter(([a, b]) => a < 0 && b < 0),
            span(2, 4),
            QUOTIENT_PAIRS,
            [-3, -2, -1, 1, 2, 3],
            [-3, -2, -1, 1, 2, 3],
          ).map(
            ([[a, b], t, [d, e], x, y]) =>
              [a, b, -t * t, d, e, x, y] as [
                number,
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "real-unknowns-with-root-values",
        ),
      test: (a, b, c, d, e, x, y) => {
        const A = zadd(mulZ(a, b), [0, integer(pull(-c))]);
        const B = divZ(d, e);
        const T = zadd([x * A[0], x * A[1]], [y * B[0], y * B[1]]);
        return zt(T) === "0" && "우변이 0";
      },
      // 두 계수가 같으면 x, y만 다른 같은 연립방정식이다.
      twin: (a, b, c, d, e) => [zt(mulZ(a, b)), c, zt(divZ(d, e))].join(","),
      // 분자와 분모의 부호에 따라 «부호를 바꾸지 않았다»가 맞는 오류인지가 갈린다. 양수를 음수의 제곱근으로 나누는
      // 몫이 아니면 «1/i=-i»를 쓰지 않고, 기준 3의 오류를 그 몫에서 실제로 하는 실수로 바꾼다.
      patch: (item: HighCase, ...args: number[]) => {
        const [d, e] = [args[3], args[4]];
        const flip = d > 0 && e < 0;
        const fixed = noInv(item, flip);
        const done = flip
          ? fixed
          : remark(
              fixed,
              2,
              3,
              d < 0 && e < 0
                ? "분자와 분모가 모두 음수인데 곱처럼 부호를 바꾸었다."
                : "분모가 양수인데도 부호를 바꾸었다.",
            );
        // 재검토 72~76: 기준 2의 부분 점수는 분모가 양수이면 «분자를»이고 무엇이 빠졌는지를 적는다. 대안에서 곱하는 것은
        // 분모의 제곱근이 아니라 분모와 같은 수다.
        let out = remark(
          done,
          2,
          1,
          e > 0
            ? "분자를 허수단위로 바르게 나타냈으나 몫의 값을 구하지 못했다."
            : "분자와 분모를 허수단위로 바르게 나타냈으나 몫의 값을 구하지 못했다.",
        );
        out = remark(
          out,
          2,
          2,
          "분모와 분자에 분모와 같은 수를 곱하여 정리해도 된다.",
        );
        // 재검토 72~76: 실수부분과 허수부분을 견주어 두 식을 세우는 단계가 기준에 없었다(HC10204 결정 3과 같은 흠).
        // 배점 합을 지키려고 그 단계를 기준 3에 붙이고, 두 식까지 세운 답안에 부분 점수를 준다.
        const [s0, m1, m2, s3, m3, last] = out.steps as [
          string,
          HighCase["steps"][number],
          HighCase["steps"][number],
          string,
          readonly [string, string, string, string],
          string,
        ];
        const solve = [
          `${s3} ${m3[0]}`,
          "실수부분과 허수부분을 견주어 두 식을 바르게 세웠으나 연립방정식을 끝까지 풀지 못했다.",
          m3[2],
          m3[3],
        ] as const;
        return { ...out, steps: [s0, m1, m2, solve, last] };
      },
      count: 5,
    }),

    /* ── 심화중 ── */
    "square-of-root-and-root-of-square": more<[number, number, number]>({
      domain: "기준 a는 3~9, 계수 ±1~3, 끝 N은 a+3~25",
      when: "두 범위에 모두 자연수가 있다.",
      branch: "두 범위의 합이 모두 남음 / 한 범위의 값이 모두 0",
      load: "끝 25 이하",
      each: () =>
        spread(
          grid(span(3, 9), [-3, -2, -1, 1, 2, 3], span(6, 25)).filter(
            ([a, , N]) => N >= a + 3,
          ),
          "square-of-root-and-root-of-square",
        ),
      twin: (a, c) => [a, c].join(","),
      patch: (item: HighCase) => ellipsis(item),
      count: 5,
    }),
    "cubic-value-at-root-number": more<
      [number, number, number, number, number]
    >({
      domain:
        "x=p+√-m(p는 1~4, m은 2, 3, 5, 6, 7, 10), 몫의 상수항 ±1~4, 나머지 ux+v(u는 -3~3, v는 -9~9)",
      when: "삼차식의 계수가 모두 0이 아니고 절댓값 40 이하이다.",
      branch: "나머지가 일차식 / 나머지가 상수",
      load: "계수 40 이하",
      each: () =>
        spread(
          grid(
            span(1, 4),
            [2, 3, 5, 6, 7, 10],
            [-4, -3, -2, -1, 1, 2, 3, 4],
            span(-3, 3),
            span(-9, 9),
          ),
          "cubic-value-at-root-number",
        ),
      test: (p, m, r, u, v) => {
        const s = p * p + m;
        // (x²-2px+s)(x+r)+ux+v의 계수
        const c = [r - 2 * p, s - 2 * p * r + u, s * r + v];
        return (
          (c.some((k) => k === 0) && "계수 0") ||
          (c.some((k) => Math.abs(k) > 40) && "계수가 큼") ||
          (u === 0 && v === 0 && "값이 0")
        );
      },
      // 검토 53 · 56: x의 값이 같으면 삼차식에서 x의 배수를 빼거나 더한 것뿐이라 같은 문항이다.
      twin: (p, m) => [p, m].join(","),
      count: 5,
    }),
    "zero-cases-in-product-rule": more<
      [number, number, number, number, number]
    >({
      domain:
        "두 일차식 x-a, x-b 또는 a-x, b-x(a < b, 0이 아닌 -9~9), 절댓값의 상한 N은 5~12",
      when: "b-a가 2 이상이라 떨어져 있는 해가 있고, 두 식이 모두 양수인 정수도 범위 안에 있다. 오답은 실제로 잘못 세어 본 값이다.",
      branch: "x의 계수가 양수 / x의 계수가 음수",
      load: "N 12 이하",
      each: () =>
        spread(
          grid([0, 1], span(-9, 9), span(-9, 9), span(5, 12))
            .filter(([, a, b, N]) => a && b && b - a >= 2 && a >= -N && b <= N)
            .map(
              ([f, a, b, N]) =>
                [f, a, b, N, 0] as [number, number, number, number, number],
            ),
          "zero-cases-in-product-rule",
        ),
      test: (form, a, b, N) => {
        const { run, pos } = zeroCount(form, a, b, N);
        return (
          (run < 2 && "범위의 정수가 하나") || (pos < 1 && "양수인 정수가 없음")
        );
      },
      twin: (form, a, b, N) => [form, zeroCount(form, a, b, N).v].join(","),
      // 공개 판의 «끝의 정수를 하나 더 세었다»와 이웃한 값 대신 부호가 다른 경우를 넣어 센 값을 쓴다.
      patch: (
        item: HighCase,
        form: number,
        a: number,
        b: number,
        N: number,
      ) => ({
        ...item,
        wrong: zeroCount(form, a, b, N).list,
      }),
      // 실제로 잘못 센 값으로는 정답 자리가 ②와 ③ 두 곳뿐이라(정답보다 작게 잘못 세는 길이 둘) 셋 이상 넣지
      // 않는다. 공개한 판의 «x의 계수가 양수»가 셋이라 갈래의 상한(절반) 안에서는 하나다.
      count: 1,
    }),
    "sums-from-signs-and-product": more<[number, number, number]>({
      domain: "|ab|는 약수의 쌍이 둘 이상이고 제곱수가 아닌 6~60",
      when: "부호를 반대로 정한 값 · 쌍을 하나 빠뜨린 값 · 두 번 더한 값이 서로 다르고 정답과도 다르다.",
      branch: "a와 b가 모두 음수 / a가 양수이고 b가 음수",
      load: "|ab| 60 이하",
      each: () =>
        spread(
          grid([0, 1], span(6, 60))
            .filter(([, N]) => !isSquare(N) && factorPairs(N).length >= 2)
            .map(
              ([f, N]) =>
                [f, f ? -N : N, f ? 3 : 1] as [number, number, number],
            ),
          "sums-from-signs-and-product",
        ),
      test: (form, v) => {
        const { t, list } = signSums(form, v);
        return new Set([t, ...list.map(([w]) => w)]).size < 5 && "오답이 겹침";
      },
      // 재검토 79 · 80: 곱의 절댓값이 같으면 약수의 쌍이 모두 같고 답의 부호만 다르다.
      twin: (form, v) => [[form, v].join(","), `abs:${Math.abs(v)}`],
      // 공개 판은 정답 자리를 이웃한 값으로 맞추었다. 늘린 판은 실제로 잘못 풀어 본 값만 쓴다.
      patch: (item: HighCase, form: number, v: number) => ({
        ...item,
        wrong: signSums(form, v).list,
      }),
      count: 5,
    }),
    "prove-sign-rule-then-use": more<[number, number[]]>({
      domain:
        "곱: -mx², -my²(m은 2, 3, 5, 6, 7, x < y는 서로소) · 몫: mp², -mq², -m(p, q는 1~5), 근호 안의 절댓값 100 이하",
      when: "두 제곱근의 곱이나 두 분수의 값이 정수이거나 순허수이다.",
      branch: "두 음수의 곱 / 양수를 음수로 나눈 몫",
      load: "근호 안의 절댓값 100 이하",
      each: () =>
        spread(
          [
            ...grid(SQUAREFREE, span(1, 4), span(1, 5))
              .filter(
                ([m, x, y]) => x < y && gcd(x, y) === 1 && m * y * y <= 100,
              )
              .map(
                ([m, x, y]) =>
                  [0, [-m * x * x, -m * y * y]] as [number, number[]],
              ),
            // 몫이 1이나 ±i인 분수는 성질을 쓸 자리가 없어 p, q는 2 이상이다.
            ...grid(SQUAREFREE, span(2, 5), span(2, 5))
              .filter(([m, p, q]) => m * p * p <= 100 && m * q * q <= 100)
              .map(
                ([m, p, q]) =>
                  [1, [m * p * p, -m * q * q, -m]] as [number, number[]],
              ),
          ],
          "prove-sign-rule-then-use",
        ),
      // 근호 안의 수를 같은 수배 하면 같은 계산이다. 곱은 두 수의 비로, 몫은 두 분수의 값으로 짓는다.
      // 재검토 94 · 96(공개-113): 근호 안의 수 하나만 다른 것도 같은 문항이다. 근호 안의 수마다 열쇠를 둔다.
      twin: (form, vs) => {
        if (form) {
          const d = Math.abs(vs[2]);
          return [
            [1, vs[0] / d, -vs[1] / d].join(","),
            `1,${d},a:${vs[0]}`,
            `1,${d},b:${vs[1]}`,
            // 재검토(12-24 셋째) 93 · 97: 분자의 두 수가 부호를 맞바꾼 자리에 있을 뿐이면(√20+√-80 · √80+√-20) 같은
            // 문항이다. 분모와 분자의 두 절댓값으로도 짓는다.
            `1,${d},abs:${[Math.abs(vs[0]), Math.abs(vs[1])].sort((p, q) => p - q).join(",")}`,
          ];
        }
        const g = gcd(vs[0], vs[1]);
        return [
          [0, vs[0] / g, vs[1] / g].join(","),
          `0,r:${vs[0]}`,
          `0,r:${vs[1]}`,
        ];
      },
      // 재검토 93~97(막는 흠): 발문이 요구한 증명을 보는 기준이 없어, 증명을 쓰지 않아도 만점이었다. 배점 합을 지키려고
      // 증명과 «증명한 성질을 처음 쓰는 값»을 기준 1로 묶고, 남은 계산을 기준 2로 둔다. 발문이 «이를 이용하여»이므로
      // 성질을 쓰지 않는 계산(직접 곱하기 · 먼저 더하기 · 분자를 먼저 정리하기)은 기준 2에서만 받고 기준 1은 증명까지만
      // 받는다(재검토 4).
      patch: (item: HighCase, form: number) => {
        const [s0, s1, s2, m1, m2] = item.steps as [
          string,
          string,
          string,
          readonly [string, string, string, string],
          readonly [string, string, string, string],
        ];
        const use = m1[0]
          .replace("앞의 분수는 증명한 성질에서 ", "이 성질을 쓰면 ")
          .replace("증명한 성질에서 ", "이 성질을 쓰면 ");
        // 풀이는 다섯 줄 이상이어야 하므로, 증명의 둘째 줄을 «과정»과 «결론»으로 나누어 결론을 기준 1에 둔다.
        const cut = s1.indexOf("이다. ") + "이다.".length;
        const [mid, end] = [s1.slice(0, cut), s1.slice(cut + 1)];
        // 재검토(12-24 셋째) 93~97 기준 1: «따라서 (발문이 준 결론)이다»는 만점의 근거가 아니다. 증명의 두 단계를 만점
        // 문장에 적는다 — 몫은 b=-n으로 놓아 구한 두 값을, 곱은 a=-m, b=-n으로 놓아 구한 곱과 mn=ab를.
        if (!/^(따라서 |\$ab=)/.test(end))
          throw Error("증명의 결론 줄이 아닙니다.");
        const proved = form
          ? "$b=-n$으로 놓아 구한 두 값 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{n}}i$와 $\\sqrt{\\dfrac{a}{b}}=\\sqrt{\\dfrac{a}{n}}i$를 견주면 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$이다."
          : "$a=-m$, $b=-n$으로 놓아 구한 $\\sqrt{a}\\sqrt{b}=-\\sqrt{mn}$에서 $mn=(-m)(-n)=ab$이므로 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$이다.";
        const proof: readonly [string, string, string, string] = [
          `${proved} ${use}`,
          form
            ? "좌변과 우변을 각각 $i$를 써서 나타내어 성질을 증명하는 일과 그 성질로 앞의 분수의 값을 구하는 일 가운데 하나만 바르게 했다."
            : "$a=-m$, $b=-n$으로 놓아 곱이 $-\\sqrt{mn}$이고 $mn=ab$임을 보이는 증명과 그 성질로 두 제곱근의 곱을 구하는 일 가운데 하나만 바르게 했다.",
          form
            ? "$\\dfrac{\\sqrt{a}}{\\sqrt{b}}$와 $-\\sqrt{\\dfrac{a}{b}}$를 각각 $\\sqrt{a}$, $\\sqrt{n}$과 $i$로 나타내어 두 식이 같음을 보여도 된다."
            : "$\\sqrt{a}\\sqrt{b}$와 $-\\sqrt{ab}$를 각각 $\\sqrt{m}$, $\\sqrt{n}$과 $i$로 나타내어 두 식이 같음을 보여도 된다.",
          m1[3],
        ];
        // 재검토(12-24 셋째): 부분 점수에 무엇이 빠진 답안인지 적는다.
        if (!m2[1].endsWith("구했다."))
          throw Error("기준 2의 부분 점수가 바뀌었습니다.");
        const rest: readonly [string, string, string, string] = [
          m2[0],
          m2[1].replace(
            /구했다\.$/,
            "구했으나 주어진 식의 값을 구하지 못했다.",
          ),
          form
            ? "분자를 하나의 복소수로 정리한 뒤 분모의 $i$를 써서 나누어 값을 구해도 이 기준의 점수를 준다. 이때는 증명한 성질을 쓰지 않았으므로 증명을 보는 기준에서는 증명한 만큼만 점수를 준다."
            : "두 제곱근을 먼저 더하여 하나의 순허수로 고친 뒤 제곱하여 값을 구해도 이 기준의 점수를 준다. 이때는 증명한 성질을 쓰지 않았으므로 증명을 보는 기준에서는 증명한 만큼만 점수를 준다.",
          m2[3],
        ];
        return { ...item, steps: [s0, mid, proof, s2, rest] };
      },
      // 재검토(12-24 셋째) 93 · 97: 분자의 두 수를 맞바꾼 것을 바꾸지 않고 뺀다. 공개 판(곱 셋 · 몫 둘)과 합친 아홉에서
      // 한 갈래는 넷까지라 넷째(곱)를 고를 수 없어, 셋만 두고 뒤의 곱 문항(-6 · -96)도 함께 빠진다.
      count: 3,
    }),
    "real-or-imaginary-with-roots": more<
      [number, number, number, number, 1 | -1]
    >({
      domain:
        "√(-p²m), √(-q²m)(p, q는 1~3, m은 2, 3, 5, 6, 7), 앞의 수 c는 ±1~6, 두 제곱근의 부호가 같거나 다름",
      when: "실수가 되는 x와 순허수가 되는 x가 서로 다른 정수이다.",
      branch: "두 제곱근의 부호가 같음 / 두 제곱근의 부호가 다름",
      load: "근호 안의 절댓값 63 이하",
      each: () =>
        spread(
          grid(
            span(1, 3),
            span(1, 3),
            SQUAREFREE,
            [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
            [1, -1] as const,
          ).filter(([p, q, m, c, e]) => {
            const [u, w] = [(-p * c) / (e * q), (e * p * q * m) / c];
            return (
              Number.isInteger(u) &&
              Number.isInteger(w) &&
              u !== w &&
              Math.max(p, q) ** 2 * m <= 63
            );
          }),
          "real-or-imaginary-with-roots",
        ),
      // 실수가 되는 x와 순허수가 되는 x가 같으면 같은 일차방정식 둘을 푸는 셈이다.
      // 재검토 98 · 102 · 공개-116: 식 전체의 부호(c와 e를 함께 바꿈), 둘째 인수의 허수부분의 부호, 근호 안의 m만 다른
      // 것은 같은 문항이다. c=rm으로 놓으면 m은 한쪽 답의 배수만 바꾸므로 (p, q, |c|/m)으로도 짓는다.
      // 재검토(12-24 셋째) 101 · 102(공개-118 · 119): 둘째 인수 전체의 부호를 걷으면(c와 e를 함께 바꾸면) 근호 안의 m만
      // 다른 것도 같은 문항이다. 부호를 걷은 (p, q, |c|, 둘째 근호의 부호)로도 짓는다.
      twin: (p, q, m, c, e) => [
        [e, (-p * c) / (e * q), (e * p * q * m) / c].join(","),
        `pqr:${p},${q},${Math.abs(c) / m}`,
        `pqc:${p},${q},${Math.abs(c)},${e * Math.sign(c)}`,
      ],
      // 재검토 98~102: 기준 3의 흔한 오류 «허수부분이 0이 아님을 확인하지 않았다»대로 해도 정답이 나왔다. 확인을 빠뜨린
      // 것은 부분 점수로 옮기고, 오류는 답이 달라지는 것으로 바꾼다. 켤레와의 합이 0인 조건은 z=0일 때도 성립한다.
      patch: (item: HighCase) => {
        // 재검토(12-24 셋째) 98~102 기준 2: 부분 점수에 빠진 것을 적는다.
        let out = remark(
          item,
          2,
          1,
          "허수부분이 $0$이라는 조건은 세웠으나 $x$의 값을 구하지 못했다.",
        );
        out = remark(
          out,
          3,
          1,
          "실수부분이 $0$이 되는 $x$의 값은 구했으나 그때 허수부분이 $0$이 아님을 확인하지 않았다.",
        );
        out = remark(
          out,
          3,
          2,
          "$z$와 켤레복소수의 합이 $0$이고 $z$가 $0$이 아니라는 조건을 써도 된다.",
        );
        return remark(
          out,
          3,
          3,
          "순허수가 되는 조건을 허수부분이 $0$인 것으로 바꾸어 썼다.",
        );
      },
      // 재검토(12-24 셋째): 101 · 102를 바꾸지 않고 뺀다(다시 고른 조건이 들어오지 않게 수를 줄인다).
      count: 3,
    }),

    /* ── 심화상 ── */
    "alternating-radicand-sequence": more<[number]>({
      domain: "마지막 항의 차례 8~40",
      when: "차례가 정해지면 값이 정해진다.",
      branch: "마지막 항이 남음 / 두 항씩 모두 묶임",
      load: "차례 40 이하",
      each: () =>
        spread(
          span(8, 40).map((N) => [N] as [number]),
          "alternating-radicand-sequence",
        ),
      twin: (N) => String(N),
      patch: (item: HighCase) => ellipsis(item),
      count: 5,
    }),
    "values-over-square-root-choices": more<[number, number, number]>({
      domain:
        "z², w², u²는 -p², -q², -r²(1 ≤ p ≤ q ≤ r ≤ 6, 셋이 모두 같지 않고 최대공약수 1)",
      when: "세 수의 크기가 정해지면 값이 정해진다.",
      branch: "값이 겹치는 경우가 있음 / 네 값이 모두 다름",
      load: "근호 안의 절댓값 36 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), span(1, 6)).filter(
            ([p, q, r]) =>
              p <= q && q <= r && p !== r && gcd(gcd(p, q), r) === 1,
          ),
          "values-over-square-root-choices",
        ),
      // 셋을 같은 수배 하면 값이 제곱수배만 다르다(최대공약수 1만 쓴다).
      twin: (p, q, r) => [p, q, r].join(","),
      count: 5,
    }),
    "roots-from-sum-and-product": more<[number, number, number]>({
      domain:
        "xy=k²(k는 1~6), x+y=s(s는 -30 ~ -2k-1), 비의 합이면 s가 k의 배수",
      when: "두 수가 서로 다른 음수이다.",
      branch: "두 제곱근의 합 / 두 제곱근의 비의 합",
      load: "|s| 30 이하",
      each: () =>
        spread(
          grid([0, 1], span(1, 6), span(-30, -3))
            .filter(([f, k, s]) => -s > 2 * k && (!f || s % k === 0))
            .map(([f, k, s]) => [f, s, k * k] as [number, number, number]),
          "roots-from-sum-and-product",
        ),
      // x, y를 같은 수배 하면 s와 k가 함께 그 수배가 된다. 두 수를 s와 k의 최대공약수로 나누어 짓는다.
      // 재검토 117 · 120 · 공개-146: 곱(xy=9)과 묻는 식이 같고 합만 다른 것은 같은 문항이다. 곱마다 하나만 둔다.
      twin: (form, s, p) => {
        const k = Math.round(Math.sqrt(p));
        const g = gcd(s, k);
        return [[form, s / g, k / g].join(","), `${form},p:${p}`];
      },
      // 재검토 117~121: 두 수가 모두 음수임을 정하는 까닭(곱이 양수 · 합이 음수)을 기준 1에, 제곱근의 합에서 i의 계수가
      // 양수인 것을 고르는 까닭을 기준 2에 넣는다. 비의 합에서 허용한 «√(y/x), √(x/y)로 고치는» 풀이는 기준 1에서도
      // 받고, 기준 2에서는 값이 양수임을 밝혀야 한다.
      // 재검토(12-24 셋째) 117~119: 부호를 정하는 줄과 기준 1이 같은 까닭을 잇달아 두 번 적었다. 그 줄을 기준 1의 앞에
      // 붙여 까닭을 한 번만 적고(기준 1에만 있다), 빠진 줄은 허수단위의 뜻(비의 합) · 제곱하여 그 값이 되는 두 수(합)로
      // 채운다. 비의 합의 기준 2 부분 점수에는 빠진 것을 적는다.
      patch: (item: HighCase, form: number, s: number, p: number) => {
        const st = [...item.steps];
        const [s0, m1] = st as [
          string,
          readonly [string, string, string, string],
        ];
        if (!m1[0].startsWith("두 수가 모두 음수이므로 "))
          throw Error("기준 1의 글이 바뀌었습니다.");
        const unit = "양수 $a$에 대하여 $\\sqrt{-a}=\\sqrt{a}i$이다.";
        const one = [
          `${s0} ${m1[0].replace("두 수가 모두 음수이므로 ", "그러므로 ")}`,
          "두 수가 모두 음수인 까닭(곱이 양수이고 합이 음수)과 두 제곱근의 곱 가운데 하나만 바르게 썼다.",
          form
            ? `${m1[2]} 두 수가 모두 음수이므로 각 분수를 $\\sqrt{\\dfrac{y}{x}}$, $\\sqrt{\\dfrac{x}{y}}$로 고칠 수 있음을 밝혔으면 두 제곱근의 곱을 구하지 않아도 이 기준의 점수를 준다.`
            : m1[2],
          m1[3],
        ] as const;
        if (form) {
          const [, , s2, s3, m2] = st as [
            string,
            unknown,
            string,
            string,
            readonly [string, string, string, string],
          ];
          if (!m2[1].endsWith("고쳤다."))
            throw Error("기준 2의 부분 점수가 바뀌었습니다.");
          const two = [
            m2[0],
            m2[1].replace(/고쳤다\.$/, "고쳤으나 식의 값을 구하지 못했다."),
            "두 분수를 각각 $\\sqrt{\\dfrac{y}{x}}$, $\\sqrt{\\dfrac{x}{y}}$로 고친 뒤 제곱하여 구해도 되며, 이때는 두 분수가 모두 양수라 그 합이 양수임을 밝혀야 한다.",
            m2[3],
          ] as const;
          return { ...item, steps: [unit, one, s2, s3, two] };
        }
        const K = 2 * Math.round(Math.sqrt(p)) - s;
        const value = item.answer.replace(/^\$|\$$/g, "");
        const [, , m2, s3, s4] = st as [
          string,
          unknown,
          readonly [string, string, string, string],
          string,
          string,
        ];
        const two = [
          `${m2[0]} ${s3}`,
          "제곱한 값은 바르게 구했으나 $\\sqrt{-x}+\\sqrt{-y}$가 양수라 $i$의 계수가 양수인 것을 고른다는 까닭을 쓰지 않았다.",
          "$(\\sqrt{-x}+\\sqrt{-y})^2$을 구해 양수 $\\sqrt{-x}+\\sqrt{-y}$의 값을 정한 뒤 $i$를 곱해도 된다.",
          m2[3],
        ] as const;
        return {
          ...item,
          steps: [
            unit,
            one,
            two,
            `제곱하여 $${-K}$이 되는 수는 $${value}$와 $-${value}$의 둘이다.`,
            s4.replace(
              `제곱하여 $${-K}$이 되는 두 수 가운데`,
              "이 두 수 가운데",
            ),
          ],
        };
      },
      // 곱마다 하나만 두자, 비의 합은 곱 25 · 16 · 36 · 1이 남고 그 가운데 1은 답이 발문의 합과 같아(«-7»의 7) 쓸 수
      // 없으며 36은 답이 앞의 둘과 겹친다. 공개 판과 합친 갈래의 상한까지 셋을 늘린다.
      count: 3,
    }),
    "integer-pairs-with-root-equation": more<[number]>({
      domain: "우변 -8 ~ -30",
      when: "조건에 맞는 순서쌍이 하나 이상 있다.",
      branch: "순서쌍이 하나 / 순서쌍이 여럿",
      load: "우변의 절댓값 30 이하(확인할 r는 10개 이하)",
      each: () =>
        spread(
          span(-30, -8).map((v) => [v] as [number]),
          "integer-pairs-with-root-equation",
        ),
      // 3의 배수이면 r=k/3에서 «0=0²»이 해설에 남는다.
      test: (v) =>
        (rootPairs(-v).length === 0 && "순서쌍이 없음") ||
        (v % 3 === 0 && "0의 제곱이 남음"),
      twin: (v) => String(v),
      // 공개한 판은 «순서쌍이 하나»가 다섯 가운데 넷이라 이미 갈래의 절반을 넘는다. 30 이하에서 순서쌍이 여럿인
      // 우변은 3의 배수(-21)뿐이라 더할 수 있는 조건이 없다 — 늘리지 않는다(보고서에 적는다).
      count: 0,
    }),
  },
  extra: x205Extra,
};
