/**
 * HC10203 켤레복소수의 성질 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c03.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x03extra.ts`에 둔다.
 *
 * HC10202 검토(총괄 2026-12-24)에서 정한 것을 처음부터 따른다.
 * - 판단이 같은 묶음(상수만 다른 것)은 늘린 문항만 세어 다섯까지다. 갈래가 둘이면 공개 다섯과 합쳐 갈래마다 절반까지다.
 * - `twin`은 답에 쓰이는 값만으로 적고, 실수배 · 부호 · 켤레 · 두 수의 맞바꿈으로 같아지는 것을 같은 열쇠로 본다. 공개한
 *   조건도 같은 열쇠로 막힌다(`pickMore`가 공개한 조건의 열쇠를 먼저 넣는다). 답에 쓰이지 않는 수(범위, 묻는 값만 다른 것)는
 *   열쇠에 넣지 않는다.
 * - 객관식 오답은 공개한 판의 이웃한 수(`near`, `nearz`)를 걷고 설명이 있는 오답만 쓴다. 정답 자리는 `keepAmong`이 돌린다.
 * - 서술형의 부분 점수는 «덜 한 상태»로 적는다(만점의 일부를 해 두고 끝내지 못한 것). 공개한 판의 부분 점수 가운데 만점과
 *   같은 일을 적은 것(«바르게 구했다»)을 확장 판에서만 고친다.
 * - `sgn`은 1을 «+1»로 쓴다. 문자 앞의 계수로 `sgn`이나 그대로 찍히는 칸(«@z», «@(z+z̄)», «(z@w)»)에는 절댓값 1을
 *   두지 않는다.
 *
 * 늘리지 않은 공개 유형:
 * - judge-conjugate-claims: 조건이 «보기 묶음의 번호»뿐이고 공개한 다섯이 묶음 다섯을 모두 썼다.
 * - count-integer-parts-by-completing: 답(격자점의 개수)이 M 130 이하에서 4, 8, 12, 16뿐이고 오답이 답만으로 정해져,
 *   어떤 조건을 골라도 보기와 정답이 공개한 문항 가운데 하나와 같다.
 * - coprime-parts-with-whole-quotient: 공개한 다섯 가운데 넷이 «순서쌍이 여럿임» 갈래이고, «하나뿐임» 갈래는 답이
 *   늘 (1, 1)이라 새 조건도 같은 문항이다.
 */
import { reline, remark, rewrong } from "../../more";
import {
  more,
  type HighCase,
  type HighExpansion,
  type Wrong,
} from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { c03 } from "./c03";
import { flip, size, zadd, zmul, zsub, zt, type Z } from "./kit";
import {
  baseOf,
  eul,
  firstFour,
  gcd,
  least,
  same,
  seatsFor,
  spreadOut,
  together,
} from "./xkit";
import { x03Extra } from "./x03extra";

const base = baseOf(c03.specs);
const BZ = "\\overline{z}";
const neg = (z: Z): Z => [-z[0], -z[1]];
const real = (v: number): Z => [v, 0];
/** 두 부분이 모두 0이 아닌 복소수(두 부분의 절댓값 r 이하) */
const zn = (r: number) => grid(nonzero(r), nonzero(r)) as unknown as Z[];
/** 0이 아닌 복소수(두 부분의 절댓값 r 이하) */
const zs = (r: number) =>
  (grid(span(-r, r), span(-r, r)) as unknown as Z[]).filter(([a, b]) => a || b);
const num = (t: string) => Number(String(t).replace(/\$/g, ""));
/** 실수배(부호 포함)를 걷어 낸 꼴 */
function shape([a, b]: Z): string {
  const g = gcd(Math.abs(a), Math.abs(b)) || 1;
  const s = (a || b) < 0 ? -1 : 1;
  return `${(s * a) / g},${(s * b) / g}`;
}
/** 실수배와 켤레를 걷어 낸 꼴 */
const way = (z: Z) => least(shape(z), shape(flip(z)));
/** 두 부분의 절댓값(켤레 · 부호 · 두 부분의 부호를 걷음) */
const absKey = ([a, b]: Z) => `${Math.abs(a)}|${Math.abs(b)}`;
/**
 * 설명이 있는 오답만. 공개한 판은 오답 끝을 이웃한 수(`near`, `nearz`)로 채우고, 그것들은 한 설명을 셋 이상
 * 되풀이한다(«두 부분을 더할 때 계산을 잘못했다» 일곱 번).
 */
const own = (w: readonly Wrong[]): Wrong[] =>
  w.filter(([, why]) => w.filter((x) => x[1] === why).length < 3);
/** 설명이 있는 오답 앞 n개만 남기고 정답 자리를 돌린다. */
const keepOwn =
  (n: number) =>
  (item: HighCase, ...args: unknown[]) =>
    spreadOut({ ...item, wrong: own(item.wrong ?? []).slice(0, n) }, args);
/**
 * 설명이 있는 오답 앞 n개(`more`의 오답과 고친 오답을 넣은 뒤)가 서로 다르고 정답과도 달라 보기 넷이 서는지,
 * 정답이 수이면 그것을 놓을 자리가 있는지
 */
function seatable(
  k: string,
  n: number,
  args: readonly unknown[],
  fix: (it: HighCase) => HighCase = (it) => it,
): boolean {
  const it = fix(base(k, ...args));
  const wrong = own(it.wrong ?? []).slice(0, n);
  if (firstFour({ ...it, wrong }).length < 4) return false;
  const a = num(it.answer);
  return !Number.isFinite(a) || seatsFor(a, wrong).length > 0;
}
/** 켤레복소수 대신 -z를 넣은 오답(combination-with-conjugate) */
const minusZ = (z: Z, u: number, v: number): Wrong[] => [
  [
    zt(zadd(zmul(real(u), z), zmul(real(v), neg(z)))),
    "켤레복소수를 쓸 때 실수부분의 부호까지 바꾸었다.",
  ],
];
/** sum-and-product-of-conjugates에서 한 가지를 빠뜨린 잘못 둘(답은 a²+b²+2av) */
const forgot = ([a, b]: Z, v: number): Wrong[] => [
  // 곱하는 수가 음수이면 «빠뜨렸다»를 부호까지 남긴 것으로 읽을 수 있다(검토 — 45-6=39로 계산함). 부호까지 버린 것을 적는다.
  [
    a * a + b * b + 2 * a,
    `$${v}$${eul(Math.abs(v))} 곱하지 않고 두 수의 합을 그대로 더했다.`,
  ],
  [2 * a * v, "두 수의 곱을 더하지 않았다."],
];
/** pure-mixed-product-splits-sum에서 정답 k²u+v보다 큰 잘못 둘(u=zz̄, v=ww̄) */
function mixedOver(s: Z, D: number, k: number): Wrong[] {
  const [u, v] = [(size(s) + D) / 2, (size(s) - D) / 2];
  return [
    [k * k * (u + v), "두 수의 곱에 모두 계수의 제곱을 곱했다."],
    [k * k * u + k * v, "뒤의 수의 곱에도 앞의 계수를 한 번 곱했다."],
  ];
}
/**
 * extreme-product-of-difference에서 두 부분의 절댓값을 쌍으로 묶지 않고 따로 가장 크게 잡은 값. 최댓값을 물으면
 * 정답보다 크고 최솟값을 물으면 정답보다 작다(공개한 판의 오답은 모두 그 반대쪽이다).
 */
