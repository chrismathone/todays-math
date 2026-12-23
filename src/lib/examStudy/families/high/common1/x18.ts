/**
 * HC10218(허근 ω의 성질 x³=±1) 확장 판 — 공개한 유형을 같은 판단 안에서 늘린다.
 *
 * 늘리는 기준(대장 msg_5b18ad2b60cd): 유형마다 다섯. 같은 판단의 묶음은 상수만 다른 것이므로 다섯을 넘기지 않고,
 * 문항 수는 유형 수로 늘린다. 갈래 이름은 공개한 `make`의 것을 그대로 쓴다(공개 포함 절반 · 같은 답 삼분의 일은
 * `pickMore`가 지킨다).
 *
 * 객관식은 조건마다 바라는 정답 자리 0~4를 붙여(`seated`) 내고, 공개한 `make`가 그 자리에 놓지 못하면(가장 가까운
 * 자리로 옮기면) 그 후보를 버린다. 한 조건이 같은 자리로 다섯 번 후보에 들어 고르기의 여섯 후보를 채우지 않게 한다.
 *
 * 개수 문제(«n의 개수», «모든 n의 합», «f(1)+…+f(N)»)는 끝 N만 바뀌므로, 답이 같은 두 N은 한 문항으로 본다
 * (`twin` = 답). 끝 N이 공개한 판의 N과 같은 갈래(3 · 6으로 나눈 나머지)이면 판단도 같다 — 다섯까지만 늘린다.
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-signed-power-statements-and-identity-for-all-naturals: ㄱ · ㄴ · ㄷ 세 진술의 일곱 수가 서로 묶여 있어,
 *   참 · 거짓이 고르게 갈리는 조건을 고르는 일이 새 구조를 짓는 일과 같다. 이번 판에서는 늘리지 않는다.
 * - sum-of-two-powers-for-cube-root-of-minus-one: 값(0, ±1, ±2)이 지수를 6으로 나눈 나머지로만 정해지고, 공개한
 *   다섯이 그 값을 나눠 써 같은 답 상한(삼분의 일)에 걸린다. 남는 후보는 정답 수가 발문의 지수에 들어 있다.
 * - sum-of-powers-and-conjugate-powers-for-minus-one: 값(0, ±1, ±2, ±3, ±4)이 두 지수를 6으로 나눈 나머지로만
 *   정해지고, 공개한 다섯이 «두 묶음의 부호가 같음» 갈래를 이미 절반까지 써 하나를 더하면 그 갈래가 절반을 넘는다.
 * - sum-of-even-powers-of-one-minus-root-and-conjugate: 공개한 지수 2~6이 이미 한 갈래(지수의 절반이 3의 배수가
 *   아님)에 셋을 써 그 갈래가 절반에 닿았고, 지수 9 이상은 답이 3⁹ 꼴(수만 단위)로 커져 계산 부담만 늘어난다.
 */
import { more, type HighCase, type HighExpansion } from "../spec";
import { c18 } from "./cubics";
import { grid, spread } from "./grid";
import { nonzero, seated, span } from "./xcubic";
import { x18Extra } from "./x18extra";

/** 공개한 유형 */
const PUB = new Map(c18.specs.map((s) => [s.key, s]));
/** 공개한 조건(유형 · 글) */
const PUBLISHED = new Set(c18.specs.flatMap((s) => s.args.map((a) => `${s.key}|${JSON.stringify(a)}`)));
/** 앞에서 n개(후보가 너무 많으면 고르는 단계가 모두 만들어 보느라 느리다. 섞은 뒤 앞의 것만 쓴다) */
const few = <T>(list: readonly T[], n = 400) => list.slice(0, n);
/** 보기의 값(정수 · 분수). 그 밖은 null */
function numOf(v: unknown): number | null {
  const t = String(v).replace(/\$/g, "").trim();
  if (/^-?\d+$/.test(t)) return Number(t);
  const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  return m ? (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3])) : null;
}
/** 앞에서부터 고른 오답 넷 가운데 정답보다 작은 것의 수(정답 자리). 값으로 읽을 수 없으면 null */
function placeOf(item: HighCase): number | null {
  const a = numOf(item.answer);
  if (a === null || !item.wrong) return null;
  const seen = new Set([a]);
  let below = 0;
  let k = 0;
  for (const w of item.wrong) {
    const v = numOf(w[0]);
    if (v === null) return null;
    if (seen.has(v)) continue;
    seen.add(v);
    if (v < a) below++;
    if (++k === 4) break;
  }
  return below;
}
/**
 * 객관식 확장 조건의 마지막 칸(바라는 자리)에 정답이 놓이지 않으면 버린다(던진다). 공개한 조건은 고르기가 갈래를
 * 세느라 다시 만들 뿐이므로 그대로 둔다.
 */
