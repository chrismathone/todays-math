/**
 * HC10112 여러 가지 인수분해 1 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p12.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적는다. 이 차시의 조건은 «공통부분 ·
 * 네 일차식의 상수 · 제곱의 밑»이어서 x를 -x로(y를 -y로) 바꾸거나, 네 상수를 함께 옮기거나(x 대신 x+t), 이름을
 * 맞바꾸거나, 식 전체에 같은 수를 곱하는 것만으로 같은 문항이 된다. 유형 안의 열쇠(`twin`)는 이 바꿈을 지운 꼴로
 * 짓는다. 판단이 같은 묶음은 늘린 문항만 세어 다섯까지 둔다(총괄 2 — 두 갈래면 갈래 상한으로 넷이 될 수 있다).
 *
 * 늘리지 않는 공개 유형(까닭)
 * - shared-factors-of-two-quartics, polynomial-put-into-itself, two-ways-to-complete-the-square,
 *   constants-with-a-shared-linear-factor, real-numbers-behind-a-substitution, pair-by-equal-products,
 *   integer-points-on-a-fourth-power-curve, all-constants-for-a-perfect-square, natural-number-giving-a-prime,
 *   prove-no-integer-splitting, coefficients-with-exact-number-of-negatives, integers-for-a-given-square:
 *   조건 사이의 관계(두 경우가 겹치는지, 버리는 값이 있는지, 소수가 하나뿐인지 등)를 갈래로 삼아 조건 하나를 바꾸면
 *   갈래가 바뀌거나 문항이 성립하지 않는다. 이번 판에서는 열쇠를 바르게 지을 만큼 읽고 검산하지 못해 늘리지 않았다
 *   (보고서에 적음).
 * - substitute-and-check-again, common-part-without-the-linear-term: 조건 넷 · 다섯이 서로 얽혀(짝을 지은 뒤의 상수,
 *   빠진 일차항) 같은 식을 내는 다른 조건을 가리는 열쇠를 이번 판에서 짓지 못했다.
 * - square-numbers-near-a-product, count-of-splitting-coefficients: 조건이 수 하나라 공용 «배수» 열쇠에 걸려 후보가
 *   모두 공개한 판과 같은 문항으로 읽힌다(HC10111의 같은 까닭 — 직접 돌려 0/4).
 * - integers-with-negative-quartic-value: 공개한 오답(양의 정수만 · 경계를 빠뜨림 · 경계 바깥 · 모든 자연수)이 늘
 *   정답의 위아래에 같은 수로 놓여 정답이 ②③ 두 자리에만 온다(소금을 바꿔도 같음 — 공용 시험 «자리 세 곳»).
 */
import { more, type HighExpansion } from "../spec";
import { rootOf } from "./factor";
import { grid, nonzero, span, spread } from "./grid";
import { gcd, least, turn } from "./x10kit";

const sorted = (...vs: number[]) => [...vs].sort((x, y) => x - y).join(",");
/** 네 상수 a<b<c<d(a+d=b+c)의 간격 열쇠 — 옮김과 x를 -x로 바꾼 것을 지운다 */
const gaps = (a: number, b: number, c: number, d: number) =>
  least(`${b - a},${c - a},${d - a}`, `${d - c},${d - b},${d - a}`);
/** 제곱수인가 */
const square = (v: number) => v >= 0 && rootOf(v) !== undefined;