function apart(form: number, N: number, w: Z): Wrong[] {
  const [c, d] = w.map(Math.abs);
  let M = 0;
  for (let a = 0; a * a <= N; a++) {
    const b = Math.round(Math.sqrt(N - a * a));
    if (b * b === N - a * a) M = Math.max(M, a, b);
  }
  const way = form ? 1 : -1;
  return [
    [
      N + size(w) - 2 * way * (c + d) * M,
      "두 부분의 절댓값을 쌍으로 묶지 않고 저마다 가장 크게 잡았다.",
    ],
  ];
}
/** reciprocal-sum-with-equal-products의 넷째 오답: 켤레복소수 대신 -s를 넣었다 */
const sign = (item: HighCase, s: Z, k: number): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).map((w): Wrong =>
    w[1] === "두 분수에 곱해진 수를 잘못 구했다."
      ? [
          zt(zmul(real(k), neg(s))),
          "켤레복소수를 쓸 때 실수부분의 부호까지 바꾸었다.",
        ]
      : w,
  ),
});
/** 공개한 부분 점수(«…을 바르게 구했다»)를 덜 한 상태로 바꾼다. 채점 줄 번호와 글의 짝. */
const partials =
  (lines: readonly (readonly [number, string])[]) => (item: HighCase) =>
    lines.reduce((it, [at, text]) => remark(it, at, 1, text), item);

