/**
 * HC10104 곱셈공식의 변형 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p04.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x04extra.ts`에
 * 둔다. 이 차시의 조건은 대부분 «합 · 곱 · 차»의 수여서 x를 -x로(합의 부호만 바뀜), 두 수의 이름을 바꾸는 것만으로
 * 같은 문항이 된다. 그래서 거의 모든 유형에 답에 쓰이는 값의 열쇠(`twin`)를 적는다.
 */
import { aim, rewrong, seat } from "../more";
import { more, type HighCase, type Wrong } from "../spec";
import { x04Extra } from "./x04extra";
import { grid, nonzero, span, spread } from "./grid";
import type { HighExpansion } from "../spec";

const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 근호 안에 1이 아닌 제곱수의 약수가 없다(√8처럼 더 간단히 할 수 있는 수를 뺀다). */
const squareFree = (v: number) => [4, 9, 16, 25, 36].every((q) => v % q !== 0);
const cube = (s: number, m: number) => s ** 3 - 3 * m * s;
/** 정답 자리를 조건마다 돌린다(객관식). */
const turn = { patch: (item: HighCase, ...args: unknown[]) => aim(item, seat(args)) };
const evens = (a: number, b: number) => span(a, b).filter((v) => v % 2 === 0);

export const x04: HighExpansion = {
  lesson: "HC10104",
  more: {
    "gap-from-sum-and-product": more<[number, number]>({
      domain: "합 s는 ±1~14, 곱 m은 ±1~40",
      when: "s²-4m이 0보다 큰 제곱수여야 x-y가 자연수로 정해진다.",
      branch: "곱이 양수 / 음수",
      load: "s²-4m 400 이하",
      each: () =>
        spread(
          grid(nonzero(14), nonzero(40)).filter(([s, m]) => {
            const g = s * s - 4 * m;
            return g > 0 && g <= 400 && isSquare(g);
          }),
          "gap-from-sum-and-product",
        ),
      count: 9,
      // x, y를 -x, -y로 바꾸면 합의 부호만 바뀌고 차는 같다.
      twin: (s, m) => `${Math.abs(s)},${m}`,
      wrong: (s, m) =>
        [
          // 두 수를 구한 뒤 차 대신 한 수를 답한 값. d와 s는 홀짝이 같아 두 수는 정수이다.
          [(s + Math.sqrt(s * s - 4 * m)) / 2, "두 수를 구하고 차 대신 큰 수 $x$를 답으로 썼다."] as Wrong,
          [(s - Math.sqrt(s * s - 4 * m)) / 2, "두 수를 구하고 차 대신 작은 수 $y$를 답으로 썼다."] as Wrong,
          ...(isSquare(s * s - 2 * m) && s * s - 2 * m > 0
            ? [[Math.sqrt(s * s - 2 * m), "$(x-y)^2$을 $(x+y)^2-2xy$로 보아 곱의 두 배만 뺐다."] as Wrong]
            : []),
          ...(isSquare(s * s + 4 * m)
            ? [[Math.sqrt(s * s + 4 * m), "곱의 네 배를 빼지 않고 더했다."] as Wrong]
            : []),
        ],
      ...turn,
    }),
    "product-from-gap-and-squares": more<[number, number]>({
      domain: "차 d는 ±1~9, 제곱의 합 Q는 2~90",
      when: "Q-d²이 0이 아닌 짝수여야 곱이 0이 아닌 정수이다. 2Q≥d²이어야 실수 x, y가 있다.",
      branch: "곱이 양수 / 음수",
      load: "Q 90 이하",
      each: () => spread(grid(nonzero(9), span(2, 90)), "product-from-gap-and-squares"),
      test: (d, Q) =>
        ((Q - d * d) % 2 !== 0 && "곱이 정수가 아님") ||
        (Q === d * d && "곱이 0") ||
        (2 * Q < d * d && "실수인 두 수가 없음"),
      count: 9,
      twin: (d, Q) => `${Math.abs(d)},${Q}`,
      ...turn,
    }),
    "volume-gap-of-two-cubes": more<[number, number]>({
      domain: "두 변의 차 d는 1~7, 넓이 m은 1~30",
      when: "가로가 세로보다 길다(d>0). 넓이는 양수이다.",
      branch: "두 변의 길이가 자연수 / 무리수",
      load: "답 700 이하",
      each: () => spread(grid(span(1, 7), span(1, 30)), "volume-gap-of-two-cubes"),
      test: (d, m) => d ** 3 + 3 * m * d > 700 && "값이 큼",
      count: 9,
    }),
    "squares-of-three-gaps": more<[number, number]>({
      domain: "합 s는 ±1~10, 두 수씩의 곱의 합 e는 ±1~30",
      when: "답 2(s²-3e)는 실수의 차의 제곱의 합이므로 양수여야 한다(s²>3e).",
      branch: "곱의 합이 양수 / 음수",
      load: "답 300 이하",
      each: () => spread(grid(nonzero(10), nonzero(30)), "squares-of-three-gaps"),
      test: (s, e) => (s * s <= 3 * e && "실수가 없음") || (2 * (s * s - 3 * e) > 300 && "값이 큼"),
      count: 9,
      // a, b, c를 -a, -b, -c로 바꾸면 합의 부호만 바뀐다.
      twin: (s, e) => `${Math.abs(s)},${e}`,
    }),
    "squares-on-rectangle-sides": more<[number, number]>({
      domain: "둘레 L은 8~40의 짝수, 넓이 A는 2~99",
      when: "두 변이 실수이고 서로 달라야 한다(s²>4A, s=L/2).",
      branch: "두 변이 정수 / 무리수",
      load: "답 400 이하",
      each: () => spread(grid(evens(8, 40), span(2, 99)), "squares-on-rectangle-sides"),
      test: (L, A) => {
        const s = L / 2;
        return (s * s <= 4 * A && "두 변이 실수가 아니거나 같음") || (s * s - 2 * A > 400 && "값이 큼");
      },
      count: 9,
    }),
    "two-squares-from-reciprocal-gap": more<[number]>({
      domain: "주어진 차 k는 ±1~10",
      when: "k와 -k는 x를 -x로 바꾼 같은 문항이다.",
      branch: "차가 양수 / 음수",
      load: "k 10 이하",
      each: () => spread(nonzero(10).map((k) => [k] as [number]), "two-squares-from-reciprocal-gap"),
      // 공개한 판이 |k|=2~6을 썼으므로 남은 것은 1, 7, 8, 9, 10이다.
      count: 5,
      twin: (k) => `${Math.abs(k)}`,
    }),
    "conjugates-after-rationalizing": more<[number, number, number]>({
      domain: "분자 k는 1~12, 분모 a±√b에서 a는 2~6, b는 2~40(제곱수를 약수로 갖지 않음)",
      when: "a²-b가 양수이고 k를 나누어야 유리화한 두 수의 합과 곱이 정수이다.",
      branch: "분자와 분모가 약분됨 / 약분한 뒤 계수가 남음",
      load: "답 400 이하",
      each: () =>
        spread(
          grid(span(1, 12), span(2, 6), span(2, 40)).filter(([k, a, b]) => {
            const D = a * a - b;
            return squareFree(b) && D > 0 && k % D === 0;
          }),
          "conjugates-after-rationalizing",
        ),
      test: (k, a, b) => {
        const D = a * a - b;
        const s = (2 * a * k) / D;
        const m = (k * k) / D;
        return s * s - 3 * m > 400 && "값이 큼";
      },
      count: 9,
      // 합과 곱이 같으면 두 수가 같다.
      twin: (k, a, b) => `${(2 * a * k) / (a * a - b)},${(k * k) / (a * a - b)}`,
    }),
    "gap-square-from-a-factor-of-cubes": more<[number, number]>({
      domain: "합 s는 ±1~8, 곱 m은 ±1~20에서 세제곱의 합 c=s(s²-3m)과 t=s²-3m을 준다",
      when: "t는 양수, 실수 조건 s²≥4m. 합과 곱이 하나로 정해진다(s=c/t).",
      branch: "곱이 양수 / 음수",
      load: "세제곱의 합의 절댓값 400 이하",
      each: () =>
        spread(
          grid(nonzero(8), nonzero(20))
            .filter(([s, m]) => s * s - 3 * m > 0 && s * s >= 4 * m)
            .map(([s, m]) => [s * (s * s - 3 * m), s * s - 3 * m] as [number, number]),
          "gap-square-from-a-factor-of-cubes",
        ),
      test: (c) => Math.abs(c) > 400 && "값이 큼",
      count: 9,
      twin: (c, t) => `${Math.abs(c)},${t}`,
      // 공개한 판의 오답은 곱의 부호에 따라 모두 정답의 한쪽에 몰려 정답이 ② · ④에만 놓였다.
      wrong: (c, t) => {
        const s = c / t;
        const m = (s * s - t) / 3;
        return [
          [m, "곱 $xy$의 값을 답으로 썼다."],
          [s * s, "$(x+y)^2$에서 $4xy$를 빼지 않았다."],
        ];
      },
      ...turn,
    }),
    "cubes-of-two-fractions-with-fixed-product": more<[number, number, number]>({
      domain: "a는 2~4, b는 a의 배수로 12 이하, 차 k는 ±1~5",
      when: "b가 a의 배수여야 두 분수의 곱 b/a가 정수이다.",
      branch: "두 분수의 곱이 1 / 1이 아님",
      load: "b³ 1728 이하, 답 500 이하",
      each: () =>
        spread(
          grid(span(2, 4), span(2, 12), nonzero(5)).filter(([a, b]) => b % a === 0),
          "cubes-of-two-fractions-with-fixed-product",
        ),
      test: (a, b, k) => Math.abs(k ** 3 + (3 * b * k) / a) > 500 && "값이 큼",
      // 곱 b/a는 1~6뿐이고 열쇠가 (곱, |k|)여서 갈래(곱이 1인가)를 지키며 고를 수 있는 것이 다섯이다.
      count: 5,
      // 답에 쓰이는 값은 곱 b/a와 차 k이다. x를 -x로 바꾸면 k의 부호만 바뀐다.
      twin: (a, b, k) => `${b / a},${Math.abs(k)}`,
    }),
    "squares-from-reciprocal-sum": more<[number, number]>({
      domain: "합 s는 ±1~12, 역수의 합 k는 ±1~6",
      when: "k가 s를 나누어야 곱이 정수이다. 실수 x, y가 있도록 s²≥4xy.",
      branch: "곱이 양수 / 음수",
      load: "답 200 이하",
      each: () =>
        spread(
          grid(nonzero(12), nonzero(6)).filter(([s, k]) => s % k === 0 && s * s >= (4 * s) / k),
          "squares-from-reciprocal-sum",
        ),
      test: (s, k) => s * s - (2 * s) / k > 200 && "값이 큼",
      count: 9,
      twin: (s, k) => `${Math.abs(s)},${s / k}`,
    }),
    "box-diagonal-from-edges-and-surface": more<[number, number, number]>({
      domain: "세 모서리 a≤b≤c는 1~9",
      when: "합과 곱의 합이 같은 세 모서리는 같은 문항이다.",
      branch: "길이가 자연수 / 무리수",
      load: "대각선의 길이의 제곱 200 이하",
      each: () =>
        spread(
          grid(span(1, 9), span(1, 9), span(1, 9)).filter(([a, b, c]) => a <= b && b <= c),
          "box-diagonal-from-edges-and-surface",
        ),
      test: (a, b, c) => {
        const Q = a * a + b * b + c * c;
        return (
          (Q > 200 && "값이 큼") ||
          (a === c && "정육면체") ||
          (!isSquare(Q) && !squareFree(Q) && "근호를 더 간단히 할 수 있음")
        );
      },
      count: 9,
      twin: (a, b, c) => `${a + b + c},${a * b + b * c + c * a}`,
    }),
    "right-triangle-area-from-perimeter": more<[number, number]>({
      domain: "빗변 h는 5~25, 두 변의 합 s는 h보다 크고 h√2 이하",
      when: "s>h(삼각형), s²≤2h²(실수인 두 변), 넓이가 자연수가 되도록 s²-h²이 4의 배수.",
      branch: "두 변이 정수 / 무리수",
      load: "넓이 300 이하",
      each: () =>
        spread(
          grid(span(5, 25), span(6, 36))
            .filter(([h, s]) => s > h && s * s <= 2 * h * h && (s * s - h * h) % 4 === 0)
            .map(([h, s]) => [h, h + s] as [number, number]),
          "right-triangle-area-from-perimeter",
        ),
      test: (h, L) => ((L - h) ** 2 - h * h) / 4 > 300 && "값이 큼",
      count: 7,
    }),
    "cubes-with-sign-condition": more<[number, number, number]>({
      domain: "합의 절댓값 t는 2~8, 곱 m은 1~t²/4, 두 수가 양수 / 음수",
      when: "두 수가 같은 부호이므로 곱은 양수, 실수 조건 t²≥4m.",
      branch: "두 양수 / 두 음수",
      load: "답의 절댓값 400 이하",
      each: () =>
        spread(
          grid(span(2, 8), span(1, 16), [0, 1])
            .filter(([t, m]) => t * t >= 4 * m)
            .map(([t, m, f]) => [t * t - 2 * m, m, f] as [number, number, number]),
          "cubes-with-sign-condition",
        ),
      test: (Q, m) => Math.abs(cube(Math.sqrt(Q + 2 * m), m)) > 400 && "값이 큼",
      count: 9,
      // 두 음수는 두 양수의 부호를 바꾼 것이어서 같은 문항이다.
      twin: (Q, m) => `${Q},${m}`,
      // 공개한 판의 실제 오답은 -r 하나만 정답의 반대쪽에 있어 정답이 ② · ④에만 놓였다.
      wrong: (Q, m, f) => {
        const s = (f ? -1 : 1) * Math.sqrt(Q + 2 * m);
        return [
          [s * (Q - 2 * m), "$x^3+y^3=(x+y)(x^2-xy+y^2)$에서 $x^2-xy+y^2$을 $x^2+y^2-2xy$로 보았다."],
          [s * (Q + m), "$x^3+y^3=(x+y)(x^2-xy+y^2)$에서 $x^2-xy+y^2$을 $x^2+y^2+xy$로 보았다."],
        ];
      },
      ...turn,
    }),
    "fifth-powers-by-two-steps": more<[number, number]>({
      domain: "합 s는 ±1~5, 곱 m은 ±1~5",
      when: "x, y를 -x, -y로 바꾸면 답의 부호만 바뀐다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 1500 이하",
      each: () => spread(grid(nonzero(5), nonzero(5)), "fifth-powers-by-two-steps"),
      test: (s, m) => {
        const t = [2, s];
        for (let i = 2; i <= 5; i++) t[i] = s * t[i - 1] - m * t[i - 2];
        // 공개한 판의 두 수는 모두 실수이다(x²+y²이 음수인 조건을 내지 않는다).
        return (s * s < 4 * m && "실수가 아님") || (Math.abs(t[5]) > 1500 && "값이 큼");
      },
      count: 9,
      twin: (s, m) => `${Math.abs(s)},${m}`,
      ...turn,
    }),
    "reciprocal-cube-gap-by-range": more<[number, number]>({
      domain: "x-1/x의 절댓값 t는 1, 7~10이고 x²+1/x²=t²+2, 범위는 x>1 / 0<x<1",
      when: "x를 1/x로 바꾸면 범위만 바뀌므로 t 하나에 한 문항이다.",
      branch: "차가 양수 / 음수",
      load: "답 1100 이하",
      each: () =>
        spread(
          [1, 7, 8, 9, 10].flatMap((t) => [0, 1].map((f) => [t * t + 2, f] as [number, number])),
          "reciprocal-cube-gap-by-range",
        ),
      count: 5,
      twin: (Q) => `${Q}`,
    }),
    "cubes-from-shifted-product": more<[number, number, number]>({
      domain: "합 s는 ±1~6, 더하는 수 k는 1~5, 곱의 값 v는 -30~60",
      when: "곱 xy=v-ks-k²이 0이 아니다.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 800 이하",
      each: () => spread(grid(nonzero(6), span(1, 5), span(-30, 60)), "cubes-from-shifted-product"),
      test: (s, k, v) => {
        const m = v - k * s - k * k;
        return (m === 0 && "곱이 0") || (Math.abs(cube(s, m)) > 800 && "값이 큼");
      },
      count: 9,
      // 답에 쓰이는 값은 합과 곱이다. 더하는 수만 바꾼 것, x를 -x로 바꾼 것은 같은 문항이다.
      twin: (s, k, v) => `${Math.abs(s)},${v - k * s - k * k}`,
    }),
    "two-cubes-volume-from-surface": more<[number, number]>({
      domain: "모서리의 합 s는 3~12, 곱 m은 1~s²/4",
      when: "두 모서리가 양수인 실수(m>0, s²≥4m)이다.",
      branch: "두 모서리가 정수 / 무리수",
      load: "답 1500 이하",
      each: () =>
        spread(
          grid(span(3, 12), span(1, 36))
            .filter(([s, m]) => s * s >= 4 * m)
            .map(([s, m]) => [s, 6 * (s * s - 2 * m)] as [number, number]),
          "two-cubes-volume-from-surface",
        ),
      test: (s, S) => {
        const Q = S / 6;
        const m = (s * s - Q) / 2;
        return s * (Q - m) > 1500 && "값이 큼";
      },
      count: 9,
    }),
    "constant-by-two-gaps": more<[number, number]>({
      domain: "두 차 u, v는 ±1~7",
      when: "세 수의 부호를 모두 바꾸거나 a와 c를 맞바꾸면 세 차의 절댓값이 같은 문항이 된다.",
      branch: "두 차의 부호가 같음 / 다름",
      load: "답 150 이하",
      each: () => spread(grid(nonzero(7), nonzero(7)), "constant-by-two-gaps"),
      test: (u, v) => u * u + u * v + v * v > 150 && "값이 큼",
      count: 9,
      twin: (u, v) => [Math.abs(u), Math.abs(v), Math.abs(u + v)].sort((a, b) => a - b).join(","),
    }),
    "real-pairs-from-sum-plus-product": more<[number, number]>({
      domain: "실수 쌍을 만드는 두 정수 x0≤y0는 -6~6",
      when: "x+y가 -1이면 두 경우가 겹쳐 하나가 되므로 뺀다.",
      branch: "두 경우가 모두 가능 / 한 경우만 가능",
      load: "x²+y² 72 이하",
      each: () =>
        spread(
          grid(span(-6, 6), span(-6, 6)).filter(([a, b]) => a <= b && a + b !== -1),
          "real-pairs-from-sum-plus-product",
        ),
      count: 9,
      twin: (a, b) => `${a + b + a * b},${a * a + b * b}`,
      // 공개한 판의 «합이 양수인 경우 / 음수인 경우»는 두 합의 부호가 그와 다를 때 거짓이다. 합의 값으로 적는다.
      patch(item, a, b) {
        const s = a + b;
        const t = -s - 2;
        const next = rewrong(
          rewrong(item, "합이 음수인 경우만 답으로 골랐다.", `$x+y=${t}$인 경우의 곱만 답으로 골랐다.`),
          "합이 양수인 경우만 답으로 골랐다.",
          `$x+y=${s}$인 경우의 곱만 답으로 골랐다.`,
        );
        return aim(next, seat([a, b]));
      },
    }),
    "sum-from-fourth-power-factors": more<[number, number]>({
      domain: "합 s는 2~9, 곱 m은 1~s²/4",
      when: "두 양수가 있도록 m>0, s²≥4m.",
      branch: "두 값이 정수 / 무리수",
      load: "x⁴+x²y²+y⁴ 2500 이하",
      each: () =>
        spread(
          grid(span(2, 9), span(1, 20)).filter(([s, m]) => s * s >= 4 * m),
          "sum-from-fourth-power-factors",
        ),
      test: (s, m) => (s * s - m) * (s * s - 3 * m) > 2500 && "값이 큼",
      count: 9,
      ...turn,
    }),
    "squares-from-three-pair-sums": more<[number, number, number]>({
      domain: "세 수 a≤b≤c는 0이 아닌 -6~6",
      when: "합이 0이 아니어야 곱의 합을 나눗셈으로 구한다. 세 수의 곱은 0이 아니다.",
      branch: "세 수의 곱이 양수 / 음수",
      load: "(a+b)(b+c)(c+a)의 절댓값 500 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6)).filter(([a, b, c]) => a <= b && b <= c && a + b + c !== 0),
          "squares-from-three-pair-sums",
        ),
      test: (a, b, c) => Math.abs((a + b) * (b + c) * (c + a)) > 500 && "값이 큼",
      count: 9,
      // 세 수의 부호를 모두 바꾸면 합과 곱의 부호만 바뀌고 답은 같다.
      twin: (a, b, c) => {
        const k = (v: number[]) => v.sort((x, y) => x - y).join(",");
        return [k([a, b, c]), k([-a, -b, -c])].sort()[0];
      },
    }),
    "pair-sum-from-fourth-powers": more<[number, number]>({
      domain: "|ab+bc+ca|의 값 q는 2, 4, 6, 8, 9, 10, 11, 14이고 F=2q²",
      when: "a+b=c는 c를 -c로 바꾼 같은 문항이므로 F 하나에 한 문항이다.",
      branch: "세 수의 합이 0 / 한 수의 부호를 바꾸어 봄",
      load: "F 400 이하",
      each: () =>
        spread(
          [2, 4, 6, 8, 9, 10, 11, 14].flatMap((q) => [0, 1].map((f) => [2 * q * q, f] as [number, number])),
          "pair-sum-from-fourth-powers",
        ),
      count: 7,
      twin: (F) => `${F}`,
    }),
    "least-value-with-reciprocal-range": more<[number, number]>({
      domain: "t의 계수 m은 2 또는 6~18의 짝수, 상수 k는 -15~40",
      when: "m=4이면 꼭짓점이 범위의 끝이라 «근호 안의 수가 양수»가 거짓이므로 뺀다. 상수항이 0이 되는 k는 뺀다.",
      branch: "꼭짓점이 범위 안 / 밖",
      load: "답의 절댓값 100 이하",
      each: () =>
        spread(
          grid([2, 6, 8, 10, 12, 14, 16, 18], span(-15, 40)).filter(
            ([m, k]) => k !== 0 && k !== 2 && k - 2 - (m * m) / 4 !== 0,
          ),
          "least-value-with-reciprocal-range",
        ),
      test: (m, k) => Math.abs(m >= 6 ? k - 2 - (m * m) / 4 : k - 2) > 100 && "값이 큼",
      count: 5,
    }),
    "naturals-from-sum-and-gap-form": more<[number, number]>({
      domain: "합 s는 6~36, N=p²+pq+q²꼴의 수 49 이하",
      when: "세 자연수가 하나 이상 있어야 한다.",
      branch: "맞는 것이 여럿 / 하나",
      load: "N 49 이하",
      each: () => {
        const Ns = [...new Set(grid(span(0, 7), span(0, 7)).map(([p, q]) => p * p + p * q + q * q))].filter(
          (v) => v > 0 && v <= 49,
        );
        return spread(grid(span(6, 36), Ns), "naturals-from-sum-and-gap-form");
      },
      test: (s, N) => {
        let found = 0;
        for (let p = 0; p * p <= N; p++)
          for (let q = 0; q * q <= N; q++)
            if (p * p + p * q + q * q === N && (s - 2 * p - q) % 3 === 0 && s - 2 * p - q > 0) found++;
        return found === 0 && "맞는 세 수가 없음";
      },
      count: 9,
    }),
    // integer-pairs-with-cube-sum은 늘리지 않는다: 공개한 판의 «하나 더 세었다» 같은 오답은 그 값에 이르는 잘못을
    // 말하지 않고, 잘못된 풀이를 실제로 따라 센 값 넷이 서로 다른 조건은 «여럿» 갈래에 몰려 갈래의 절반을 넘는다.
    "greatest-of-three-reals": more<[number, number]>({
      domain: "가운데 값 k는 ±1~5, 폭 g는 2, 4, 6, 8",
      when: "g가 짝수여야 제곱의 합이 정수이다.",
      branch: "세 수의 합이 양수 / 음수",
      load: "제곱의 합 200 이하",
      each: () => spread(grid(nonzero(5), [2, 4, 6, 8]), "greatest-of-three-reals"),
      test: (k, g) => (3 * g * g + 6 * k * k) / 2 > 200 && "값이 큼",
      count: 9,
      ...turn,
    }),
    "cyclic-reciprocal-product": more<[number, number, number]>({
      domain: "세 값 a, b, c는 ±1~5",
      when: "실수 x, y, z가 있으려면 (abc-a-b-c)²≥4이고, y나 z가 정해지지 않는 경우(bc=1 등)는 뺀다.",
      branch: "역수와의 합이 양수 / 음수",
      load: "abc-a-b-c의 절댓값 20 이하",
      each: () => spread(grid(nonzero(5), nonzero(5), nonzero(5)), "cyclic-reciprocal-product"),
      test: (a, b, c) => {
        const v = a * b * c - (a + b + c);
        return (v * v < 4 && "실수가 없음") || (Math.abs(v) > 20 && "값이 큼") || (!realCycle(a, b, c) && "세 수가 정해지지 않음");
      },
      count: 9,
      // 답에 쓰이는 값은 abc와 a+b+c이다. 세 값을 돌려 쓰거나 부호를 모두 바꾼 것은 같은 문항이다.
      twin: (a, b, c) => {
        const [p, s] = [a * b * c, a + b + c];
        return p < 0 || (p === 0 && s < 0) ? `${-p},${-s}` : `${p},${s}`;
      },
    }),
    "integer-reciprocal-sum-from-cubes": more<[number]>({
      domain: "x+1/x의 정수값 t는 ±7, ±8",
      when: "t와 -t는 x를 -x로 바꾼 같은 문항이다. |t|≤6은 공개한 판이 썼고 t=±2는 답이 발문에 있다.",
      branch: "합이 양수 / 음수",
      load: "x³+1/x³의 절댓값 500 이하",
      each: () => spread([7, -7, 8, -8].map((t) => [t ** 3 - 3 * t] as [number]), "integer-reciprocal-sum-from-cubes"),
      count: 1,
      twin: (C) => `${Math.abs(C)}`,
    }),
    // existence-of-three-reals는 늘리지 않는다: 공개한 다섯 문항의 갈래가 3 : 2이고 «없다»가 이미 둘이어서,
    // 답 하나가 삼분의 일을 넘지 않게 하면 «부등식에 어긋남» 갈래를 더할 수 없고 «등호» 갈래는 절반에 닿는다.
    "two-cases-from-cubic-relation": more<[number, number]>({
      domain: "셋째 수 k는 ±1~6, 제곱의 합 Q는 2~100",
      when: "xy=(k²-Q)/2가 0이 아닌 정수이고, 두 수가 같은 경우(Q=2k²) 또는 x+y=-k에서 정수 두 수가 나오는 경우.",
      branch: "두 수가 같은 경우 / 합이 정해지는 경우",
      load: "Q 100 이하",
      each: () =>
        spread(
          grid(nonzero(6), span(2, 100)).filter(([k, Q]) => {
            const m = (k * k - Q) / 2;
            if (!Number.isInteger(m) || m === 0) return false;
            if (Q === 2 * k * k) return true;
            const g = 2 * Q - k * k;
            return g > 0 && isSquare(g) && (Math.sqrt(g) - k) % 2 === 0;
          }),
          "two-cases-from-cubic-relation",
        ),
      count: 3,
      // k를 -k로 바꾸면 x, y를 -x, -y로 바꾼 같은 문항이다.
      twin: (k, Q) => `${Math.abs(k)},${Q}`,
    }),
  },
  extra: x04Extra,
};

