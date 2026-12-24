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
import { reline, remark, retext } from "../more";
import { more, type HighExpansion, type Wrong } from "../spec";
import { rootOf } from "./factor";
import { grid, nonzero, span, spread } from "./grid";
import { split } from "./kit";
import { C, X } from "./linear";
import { x12Extra } from "./x12extra";
import { gcd, least, turn } from "./x10kit";

const sorted = (...vs: number[]) => [...vs].sort((x, y) => x - y).join(",");
/** 네 상수 a<b<c<d(a+d=b+c)의 간격 열쇠 — 옮김과 x를 -x로 바꾼 것을 지운다 */
const gaps = (a: number, b: number, c: number, d: number) =>
  least(`${b - a},${c - a},${d - a}`, `${d - c},${d - b},${d - a}`);
/**
 * 간격 열쇠에 늘이기(x 대신 tx를 넣고 식 전체를 t⁴으로 나눔)까지 지운다. 간격을 t로 나누면 더하는 상수 e는 t⁴으로
 * 나뉜다(HC10112 검토 — 59와 60, 47 · 49와 공개 문항이 x=2t+1로 같은 문항이었다).
 */
const stretch = (a: number, b: number, c: number, d: number, e = 0) => {
  const g = gcd(gcd(b - a, c - a), d - a);
  for (let t = g; t > 1; t--)
    if (g % t === 0 && e % t ** 4 === 0)
      return `${gaps(0, (b - a) / t, (c - a) / t, (d - a) / t)}|${e / t ** 4}`;
  return `${gaps(a, b, c, d)}|${e}`;
};
/** 수 p와 그 제곱 자리의 수 q의 열쇠: x 대신 tx를 넣으면 p는 t배, q는 t²배가 된다 — 가장 크게 줄인 것 */
const shrink = (p: number, q: number) => {
  for (let t = Math.abs(p); t > 1; t--)
    if (p % t === 0 && q % (t * t) === 0) return `${p / t}|${q / (t * t)}`;
  return `${p}|${q}`;
};
/** 두 수를 같은 수로 나눈 것(x, y를 함께 늘인 것) */
const cut = (...vs: number[]) => {
  const g = vs.reduce((s, v) => gcd(s, v), 0) || 1;
  return vs.map((v) => v / g);
};
/** 제곱수인가 */
const square = (v: number) => v >= 0 && rootOf(v) !== undefined;
/** x²+bx+c가 네 근 rs 가운데 둘을 근으로 갖는가(곧 네 일차식의 곱의 인수인가) */
const divides = (rs: readonly number[], b: number, c: number) => {
  const q = rootOf(b * b - 4 * c);
  return (
    q !== undefined &&
    q > 0 &&
    rs.includes((-b - q) / 2) &&
    rs.includes((-b + q) / 2)
  );
};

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
      // 같은 식에서 다른 근을 정답으로 고른 것, 두 짝을 맞바꾼 것, x를 -x로 바꾼 것(모든 근의 부호), 네 근을 같은 배로
      // 늘인 것(x 대신 tx)은 같은 문항이다.
      twin: (r, s, u, v) => {
        const [R, S, U, W] = cut(r, s, u, v);
        return least(
          ...[1, -1].map((d) => {
            const p = [sorted(d * R, d * S), sorted(d * U, d * W)].sort();
            return p.join("|");
          }),
        );
      },
      // HC10112 검토 9: 보기가 일차식이면 보기의 근 하나씩을 넣어 보기만 해도 정답만 0이 된다. 보기를 이차식으로
      // 바꾸어(정답은 치환한 식에서 바로 나오는 이차식인 인수) 넣어 볼 수 하나가 없게 한다. 오답은 실제 잘못에서
      // 나온 이차식이고, 주어진 식을 나누는 것은 뺀다(검산이 보기 가운데 나누는 것이 하나뿐인지 다시 본다).
      patch: (item, r, s, u, v) => {
        const a = -(r + s);
        // 정답은 둘째 짝의 이차식이다(첫 짝으로 하면 같은 짝을 가진 두 문항의 정답과 보기가 같아졌다).
        const [k, m] = [r * s, u * v];
        const ws: [number, number, string][] = [
          [a, -m, "이차식인 인수의 상수항의 부호를 반대로 썼다."],
          [-a, m, "$A$에 공통부분을 다시 넣을 때 일차항의 부호를 반대로 썼다."],
          [a, m + k, "치환한 식의 일차항의 계수를 인수의 상수항으로 보았다."],
          [a, m * k, "치환한 식의 상수항을 그대로 인수의 상수항으로 보았다."],
          [a, -k, "다른 이차식인 인수의 상수항의 부호를 반대로 썼다."],
          [
            -a,
            k,
            "다른 이차식인 인수에 공통부분을 넣을 때 일차항의 부호를 반대로 썼다.",
          ],
        ];
        const answer = C(1, a, m).tex;
        const wrong = ws
          .filter(
            ([b, c]) =>
              !divides([r, s, u, v], b, c) &&
              !(b === a && (c === m || c === k)),
          )
          .map(([b, c, why]): Wrong => [C(1, b, c).tex, why]);
        const steps = [...item.steps];
        steps[2] = `따라서 보기 가운데 주어진 식의 인수인 것은 $${answer}$이다.`;
        return { ...item, answer: `$${answer}$`, wrong, steps };
      },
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
      // x 대신 tx를 넣고 식을 t⁴으로 나누면 a는 t배, b는 t²배다.
      twin: (p, k) => shrink(p, k),
      // HC10112 검토 ㄴ1 · 2 · 4: 오답 설명을 적힌 대로 계산한 값으로. 모두 부호를 바꾸는 설명은 인수분해하지 않은 채
      // 더한 값이고, «합과 곱이 맞는 두 수를 잘못»(정답+1)은 어떤 두 수인지 적을 수 있는 잘못으로 바꾼다.
      patch: (item, p, k, under) => {
        const wrong = split(
          p + k,
          [
            [p - k, "상수항의 부호를 반대로 보았다."],
            [p * p + k, "제곱인 수를 다시 인수분해하지 않고 그대로 더했다."],
            [-p + k, "자연수라는 조건을 쓰지 않았다."],
            [
              k - p * p,
              `$x^2-${p * p}$을 다시 인수분해하지 않고 두 이차식의 상수항을 더했다.`,
            ],
            [
              p * p - k,
              "부호를 모두 반대로 보고, 다시 인수분해하지 않은 채 두 상수항을 더했다.",
            ],
            [p * k, "$a+b$가 아니라 $ab$의 값을 구했다."],
            // 채우는 이웃 값의 까닭(흐린 설명이라 보기로 앞세우지 않는다)
            [p + k + 1, "합과 곱이 맞는 두 수를 잘못 계산했다."],
          ],
          under,
        );
        return turn({ ...item, wrong }, p, k, under);
      },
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
      // y 대신 ty를 넣으면 k만 바뀌고(HC10112 검토 — 16과 17), x와 y를 함께 -x, -y로 바꾸면 (a, b)가 (-b, -a)로,
      // 함께 늘이면 (a, b)가 같은 배로 바뀐다. 남는 것은 (a, b)를 줄인 것뿐이다.
      twin: (a, b) => {
        const [p, q] = cut(a, b);
        return least(`${p},${q}`, `${-q},${-p}`);
      },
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
      // x 대신 tx를 넣고 식을 t⁴으로 나누면 a는 t배, b는 t²배다(HC10112 검토 — (3, -9)는 공개한 (1, -1)).
      twin: (a, b) => shrink(a, b),
      // a=1이면 해설이 «x²=x²이므로»가 된다(검토 ㄹ1).
      patch: (item) =>
        retext(item, "$x^2=x^2$이므로", "빼는 항이 $x$의 제곱이므로"),
    }),
    "group-three-terms-into-square": more<[number, number]>({
      // y의 계수 k는 양수만 쓴다 — y를 -y로 바꾼 같은 문항이고, 음수이면 해설이 «(-4y)²»처럼 까닭 없이 음수를
      // 제곱한다(검토 ㄹ2).
      domain: "p는 ±1~7, y의 계수 k는 1~4",
      when: "늘 성립한다.",
      branch: "일차항의 계수가 양수 / 음수",
      load: "계수 60 이하",
      each: () =>
        spread(grid(nonzero(7), span(1, 4)), "group-three-terms-into-square"),
      count: 5,
      // x를 -x로 바꾸면 p의, y를 -y로 바꾸면 k의 부호가 바뀌고, x와 y를 함께 늘이면 (p, k)가 같은 배가 된다(검토 —
      // 공개-23의 (1, 2)와 (-2, 4)).
      twin: (p, k) => cut(Math.abs(p), Math.abs(k)).join("|"),
      // 검토 ㄷ1 · 2: 묶는 까닭을 보는 기준이 없었고, 기준 1이 허용한 «x에 대한 이차식으로 보고 상수항을 인수분해»는
      // 완전제곱식에 이르지 않아 기준 2 · 3의 점수를 받을 수 없었다. 까닭은 기준 3에서 보고, 기준 1의 다른 풀이는
      // 이어지는 기준에서도 점수를 받는 것으로 바꾼다.
      patch: (item, _p, k) => {
        const third = item.steps[2] as readonly string[];
        let next = remark(
          item,
          0,
          2,
          `$y$가 든 항 $-${k === 1 ? "" : k * k}y^2$을 먼저 떼어 놓고 남은 세 항을 모아도 된다.`,
        );
        next = remark(
          next,
          2,
          0,
          `${third[0]} 네 항에 공통인 인수가 없으므로, 세 항을 완전제곱식으로 묶어야 남은 항과 함께 제곱의 차 공식을 쓸 수 있다.`,
        );
        next = remark(
          next,
          2,
          1,
          "남은 항을 제곱으로 보았으나 세 항을 묶는 까닭을 밝히지 않았다.",
        );
        // 마지막 재검토 고칠 흠 1(23): 남은 항이 -y²이면 계수가 1이라 «계수를 제곱으로 고치지 않음»은 잘못이 아니다.
        if (k === 1)
          next = remark(
            next,
            2,
            3,
            "남은 항 $-y^2$의 부호를 빠뜨려 두 제곱의 합으로 보았다.",
          );
        // 까닭을 기준 3으로 옮겼으므로 끝 줄은 되짚기로 바꾼다(같은 문장을 두 번 쓰지 않게).
        return reline(
          next,
          4,
          "두 인수를 다시 곱하면 주어진 식이 되므로 인수분해가 바르다.",
        );
      },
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
      // 늘인 것(간격 t배 · e는 t⁴배)도 같은 문항이다.
      twin: (a, b, c, d, m) => {
        const [u, w] = [a * d, b * c];
        return stretch(a, b, c, d, m * (u + w - m) - u * w);
      },
      // 검토 ㄴ3: 근이 0이거나 부호를 바꾼 일차식이 참 인수이면 공개 판은 x+9를 «부호를 반대로»로 적었다 — 나올 길이
      // 없는 보기다. 그 오답은 빼고, «합과 곱이 맞는 두 수를 잘못»(이차식+1)도 적을 수 있는 잘못(더한 상수를 빼고
      // 짝지은 두 일차식의 곱)으로 바꾼다. 나머지 오답의 차례는 그대로다.
      patch: (item, a, b, c, d, m) => {
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const k = u + w - m;
        const q = rootOf(s * s - 4 * m) ?? 0;
        const rs = [(-s - q) / 2, (-s + q) / 2];
        const T = C(1, s, 0);
        // 마지막 재검토 고칠 흠 2(30 ⑤): 끝의 상수를 «더한 상수를 빼고»라 하면 뺄셈으로 읽힌다 — 끝의 수를 그대로 적는다.
        const e = m * k - u * w;
        const end = e < 0 ? `끝에서 뺀 $${-e}$를` : `끝에 더한 $${e}$를`;
        const flips = rs
          .filter((r) => !rs.includes(-r))
          .map((r): Wrong => [
            X.plus(r).tex,
            "일차식인 인수의 상수항의 부호를 반대로 썼다.",
          ]);
        const wrong: Wrong[] = [
          [
            C(1, -s, k).tex,
            "공통부분을 되돌릴 때 일차항의 부호를 반대로 썼다.",
          ],
          [T.plus(u + w).tex, "치환한 식의 계수를 상수항으로 보았다."],
          ...flips,
          [T.minus(k).tex, "이차식인 인수의 상수항의 부호를 반대로 썼다."],
          [
            T.plus(u).tex,
            `주어진 식의 ${end} 생각하지 않고, 짝지은 $${X.plus(a).tex}$, $${X.plus(d).tex}$의 곱을 그대로 인수로 보았다.`,
          ],
          [
            T.plus(w).tex,
            `주어진 식의 ${end} 생각하지 않고, 짝지은 $${X.plus(b).tex}$, $${X.plus(c).tex}$의 곱을 그대로 인수로 보았다.`,
          ],
        ];
        return { ...item, wrong };
      },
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
      // y 대신 ty를 넣으면 a만 바뀌고, x와 y를 함께 바꾸면 (b, c)가 (-c, -b)로, 함께 늘이면 같은 배로 바뀐다
      // (two-letter-common-part와 같은 까닭 — 검토가 16과 17에서 찾은 흠을 이 유형에서도 막는다).
      twin: (_a, b, c) => {
        const [p, q] = cut(b, c);
        return least(`${p},${q}`, `${-q},${-p}`);
      },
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
      // x를 -x로, y를 -y로 바꾸면 p, k의 부호가 바뀐다. x와 y를 맞바꾸면 식 전체에 -1을 곱한 것이다. x와 y를 함께
      // 늘이면 (p, k)가 같은 배가 된다.
      twin: (p, k) => sorted(...cut(Math.abs(p), Math.abs(k))),
      // 검토 ㄷ2 · 3: 기준 1이 허용한 «x에 대한 이차식으로 보고 인수분해»는 완전제곱식에 이르지 않고 발문이 정한
      // 방법과도 다르다. 같은 완전제곱식에 이르는 다른 길로 바꾼다. 기준 3의 오류는 «확인을 적지 않음»이 아니라 식이
      // 달라진 잘못으로 적는다.
      patch: (item, p) => {
        const next = remark(
          item,
          0,
          2,
          `$(${X.plus(p).tex})^2$을 전개한 식과 $x$가 든 두 항을 견주어 더할 상수를 정해도 된다.`,
        );
        return remark(next, 2, 3, "상수항을 맞추지 않아 식이 처음과 달라졌다.");
      },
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
      // x를 -x로 바꾸면 두 인수가 맞바뀐다(p의 부호). x 대신 tx를 넣고 식을 t⁴으로 나누면 p는 t배, k는 t²배다.
      twin: (p, k) => shrink(Math.abs(p), k),
    }),
    "constant-making-a-perfect-square": more<
      [number, number, number, number, number]
    >({
      // 늘인 것을 같은 문항으로 세자 이웃한 차 1~4에서는 모양이 셋만 남아(검토 47 · 49 — 공개 문항의 반) 차를 5까지
      // 넓혀 47 · 49 자리의 수를 바꾼다.
      domain: "네 상수 a<b<c<d(a는 -6~2, 이웃한 차 1~5, a+d=b+c)",
      when: "ad와 bc의 차가 짝수이다(검산이 고른다).",
      branch: "공통부분의 일차항이 양수 / 음수",
      load: "답의 절댓값 99 이하",
      each: () =>
        spread(
          grid(span(-6, 2), span(1, 5), span(1, 5)).map(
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
      // 옮김과 x를 -x로 바꾼 것은 같은 문항이다(간격이 같으면 k도 같다). 간격을 같은 배로 늘인 것도 같은 문항이다
      // (k는 t⁴배 — 검토의 47 · 49가 공개 문항의 반).
      twin: (a, b, c, d) => stretch(a, b, c, d),
      // 검토 ㄴ6: «일차항의 계수의 반을 쓰지 않았다»는 b에만 그 잘못을 쓰고 k는 바르게 둔 값이다. 그대로 적는다.
      // «완전제곱식의 상수항을 잘못 계산했다»(정답+1)는 적을 수 있는 잘못으로 바꾼다.
      patch: (item, a, b, c, d, under) => {
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const h = (u + w) / 2;
        const k = ((u - w) / 2) ** 2;
        const out = s + h + k;
        const wrong = split(
          out,
          [
            [k, "더한 상수만 답했다."],
            [s + h, "더한 상수를 빠뜨리고 더했다."],
            [s + h + 4 * k, "상수항의 차의 반이 아니라 차를 제곱했다."],
            [
              s + u + w + k,
              `$k$는 바르게 구하고 $b$에는 반으로 나누지 않은 수 $${u + w}$를 썼다.`,
            ],
            [out - 2 * s, "일차항의 부호를 반대로 썼다."],
            [
              s + h + h * h,
              `$${u * w}+k=${h * h}$에서 $${u * w}$를 옮기지 않고 $k$를 $${h * h}$로 놓았다.`,
            ],
            // 채우는 이웃 값의 까닭(흐린 설명이라 보기로 앞세우지 않는다)
            [out + 1, "완전제곱식의 상수항을 잘못 계산했다."],
          ],
          under,
        );
        return turn({ ...item, wrong }, a, b, c, d, under);
      },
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
      // 옮김 · 뒤집음 · 늘이기(간격 t배, 더하는 상수 t⁴배)를 지운다(검토 — 60은 59에 x=2t+1을 넣은 것이었다).
      twin: (a, b, c, d, m) => {
        const [u, w] = [a * d, b * c];
        return stretch(a, b, c, d, m * (u + w - m) - u * w);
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
  extra: x12Extra,
};