export const x12: HighExpansion = {
  lesson: "HC10112",
  more: {
    "linear-factor-after-substitution": more<[number, number, number, number]>({
      domain: "두 짝 (r, s), (u, v)는 -6~6(0 제외), r+s=u+v",
      when: "네 근이 서로 다르다.",
      branch: "치환한 식의 상수항이 양수 / 음수",
      load: "근의 절댓값 8 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6))
            .map(
              ([r, s, u]) =>
                [r, s, u, r + s - u] as [number, number, number, number],
            )
            .filter(([, , , v]) => v !== 0 && Math.abs(v) <= 8),
          "linear-factor-after-substitution",
        ),
      test: (r, s, u, v) =>
        (new Set([r, s, u, v]).size < 4 && "근이 겹침") ||
        (r + s === 0 && "공통부분이 x²"),
      count: 5,
      // 같은 식에서 다른 근을 정답으로 고른 것, 두 짝을 맞바꾼 것, x를 -x로 바꾼 것(모든 근의 부호)은 같은 문항이다.
      twin: (r, s, u, v) =>
        least(
          ...[1, -1].map((d) => {
            const p = [sorted(d * r, d * s), sorted(d * u, d * v)].sort();
            return p.join("|");
          }),
        ),
      patch: turn,
    }),
    "even-quartic-with-one-square": more<[number, number, number]>({
      domain: "a는 1~5, 남은 이차식의 상수항 b는 ±1~12",
      when: "-b가 제곱수가 아니다(x²+b를 더 나눌 수 없다).",
      branch: "남은 이차식의 상수항이 양수 / 음수",
      load: "계수 150 이하",
      each: () =>
        spread(
          grid(span(1, 5), nonzero(12)).map(
            ([p, k]) => [p, k, 0] as [number, number, number],
          ),
          "even-quartic-with-one-square",
        ),
      test: (p, k) =>
        (square(-k) && "x²+b가 더 나뉨") ||
        (Math.abs(k * p * p) > 150 && "값이 큼"),
      count: 5,
      twin: (p, k) => `${p}|${k}`,
      patch: turn,
    }),
    "two-letter-common-part": more<[number, number, number]>({
      domain: "두 상수 a<b는 -7~7(0 제외), y의 계수 k는 ±1~3",
      when: "a+b≠0(일차항이 남는다).",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "상수의 절댓값 7 이하",
      each: () =>
        spread(
          grid(nonzero(7), nonzero(7), nonzero(3)).filter(([a, b]) => a < b),
          "two-letter-common-part",
        ),
      test: (a, b) => a + b === 0 && "일차항이 없음",
      count: 5,
      // y를 -y로 바꾸면 k의 부호가, x와 y를 함께 -x, -y로 바꾸면 (a, b)가 (-b, -a)로 바뀐다.
      twin: (a, b, k) => `${least(`${a},${b}`, `${-b},${-a}`)}|${Math.abs(k)}`,
    }),
    "even-quartic-as-gap-of-squares": more<[number, number]>({
      domain: "a는 1~6, b는 ±1~12",
      when: "x²±ax+b를 정수 계수로 더 나눌 수 없다(a²-4b가 제곱수가 아니다).",
      branch: "완전제곱식의 상수항이 양수 / 음수",
      load: "계수 150 이하",
      each: () =>
        spread(grid(span(1, 6), nonzero(12)), "even-quartic-as-gap-of-squares"),
      test: (a, b) =>
        (square(a * a - 4 * b) && "더 나뉨") || (b * b > 150 && "값이 큼"),
      count: 5,
      twin: (a, b) => `${a}|${b}`,
    }),
    "group-three-terms-into-square": more<[number, number]>({
      domain: "p는 ±1~7, y의 계수 k는 ±1~4",
      when: "늘 성립한다.",
      branch: "일차항의 계수가 양수 / 음수",
      load: "계수 60 이하",
      each: () =>
        spread(grid(nonzero(7), nonzero(4)), "group-three-terms-into-square"),
      count: 5,
      // x를 -x로 바꾸면 p의, y를 -y로 바꾸면 k의 부호가 바뀐다.
      twin: (p, k) => `${Math.abs(p)}|${Math.abs(k)}`,
    }),
    "pair-four-linear-factors": more<[number, number, number, number, number]>({
      domain:
        "네 상수 a<b<c<d(a는 -5~2, 이웃한 차 1~3, a+d=b+c), 짝을 지은 뒤의 상수 m은 -30~30",
      when: "x²+sx+m이 정수 계수로 나뉜다(검산이 고른다).",
      branch: "공통부분의 일차항이 양수 / 음수",
      load: "상수 30 이하",
      each: () =>
        spread(
          grid(span(-5, 2), span(1, 3), span(1, 3), span(-30, 30)).map(
            ([a, g, h, m]) =>
              [a, a + g, a + g + h, a + 2 * g + h, m] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "pair-four-linear-factors",
        ),
      test: (a, b, c, d) => a + d === 0 && "공통부분이 x²",
      count: 5,
      // 네 상수를 함께 옮긴 것(x 대신 x+t)과 x를 -x로 바꾼 것은 같은 문항이다. 더하는 상수 e까지 같으면 같은 식이다.
      twin: (a, b, c, d, m) => {
        const [u, w] = [a * d, b * c];
        return `${gaps(a, b, c, d)}|${m * (u + w - m) - u * w}`;
      },
      patch: turn,
    }),
    "square-root-of-four-number-product": more<[number, number]>({
      domain: "첫 수 v는 5~40, 간격 d는 1~5",
      when: "늘 성립한다.",
      branch: "이어진 네 수 / 간격이 1보다 큰 네 수",
      load: "N 2000 이하",
      each: () =>
        spread(
          grid(span(5, 40), span(1, 5)),
          "square-root-of-four-number-product",
        ),
      test: (v, d) => v * v + 3 * d * v + d * d > 2000 && "값이 큼",
      count: 5,
      // 두 수를 같은 배로 늘이면 N도 같은 배가 된다.
      twin: (v, d) => {
        const g = gcd(v, d);
        return `${v / g}|${d / g}`;
      },
    }),
    "find-the-hidden-common-part": more<[number, number, number]>({
      domain: "y의 계수 a는 ±1~4, 두 상수 b<c는 -7~7",
      when: "b+c≠0(일차식이 남는다).",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "계수 60 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(7), nonzero(7)).filter(([, b, c]) => b < c),
          "find-the-hidden-common-part",
        ),
      test: (_a, b, c) => b + c === 0 && "일차식이 없음",
      count: 5,
      // y를 -y로 바꾸면 a의, x와 y를 함께 바꾸면 (b, c)가 (-c, -b)로 바뀐다.
      twin: (a, b, c) => `${Math.abs(a)}|${least(`${b},${c}`, `${-c},${-b}`)}`,
    }),
    "complete-two-squares-at-once": more<[number, number]>({
      domain: "p, k는 ±1~7",
      when: "|p|≠|k|(상수항이 0이 아니다).",
      branch: "상수항이 양수 / 음수",
      load: "상수항 50 이하",
      each: () =>
        spread(grid(nonzero(7), nonzero(7)), "complete-two-squares-at-once"),
      test: (p, k) => Math.abs(p) === Math.abs(k) && "상수항이 0",
      count: 5,
      // x를 -x로, y를 -y로 바꾸면 p, k의 부호가 바뀐다. x와 y를 맞바꾸면 식 전체에 -1을 곱한 것이다.
      twin: (p, k) => sorted(Math.abs(p), Math.abs(k)),
    }),
    "one-factor-gives-its-mirror": more<[number, number]>({
      domain: "p는 ±1~6, 상수항 k는 ±1~9",
      when: "늘 성립한다.",
      branch: "인수의 상수항이 양수 / 음수",
      load: "계수 100 이하",
      each: () =>
        spread(grid(nonzero(6), nonzero(9)), "one-factor-gives-its-mirror"),
      test: (p, k) => Math.abs(2 * k - p * p) + k * k > 100 && "값이 큼",
      count: 5,
      // x를 -x로 바꾸면 두 인수가 맞바뀐다(p의 부호).
      twin: (p, k) => `${Math.abs(p)}|${k}`,
    }),
    "constant-making-a-perfect-square": more<
      [number, number, number, number, number]
    >({
      domain: "네 상수 a<b<c<d(a는 -6~2, 이웃한 차 1~4, a+d=b+c)",
      when: "ad와 bc의 차가 짝수이다(검산이 고른다).",
      branch: "공통부분의 일차항이 양수 / 음수",
      load: "답의 절댓값 99 이하",
      each: () =>
        spread(
          grid(span(-6, 2), span(1, 4), span(1, 4)).map(
            ([a, g, h]) =>
              [a, a + g, a + g + h, a + 2 * g + h, 0] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "constant-making-a-perfect-square",
        ),
      test: (a, b, c, d) =>
        (a + d === 0 && "공통부분이 x²") ||
        ((a * d - b * c) % 2 !== 0 && "k가 정수가 아님"),
      count: 5,
      // 옮김과 x를 -x로 바꾼 것은 같은 문항이다(간격이 같으면 k도 같다).
      twin: (a, b, c, d) => gaps(a, b, c, d),
      patch: turn,
    }),
    "refactor-then-pair-again": more<[number, number, number, number, number]>({
      domain:
        "네 상수 a<b<c<d(a는 -5~2, 이웃한 차 1~3, a+d=b+c), 짝을 지은 뒤의 상수 m은 -30~30",
      when: "x²+sx+m이 정수 계수로 나뉜다(검산이 고른다).",
      branch: "새 공통부분의 일차항이 양수 / 음수",
      load: "상수 30 이하",
      each: () =>
        spread(
          grid(span(-5, 2), span(1, 3), span(1, 3), span(-30, 30)).map(
            ([a, g, h, m]) =>
              [a, a + g, a + g + h, a + 2 * g + h, m] as [
                number,
                number,
                number,
                number,
                number,
              ],
          ),
          "refactor-then-pair-again",
        ),
      test: (a, b, c, d) => a + d === 0 && "공통부분이 x²",
      count: 5,
      twin: (a, b, c, d, m) => {
        const [u, w] = [a * d, b * c];
        return `${gaps(a, b, c, d)}|${m * (u + w - m) - u * w}`;
      },
    }),
    "triangle-from-fourth-powers": more<[number, number, number]>({
      domain:
        "피타고라스 세 수(a<b<c) — m>n≥1, 서로소, 홀짝이 다른 (m, n)으로 짓고 1배 또는 2배",
      when: "빗변 100 이하",
      branch: "빗변의 길이가 홀수 / 짝수",
      load: "빗변 100 이하",
      each: () => {
        const out: [number, number, number][] = [];
        for (const [m, n, t] of grid(span(2, 9), span(1, 8), [1, 2]))
          if (m > n && gcd(m, n) === 1 && (m - n) % 2) {
            const [p, q] = [m * m - n * n, 2 * m * n].sort((x, y) => x - y);
            if (t * (m * m + n * n) <= 100)
              out.push([t * p, t * q, t * (m * m + n * n)]);
          }
        return spread(out, "triangle-from-fourth-powers");
      },
      // 서로소인 세 수는 빗변이 늘 홀수라 공개한 판(홀수 넷)과 합친 갈래 상한에 걸린다 — 짝수 갈래(2배)를 더해 셋.
      count: 3,
      // 세 변을 같은 배로 늘인 것은 같은 문항이다(공개한 판의 6, 8, 10도 3, 4, 5와 같은 열쇠).
      twin: (a, b, c) => {
        const g = gcd(gcd(a, b), c);
        return `${a / g},${b / g},${c / g}`;
      },
    }),
  },
  extra: [],
};
