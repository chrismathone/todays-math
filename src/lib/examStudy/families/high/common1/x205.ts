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
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, span, spread } from "./grid";
import { pull, surd, zadd, zsub, zt, type S, type Z } from "./equations/kit";
import { x205Extra } from "./x205extra";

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
            "근호 안의 제곱인 인수를 꺼낼 때 그 제곱근 대신 제곱인 수를 그대로 꺼냈다.",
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
      patch: (item: HighCase, v: number) => ({
        ...item,
        branch:
          pull(-v)[0] > 1
            ? "근호 밖으로 꺼내는 수가 있음"
            : "근호 밖으로 꺼내는 수가 없음",
      }),
      count: 5,
    }),
    "two-ways-of-multiplying-roots": more<[number, number]>({
      domain: "a는 ±2, ±3, ±5, ±6, ±7, b는 -|a|t²(t는 2~4, 절댓값 100 이하)",
      when: "두 수의 곱의 절댓값이 제곱수이다.",
      branch: "근호 안의 두 수가 모두 음수 / 한 수만 음수",
      load: "근호 안의 절댓값 100 이하",
      each: () =>
        spread(
          grid([2, 3, 5, 6, 7, -2, -3, -5, -6, -7], [2, 3, 4])
            .filter(([a, t]) => Math.abs(a) * t * t <= 100)
            .map(([a, t]) => [a, -Math.abs(a) * t * t] as [number, number]),
          "two-ways-of-multiplying-roots",
        ),
      twin: (a, b) => [a, b].join(","),
      count: 5,
    }),

    /* ── 응용 ── */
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
        return { ...item, wrong: distinct(zt(r), list) };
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
        ),
      twin: (a, x) => [a, Math.sign(x)].join(","),
      count: 5,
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
        const g =
          [2, 3, 4, 5, 6, 7, 8]
            .filter((v) => k % v === 0 && d % v === 0)
            .at(-1) ?? 1;
        return (
          (p * q === m && "실수부분이 0") ||
          (d / g === 1 && "허수부분의 분모가 1")
        );
      },
      twin: (p, m, q) => [p, m, q].join(","),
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
      // 수의 개수와 음수의 개수가 같으면 판단이 같다. 남은 열쇠 일곱 가운데 갈래의 상한 안에서 셋만 고를 수 있다.
      twin: (vs) => [vs.length, vs.filter((v) => v < 0).length].join(","),
      count: 3,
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
      twin: (p, m, _r, u) => [p, m, u === 0].join(","),
      count: 5,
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
      count: 5,
    }),
  },
  extra: x205Extra,
};
