/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `s21*.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x21extra.ts`에
 * 둔다. 열쇠는 `x19.ts` · `x20.ts`와 같다(`xkit.ts`): 발문의 두 식으로 만든 연립방정식의 열쇠(`slotKey`) — 평행이동 ·
 * 배수 · 부호 · x와 y의 맞바꿈, 묻는 값만 다른 것을 한 문항으로 본다. 상수 k가 남은 식은 `familyKey`.
 * 길이 · 숫자의 문장제는 길이를 배수로 늘린 것과 맞바꾼 것을 한 문항으로 보는 열쇠를 따로 둔다.
 * - 상수만 달라 판단이 같은 묶음(유형)은 늘린 것 다섯까지(두 갈래가 반씩이면 넷).
 * - 객관식 정답 자리는 `seat`로 조건마다 돌린다.
 * - 조건의 칸이 많은 유형은 격자 대신 정해진 차례의 표본(`sample`)에서 풀이 함수가 받아들이는 것만 남긴다.
 *
 * 늘리지 않는 유형과 까닭:
 * - extreme-difference-of-coordinates-over-real-pairs: 해가 x, y를 맞바꾸어도 해이므로 x-y의 최댓값과 최솟값은
 *   부호만 다르다. 보기에 «정답과 그 부호를 바꾼 값»의 짝이 언제나 들어가 공통 시험(HC10104 재검토 5)에 걸리고,
 *   그 짝을 빼면 «최댓값과 최솟값을 바꾸어 읽음»이라는 가장 흔한 실수를 보기에서 지우게 된다.
 * - two-digit-number-from-digit-squares-and-product: 공개 다섯이 «두 숫자의 차가 2 이상» 셋 · «차가 1» 둘이다.
 *   차가 1인 새 조건은 고르는 단계(지면 검사)에서 모두 빠져, 늘린 문항이 모두 한 갈래가 되어 갈래 상한(절반)을 넘는다.
 */
import { remark, rewrong, seat } from "../../more";
import {
  more,
  type HighCase,
  type HighExpansion,
  type HighSpec,
} from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { ft, linT, xy } from "./kit";
import { applied21, atQ, basics21, noConstant } from "./s21a";
import { kOf, lineT } from "./s20a";
import { deep21 } from "./s21b";
import { top21 } from "./s21c";
import {
  familyKey,
  keepAll,
  keepSpecs,
  keys,
  lonePair,
  retextBy,
  slotKey,
  steady,
  systemKey,
} from "./xkit";
import { KEEP } from "./x21keep";
import { x21Extra } from "./x21extra";
import {
  cancelConstantsDirect,
  cancelConstantsSlips,
  cancelSquaresSlips,
  legsSlip,
  movingLineSlip,
  otherPairSlip,
} from "./x21slips";

type N = number;
const pick = <T>(list: readonly T[], salt: string, cap = 1500): T[] =>
  spread(list, salt).slice(0, cap);
const seated = <T extends unknown[]>(list: readonly T[]) =>
  list.map((a) => [...a, seat(a)] as [...T, N]);
const gcd = (a: N, b: N): N => (b ? gcd(b, a % b) : Math.abs(a));
/** 채점 기준 at(문단 차례)의 허용 풀이 뒤에 글을 붙인다 */
const addAlt = (item: HighCase, at: N, extra: string): HighCase =>
  remark(item, at, 2, `${(item.steps[at] as readonly string[])[2]} ${extra}`);
const S21 = [...basics21, ...applied21, ...deep21, ...top21];
const spec = (key: string): HighSpec => {
  const s = S21.find((x) => x.key === key);
  if (!s) throw Error(`${key} 유형이 없습니다.`);
  return s;
};
/** 풀이 함수가 받아들이는 조건만 남긴다. */
const makes = <T extends unknown[]>(key: string, list: readonly T[]) => {
  const s = spec(key);
  return list.filter((a) => {
    try {
      s.make(...a);
      return true;
    } catch {
      return false;
    }
  });
};
/**
 * 객관식 후보를 정답이 놓이는 자리(정답보다 작은 오답의 수)별로 나누어 번갈아 늘어놓는다. 정답 근처의 값만 오답이
 * 되는 유형(개수를 묻는 것)은 차례대로 고르면 정답이 ③ · ④ 에만 놓인다.
 */
const byAt = <T extends unknown[]>(key: string, list: readonly T[]): T[] => {
  const s = spec(key);
  const num = (v: unknown) => Number(String(v).replace(/\$/g, ""));
  const at: T[][] = [[], [], [], [], []];
  for (const a of list) {
    const it = s.make(...a) as {
      answer: unknown;
      wrong: readonly (readonly unknown[])[];
    };
    at[it.wrong.filter((w) => num(w[0]) < num(it.answer)).length].push(a);
  }
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++)
    for (const b of at) if (i < b.length) out.push(b[i]);
  return out;
};
/**
 * 칸마다 후보 목록에서 하나씩 고른 조건 `count`개(정해진 차례 — 같은 소금이면 같은 표본). 같은 것은 한 번만.
 * 격자가 수십만을 넘는 유형에 쓴다.
 */