const seat =
  (key: string) =>
  (item: HighCase, ...args: unknown[]): HighCase => {
    if (PUBLISHED.has(`${key}|${JSON.stringify(args)}`)) return item;
    const want = args[args.length - 1];
    const at = placeOf(item);
    if (at !== null && at !== want) throw Error(`정답을 ${Number(want) + 1}번 자리에 둘 수 없습니다.`);
    return item;
  };
/** 공개한 `make`가 낸 답(개수 문제의 `twin`). 만들 수 없으면 조건 그대로 */
const answerOf =
  (key: string) =>
  (...args: unknown[]): string => {
    try {
      return PUB.get(key)!.make(...(args as never[])).answer;
    } catch {
      return JSON.stringify(args);
    }
  };
/**
 * 끝 N을 하나 늘려도 답이 같으면(늘린 수가 세는 수가 아니면) 끝 수가 답을 정하지 않는다 — 공개한 검산은 끝 수를
 * 중간값으로 보지 않으므로, 그런 끝은 고르지 않는다(변조 시험).
 */
const endMatters = (key: string) => (N: number) =>
  answerOf(key)(N) === answerOf(key)(N + 1) && "끝을 하나 늘려도 답이 같음";
/** 세 수의 차(평행이동 · 부호 · 차례를 지운 열쇠) — a²+b²+c²−ab−bc−ca는 셋의 차만으로 정해진다 */
const diffKey = (a: number, b: number, c: number) => {
  const s = [a, b, c].sort((u, v) => u - v);
  const d = [s[1] - s[0], s[2] - s[1]];
  return [d.join(","), [...d].reverse().join(",")].sort()[0];
};

