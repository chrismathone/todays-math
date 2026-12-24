/**
 * HC10301 경우의 수 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `k01a.ts` · `k01b.ts` · `k01c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고,
 * 새 구조는 `xk01extra.ts`에 둔다. 앞 차시 검토의 기준을 처음부터 따른다.
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지. 표시보다 쉬운 유형(밥과 면 · 동전으로 지불)은 셋까지.
 * - `twin`: 세는 식에 들어가는 수가 모두 같은 조건(이름만 바꾼 것 · x와 y를 맞바꾼 것 · 대칭인 그림)과 정답이 같은
 *   조건을 한 문항으로 본다(공개한 판 포함).
 * - 순열과 조합의 기호 · 공식, 계승, 원순열 · 중복순열 · 같은 것이 있는 순열의 말은 쓰지 않는다(공개한 판의 글 그대로).
 * - 채점 줄의 흔한 오류의 값이 정답이나 맞는 중간값과 같은 조건은 고르지 않는다(`rowFault`).
 *
 * 늘리지 않는 유형과 까닭:
 * - flags-on-towns-chained-triangles · town-routes-without-revisit · flags-on-square-of-towns ·
 *   round-trip-without-reused-road: 조건이 마을 그림의 짜임이다. 짜임을 새로 그리는 것은 새 그림 설계이고, 이름만
 *   바꾼 그림은 같은 문항이다(공개한 판의 «길의 짜임이 서로 다르다» 시험).
 */
import { more, type HighExpansion } from "../../spec";
import { gcd } from "./check";
import { k01a } from "./k01a";
import { k01b } from "./k01b";
import { k01c } from "./k01c";
import type { At } from "./kit";
import { xk01Extra } from "./xk01extra";
import { AT, answerTwin, rowFault, specOf } from "./xkit";
import { grid, span } from "../grid";

