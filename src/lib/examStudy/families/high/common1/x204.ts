/**
 * HC10204 i의 거듭제곱 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `equations/c04.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x204extra.ts`에 둔다. HC10104 검토 뒤의 기준을 처음부터 따른다.
 * - 유형 안의 열쇠(`twin`): 거듭제곱의 값은 지수를 4(또는 8)로 나눈 나머지로 정해지므로, 나머지가 같고 계수만
 *   다른 조건은 «상수만 달라 판단이 같은 묶음»이다. 열쇠는 나머지와 계수로 짓는다. 제곱이 같은 두 복소수
 *   (1+i와 -1-i)는 짝수 제곱이 같으므로 제곱으로 짓는다.
 * - 늘린 수는 유형마다 다섯 이하.
 * - 객관식에서 공개한 판의 이웃한 값으로 채운 보기(`nearz` · `split`)와 «잘못 계산했다»만 적은 보기는 늘린 판에서
 *   실제로 그렇게 풀어 본 값으로 다시 짓는다(`patch`).
 * - 채점 기준의 «오류»가 정답에 이르는 조건은 고르지 않는다(`test`).
 *
 * 세제곱하여 1이 되는 허수와 음수의 제곱근은 뒤 차시(HC10205 이후)라 쓰지 않는다.
 *
 * 다섯보다 적게 늘린 유형과 까닭:
 * - product-of-first-powers: 값이 지수를 8로 나눈 나머지로만 정해지고, 공개한 판이 여덟 가운데 다섯을 썼다. 남은 셋만.
 * - triangular-exponents: 같은 까닭에 «+0»이 남는 나머지를 빼면 고를 것이 없다(0).
 * - cases-by-remainder: 채점 기준의 오류가 정답에 이르지 않는 조건이 남지 않는다(0).
 * - 발문의 수 하나를 바꾸어도 답이 같은 조건(변조 시험)은 `test`로 뺀다 — sum-of-exponents-with-power-equation은
 *   범위 바로 다음 수가 조건에 맞는 것만, decimal-digits-as-exponents는 분자 · 분모를 키우면 합이 바뀌는 것만.
 */
import { aim, reline, remark, retext, seat } from "../more";
import { P } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { flip, size, zadd, zmul, zp, zsub, zt, type Z } from "./equations/kit";
import { x204Extra } from "./x204extra";

/**
 * 검토(2026-12-24) 뒤에 더한 것:
 * - 주기를 쓰는 해설에는 «i⁴=1»(또는 «네제곱한 값이 1»)이라는 까닭을 붙인다(`why4`).
 * - «되풀이되는 간격을 d로 보았다»는 오답은 조건에 맞는 첫 수부터 d씩 건너 센 값이다(`stride`) — 범위를 d로
 *   나눈 몫이 아니다. `highExpansionHC10204.test.ts`가 해설의 첫 수와 발문의 범위로 다시 센다.
 * - 범위의 끝 · 배수 · 부호 · 켤레만 다른 조건은 같은 판단이라 열쇠로 막는다.
 */
const stride = (N: number, first: number, d: number) =>
  first > N ? 0 : Math.floor((N - first) / d) + 1;
/** «허수단위의 거듭제곱의 값은 … 나머지로 정해진다»에 까닭을 붙인다. */
const REST = "허수단위의 거듭제곱의 값은 지수를 $4$로 나눈 나머지로 정해";
const rest4 = (item: HighCase) => retext(item, REST, `$i^4=1$이므로 ${REST}`);
/** 같은 식을 두 번 잇는 «=A=A»와 «1×i»를 걷는다(검토 44). */
const tidy = (item: HighCase) =>
  retext(retext(item, /([+-])1\\times i/g, "$1i"), /=([^=$]+)=\1\$/g, "=$1$");

const UNITS: readonly Z[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const mod = (k: number, m = 4) => ((k % m) + m) % m;
const ip = (k: number): Z => UNITS[mod(k)];
const real = (v: number): Z => [v, 0];
const zpow = (z: Z, k: number): Z =>
  span(1, k).reduce<Z>((v) => zmul(v, z), real(1));
const sq = (z: Z) => zmul(z, z);
const total = (zs: readonly Z[]) => zs.reduce<Z>(zadd, real(0));
const firstSum = (N: number) => total(span(1, mod(N)).map(ip));
const partial = (N: number) =>
  total(span(1, N).map((k) => zmul(real(k), ip(k))));
const withRest = (N: number, r: number, m = 4) =>
  span(1, N).filter((k) => mod(k, m) === mod(r, m));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** p/q의 소수점 아래 N자리의 숫자 d마다 i^d를 더한 값(나눗셈을 그대로 한다) */
function digitSum(p: number, q: number, N: number) {
  let [r, out] = [p % q, real(0)];
  for (let k = 0; k < N; k++) {
    out = zadd(out, ip(Math.floor((r * 10) / q)));
    r = (r * 10) % q;
  }
  return zt(out);
}
/** 지수 후보: 나머지 0~3이 고루 있는 20 이상 130 이하의 수 */
const BIG = [
  22, 23, 25, 28, 34, 37, 41, 47, 54, 56, 63, 69, 74, 85, 90, 97, 103, 108, 118,
  121,
];
/** 제곱이 순허수인 복소수 k(±1±i) */
const DIAG = (k: number): Z[] => [
  [k, k],
  [k, -k],
  [-k, k],
  [-k, -k],
];
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};
/** 1+2i+3i^2+…의 합(계수가 하나씩 커지는 합)의 오답에 쓰는 값 */
const blocks = (q: number): Z => [2 * q, -2 * q];

