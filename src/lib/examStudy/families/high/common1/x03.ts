/**
 * HC10103 곱셈공식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p03.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적는다. 후보는 공개한 조건과
 * 같은 꼴로 넓게 만들고, 제품의 검산 · 발문의 겹침 · 답의 되풀이 · 갈래와 답의 상한은 `pickMore`가 거른다.
 * 갈래가 둘인 유형은 공개한 다섯 문항이 3 : 2로 갈려 있어 대부분 9로 둔다.
 */
import { aim, rewrong, seat } from "../more";
import { P } from "../mp";
import { more } from "../spec";
import { x03Extra } from "./x03extra";
import { grid, nonzero, span, spread } from "./grid";
import type { HighExpansion } from "../spec";

const X = P.v("x");
const Y = P.v("y");
const lin = (m: number, r: number) => X.times(m).plus(r).tex;
const isPrime = (v: number) =>
  v > 1 && span(2, Math.floor(Math.sqrt(v))).every((d) => v % d);
const sorted3 = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi), span(lo, hi)).filter(([a, b, c]) => a < b && b < c);
/** 정답 자리를 조건마다 돌린다(객관식). */
const turn = { patch: (item: Parameters<typeof aim>[0], ...args: unknown[]) => aim(item, seat(args)) };

export const x03: HighExpansion = {
  lesson: "HC10103",
  more: {
    "square-of-three-terms": more<[string]>({
      domain: "ax+by+c에서 a는 1~3, b는 ±1~4, c는 ±1~5",
      when: "세 항이 모두 0이 아니다. 빼는 항의 개수(0~2)를 갈래로 둔다.",
      branch: "빼는 항이 없음 / 하나 / 둘",
      load: "계수의 절댓값 4 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(4), nonzero(5)).map(([a, b, c]) => [X.times(a).plus(Y.times(b)).plus(c).tex] as [string]),
          "square-of-three-terms",
        ),
      count: 9,
      ...turn,
    }),
    "gap-of-conjugate-cubes": more<[string, string]>({
      domain: "(ax+b)³-(ax-b)³에서 a는 1~4, b는 1~7",
      when: "두 식은 상수항의 부호만 다르다.",
      branch: "일차항의 계수가 1 / 1이 아님",
      load: "계수의 절댓값 700 이하",
      each: () =>
        spread(
          grid(span(1, 4), span(1, 7)).map(([a, b]) => [lin(a, b), lin(a, -b)] as [string, string]),
          "gap-of-conjugate-cubes",
        ),
      count: 9,
      ...turn,
    }),
    "two-cube-products": more<[string, string, string, string]>({
      domain: "(mx+r)(m²x²-mrx+r²) 꼴 두 곱, m은 1~3, r은 ±1~4",
      when: "두 곱이 같으면 0이 되므로 뺀다. 일차항의 계수가 같으면 문자가 없어진다.",
      branch: "문자가 남음 / 문자가 없어짐",
      load: "상수의 절댓값 100 이하",
      each: () => {
        const pairs = grid([1, 2, 3], nonzero(4)).map(([m, r]) => [
          lin(m, r),
          P.coef([m * m, -m * r, r * r]).tex,
        ]);
        return spread(
          grid(pairs, pairs)
            .filter(([u, v]) => u[0] !== v[0])
            .map(([u, v]) => [u[0], u[1], v[0], v[1]] as [string, string, string, string]),
          "two-cube-products",
        );
      },
      count: 9,
    }),
    "three-linear-product": more<[number, number, number]>({
      domain: "세 상수는 0이 아닌 -6~6에서 서로 다르게, 음수는 하나나 둘",
      when: "세 상수가 모두 같은 부호이면 갈래(음수가 하나 / 둘)에 들지 않으므로 뺀다.",
      branch: "음수가 하나 / 둘",
      load: "계수의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6)).filter(([a, b, c]) => {
            const neg = [a, b, c].filter((v) => v < 0).length;
            return new Set([a, b, c]).size === 3 && neg >= 1 && neg <= 2;
          }),
          "three-linear-product",
        ),
      count: 9,
      // 세 수의 차례만 바꾼 것은 같은 문항이다.
      twin: (a, b, c) => [a, b, c].sort((u, v) => u - v).join(","),
    }),
    "volume-of-cut-cube": more<[string, string]>({
      domain: "큰 모서리 mx+a(m은 1, 2, a는 1~5), 작은 모서리 x+b(b는 -3~3)",
      when: "작은 모서리가 큰 모서리보다 짧다(m=1이면 b<a).",
      branch: "삼차식이 남음 / 이차식이 남음",
      load: "계수의 절댓값 150 이하",
      each: () =>
        spread(
          grid([1, 2], span(1, 5), span(-3, 3))
            .filter(([m, a, b]) => m === 2 || b < a)
            .map(([m, a, b]) => [lin(m, a), lin(1, b)] as [string, string]),
          "volume-of-cut-cube",
        ),
      count: 9,
    }),
    "square-by-one-letter": more<[string, string]>({
      domain: "앞의 두 항 ax+by(a는 1~3, b는 ±1~3)에 셋째 항 c(±1~6)",
      when: "셋째 항은 0이 아니다.",
      branch: "셋째 항이 양수 / 음수",
      load: "계수의 절댓값 12 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(3), nonzero(6)).map(([a, b, c]) => {
            const u = X.times(a).plus(Y.times(b));
            return [u.plus(c).tex, u.tex] as [string, string];
          }),
          "square-by-one-letter",
        ),
      count: 9,
    }),
    "common-part-coefficients": more<[number, number, number]>({
      domain: "공통 부분의 x의 계수 k는 ±1~5, 두 상수 u, v는 ±1~7(서로 다름)",
      when: "u+v가 0이면 갈래에 들지 않으므로 뺀다.",
      branch: "두 상수의 합이 양수 / 음수",
      load: "a+b+c의 절댓값 150 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(7), nonzero(7)).filter(([, u, v]) => u < v && u + v !== 0),
          "common-part-coefficients",
        ),
      count: 9,
      ...turn,
    }),
    "cube-fraction-of-numbers": more<[number, number]>({
      domain: "N은 21~250, a는 ±1~5",
      when: "분모가 N과 a의 식으로 정해진다.",
      branch: "세제곱의 합 / 차",
      load: "N 250 이하",
      each: () => spread(grid(span(21, 250), nonzero(5)), "cube-fraction-of-numbers"),
      count: 9,
      ...turn,
    }),
    "cube-times-linear": more<[number, number]>({
      domain: "a는 ±1~5, 일차식의 계수 k는 ±1~6",
      when: "상수항이 0이 아니다.",
      branch: "상수항이 양수 / 음수",
      load: "상수항의 절댓값 800 이하",
      each: () => spread(grid(nonzero(5), nonzero(6)), "cube-times-linear"),
      count: 9,
    }),
    "gap-of-three-term-squares": more<[string, string]>({
      domain: "ax+by+c와, 한 항 또는 두 항의 부호를 바꾼 식(a는 1~3, b는 ±1~3, c는 ±1~5)",
      when: "두 식의 합과 차가 모두 0이 아니다.",
      branch: "합에 항이 여럿 / 합이 단항식",
      load: "계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(3), nonzero(5), [0, 1, 2]).map(([a, b, c, w]) => {
            const [x, y] = [X.times(a), Y.times(b)];
            const s = x.plus(y).plus(c);
            const t = [x.minus(y).minus(c), x.minus(y).plus(c), x.plus(y).minus(c)][w];
            return [s.tex, t.tex] as [string, string];
          }),
          "gap-of-three-term-squares",
        ),
      count: 9,
    }),
    "grown-cube-in-pieces": more<[number, number, number]>({
      domain: "늘인 길이 a≤b≤c는 1~7",
      when: "공개한 판과 같다.",
      branch: "공개한 판의 갈래",
      load: "상수항 300 이하",
      each: () =>
        spread(
          grid(span(1, 7), span(1, 7), span(1, 7)).filter(([a, b, c]) => a <= b && b <= c),
          "grown-cube-in-pieces",
        ),
      count: 9,
    }),
    "two-orders-of-formulas": more<[number, number]>({
      domain: "일차항의 계수 m은 1~3, 상수 k는 1~7",
      when: "공개한 판과 같다.",
      branch: "일차항의 계수가 1 / 1이 아님",
      load: "계수의 절댓값 600 이하",
      each: () => spread(grid([1, 2, 3], span(1, 7)), "two-orders-of-formulas"),
      count: 9,
    }),
    "natural-coefficients-of-square": more<[number, number, number]>({
      domain: "세 자연수 a, b, c는 1~9이고, 발문에는 2ab, 2bc, 2ca를 쓴다",
      when: "공개한 판의 인자는 (a, b, c)이다.",
      branch: "1이 있음 / 모두 1보다 큼",
      load: "자연수 9 이하",
      each: () => spread(grid(span(1, 9), span(1, 9), span(1, 9)), "natural-coefficients-of-square"),
      count: 9,
      // 공개한 판의 실제 오답이 모두 정답보다 작아 정답이 늘 ⑤였다. 정답보다 큰 실제 잘못을 더한다.
      wrong: (a, b, c) => [
        [(a + b + c) ** 2 + 2 * (a * b + b * c + c * a), "두 항씩 곱한 항의 계수에 $2$를 한 번 더 곱했다."],
        [(a + b + c) ** 2 + c * c, "상수항 $c^2$을 두 번 더했다."],
      ],
      ...turn,
    }),
    "numbers-from-gap-of-cubes": more<[number, number]>({
      domain: "두 수의 차 k는 1~5, 작은 수 a는 1~12",
      when: "공개한 판과 같다.",
      branch: "이어지는 두 수 / 떨어진 두 수",
      load: "세제곱의 차 3000 이하",
      each: () => spread(grid(span(1, 5), span(1, 12)), "numbers-from-gap-of-cubes"),
      count: 9,
      // 공개한 판의 오답은 정답보다 큰 것이 적어 정답이 ③ · ④에만 놓였다.
      // 처음 판은 따옴표로 써서 «${a + k}»가 그대로 찍혔다(HC10103 검토 1-1).
      wrong: (k, a) => [[2 * (a + k) + k, `음수인 해 $n=-${a + k}$의 부호를 바꾸어 작은 수를 $${a + k}$로 잡았다.`]],
      ...turn,
    }),
    "cube-from-inner-coefficients": more<[number, number]>({
      domain: "두 정수 a, b는 ±1~5",
      when: "공개한 판과 같다.",
      branch: "두 정수의 부호가 같음 / 다름",
      load: "계수의 절댓값 400 이하",
      each: () => spread(grid(nonzero(5), nonzero(5)), "cube-from-inner-coefficients"),
      count: 9,
    }),
    "cubes-with-additive-relation": more<[string, string]>({
      domain: "두 일차식 mx+r, nx+s(m, n은 1~3, r, s는 ±1~5)",
      when: "두 식이 같지 않다.",
      branch: "공개한 판의 갈래",
      load: "계수의 절댓값 200 이하",
      each: () =>
        spread(
          grid([1, 2, 3], nonzero(5), [1, 2, 3], nonzero(5))
            .filter(([m, r, n, s]) => m !== n || r !== s)
            .map(([m, r, n, s]) => [lin(m, r), lin(n, s)] as [string, string]),
          "cubes-with-additive-relation",
        ),
      count: 9,
    }),
    "spread-of-two-cubes": more<[number, number]>({
      domain: "모서리의 차 a는 1~4, 상한 D는 10~400",
      when: "공개한 판과 같다.",
      branch: "끝의 값이 자연수 / 아님",
      load: "D 400 이하",
      each: () => spread(grid(span(1, 4), span(10, 400)), "spread-of-two-cubes"),
      count: 9,
    }),
    "remainder-of-cubes": more<[number, number, number]>({
      domain: "나누는 수 m은 3의 배수 3~15, 나머지 r은 1~m-1, 세제곱을 나누는 수는 3m",
      when: "공개한 판과 같다.",
      branch: "공개한 판의 갈래",
      load: "m 15 이하",
      each: () =>
        spread(
          [3, 6, 9, 12, 15].flatMap((m) => span(1, m - 1).map((r) => [m, r, 3 * m] as [number, number, number])),
          "remainder-of-cubes",
        ),
      count: 9,
    }),
    // prime-gap-of-cubes는 늘리지 않는다(HC10103 검토 202~208). 늘린 일곱 문항 가운데 다섯이 공개한 문항이나 서로와
    // 값의 목록과 답이 같았고, 채움 보기(«소수가 아닌 수를 잘못 가려냈다»)를 걷으면 공개한 판의 갈래(섞임 4 : 모두
    // 소수 1)를 절반 이하로 맞출 «모두 소수» 조건이 실제 잘못 넷을 내지 못한다.
    "cube-with-square-root": more<[number, number, number]>({
      domain: "a, b는 ±1~3, 근호 안의 수 d는 2, 3, 5, 6, 7",
      when: "공개한 판과 같다.",
      branch: "후보를 지워야 함 / 후보가 하나",
      load: "계수의 절댓값 500 이하",
      each: () => spread(grid(nonzero(3), nonzero(3), [2, 3, 5, 6, 7]), "cube-with-square-root"),
      count: 9,
      ...turn,
    }),
    "least-value-of-four-factors": more<[number, number, number, number]>({
      domain: "네 상수 a<b<c<d는 -6~9이고 a+d=b+c",
      when: "a+d=b+c여야 두 쌍의 곱이 같은 식을 품는다.",
      branch: "공개한 판의 갈래",
      load: "상수 9 이하",
      each: () =>
        spread(
          sorted3(-6, 9)
            .map(([a, b, c]) => [a, b, c, b + c - a] as [number, number, number, number])
            .filter(([, , , d]) => d <= 9),
          "least-value-of-four-factors",
        ),
      count: 9,
    }),
    "naturals-from-sum-and-pairs": more<[number, number]>({
      domain: "세 자연수 1~9의 합 s와 두 개씩의 곱의 합 e",
      when: "공개한 판과 같다.",
      branch: "가능한 값이 여럿 / 하나",
      load: "합 27 이하",
      each: () =>
        spread(
          [...new Set(
            grid(span(1, 9), span(1, 9), span(1, 9))
              .filter(([a, b, c]) => a <= b && b <= c)
              .map(([a, b, c]) => `${a + b + c},${a * b + b * c + c * a}`),
          )].map((k) => k.split(",").map(Number) as [number, number]),
          "naturals-from-sum-and-pairs",
        ),
      count: 9,
    }),
    "spaced-cubes-by-nine": more<[number, number]>({
      domain: "간격 d는 1~6, 값을 주는 n은 d+1~14",
      when: "공개한 판과 같다.",
      branch: "3의 배수가 아닌 수 / 3의 배수인 수",
      load: "n 14 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(2, 14)).filter(([d, n]) => n > d),
          "spaced-cubes-by-nine",
        ),
      count: 9,
    }),
    "prime-from-three-cubes": more<[number]>({
      domain: "소수 7~200",
      when: "세 자연수가 정해지는 소수만 쓴다(제품의 검산이 거른다).",
      branch: "작은 두 수가 같음 / 큰 두 수가 같음",
      load: "소수 200 이하",
      each: () =>
        spread(
          span(7, 200)
            .filter(isPrime)
            .map((v) => [v] as [number]),
          "prime-from-three-cubes",
        ),
      count: 9,
    }),
    "cubes-minus-product-of-shifts": more<[number, number, number]>({
      domain: "세 상수 a<b<c는 -4~9",
      when: "공개한 판과 같다.",
      branch: "음수가 섞인 경우 / 모두 양수인 경우",
      load: "상수 9 이하",
      each: () => spread(sorted3(-4, 9).filter(([a, b, c]) => a && b && c), "cubes-minus-product-of-shifts"),
      count: 9,
      // 채움 보기(«연립한 식을 잘못 풀었다» — 정답 ±1~3)를 걷으면 실제 오답이 모두 정답보다 작아 정답이 ③ · ④에만
      // 놓인다. 연립하는 두 식을 실제로 잘못 세운 값(정답보다 크다)을 더한다(HC10103 검토 245~252).
      wrong: (a, b, c) => {
        const s = a + b + c;
        const T = a * a + b * b + c * c - a * b - b * c - c * a;
        const out: [number, string][] = [];
        if ((s * s + T) % 2 === 0)
          out.push([(s * s + T) / 2, "$(a+b+c)^2$을 $p+q$로 보아 $p+q=" + s * s + "$, $p-q=" + T + "$을 연립했다."]);
        if ((6 * T + s * s) % 3 === 0)
          out.push([(6 * T + s * s) / 3, "$x$의 계수 $" + 3 * T + "$을 그대로 $p-q$의 값으로 보았다."]);
        return out;
      },
      ...turn,
    }),
    "squeezed-between-cubes": more<[number, number, number]>({
      domain: "식의 세 계수(공개한 판과 같은 꼴)는 a는 2~6, b, c는 -12~12",
      when: "세제곱이 되는 n이 있는 것만 쓴다(제품의 검산이 거른다).",
      branch: "맞는 수가 둘 / 하나",
      load: "계수의 절댓값 12 이하",
      each: () => spread(grid(span(2, 6), span(-12, 12), span(-12, 12)), "squeezed-between-cubes"),
      count: 9,
      // 맞는 수가 하나인 조건은 공개한 판의 실제 오답이 둘뿐이라, 실제로 하는 잘못 둘을 더한다.
      wrong: (a, b, c) => {
        const q2 = a - 3;
        const q1 = b - 3;
        const roots = span(1, 60).filter((k) => k ** 3 + a * k * k + b * k + c === (k + 1) ** 3);
        const r = roots.reduce((s, v) => s + v, 0);
        const out: [number, string][] = [[(roots[0] + 1) ** 3, "$n$ 대신 세제곱이 되는 수를 답했다."]];
        const vieta = q2 ? -q1 / q2 : NaN;
        if (Number.isInteger(vieta) && vieta !== r) out.push([vieta, "자연수가 아닌 해까지 더했다."]);
        return out;
      },
      ...turn,
    }),
    "least-pair-sum-of-signed-numbers": more<[number, number]>({
      domain: "수의 개수 k는 5~21, 수의 절댓값 v는 1~4",
      when: "공개한 판과 같다.",
      branch: "수의 개수가 홀수 / 짝수",
      load: "k 21 이하",
      each: () => spread(grid(span(5, 21), span(1, 4)), "least-pair-sum-of-signed-numbers"),
      count: 9,
    }),
    "sum-from-gaps-of-cubes": more<[number]>({
      domain: "마지막 앞 수 m은 8~40",
      when: "공개한 판과 같다.",
      branch: "마지막 앞 수가 홀수 / 짝수",
      load: "m 40 이하",
      each: () => spread(span(8, 40).map((m) => [m] as [number]), "sum-from-gaps-of-cubes"),
      count: 9,
    }),
    "integers-from-sum-and-cubes": more<[number, number, number]>({
      domain: "세 정수 a≤b≤c는 -5~6",
      when: "공개한 판과 같다(제품의 검산이 답을 다시 찾는다).",
      branch: "세 수가 모두 0이 아님 / 0이 들어 있음",
      load: "정수 6 이하",
      each: () =>
        spread(
          grid(span(-5, 6), span(-5, 6), span(-5, 6)).filter(([a, b, c]) => a <= b && b <= c),
          "integers-from-sum-and-cubes",
        ),
      count: 9,
    }),
    "cyclic-gaps-divisible-by-six": more<[number]>({
      domain: "값은 6~1300",
      when: "순서쌍이 있는 값만 쓴다(제품의 검산이 거른다). 두 차가 같은 값은 6u³ 꼴이라 1300까지 넓힌다.",
      branch: "두 차가 다름 / 같음",
      load: "값 1300 이하",
      each: () => spread(span(6, 1300).map((v) => [v] as [number]), "cyclic-gaps-divisible-by-six"),
      count: 9,
    }),
  },
  extra: x03Extra,
};