export const x03: HighExpansion = {
  lesson: "HC10203",
  more: {
    /* ── 기본 ── */
    "combination-with-conjugate": more<[Z, number, number]>({
      domain: "z의 두 부분은 ±1~5, 두 계수는 ±2~4",
      when: "두 계수의 절댓값이 2 이상이다(«1z»를 쓰지 않는다). 오답 넷이 서로 다르다.",
      branch: "켤레복소수의 배수를 더함 / 켤레복소수의 배수를 뺌",
      load: "두 부분의 절댓값 5 이하",
      each: () =>
        spread(
          grid(
            zn(5),
            [...nonzero(4)].filter((v) => Math.abs(v) > 1),
            [...nonzero(4)].filter((v) => Math.abs(v) > 1),
          ),
          "combination-with-conjugate",
        ) as [Z, number, number][],
      test(z, u, v) {
        if (u + v === 0 || u === v) return "합이 순허수이거나 실수배";
        return (
          !seatable("combination-with-conjugate", 4, [z, u, v], (it) => ({
            ...it,
            wrong: [...(it.wrong ?? []), ...minusZ(z, u, v)],
          })) && "보기가 서지 않음"
        );
      },
      // 공개한 판의 오답은 셋이다. 켤레복소수의 실수부분의 부호까지 바꾼 잘못을 더한다.
      wrong: (z, u, v) => minusZ(z, u, v),
      count: 5,
      patch: keepOwn(4),
      // z를 켤레로 · 실수배로 바꾸면 답도 그렇게 바뀔 뿐이다. 두 계수를 함께 실수배해도 같다.
      twin: (z, u, v) => {
        const g = gcd(u, v) * Math.sign(u);
        return `${way(z)}|${u / g},${v / g}`;
      },
    }),
    "sum-and-product-of-conjugates": more<[Z, number]>({
      domain: "z의 두 부분은 ±1~6, 합에 곱하는 수는 ±2~5",
      when: "곱하는 수의 절댓값이 2 이상이다(«+1(z+z̄)»). 오답 넷이 서로 다르고 정답을 놓을 자리가 있다.",
      branch: "두 수의 합이 양수 / 두 수의 합이 음수",
      load: "두 부분의 절댓값 6 이하",
      each: () =>
        spread(
          grid(
            zn(6),
            [...nonzero(5)].filter((v) => Math.abs(v) > 1),
          ),
          "sum-and-product-of-conjugates",
        ) as [Z, number][],
      test: (z, v) =>
        !seatable("sum-and-product-of-conjugates", 6, [z, v], (it) => ({
          ...it,
          wrong: [...(it.wrong ?? []), ...forgot(z, v)],
        })) && "보기가 서지 않음",
      // 공개한 판의 설명이 있는 오답은 넷뿐이라 정답 번호가 값의 크기로 정해진다. 실제 잘못 둘을 더해 번호를 고를 수 있게 한다.
      wrong: (z, v) => forgot(z, v),
      count: 5,
      patch: keepOwn(6),
      // 답은 a²+b²+2av이다. z를 켤레로 바꾸거나 z와 곱하는 수의 부호를 함께 바꾸어도 같다.
      // z와 곱하는 수를 함께 k배한 것(답이 k²배)도 같다(검토 공통 결정).
      twin: ([a, b], v) => {
        // 실수배를 나눈 열쇠는 나누기 전의 열쇠가 같으면 같으므로 이것 하나로 둔다.
        const g = [a, b, v].reduce((t, x) => gcd(t, Math.abs(x)), 0) || 1;
        return `${Math.abs(a) / g}|${Math.abs(b) / g}|${(a * v) / (g * g)}`;
      },
    }),
    "conjugate-of-quotient": more<[Z, Z]>({
      domain:
        "몫의 두 부분은 ±1~4, 분모는 두 부분의 절댓값 3 이하(허수부분은 0이 아님)",
      when: "분자의 두 부분이 모두 0이 아니다(분자가 실수나 순허수이면 HC10202의 나눗셈과 같다).",
      branch: "분모에 두 부분이 모두 있음 / 분모가 순허수",
      load: "분자의 두 부분의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            zn(4),
            // 분모가 ±i이면 공개한 풀이의 나눗셈 줄이 «1i^2»로 찍힌다.
            zs(3).filter(([c, d]) => d && (c || Math.abs(d) > 1)),
          ),
          "conjugate-of-quotient",
        ) as [Z, Z][],
      test(q, w) {
        const top = zmul(q, w);
        if (!top[0] || !top[1]) return "분자가 실수이거나 순허수";
        return Math.max(...top.map(Math.abs)) > 20 && "분자가 큼";
      },
      count: 5,
      // 분자와 분모를 저마다 실수배하거나 모두 켤레로 바꾸어도 답은 실수배 · 켤레로 바뀔 뿐이다.
      // 분자나 분모에 ±1, ±i를 곱한 것, 두 부분을 맞바꾼 것도 같다(검토 공통 결정 — 공개 11 · 17).
      twin: (q, w) => {
        const t = zmul(q, w);
        return [
          least(
            `${shape(t)}/${shape(w)}`,
            `${shape(flip(t))}/${shape(flip(w))}`,
          ),
          same([t, w]),
        ];
      },
    }),
    "number-from-sum-and-difference": more<[Z]>({
      domain: "z의 두 부분은 ±1~9",
      when: "두 부분이 모두 0이 아니다.",
      branch: "허수부분이 양수 / 허수부분이 음수",
      load: "두 부분의 절댓값 9 이하",
      each: () =>
        spread(
          zn(9).map((z) => [z] as [Z]),
          "number-from-sum-and-difference",
        ),
      count: 5,
      // 답을 실수배하거나 켤레로 바꾼 것은 같은 문항이다. 두 부분을 맞바꾼 것도 같다(검토 공통 결정 — 공개 18 · 20, 20 · 24).
      twin: (z) => [way(z), same([z])],
    }),
    "real-sum-real-product-shown": more<[Z]>({
      domain: "z의 두 부분은 ±1~7",
      when: "두 부분이 모두 0이 아니다.",
      branch: "허수부분이 양수 / 허수부분이 음수",
      load: "두 부분의 절댓값 7 이하",
      each: () =>
        spread(
          zn(7).map((z) => [z] as [Z]),
          "real-sum-real-product-shown",
        ),
      count: 5,
      // 켤레 · 부호만 다른 것은 같은 계산이다. 실수배, 두 부분의 맞바꿈도 같다(검토 공통 결정 — 공개 28 · 38, 41 · 42).
      twin: (z) => [absKey(z), same([z])],
      // 발문이 묻는 «실수인지 순허수인지»의 판단을 기준 4의 만점에 넣는다(검토 38 ~ 42). 답의 글은 공개한 검산이 정하므로
      // 바꾸지 않는다. 마지막 줄은 판단의 까닭을 모아 적는다.
      patch: (item) => {
        const it = partials([
          [
            0,
            "켤레복소수는 허수부분의 부호만 바꾼 수라고 썼으나 $\\overline{z}$의 값을 쓰지 않았다.",
          ],
          [1, "합을 계산했으나 그 값이 실수인 까닭을 쓰지 않았다."],
          [2, "곱은 구했으나 그 값이 실수인 까닭을 쓰지 않았다."],
          [3, "차를 계산했으나 그 값이 순허수인 까닭을 쓰지 않았다."],
        ])(item);
        const last = it.steps[4] as string;
        const four = it.steps[3] as readonly string[];
        return reline(
          remark(it, 3, 0, `${four[0]} ${last}`),
          4,
          "켤레복소수와 더하거나 곱하면 허수부분이 지워지고, 빼면 실수부분이 지워진다.",
        );
      },
    }),
    "conjugate-of-sum-and-product": more<[Z, Z]>({
      domain: "두 수의 두 부분은 절댓값 5 이하(두 수 모두 허수)",
      when: "두 수가 모두 허수이고 곱의 두 부분이 0이 아니다.",
      branch: "합이 허수 / 합이 실수",
      load: "두 부분의 절댓값 5 이하",
      each: () =>
        spread(
          grid(
            zs(5).filter(([, b]) => b),
            zs(5).filter(([, b]) => b),
          ),
          "conjugate-of-sum-and-product",
        ) as [Z, Z][],
      test(z, w) {
        const m = zmul(z, w);
        return (!m[0] || !m[1]) && "곱이 실수이거나 순허수";
      },
      count: 5,
      // 두 수의 맞바꿈, 모두 켤레, 모두 부호를 바꾼 것은 같은 계산이다. 두 수에 함께 실수배 · i배를 건 것도 같다(검토 공통
      // 결정).
      twin: (z, w) => [
        least(
          ...[
            [z, w],
            [flip(z), flip(w)],
            [neg(z), neg(w)],
            [neg(flip(z)), neg(flip(w))],
          ].flatMap(([a, b]) => [`${zt(a)}|${zt(b)}`, `${zt(b)}|${zt(a)}`]),
        ),
        least(together([z, w]), together([w, z])),
      ],
      // 발문이 «같음을 … 보이시오»를 요구하므로 두 값이 같다는 결론을 기준 2, 4의 만점에 넣는다. 합이 실수이면 «합의
      // 허수부분의 부호를 바꾸지 않았다»대로 해도 값이 같으므로 값이 달라지는 잘못으로 바꾼다(검토 33 · 34 · 36).
      patch(item, z, w) {
        let it = partials([
          [1, "두 수의 합을 구했으나 그 켤레복소수를 쓰지 않았다."],
          [2, "한 수의 켤레복소수만 바르게 쓰고 합을 끝내지 못했다."],
          [3, "두 수의 곱을 전개했으나 그 켤레복소수를 쓰지 않았다."],
          [
            4,
            "두 켤레복소수의 곱을 전개했으나 $i^2=-1$을 넣어 정리하지 못했다.",
          ],
        ])(item);
        const add = (at: number, end: string) =>
          (it = remark(
            it,
            at,
            0,
            `${(it.steps[at] as readonly string[])[0]} ${end}`,
          ));
        add(2, "따라서 $\\overline{z+w}=\\overline{z}+\\overline{w}$이다.");
        add(
          4,
          "따라서 $\\overline{zw}=\\overline{z}\\times \\overline{w}$이다.",
        );
        if (!zadd(z, w)[1])
          it = remark(it, 1, 3, "두 수를 더할 때 허수부분끼리 빼었다.");
        return it;
      },
    }),

    /* ── 응용 ── */
    "linear-equation-with-conjugate": more<[Z, number, Z]>({
      domain:
        "z의 계수의 두 부분은 ±1~3, z̄의 계수는 ±2~4, 답 z의 두 부분은 ±1~5",
      when: "z̄의 계수의 절댓값이 2 이상이다. 두 부분의 식이 하나로 정해진다. 오답 넷이 서로 다르다.",
      branch: "한 등식에 문자가 하나뿐임 / 두 등식에서 문자를 없앰",
      load: "우변의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            zn(3),
            [...nonzero(4)].filter((v) => Math.abs(v) > 1),
            zn(5),
          ),
          "linear-equation-with-conjugate",
        ) as [Z, number, Z][],
      test(p, q, z) {
        // (p0+q)(p0-q)+p1² 이 0이면 하나로 정해지지 않는다.
        if ((p[0] + q) * (p[0] - q) + p[1] * p[1] === 0)
          return "하나로 정해지지 않음";
        const r = zadd(zmul(p, z), zmul(real(q), flip(z)));
        if (Math.max(...r.map(Math.abs)) > 30) return "우변이 큼";
        if (z[0] + z[1] === 0) return "답이 0";
        return (
          !seatable("linear-equation-with-conjugate", 4, [p, q, z]) &&
          "보기가 서지 않음"
        );
      },
      // 설명이 있는 오답이 넷뿐이라 정답 번호가 값의 크기로 정해진다. 공개 문항과 합쳐 한 번호가 삼분의 일을 넘지 않는
      // 조건은 셋까지다.
      count: 3,
      // 값 -(x+y)는 우변을 좌변으로 옮기며 부호를 그대로 둔 것(z 대신 -z가 나옴)이다. 어느 이항인지 적는다(검토 43 ~ 45).
      patch: (item, ...a) =>
        keepOwn(4)(
          rewrong(
            item,
            "이항할 때 부호를 바꾸지 않았다.",
            "우변의 수를 좌변으로 옮기면서 부호를 바꾸지 않았다.",
          ),
          ...a,
        ),
      // 답 z를 실수배한 것, 등식 전체에 -1을 곱한 것은 같은 문항이다.
      twin: (p, q, z) =>
        least(`${zt(p)}|${q}|${shape(z)}`, `${zt(neg(p))}|${-q}|${shape(z)}`),
    }),
    "shifted-product-from-conjugates": more<[Z, Z, number]>({
      domain: "두 수의 두 부분은 ±1~4, 더하는 수는 ±1~3",
      when: "합과 곱의 허수부분이 0이 아니고 답의 허수부분도 0이 아니다(켤레로 바꾸지 않은 오답이 정답과 다르다).",
      branch: "두 수에 양수를 더함 / 두 수에서 양수를 뺌",
      load: "합과 곱의 두 부분의 절댓값 25 이하",
      each: () =>
        spread(
          grid(zn(4), zn(4), nonzero(3)),
          "shifted-product-from-conjugates",
        ) as [Z, Z, number][],
      test(z, w, c) {
        const [s, m] = [zadd(z, w), zmul(z, w)];
        if (!s[1] || !m[1]) return "합이나 곱이 실수";
        if (Math.max(...[...s, ...m].map(Math.abs)) > 25) return "값이 큼";
        return (
          !seatable("shifted-product-from-conjugates", 4, [z, w, c]) &&
          "보기가 서지 않음"
        );
      },
      count: 5,
      // 빼는 갈래의 오답 설명은 «뺀 수»로 적는다(검토 — 빼는 갈래의 ⑤).
      patch: (item, z, w, c) =>
        keepOwn(4)(
          c < 0
            ? rewrong(
                item,
                "더한 수의 제곱을 빠뜨렸다.",
                "뺀 수의 제곱을 빠뜨렸다.",
              )
            : item,
          z,
          w,
          c,
        ),
      // 답에 쓰이는 것은 합과 곱, 더하는 수뿐이다. 모두 켤레로 바꾸면 답도 켤레가 된다. 합과 곱이 같으면 더하는 수만
      // 다른 같은 문항이다(검토 공통 결정 — 평행이동, 합 -5+2i · 곱 9-7i 둘).
      twin: (z, w) => {
        const [s, m] = [zadd(z, w), zmul(z, w)];
        return least(`${zt(s)}|${zt(m)}`, `${zt(flip(s))}|${zt(flip(m))}`);
      },
    }),
    "number-from-real-sum-and-product": more<[number, number, number]>({
      domain: "실수부분 a는 ±1~7, 허수부분의 절댓값 h는 1~7",
      when: "곱이 70 이하이다.",
      branch: "양수인 허수부분을 고름 / 음수인 허수부분을 고름",
      load: "곱 70 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(7), span(1, 7)),
          "number-from-real-sum-and-product",
        ) as [number, number, number][],
      test: (_f, a, h) => a * a + h * h > 70 && "곱이 큼",
      count: 5,
      // 허수부분의 부호를 고르는 조건이나 실수부분의 부호만 다른 것은 같은 문항이다. 실수배, 두 부분의 맞바꿈도 같다(검토
      // 공통 결정 — 공개 50 · 60).
      twin: (_f, a, h) => [`${Math.abs(a)}|${h}`, same([[a, h]])],
    }),
    "group-four-conjugate-terms": more<[number, Z, Z]>({
      domain: "두 수의 두 부분은 ±1~7",
      when: "묶은 수의 두 부분이 모두 0이 아니고 두 수가 실수배가 아니다.",
      branch: "두 수의 합으로 묶음 / 두 수의 차로 묶음",
      load: "묶은 수의 두 부분의 절댓값 12 이하",
      each: () =>
        spread(grid([0, 1], zn(7), zn(7)), "group-four-conjugate-terms") as [
          number,
          Z,
          Z,
        ][],
      test(form, z, w) {
        const s = form ? zsub(z, w) : zadd(z, w);
        if (!s[0] || !s[1]) return "묶은 수가 실수이거나 순허수";
        if (z[0] * w[1] === z[1] * w[0]) return "두 수가 실수배";
        return Math.max(...s.map(Math.abs)) > 12 && "묶은 수가 큼";
      },
      count: 5,
      // 답은 묶은 수의 두 부분의 제곱의 합이다. 묶은 수가 같은(켤레 · 부호 · 두 부분의 맞바꿈 포함) 것은 같은 계산이다.
      twin: (form, z, w) => {
        const s = form ? zsub(z, w) : zadd(z, w);
        const [x, y] = s.map(Math.abs).sort((p, q) => p - q);
        // 묶은 수를 실수배한 것도 같다(검토 공통 결정). 나눈 열쇠 하나가 나누기 전의 열쇠를 품는다.
        const g = gcd(x, y) || 1;
        return `${form}|${x / g}|${y / g}`;
      },
    }),
    "real-sum-of-conjugate-quotients": more<[Z]>({
      domain: "z의 두 부분은 ±1~6",
      when: "두 부분의 절댓값이 다르다(식의 값이 0이 아니다).",
      branch: "식의 값이 양수 / 식의 값이 음수",
      load: "두 부분의 절댓값 6 이하",
      each: () =>
        spread(
          zn(6)
            .filter(([a, b]) => Math.abs(a) !== Math.abs(b))
            .map((z) => [z] as [Z]),
          "real-sum-of-conjugate-quotients",
        ),
      count: 5,
      // 켤레 · 부호만 다른 것은 같은 값이다. 실수배는 값이 같다. 두 부분을 맞바꾼 것(값의 부호만 바뀜)도 같다(검토 공통
      // 결정 — 69 · 공개 56, 67 · 공개 58).
      twin: ([a, b]) => same([[a, b]]),
      // 발문이 «실수임을 보이고»를 요구하므로 증명을 기준 1에 넣는다(검토 66 ~ 70). 검산의 사실 줄 수는 공개한 판과 같아야
      // 하므로 기준을 더하지 않고, 증명의 결론을 기준 1의 만점에 묶는다. 식의 켤레가 자기 자신임을 보이는 증명도 허용한다.
      patch(item) {
        const it = partials([
          [
            2,
            // 까닭만 바르게 보인 답도 부분 점수를 받는다(마지막 재검토 HC10203 2).
            "$z+\\overline{z}$와 $z\\overline{z}$의 값은 구했으나 주어진 식이 실수인 까닭을 보이지 못했거나, 까닭은 보였으나 두 값을 바르게 구하지 못했다.",
          ],
          [
            3,
            "곱셈 공식의 변형은 썼으나 두 값을 넣어 분자를 끝까지 계산하지 못했다.",
          ],
          [4, "분자와 분모의 값은 구했으나 식의 값으로 나타내지 않았다."],
        ])(item);
        const one = it.steps[2] as readonly string[];
        return remark(
          remark(
            reline(
              it,
              1,
              `두 실수 $a$, $b$에 대하여 $z=a+bi$라 하면 $z+${BZ}=2a$, $z${BZ}=a^2+b^2$이다.`,
            ),
            2,
            0,
            `$z+${BZ}$와 $z${BZ}$는 모두 실수이고, $z$가 $0$이 아니면 분모 $z${BZ}$도 $0$이 아니다. 따라서 주어진 식은 실수를 $0$이 아닌 실수로 나눈 값이므로 실수이다. ${one[0]}`,
          ),
          2,
          2,
          `주어진 식의 켤레복소수가 자기 자신과 같음을 보여 실수임을 밝혀도 된다. 실수부분과 허수부분의 제곱을 이용하여 구해도 되고, $z+${BZ}$를 쓰지 않는 풀이는 주어진 식이 실수인 까닭을 보이고 $z${BZ}$를 바르게 구하면 이 단계의 점수를 준다.`,
        );
      },
    }),
    // real-or-pure-by-conjugate는 늘리지 않는다(HC10203 검토 61 ~ 65). 발문의 «0이 아닌 복소수 z»가 답을 가르는 것은
    // «0이 되는 값을 뺌» 갈래뿐인데, 공개한 다섯 가운데 넷이 그 갈래라 늘린 문항을 더하면 그 갈래가 절반을 넘는다. 다른
    // 갈래(두 값이 모두 맞음)에서는 «0이 아닌»이 답을 가르지 않고, 발문은 공개한 판의 것이라 뺄 수 없다.

    /* ── 심화하 ── */
    "reciprocal-sum-with-equal-products": more<[Z, number, number]>({
      domain: "합 s의 두 부분은 ±1~5, 곱 N은 2~20, 분자의 배수 k는 1~3",
      when: "|s|²≤4N(그런 두 수가 있다). 오답 넷이 서로 다르다.",
      branch: "바로 켤레복소수의 합이 됨 / 켤레복소수의 합의 배수가 됨",
      load: "분자 kN 60 이하",
      each: () =>
        spread(
          grid(zn(5), span(2, 20), span(1, 3)),
          "reciprocal-sum-with-equal-products",
        ) as [Z, number, number][],
      test(s, N, k) {
        if (size(s) > 4 * N) return "그런 두 수가 없음";
        if (k * N > 60) return "분자가 큼";
        return (
          !seatable("reciprocal-sum-with-equal-products", 4, [s, N, k], (it) =>
            sign(it, s, k),
          ) && "보기가 서지 않음"
        );
      },
      count: 5,
      // 공개한 판의 넷째 오답(«곱해진 수를 잘못 구했다»)은 어떤 잘못인지 말하지 않는다. 켤레복소수를 쓸 때 실수부분의
      // 부호까지 바꾼 잘못으로 바꾼다.
      patch: (item, s, _N, k) => keepOwn(4)(sign(item, s, k), s, _N, k),
      // 답은 k와 s의 켤레뿐이다. N만 다른 것, s를 실수배 · 켤레로 바꾼 것(k만 다른 것 포함)은 같은 문항이다.
      twin: (s) => way(s),
    }),
    "product-plus-multiple-equation": more<[number, number, number]>({
      domain: "실수부분의 두 값은 -5~5, 허수부분 b는 ±1~5",
      when: "z의 계수 c=-(a+a')의 절댓값이 2 이상이다(«+1z»).",
      branch: "실수부분이 한 가지 / 실수부분이 두 가지",
      load: "우변의 두 부분의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(-5, 5), span(-5, 5), nonzero(5)).filter(
            ([a, a2]) => a <= a2,
          ),
          "product-plus-multiple-equation",
        ) as [number, number, number][],
      test(a, a2, b) {
        const c = -(a + a2);
        if (Math.abs(c) < 2) return "z의 계수의 절댓값이 1 이하";
        const r = [b * b - a * a2, c * b];
        return Math.max(...r.map(Math.abs)) > 40 && "우변이 큼";
      },
      count: 5,
      // 허수부분의 부호(켤레)만 다른 것, 실수부분을 모두 -1배한 것(z를 -z̄로)은 같은 문항이다.
      // z를 실수배한 것(z의 계수도 같은 배)도 같다(검토 공통 결정).
      twin: (a, a2, b) => {
        const g = [a, a2, b].reduce((t, v) => gcd(t, Math.abs(v)), 0) || 1;
        const [p, q, h] = [a / g, a2 / g, Math.abs(b) / g];
        return least(`${p},${q}|${h}`, `${-q},${-p}|${h}`);
      },
    }),
    "number-from-square-sum-and-product": more<[number, number, number]>({
      domain: "실수부분 a와 허수부분의 절댓값 h는 1~7",
      when: "a와 h가 다르다(제곱의 합이 0이 아니다).",
      branch: "제곱의 합이 양수 / 제곱의 합이 음수",
      load: "곱 70 이하",
      each: () =>
        spread(
          grid([0, 1], span(1, 7), span(1, 7)).filter(
            ([, a, h]) => a !== h && a * a + h * h <= 70,
          ),
          "number-from-square-sum-and-product",
        ) as [number, number, number][],
      count: 5,
      // 허수부분의 부호를 고르는 조건만 다른 것은 같은 문항이다. 실수배, 두 부분의 맞바꿈(제곱의 합의 부호만 바뀜)도
      // 같다(검토 공통 결정 — 80 · 83, 82 · 공개 73, 80 · 81).
      twin: (_f, a, h) => same([[a, h]]),
    }),
    "system-after-taking-conjugate": more<[Z, Z, Z]>({
      domain: "z, w의 두 부분은 절댓값 4 이하, 계수 k의 두 부분은 ±1~3(k≠1)",
      when: "k-1이 0이 아니다. z, w가 모두 0이 아니고 계수 k의 허수부분이 0이 아니다.",
      branch: "나누는 수에 두 부분이 모두 있음 / 나누는 수가 순허수",
      load: "우변의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(
          grid(zs(4), zs(4), [
            ...zn(3),
            [1, 2],
            [1, -2],
            [1, 3],
            [1, -3],
          ] as Z[]),
          "system-after-taking-conjugate",
        ) as [Z, Z, Z][],
      test(z, w, k) {
        // 나누는 수 k-1이 ±i이면 공개한 풀이의 나눗셈 줄이 «1i^2»로 찍힌다.
        if (k[0] === 1 && Math.abs(k[1]) === 1) return "나누는 수가 ±i";
        const q = zadd(z, zmul(k, flip(w)));
        const p = zadd(flip(z), w);
        // w가 실수이면 «w̄의 값을 w의 값으로 그대로 썼다»대로 해도 답이 나온다(검토 98).
        if (!w[1]) return "w가 실수";
        if (Math.max(...[...q, ...p].map(Math.abs)) > 30) return "우변이 큼";
        return (!q[0] || !q[1] || !p[0] || !p[1]) && "우변이 실수이거나 순허수";
      },
      count: 5,
      // 답 z, w를 함께 실수배한 것은 같은 문항이다.
      twin: (z, w, k) => {
        const g = [...z, ...w].reduce((t, v) => gcd(t, Math.abs(v)), 0) || 1;
        const s = (z[0] || z[1] || w[0] || w[1]) < 0 ? -g : g;
        return `${zt([z[0] / s, z[1] / s])}|${zt([w[0] / s, w[1] / s])}|${zt(k)}`;
      },
      // 네 실수로 놓고 연립하는 풀이를 기준 1, 2의 허용 풀이에 더한다(검토 95 ~ 99 — 그 풀이는 켤레를 구하는 줄이 없다).
      patch(item) {
        const it = partials([
          [
            1,
            "앞의 등식의 양변에서 켤레복소수를 구한다고 했으나 새 등식을 끝까지 쓰지 않았다.",
          ],
          [
            2,
            "두 등식을 빼는 식은 세웠으나 $\\overline{w}$의 계수를 정리하지 못했다.",
          ],
          [
            3,
            "$\\overline{w}$를 구하는 나눗셈의 식은 세웠으나 계산을 끝내지 못했다.",
          ],
          [
            4,
            "$\\overline{w}$를 넣을 등식은 골랐으나 $z$를 끝까지 구하지 못했다.",
          ],
        ])(item);
        const four =
          "$z=a+bi$, $w=c+di$($a$, $b$, $c$, $d$는 실수)로 놓고 두 등식의 두 부분을 견주어 네 실수의 연립방정식을 세워도 된다.";
        return [1, 2].reduce((t, at) => {
          const line = t.steps[at] as readonly string[];
          return remark(t, at, 2, `${line[2]} ${four}`);
        }, it);
      },
    }),
    "real-sum-and-product-force-conjugate": more<[Z]>({
      domain: "z의 두 부분은 ±1~7",
      when: "두 부분이 모두 0이 아니다.",
      branch: "허수부분이 양수 / 허수부분이 음수",
      load: "두 부분의 절댓값 7 이하",
      each: () =>
        spread(
          zn(7)
            .filter(([a, b]) => Math.abs(a) !== 1 && Math.abs(b) !== 1)
            .map((z) => [z] as [Z]),
          "real-sum-and-product-force-conjugate",
        ),
      count: 5,
      // 켤레 · 부호, 실수배, 두 부분의 맞바꿈은 같은 문항이다(검토 공통 결정 — 90 · 92).
      twin: (z) => [absKey(z), same([z])],
      patch: partials([
        [1, "$z+w$의 허수부분을 $d$의 식으로 썼으나 $d$를 구하지 못했다."],
        [2, "곱의 허수부분을 전개했으나 $c$를 구하지 못했다."],
        [3, "$w$의 두 부분을 구했으나 $z$의 켤레복소수임을 밝히지 않았다."],
        [4, "$z+w$와 $zw$ 가운데 하나만 구했다."],
      ]),
    }),

    /* ── 심화중 ── */
    "pure-quotient-gives-product": more<[number, number, number]>({
      domain: "두 상수 p, q는 ±1~6(p≠q), 합 s는 ±1~8",
      when: "z가 허수이다(곱이 (s/2)²보다 크다). 곱이 정수이다. 오답 넷이 서로 다르다.",
      branch: "두 상수항의 곱이 양수 / 두 상수항의 곱이 음수",
      load: "곱 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(8)).filter(([p, q]) => p !== q),
          "pure-quotient-gives-product",
        ) as [number, number, number][],
      test(p, q, s) {
        const r = -p * q - ((p + q) * s) / 2;
        if (!Number.isInteger(r)) return "곱이 정수가 아님";
        if (r <= (s * s) / 4) return "z가 허수가 아님";
        if (r > 40) return "곱이 큼";
        // z가 허수이면 곱은 (s/2)²보다 크다. 그보다 큰 오답이 보기에 둘 이상 남아야 풀지 않고 고를 수 없다(검토 101 ·
        // 102). 정답 자리를 돌린 뒤 보기에 남는 넷으로 센다.
        const shown = firstFour(
          keepOwn(5)(base("pure-quotient-gives-product", p, q, s), p, q, s),
        );
        if (shown.filter(([v]) => num(String(v)) > (s * s) / 4).length < 2)
          return "곱의 범위로 고를 수 있음";
        return (
          !seatable("pure-quotient-gives-product", 5, [p, q, s]) &&
          "보기가 서지 않음"
        );
      },
      // 설명이 있는 오답이 다섯뿐이라 정답 번호를 고를 폭이 좁다. 한 번호가 삼분의 일을 넘지 않는 조건은 셋까지였는데,
      // 곱의 범위로 고를 수 없는 조건만 두자(검토 101 · 102) 정답이 ③, ⑤에만 와 셋은 한 번호가 겹친다. 둘이면 공개
      // 다섯과 합쳐 갈래마다 절반(셋)이 이미 찬다. 그래서 하나이다.
      count: 1,
      patch: keepOwn(5),
      // 분모와 분자를 맞바꾸어도(순허수의 역수도 순허수) 같은 조건이고, z를 -z로 바꾸면 세 수의 부호가 모두 바뀐다.
      // z를 평행이동하면(z+c) p, q가 -c만큼, s가 2c만큼 바뀌어 2p+s, 2q+s는 그대로이다. z를 실수배하면 둘이 같은 배로
      // 바뀐다(검토 공통 결정 — 102 · 공개 97, 100 · 공개 100).
      twin: (p, q, s) => {
        const k = (a: number, b: number, t: number) =>
          `${Math.min(a, b)},${Math.max(a, b)}|${t}`;
        const [u, v] = [2 * p + s, 2 * q + s];
        const g = gcd(Math.abs(u), Math.abs(v)) || 1;
        const pair = (a: number, b: number) =>
          [a / g, b / g].sort((x, y) => x - y).join(",");
        return [
          least(k(p, q, s), k(-p, -q, -s)),
          least(pair(u, v), pair(-u, -v)),
        ];
      },
    }),
    "expanded-product-of-combination": more<[number, number, number, number]>({
      domain: "두 곱 a, b는 1~9, 합의 곱 M, 곱하는 수 k는 ±2~3",
      when: "섞인 두 항의 합 T=M-a-b가 T²≤4ab를 만족한다(그런 두 수가 있다). T가 0이 아니다.",
      branch: "양수를 곱하여 더함 / 음수를 곱하여 더함",
      load: "답의 절댓값 80 이하",
      each: () =>
        spread(
          grid(span(1, 9), span(1, 9), span(1, 30), [-3, -2, 2, 3]),
          "expanded-product-of-combination",
        ) as [number, number, number, number][],
      test(a, b, M, k) {
        const T = M - a - b;
        if (!T || T * T > 4 * a * b) return "그런 두 수가 없거나 섞인 항이 0";
        return Math.abs(a + k * k * b + k * T) > 80 && "답이 큼";
      },
      count: 5,
      // 묻는 식의 k만 다른 것은 같은 계산이다. 두 수의 이름을 바꾼 것도 같다.
      twin: (a, b, M) => `${Math.min(a, b)}|${Math.max(a, b)}|${M}`,
    }),
    "multiplier-between-number-and-conjugate": more<[number, Z]>({
      domain: "u의 두 부분은 ±1~5",
      when: "u의 두 부분이 모두 0이 아니고 절댓값이 다르다(u²이 순허수가 아니다).",
      branch: "양수인 값을 고름 / 음수인 값을 고름",
      load: "두 부분의 절댓값 5 이하",
      each: () =>
        spread(
          grid([0, 1], zn(5)).filter(
            ([, [a, b]]) => Math.abs(a) !== Math.abs(b),
          ),
          "multiplier-between-number-and-conjugate",
        ) as [number, Z][],
      // 발문의 u²에 i를 곱한 것 · 실수배까지 막으면(검토 공통 결정) 공개 다섯과 합쳐 갈래마다 절반까지 셋이 남는다.
      count: 3,
      // 답 k는 |u|²의 부호만 정한 수이다. u의 켤레 · 부호 · 두 부분의 맞바꿈, 양수와 음수를 고르는 조건은 같은 문항이다.
      // 발문에 찍히는 수는 u²이다. u²에 ±1, ±i를 곱하거나 실수배한 것, 두 부분을 맞바꾼 것도 같다(검토 공통 결정 — 108 ·
      // 공개 106, 111 · 공개 109 · 110: -24+10i는 5+12i에 i를 곱해 두 배 한 수).
      twin: (_f, [a, b]) => [
        [Math.abs(a), Math.abs(b)].sort((p, q) => p - q).join("|"),
        same([zmul([a, b], [a, b])]),
      ],
    }),
    "fraction-real-when-products-equal": more<[Z, Z]>({
      domain: "두 수는 두 부분의 제곱의 합이 같은 정수의 쌍(제곱의 합 50 이하)",
      when: "두 수가 같지 않고 zw가 -N이 아니며, 식의 값이 정수나 분수로 정해진다.",
      branch:
        "두 수의 곱이 실수 / 두 수의 곱이 순허수 / 두 수의 곱이 순허수가 아닌 허수",
      load: "제곱의 합 50 이하",
      each: () =>
        spread(
          grid(zs(7), zs(7)).filter(
            ([z, w]) => size(z) === size(w) && size(z) <= 50 && zt(z) !== zt(w),
          ),
          "fraction-real-when-products-equal",
        ) as [Z, Z][],
      test(z, w) {
        const v = zadd(real(size(z)), zmul(z, w));
        if (!v[0] && !v[1]) return "분모가 0";
        if (!z[1] || !w[1]) return "실수가 있음";
        // 분모가 실수이고 값이 음수이면 공개한 풀이가 «\dfrac{-1}{20}»처럼 분자에 부호를 넣어 쓴다.
        const it = base("fraction-real-when-products-equal", z, w);
        return /dfrac\{-/.test(it.answer) && "분자에 부호가 든 분수";
      },
      count: 5,
      // 두 수의 맞바꿈, 모두 켤레, 모두 부호를 바꾼 것은 같은 계산이다.
      twin: (z, w) =>
        least(
          ...[
            [z, w],
            [flip(z), flip(w)],
            [neg(z), neg(w)],
            [neg(flip(z)), neg(flip(w))],
          ].flatMap(([a, b]) => [`${zt(a)}|${zt(b)}`, `${zt(b)}|${zt(a)}`]),
        ),
      // 발문이 «실수임을 보이고»를 요구하므로 «식의 켤레복소수가 자기 자신과 같아 실수»라는 결론을 기준 1의 만점에 넣고,
      // 분모의 켤레복소수를 곱하는 증명을 허용한다(검토 113 ~ 117).
      patch(item, z) {
        const N = size(z);
        const it = partials([
          [
            1,
            "분모의 켤레복소수는 정리했으나 주어진 식의 켤레복소수가 자기 자신과 같음을 밝히지 못했다.",
          ],
          [3, "$z+w$와 $zw$ 가운데 하나만 구했다."],
          [4, "분모와 분자의 값은 구했으나 식의 값으로 정리하지 못했다."],
        ])(item);
        const one = it.steps[1] as readonly string[];
        const end = it.steps[2] as string;
        return reline(
          remark(
            remark(it, 1, 0, `${one[0]} ${end}`),
            1,
            2,
            `${one[2]} 분모와 분자에 분모의 켤레복소수 $${N}+\\overline{z}\\times \\overline{w}$를 곱하여 분모가 실수이고 분자가 $${N}(z+\\overline{z}+w+\\overline{w})$로 실수임을 보여도 된다.`,
          ),
          2,
          "이제 주어진 두 수를 넣어 식의 값을 구한다.",
        );
      },
    }),
    "smallest-product-with-real-parameter": more<[Z, number, number]>({
      domain: "방향 w의 두 부분은 ±1~4, 배수 m은 ±1~3, 가장 작게 하는 t는 ±1~3",
      when: "w의 두 부분이 모두 0이 아니다.",
      branch: "양수에서 가장 작음 / 음수에서 가장 작음",
      load: "z의 두 부분의 절댓값 15 이하",
      each: () =>
        spread(
          grid(zn(4), nonzero(3), nonzero(3)),
          "smallest-product-with-real-parameter",
        ) as [Z, number, number][],
      test(w, m, t) {
        const low: Z = [-m * w[1], m * w[0]];
        const p = zsub(low, zmul(real(t), w));
        if (!p[0] || !p[1]) return "상수항이 실수이거나 순허수";
        return Math.max(...p.map(Math.abs)) > 15 && "값이 큼";
      },
      // z가 지나는 직선은 방향 w와 원점에서 가장 가까운 점 m·iw로 정해진다. t를 바꾸는 것은 같은 직선의 매개변수를 옮길
      // 뿐이고(평행이동 — 검토 120 · 공개 118), m을 바꾸는 것은 직선을 원점에서 실수배한 것이다(검토 121 · 122 · 120).
      // z에 i를 곱하거나 켤레로 바꾸어도 같다(공개 120의 방향 3+i와 늘린 120의 1-3i). 방향만 남기면 두 부분이 ±1~3인
      // 방향은 넷뿐이고 공개한 다섯이 그 가운데 셋을 쓴다. 두 부분을 ±1~4로 넓혀도 «양수에서 가장 작음» 갈래는 공개
      // 셋으로 이미 절반이라, 다른 갈래의 하나만 둔다.
      count: 1,
      twin: (w) => same([w]),
      patch: partials([
        [1, "$z$의 두 부분을 $t$의 식으로 썼으나 제곱의 합을 정리하지 못했다."],
        [2, "$t^2$의 계수로 묶었으나 완전제곱식을 끝까지 만들지 못했다."],
        [3, "완전제곱식에서 $t$의 값은 구했으나 가장 작은 값을 쓰지 않았다."],
      ]),
    }),

    /* ── 심화상 ── */
    "pure-mixed-product-splits-sum": more<[Z, number, number]>({
      domain: "합 s의 두 부분은 ±1~6, 두 곱의 차 D는 ±1~20, 곱하는 수 k는 2~4",
      when: "두 곱 (S±D)/2가 양의 정수이다. 오답 넷이 서로 다르다.",
      branch: "앞의 수의 곱이 더 큼 / 뒤의 수의 곱이 더 큼",
      load: "답 200 이하",
      each: () =>
        spread(
          grid(zn(6), nonzero(20), span(2, 4)),
          "pure-mixed-product-splits-sum",
        ) as [Z, number, number][],
      test(s, D, k) {
        const S = size(s);
        if ((S + D) % 2 || S - D <= 0 || S + D <= 0)
          return "두 곱이 양의 정수가 아님";
        if (k * k * ((S + D) / 2) + (S - D) / 2 > 200) return "답이 큼";
        return (
          !seatable("pure-mixed-product-splits-sum", 7, [s, D, k], (it) => ({
            ...it,
            wrong: [...(it.wrong ?? []), ...mixedOver(s, D, k)],
          })) && "보기가 서지 않음"
        );
      },
      // 공개한 판의 오답은 모두 정답보다 작아 정답이 늘 끝 번호에 온다. 정답보다 큰 잘못 둘을 더한다.
      wrong: (s, D, k) => mixedOver(s, D, k),
      count: 5,
      // 공개한 판의 «두 수가 서로 같은 것처럼 계산했다»의 값은 (k-1)²(zz̄+ww̄)이다. 적힌 대로 계산한 것으로 적는다(검토 127).
      patch: (item, s, D, k) =>
        keepOwn(7)(
          rewrong(
            item,
            "두 수가 서로 같은 것처럼 계산했다.",
            `계수의 차 $${k - 1}$${eul(k - 1)} 제곱하여 두 곱의 합 $${size(s)}$에 곱했다.`,
          ),
          s,
          D,
          k,
        ),
      // 답에 쓰이는 것은 |s|², D, k뿐이다. 묻는 식의 k만 다른 것은 같은 문항이다.
      // 두 수를 함께 k배하면 |s|²과 D가 k²배가 된다. 그것도 같다(검토 공통 결정).
      twin: (s, D) => {
        const S = size(s);
        let k = 1;
        for (let j = 2; j * j <= S; j++)
          if (S % (j * j) === 0 && D % (j * j) === 0) k = j;
        return `${S / (k * k)}|${D / (k * k)}`;
      },
    }),
    "extreme-product-of-difference": more<[number, number, Z]>({
      domain: "제곱의 합 N은 5~100, w의 두 부분은 ±1~4",
      when: "N을 두 정수의 제곱의 합으로 나타내는 절댓값의 쌍이 둘 이상이고, 가장 큰 경우가 하나로 정해진다. 오답 넷이 서로 다르다.",
      branch: "가장 큰 값 / 가장 작은 값",
      load: "N 100 이하",
      each: () =>
        spread(
          grid([0, 1], span(5, 100), zn(4)),
          "extreme-product-of-difference",
        ) as [number, number, Z][],
      test(form, N, w) {
        const pairs: [number, number][] = [];
        for (let a = 0; a * a <= N; a++) {
          const b = Math.round(Math.sqrt(N - a * a));
          if (b * b === N - a * a) pairs.push([a, b]);
        }
        if (pairs.length < 2) return "절댓값의 쌍이 하나";
        const [c, d] = w.map(Math.abs);
        const worth = pairs.map(([a, b]) => c * a + d * b);
        const top = Math.max(...worth);
        if (worth.filter((v) => v === top).length > 1)
          return "가장 큰 경우가 둘";
        // 답이 되는 z의 한 부분이 0이면 w의 허수부분의 부호를 바꾸어도 풀이가 그대로다(발문 변조를 못 가린다).
        if (pairs[worth.indexOf(top)].includes(0))
          return "답이 되는 z가 실수이거나 순허수";
        // 따로 가장 크게 잡은 값이 정답과 같으면(두 부분이 같은 쌍이 가장 큼) 그 잘못이 답에 이른다.
        const M = Math.max(...pairs.flat());
        if ((c + d) * M === top) return "따로 잡아도 답이 같음";
        try {
          return (
            !seatable(
              "extreme-product-of-difference",
              5,
              [form, N, w],
              (it) => ({
                ...it,
                wrong: [...(it.wrong ?? []), ...apart(form, N, w)],
              }),
            ) && "보기가 서지 않음"
          );
        } catch {
          return "만들 수 없음";
        }
      },
      // 공개한 판의 오답은 모두 정답의 한쪽에 있어 정답이 늘 끝 번호에 온다. 반대쪽의 잘못을 하나 더한다.
      wrong: (form, N, w) => apart(form, N, w),
      // 정답이 오답의 한쪽 끝 가까이에 오기 쉬워 한 번호가 삼분의 일을 넘지 않는 조건은 셋까지다.
      count: 3,
      patch: keepOwn(5),
      // w의 두 부분의 부호와 켤레는 답을 바꾸지 않는다. 최댓값과 최솟값만 다른 것(묻는 값만 다름)도 같은 문항이다.
      // w의 두 부분을 맞바꾸어도 절댓값의 쌍이 (a, b)와 (b, a)를 함께 가지므로 답이 같다.
      twin: (_form, N, [c, d]) =>
        `${N}|${[Math.abs(c), Math.abs(d)].sort((x, y) => x - y).join("|")}`,
    }),
    "square-plus-conjugate-is-real": more<[number, number]>({
      domain: "k는 ±2~8, z z̄=N은 2~60",
      when: "z가 허수이다(N>(k/2)²).",
      branch: "켤레복소수의 양수배를 더함 / 켤레복소수의 음수배를 더함",
      load: "N 60 이하",
      each: () =>
        spread(
          grid(
            [...nonzero(8)].filter((v) => Math.abs(v) > 1),
            span(2, 60),
          ),
          "square-plus-conjugate-is-real",
        ) as [number, number][],
      test: (k, N) => 4 * N <= k * k && "z가 허수가 아님",
      count: 5,
      // z를 -z로 바꾸면 k의 부호만 바뀌고 답은 같다.
      twin: (k, N) => `${Math.abs(k)}|${N}`,
    }),
    "repeat-conjugate-then-add": more<[Z, Z, number]>({
      domain:
        "더하는 수 c의 두 부분은 ±1~5, 처음 수의 두 부분은 절댓값 5 이하, 횟수는 11~40",
      when: "c의 실수부분과 처음 수의 허수부분이 0이 아니다.",
      branch: "홀수 번 되풀이함 / 짝수 번 되풀이함",
      load: "횟수 40 이하",
      each: () =>
        spread(
          grid(
            zn(5),
            zs(5).filter(([, b]) => b),
            span(11, 40),
          ),
          "repeat-conjugate-then-add",
        ) as [Z, Z, number][],
      count: 5,
      // 횟수만 다른 것(같은 홀짝), 모든 수를 켤레로 바꾼 것은 같은 계산이다.
      twin: (c, z, count) =>
        least(
          `${zt(c)}|${zt(z)}|${count % 2}`,
          `${zt(flip(c))}|${zt(flip(z))}|${count % 2}`,
        ),
    }),
    "conjugate-satisfies-same-cubic": more<[Z]>({
      domain: "z의 두 부분은 ±1~4",
      when: "두 부분이 모두 0이 아니고 p가 0이 아니다.",
      branch: "일차항의 계수가 양수 / 일차항의 계수가 음수",
      load: "q의 절댓값 200 이하",
      each: () =>
        spread(
          zn(4)
            .filter(([a, b]) => b * b !== 3 * a * a)
            .map((z) => [z] as [Z]),
          "conjugate-satisfies-same-cubic",
        ),
      // 두 부분의 절댓값의 쌍이 공개한 다섯을 빼면 갈래마다 절반을 넘지 않는 데까지 셋이 남았다. 실수배 · 두 부분의
      // 맞바꿈까지 막으면(검토 141 · 142) 하나이다.
      count: 1,
      // z를 켤레로 바꾸거나 -z로 바꾸면 p는 같고 q의 부호만 바뀐다. 실수배, 두 부분의 맞바꿈도 같다(검토 공통 결정 —
      // 141 · 공개 141, 142 · 공개 144).
      twin: (z) => [absKey(z), same([z])],
      // 발문이 «도 성립함을 보이고»를 요구하므로 그 증명을 기준 1에 넣는다(검토 141 ~ 143). 검산의 사실 줄 수는 공개한
      // 판과 같아야 하므로 기준을 더하지 않고 증명을 기준 1의 만점에 묶는다. z³을 직접 계산하는 풀이는 합과 곱 없이
      // 증명만으로 이 단계의 점수를 받는다.
      patch(item) {
        const it = partials([
          [
            1,
            // 까닭만 바르게 보인 답도 부분 점수를 받는다(마지막 재검토 HC10203 2).
            "$z+\\overline{z}$와 $z\\overline{z}$는 구했으나 둘째 등식이 성립하는 까닭을 보이지 못했거나, 까닭은 보였으나 두 값을 바르게 구하지 못했다.",
          ],
          [
            3,
            "두 등식의 차를 인수분해했으나 $p$를 합과 곱의 식으로 나타내지 못했다.",
          ],
          [4, "$p$의 값을 넣을 식은 세웠으나 $q$를 끝까지 구하지 못했다."],
        ])(item);
        const proof = it.steps[0] as string;
        const one = it.steps[1] as readonly string[];
        return reline(
          remark(
            remark(it, 1, 0, `${proof} ${one[0]}`),
            1,
            2,
            `${one[2]} $z^3$을 직접 계산하여 두 부분을 견주는 풀이는 $z+\\overline{z}$와 $z\\overline{z}$를 구하지 않아도 둘째 등식이 성립하는 까닭을 보이면 이 단계의 점수를 준다.`,
          ),
          0,
          "첫 등식의 켤레복소수에서 둘째 등식을 얻고, 두 등식을 함께 써서 $p$, $q$를 구한다.",
        );
      },
    }),
  },
  extra: x03Extra,
};