export const x18: HighExpansion = {
  lesson: "HC10218",
  more: {
    /* ── 기본 ── */
    "power-sum-plus-constant-by-cycle": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 4~60, 더하는 수 c는 ±1~9, 정답 자리 0~4",
      when: "두 지수를 3으로 나눈 나머지가 모두 0이거나 1과 2이다(그래야 합이 실수).",
      branch: "나머지가 모두 0 / 1과 2 — 줄인 뒤 쓰는 식이 다르다",
      load: "지수 60 이하",
      each: () =>
        seated(
          few(
            spread(
              grid(span(4, 60), span(4, 60), nonzero(9)).filter(
                ([a, b]) => a < b && (a % 3 === 0 ? b % 3 === 0 : a % 3 + (b % 3) === 3),
              ),
              "x18-power-sum",
            ),
            300,
          ),
        ),
      twin: (a, b, c) => `${a % 3},${b % 3},${c}`,
      patch: seat("power-sum-plus-constant-by-cycle"),
      count: 5,
    }),
    "product-with-conjugate-shifted": more<[number, number]>({
      domain: "더하는 수 p는 ±2~20, 정답 자리 0~4",
      when: "p가 0, 1이면 한 인수가 ω 꼴이라 곱이 바로 나온다.",
      branch: "더하는 수가 홀수 / 짝수",
      load: "곱 p²−p+1이 400 이하",
      each: () => seated(spread([...span(2, 20), ...span(-20, -2)].map((p) => [p]), "x18-conj-shift")),
      twin: (p) => `${p}`,
      patch: seat("product-with-conjugate-shifted"),
      count: 5,
    }),
    "count-of-exponents-giving-one": more<[number]>({
      domain: "끝 N은 10~300",
      when: "답은 N을 3으로 나눈 몫이다.",
      branch: "3의 배수가 아닌 끝 / 3의 배수인 끝",
      load: "N 300 이하",
      each: () => spread(span(10, 300).map((N) => [N] as [number]), "x18-count-one"),
      twin: answerOf("count-of-exponents-giving-one"),
      count: 5,
    }),
    "product-of-three-term-and-its-conjugate-form": more<[number, number, number]>({
      domain: "세 계수 a, b, c는 ±1~5",
      when: "a²+b²+c²−ab−bc−ca는 세 수의 차로만 정해지므로, 차가 같은 두 조건은 한 문항으로 본다.",
      branch: "두 수씩 곱한 합이 양수 / 음수",
      load: "계수 5 이하",
      each: () => few(spread(grid(nonzero(5), nonzero(5), nonzero(5)), "x18-three-term"), 300),
      twin: (a, b, c) => diffKey(a, b, c),
      count: 5,
    }),
    /* ── 응용 ── */
    "real-coefficients-of-reduced-power-expression": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 4~30, 곱하는 수 p는 ±1~6, 정답 자리 0~4",
      when: "공개한 `make`가 m, n이 실수인 조건만 낸다.",
      branch: "나머지가 0인 지수가 있음 / 없음",
      load: "지수 30 이하",
      each: () =>
        seated(few(spread(grid(span(4, 30), span(4, 30), nonzero(6)).filter(([a, b]) => a !== b), "x18-reduced"), 300)),
      twin: (a, b, p) => `${a % 3},${b % 3},${p}`,
      patch: seat("real-coefficients-of-reduced-power-expression"),
      count: 5,
    }),
    "sum-of-reciprocals-of-shifted-root-and-conjugate": more<[number, number]>({
      domain: "더하는 수 p는 ±2~15, 정답 자리 0~4",
      when: "p=1이면 분모가 −ω²로 바뀌어 다른 판단이다.",
      branch: "더하는 수가 양수 / 음수",
      load: "분모 p²−p+1이 250 이하",
      each: () => seated(spread([...span(2, 15), ...span(-15, -2)].map((p) => [p]), "x18-reciprocal")),
      twin: (p) => `${p}`,
      patch: seat("sum-of-reciprocals-of-shifted-root-and-conjugate"),
      count: 5,
    }),
    "product-of-one-plus-consecutive-powers": more<[number]>({
      domain: "마지막 지수 N은 3의 배수 21~39",
      when: "N이 3의 배수여야 세 개씩 묶인다.",
      branch: "묶음의 수가 홀수 / 짝수",
      load: "답 2^(N/3)이 8192 이하",
      each: () => spread(span(7, 13).map((m) => [3 * m] as [number]), "x18-one-plus"),
      twin: answerOf("product-of-one-plus-consecutive-powers"),
      count: 5,
    }),
    "count-of-exponents-making-three-term-zero": more<[number]>({
      domain: "끝 N은 10~200",
      when: "답은 1~N에서 3의 배수가 아닌 수의 개수이다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 200 이하",
      each: () => spread(span(10, 200).map((N) => [N] as [number]), "x18-three-zero"),
      test: endMatters("count-of-exponents-making-three-term-zero"),
      twin: answerOf("count-of-exponents-making-three-term-zero"),
      count: 5,
    }),
    "quadratic-with-shifted-root-and-conjugate": more<[number, number]>({
      domain: "p는 ±1~6, 더하는 수 q는 ±1~6",
      when: "공개한 `make`가 실수인 계수를 내는 조건만 낸다.",
      branch: "더하는 수가 양수 / 음수",
      load: "계수 6 이하",
      each: () => spread(grid(nonzero(6), nonzero(6)), "x18-quad-shift"),
      count: 5,
    }),
    "remainder-of-power-polynomial-by-quadratic-factor": more<[number, number, number]>({
      domain: "두 지수 a>b는 3~30, 상수항 c는 ±1~9",
      when: "나머지가 상수가 아닌 조건(공개한 `make`가 거른다).",
      branch: "일차항의 계수가 양수 / 음수",
      load: "지수 30 이하",
      each: () => few(spread(grid(span(3, 30), span(3, 30), nonzero(9)).filter(([a, b]) => a > b), "x18-remainder"), 300),
      twin: (a, b, c) => `${a % 3},${b % 3},${c}`,
      count: 5,
    }),
    /* ── 심화하 ── */
    "sum-of-power-over-one-plus-double-power": more<[number, number]>({
      domain: "끝 N은 5~60, 정답 자리 0~4",
      when: "세 항씩 묶은 합과 남는 항으로 답이 정해진다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 60 이하",
      each: () => seated(spread(span(5, 60).map((N) => [N]), "x18-over-double")),
      twin: (N) => answerOf("sum-of-power-over-one-plus-double-power")(N, 0),
      patch: seat("sum-of-power-over-one-plus-double-power"),
      count: 5,
    }),
    "ordered-pairs-with-power-times-conjugate-power-one": more<[number, number]>({
      domain: "끝 N은 3~30, 정답 자리 0~4",
      when: "m≡n(mod 3)인 순서쌍의 개수이다.",
      branch: "끝을 3으로 나눈 나머지가 1 / 1이 아님",
      load: "N 30 이하",
      each: () => seated(spread(span(3, 30).map((N) => [N]), "x18-ordered-pairs")),
      twin: (N) => `${N}`,
      patch: seat("ordered-pairs-with-power-times-conjugate-power-one"),
      count: 5,
    }),
    "sum-of-squared-power-pairs-for-minus-one": more<[number]>({
      domain: "끝 N은 5~60",
      when: "여섯 항씩 같은 값이 되풀이된다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 60 이하",
      each: () => spread(span(5, 60).map((N) => [N] as [number]), "x18-squared-pairs"),
      twin: answerOf("sum-of-squared-power-pairs-for-minus-one"),
      count: 5,
    }),
    "conjugate-weighted-reciprocal-sum-for-minus-one": more<[number]>({
      domain: "더하는 수 p는 ±2~15",
      when: "p=±1이면 분모가 ω의 거듭제곱으로 바뀌어 다른 판단이다.",
      branch: "더하는 수가 양수 / 음수",
      load: "분모 p²+p+1이 250 이하",
      each: () => spread([...span(2, 15), ...span(-15, -2)].map((p) => [p] as [number]), "x18-weighted-recip"),
      twin: (p) => `${p}`,
      count: 5,
    }),
    "exponents-for-divisibility-by-quadratic-factor": more<[number]>({
      domain: "끝 N은 10~200",
      when: "n≡2(mod 3)인 n의 개수이다.",
      branch: "끝이 홀수 / 짝수",
      load: "N 200 이하",
      each: () => spread(span(10, 200).map((N) => [N] as [number]), "x18-divisible"),
      test: endMatters("exponents-for-divisibility-by-quadratic-factor"),
      twin: answerOf("exponents-for-divisibility-by-quadratic-factor"),
      count: 5,
    }),
    "real-pair-from-reciprocals-of-root-and-conjugate": more<[number, number]>({
      domain: "우변 p+qω의 p, q는 ±1~8",
      when: "공개한 `make`가 실수인 a, b를 내는 조건만 낸다.",
      branch: "실수부분이 양수 / 음수",
      load: "계수 8 이하",
      each: () => spread(grid(nonzero(8), nonzero(8)), "x18-real-pair"),
      count: 5,
    }),
    /* ── 심화중 ── */
    "count-where-one-plus-root-power-is-real": more<[number, number]>({
      domain: "끝 N은 20~150, 정답 자리 0~4",
      when: "1+ω=−ω²이므로 (1+ω)ⁿ이 실수인 것은 n이 3의 배수일 때이다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 150 이하",
      each: () => seated(spread(span(20, 150).map((N) => [N]), "x18-one-plus-real")),
      twin: (N) => answerOf("count-where-one-plus-root-power-is-real")(N, 0),
      patch: seat("count-where-one-plus-root-power-is-real"),
      count: 5,
    }),
    "fourth-power-sum-of-two-real-numbers-from-norm-and-sum": more<[number, number, number]>({
      domain: "합 s는 1~9, 곱의 식의 값 k는 1~60, 정답 자리 0~4",
      when: "두 실수가 있고(판별식 ≥ 0) 네제곱의 합이 정수이다(공개한 `make`가 거른다).",
      branch: "곱이 양수 / 음수",
      load: "k 60 이하",
      each: () => seated(spread(grid(span(1, 9), span(1, 60)), "x18-fourth-power")),
      twin: (s, k) => `${s},${k}`,
      patch: seat("fourth-power-sum-of-two-real-numbers-from-norm-and-sum"),
      count: 5,
    }),
    "remainder-by-quadratic-for-minus-one-evaluated": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 2~14, c는 ±1~6, 넣는 수 p는 ±1~5",
      when: "나머지가 상수가 아닌 조건(공개한 `make`가 거른다).",
      branch: "일차항의 계수가 양수 / 음수",
      load: "지수 14 이하",
      each: () => few(spread(grid(span(2, 14), span(1, 14), nonzero(6), nonzero(5)), "x18-remainder-minus"), 300),
      twin: (a, b, c, p) => `${a % 6},${b % 6},${c},${p}`,
      count: 5,
    }),
    "sum-of-exponents-where-power-and-conjugate-power-sum-is-minus-one": more<[number]>({
      domain: "끝 N은 10~80",
      when: "n≡2, 4(mod 6)인 n의 합이다.",
      branch: "짝이 없는 수가 남음 / 모두 짝지어짐",
      load: "N 80 이하",
      each: () => spread(span(10, 80).map((N) => [N] as [number]), "x18-minus-one-sum"),
      twin: answerOf("sum-of-exponents-where-power-and-conjugate-power-sum-is-minus-one"),
      count: 5,
    }),
    "remainder-by-cube-minus-one-from-two-remainders": more<[number, number, number]>({
      domain: "x−1로 나눈 나머지 r는 −12~12, x²+x+1로 나눈 나머지 mx+n의 m, n은 ±1~6",
      when: "나머지의 계수가 정수인 조건(공개한 `make`가 거른다).",
      branch: "이차항의 계수가 양수 / 음수",
      load: "계수 12 이하",
      each: () => few(spread(grid(span(-12, 12), nonzero(6), nonzero(6)), "x18-two-remainders"), 300),
      count: 5,
    }),
    "count-of-exponents-making-minus-one-quadratic-zero": more<[number]>({
      domain: "끝 N은 10~120",
      when: "n이 3의 배수가 아니면서 짝수 · 홀수에 따라 값이 갈린다(공개한 `make`가 거른다).",
      branch: "끝이 6의 배수가 아님 / 6의 배수",
      load: "N 120 이하",
      each: () => spread(span(10, 120).map((N) => [N] as [number]), "x18-minus-quad-zero"),
      test: endMatters("count-of-exponents-making-minus-one-quadratic-zero"),
      twin: answerOf("count-of-exponents-making-minus-one-quadratic-zero"),
      count: 5,
    }),
    /* ── 심화상 ── */
    "sum-of-shifted-root-powers-with-conjugate": more<[number, number, number]>({
      domain: "첫 지수 M은 2~20, 끝 N은 M+5~60, 정답 자리 0~4",
      when: "(1+ω)ⁿ+(1+ω̄)ⁿ은 여섯 항마다 되풀이된다.",
      branch: "앞의 합에 남는 항이 있음 / 없음",
      load: "N 60 이하",
      each: () =>
        seated(few(spread(grid(span(2, 20), span(7, 60)).filter(([M, N]) => N >= M + 5), "x18-shifted-sum"), 300)),
      twin: (M, N) => `${M},${N}`,
      patch: seat("sum-of-shifted-root-powers-with-conjugate"),
      count: 5,
    }),
    "sum-of-coefficients-of-quadratics-with-power-roots": more<[number]>({
      domain: "끝 N은 5~60",
      when: "ωⁿ이 허수인 n마다 이차방정식이 하나씩 있다.",
      branch: "남는 항이 있음 / 없음",
      load: "N 60 이하",
      each: () => spread(span(5, 60).map((N) => [N] as [number]), "x18-power-roots"),
      twin: answerOf("sum-of-coefficients-of-quadratics-with-power-roots"),
      count: 5,
    }),
    "weighted-sum-of-powers-in-linear-form": more<[number]>({
      domain: "끝 N은 5~40",
      when: "세 항씩 묶은 합이 일정하게 늘고, 남는 항이 있으면 따로 더한다.",
      branch: "남는 항이 있음 / 없음",
      load: "N 40 이하",
      each: () => spread(span(5, 40).map((N) => [N] as [number]), "x18-weighted-sum"),
      twin: (N) => `${N}`,
      count: 5,
    }),
    "remainder-of-shifted-power-by-quadratic-factor": more<[number]>({
      domain: "지수 N은 5~40",
      when: "x+1=−x²(mod x²+x+1)이므로 (x+1)ᴺ은 ±x^(2N) 꼴로 줄어든다.",
      branch: "지수가 홀수 / 짝수",
      load: "N 40 이하",
      each: () => spread(span(5, 40).map((N) => [N] as [number]), "x18-shifted-remainder"),
      twin: (N) => `${N}`,
      count: 5,
    }),
  },
  extra: x18Extra,
};