/** x+1/y=a, y+1/z=b, z+1/x=c를 만족하는 0이 아닌 실수 x, y, z가 있는가 */
function realCycle(a: number, b: number, c: number): boolean {
  // y=1/(a-x), z=1/(b-y), x=1/(c-z)이다. x에 대한 일차분수변환의 고정점을 구한다.
  const mul = (m: number[], n: number[]) => [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
  ];
  const g = (v: number) => [0, 1, -1, v];
  const [p, q, r, s] = mul(g(c), mul(g(b), g(a)));
  // x=(px+q)/(rx+s) → rx²+(s-p)x-q=0
  const roots =
    r === 0
      ? s - p
        ? [q / (s - p)]
        : []
      : (() => {
          const D = (s - p) ** 2 + 4 * r * q;
          return D < 0 ? [] : [(-(s - p) + Math.sqrt(D)) / (2 * r), (-(s - p) - Math.sqrt(D)) / (2 * r)];
        })();
  const ok = (v: number) => Number.isFinite(v) && Math.abs(v) > 1e-9;
  return roots.some((x) => {
    if (!ok(x) || !ok(a - x)) return false;
    const y = 1 / (a - x);
    if (!ok(b - y)) return false;
    const z = 1 / (b - y);
    return ok(z) && Math.abs(z + 1 / x - c) < 1e-6;
  });
}
