/**
 * HC10103 곱셈공식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p03.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적는다. 후보는 공개한 조건과
 * 같은 꼴로 넓게 만들고, 제품의 검산 · 발문의 겹침 · 답의 되풀이 · 갈래와 답의 상한은 `pickMore`가 거른다.
 * 갈래가 둘인 유형은 공개한 다섯 문항이 3 : 2로 갈려 있어 대부분 9로 둔다.
 */
import { aim, remark, reline, rewrong, seat } from "../more";
import { P, p, sgn } from "../mp";
import { lastSound, more } from "../spec";
import { x03Extra } from "./x03extra";
import { grid, nonzero, span, spread } from "./grid";
import { list } from "./kit";
import type { HighExpansion } from "../spec";

const X = P.v("x");
const Y = P.v("y");
const lin = (m: number, r: number) => X.times(m).plus(r).tex;
const isPrime = (v: number) =>
  v > 1 && span(2, Math.floor(Math.sqrt(v))).every((d) => v % d);
const sorted3 = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi), span(lo, hi)).filter(([a, b, c]) => a < b && b < c);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** pq(p+q)=M인 자연수 p≤q의 쌍 */
const cyclicPairs = (M: number): [number, number][] =>
  span(1, M)
    .filter((u) => 2 * u ** 3 <= M)
    .flatMap((u) => span(u, M).filter((v) => u * v * (u + v) === M).map((v) => [u, v] as [number, number]));
/** 곱이 m(0이 아님)인 세 정수 u≤v≤w의 조합 */
const triples = (m: number): [number, number, number][] => {
  const ds = span(1, Math.abs(m)).filter((d) => m % d === 0);
  const all = [...ds, ...ds.map((d) => -d)];
  const out: [number, number, number][] = [];
  for (const u of all)
    for (const v of all) {
      if (v < u || m % (u * v)) continue;
      const w = m / (u * v);
      if (w >= v) out.push([u, v, w]);
    }
  return out;
};
/** 정답 자리를 조건마다 돌린다(객관식). */
const turn = { patch: (item: Parameters<typeof aim>[0], ...args: unknown[]) => aim(item, seat(args)) };