export const x204: HighExpansion = {
  lesson: "HC10204",
  more: {
    /* ── 기본 ── */
    "sum-of-two-large-powers": more<[number, number, number]>({
      domain: "두 지수는 20~121, 뒤의 계수는 ±1~4",
      when: "두 지수의 나머지가 정해지면 값이 정해진다. 오답은 실제로 잘못 푼 값이다.",
      branch: "앞의 거듭제곱이 실수 / 허수",
      load: "지수 121 이하",
      each: () => spread(grid(BIG, nonzero(4), BIG), "sum-of-two-large-powers"),
      test: (a, c, b) =>
        (a === b && "같은 지수") ||
        (size(zadd(ip(a), zmul(real(c), ip(b)))) === 0 && "값이 0"),
      twin: (a, c, b) => [mod(a), c, mod(b)].join(","),
      patch: (item: HighCase, a: number, c: number, b: number) => {
        const [A, D] = [ip(a), zmul(real(c), ip(b))];
        const r = zadd(A, D);
        const list: Wrong[] = [
          [zt(zsub(A, D)), "뒤의 거듭제곱의 부호를 반대로 정했다."],
          [zt(zsub(D, A)), "앞의 거듭제곱의 부호를 반대로 정했다."],
          [zt(zsub(real(0), r)), "두 거듭제곱의 부호를 모두 반대로 정했다."],
          [
            zt(zadd(ip(Math.floor(a / 4)), D)),
            `앞의 거듭제곱에서 지수를 $4$로 나눈 몫을 새 지수로 썼다.`,
          ],
          [
            zt(zadd(A, zmul(real(c), ip(Math.floor(b / 4))))),
            `뒤의 거듭제곱에서 지수를 $4$로 나눈 몫을 새 지수로 썼다.`,
          ],
          [
            zt(zmul(real(c), zadd(A, ip(b)))),
            "뒤의 계수를 앞의 거듭제곱에도 곱했다.",
          ],
        ];
        return { ...item, wrong: distinct(zt(r), list) };
      },
      count: 5,
    }),
    "exponent-making-given-product": more<[number, number, number, number[]]>({
      domain: "앞의 지수 10~60, 답 n은 6~45",
      when: "보기는 n에서 4의 배수가 아닌 수만큼 떨어진 자연수라 보기마다 곱의 값이 다르다.",
      branch: "앞의 거듭제곱이 실수 / 허수",
      load: "보기 50 이하",
      each: () =>
        spread(
          grid(
            [10, 13, 19, 26, 31, 38, 44, 51, 57, 60],
            [6, 9, 15, 20, 27, 33, 38, 42, 45],
          ).map(([a, n]) => {
            const under = seat([a, n]);
            const off = [
              ...[-1, -2, -3, -5].slice(0, under),
              ...[1, 2, 3, 5].slice(0, 4 - under),
            ];
            return [a, mod(a + n), n, off] as [
              number,
              number,
              number,
              number[],
            ];
          }),
          "exponent-making-given-product",
        ),
      twin: (a, t) => [mod(a), t].join(","),
      // 재검토 4: 값이 1이면 앞에 붙인 «i⁴=1이므로»와 같은 까닭이 잇달아 두 번 나왔다. 뒤의 것을 걷는다.
      patch: (item: HighCase) =>
        retext(
          rest4(item),
          "정해진다. $i^4=1$이므로, 이 값이 $1$이려면",
          "정해진다. 따라서 이 값이 $1$이려면",
        ),
      count: 5,
    }),
    "power-in-denominator": more<[number, number, number, number]>({
      domain: "분자 2~9, 두 지수 20~121, 뒤의 계수 ±1~5",
      when: "분모의 거듭제곱이 허수이면 분모와 분자에 i를 곱한다.",
      branch: "분모가 허수 / 실수",
      load: "지수 121 이하",
      each: () =>
        spread(
          grid(span(2, 9), BIG.slice(0, 12), nonzero(5), BIG.slice(8)),
          "power-in-denominator",
        ),
      test: (_p, a, _c, b) => a === b && "같은 지수",
      // 분자만 다른 것은 같은 판단이다.
      twin: (_p, a, c, b) => [mod(a), c, mod(b)].join(","),
      count: 5,
    }),
    "power-of-pure-imaginary": more<[number, number, number, number]>({
      domain: "두 순허수의 계수 ±2~5, 지수 2~6",
      when: "계수와 i를 나누어 거듭제곱한다.",
      branch: "한 거듭제곱만 실수 / 두 거듭제곱의 종류가 같음",
      load: "계수의 거듭제곱 1024 이하",
      each: () =>
        spread(
          grid(
            [2, 3, 4, 5, -2, -3, -4, -5],
            span(2, 6),
            [2, 3, 4, 5, -2, -3, -4, -5],
            span(2, 6),
          ),
          "power-of-pure-imaginary",
        ),
      test: (c, a, d, b) =>
        ((Math.abs(c) ** a > 1024 || Math.abs(d) ** b > 1024) && "값이 큼") ||
        (size(zadd(zpow([0, c], a), zpow([0, d], b))) === 0 && "값이 0") ||
        (c === d && a === b && "같은 항"),
      // 지수의 짝이 같으면 계수의 부호 · 크기만 다른 같은 계산이다(검토 20 · 21 — (-3i)²+(4i)⁴와 (2i)²+(-4i)⁴).
      twin: (_c, a, _d, b) => [a, b].sort((p, q) => p - q).join(","),
      count: 5,
    }),
    "cycle-shown-then-used": more<[number, number, number]>({
      domain: "세 지수 5~79(작은 것부터)",
      when: "채점 기준의 오류(«몫을 새 지수로», «나머지 2와 3의 값을 바꿈»)가 정답과 다른 값을 내는 조건만 쓴다. 나머지는 둘 이상이 다르다.",
      branch: "지수에 4의 배수가 있음 / 없음",
      load: "지수 79 이하",
      each: () =>
        spread(
          grid(span(5, 40), span(10, 60), span(20, 79)).filter(
            ([a, b, c]) => a < b && b < c && (a + b + c) % 3 === 0,
          ),
          "cycle-shown-then-used",
        ),
      test: (a, b, c) =>
        (mod(c) < 2 && "셋째 지수의 오류가 답과 같음") ||
        ((mod(Math.floor(a / 4)) === mod(a) ||
          mod(Math.floor(b / 4)) === mod(b)) &&
          "몫의 오류가 답과 같음") ||
        (new Set([a, b, c].map((k) => mod(k))).size < 2 &&
          "나머지가 모두 같음"),
      twin: (a, b, c) => [[mod(a), mod(b)].sort().join(","), mod(c)].join("|"),
      count: 5,
    }),
    "four-in-a-row-cancel": more<[number, number]>({
      domain: "첫 지수 3~30, 항의 수 9~40(4의 배수가 아님)",
      when: "네 항씩 묶고 남는 항이 하나 이상이다.",
      branch: "묶고 남는 항의 수",
      load: "마지막 지수 70 이하",
      each: () =>
        spread(
          grid(span(3, 30), span(9, 40))
            .filter(([, m]) => m % 4 !== 0)
            .map(([a, m]) => [a, a + m - 1] as [number, number]),
          "four-in-a-row-cancel",
        ),
      twin: (a, b) => [mod(b), mod(b - a + 1)].join(","),
      count: 5,
    }),

    /* ── 응용 ── */
    "sum-from-first-then-conjugate": more<[number, number]>({
      domain: "마지막 지수 30~130(4의 배수가 아님), 계수 ±1~6",
      when: "합 z가 0이 아니다. 오답은 실제로 잘못 푼 값이다.",
      branch: "합이 허수 / 실수",
      load: "지수 130 이하",
      each: () =>
        spread(
          grid(
            BIG.filter((N) => N % 4 !== 0),
            nonzero(6),
          ),
          "sum-from-first-then-conjugate",
        ),
      twin: (N, c) => [mod(N), c].join(","),
      patch: (item: HighCase, N: number, c: number) => {
        const z = firstSum(N);
        const D = zmul(real(c), z);
        const v = zadd(real(size(z)), D);
        const z1 = firstSum(N - 1);
        const list: Wrong[] = [
          [zt(zadd(sq(z), D)), "켤레복소수를 곱하지 않고 $z$를 제곱했다."],
          [zt(zsub(real(size(z)), D)), "뒤의 항의 부호를 반대로 계산했다."],
          [zt(D), "켤레복소수와의 곱을 $0$으로 보았다."],
          [
            zt(zadd(real(size(z)), zmul(real(c), flip(z)))),
            "뒤의 항의 $z$ 대신 $\\overline{z}$를 넣었다.",
          ],
          [
            zt(zadd(real(size(z1)), zmul(real(c), z1))),
            "$z$를 구할 때 마지막 항을 빠뜨렸다.",
          ],
          [
            zt(zmul(real(c), zadd(real(size(z)), z))),
            "$z\\overline{z}$에도 계수를 곱했다.",
          ],
        ];
        return { ...item, wrong: distinct(zt(v), list) };
      },
      count: 5,
    }),
    "product-of-two-terms-with-quotient-powers": more<[number, number, number]>(
      {
        domain: "두 지수 20~121, 뒤의 계수 ±1~5",
        when: "앞의 식 1+z^a가 0이 아니다(지수를 4로 나눈 나머지가 2가 아님).",
        branch: "앞의 식이 허수부분을 가짐 / 실수",
        load: "지수 121 이하",
        each: () =>
          spread(
            grid(BIG, nonzero(5), BIG),
            "product-of-two-terms-with-quotient-powers",
          ),
        test: (a, _c, b) =>
          (mod(a) === 2 && "앞의 식이 0") || (a === b && "같은 지수"),
        twin: (a, c, b) => [mod(a), c, mod(b)].join(","),
        patch: (item: HighCase, a: number, c: number, b: number) => {
          const [v, w] = [ip(a), ip(b)];
          const D = zmul(real(c), w);
          const A = zadd(real(1), v);
          const B = zadd(real(2), D);
          const r = zmul(A, B);
          const plusOne = (z: Z, u: Z): Z => [
            z[0] * u[0] + z[1] * u[1],
            z[0] * u[1] + z[1] * u[0],
          ];
          const list: Wrong[] = [
            [zt(zadd(A, B)), "두 식을 곱하지 않고 더했다."],
            [
              zt(zmul(A, zsub(real(2), D))),
              "뒤의 거듭제곱의 부호를 반대로 정했다.",
            ],
            [
              zt(zmul(zsub(real(1), v), B)),
              "앞의 거듭제곱의 부호를 반대로 정했다.",
            ],
            [
              zt(zmul(zadd(real(1), ip(Math.floor(a / 4))), B)),
              "앞의 거듭제곱에서 지수를 $4$로 나눈 몫을 새 지수로 썼다.",
            ],
            [
              zt(zmul(A, zadd(real(2), zmul(real(c), ip(Math.floor(b / 4)))))),
              "뒤의 거듭제곱에서 지수를 $4$로 나눈 몫을 새 지수로 썼다.",
            ],
            [zt(plusOne(A, B)), "두 식을 곱할 때 $i^2$을 $1$로 계산했다."],
          ];
          return tidy({ ...item, wrong: distinct(zt(r), list) });
        },
        count: 5,
      },
    ),
    "even-powers-through-square": more<[Z, number, number, number]>({
      domain: "z는 ±1±i 또는 ±2±2i, 두 짝수 지수 2~12(앞이 큼), 뒤의 계수 ±1~3",
      when: "제곱이 순허수라 짝수 제곱이 순허수의 거듭제곱이 된다.",
      branch: "제곱의 허수부분이 양수 / 음수",
      load: "값의 절댓값 5000 이하",
      each: () =>
        spread(
          grid(
            [...DIAG(1), ...DIAG(2)],
            [4, 6, 8, 10, 12],
            nonzero(3),
            [2, 4, 6, 8],
          ).filter(([, a, , b]) => b < a),
          "even-powers-through-square",
        ),
      test: (z, a, c, b) => {
        const r = zadd(zpow(z, a), zmul(real(c), zpow(z, b)));
        return (
          (Math.sqrt(size(zpow(z, a))) > 5000 && "값이 큼") ||
          (size(r) === 0 && "값이 0")
        );
      },
      // 1+i와 -1-i는 제곱이 같다.
      twin: (z, a, c, b) => [zt(sq(z)), a, c, b].join(","),
      count: 5,
    }),
    "alternating-coefficients": more<[number, number, number]>({
      domain: "두 계수 ±1~6(서로 다름), 마지막 지수 15~70(4로 나눈 나머지가 2)",
      when: "네 항씩 묶은 합이 0이고 남는 항이 둘이라 두 계수가 모두 답에 쓰인다(남는 항이 하나 · 셋이면 한 계수만 쓰인다 — 검토 57 · 59 · 60).",
      branch: "남는 항의 수",
      load: "지수 70 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), span(15, 70)).filter(
            ([a, b, N]) => a !== b && N % 4 !== 0,
          ),
          "alternating-coefficients",
        ),
      test: (_a, _b, N) => mod(N) !== 2 && "계수 하나가 답에 쓰이지 않음",
      // 두 계수를 같은 수로 곱하거나 부호를 모두 바꾼 것은 값도 그 수배이다(검토 58 — 공개 판의 1, -1과 5, -5).
      twin: (a, b) => {
        const g = gcd(a, b);
        return [
          JSON.stringify([a / g, b / g]),
          JSON.stringify([-a / g, -b / g]),
        ].sort()[0];
      },
      // 재검토 57: 까닭을 끼워 넣어 문장이 깨졌다. 두 문장으로 나눈다.
      patch: (item: HighCase) =>
        retext(
          item,
          "계수는 두 항마다, $i$의 거듭제곱의 값은 네 항마다 되풀이되므로 그다음 네 항씩의 합도 모두 $0$이다.",
          "$i^4=1$이므로 $i$의 거듭제곱의 값은 네 항마다 되풀이되고, 계수는 두 항마다 되풀이된다. 따라서 그다음 네 항씩의 합도 모두 $0$이다.",
        ),
      // 남는 항이 둘인 갈래만 남아, 공개 판이 둘을 쓴 그 갈래의 상한(절반)까지 하나만 늘린다.
      count: 1,
    }),
    "cases-by-remainder": more<[number, number]>({
      domain:
        "뒤의 계수 ±1~4, 뒤의 지수에 곱한 수 2~7(4로 나눈 나머지가 1이 아님)",
      when: "곱한 수를 4로 나눈 나머지가 1이면 «곱한 수를 빠뜨린» 오류가 정답과 같아지므로 쓰지 않는다.",
      branch: "가능한 값의 개수",
      load: "곱한 수 7 이하",
      each: () =>
        spread(
          grid(nonzero(4), span(2, 7)).filter(([, m]) => m % 4 !== 1),
          "cases-by-remainder",
        ),
      twin: (c, m) => [c, mod(m)].join(","),
      // 가능한 값이 셋인 조건은 c=±1, m을 4로 나눈 나머지가 3인 둘뿐이고 공개한 판이 둘 다 썼다. 넷인 갈래는 공개한
      // 판이 이미 절반을 넘는다. 갈래의 상한(절반) 때문에 늘리지 못한다.
      count: 0,
    }),
    "product-of-first-powers": more<[number]>({
      domain: "마지막 지수 5~40",
      when: "지수의 합을 4로 나눈 나머지는 마지막 지수를 8로 나눈 나머지로 정해진다.",
      branch: "지수의 합이 홀수 / 짝수",
      load: "마지막 지수 40 이하",
      each: () =>
        spread(
          span(5, 40).map((N) => [N] as [number]),
          "product-of-first-powers",
        ),
      // 값이 1이면 «지수를 곱한» 오류(1부터 N까지의 곱은 4의 배수)와 «합을 하나 덜 더한» 오류도 1이 된다(검토 77).
      test: (N) => mod((N * (N + 1)) / 2) === 0 && "오류가 정답과 같음",
      twin: (N) => String(mod(N, 8)),
      // 해설의 «다른 방법»(연속한 네 인수의 곱이 -1)이 두 기준에서 모두 점수를 받게 한다(검토 75~77).
      patch: (item: HighCase, N: number) => {
        const S = (N * (N + 1)) / 2;
        const one = remark(
          item,
          1,
          2,
          "네 수씩 묶어 더해도 되고, 지수의 합을 구하지 않고 연속한 네 인수의 곱이 $-1$임을 밝혀도 된다.",
        );
        return remark(
          one,
          3,
          2,
          S % 2
            ? "$(-1)$의 거듭제곱과 $i$의 곱으로 고쳐도 되고, 네 인수씩 묶은 곱과 남은 인수의 곱으로 구해도 된다."
            : "$i^2=-1$만 써서 $-1$의 거듭제곱으로 고쳐도 되고, 네 인수씩 묶은 곱과 남은 인수의 곱으로 구해도 된다.",
        );
      },
      // 남은 나머지 둘(N≡3, 6 (mod 8)) 가운데 지수의 합이 홀수인 갈래는 공개 판이 셋을 써서 하나만 늘린다.
      count: 1,
    }),

    /* ── 심화하 ── */
    "count-exponents-of-quotient": more<[Z, Z, number, number, number]>({
      domain:
        "분모 p+qi의 p, q는 ±1~3(절댓값이 다름), 분수의 값은 ±i, 범위 40~130",
      when: "분자는 분모에 ±i를 곱한 수라 분수의 값이 ±i이다. 오답은 실제로 잘못 센 값이다.",
      branch: "분수의 값이 i / -i",
      load: "범위 130 이하",
      each: () =>
        spread(
          grid(
            grid([1, 2, 3], [1, 2, 3, -1, -2, -3]).filter(
              ([p, q]) => Math.abs(p) !== Math.abs(q),
            ),
            [1, -1],
            [0, 1, 2, 3],
            [41, 47, 54, 63, 69, 74, 85, 90, 97, 103, 118, 125],
          ).map(([[p, q], s, t, N]) => {
            const w: Z = [p, q];
            const z: Z = s > 0 ? [-q, p] : [q, -p];
            return [z, w, t, N, seat([p, q, s, t, N])] as [
              Z,
              Z,
              number,
              number,
              number,
            ];
          }),
          "count-exponents-of-quotient",
          // 재검토 72 ⑤는 오답 설명만 고친다. 다른 유형을 고치며 고르는 차례가 바뀌어 그 문항이 빠지지 않게 앞에 둔다.
        ).sort(
          (u, v) =>
            Number(JSON.stringify(v.slice(0, 4)) === "[[-3,-2],[2,-3],0,85]") -
            Number(JSON.stringify(u.slice(0, 4)) === "[[-3,-2],[2,-3],0,85]"),
        ),
      // 분수의 값과 우변이 같으면 범위만 다른 같은 계산이다(검토 78 · 80, 81 · 82와 공개 판 63 · 64).
      twin: (z, w, t) => [z[0] === -w[1] ? 1 : -1, t].join(","),
      patch: (
        item: HighCase,
        z: Z,
        w: Z,
        t: number,
        N: number,
        under: number,
      ) => {
        const neg = z[0] !== -w[1];
        const unit: Z = [0, neg ? -1 : 1];
        const target = ip(t);
        const r = [1, 2, 3, 0].find(
          (k) => zt(zpow(unit, k || 4)) === zt(target),
        )!;
        const v = withRest(N, r).length;
        const first = r || 4;
        const r2 = [1, 2, 3, 0].find(
          (k) => zt(zpow([0, neg ? 1 : -1], k || 4)) === zt(target),
        )!;
        // 재검토(12-24 셋째) 72 ④: «간격을 2로»는 «2의 배수를 센다»로도 읽혀 값이 하나로 정해지지 않는다. 셈을 시작한
        // 지수까지 적는다(첫 수부터 그 간격으로 센 값 — `stride`).
        const from = (d: number) =>
          `$n$제곱의 값이 처음으로 우변과 같아지는 지수 $${first}$에서 시작해 $${d}$씩 커질 때마다 우변과 같아진다고 보았다.`;
        const list: Wrong[] = [
          [v - 1, "조건에 맞는 처음의 수 하나를 빠뜨리고 세었다."],
          [v + 1, "범위를 넘는 수까지 세었다."],
          // 간격을 잘못 본 오답은 조건에 맞는 첫 수부터 그 간격으로 센 값이다(검토 80 · 81 · 83).
          [stride(N, first, 2), from(2)],
          [stride(N, first, 8), from(8)],
          // 정답이 가운데에만 놓이지 않게 위 · 아래에 실제로 잘못 센 값을 더 둔다.
          [stride(N, first, 3), from(3)],
          [stride(N, first, 6), from(6)],
          // 재검토 72 ⑤: 우변이 1 · -1이면 i^n과 (-i)^n이 같은 n에서 그 값이 되어 «둘 다 센» 값이 정답과 같다.
          // 그때는 우변의 부호를 반대로 한 값까지 센 것(짝수 전부)으로 짓는다.
          t % 2 === 0
            ? [
                v + withRest(N, (r + 2) % 4).length,
                `분수의 $n$제곱의 값이 $${t === 0 ? -1 : 1}$인 경우까지 세었다.`,
              ]
            : [
                v + withRest(N, r2).length,
                "분수의 값이 $i$인 경우와 $-i$인 경우를 모두 세었다.",
              ],
          [
            withRest(N, r2).length,
            `분수의 값을 $${neg ? "i" : "-i"}$로 보고 세었다.`,
          ],
          [
            Math.floor(N / 4),
            "나머지를 따지지 않고 $4$의 배수의 개수를 세었다.",
          ],
        ];
        return aim(
          retext(
            { ...item, wrong: distinct(String(v), list) },
            "이고, 그 뒤로 이 네 값이 되풀이된다.",
            "이다. 넷째 값이 $1$이므로 그 뒤로 이 네 값이 되풀이된다.",
          ),
          under,
        );
      },
      // (분수의 값, 우변)의 짝 여덟 가운데 공개 판이 다섯을 썼다.
      count: 3,
    }),
    "weighted-sum-of-powers": more<[number]>({
      domain: "마지막 지수 20~99",
      when: "네 항씩 묶은 합이 2-2i로 일정하다. 오답은 실제로 잘못 푼 값이다.",
      branch: "묶고 남는 항이 있음 / 네 항씩 모두 묶임",
      load: "지수 99 이하",
      each: () =>
        spread(
          span(20, 99).map((N) => [N] as [number]),
          "weighted-sum-of-powers",
        ),
      twin: (N) => String(N),
      patch: (item: HighCase, N: number) => {
        const v = partial(N);
        const [q, r] = [Math.floor(N / 4), mod(N)];
        const G = blocks(q);
        const rest = span(N - r + 1, N);
        const R = total(rest.map((k) => zmul(real(k), ip(k))));
        const list: Wrong[] = [
          ...(r
            ? ([
                [zt(G), "묶고 남은 항을 더하지 않았다."],
                [zt(R), "네 항씩 묶은 합을 모두 $0$으로 보았다."],
                [
                  zt(zadd(G, total(rest.map(ip)))),
                  "남은 항의 계수를 곱하지 않았다.",
                ],
              ] as Wrong[])
            : ([
                ["0", "계수가 달라도 네 항의 합이 $0$이라고 보았다."],
              ] as Wrong[])),
          [zt(zadd(flip(G), R)), "네 항의 합을 $2+2i$로 보았다."],
          [zt(zadd([-2 * q, 2 * q], R)), "네 항의 합을 $-2+2i$로 보았다."],
          [
            zt(zadd(blocks(q + 1), R)),
            "네 항씩 묶은 묶음의 수를 하나 더 세었다.",
          ],
          [
            zt(zadd(blocks(q - 1), R)),
            "네 항씩 묶은 묶음의 수를 하나 적게 세었다.",
          ],
          ...(r
            ? ([[zt(zsub(G, R)), "남은 항을 더하지 않고 뺐다."]] as Wrong[])
            : []),
        ];
        return { ...item, wrong: distinct(zt(v), list) };
      },
      count: 5,
    }),
    "largest-exponent-with-partial-sum": more<[number, number]>({
      domain: "합의 나머지 0~3, 범위 30~130",
      when: "범위의 수 자체가 답이 되지 않는다(발문의 수를 그대로 답으로 쓰지 않게).",
      branch: "합이 허수 / 실수",
      load: "범위 130 이하",
      each: () =>
        spread(
          grid([0, 1, 2, 3], span(30, 130)),
          "largest-exponent-with-partial-sum",
        ),
      test: (r, N) => mod(N) === r && "답이 범위의 수",
      twin: (r, N) => [r, mod(N)].join(","),
      // «연속한 네 거듭제곱의 합은 0»에 까닭을 붙인다(검토 — 주기를 쓰는 해설의 까닭).
      patch: (item: HighCase) =>
        retext(
          item,
          "연속한 네 거듭제곱의 합은 $0$이므로",
          "연속한 네 거듭제곱의 합은 $i^k+i^{k+1}+i^{k+2}+i^{k+3}=i^k(1+i-1-i)=0$이므로",
        ),
      count: 5,
    }),
    "root-in-denominator-powers": more<[Z, number, Z, number]>({
      domain: "두 수의 분자 k(±1±i)의 k는 1~3, 지수는 짝수 2~30",
      when: "제곱하면 분모의 근호가 없어지고 ±i가 된다.",
      branch: "두 수의 제곱이 같음 / 다름",
      load: "지수 30 이하",
      each: () =>
        spread(
          grid(
            [...DIAG(1), ...DIAG(2), ...DIAG(3)],
            [4, 6, 10, 12, 14, 18, 22, 26],
            [...DIAG(1), ...DIAG(2)],
            [2, 6, 8, 16, 20, 24, 30],
          ),
          "root-in-denominator-powers",
        ),
      test: (z, a, w, b) => {
        const val = (u: Z, k: number) => zpow([0, Math.sign(sq(u)[1])], k / 2);
        return size(zadd(val(z, a), val(w, b))) === 0 && "값이 0";
      },
      // 부호와 배수를 걷어 내면 두 지수만 남는다 — 지수의 짝이 같으면 같은 계산이다(검토 100 · 101과 공개 판 76).
      twin: (z, a, w, b) => {
        const one = (u: Z, k: number) => `${Math.sign(sq(u)[1])}:${mod(k / 2)}`;
        return [
          [one(z, a), one(w, b)].sort().join("|"),
          [a, b].sort((p, q) => p - q).join(","),
        ];
      },
      // 재검토 92: 뒤의 지수가 2이면 «제곱이 -i이므로 제곱은 (-i)^1=-i»로 같은 식을 되풀이했다.
      patch: (item: HighCase) =>
        retext(
          item,
          /\\right\)\^2=(\\dfrac\{[^{}]+\}\{\d+\}=-?i)\$이므로 \$\\left\(\\dfrac\{[^{}]+\}\{\\sqrt\{\d+\}\}\\right\)\^\{2\}=\(-?i\)\^\{1\}=-?i\$이다\./g,
          "\\right)^{2}=$1$이다.",
        ),
      count: 5,
    }),
    "conjugate-powers-sum-real": more<[Z, number]>({
      domain: "z는 ±1±i 또는 ±2±2i, 지수 3~13과 16",
      when: "z의 거듭제곱의 실수부분이 0이 아니다(값이 0이면 실수임을 보이는 일만 남는다).",
      branch: "지수가 홀수 / 짝수",
      load: "값의 절댓값 5000 이하",
      each: () =>
        spread(
          // 지수가 같은 문항을 하나로 줄이자 짝수 지수가 4 · 8뿐이라, 공개 판의 홀수 넷을 넘지 않게 16을 더한다.
          grid([...DIAG(1), ...DIAG(2)], [...span(3, 13), 16]),
          "conjugate-powers-sum-real",
        ),
      test: (z, k) => {
        const v = zpow(z, k);
        return (
          (v[0] === 0 && "값이 0") || (Math.abs(2 * v[0]) > 5000 && "값이 큼")
        );
      },
      // 지수가 같으면 z의 부호 · 켤레 · 배수만 다른 같은 계산이다(검토 107 · 108 · 110 — 셋 다 네제곱).
      twin: (_z, k) => String(k),
      // 발문이 «실수임을 보이고»를 요구하므로 그 까닭을 채점 줄에 넣는다(검토 106~110). 채점 줄의 수는 검산의
      // 중간값(z²과 z^k)의 줄 수와 같아야 하므로, 실수인 까닭은 z^k을 구하는 줄에 이어 쓴다.
      patch: (item: HighCase, _z: Z, k: number) => {
        const [conj, real2, square, power, last] = item.steps as [
          string,
          string,
          HighCase["steps"][number],
          readonly [string, string, string, string],
          string,
        ];
        const show = [
          `${power[0]} 처음에 본 것처럼 $\\overline{z^{${k}}}=(\\overline{z})^{${k}}$이므로 ${real2.replace(/^따라서 /, "")}`,
          `$z^{${k}}$은 바르게 구했으나 주어진 식이 실수인 까닭을 쓰지 않았다.`,
          // 지수가 3이면 네 개씩 묶을 수 없다(검토 106).
          // 재검토 98~100: 지수가 4의 배수이면 z^k과 그 켤레가 모두 실수라 «지워질 허수부분»이 없다.
          `${k < 4 ? "$z$를 차례로 세 번 곱해도 되고" : "네제곱이 실수임을 이용하여 네 개씩 묶어도 되고"}, $z^{${k}}$과 $(\\overline{z})^{${k}}$을 각각 계산하여 ${k % 4 === 0 ? "두 수가 모두 실수임" : "두 허수부분이 서로 지워짐"}을 보여도 된다.`,
          power[3],
        ] as const;
        const [head, tail] = last.split("이고, ");
        return {
          ...item,
          steps: [conj, square, show, `${head}이다.`, tail],
        };
      },
      // 공개 판이 홀수 지수를 넷 써서 짝수 지수(4 · 8 · 16) 셋만 늘린다.
      count: 3,
    }),
    "real-unknowns-with-powers": more<[number, Z, number, number, number]>({
      domain: "i의 지수 10~60, 밑은 ±1±i, 홀수 지수 3~9, 두 실수 ±1~5",
      when: "밑의 홀수 제곱은 실수부분과 허수부분이 모두 0이 아니어서 연립방정식의 해가 하나이다.",
      branch: "x의 계수가 허수 / 실수",
      load: "지수 9 이하",
      each: () =>
        spread(
          grid(
            [13, 18, 26, 31, 35, 40, 47, 54, 57],
            DIAG(1),
            [3, 5, 7, 9],
            nonzero(5),
            nonzero(5),
          ),
          "real-unknowns-with-powers",
        ),
      twin: (a, z, k) => [mod(a), zt(z), k].join(","),
      // 두 부분을 견주어 두 식을 세우는 일을 채점 줄에 넣고, «앞의 식 · 뒤의 식»을 식으로 밝힌다(검토 111~115).
      patch: (
        item: HighCase,
        a: number,
        z: Z,
        k: number,
        x: number,
        y: number,
      ) => {
        const [A, D] = [ip(a), zpow(z, k)];
        const R = zadd(zmul(real(x), A), zmul(real(y), D));
        const [X, Y] = [P.v("x"), P.v("y")];
        const [f, g] = [0, 1].map((j) => X.times(A[j]).plus(Y.times(D[j])));
        const [one, two] = [`$${f.tex}=${R[0]}$`, `$${g.tex}=${R[1]}$`];
        const [p0, sqLine, p2, setUp, solve, last] = item.steps as [
          HighCase["steps"][number],
          string,
          readonly [string, string, string, string],
          string,
          readonly [string, string, string, string],
          string,
        ];
        const solved = solve[0]
          .split("앞의 식")
          .join(one)
          .split("뒤의 식")
          .join(two);
        const merged = [
          `${setUp} ${solved}`,
          "실수부분과 허수부분을 견주어 두 식을 바르게 세웠으나 연립방정식을 끝까지 풀지 못했다.",
          solve[2],
          "실수부분의 식과 허수부분의 식을 서로 바꾸어 견주었다.",
        ] as const;
        // 밑의 세제곱은 제곱을 한 번 더 곱한 것이라 앞 줄의 제곱을 되풀이하지 않는다(검토 111).
        // 재검토 102 · 104: 지수가 세 제곱이면 «네제곱이 실수임»을 쓸 수 없어, 세제곱의 전개로 바꾼다.
        const cube =
          k === 3
            ? ([
                `따라서 $(${zt(z)})^{3}=${zp(sq(z))}(${zt(z)})=${zt(D)}$이다.`,
                p2[1],
                `$(${zt(z)})^3$을 세제곱의 곱셈 공식으로 전개하여 계산해도 된다.`,
                p2[3],
              ] as const)
            : p2;
        // 재검토 102 · 104: i의 지수가 홀수이면 -1의 거듭제곱만으로는 나타낼 수 없다.
        const first =
          a % 2 === 1 && typeof p0 !== "string"
            ? ([
                p0[0],
                p0[1],
                `$i^2=-1$을 써서 $i^{${a}}=(i^2)^{${(a - 1) / 2}}\\times i$처럼 $-1$의 거듭제곱과 $i$의 곱으로 고쳐도 된다.`,
                p0[3],
                ...(p0.length > 4 ? [p0[4]] : []),
              ] as unknown as typeof p0)
            : p0;
        return { ...item, steps: [first, sqLine, cube, merged, last] };
      },
      count: 5,
    }),

    /* ── 심화중 ── */
    "count-signed-real-powers": more<[Z, string, number, number]>({
      domain: "밑은 k(±1±i)(k는 1~3), 부호는 양 · 음, 범위 40~160",
      when: "네제곱이 음의 실수라 8을 간격으로 부호가 되풀이된다. 오답은 실제로 잘못 센 값이다.",
      branch: "양의 실수 / 음의 실수",
      load: "범위 160 이하",
      each: () =>
        spread(
          grid(
            [...DIAG(1), ...DIAG(2), ...DIAG(3)],
            ["양", "음"],
            [43, 50, 61, 66, 75, 84, 97, 108, 115, 126, 137, 150],
          ).map(
            ([z, s, N]) =>
              [z, s, N, seat([z, s, N])] as [Z, string, number, number],
          ),
          "count-signed-real-powers",
        ),
      // 조건에 맞는 n이 같으면(부호와 개수가 같으면) 밑과 범위만 다른 같은 계산이다(검토 117과 공개 판 93).
      twin: (_z, s, N) =>
        [s, withRest(N, s === "양" ? 0 : 4, 8).length].join(","),
      patch: (item: HighCase, z: Z, s: string, N: number, under: number) => {
        const v = withRest(N, s === "양" ? 0 : 4, 8).length;
        // 재검토 106~110: 몫 q가 0이면(n이 1, 2, 3) 지수가 0인 거듭제곱이 나왔다. 63~66처럼 작은 n을 먼저 밝히고 q를
        // 자연수로 둔다.
        const [w, w2, w3] = [zt(z), zt(sq(z)), zt(zpow(z, 3))];
        const four = zpow(z, 4)[0];
        item = reline(
          item,
          1,
          `$n=1$, $2$, $3$일 때의 값은 차례로 $${w}$, $${w2}$, $${w3}$으로 모두 허수이므로 실수가 아니다. 따라서 $n\\ge 4$이고, $n$을 $4$로 나눈 몫을 자연수 $q$라 하면 $(${w})^n$은 $0$이 아닌 실수 $(${four})^q$에 나머지만큼 $${w}$를 더 곱한 수이다. 나머지가 $1$, $2$, $3$일 때 더 곱하는 수는 위의 세 허수이므로 그 곱도 허수이고, $n$은 $4$의 배수이어야 한다.`,
        );
        const list: Wrong[] = [
          [v - 1, "조건에 맞는 처음의 수 하나를 빠뜨렸다."],
          [v + 1, "범위를 넘는 수까지 세었다."],
          [Math.floor(N / 4), "부호를 따지지 않고 $4$의 배수를 모두 세었다."],
          [Math.floor(N / 2), "짝수 제곱이면 모두 실수라고 보았다."],
          // 정답이 가운데에만 놓이지 않게 위 · 아래에 실제로 잘못 센 값을 더 둔다. 간격을 잘못 본 값은 조건에 맞는
          // 첫 수부터 센다(검토 118 · 120).
          [
            stride(N, s === "양" ? 8 : 4, 16),
            // 총괄 12-24: 72 ④처럼 셈을 시작한 지수를 적는다(값은 그대로).
            `$(${w})^n$이 처음으로 ${s}의 실수가 되는 지수 $${s === "양" ? 8 : 4}$에서 시작해 $16$씩 커질 때마다 ${s}의 실수가 된다고 보았다.`,
          ],
          [N - v, "조건에 맞지 않는 자연수의 개수를 세었다."],
          [
            withRest(N, s === "양" ? 4 : 0, 8).length,
            "양의 실수가 되는 조건과 음의 실수가 되는 조건을 서로 바꾸었다.",
          ],
          ...(s === "음"
            ? ([
                [
                  0,
                  "네제곱을 양수로 보아 음의 실수가 되는 경우가 없다고 했다.",
                ],
              ] as Wrong[])
            : []),
        ];
        return aim({ ...item, wrong: distinct(String(v), list) }, under);
      },
      count: 5,
    }),
    "sum-of-exponents-with-power-equation": more<[Z, number, number, number]>({
      domain:
        "밑은 k(±1±i)(k는 1~3), 우변의 i의 거듭제곱의 나머지 0~3, 범위 20~60(범위 바로 다음 수가 조건에 맞음)",
      when: "제곱이 순허수라 양변을 실수의 거듭제곱으로 나눌 수 있다. 오답은 실제로 잘못 더한 값이다.",
      branch: "제곱의 허수부분이 양수 / 음수",
      load: "범위 60 이하",
      each: () =>
        spread(
          grid(
            [...DIAG(1), ...DIAG(2), ...DIAG(3)],
            [0, 1, 2, 3],
            span(20, 60),
          ).map(
            ([z, t, N]) =>
              [z, t, N, seat([z, t, N])] as [Z, number, number, number],
          ),
          "sum-of-exponents-with-power-equation",
        ),
      // 범위를 하나 키워도 합이 같으면(다음 수가 조건에 안 맞으면) 범위가 답을 정하지 않는다 — 다음 수가 맞는 범위만.
      test: (z, t, N) => {
        const r = [1, 2, 3, 4].find(
          (k) => zt(zpow([0, Math.sign(sq(z)[1])], k)) === zt(ip(t)),
        )!;
        return (
          // 우변이 1이면 발문에 «×1»이 남고 해설이 «나머지는 4»라 쓴다(검토 122).
          (t === 0 && "우변의 거듭제곱이 1") ||
          (mod(N + 1) !== mod(r) && "범위를 키워도 합이 같음")
        );
      },
      // 조건에 맞는 n이 같으면 밑의 부호 · 배수와 범위만 다른 같은 계산이다(검토 123과 공개 판 99).
      // 재검토 112 · 114: 범위만 다른 같은 식(공개-99의 (2-2i)^{2n}=8^n×i, (3+3i)^{2n}=18^n×(-1) 둘)이 남았다. 총괄
      // 결정(식이 같고 범위나 상수, 부호만 다르면 같은 문항)대로, 제곱의 허수부분의 부호와 우변이 같으면 같은 문항으로
      // 본다. 공개 판이 여섯 가운데 다섯을 써서 남는 것은 하나다(우변을 1로 하면 발문에 «×1»이 남는다).
      twin: (z, t) => `${Math.sign(sq(z)[1])},${t}`,
      patch: (item: HighCase, z: Z, t: number, N: number, under: number) => {
        const c = sq(z)[1];
        const r = [1, 2, 3, 4].find(
          (k) => zt(zpow([0, Math.sign(c)], k)) === zt(ip(t)),
        )!;
        const sums = [1, 2, 3, 4].map((k) =>
          withRest(N, k).reduce((a, b) => a + b, 0),
        );
        const hit = withRest(N, r);
        const v = sums[r - 1];
        const list: Wrong[] = [
          ...[1, 2, 3, 4]
            .filter((k) => k !== r)
            .map((k): Wrong => [
              sums[k - 1],
              `$n$을 $4$로 나눈 나머지를 $${k % 4}$${k === 3 ? "으로" : "로"} 잘못 정했다.`,
            ]),
          [v - hit.at(-1)!, "조건에 맞는 가장 큰 수를 빠뜨렸다."],
          [v + hit.at(-1)! + 4, "범위를 넘는 수까지 더했다."],
          [v - hit[0], "조건에 맞는 처음의 수를 빠뜨렸다."],
          [v + hit[0], "처음의 수를 두 번 더했다."],
        ];
        return aim(
          retext(
            { ...item, wrong: distinct(String(v), list) },
            "이고 이 값이 되풀이된다.",
            "이다. 넷째 값이 $1$이므로 이 값이 되풀이된다.",
          ),
          under,
        );
      },
      count: 1,
    }),
    "length-from-weighted-sum": more<[number]>({
      domain: "항의 수 10~90",
      when: "네 경우의 식 가운데 두 부분의 부호가 맞는 것이 하나뿐이다.",
      branch: "항의 수를 나눈 나머지",
      load: "항의 수 90 이하",
      each: () =>
        spread(
          span(10, 90).map((N) => [N] as [number]),
          "length-from-weighted-sum",
        ),
      twin: (N) => String(N),
      count: 5,
    }),
    "every-other-exponent-weighted": more<[number]>({
      domain: "항의 수 10~90",
      when: "두 항씩 묶은 합이 i로 일정하다.",
      branch: "항의 수가 홀수 / 짝수",
      load: "항의 수 90 이하",
      each: () =>
        spread(
          span(10, 90).map((N) => [N] as [number]),
          "every-other-exponent-weighted",
        ),
      twin: (N) => String(N),
      count: 5,
    }),
    "exponent-pairs-by-remainder": more<[number, number]>({
      domain:
        "범위 9~30(4의 배수가 아님), 조건은 합이 0 또는 곱이 1, i, -1, -i",
      when: "범위가 4의 배수이면 «나머지마다 개수가 같다»는 오류가 정답과 같아지므로 쓰지 않는다.",
      branch: "두 거듭제곱의 합이 0 / 곱이 정해짐",
      load: "범위 30 이하",
      each: () =>
        spread(
          grid(span(9, 30), [-1, 0, 1, 2, 3]).filter(([N]) => N % 4 !== 0),
          "exponent-pairs-by-remainder",
        ),
      // 합이 0인 갈래는 범위의 나머지가 셋뿐이라, 범위의 수가 다른 것(나머지마다의 개수가 다르다)을 다른 조건으로 센다.
      twin: (N, e) => [N, e].join(","),
      // 풀이의 핵심인 나머지의 짝을 정하는 일을 채점 줄에 둔다(검토 136~140). 검산의 중간값이 «나머지마다의 개수 ·
      // 짝마다의 개수 · 합»의 차례라, 둘째 기준이 «짝을 정하고 짝마다 센다», 셋째 기준이 합이다.
      patch: (item: HighCase, _N: number, e: number) => {
        const [intro, counts, cond, pairs, each, sum] = item.steps as [
          string,
          HighCase["steps"][number],
          string,
          string,
          readonly [string, string, string, string],
          readonly [string, string, string, string],
        ];
        const pairLine = [
          `${pairs.replace(/이다\.$/, "이고,")} ${each[0]}`,
          "나머지의 짝은 바르게 정했으나 짝마다의 개수 가운데 일부를 잘못 구했다.",
          "$m$을 $4$로 나눈 나머지마다 알맞은 $n$의 나머지를 찾아 표로 정리해도 된다.",
          e < 0
            ? "$i^m=-i^n$에서 $m$과 $n$을 $4$로 나눈 나머지가 같다고 보았다."
            : e === 3
              ? "$4$의 배수인 지수가 들어가는 짝을 빠뜨렸다."
              : "나머지의 합이 $4$ 이상이 되는 짝을 빠뜨렸다.",
        ] as const;
        const total = [
          sum[0],
          "네 짝의 개수를 모두 더하려 했으나 덧셈을 틀렸다.",
          sum[2],
          sum[3],
        ] as const;
        return rest4({
          ...item,
          steps: [intro, counts, cond, pairLine, total],
        });
      },
      count: 5,
    }),
    "fourth-power-then-bound": more<[Z, number, number]>({
      domain: "밑은 ±1±i 또는 ±2±2i, 경계는 10~10000의 어림수",
      when: "답은 3 이상이다. 부호를 생각하지 않고 절댓값만 견준 오류(채점 기준)가 정답과 다른 값을 내는 경계만 쓴다.",
      branch: "양의 값의 조건 / 음의 값의 조건",
      load: "값의 절댓값 1,000,000 이하",
      each: () =>
        spread(
          grid(
            [...DIAG(1), ...DIAG(2)],
            [0, 1],
            [10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000],
          ).map(
            ([z, form, b]) =>
              [z, form, form === 0 ? b : -b] as [Z, number, number],
          ),
          "fourth-power-then-bound",
        ),
      test: (z, form, bound) => {
        const four = zpow(z, 4)[0];
        const good = (n: number) =>
          form === 0 ? four ** n > bound : four ** n < bound;
        const n = span(1, 20).find(good)!;
        const loose = span(1, 20).find(
          (k) => Math.abs(four) ** k > Math.abs(bound),
        )!;
        return (
          (n < 3 && "답이 작음") ||
          (Math.abs(four ** n) > 1_000_000 && "값이 큼") ||
          (loose === n && "절댓값만 견준 오류가 답과 같음")
        );
      },
      // 네제곱 · 조건 · 답이 같으면 밑의 부호 · 켤레와 경계만 다른 같은 판단이다(검토 144 · 145와 공개 판 118 · 119).
      twin: (z, form, bound) => {
        const four = zpow(z, 4)[0];
        const n = span(1, 20).find((k) =>
          form === 0 ? four ** k > bound : four ** k < bound,
        );
        return [four, form, n].join(",");
      },
      // 남는 열쇠는 (-4, 양, 4) · (-4, 음, 3) · (-4, 음, 7)뿐이다. 앞의 것은 답 4가 발문의 4n에 겹쳐 빠지고, 음의 값
      // 갈래는 공개 판이 둘을 써서 갈래의 상한(절반)까지 하나만 늘린다.
      count: 1,
    }),

    /* ── 심화상 ── */
    "zero-sum-blocks": more<[number, number]>({
      domain: "범위 12~40",
      when: "가능한 항의 수가 셋 이상이라 «가장 긴 경우를 빠뜨림» 같은 오답이 서로 다르다.",
      branch: "가장 긴 구간이 여럿 / 하나",
      load: "범위 40 이하",
      each: () =>
        spread(
          span(12, 40).map((N) => [N, seat([N])] as [number, number]),
          "zero-sum-blocks",
          // 재검토 133~137은 해설의 까닭만 고친다. 다른 유형을 줄이며 정답 자리를 맞추는 차례가 바뀌어 문항이 바뀌지
          // 않게, 그 다섯 범위를 앞에 둔다.
        ).sort(
          (u, v) =>
            Number([36, 32, 20, 40, 33].includes(v[0])) -
            Number([36, 32, 20, 40, 33].includes(u[0])),
        ),
      twin: (N) => String(N),
      patch: (item: HighCase, N: number, under: number) => {
        const lens = span(1, Math.floor(N / 4)).map((j) => 4 * j);
        const rows = lens.map((l) => N - l + 1);
        const v = rows.reduce((a, b) => a + b, 0);
        const list: Wrong[] = [
          [
            v - rows.length,
            "항의 수마다 시작하는 지수의 개수를 하나씩 적게 세었다.",
          ],
          [
            v + rows.length,
            "항의 수마다 시작하는 지수의 개수를 하나씩 많게 세었다.",
          ],
          [rows[0], "항의 수가 $4$인 경우만 세었다."],
          [v - rows.at(-1)!, "항의 수가 가장 많은 경우를 빠뜨렸다."],
          [v + rows.at(-1)!, "항의 수가 가장 많은 경우를 두 번 더했다."],
          [2 * v, "두 수의 차례를 바꾼 것도 세었다."],
        ];
        // 재검토 133~137: «연속한 네 항의 합은 0»에 까닭이 없었다.
        return aim(
          retext(
            { ...item, wrong: distinct(String(v), list) },
            "연속한 네 항의 합은 $0$이므로",
            "$1+i+i^2+i^3=1+i-1-i=0$이고, $i^4=1$이라 $i$의 거듭제곱의 값이 네 항마다 되풀이되므로 연속한 네 항의 합은 늘 $0$이다. 따라서",
          ),
          under,
        );
      },
      count: 5,
    }),
    "size-of-weighted-sum": more<[number, number]>({
      domain:
        "주어진 값은 8j²(j는 2~8) 또는 이웃한 두 자연수의 제곱의 합(작은 수 2~10)",
      when: "조건에 맞는 n이 100 이하에 있다. 오답은 실제로 잘못 푼 값이다.",
      branch: "주어진 값이 짝수 / 홀수",
      load: "n은 100 이하",
      each: () =>
        spread(
          [
            ...span(2, 8).map((j) => 8 * j * j),
            ...span(2, 10).map((a) => a * a + (a + 1) ** 2),
          ].map((V) => [V, seat([V])] as [number, number]),
          "size-of-weighted-sum",
        ),
      // 주어진 값이 홀수이면 맞는 n이 하나뿐이라 보기의 수를 n에 넣어 보면 답이 골라진다(검토 147 · 150). 맞는 n이
      // 둘인 짝수만 쓴다.
      test: (V) =>
        (V % 2 === 1 && "맞는 n이 하나") ||
        (!span(1, 100).some((n) => size(partial(n)) === V) && "맞는 n이 없음"),
      twin: (V) => String(V),
      patch: (item: HighCase, V: number, under: number) => {
        const hit = span(1, 100).filter((n) => size(partial(n)) === V);
        const v = hit.reduce((a, b) => a + b, 0);
        const evenV = V % 2 === 0;
        const a = evenV
          ? Math.round(Math.sqrt(V / 2))
          : span(1, 40).find((k) => k * k + (k + 1) ** 2 === V)!;
        const list: Wrong[] = evenV
          ? [
              [2 * a, "$n$이 $4$의 배수인 경우만 찾았다."],
              [2 * a - 1, "$n$을 $4$로 나눈 나머지가 $3$인 경우만 찾았다."],
              [4 * a, "두 경우의 $n$이 같다고 보고 더했다."],
              // 설명대로 다시 계산한 값이다(검토 146 · 148 · 149): 맞는 두 n은 2a와 2a-1이다.
              [
                4 * a + 1,
                "나머지가 $3$인 경우를 $n=4(k+1)-1$ 대신 $n=4(k+1)+1$로 구했다.",
              ],
              [4 * a - 3, "나머지가 $3$인 경우를 $n=4k+1$로 구했다."],
              [
                4 * a - 5,
                "나머지가 $3$인 경우를 $n=4k+3$의 $k$ 대신 $k-1$로 구했다.",
              ],
              // 정답보다 큰 실제 잘못이 둘뿐이면 정답이 두 자리에만 놓인다.
              [
                4 * a + 3,
                "넷째 경우의 $8(k+1)^2$을 $8k^2$으로 보고 $k$를 구했다.",
              ],
            ]
          : [
              [
                a % 2 ? 2 * a + 1 : 2 * a,
                "두 부분의 크기의 차례를 바꾸어 다른 경우로 보았다.",
              ],
              [a, "제곱한 수를 항의 수로 보았다."],
              [4 * a + 1, "두 경우가 모두 조건에 맞는다고 보고 더했다."],
              [
                a % 2 ? 2 * a - 2 : 2 * a - 1,
                "$k$에서 $n$을 구할 때 나머지를 하나 적게 더했다.",
              ],
              [
                a % 2 ? 2 * a + 2 : 2 * a + 3,
                "$k$에서 $n$을 구할 때 나머지를 하나 많게 더했다.",
              ],
              [V, "주어진 $z\\overline{z}$의 값을 그대로 $n$으로 보았다."],
            ];
        // 재검토 132: 네 항의 합을 mi-(m+1)-(m+2)i+(m+3)으로 쓰는 까닭(i⁴=1)이 없었다.
        return aim(
          retext(
            { ...item, wrong: distinct(String(v), list) },
            "시작하는 네 항의 합은 $mi-(m+1)-(m+2)i+(m+3)",
            "시작하는 네 항의 합은 $i^4=1$이므로 $i^m=i$, $i^{m+1}=-1$, $i^{m+2}=-i$, $i^{m+3}=1$이어서 $mi-(m+1)-(m+2)i+(m+3)",
          ),
          under,
        );
      },
      // 짝수 갈래만 남고, 공개 판이 그 갈래를 둘 써서 갈래의 상한(절반)까지 하나만 늘린다.
      count: 1,
    }),
    "decimal-digits-as-exponents": more<[number, number, number]>({
      domain:
        "분모 7, 11, 13, 27, 37의 기약분수(순환마디에 0이 없고 숫자가 둘 이상), 자릿수 20~80",
      when: "순수순환소수이고 순환마디의 숫자에 0이 없다.",
      branch: "순환마디의 숫자의 개수",
      load: "자릿수 80 이하",
      each: () =>
        spread(
          grid(
            [7, 11, 13, 27, 37],
            span(1, 36),
            [23, 29, 34, 40, 45, 52, 58, 63, 71, 77],
          )
            .filter(([q, p]) => p < q && gcd(p, q) === 1)
            .map(([q, p, N]) => [p, q, N] as [number, number, number]),
          "decimal-digits-as-exponents",
        ),
      test: (p, q, N) => {
        const cyc: number[] = [];
        for (let r = p; ;) {
          cyc.push(Math.floor((r * 10) / q));
          r = (r * 10) % q;
          if (r === p) break;
        }
        return (
          (cyc.includes(0) && "숫자 0") ||
          (cyc.length < 2 && "순환마디가 한 자리") ||
          // 분자나 분모를 하나 키워도 합이 같으면(예: 5/11과 6/11은 순환마디의 숫자가 자리만 바꾼다) 쓰지 않는다.
          ([digitSum(p + 1, q, N), digitSum(p, q + 1, N)].includes(
            digitSum(p, q, N),
          ) &&
            "분자나 분모를 바꾸어도 합이 같음")
        );
      },
      twin: (p, q, N) => {
        let L = 0;
        for (let r = p; ;) {
          L++;
          r = (r * 10) % q;
          if (r === p) break;
        }
        return [p, q, N % L].join(",");
      },
      count: 5,
    }),
    "triangular-exponents": more<[number]>({
      domain: "마지막 항의 차례 10~90",
      when: "값은 차례를 8로 나눈 나머지로 정해진다.",
      branch: "합이 허수 / 실수",
      load: "차례 90 이하",
      each: () =>
        spread(
          span(10, 90).map((N) => [N] as [number]),
          "triangular-exponents",
        ),
      // 나머지가 0이면 해설에 «+0»이 남는다. 값은 8로 나눈 나머지로만 정해져 공개한 다섯이 열쇠를 거의 다 썼고,
      // 고르는 도구가 하나도 못 골랐다(0/1) — 늘리지 않는다(보고서에 적는다).
      test: (N) => N % 8 === 0 && "나머지가 0",
      twin: (N) => String(mod(N, 8)),
      count: 0,
    }),
    "two-exponents-from-given-product": more<[number, number]>({
      domain: "두 지수의 합의 절반 3~9, 우변의 i의 거듭제곱의 나머지 0~3",
      when: "조건에 맞는 순서쌍이 하나 이상이다.",
      branch: "주어진 곱이 순허수 / 실수",
      load: "우변의 계수 512 이하",
      each: () =>
        spread(
          grid(span(3, 9), [0, 1, 2, 3]),
          "two-exponents-from-given-product",
        ),
      // 우변이 서로 켤레이면 답의 m, n을 맞바꾼 것이다(검토 164와 공개 판 142).
      twin: (s, t) => [s, Math.min(t, mod(4 - t))].join(","),
      // 재검토 143~147: «0 이상의 정수 d»로 두어 d=0일 때 지수가 0인 거듭제곱이 나왔다. m=n이면 좌변이 2^s라 우변과
      // 같지 않음을 먼저 밝히고 d를 자연수로 둔다. 우변이 양의 실수(나머지 0)이면 m=n이 답이 되어 이 글이 맞지 않으므로
      // 쓰지 않는다.
      test: (_s, t) => t === 0 && "m=n이 답",
      // 재검토(12-24 셋째) 139~143: m=n을 해설에서 따로 뺐으나 기준 2가 그 판단을 보지 않았다. m=n을 밝히는 문장을
      // 기준 2의 만점으로 옮기고, 빠뜨린 답안의 부분 점수와 대안에도 적는다(기준의 수 · 배점 합은 그대로).
      patch: (item: HighCase, s: number) => {
        const moved = retext(
          item,
          "$m$이 $n$ 이상이면 $0$ 이상의 정수 $d$에 대하여 $m-n=2d$라 할 수 있고,",
          "$m$이 $n$보다 크면 자연수 $d$에 대하여 $m-n=2d$라 할 수 있고,",
        );
        const full = (moved.steps[3] as readonly string[])[0];
        return remark(
          remark(
            remark(
              moved,
              3,
              0,
              `$m=n$이면 좌변은 $\\{(1+i)(1-i)\\}^{${s}}=2^{${s}}$이라 우변과 같지 않으므로 $m\\neq n$이다. ${full}`,
            ),
            3,
            1,
            "$i^d$의 값과 $d$의 범위는 바르게 정했으나 $m=n$인 경우가 우변과 같지 않음을 밝히지 않았다.",
          ),
          3,
          2,
          "$m=n$인 경우가 맞지 않음을 밝힌 뒤 $d$에 $1$부터 차례로 수를 넣어 확인해도 된다.",
        );
      },
      count: 5,
    }),
    "weighted-sum-of-power-sums": more<[number, number]>({
      domain: "항의 수 4~28(4의 배수), 바깥 합의 끝 20~70",
      when: "안쪽 합의 항의 수가 4의 배수라 4의 배수가 아닌 n에서 0이 된다.",
      branch: "4의 배수의 개수가 홀수 / 짝수",
      load: "끝 70 이하",
      each: () =>
        spread(
          grid([4, 8, 12, 16, 20, 24, 28], span(20, 70)),
          "weighted-sum-of-power-sums",
        ),
      twin: (M, N) => [M, Math.floor(N / 4)].join(","),
      // «x=-1인 경우를 살피지 않았다»는 그대로 해도 f(n)=0이 맞는다(검토 166~170).
      patch: (item: HighCase) =>
        remark(
          item,
          2,
          3,
          "$n$이 $4$의 배수가 아닐 때도 항이 모두 $1$이라고 보았다.",
        ),
      count: 5,
    }),
  },
  extra: x204Extra,
};