type Pt = readonly [number, number];
const LIST = [...k01a, ...k01b, ...k01c];
/** 공개한 유형. `make`는 만들 수 없는 조건에서 던지지 않고 null을 돌려준다(검사 · 열쇠에서만 쓴다). */
const S = (key: string) => {
  const s = specOf(LIST, key);
  return {
    make: (...a: unknown[]) => {
      try {
        return s.make(...a);
      } catch {
        return null;
      }
    },
  };
};
const ans = (key: string) => answerTwin(specOf(LIST, key));
const sorted = (...xs: number[]) => [...xs].sort((a, b) => a - b).join(",");
/** 소인수의 지수(작은 소수부터) */
const exps = (v: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= v; p++) {
    let e = 0;
    while (v % p === 0) {
      v /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (v > 1) out.push([v, 1]);
  return out;
};
/** 바둑판(가로 w, 세로 h)의 길 하나: 왼쪽 아래 끝과 방향 */
const STREETS = (w: number, h: number): [Pt, Pt][] => [
  ...grid(span(0, w - 1), span(0, h)).map(([x, y]): [Pt, Pt] => [[x, y], [x + 1, y]]),
  ...grid(span(0, w), span(0, h - 1)).map(([x, y]): [Pt, Pt] => [[x, y], [x, y + 1]]),
];
/**
 * 바둑판 길 문항의 대칭 열쇠. A=(0, 0)과 B=(w, h)를 맞바꾸는 반 바퀴 돌리기와 가로 · 세로를 맞바꾸는 뒤집기는
 * 가장 짧은 길의 수를 바꾸지 않는다. 넷 가운데 가장 앞선 글을 쓴다.
 */
const gridKey = (w: number, h: number, gone: readonly [Pt, Pt], P?: Pt) => {
  const forms = [false, true].flatMap((turn) =>
    [false, true].map((flip) => {
      const move = (p: Pt): Pt => {
        const q: Pt = turn ? [w - p[0], h - p[1]] : p;
        return flip ? [q[1], q[0]] : q;
      };
      const [W, H] = flip ? [h, w] : [w, h];
      const e = gone.map(move).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return `${W},${H}|${e.map((p) => p.join(",")).join("-")}|${P ? move(P).join(",") : ""}`;
    }),
  );
  return forms.sort()[0];
};
const REL = ["<", ">", "\\leq", "\\geq"] as const;
/** 앞뒤를 바꾼 부등호(a<b를 b>a로) */
const turn = (r: string) =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\leq" ? "\\geq" : "\\leq";

export const xk01: HighExpansion = {
  lesson: "HC10301",
  same: {},
  more: {
    "dice-sum-multiple-or-difference": more<[number, number, At]>({
      domain: "배수 m은 2~11, 차 d는 1~5, 정답의 자리 1~5",
      when: "두 조건을 함께 만족시키는 순서쌍이 있다(겹친 것을 빼는 판단이 쓰인다).",
      branch: "배수가 되는 합이 하나 / 여럿",
      load: "순서쌍 36개 안",
      each: () => grid(span(2, 11), span(1, 5), AT),
      // 한 조건의 순서쌍이 다른 조건에 다 들어가면(합이 짝수이고 차가 2 · 4) 그 조건은 답에 쓰이지 않는다.
      test: (m, d) => {
        const all = span(1, 6).flatMap((a) => span(1, 6).map((b) => [a, b]));
        const sum = all.filter(([a, b]) => (a + b) % m === 0).length;
        const dif = all.filter(([a, b]) => Math.abs(a - b) === d).length;
        const both = all.filter(([a, b]) => (a + b) % m === 0 && Math.abs(a - b) === d).length;
        return (both === sum || both === dif) && "한 조건이 다른 조건에 들어감";
      },
      twin: (m, d) => [`${m},${d}`, ...ans("dice-sum-multiple-or-difference")(m, d, 1)],
      audit: (m, d, at) => rowFault(S("dice-sum-multiple-or-difference").make(m, d, at)),
      count: 5,
    }),
    "rice-or-noodle-with-drink": more<[number, number, number, At]>({
      domain: "밥 a, 면 b, 음료 c는 2~7",
      when: "밥과 면의 가짓수가 다르다(갈래가 정해진다).",
      branch: "밥 메뉴가 더 많음 / 면 메뉴가 더 많음",
      load: "답 100 이하",
      each: () => grid(span(2, 7), span(2, 7), span(2, 7), AT),
      test: (a, b, c) => (a === b && "밥과 면이 같음") || ((a + b) * c > 100 && "큼"),
      // 밥과 면을 맞바꾼 것은 세는 식의 수가 같다.
      twin: (a, b, c) => [`${sorted(a, b)}|${c}`, ...ans("rice-or-noodle-with-drink")(a, b, c, 1)],
      // 기본 유형 가운데에서도 식 하나로 끝나는 유형이어서 셋까지만 늘린다.
      count: 3,
    }),
    "coin-payment-methods": more<[number, number, number]>({
      domain: "동전의 개수 a, b, c는 1~6",
      when: "0원을 빼는 판단이 쓰인다.",
      branch: "한 종류가 한 개뿐 / 모두 두 개 이상",
      load: "답 200 이하",
      each: () => grid(span(1, 6), span(1, 6), span(1, 6)),
      test: (a, b, c) => (a + 1) * (b + 1) * (c + 1) > 200 && "큼",
      // 세 수를 곱하므로 개수의 차례만 바꾼 것은 세는 식이 같다.
      twin: (a, b, c) => [sorted(a, b, c), ...ans("coin-payment-methods")(a, b, c)],
      count: 3,
    }),
    "natural-pairs-below-line": more<[number, number, number]>({
      domain: "계수 p, q는 1~4, 우변 r은 8~24",
      when: "y가 둘 이상의 값을 가진다.",
      branch: "x의 계수가 1 / 1이 아님",
      load: "y의 값 여섯 개 이하",
      each: () => grid(span(1, 4), span(1, 4), span(8, 24)),
      test: (p, q, r) =>
        (gcd(p, q) > 1 && "공약수") ||
        ((r - p) / q < 2 && "y가 하나") ||
        ((r - p) / q > 6 && "경우가 많음"),
      // x와 y를 맞바꾼 부등식은 같은 개수이다.
      twin: (p, q, r) => [`${sorted(p, q)}|${r}`, ...ans("natural-pairs-below-line")(p, q, r)],
      count: 5,
    }),
    "divisors-not-multiple-of-k": more<[number, number]>({
      domain: "N은 2, 3, 5, 7의 거듭제곱의 곱(10,000 이하), k는 6, 10, 12, 15, 18, 20",
      when: "k가 서로 다른 두 소수로 이루어지고 그 지수가 N의 지수보다 작다.",
      branch: "k의 소인수의 지수가 2 이상 / 서로 다른 두 소수의 곱",
      load: "약수 60개 이하",
      each: () =>
        grid(
          grid(span(1, 5), span(1, 4), span(0, 2), span(0, 1)).map(
            ([a, b, c, d]) => 2 ** a * 3 ** b * 5 ** c * 7 ** d,
          ),
          [6, 10, 12, 15, 18, 20],
        ),
      test: (N) => (N > 10000 && "큼") || (exps(N).reduce((s, [, e]) => s * (e + 1), 1) > 60 && "약수가 많음"),
      // 세는 식은 소인수의 지수와 k의 지수로만 정해진다.
      twin: (N, k) => {
        const g = exps(k);
        const e = (p: number, f: [number, number][]) => f.find(([q]) => q === p)?.[1] ?? 0;
        return [
          exps(N)
            .map(([p, x]) => `${x}:${e(p, g)}`)
            .sort()
            .join(","),
          ...ans("divisors-not-multiple-of-k")(N, k),
        ];
      },
      same: (N) => [`div:${N}`],
      audit: (N, k) => rowFault(S("divisors-not-multiple-of-k").make(N, k)),
      count: 5,
    }),
    "round-trip-through-other-town": more<[number, number, number, number]>({
      domain: "길의 수 a, b, c, d는 2~5",
      when: "B를 지나는 길과 C를 지나는 길의 수의 합 · 곱이 서로 다르다(공개한 판의 조건).",
      branch: "공개한 판과 같다",
      load: "답 1000 이하",
      each: () => grid(span(2, 5), span(2, 5), span(2, 5), span(2, 5)),
      test: (a, b, c, d) => 2 * a * b * c * d > 1000 && "큼",
      // 두 길을 맞바꾸거나 한 길 안의 두 구간을 맞바꾼 것은 세는 식의 수가 같다.
      twin: (a, b, c, d) => {
        const [x, y] = [sorted(a, b), sorted(c, d)].sort();
        return [`${x}|${y}`, ...ans("round-trip-through-other-town")(a, b, c, d)];
      },
      audit: (a, b, c, d) => rowFault(S("round-trip-through-other-town").make(a, b, c, d)),
      count: 5,
    }),
    "three-digit-numbers-repeated-digits": more<[number, 2 | 5, At]>({
      domain: "숫자는 0부터 d(2~9)까지, 배수는 2 또는 5",
      when: "끝자리가 0인 경우와 아닌 경우가 모두 있다.",
      branch: "짝수 / 5의 배수",
      load: "답 1000 이하",
      each: () => grid(span(3, 9), [2, 5] as (2 | 5)[], AT),
      test: (d, m) => m === 5 && d < 5 && "5의 배수의 끝자리가 0뿐",
      twin: (d, m) => [`${d},${m}`, ...ans("three-digit-numbers-repeated-digits")(d, m, 1)],
      count: 5,
    }),
    "two-reps-from-different-grades": more<[number, number, number, At]>({
      domain: "학년마다 2~7명",
      when: "학년마다 두 명 이상이다.",
      branch: "3학년이 가장 많음 / 가장 많지 않음",
      load: "답 120 이하",
      each: () => grid(span(2, 7), span(2, 7), span(2, 7), AT),
      test: (a, b, c) => a * b + b * c + c * a > 120 && "큼",
      twin: (a, b, c) => [sorted(a, b, c), ...ans("two-reps-from-different-grades")(a, b, c, 1)],
      count: 5,
    }),
    "distinct-payment-amounts": more<[number, number, number]>({
      domain: "1000원 a장(1~3), 500원 b개(1~4), 100원 c개(1~9)",
      when: "500원짜리가 한 개 이상이다.",
      branch: "100원짜리로 500원을 만들 수 있음 / 없음",
      load: "답 80 이하",
      each: () => grid(span(1, 3), span(1, 4), span(1, 9)),
      twin: (a, b, c) => [`${a},${b},${c}`, ...ans("distinct-payment-amounts")(a, b, c)],
      count: 5,
    }),
    "three-digit-digit-product": more<[number]>({
      domain: "곱 P는 4~100",
      when: "세 자리의 숫자로 쓰는 묶음이 둘 이상이다.",
      branch: "같은 숫자가 있는 묶음이 있음 / 없음",
      load: "묶음 여섯 개 이하",
      each: () => span(4, 100).map((P) => [P] as [number]),
      test: (P) => {
        let sets = 0;
        for (let a = 1; a <= 9; a++)
          for (let b = a; b <= 9; b++)
            for (let c = b; c <= 9; c++) if (a * b * c === P) sets++;
        return (sets < 2 && "묶음이 하나 이하") || (sets > 6 && "묶음이 많음");
      },
      twin: (P) => [`${P}`, ...ans("three-digit-digit-product")(P)],
      // 수 하나의 발문이어서 공개한 곱의 배수 · 약수인 곱은 겹침 열쇠(`scaledKey`)가 막고, 남은 것은 공개한 답과 겹친다.
      count: 1,
    }),
    "natural-triples-in-order-with-sum": more<[number]>({
      domain: "합 s는 7~17",
      when: "x가 둘 이상의 값을 가진다.",
      branch: "세 수가 같을 수 있음 / 없음",
      load: "x의 값 다섯 개 이하",
      each: () => span(7, 17).map((s) => [s] as [number]),
      twin: (s) => [`${s}`, ...ans("natural-triples-in-order-with-sum")(s)],
      audit: (s) => rowFault(S("natural-triples-in-order-with-sum").make(s)),
      // 공개한 판이 «세 수가 같을 수 없음» 갈래를 넷 썼다. 남은 갈래(3의 배수인 합)에서 흔한 오류가 맞는 값과 같지 않은 것 하나.
      count: 1,
    }),
    "dice-product-multiple-of-two-primes": more<[number, number, At]>({
      domain: "주사위 2~4개, 곱의 배수 6, 10, 15",
      when: "배수가 서로 다른 두 소수의 곱이다.",
      branch: "공개한 판과 같다",
      load: "늘어놓을 경우 1296개 이하",
      each: () => grid(span(2, 4), [6, 10, 15], AT),
      twin: (n, m) => [`${n},${m}`, ...ans("dice-product-multiple-of-two-primes")(n, m, 1)],
      count: 4,
    }),
    "weighted-sum-natural-solutions": more<[number, number, number, At]>({
      domain: "점수 1, p, q(2 ≤ p < q ≤ 6), 합 n은 12~30",
      when: "세 종류를 저마다 한 장 이상 쓴다.",
      branch: "점수의 합이 홀수 / 짝수",
      load: "z의 값 다섯 개 이하",
      each: () => grid(span(2, 5), span(3, 6), span(12, 30), AT),
      test: (p, q, n) =>
        (p >= q && "p ≥ q") || ((n - 1 - p) / q > 5 && "경우가 많음") || ((n - 1 - p) / q < 2 && "z가 하나"),
      twin: (p, q, n) => [`${p},${q},${n}`, ...ans("weighted-sum-natural-solutions")(p, q, n, 1)],
      count: 5,
    }),
    "square-or-cube-divisors": more<[number]>({
      domain: "N은 2, 3, 5의 거듭제곱의 곱(200,000 이하), 지수 하나 이상이 3 이상",
      when: "제곱수이면서 세제곱수인 약수(여섯제곱수)를 한 번 빼는 판단이 쓰인다.",
      branch: "여섯제곱수가 1 말고도 있음 / 1뿐",
      load: "N ≤ 200,000",
      each: () =>
        grid(span(1, 8), span(0, 6), span(0, 4)).map(([a, b, c]) => [2 ** a * 3 ** b * 5 ** c] as [number]),
      test: (N) =>
        (N > 200000 && "큼") ||
        (!exps(N).some(([, e]) => e >= 3) && "세제곱수가 1뿐") ||
        (exps(N).length < 2 && "소인수가 하나"),
      // 개수는 지수의 묶음으로만 정해진다.
      twin: (N) => [
        exps(N)
          .map(([, e]) => e)
          .sort()
          .join(","),
        ...ans("square-or-cube-divisors")(N),
      ],
      same: (N) => [`div:${N}`],
      count: 5,
    }),
    "grid-shortest-with-missing-street": more<[number, number, [Pt, Pt]]>({
      domain: "가로 2~5칸, 세로 2~4칸, 끊긴 길은 바둑판 안의 길 하나",
      when: "모든 길이 가장 짧은 길에 쓰인다(공개한 판의 조건).",
      branch: "가로 길이 끊김 / 세로 길이 끊김",
      load: "답 200 이하",
      each: () =>
        grid(span(2, 5), span(2, 4)).flatMap(([w, h]) => STREETS(w, h).map((g) => [w, h, g] as [number, number, [Pt, Pt]])),
      test: (w, h, g) =>
        (w + h > 8 && "큼") ||
        // 모서리 끝의 길이 끊기면 한쪽 끝이 막혀 쉬워진다.
        ((g[0][0] === 0 && g[0][1] === 0) || (g[1][0] === w && g[1][1] === h) ? "끝의 길" : false),
      twin: (w, h, g) => [gridKey(w, h, g), ...ans("grid-shortest-with-missing-street")(w, h, g)],
      audit: (w, h, g) => rowFault(S("grid-shortest-with-missing-street").make(w, h, g)),
      count: 5,
    }),
    "dice-coefficients-quadratic-roots": more<[number, string]>({
      domain: "b의 계수 c는 1~6, 근의 조건 셋",
      when: "근의 조건을 만족시키는 경우가 있다.",
      branch: "실근 / 서로 다른 두 실근 / 허근",
      load: "순서쌍 36개 안",
      each: () => grid(span(1, 6), ["실근을 갖는", "서로 다른 두 실근을 갖는", "허근을 갖는"]),
      // 같은 c에서 실근과 허근은 서로 나머지(36에서 뺀 것)이고, 실근과 서로 다른 두 실근은 중근만 다르다.
      twin: (c) => [`${c}`],
      audit: (c, kind) => rowFault(S("dice-coefficients-quadratic-roots").make(c, kind)),
      // 늘리지 않는다: 공개한 판이 c = 2, 3, 4를 썼고, c = 1, 5, 6에서는 공개한 채점 줄의 흔한 오류(등호 · b의
      // 계수를 빠뜨림)대로 해도 답이 나와 만들기가 멈춘다.
      count: 0,
    }),
    "digit-sum-multiple-of-three": more<[number, At]>({
      domain: "숫자는 0부터 d(2~9)까지",
      when: "공개한 판과 같다.",
      branch: "공개한 판과 같다",
      load: "늘어놓을 수 1000개 이하",
      each: () => grid(span(2, 9), AT),
      twin: (d) => [`${d}`, ...ans("digit-sum-multiple-of-three")(d, 1)],
      // d는 2~9뿐이고 공개한 판이 4~8을 썼다. 갈래(나머지마다 숫자의 개수가 같음 · 다름)의 절반 상한으로 하나.
      count: 1,
    }),
    "exact-amount-with-limited-coins": more<[number, number, number, number]>({
      domain: "500원 a개(1~2), 100원 b개(4~9), 50원 c개(2~9), 금액 X는 600~1500원(50원 간격)",
      when: "500원짜리의 개수로 나눈 경우가 둘 이상이고, 50원짜리의 개수 제한이 언제나 쓰인다.",
      branch: "500원짜리가 한 개 / 두 개",
      load: "경우마다 j의 값 다섯 개 이하",
      each: () =>
        grid(span(1, 2), span(4, 9), span(2, 9), span(12, 30).map((k) => 50 * k)),
      test: (a, b, c, X) => {
        const top = Math.min(a, Math.floor(X / 500));
        // 방법이 없거나 하나뿐이면 경우 나누기가 답을 만들지 않는다(없는 것을 묻지 않는다).
        const ways = span(0, a).reduce(
          (s, i) => s + span(0, b).filter((j) => { const r = X - 500 * i - 100 * j; return r >= 0 && r % 50 === 0 && r / 50 <= c; }).length,
          0,
        );
        return (X - 500 * top - 50 * c <= 0 && "50원짜리의 제한이 쓰이지 않음") || (100 * b >= X && "100원짜리의 제한이 쓰이지 않음") || (ways < 2 && "방법이 하나 이하");
      },
      twin: (a, b, c, X) => [`${a},${b},${c},${X}`, ...ans("exact-amount-with-limited-coins")(a, b, c, X)],
      // 방법이 둘 이상인 조건은 답이 2~5에 몰려, 같은 답(공개한 판 포함) 열쇠와 갈래 절반 상한을 함께 지키면 하나만 남는다.
      count: 1,
    }),
    "gifts-returned-to-owner": more<[number, number]>({
      domain: "학생 4~7명, 자기 선물을 받는 학생 0~2명(나머지 학생은 5명 이하)",
      when: "답이 8 이상이다(둘이 서로 바꾸는 것뿐인 쉬운 경우를 뺀다).",
      branch: "아무도 받지 않음 / 몇 명만 받음",
      load: "아무도 받지 않는 학생 5명 이하",
      each: () => grid(span(4, 7), span(0, 2)),
      test: (n, k) => (n - k > 5 && "학생이 많음") || (n - k < 3 && "쉬움"),
      twin: (n, k) => [`${n},${k}`, ...ans("gifts-returned-to-owner")(n, k)],
      // 늘리지 않는다: 남은 조건(4명 중 1명 · 6명 중 2명 · 7명 중 2명)이 모두 «몇 명만 받음» 갈래인데 공개한 판이
      // 그 갈래를 셋 써서 갈래 절반 상한에 걸린다. «아무도 받지 않음»은 학생 5명 이하에서 공개한 판이 다 썼다.
      count: 0,
    }),
    "grid-avoid-point-with-missing-street": more<[number, number, [Pt, Pt], Pt]>({
      domain: "가로 3~5칸, 세로 2~4칸, 끊긴 길 하나, 피할 지점 P는 A, B가 아닌 교차로",
      when: "P를 지나는 길과 지나지 않는 길이 모두 있고, 모든 길이 쓰인다(공개한 판의 조건).",
      branch: "끊긴 길이 P까지 가는 길에 있음 / P부터 가는 길에 있음 / 상관없음",
      load: "답 200 이하",
      each: () =>
        grid(span(3, 5), span(2, 4)).flatMap(([w, h]) =>
          STREETS(w, h).flatMap((g) =>
            grid(span(1, w - 1), span(1, h - 1)).map(
              ([x, y]) => [w, h, g, [x, y]] as [number, number, [Pt, Pt], Pt],
            ),
          ),
        ),
      test: (w, h, g, P) =>
        (w + h > 8 && "큼") ||
        ((g[0][0] === 0 && g[0][1] === 0) || (g[1][0] === w && g[1][1] === h) ? "끝의 길" : false) ||
        // P가 끊긴 길의 끝이면 «P를 지나는 길»이 끊긴 길과 섞여 판단이 흐려진다.
        (g.some((q) => q[0] === P[0] && q[1] === P[1]) && "P가 끊긴 길의 끝"),
      twin: (w, h, g, P) => [gridKey(w, h, g, P), ...ans("grid-avoid-point-with-missing-street")(w, h, g, P)],
      audit: (w, h, g, P) => rowFault(S("grid-avoid-point-with-missing-street").make(w, h, g, P)),
      count: 2,
    }),
    "dice-middle-compared": more<[string, string]>({
      domain: "두 부등호는 <, >, ≤, ≥",
      when: "공개한 판과 같다.",
      branch: "앞의 부등호에 등호가 없음 / 있음",
      load: "순서쌍 216개 안",
      each: () => grid(REL, REL) as [string, string][],
      // 눈을 7에서 뺀 것(부등호를 모두 뒤집음)과 a, c를 맞바꾼 것은 같은 개수이다.
      twin: (r1, r2) => {
        const forms = [
          [r1, r2],
          [turn(r1), turn(r2)],
          [turn(r2), turn(r1)],
          [r2, r1],
        ].map((x) => x.join("|"));
        return [forms.sort()[0], ...ans("dice-middle-compared")(r1, r2)];
      },
      audit: (r1, r2) => rowFault(S("dice-middle-compared").make(r1, r2)),
      // 부등호 두 개의 열여섯 짝은 대칭으로 묶으면 일곱 갈래이고, 공개한 판이 다섯을 썼다.
      count: 1,
    }),
    "neighbouring-digits-close": more<[number, number, number, At]>({
      domain: "숫자 0~d(3~6), 자리 3~4, 차 k는 1~2",
      when: "k < d",
      branch: "차가 1 이하 / 2 이하",
      load: "답 1000 이하",
      each: () => grid(span(3, 6), span(3, 4), span(1, 2), AT),
      twin: (d, n, k) => [`${d},${n},${k}`, ...ans("neighbouring-digits-close")(d, n, k, 1)],
      count: 5,
    }),
    "stairs-step-or-skip": more<[number, number, number, boolean, At]>({
      domain: "계단 6~10개, 한 번에 2개까지 · 3개까지, 정한 계단은 양 끝에서 둘 이상 떨어짐",
      when: "정한 계단을 밟는 경우와 밟지 않는 경우가 모두 있다.",
      branch: "한 번에 두 개까지 / 세 개까지",
      load: "답 300 이하",
      each: () => grid(span(6, 10), [2, 3], span(2, 8), [false, true], AT),
      test: (n, m, k) => k > n - 2 && "끝에 가까움",
      // 아래에서 k번째와 위에서 k번째는 같은 개수이다.
      twin: (n, m, k, must) => [
        `${n},${m},${Math.min(k, n - k)},${must}`,
        ...ans("stairs-step-or-skip")(n, m, k, must, 1),
      ],
      audit: (n, m, k, must, at) => rowFault(S("stairs-step-or-skip").make(n, m, k, must, at)),
      count: 5,
    }),
    "triangles-from-whole-numbers": more<[number, boolean]>({
      domain: "1부터 n(5~12)까지, 같은 수를 써도 됨 / 서로 다른 세 수",
      when: "공개한 판과 같다.",
      branch: "같은 수를 써도 됨 / 서로 다른 세 수",
      load: "가장 긴 변의 경우 열 개 이하",
      each: () => grid(span(5, 12), [false, true]),
      // 서로 다른 세 수에서 n이 6 이하이면 가장 긴 변의 경우가 둘뿐이어서 심화상의 경우 나누기가 되지 않는다.
      // 같은 수를 써도 되는 n=9는 답 95가 서로 다른 세 수의 n=12와 같아, 둘 가운데 갈래가 모자란 쪽(서로 다른 세 수)을 남긴다.
      test: (n, again) => (!again && n < 7 && "경우가 적음") || (again && n === 9 && "답이 n=12(서로 다름)와 같음"),
      twin: (n, again) => [`${n},${again}`, ...ans("triangles-from-whole-numbers")(n, again)],
      // 서로 다른 세 수의 n=9, 11은 답(34, 70)이 공개한 «같은 수를 써도 됨»의 n=6, 8과 같아 빠지고, 같은 수를 써도
      // 되는 n=5, 7은 답이 공개한 서로 다른 세 수의 n=8, 10과 같다. 남는 셋(서로 다른 12, 같은 수 10, 11)만 늘린다.
      count: 3,
    }),
    "dice-largest-minus-smallest": more<[number, number]>({
      domain: "주사위 3~5개, 차 2~5",
      when: "차가 2 이상이다(양 끝 눈이 모두 없는 경우를 다시 더하는 판단이 쓰인다).",
      branch: "주사위 세 개 / 네 개 이상",
      load: "늘어놓을 경우 7776개 이하",
      each: () => grid(span(3, 5), span(2, 5)),
      twin: (n, d) => [`${n},${d}`, ...ans("dice-largest-minus-smallest")(n, d)],
      // 주사위 수와 차의 짝이 열둘뿐이고 «네 개 이상» 갈래를 공개한 판이 셋 썼다.
      count: 1,
    }),
    "lattice-points-under-absolute-sum": more<[number, number, boolean]>({
      domain: "y의 계수 q는 2~4, 우변 n은 4~14",
      when: "|y|가 둘 이상의 값을 가진다.",
      branch: "정수 / 0이 아닌 정수",
      load: "|y|의 값 다섯 개 이하",
      each: () => grid(span(2, 4), span(4, 14), [false, true]),
      test: (q, n) => (n / q < 2 && "|y|의 값이 적음") || (n / q > 5 && "경우가 많음"),
      twin: (q, n, nz) => [`${q},${n},${nz}`, ...ans("lattice-points-under-absolute-sum")(q, n, nz)],
      audit: (q, n, nz) => rowFault(S("lattice-points-under-absolute-sum").make(q, n, nz)),
      // 늘리지 않는다: 공개한 채점 줄의 흔한 오류(«y ≥ 0인 것만 셈» 등)의 값이 남은 조건 대부분에서 맞는 중간값과
      // 같고, 남는 것은 공개한 판이 셋 쓴 «정수» 갈래뿐이다.
      count: 0,
    }),
  },
  extra: xk01Extra,
};