export const x03: HighExpansion = {
  lesson: "HC10103",
  more: {
    "square-of-three-terms": more<[string]>({
      domain: "ax+by+c에서 a는 1~4, b는 ±1~5, c는 ±1~5",
      when: "세 항이 모두 0이 아니다. 빼는 항의 개수(0~2)를 갈래로 둔다. 세 계수가 공약수를 가지면 상수배한 식이므로 뺀다.",
      branch: "빼는 항이 없음 / 하나 / 둘",
      load: "계수의 절댓값 5 이하",
      each: () =>
        spread(
          grid([1, 2, 3, 4], nonzero(5), nonzero(5))
            .filter(([a, b, c]) => gcd(gcd(a, b), c) === 1)
            .map(([a, b, c]) => [X.times(a).plus(Y.times(b)).plus(c).tex] as [string]),
          "square-of-three-terms",
        ),
      // 앞의 두 항이 공개한 square-by-one-letter의 식과 (y의 부호를 빼고) 같으면 상수항만 바꾼 같은 계산이다(HC10103
      // 검토 2-7의 27).
      test: (t) => {
        const head = t.replace(/[+-]\d+$/, "").replace("-", "+");
        return ["x+y", "2x+y", "x+3y", "x+2y", "3x+y"].includes(head) && "공개한 문항과 앞의 두 항이 같음";
      },
      count: 9,
      // 같은 x, y의 항에 상수항만 다른 짝은 같은 계산을 되풀이한다.
      twin: (t) => t.replace(/[+-]\d+$/, "").replace("-", "+"),
      // 세 항의 제곱만 더한 값은 «두 배를 빠뜨림»이 아니라 두 항씩 곱한 항을 모두 빠뜨린 것이다(검토 2-6의 20~28).
      patch: (item, t) =>
        aim(rewrong(item, "두 항씩 곱한 것의 두 배를 빠뜨렸다.", "두 항씩 곱한 항을 모두 빠뜨렸다."), seat([t])),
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
      // (x+1)³-(x-1)³은 공개한 volume-of-cut-cube의 한 문항과 같은 식이다(검토 2-7의 12). a, b가 서로소가 아니면
      // 상수배한 식이다.
      test: (s) => {
        const [a, b] = [p(s).at("x", 1).n, p(s).at("x", 0).n];
        return ((a === 1 && b === 1) && "공개한 문항과 같은 식") || (gcd(a, b) > 1 && "상수배");
      },
      // 위의 둘을 빼면 갈래(일차항의 계수가 1)의 상한 안에서 일곱이 남는다.
      count: 7,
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
            // 두 모서리가 양수이면 늘 작은 쪽이 작아야 한다. m=2이면 x>-a/2, x>-b에서 x+a-b>0이려면 a≥2b(검토 2-2의
            // 78 · 84: 2x+4와 x+3은 -2<x<-1에서 작은 정육면체가 더 크다).
            // 작은 모서리가 x이면 공개한 대안의 «(x)^2»이 찍혀 표기 검사가 거른다.
            .filter(([m, a, b]) => b !== 0 && (m === 2 ? a >= 2 * b : b < a))
            .map(([m, a, b]) => [lin(m, a), lin(1, b)] as [string, string]),
          "volume-of-cut-cube",
        ),
      count: 9,
      // 기준 3의 대안(세제곱의 차의 공식)으로 풀면 두 세제곱을 따로 전개하지 않는다. 그 길도 기준 1 · 2를 준다
      // (검토 2-4의 76~84).
      patch: (item) => {
        const both = "세제곱의 차의 공식으로 두 부피의 차를 바로 계산했으면 이 기준도 만점으로 한다.";
        const at = (i: number) => (item.steps[i] as readonly string[])[2];
        return remark(remark(item, 1, 2, `${at(1)} ${both}`), 2, 2, `${at(2)} ${both}`);
      },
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
      // 공개한 판의 기준 1 대안 «뒤의 두 항을 한 문자로»는 발문(앞의 두 항을 t로)과 어긋나고, 기준 3 대안 «세 항의
      // 합의 제곱의 공식과 견주어 확인»은 확인이지 다른 풀이가 아니다(검토 2-4의 67~75).
      patch: (item, s, u) => {
        const c = p(s).minus(p(u)).n;
        return remark(
          remark(item, 1, 2, `$(t${sgn(c)})(t${sgn(c)})$로 놓고 분배법칙으로 전개해도 된다.`),
          3,
          2,
          `$t^2$의 항과 $t$의 항을 한꺼번에 $x$, $y$의 식으로 되돌린 뒤 동류항을 정리해도 된다.`,
        );
      },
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
      // 공개한 판의 오답 설명 가운데 «작은 세제곱을 무시했다»(값 N은 남은 인수의 상수항을 빠뜨린 것), «큰 수가 모두
      // 약분된다»(a<0이면 부호가 틀림), «분모의 앞부분만 약분했다»(그 값에 이르지 않음)는 설명이 값과 맞지 않는다
      // (검토 1-4의 94~102). 설명대로 계산한 값만 쓴다.
      patch: (item, N, a) =>
        aim(
          {
            ...item,
            wrong: [
              [N - a, "약분하고 남은 인수의 부호를 반대로 썼다."],
              [N, "약분하고 남은 인수의 상수항을 빠뜨렸다."],
              [N + a * a, "남은 인수의 상수항을 제곱으로 보았다."],
              [N + a ** 3, `남은 인수의 상수항으로 분자의 $${a ** 3}$을 그대로 썼다.`],
              // 분모의 다른 수 N-a를 x로 놓으면 분모가 x²+ax+a²의 꼴이라 x-a를 답한다. 그 꼴과 짝이 되는 공식은
              // a>0이면 세제곱의 차(x³-a³), a<0이면 세제곱의 합(x³+|a|³)이다.
              [N - 2 * a, `분모의 $${N - a}$를 $x$로 놓고 세제곱의 ${a > 0 ? "차" : "합"}의 공식으로 약분했다.`],
            ],
          },
          seat([N, a]),
        ),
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
      // 공개한 판의 대안 «x를 두 번 고른 곱이 세 가지»는 조각을 설명하지 않아 이 기준을 채우지 못한다(검토 2-4의
      // 121~129). 조각마다 부피를 따로 쓰는 길을 대안으로 둔다.
      patch: (item, a, b, c) =>
        remark(
          remark(item, 1, 2, `면에 붙은 세 조각의 부피 $${a}x^2$, $${b}x^2$, $${c}x^2$을 조각마다 쓰고 더해도 된다.`),
          2,
          2,
          `모서리에 붙은 세 조각의 부피 $${a * b}x$, $${b * c}x$, $${c * a}x$를 조각마다 쓰고 더해도 된다.`,
        ),
    }),
    "two-orders-of-formulas": more<[number, number]>({
      domain: "일차항의 계수 m은 1~3, 상수 k는 1~7(m, k는 서로소)",
      when: "m과 k가 공약수를 가지면 공개한 문항을 상수배한 식이다(검토 2-7의 132 · 138).",
      branch: "일차항의 계수가 1 / 1이 아님",
      load: "계수의 절댓값 600 이하",
      each: () => spread(grid([1, 2, 3], span(1, 7)).filter(([m, k]) => gcd(m, k) === 1), "two-orders-of-formulas"),
      count: 9,
      // 기준 1의 오류 «부호가 맞지 않는 것끼리 묶었다»는 그래도 곱이 같아 답이 바뀌지 않는다(검토 1-3). 그렇게 묶고
      // 세제곱의 공식을 잘못 쓴 것으로 적는다. 둘째 방법은 마지막 곱을 세제곱의 차로 보이고, 부분 점수는 그 곱을
      // 확인하지 않은 상태로 둔다(검토 2-5).
      patch: (item, m, k) => {
        const a = X.times(m);
        const [u, V] = [a.minus(k), a.times(a).minus(a.times(k)).plus(k * k)];
        const [q, w] = [a.times(a).minus(k * k), a.times(a).times(a).times(a).plus(a.times(a).times(k * k)).plus(k ** 4)];
        const f = q.times(w);
        const base = m === 1 ? "x^2" : `${m * m}x^2`;
        return remark(
          remark(
            remark(
              item,
              1,
              3,
              `일차식과 이차식의 부호가 맞지 않는 것끼리 묶고 $(${u.tex})(${V.tex})=${a.pow(3).minus(k ** 3).tex}$${lastSound(a.pow(3).minus(k ** 3).tex) ? "이라고" : "라고"} 썼다.`,
            ),
            3,
            0,
            `둘째 방법으로 일차식끼리, 이차식끼리 묶으면 $(${u.tex})(${a.plus(k).tex})=${q.tex}$, $(${a.times(a).plus(a.times(k)).plus(k * k).tex})(${V.tex})=${w.tex}$이다. 이 두 식의 곱은 세제곱의 차의 꼴이므로 $(${q.tex})(${w.tex})=(${base})^3-${k * k}^3=${f.tex}$이다.`,
          ),
          3,
          1,
          `두 묶음을 바르게 전개했으나 그 곱이 $${f.tex}$임을 확인하지 않았다.`,
        );
      },
    }),
    "natural-coefficients-of-square": more<[number, number, number]>({
      domain: "세 자연수 a, b, c는 1~9이고, 발문에는 2ab, 2bc, 2ca를 쓴다",
      when: "공개한 판의 인자는 (a, b, c)이다.",
      branch: "1이 있음 / 모두 1보다 큼",
      load: "자연수 9 이하",
      each: () => spread(grid(span(1, 9), span(1, 9), span(1, 9)), "natural-coefficients-of-square"),
      // 제곱근을 구하지 않은 잘못의 값 (abc(a+b+c))²이 지나치게 크지 않게 한다.
      // c=1이면 «c에도 1을 넣음»이 정답과 같아 작은 쪽의 제곱수 보기가 없어진다.
      test: (a, b, c) => (c === 1 && "상수 c가 1") || (a * b * c * (a + b + c) > 150 && "값이 큼"),
      count: 9,
      // 같은 세 수의 자리만 바꾼 것은 풀이와 답((a+b+c)²)이 같은 문항이다(HC10103 재검토 138·142, 139·143).
      twin: (a, b, c) => [a, b, c].sort((x, y) => x - y).join(","),
      // 공개한 판의 실제 오답이 모두 정답보다 작아 정답이 늘 ⑤였다. 또 보기 가운데 제곱수가 정답 하나뿐이라 «계수의
      // 합은 제곱수»만으로 고를 수 있었다(검토 2-1의 139~147). 제곱수가 되는 실제 잘못을 작은 쪽 · 큰 쪽에 하나씩
      // 앞세운다(aim은 작은 쪽 · 큰 쪽에서 앞의 것부터 고른다).
      patch: (item, a, b, c) => {
        const [s, e] = [a + b + c, a * b + b * c + c * a];
        const w: [number, string][] = [
          [(a + b + 1) ** 2, "$x$, $y$에 $1$을 넣으면서 상수 $c$도 $1$로 바꾸어 넣었다."],
          [(a * b * c * s) ** 2, `세 식을 곱한 $(abc)^2=${(a * b * c) ** 2}$의 제곱근을 구하지 않고 $abc=${(a * b * c) ** 2}$로 두었다.`],
          [a * a + b * b + c * c, "두 항씩 곱한 항의 계수를 더하지 않았다."],
          [s, "대입한 값을 제곱하지 않았다."],
          [a * a + b * b + c * c + e, "두 항씩 곱한 것을 두 배 하지 않았다."],
          [s * s + 2 * e, "두 항씩 곱한 항의 계수에 $2$를 한 번 더 곱했다."],
          [s * s + c * c, "상수항 $c^2$을 두 번 더했다."],
        ];
        return aim({ ...item, wrong: w }, seat([a, b, c]));
      },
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
      // 제곱의 차처럼 세제곱의 차를 두 수의 차로 나누면 합이 된다고 본 값도 더한다(정답보다 큰 쪽이 넷이 되어야
      // 정답이 ①에도 놓인다).
      wrong: (k, a) => [
        [2 * (a + k) + k, `음수인 해 $n=-${a + k}$의 부호를 바꾸어 작은 수를 $${a + k}$로 잡았다.`],
        [
          ((a + k) ** 3 - a ** 3) / k,
          `제곱의 차처럼 세제곱의 차 $${(a + k) ** 3 - a ** 3}$을 두 수의 차 $${k}$로 나누면 두 수의 합이 된다고 보았다.`,
        ],
      ],
      // 작은 수 · 큰 수 · 합 · 곱이 모두 보기에 있으면 보기끼리 맞추어 답을 고른다(검토 2-1의 149~154). 작은 수만
      // 답한 보기는 쓰지 않는다.
      patch: (item, k, a) =>
        aim({ ...item, wrong: (item.wrong ?? []).filter((w) => w[1] !== "작은 수만 답했다.") }, seat([k, a])),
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
      domain: "모서리의 차 a는 1~4, 상한 D는 10~700",
      when: "공개한 판과 같다. x>a여야 작은 모서리가 양수이다.",
      branch: "끝의 값이 자연수 / 아님",
      load: "D 700 이하",
      each: () => spread(grid(span(1, 4), span(10, 700)), "spread-of-two-cubes"),
      // 답이 수십 개의 자연수를 늘어놓지 않게 한다(검토 2-7의 184 · 186 · 188 · 190).
      test: (a, D) =>
        (Math.floor(D / (6 * a * a)) - a > 6 && "답의 수가 많음") ||
        (Math.floor(D / (6 * a * a)) <= a && "맞는 x가 없음"),
      // 모서리의 차가 같으면 차를 식으로 나타내는 앞 절반이 글자까지 같고 한계값만 다르다(HC10103 확인 182~190).
      // 공개한 판이 차 1, 2를 둘씩, 3을 하나 썼으므로 차 3은 늘리지 않고(공개한 판의 열쇠가 막는다) 차 4만 둔다.
      // 차 4의 둘째 문항은 갈래 하나가 절반을 넘게 되어 하나만 둔다.
      count: 1,
      twin: (a, D) => (a === 4 ? `4,${Math.floor(D / (6 * a * a))}` : `${a}`),
      // 기준 2의 부분 점수가 만점과 같고(부등식을 세움), 끝의 값이 자연수가 아니면 «끝의 값을 빼놓음»이 답을 바꾸지
      // 않는다(검토 2-1의 185~192). 부분 점수는 풀지 않은 상태, 오류는 답이 바뀌는 잘못으로 적는다.
      patch: (item, a, D) => {
        const c = 6 * a * a;
        const top = Math.floor(D / c);
        const exact = D % c === 0;
        return remark(
          remark(item, 2, 1, `$${c}x\\le ${D}$를 세웠으나 $x$의 범위로 풀지 않았다.`),
          2,
          3,
          exact
            ? `이하라는 조건에서 끝의 값 $${top}$을 빼놓았다.`
            : `$\\dfrac{${D}}{${c}}$를 올림하여 $x\\le ${top + 1}$로 보았다.`,
        );
      },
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
      // r=1이면 나머지가 늘 1이라 «나머지를 그대로 씀»과 정답이 같다.
      test: (m, r) => r === 1 && "나머지가 1",
      count: 9,
      // 기준 1 · 2의 부분 점수가 만점과 같은 내용이고, 기준 3의 대안 «n=r일 때의 값으로 확인»은 한 경우의 확인이다.
      // 나머지의 세제곱이 나누는 수보다 작으면 오류 «상수항을 그대로 나머지라 함»이 정답이 된다(검토 2-1 · 2-2의
      // 175~183).
      patch: (item, m, r, M) => {
        const q = Math.floor(r ** 3 / M);
        let out = remark(item, 1, 1, `$n=${m}k+${r}$로 나타냈으나 세제곱을 전개하지 못했다.`);
        // 부분 점수는 만점 대안(«각 항의 나머지가 0임을 하나씩 보임»)과 겹치지 않는 덜 된 상태로, 기준 3의 대안은
        // 나머지의 값까지 구한 풀이로 적는다(HC10103 재검토 173~181).
        out = remark(out, 2, 1, `$k$가 있는 세 항 가운데 일부만 $${M}$의 배수임을 보였다.`);
        out = remark(
          out,
          3,
          2,
          q
            ? `$k$가 있는 부분이 $${M}$의 배수이므로 $n^3$과 $${r ** 3}$을 $${M}$으로 나눈 나머지가 같음을 들고, $${r ** 3}$을 $${M}$으로 나눈 나머지 $${r ** 3 % M}$을 구해도 된다.`
            : `$k$가 있는 부분이 $${M}$의 배수이므로 $n^3$과 $${r ** 3}$을 $${M}$으로 나눈 나머지가 같음을 들고, $${r ** 3}$이 $${M}$보다 작으므로 그대로 나머지라고 해도 된다.`,
        );
        return q ? out : remark(out, 3, 3, `$n$을 나눈 나머지 $${r}$을 그대로 $n^3$의 나머지라고 하였다.`);
      },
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
      // 부호만 바꾼 짝을 막으면 «후보가 하나»인 갈래가 모자라 일곱으로 줄인다(갈래마다 절반을 넘지 않는다).
      count: 7,
      // a, b의 부호만 바꾼 것은 세제곱의 두 계수도 부호만 바뀌어 풀이가 같다(HC10103 재검토 192 · 195 · 199).
      twin: (a, b, d) => `${Math.abs(a)},${Math.abs(b)},${d}`,
      // 공개한 판은 후보마다 «b²=…가 되어 맞는 정수가 없다»고 쓰는데, b²이 제곱수이면 거짓이다(검토 197: a=-6이면
      // b²=1). 그때는 둘째 식이 맞지 않음을 까닭으로 쓰고, 고른 a, b가 둘째 식도 만족함을 보인다(검토 193~201).
      patch: (item, a, b, d) => {
        const A = a * (a * a + 3 * b * b * d);
        const B = b * (3 * a * a + b * b * d);
        const s = Math.sign(a);
        const cand = span(1, Math.abs(A)).filter((v) => Math.abs(A) % v === 0 && v ** 3 <= Math.abs(A));
        const w = (v: number) => (v < 0 ? `(${v})` : `${v}`);
        const rows = cand.map((v) => {
          const top = Math.abs(A) / v - v * v;
          const sq = top % (3 * d) === 0 && top >= 0 ? top / (3 * d) : null;
          const r = sq === null ? null : Math.round(Math.sqrt(sq));
          const head = `$a=${s * v}$이면 $b^2=${sq === null ? `\\dfrac{${top}}{${3 * d}}` : sq}$`;
          if (v === Math.abs(a)) return `${head}이어서 $b=\\pm ${Math.abs(b)}$이`;
          if (r === null || r * r !== sq) return `${head}이 되어 맞는 정수 $b$가 없`;
          // b²은 제곱수이다: 둘째 식으로 지운다. b=0이면 둘째 식의 값이 0이다.
          const at = (t: number) => t * (3 * v * v + d * t * t);
          return r === 0
            ? `${head}에서 $b=0$이지만 둘째 식의 좌변이 $0$이 되어 $${B}$와 다르`
            : `${head}에서 $b=\\pm ${r}$이지만 둘째 식의 좌변이 $${at(r)}$ 또는 $${at(-r)}$이 되어 $${B}$와 다르`;
        });
        return aim(
          reline(
            item,
            2,
            `${rows.join("고, ")}다. 둘째 식의 우변이 ${B > 0 ? "양수" : "음수"}이므로 $b=${b}$이고, $${w(b)}\\times(3\\times ${w(a)}^2+${d}\\times ${w(b)}^2)=${B}$로 둘째 식도 맞는다. 따라서 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
          ),
          seat([a, b, d]),
        );
      },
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
      // 네 상수를 함께 옮기면(x를 x+t로) 최솟값이 같은 문항이다(검토 2-6의 212 · 214 · 215 — 공개한 문항을 옮긴 것).
      // 간격만 보고, 거꾸로 놓은 간격(x를 -x로)도 같은 열쇠로 둔다.
      twin: (a, b, c, d) => {
        const g = [b - a, c - a, d - a].join(",");
        const h = [d - c, d - b, d - a].join(",");
        return g < h ? g : h;
      },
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
      // n²을 3으로 나눈 나머지가 1인 까닭과 2d²의 나머지를 보이고, 대안은 n=3k+2 대신 n=3k-1로 놓는 것임을 밝힌다
      // (검토 2-3의 236~244). d가 3의 배수이면 9의 배수가 아니어서 제품의 검산이 거른다.
      patch: (item, d) => {
        const D = 2 * d * d;
        return remark(
          remark(
            item,
            2,
            0,
            `$n$이 $3$의 배수이면 $3n$이 $9$의 배수이다. $n$이 $3$의 배수가 아니면 $n=3k+1$ 또는 $n=3k+2$($k$는 음이 아닌 정수)이고, $(3k+1)^2=3(3k^2+2k)+1$, $(3k+2)^2=3(3k^2+4k+1)+1$이므로 $n^2$을 $3$으로 나눈 나머지는 $1$이다. 또 $${D}=3\\times ${(D - 2) / 3}+2$이므로 $n^2+${D}$은 $3$의 배수이고, $3n(n^2+${D})$는 $9$의 배수이다.`,
          ),
          2,
          2,
          `$n=3k+2$ 대신 $n=3k-1$로 놓고 전개하여 보여도 된다.`,
        );
      },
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
      // 세 문자의 세제곱의 인수분해는 다음 차시(HC10104)의 도구이다. 이 차시에서는 곱을 전개하여 같음을 보이고
      // 시작한다(검토 §3의 227~235).
      patch: (item) =>
        reline(
          item,
          0,
          `$(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$를 전개하면 $a$를 곱한 $a^3+ab^2+ac^2-a^2b-abc-a^2c$와 같이 $b$, $c$를 곱한 것도 나온다. 이를 모두 더하면 $a^2b$, $ab^2$과 같은 항은 부호가 다른 것끼리 지워지고 $a^3+b^3+c^3-3abc$만 남으므로 $a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이다.`,
        ),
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
          // a+b+c를 바르게 구한 채 p-q만 x의 계수로 두어야 이 값이 나온다(HC10103 재검토 244 ⑤).
          out.push([(6 * T + s * s) / 3, "$a+b+c=" + s + "$는 바르게 구했으나 $p-q$를 $x$의 계수 $" + 3 * T + "$로 두었다."]);
        return out;
      },
      // 답은 제곱의 합이라 음수인 보기는 풀지 않고 지운다(검토 2-5의 249 · 253).
      // 공개한 판의 둘째 줄은 둘째 인수를 까닭 없이 차의 제곱의 합의 절반으로 바꾼다(HC10104의 변형). 바로 전개하여
      // x가 있는 항이 지워짐을 보인다(HC10103 재검토 236 · 238~244).
      patch: (item, a, b, c) =>
        aim(
          {
            ...reline(
              item,
              1,
              "둘째 인수에 $A=x+a$, $B=x+b$, $C=x+c$를 넣어 전개하면 $A^2+B^2+C^2=3x^2+2(a+b+c)x+a^2+b^2+c^2$, $AB+BC+CA=3x^2+2(a+b+c)x+ab+bc+ca$이므로 $x$가 있는 항이 모두 지워져 $a^2+b^2+c^2-ab-bc-ca$만 남는다. 따라서 주어진 식은 $(3x+a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이다.",
            ),
            wrong: (item.wrong ?? []).filter((w) => Number(w[0]) >= 0),
          },
          seat([a, b, c]),
        ),
    }),
    "squeezed-between-cubes": more<[number, number, number]>({
      domain: "식의 세 계수(공개한 판과 같은 꼴)는 a는 2~6, b, c는 -12~12",
      when: "세제곱이 되는 n이 있는 것만 쓴다(제품의 검산이 거른다).",
      branch: "맞는 수가 둘 / 하나",
      load: "계수의 절댓값 12 이하",
      each: () => spread(grid(span(2, 6), span(-12, 12), span(-12, 12)), "squeezed-between-cubes"),
      // 풀이의 첫 줄은 «(주어진 수)-n³ = n(an+b)+c의 값은 a+b+c 이상이므로 양수», «(n+2)³-(주어진 수)도 양수»라고
      // 단언한다. n(an+b)가 n≥1에서 늘어나고(3a+b>0) a+b+c>0일 때만 참이다(검토 257: 최솟값이 n=1이 아님, 261:
      // 4n²-9는 n=1에서 음수). (n+2)³ 쪽도 n=1~300에서 양수인 것만 쓴다.
      test: (a, b, c) => {
        const plain = b > 0 && c > 0;
        if (!plain && !(3 * a + b > 0 && a + b + c > 0)) return "n³보다 큼을 보일 수 없음";
        const high = (n: number) => (n + 2) ** 3 - (n ** 3 + a * n * n + b * n + c);
        return !span(1, 300).every((n) => high(n) > 0) && "(n+2)³보다 작음을 보일 수 없음";
      },
      count: 9,
      // 공개한 판의 «n+1의 값을 답했다»(r+1)는 맞는 수가 둘이면 그 값이 아니고, «(n+2)³과 같다고 놓았다»는 어떤
      // 값에도 이르지 않으며, 음수 보기는 풀지 않고 지운다(검토 2-5 · 후반의 254~262). 설명대로 계산한 값만 쓴다.
      patch: (item, a, b, c) => {
        const roots = span(1, 60).filter((k) => k ** 3 + a * k * k + b * k + c === (k + 1) ** 3);
        const r = roots.reduce((s, v) => s + v, 0);
        const two = roots.length > 1;
        const [q2, q1, q0] = [a - 3, b - 3, c - 1];
        // 이차방정식의 다른 해가 자연수가 아닐 때만 «자연수가 아닌 해까지 더했다» · «두 해를 곱했다»가 뜻이 있다.
        const other = q2 && !two ? -q1 / q2 - r : NaN;
        const odd = !two && q2 !== 0 && !(Number.isInteger(other) && other >= 1);
        const w: [number, string][] = [
          ...(two
            ? ([
                [roots[0], "큰 수를 빠뜨렸다."],
                [roots[1], "작은 수를 빠뜨렸다."],
                [roots[0] * roots[1], "두 수를 곱했다."],
              ] as [number, string][])
            : []),
          [r + roots.length, two ? "두 수의 $n$ 대신 $n+1$의 값을 더했다." : "$n$ 대신 $n+1$의 값을 답했다."],
          [
            roots.reduce((s, v) => s + (v + 1) ** 3, 0),
            two ? "$n$ 대신 세제곱이 되는 두 수를 더했다." : "$n$ 대신 세제곱이 되는 수를 답했다.",
          ],
          ...(odd && Number.isInteger(-q1 / q2)
            ? ([[-q1 / q2, "자연수가 아닌 해까지 더했다."]] as [number, string][])
            : []),
          ...(odd && Number.isInteger(q0 / q2)
            ? ([[q0 / q2, "정리한 이차방정식의 두 해를 곱했다."]] as [number, string][])
            : []),
          // (n+1)³을 전개하다 항을 빠뜨리고 그 식의 자연수 해를 모두 더한 값(해가 있을 때만).
          ...(
            [
              [0, 3, 1, "3n^2"],
              [3, 0, 1, "3n"],
              [3, 3, 0, "1"],
            ] as const
          ).flatMap(([e2, e1, e0, lost]): [number, string][] => {
            const hit = span(1, 60).filter((k) => a * k * k + b * k + c === e2 * k * k + e1 * k + e0);
            const v = hit.reduce((s, x) => s + x, 0);
            return hit.length && v !== r ? [[v, `$(n+1)^3$을 전개할 때 $${lost}$을 빠뜨렸다.`]] : [];
          }),
        ];
        // 맞는 수가 하나인 조건은 실제 잘못 넷을 내는 것이 드물어(공개한 판의 갈래 3 : 2를 맞출 수 없다), 정리한
        // 이차식의 n²의 계수의 부호(양변에 -1을 곱하는지)로 가른다.
        return {
          ...aim({ ...item, wrong: w.filter(([v]) => v > 0) }, seat([a, b, c])),
          branch: a < 3 ? "정리한 식의 n²의 계수가 음수" : "정리한 식의 n²의 계수가 0 이상",
        };
      },
    }),
    "least-pair-sum-of-signed-numbers": more<[number, number]>({
      domain: "수의 개수 k는 5~21, 수의 절댓값 v는 1~4",
      when: "공개한 판과 같다.",
      branch: "수의 개수가 홀수 / 짝수",
      load: "k 21 이하",
      each: () => spread(grid(span(5, 21), span(1, 4)), "least-pair-sum-of-signed-numbers"),
      count: 9,
      // 핵심인 T=(S²-제곱의 합)/2는 다음 차시(HC10104)의 변형이다. 이 차시에서는 합의 제곱을 전개하는 데서
      // 시작한다(검토 §3의 263~271).
      patch: (item, k, v) =>
        reline(
          item,
          0,
          `$${k}$개의 수를 $x_1$, $x_2$, $\\cdots$, $x_{${k}}$, 그 합을 $S$, 구하는 합을 $T$라 한다. $S^2=(x_1+x_2+\\cdots+x_{${k}})^2$을 전개하면 각 수의 제곱이 한 번씩, 번호가 다른 두 수의 곱이 두 번씩 나온다. 각 수의 제곱은 $${v * v}$이므로 $S^2=${k}\\times ${v * v}+2T$, 곧 $T=\\dfrac{S^2-${k * v * v}}{2}$이다.`,
        ),
    }),
    // sum-from-gaps-of-cubes는 늘리지 않는다(검토 2-7의 272 · 277 · 279). 늘린 판은 마지막 수만 바뀌어 작은 수는
    // 직접 더해도 풀리고, 조건을 더하려면 발문이 달라야 한다(공개한 발문은 고치지 않는다).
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
      // 곱이 m인 세 정수의 조합을 모두 적는 풀이가 길어지지 않게 한다(검토 2-7의 296: 110가지).
      test: (a, b, c) => {
        const s = a + b + c;
        const m = (s ** 3 - (a ** 3 + b ** 3 + c ** 3)) / 3;
        return (!m && "곱이 0") || (triples(m).length > 16 && "조합이 많음");
      },
      count: 9,
      // 세 수의 부호를 모두 바꾸면(합과 세제곱의 합의 부호가 바뀜) 같은 문항이다(검토 2-6의 291 · 295).
      twin: (a, b, c) => `${Math.abs(a + b + c)}|${Math.abs(a ** 3 + b ** 3 + c ** 3)}`,
      // 기준 3의 오류 «음의 약수가 있는 조합을 빠뜨렸다»는 답의 조합에 음수가 없으면 답을 바꾸지 않는다(검토 2-1의
      // 292 · 295 · 298).
      patch: (item, a, b, c) => {
        const s = a + b + c;
        const m = (s ** 3 - (a ** 3 + b ** 3 + c ** 3)) / 3;
        const all = triples(m);
        const hit = all.filter(([u, v, w]) => u + v + w === 2 * s);
        // 기준 2의 만점 대안은 곱만 말해 부분 점수(«곱을 바르게 구함»)와 겹쳤다. 합도 쓴 풀이로 적는다(HC10103 재검토
        // 272~280).
        const out = remark(
          item,
          2,
          2,
          `$a+b=${s}-c$와 같이 고쳐 $(${s}-a)(${s}-b)(${s}-c)=${m}$으로 쓰고, 세 인수의 합이 $${2 * s}$임도 함께 써도 된다.`,
        );
        const negatives = (t: number[]) => t.filter((v) => v < 0).length;
        // 곱이 양수이면 음수가 든 조합은 음수가 둘인 조합이다. 그 조합이 답이면 «음의 약수를 빠뜨림»이 답을 바꾼다.
        if (m > 0 && hit.some((t) => negatives(t) > 0)) return out;
        // 곱이 음수이면 모든 조합에 음수가 있다. 답이 셋 다 음수인 조합에서만 나오면 그 조합을 빠뜨린 잘못을 쓴다
        // (재검토 277).
        if (m < 0 && hit.every((t) => negatives(t) === 3))
          return remark(out, 3, 3, `음수가 하나인 조합만 조사하고 셋 다 음수인 조합을 빠뜨렸다.`);
        if (all.length > hit.length)
          return remark(
            out,
            3,
            3,
            `곱이 $${m}$인 조합에서 세 인수의 합이 $${2 * s}$인지 확인하지 않고 다른 조합으로도 $(a, b, c)$를 구했다.`,
          );
        // 모든 조합의 합이 맞으면 합을 잘못 본 잘못으로 적는다(그 합인 조합이 없을 때만).
        if (!all.some(([u, v, w]) => u + v + w === s))
          return remark(out, 3, 3, `세 인수의 합을 $${s}$로 보아 맞는 조합이 없다고 하였다.`);
        throw Error("기준 3의 오류가 답을 바꾸지 않는다");
      },
    }),
    "cyclic-gaps-divisible-by-six": more<[number]>({
      domain: "값은 6~1300",
      when: "순서쌍이 있는 값만 쓴다(제품의 검산이 거른다). 두 차가 같은 값은 6u³ 꼴이라 1300까지 넓힌다.",
      branch: "맞는 p가 둘 이상 / 하나",
      load: "값 1300 이하",
      each: () => spread(span(6, 1300).map((v) => [v] as [number]), "cyclic-gaps-divisible-by-six"),
      count: 9,
      // 맞는 쌍을 공약수로 나누어 같으면 값만 세제곱배한 같은 문항이다. 두 차가 같은 것(k, k)만 있는 값은 모두
      // 공개한 (1, 1)의 배이다(검토 2-6의 281~).
      twin: (M) => {
        const f = cyclicPairs(M);
        const g = f.flat().reduce((x, y) => gcd(x, y), 0);
        return f.map(([u, v]) => `${u / g},${v / g}`).join(";");
      },
      // 공개한 판의 갈래(두 차가 같음 / 다름)에서 «같음»은 위의 열쇠로 막히므로, 조사한 p 가운데 맞는 것의 수로
      // 가른다. 또 «q(q+u)가 정수가 될 수 없으므로»는 거짓이다(검토 282~289: M이 u의 배수가 아니면 맞는 q가 없다).
      patch: (item, M) => {
        const low = span(1, M).filter((u) => 2 * u ** 3 <= M);
        const found = cyclicPairs(M);
        const rows = low.map((u) => {
          const hit = found.find(([p]) => p === u);
          return M % u
            ? `$p=${u}$이면 $${M}$이 $${u}$의 배수가 아니므로 맞는 자연수 $q$가 없다.`
            : `$p=${u}$이면 $q(q+${u})=${M / u}$에서 ${hit ? `$q=${hit[1]}$이다` : "맞는 자연수 $q$가 없다"}.`;
        });
        return {
          ...remark(
            item,
            3,
            0,
            // 이 기준의 흔한 오류(순서를 바꾼 경우를 빠뜨림)가 이 기준에서 감점되도록 만점 글이 그 경우까지 말한다
            // (HC10103 재검토 263~271).
            `$-3pq(p+q)=${-3 * M}$에서 $pq(p+q)=${M}$이다. $p\\le q$라 하면 $2p^3\\le ${M}$이므로 $p$는 ${list(low)}${low.length > 1 ? "만 조사하면 된다" : "뿐이다"}. ${rows.join(" ")} 두 수의 순서를 바꾼 경우까지 생각한다.`,
          ),
          branch: found.length > 1 ? "맞는 p가 둘 이상" : "맞는 p가 하나",
        };
      },
    }),
  },
  extra: x03Extra,
};