function sample(
  count: N,
  salt: string,
  ranges: readonly (readonly N[])[],
): N[][] {
  let h = 2166136261;
  for (const ch of salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    return h >>> 8;
  };
  const seen = new Set<string>();
  const out: N[][] = [];
  for (let i = 0; i < count * 4 && out.length < count; i++) {
    const t = ranges.map((r) => r[next() % r.length]);
    const k = t.join(",");
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}
/** 후보가 많은 유형: 먼저 `pre`개를 정해진 차례로 뽑아 풀이 함수로 거른 뒤 `cap`개까지 */
const wide = <T extends unknown[]>(
  key: string,
  list: readonly T[],
  salt: string,
  pre = 6000,
  cap = 600,
) => pick(makes(key, pick(list, `${salt}:pre`, pre)), salt, cap);
/** 발문의 두 식(앞의 둘)으로 만든 열쇠 */
const bySlots = (key: string) => slotKey(spec(key));
/** 상수 k가 남은 두 식의 열쇠 */
const byFamily = (key: string) => slotKey(spec(key), undefined, true);
/** 변조 검사(발문의 수나 부호를 하나 바꾸어도 같은 답이면 버린다) */
const firm = (key: string) => steady(spec(key));
/** 객관식 보기 검사(부호만 다른 짝이 정답과 그 부호를 바꾼 값뿐이면 버린다) */
const lone = (key: string) => lonePair(spec(key));
/** 길이 a, b를 같은 수로 나눈 것(배수로 늘린 문장제를 한 문항으로 본다). b는 제곱의 차원이면 g²로 나눈다. */
const reduceLen = (lens: readonly N[], areas: readonly N[] = []) => {
  let g = lens.reduce((s, v) => gcd(s, v), 0);
  while (g > 1 && areas.some((v) => v % (g * g) !== 0)) g--;
  while (g > 1 && lens.some((v) => v % g !== 0)) g--;
  const k = Math.max(g, 1);
  return [...lens.map((v) => v / k), ...areas.map((v) => v / (k * k))].join(
    ",",
  );
};
/** 이차식 [1, b, c] 꼴의 후보 */
const monic = (bs: readonly N[], cs: readonly N[]) =>
  bs.flatMap((b) => cs.map((c) => [1, b, c]));
const forms3 = (as: readonly N[], bs: readonly N[], cs: readonly N[]) =>
  as.flatMap((a) => bs.flatMap((b) => cs.map((c) => [a, b, c])));

export const x21: HighExpansion = {
  lesson: "HC10221",
  more: keepAll(
    {
      /* ── 기본 ── */
      "sum-of-coordinates-after-cancelling-squares": more<
        [N, N, N, N, N, N, N, N]
      >({
        domain:
          "이차항 x²+Bxy+Cy²의 B는 -3~3, C는 ±1~3, 일차식 y=mx+k의 m, k는 ±1~3, 공약수 t는 1~3, 두 해의 x는 -4~5",
        when: "두 해에서 이차식의 값이 같고 0이 아니며, 두 식이 모두 인수분해되지 않는다(풀이 함수가 확인한다).",
        branch: "일차식의 계수가 그대로 / 일차식의 계수에 공약수가 있음",
        load: "계수의 절댓값 3 이하",
        each: () => {
          const out: N[][] = [];
          for (const B of span(-3, 3))
            for (const C of nonzero(3))
              for (const m of nonzero(3))
                for (const k of nonzero(3))
                  for (const x1 of span(-4, 5))
                    for (const x2 of span(x1 + 1, 5)) {
                      const c = atQ([1, B, C], x1, m * x1 + k);
                      if (c === 0 || c !== atQ([1, B, C], x2, m * x2 + k))
                        continue;
                      for (const t of [1, 2, 3])
                        out.push([B, C, m, k, t, x1, x2]);
                    }
          return pick(
            seated(
              makes(
                "sum-of-coordinates-after-cancelling-squares",
                out.map((a) => [...a, 0]),
              ),
            ).map((a) => [...a.slice(0, 7), a[8]] as [N, N, N, N, N, N, N, N]),
            "cancel-squares-sum",
          );
        },
        audit: lone("sum-of-coordinates-after-cancelling-squares"),
        same: bySlots("sum-of-coordinates-after-cancelling-squares"),
        count: 5,
      }),
      "larger-value-from-sum-and-difference-of-squares": more<[N, N, N, N]>({
        domain:
          "xy항의 계수 k는 ±1, ±3, ±4, x+y=s는 3~16, x-y=d는 1~s-1(s와 짝이 같음)",
        when: "x, y가 양의 정수다(풀이 함수가 확인한다).",
        branch: "xy항의 계수가 양수 / 음수",
        load: "s 16 이하",
        each: () =>
          pick(
            seated(
              grid([1, -1, 3, -3, 4, -4], span(3, 16), span(1, 15)).filter(
                ([, s, d]) => d < s && (s + d) % 2 === 0,
              ),
            ),
            "sum-and-difference",
          ),
        audit: lone("larger-value-from-sum-and-difference-of-squares"),
        same: bySlots("larger-value-from-sum-and-difference-of-squares"),
        count: 5,
      }),
      "positive-pair-after-cancelling-constants": more<[N[], N[], N, N]>({
        domain:
          "첫째 식 x²+bxy+cy²의 b는 -3~3, c는 ±1~3, 둘째 식 px²+qxy+ry²의 p는 1~2, q는 -3~3, r는 ±1~3, 양수인 해 (at, t)의 a, t는 1~3",
        when: "상수항을 없앤 식이 정수 계수의 두 일차식으로 나누어지고, 다른 경우에 양수인 해가 없다(풀이 함수가 확인한다).",
        branch: "다른 경우는 실수인 해가 없음 / 다른 경우의 해는 부호가 다름",
        load: "계수의 절댓값 3 이하",
        each: () =>
          wide(
            "positive-pair-after-cancelling-constants",
            monic(span(-3, 3), nonzero(3)).flatMap((Q1) =>
              forms3([1, 2], span(-3, 3), nonzero(3)).flatMap((Q2) =>
                grid(span(1, 3), span(1, 3)).map(
                  ([a, t]) => [Q1, Q2, a, t] as [N[], N[], N, N],
                ),
              ),
            ),
            "positive-pair-cancel",
          ),
        same: bySlots("positive-pair-after-cancelling-constants"),
        count: 5,
      }),
      "integer-pair-after-sum-and-product-substitution": more<[N, N, N]>({
        domain: "일차항의 계수 c는 ±1~5, 정수인 해의 두 수 p, r는 ±1~6",
        when: "x+y의 다른 값에서 유리수인 해가 나오지 않는다(풀이 함수가 확인한다).",
        branch: "다른 값에서는 실수인 해가 없음 / 다른 값에서는 무리수인 해",
        load: "계수의 절댓값 6 이하",
        each: () =>
          pick(
            makes(
              "integer-pair-after-sum-and-product-substitution",
              grid(nonzero(5), nonzero(6), nonzero(6)),
            ),
            "integer-pair-uv",
          ),
        same: bySlots("integer-pair-after-sum-and-product-substitution"),
        count: 5,
      }),
      "all-pairs-after-cancelling-squares": more<[N, N, N, N, N, N, N, N, N]>({
        domain:
          "이차항 x²+Bxy+Cy²의 B는 -2~2, C는 ±1~3, 일차식 y=mx+k의 m은 ±1~2, k는 -3~3, 둘째 식의 y의 계수 e는 -2~2, 공약수 t는 1~3, 두 해의 x는 -3~3",
        when: "둘째 식의 x의 계수 d를 두 해에서 값이 같도록 정한다(정수, 절댓값 4 이하). 두 식이 모두 인수분해되지 않는다.",
        branch: "뺀 식이 그대로 일차식 / 뺀 식을 공약수로 나눔",
        load: "계수의 절댓값 4 이하",
        each: () => {
          const out: N[][] = [];
          for (const B of span(-2, 2))
            for (const C of nonzero(3))
              for (const m of nonzero(2))
                for (const k of span(-3, 3))
                  for (const e of span(-2, 2))
                    for (const x1 of span(-3, 3))
                      for (const x2 of span(x1 + 1, 3)) {
                        const [y1, y2] = [m * x1 + k, m * x2 + k];
                        const d =
                          -(
                            atQ([1, B, C], x1, y1) -
                            atQ([1, B, C], x2, y2) +
                            e * (y1 - y2)
                          ) /
                          (x1 - x2);
                        if (!Number.isInteger(d) || Math.abs(d) > 4) continue;
                        for (const t of [1, 2, 3])
                          out.push([B, C, m, k, d + 0, e, t, x1, x2]);
                      }
          return wide(
            "all-pairs-after-cancelling-squares",
            out as [N, N, N, N, N, N, N, N, N][],
            "cancel-squares-all",
          );
        },
        // 검토 23 · 재검토: 흔한 오류 셋을 끝까지 따라가 실수인 다른 해에 이르는 것으로 고르고, 얻은 식을 적는다(`x21slips.ts`).
        test: (...a) =>
          !cancelSquaresSlips(...a) &&
          "흔한 오류가 실수인 다른 해에 이르지 않음",
        patch: (item, ...a) => {
          const s = cancelSquaresSlips(...a);
          return s
            ? remark(
                remark(remark(item, 1, 3, s.one.text), 2, 3, s.two.text),
                3,
                3,
                s.three.text,
              )
            : item;
        },
        same: bySlots("all-pairs-after-cancelling-squares"),
        count: 5,
      }),
      "real-pairs-from-square-sum-and-sum-plus-product": more<[N, N, N]>({
        domain: "x+y의 계수 a는 ±1~5, 한 경우의 두 근 p, r는 -12~12",
        when: "u의 두 값이 서로 다른 정수이고, 두 경우 모두 서로 다른 정수 근이 나온다(풀이 함수가 확인한다).",
        branch: "x+y의 계수의 절댓값이 1 / 2 이상",
        load: "근의 절댓값 12 이하",
        each: () =>
          pick(
            makes(
              "real-pairs-from-square-sum-and-sum-plus-product",
              grid(nonzero(5), span(-12, 12), span(-12, 12)),
            ),
            "square-sum-plus-product",
          ),
        same: bySlots("real-pairs-from-square-sum-and-sum-plus-product"),
        count: 5,
      }),
      /* ── 응용 ── */
      "sum-of-products-over-four-pairs-after-cancelling-constants": more<
        [N[], N[], N, N, N]
      >({
        domain:
          "첫째 식 x²+bxy+cy²의 b는 -3~3, c는 ±1~3, 둘째 식 px²+qxy+ry²의 p는 1~2, q는 -3~3, r는 ±1~3, 주어진 해 (at, t)의 a는 ±1~3, t는 1~3",
        when: "상수항을 없앤 식이 정수 계수의 두 일차식으로 나누어지고, 두 경우 모두 실수인 해가 있다(풀이 함수가 확인한다).",
        branch: "y^2의 값이 모두 정수 / 분수가 있음",
        load: "계수의 절댓값 3 이하",
        each: () =>
          pick(
            seated(
              wide(
                "sum-of-products-over-four-pairs-after-cancelling-constants",
                monic(span(-3, 3), nonzero(3)).flatMap((Q1) =>
                  forms3([1, 2], span(-3, 3), nonzero(3)).flatMap((Q2) =>
                    grid(nonzero(3), span(1, 3)).map(
                      ([a, t]) => [Q1, Q2, a, t, 0] as [N[], N[], N, N, N],
                    ),
                  ),
                ),
                "four-pairs-products",
              ).map((a) => a.slice(0, 4) as [N[], N[], N, N]),
            ),
            "four-pairs-products",
          ),
        audit: lone(
          "sum-of-products-over-four-pairs-after-cancelling-constants",
        ),
        same: bySlots(
          "sum-of-products-over-four-pairs-after-cancelling-constants",
        ),
        count: 5,
      }),
      "square-sum-for-real-pairs-of-symmetric-system": more<[N, N, N]>({
        domain: "실수인 해가 나오는 경우의 x+y=u1은 -8~8, xy=v1은 -15~15",
        when: "한 경우에서만 실수인 해가 나온다(풀이 함수가 확인한다).",
        branch: "실수인 해가 무리수 / 정수",
        load: "v1의 절댓값 15 이하",
        each: () =>
          pick(
            seated(
              makes(
                "square-sum-for-real-pairs-of-symmetric-system",
                grid(span(-8, 8), span(-15, 15), [0]),
              ),
            ).map(([u, v, , s]) => [u, v, s] as [N, N, N]),
            "symmetric-square-sum",
          ),
        audit: lone("square-sum-for-real-pairs-of-symmetric-system"),
        same: bySlots("square-sum-for-real-pairs-of-symmetric-system"),
        count: 5,
      }),
      "product-of-y-after-scaling-to-cancel-squares": more<
        [N[], N, N, N, N, N, N, N]
      >({
        domain:
          "이차항 x²+bxy+cy²의 b, c는 ±1~2, 곱하는 수 s는 2~3, 더하는 일차식의 배수 t는 ±1~2, 둘째 식의 일차항 d, e는 -2~2, 일차식 x=py+r의 p는 ±1~2, r는 -2~2, 우변 c는 -6~8",
        when: "대입한 이차방정식이 서로 다른 두 실근을 갖고 두 식이 인수분해되지 않는다(풀이 함수가 확인한다).",
        branch: "해가 유리수 / 무리수",
        load: "표본 8000",
        each: () =>
          pick(
            makes(
              "product-of-y-after-scaling-to-cancel-squares",
              sample(8000, "scaling-product-y", [
                nonzero(2),
                nonzero(2),
                [2, 3],
                nonzero(2),
                span(-2, 2),
                span(-2, 2),
                nonzero(2),
                span(-2, 2),
                span(-6, 8),
              ]).map(
                ([b, c, s, t, d, e, p, r, k]) =>
                  [[1, b, c], s, t, d, e, p, r, k] as [
                    N[],
                    N,
                    N,
                    N,
                    N,
                    N,
                    N,
                    N,
                  ],
              ),
            ),
            "scaling-product-y",
          ),
        // 검토 53: «y₁y₂=0/5=0» 처럼 0 의 분수를 쓰지 않는다.
        patch: (item) =>
          retextBy(item, /=\\dfrac\{0\}\{\d+\}=0\$/g, () => "=0$"),
        same: bySlots("product-of-y-after-scaling-to-cancel-squares"),
        count: 5,
      }),
      "perimeter-of-right-triangle-from-hypotenuse-and-area": more<[N, N]>({
        domain: "빗변 c는 5~30, 두 직각변의 합 s는 c+1~2c",
        when: "넓이가 정수이고 직각삼각형이 있다(풀이 함수가 확인한다).",
        branch: "빗변의 길이가 홀수 / 짝수",
        load: "c 30 이하",
        each: () =>
          pick(
            makes(
              "perimeter-of-right-triangle-from-hypotenuse-and-area",
              grid(span(5, 30), span(6, 60)).filter(
                ([c, s]) => s > c && s < 2 * c,
              ),
            ),
            "hypotenuse-area",
          ),
        // 길이를 배수로 늘린 것은 한 문항이다(넓이는 제곱으로 준다).
        same: keys((c: N, s: N) => [
          `ph:${reduceLen([c], [(s * s - c * c) / 4])}`,
        ]),
        count: 5,
      }),
      "all-pairs-after-cancelling-constants": more<[N[], N[], N, N]>({
        domain:
          "첫째 식 x²+bxy+cy²의 b는 -3~3, c는 ±1~4, 둘째 식 px²+qxy+ry²의 p는 1~2, q는 -3~3, r는 ±1~4, 주어진 해 (at, t)의 a는 ±1~5, t는 1~3",
        when: "상수항을 없앤 식이 정수 계수의 두 일차식으로 나누어지고 해가 모두 정수다(풀이 함수가 확인한다).",
        branch: "두 일차식의 기울기 부호가 다름 / 같음",
        load: "계수의 절댓값 5 이하",
        each: () =>
          wide(
            "all-pairs-after-cancelling-constants",
            monic(span(-3, 3), nonzero(4)).flatMap((Q1) =>
              forms3([1, 2], span(-3, 3), nonzero(4)).flatMap((Q2) =>
                grid(nonzero(5), span(1, 3)).map(
                  ([a, t]) => [Q1, Q2, a, t] as [N[], N[], N, N],
                ),
              ),
            ),
            "cancel-constants-all",
          ),
        // 검토 55(내용 56): 기준 1 · 2 의 흔한 오류를 실수인 다른 해에 이르는 것으로 고르고 얻은 식을 적는다. 검토 55 · 59(내용 56 · 55):
        // 두 식을 바로 빼는 길을 기준 1 ~ 3 의 허용 풀이에 이어 적는다(`x21slips.ts`).
        test: (...a) =>
          !cancelConstantsSlips(...a) &&
          "흔한 오류가 실수인 다른 해에 이르지 않음",
        patch: (item, ...a) => {
          const s = cancelConstantsSlips(...a);
          if (!s) return item;
          let out = remark(remark(item, 1, 3, s.one.text), 2, 3, s.two.text);
          const direct = cancelConstantsDirect(...a);
          if (direct) direct.forEach((t, i) => (out = addAlt(out, i + 1, t)));
          return out;
        },
        same: bySlots("all-pairs-after-cancelling-constants"),
        count: 5,
      }),
      /* ── 심화하 ── */
      "count-of-integer-constants-for-real-pairs": more<[N, N, N, N, N]>({
        domain:
          "x²+y²=ak+b의 a는 1~4, b는 -12~12, xy=ck+d의 c는 ±1~4, d는 -12~12",
        when: "a+2c>0, a-2c<0이고 두 끝이 정수다(풀이 함수가 확인한다).",
        branch: "k=0을 포함 / 포함하지 않음",
        load: "계수의 절댓값 12 이하",
        // 오답이 정답 근처의 개수뿐이라 정답이 가운데에 몰린다 — 자리별로 번갈아 고른다.
        each: () =>
          byAt(
            "count-of-integer-constants-for-real-pairs",
            makes(
              "count-of-integer-constants-for-real-pairs",
              pick(
                seated(
                  grid(
                    span(1, 4),
                    span(-12, 12),
                    nonzero(4),
                    span(-12, 12),
                  ).filter(([a, b, c, d]) => {
                    const [p1, q1] = [a + 2 * c, a - 2 * c];
                    if (!(p1 > 0 && q1 < 0)) return false;
                    const [L, H] = [-(b + 2 * d) / p1, -(b - 2 * d) / q1];
                    return Number.isInteger(L) && Number.isInteger(H) && L < H;
                  }),
                ),
                "integer-constants-count",
                400,
              ),
            ),
          ),
        audit: lone("count-of-integer-constants-for-real-pairs"),
        // 검토 70 ① · 71 ②(내용 73 · 69): «(x+y)²−xy 로 잘못 바꾸어» 만으로는 보기의 값이 정해지지 않는다 — 이어진 계산까지 적는다.
        patch: (item, a, b, c, d) =>
          rewrong(
            item,
            "$x^2+y^2=(x+y)^2-xy$로 잘못 바꾸어 계산했다.",
            `$x^2+y^2=(x+y)^2-xy$로 잘못 바꾸어 $(x+y)^2=${linT(a + c, b + d, "k")}$로 놓고, $(x-y)^2=(x+y)^2-4xy=${linT(a - 3 * c, b - 3 * d, "k")}$로 이어 계산했다.`,
          ),
        same: byFamily("count-of-integer-constants-for-real-pairs"),
        count: 5,
      }),
      "constant-for-single-pair-after-cancelling-squares": more<
        [N[], N, N, N, N, N, N, N]
      >({
        domain:
          "이차항 Ax²+Bxy+Cy²의 A는 1~2, B는 -1~1, C는 0~1, 첫째 식의 일차항 d1, 둘째 식의 d2는 -3~3, y의 계수 e2는 -3~2(e1=e2+1), 상수 c1, c2는 -4~4",
        when: "빼서 얻은 일차식을 넣은 이차방정식의 x²의 계수가 양수이고 k가 정수다(풀이 함수가 확인한다).",
        branch: "중근이 양수 / 음수",
        load: "표본 30000",
        each: () =>
          pick(
            seated(
              makes(
                "constant-for-single-pair-after-cancelling-squares",
                sample(30000, "single-pair-cancel", [
                  [1, 2],
                  span(-1, 1),
                  [0, 1],
                  span(-3, 3),
                  span(-3, 2),
                  span(-4, 4),
                  span(-3, 3),
                  span(-4, 4),
                ]).map(
                  ([A, B, C, d1, e2, c1, d2, c2]) =>
                    [[A, B, C], d1, e2 + 1, c1, d2, e2, c2, 0] as [
                      N[],
                      N,
                      N,
                      N,
                      N,
                      N,
                      N,
                      N,
                    ],
                ),
              ).map((a) => a.slice(0, 7) as [N[], N, N, N, N, N, N]),
            ),
            "single-pair-cancel",
            400,
          ),
        audit: lone("constant-for-single-pair-after-cancelling-squares"),
        // 검토 64 ~ 68: 서로 다른 두 근의 부호가 같은 경우를 말하지 않았다 — 판별식이 양수이고 상수항이 양수인 범위에서 두 근의 합의
        // 부호로 양수인 근의 개수를 적는다. 검토 68(내용 67): 빼서 얻은 식이 y=-5 그대로면 «곧 y=-5» 를 되풀이하지 않는다.
        patch: (item, Q, d1, _e1, c1, d2, e2, c2) => {
          const [A, B, C] = Q as N[];
          const [al, m0] = [d1 - d2, c1 - c2];
          const L = A - B * al + C * al * al;
          const b = (B - 2 * C * al) * m0 + d2 - e2 * al;
          const c0 = C * m0 * m0 + e2 * m0 - c2;
          const kD = c0 - (b * b) / (4 * L);
          const sum = -b / L;
          const same = `또 $${ft(kD)}<k<${c0}$이면 두 근의 부호가 같고, 두 근의 합 $${ft(sum)}$이 ${
            sum > 0
              ? "양수이므로 양수인 근이 두 개이다"
              : "음수이므로 양수인 근이 없다"
          }.`;
          const out = retextBy(
            item,
            /이므로 양수인 근이 (하나이다|없다)\.$/,
            (all) => `${all} ${same}`,
          );
          return retextBy(
            out,
            /\$y=(-?\d+)\$, 곧 \$y=(-?\d+)\$/g,
            (all, u, v) => (u === v ? `$y=${u}$` : all),
          );
        },
        same: byFamily("constant-for-single-pair-after-cancelling-squares"),
        count: 5,
      }),
      "cube-difference-for-real-pair-with-larger-x": more<[N, N]>({
        domain: "실수인 해가 나오는 경우의 x+y=u1은 -12~12, xy=v1은 -30~30",
        when: "한 경우에서만 실수인 해가 나온다(풀이 함수가 확인한다).",
        branch: "x-y가 유리수 / 무리수",
        load: "v1의 절댓값 30 이하",
        each: () =>
          pick(
            makes(
              "cube-difference-for-real-pair-with-larger-x",
              grid(span(-12, 12), span(-30, 30)),
            ),
            "cube-difference",
          ),
        same: bySlots("cube-difference-for-real-pair-with-larger-x"),
        count: 5,
      }),
      "area-of-rectangle-from-two-changed-rectangles": more<[N, N, N, N, N, N]>(
        {
          domain:
            "처음 가로 x, 세로 y는 3~12, 바꾸는 길이 a, b, c는 1~4, d=a+c-b는 1~5",
          when: "길이가 되는 해가 하나다(풀이 함수가 확인한다).",
          branch: "세로가 더 긺 / 가로가 더 긺",
          load: "길이 12 이하",
          each: () =>
            pick(
              makes(
                "area-of-rectangle-from-two-changed-rectangles",
                grid(
                  span(3, 12),
                  span(3, 12),
                  span(1, 4),
                  span(1, 4),
                  span(1, 4),
                )
                  .map(
                    ([x, y, a, b, c]) =>
                      [x, y, a, b, c, a + c - b] as [N, N, N, N, N, N],
                  )
                  .filter(([, , , , , d]) => d >= 1 && d <= 5),
              ),
              "two-changed-rectangles",
            ),
          // 길이를 모두 배수로 늘린 것은 한 문항이다.
          same: keys((x: N, y: N, a: N, b: N, c: N, d: N) => [
            `cr:${reduceLen([x, y, a, b, c, d])}`,
          ]),
          count: 5,
        },
      ),
      "constants-and-other-pair-from-given-pair": more<[N[], N, N, N, N, N, N]>(
        {
          domain:
            "이차항 Ax²+Bxy+Cy²의 A는 1~2, B는 ±1, C는 ±1~2, 주어진 해 (x0, m)의 x0, m은 ±1~3, 일차항 a, p는 -4~4, q, b는 -3~3",
          when: "m의 다른 값이 정수이고 부호가 달라 버려지며, 나머지 해가 정수다(풀이 함수가 확인한다).",
          branch: "양수인 m을 고름 / 음수인 m을 고름",
          load: "표본 40000",
          each: () =>
            pick(
              makes(
                "constants-and-other-pair-from-given-pair",
                sample(40000, "given-pair-constants", [
                  [1, 2],
                  [1, -1],
                  nonzero(2),
                  nonzero(3),
                  nonzero(3),
                  span(-4, 4),
                  span(-4, 4),
                  span(-3, 3),
                  span(-3, 3),
                ]).map(
                  ([A, B, C, x0, y0, a, p, q, b]) =>
                    [[A, B, C], x0, y0, a, p, q, b] as [N[], N, N, N, N, N, N],
                ),
              ),
              "given-pair-constants",
            ),
          // 첫째 식의 ax 앞 부호를 바꾸어도 같은 답이 나오는 조건(a = 0 등)을 버린다(변조 시험).
          audit: firm("constants-and-other-pair-from-given-pair"),
          // a를 정한 연립방정식의 열쇠
          same: keys((Q: N[], x0: N, y0: N, a: N, p: N, q: N, b: N) => {
            const Q0 = atQ(Q, x0, y0);
            return [
              systemKey([
                `${xy([...Q, a, p, 0])}=${Q0 + a * x0 + p * y0}`,
                `${xy([...Q, q, b, 0])}=${Q0 + q * x0 + b * y0}`,
              ]),
            ];
          }),
          // 검토 88 ~ 92(내용 92 ~ 96): 기준 3 의 흔한 오류를 둘째 식에 넣어 실근이 나오는 것으로(`otherPairSlip`). 일차식이 y=(수)이면
          // «x 에 대하여 풀어» 는 할 수 없는 풀이라 빼고, «x(-1)» · «0×3-1» 같은 틀의 군더더기와 «y=1, 곧 y=1» 의 되풀이를 걷는다.
          test: (...a) =>
            !otherPairSlip(...a) && "흔한 오류가 실수인 다른 해에 이르지 않음",
          patch: (item, Q, x0, y0, a, p, q, b) => {
            const s = otherPairSlip(Q, x0, y0, a, p, q, b);
            let out = s ? remark(item, 3, 3, s.text) : item;
            out = retextBy(
              out,
              /\$y=(-?\d+)\$, 곧 \$y=(-?\d+)\$/g,
              (all, u, v) => (u === v ? `$y=${u}$` : all),
            );
            if (a - q !== 0) return out;
            // 빼서 얻은 일차식이 y=(수)
            out = remark(
              out,
              3,
              2,
              "얻은 $y$의 값을 첫째 식에 대입해도 같은 해를 얻는다.",
            );
            out = retextBy(
              out,
              / 일차식을 \$x\$에 대하여 풀었으면 [^.]*\.$/,
              () => "",
            );
            out = retextBy(
              out,
              /^이것을 둘째 식에 대입하면 \$[^$]*\$이다\.$/,
              () => "이 $y$의 값을 둘째 식에 대입한다.",
            );
            return retextBy(
              out,
              /\$y=0\\times \(?-?\d+\)?(?:[+-]\d+)?=(-?\d+)\$이므로/g,
              (_all, v) => `$y=${v}$이므로`,
            );
          },
          count: 5,
        },
      ),
      "three-real-pairs-with-equal-coordinates": more<[N, N, N]>({
        domain: "같은 두 수 s는 ±1~5, 계수 m은 -6~8, nn은 -4~6",
        when: "실수인 해가 세 쌍이고 식이 인수분해되지 않는다(풀이 함수가 확인한다).",
        branch: "같은 두 수가 양수 / 음수",
        load: "계수의 절댓값 8 이하",
        each: () =>
          pick(
            makes(
              "three-real-pairs-with-equal-coordinates",
              grid(nonzero(5), span(-6, 8), span(-4, 6)),
            ),
            "three-equal",
          ),
        same: bySlots("three-real-pairs-with-equal-coordinates"),
        // 연립방정식 열쇠로 거르면 공개 밖에 남는 조건이 다섯이고, 공개와 함께 갈래 상한(절반)에 닿아 셋까지다.
        count: 3,
      }),
      /* ── 심화중 ── */
      "sum-for-real-pair-with-signed-x-after-scaling-constants": more<
        [N[], N, N[], N, N, N]
      >({
        domain:
          "첫째 식 x²+bxy+cy²의 b는 -4~4, c는 ±1~6, 둘째 식 px²+qxy+ry²의 p는 1~2, q는 -4~5, r는 -6~3, 상수항 c1은 1~12, c2는 2~12, x의 부호 ±1",
        when: "두 식에 모두 수를 곱해야 상수항이 없어지고, x의 부호 조건이 답을 정한다(풀이 함수가 확인한다).",
        branch: "x, y의 부호가 같은 경우의 해를 고름 / 다른 경우의 해를 고름",
        load: "표본 40000",
        each: () =>
          pick(
            seated(
              makes(
                "sum-for-real-pair-with-signed-x-after-scaling-constants",
                sample(40000, "signed-x-scaling", [
                  span(-4, 4),
                  nonzero(6),
                  span(1, 12),
                  [1, 2],
                  span(-4, 5),
                  [-6, -5, -4, -3, -2, -1, 1, 2, 3],
                  span(2, 12),
                  [1, -1],
                ]).map(
                  ([b, c, c1, p, q, r, c2, px]) =>
                    [[1, b, c], c1, [p, q, r], c2, px, 0] as [
                      N[],
                      N,
                      N[],
                      N,
                      N,
                      N,
                    ],
                ),
              ).map((a) => a.slice(0, 5) as [N[], N, N[], N, N]),
            ),
            "signed-x-scaling",
          ),
        audit: lone("sum-for-real-pair-with-signed-x-after-scaling-constants"),
        // 검토 96 ③(내용 101): «y² 의 값을 y 의 값으로» 를 적힌 대로 읽으면 y=1/4 에서 x>0 이 되어 보기의 값이 안 나온다 —
        // 고른 경우와 부호를 적는다(보기의 값은 그대로).
        patch: (item, Q1, c1, Q2, c2, px) => {
          const cut = noConstant(Q1 as N[], c1 as N, Q2 as N[], c2 as N);
          const cs = cut.lines.map((t) => {
            const y2 = (c1 as N) / kOf(Q1 as N[], t);
            return {
              t,
              y2,
              v: (t + 1) * Math.sign(t * (px as N)) * Math.sqrt(y2),
            };
          });
          const pick = Math.abs(cs[0].v) < Math.abs(cs[1].v) ? cs[0] : cs[1];
          const yw = Math.sign(pick.t * (px as N)) * pick.y2;
          return rewrong(
            item,
            "$y^2$의 값을 $y$의 값으로 썼다.",
            `$${lineT(pick.t)}$인 경우에서 $y^2=${ft(pick.y2)}$을 $y=${ft(yw)}$로 잘못 구하여 $x+y=${ft((pick.t + 1) * yw)}$를 얻었다.`,
          );
        },
        same: bySlots(
          "sum-for-real-pair-with-signed-x-after-scaling-constants",
        ),
        count: 5,
      }),
      "sum-of-products-of-coordinates-with-constant-from-product-condition":
        more<[N[], N[], N, N, N, N]>({
          domain:
            "첫째 식 x²+bxy+cy²+dx+ey=0의 b는 -3~3, c는 ±1~2, d는 -3~5, e는 -3~4, 둘째 식은 이차항을 s2배(2~3) 한 것에 일차항 -1~5, -1~4, 곱의 조건 P0는 1~4",
          when: "n의 두 값 가운데 하나만 서로 다른 두 실수인 해를 주고 k가 정수다(풀이 함수가 확인한다).",
          branch: "큰 n의 값을 고름 / 작은 n의 값을 고름",
          load: "표본 40000",
          each: () =>
            pick(
              seated(
                makes(
                  "sum-of-products-of-coordinates-with-constant-from-product-condition",
                  sample(40000, "product-condition", [
                    span(-3, 3),
                    nonzero(2),
                    span(-3, 5),
                    span(-3, 4),
                    [2, 3],
                    span(-1, 5),
                    span(-1, 4),
                    span(1, 4),
                  ]).map(
                    ([b, c, d, e, s2, d2, e2, P0]) =>
                      [
                        [1, b, c, d, e, 0],
                        [s2, s2 * b, s2 * c, d2, e2],
                        1,
                        s2,
                        P0,
                        0,
                      ] as [N[], N[], N, N, N, N],
                  ),
                ).map((a) => a.slice(0, 5) as [N[], N[], N, N, N]),
              ),
              "product-condition",
            ),
          audit: lone(
            "sum-of-products-of-coordinates-with-constant-from-product-condition",
          ),
          same: byFamily(
            "sum-of-products-of-coordinates-with-constant-from-product-condition",
          ),
          count: 5,
        }),
      "area-of-rectangle-from-diagonal-and-area-after-lengthening-and-shortening":
        more<[N, N, N]>({
          domain:
            "대각선 d는 5~15, 늘이고 줄이는 길이 a는 1~6, 바꾼 넓이 S는 1~40",
          when: "넓이가 양수인 경우가 하나이고 두 변의 길이는 무리수다(풀이 함수가 확인한다).",
          branch: "버리는 경우의 xy가 음수 / 0",
          load: "S 40 이하",
          each: () =>
            pick(
              makes(
                "area-of-rectangle-from-diagonal-and-area-after-lengthening-and-shortening",
                grid(span(5, 15), span(1, 6), span(1, 40)),
              ),
              "diagonal-lengthening",
            ),
          same: keys((d: N, a: N, S: N) => [`dl:${reduceLen([d, a], [S])}`]),
          // 검토 106 ~ 110: «한 근은 양수, 다른 한 근은 음수이다. 따라서 x>0, y>0» 은 바로 따라 나오지 않는다(x 가 음의 근이면
          // x<0, y<0) — 어느 근을 x 로 놓는지 적는다.
          patch: (item) =>
            retextBy(
              item,
              /따라서 \$x>0\$, \$y>0\$이고,/g,
              () =>
                "양수인 근을 $x$, 음수인 근을 $-y$로 놓으면 $x>0$, $y>0$이고(반대로 놓으면 $x<0$, $y<0$이라 길이가 될 수 없다),",
            ),
          count: 5,
        }),
      "sum-of-constants-for-exactly-two-real-pairs": more<[N, N, N, N]>({
        domain:
          "x²+xy+y²=ak+b의 a는 -2~3(0 제외), b는 -8~8, xy=ck+d의 c는 ±1~2, d는 -6~6",
        when: "한 쪽이 0일 때 다른 쪽이 양수이고, 해가 두 쌍인 k가 둘이다(풀이 함수가 확인한다).",
        branch: "x+y=0인 경우의 k가 더 작음 / 더 큼",
        load: "계수의 절댓값 8 이하",
        each: () =>
          pick(
            makes(
              "sum-of-constants-for-exactly-two-real-pairs",
              grid([-2, -1, 1, 2, 3], span(-8, 8), nonzero(2), span(-6, 6)),
            ),
            "exactly-two-real",
            400,
          ),
        audit: firm("sum-of-constants-for-exactly-two-real-pairs"),
        same: byFamily("sum-of-constants-for-exactly-two-real-pairs"),
        count: 5,
      }),
      "range-of-constant-for-four-real-pairs": more<[N, N, N, N]>({
        domain:
          "x²-xy+y²=ak+b의 a는 ±1~2, b는 -4~10, xy=ck+d의 c는 1~3, d는 -6~6",
        when: "범위의 두 끝이 정수이고 닫혀 있다(풀이 함수가 확인한다).",
        branch: "k=0을 포함 / 포함하지 않음",
        load: "계수의 절댓값 10 이하",
        each: () =>
          pick(
            makes(
              "range-of-constant-for-four-real-pairs",
              grid(nonzero(2), span(-4, 10), span(1, 3), span(-6, 6)).filter(
                ([a, , c]) => (a + 2 * c) * (a - 2 * c) < 0,
              ),
            ),
            "four-real-range",
            400,
          ),
        audit: firm("range-of-constant-for-four-real-pairs"),
        same: byFamily("range-of-constant-for-four-real-pairs"),
        // 검토 121 ~ 125: 판별식 u²-4v>0 만으로는 u²>0 이 빠진다(121 에서 k≤0 이 들어온다).
        patch: (item) =>
          retextBy(
            item,
            /\$u\^2-4v\$를 판별식으로 보고 서로 다른 두 실근을 가질 조건으로 따져도 된다\./g,
            () =>
              "$u^2-4v$를 판별식으로 보고 서로 다른 두 실근을 가질 조건으로 따져도 된다. 이때 $u^2>0$(곧 $u\\ne 0$)인 조건도 함께 따져야 한다.",
          ),
        count: 5,
      }),
      "legs-of-right-triangle-from-perimeter-and-area": more<[N, N]>({
        domain: "빗변 c는 5~30, 두 직각변의 합 s는 c+1~2c",
        when: "넓이가 정수이고 직각삼각형이 있다(풀이 함수가 확인한다).",
        branch: "두 직각변이 정수 / 무리수",
        load: "c 30 이하",
        each: () =>
          pick(
            makes(
              "legs-of-right-triangle-from-perimeter-and-area",
              grid(span(5, 30), span(6, 60)).filter(
                ([c, s]) => s > c && s < 2 * c,
              ),
            ),
            "perimeter-area-legs",
          ),
        same: keys((c: N, s: N) => [
          `lp:${reduceLen([c + s], [(s * s - c * c) / 4])}`,
        ]),
        // 검토 116 ~ 120: 기준 1 의 대안 «빗변을 문자로 두지 않고 … z 를 나타내도» 는 앞뒤가 어긋났고, x+y 를 바로 구한 풀이는 기준 2 에서
        // 볼 것이 없었다. 기준 2 의 흔한 오류는 끝까지 가 실수인 두 직각변이 나오는 것으로(`legsSlip`).
        test: (c, s) =>
          !legsSlip(c, s) && "흔한 오류가 실수인 다른 답에 이르지 않음",
        patch: (item, c, s) => {
          const [L, S] = [c + s, (s * s - c * c) / 4];
          let out = remark(
            item,
            1,
            2,
            `빗변을 $${L}-(x+y)$로 나타내어 $x+y$를 한 문자로 놓아도 된다.`,
          );
          out = addAlt(
            out,
            2,
            `$x+y=u$로 놓고 $(${L}-u)^2=u^2-${4 * S}$에서 $u=${s}$를 바로 구해도 된다(이 길이면 다음 기준의 $x+y$도 함께 얻는다).`,
          );
          const slip = legsSlip(c, s);
          return slip ? remark(out, 2, 3, slip.text) : out;
        },
        count: 5,
      }),
      /* ── 심화상 ── */
      "sum-of-constants-from-common-positive-pair-of-two-systems": more<
        [N[], N, N[], N, N, N, N]
      >({
        domain:
          "상수항을 없앤 식 (x-ry)(x-sy)의 r는 2~3, s는 -3~-1, 공통인 해의 y는 1~2, 첫째 식 px²+qxy+uy²의 p는 1~3, q는 -5~3, u는 ±1~6, 둘째 식은 (α×첫째 식+λ×(x-ry)(x-sy))÷β(α, β는 2~5의 서로소, λ는 ±1~6), 일차식의 a는 ±1~3, b는 -5~4(0 제외)",
        when: "둘째 식의 계수가 정수이고 첫째 식의 상수항이 β의 배수다(두 식에 모두 수를 곱해야 상수항이 없어진다). 나머지는 풀이 함수가 확인한다.",
        branch: "상수항을 없앤 식에 xy항이 있음 / 없음",
        load: "만든 조건 가운데 3000",
        each: () => {
          const out: [N[], N, N[], N, N, N, N][] = [];
          // r = 1 이면 공통인 해가 x = y 라, 오답 «bx-ay를 bx+ay로 옮겨 적음»의 두 식이 모순이 되어 그 값에 이르지 않는다.
          for (const r of [2, 3, 4])
            for (const s of span(-4, -1))
              for (const y0 of [1, 2])
                for (const p of span(1, 3))
                  for (const q of span(-5, 3))
                    for (const u of nonzero(6)) {
                      const Q1 = [p, q, u];
                      const c1 = atQ(Q1, r * y0, y0);
                      if (c1 <= 0) continue;
                      // 버리는 경우 x = sy 에서도 정수인 해가 나와야 그 해를 대입한 오답이 생긴다(오답 넷).
                      const K = atQ(Q1, s, 1);
                      if (
                        K <= 0 ||
                        c1 % K ||
                        !Number.isInteger(Math.sqrt(c1 / K))
                      )
                        continue;
                      const H = [1, -(r + s), r * s];
                      for (const al of span(2, 5))
                        for (const be of span(2, 5)) {
                          if (gcd(al, be) !== 1 || c1 % be) continue;
                          for (const la of nonzero(6)) {
                            const Q2 = Q1.map(
                              (v, i) => (al * v + la * H[i]) / be,
                            );
                            if (!Q2.every(Number.isInteger) || Q2[0] <= 0)
                              continue;
                            // 양변을 같은 수로 나눌 수 있는 식(2x²-2xy-8y²=16 등)은 두지 않는다.
                            const c2 = (al * c1) / be;
                            if (
                              [...Q1, c1].reduce(gcd) !== 1 ||
                              [...Q2, c2].reduce(gcd) !== 1
                            )
                              continue;
                            // a, b가 0이면 일차식의 한 항이 사라져 그 항의 부호를 바꾸어도 답이 같다(변조 시험).
                            for (const a of nonzero(3))
                              for (const b of [...nonzero(4), -5])
                                out.push([Q1, c1, Q2, (al * c1) / be, a, b, 0]);
                          }
                        }
                    }
          // 상수항을 없앤 식에 xy항이 없는 것(r + s = 0)은 두 식이 x → -x, y → -y 에 대칭이 되기 쉬워 오답 넷이 갈리는
          // 조건이 드물다(0.2%). 그 갈래는 미리 고르지 않고 전부 풀이 함수에 넣는다.
          const none = out.filter((v) => v[2][1] * v[1] === v[0][1] * v[3]);
          const some = out.filter((v) => v[2][1] * v[1] !== v[0][1] * v[3]);
          const key =
            "sum-of-constants-from-common-positive-pair-of-two-systems";
          return pick(
            seated(
              [
                ...makes(key, none),
                ...makes(key, pick(some, "common-positive:some", 1500)),
              ].map((a) => a.slice(0, 6) as [N[], N, N[], N, N, N]),
            ),
            "common-positive",
          );
        },
        audit: (...a: unknown[]) =>
          (
            lone(
              "sum-of-constants-from-common-positive-pair-of-two-systems",
            ) as (...v: unknown[]) => string | false
          )(...a) ||
          (
            firm(
              "sum-of-constants-from-common-positive-pair-of-two-systems",
            ) as (...v: unknown[]) => string | false
          )(...a),
        // 공통인 해를 정하는 두 이차식의 열쇠(a, b는 그 해에서 정해진다)
        same: slotKey(
          spec("sum-of-constants-from-common-positive-pair-of-two-systems"),
          (s) => [String(s[0]), String(s[2])],
        ),
        count: 5,
      }),
      "largest-plus-smallest-positive-coordinate-sum-as-product-constant-varies":
        more<[N, N, N, N]>({
          domain:
            "첫째 식 ax²+bxy+ay²=A의 a는 1~2, b는 -3~8, A는 1~40, k의 범위의 끝 g는 -12~12",
          when: "판별식의 끝과 주어진 범위의 끝에서 x+y가 양의 정수이고, 한쪽 끝만 넣어서는 답이 나오지 않는다(풀이 함수가 확인한다).",
          branch: "u^2이 k가 클수록 커짐 / k가 작을수록 커짐",
          load: "A 40 이하",
          each: () =>
            pick(
              makes(
                "largest-plus-smallest-positive-coordinate-sum-as-product-constant-varies",
                grid([1, 2], span(-3, 8), span(1, 40), span(-12, 12)),
              ),
              "largest-plus-smallest",
              400,
            ),
          audit: firm(
            "largest-plus-smallest-positive-coordinate-sum-as-product-constant-varies",
          ),
          // 첫째 식과 xy=k의 열쇠에 범위의 끝을 붙인다.
          same: keys((a: N, b: N, A: N, g: N) => [
            `${g}|${familyKey([`${xy([a, b, a, 0, 0, 0])}=${A}`, "xy=k"])}`,
          ]),
          count: 5,
        }),
      "sum-of-two-digit-numbers-from-digit-form-and-reversal-difference": more<
        [N, N]
      >({
        domain: "두 숫자 a>b, a는 1~9, b는 0~a-1",
        when: "두 조건 가운데 하나를 빼면 답이 달라진다(풀이 함수가 확인한다).",
        branch: "두 경우 모두 두 자리 자연수 / 한 경우는 십의 자리의 숫자가 0",
        load: "한 자리 숫자",
        each: () =>
          pick(
            makes(
              "sum-of-two-digit-numbers-from-digit-form-and-reversal-difference",
              grid(span(1, 9), span(0, 8)).filter(([a, b]) => b < a),
            ),
            "digit-reversal",
          ),
        same: keys((a: N, b: N) => [`dr:${a},${b}`]),
        // 검토 136 · 138 · 140: 일의 자리가 0 인 수(80)의 바꾼 수 08 을 8 로 본다는 말과 차의 확인이 없었다.
        patch: (item) =>
          retextBy(item, /\$y=0\$이므로 이 수는 \$(\d+)\$이고,/g, (_all, v) => {
            const [N, x] = [Number(v), Number(v) / 10];
            return `$y=0$이므로 이 수는 $${N}$이고(바꾼 수 $0${x}$은 $${x}$로 보아 $${N}-${x}=${N - x}$이다),`;
          }),
        count: 5,
      }),
      "constants-and-pairs-for-single-solution-with-moving-line": more<
        [N[], N, N, N, N]
      >({
        domain:
          "이차항 Ax²+Bxy+Cy²의 A는 1~2, B는 -3~3, C는 1~2, 빼서 얻은 일차식의 x의 계수 al은 -3~3, 둘째 식의 일차항 d2는 -5~5, e2는 -4~4, 우변 c는 -10~6",
        when: "해가 한 쌍인 정수 k가 둘이고 그때의 해가 정수다(풀이 함수가 확인한다).",
        branch: "빼서 얻은 일차식에 x가 있음 / 없음",
        load: "표본 4000",
        each: () =>
          pick(
            makes(
              "constants-and-pairs-for-single-solution-with-moving-line",
              sample(4000, "moving-line", [
                [1, 2],
                span(-3, 3),
                [1, 2],
                span(-3, 3),
                span(-5, 5),
                span(-4, 4),
                span(-10, 6),
              ]).map(
                ([A, B, C, al, d2, e2, c]) =>
                  [[A, B, C], al, d2, e2, c] as [N[], N, N, N, N],
              ),
            ),
            "moving-line",
            400,
          ),
        audit: firm("constants-and-pairs-for-single-solution-with-moving-line"),
        // 검토 141: 기준 2 의 «(k+2)²=k²+4» 를 따라가면 실수인 k 가 없다 — 그럴 때만 끝까지 가는 오류로 바꾼다(`movingLineSlip`).
        test: (...a) => {
          const s = movingLineSlip(...a);
          return (
            !s.ok &&
            !s.text &&
            "기준 2 의 흔한 오류가 실수인 다른 k 에 이르지 않음"
          );
        },
        patch: (item, ...a) => {
          const s = movingLineSlip(...a);
          return s.text ? remark(item, 2, 3, s.text) : item;
        },
        same: byFamily(
          "constants-and-pairs-for-single-solution-with-moving-line",
        ),
        count: 5,
      }),
      "volume-of-box-from-height-diagonal-and-surface-area": more<[N, N, N, N]>(
        {
          domain: "밑면의 두 변 x≤y, 높이 h는 1~14, 대각선 d는 20 이하의 정수",
          when: "x²+y²+h²=d²이다(풀이 함수가 확인한다).",
          branch: "밑면이 정사각형이 아님 / 밑면이 정사각형",
          load: "d 20 이하",
          each: () =>
            pick(
              makes(
                "volume-of-box-from-height-diagonal-and-surface-area",
                grid(span(1, 14), span(1, 14), span(1, 14))
                  .filter(([x, y]) => x <= y)
                  .map(
                    ([x, y, h]) =>
                      [
                        x,
                        y,
                        h,
                        Math.round(Math.sqrt(x * x + y * y + h * h)),
                      ] as [N, N, N, N],
                  )
                  .filter(
                    ([x, y, h, d]) =>
                      d <= 20 && d * d === x * x + y * y + h * h,
                  ),
              ),
              "box-volume",
            ),
          // 밑면의 두 변을 맞바꾼 것과 길이를 배수로 늘린 것은 한 문항이다.
          same: keys((x: N, y: N, h: N, d: N) => [
            `bx:${reduceLen([Math.min(x, y), Math.max(x, y), h, d])}`,
          ]),
          // 밑면이 정사각형인 조건(대각선 20 이하)이 셋뿐이라 갈래 상한(절반)에 걸려 셋까지다.
          count: 3,
        },
      ),
    },
    KEEP,
    "HC10221",
  ),
  // 검토 12-24: 통합 유형 시범(x21mix.ts)은 등록에서 뺐다 — 넉넉한 단원이라 겹치는 판단을 더 두지 않는다.
  extra: keepSpecs(x21Extra, KEEP, "HC10221"),
  same: {},
};
