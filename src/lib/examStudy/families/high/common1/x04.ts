/**
 * HC10104 곱셈공식의 변형 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p04.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x04extra.ts`에
 * 둔다. 이 차시의 조건은 대부분 «합 · 곱 · 차»의 수여서 x를 -x로(합의 부호만 바뀜), 두 수의 이름을 바꾸는 것만으로
 * 같은 문항이 된다. 그래서 거의 모든 유형에 답에 쓰이는 값의 열쇠(`twin`)를 적는다.
 *
 * HC10104 검토 뒤(msg_9be6220b44de · msg_a6db7b2d4cae):
 * - 유형 안의 열쇠(`twin`)는 배수까지 지운다(두 수를 같은 배로 늘인 조건: 합 s와 곱 m이면 m/s²).
 * - 차시 전체의 «같은 수» 열쇠(`same`, `same.ts`)로 다른 유형과도 겹치지 않게 고른다(묻는 값만 다른 문항, 조건과
 *   답을 맞바꾼 문항). 실수가 아닌 두 수 · 세 수는 이 열쇠가 «!»로 시작해 고르지 않는다.
 * - 표시보다 쉽다는 유형(cubes-with-sign-condition, fifth-powers-by-two-steps, cubes-from-shifted-product)은 늘린
 *   수를 넷으로 줄이고 그 칸은 새 구조(`x04extra.ts`)로 채운다.
 * - 늘릴 수 없는 유형(같은 수 더하기 · 배수를 지우면 남는 조건이 없음)은 늘리지 않는다: least-value-with-reciprocal-
 *   range, greatest-of-three-reals, two-cases-from-cubic-relation.
 */
import { aim as base, reafter, remark, reline, rewrong, rise, seat, signSafe as baseSafe } from "../more";
import { more, type HighCase, type Wrong } from "../spec";
/** 정답 번호 ⑤가 모자라(d77aaeef4 재검토 7) 목표 ④를 ⑤로 올릴 수 있으면 올린다(`rise`). */
const aim = (item: HighCase, below: number) => base(item, rise(item, below));
const signSafe = (item: HighCase, below: number) => baseSafe(item, rise(item, below));
import { x04Extra } from "./x04extra";
import { x04Second } from "./x04second";
import { grid, nonzero, span, spread } from "./grid";
import { frac, gaps, pair, pairOf, rationalPair, squareFreePart, triple, tripleFamily } from "./same";
import type { HighExpansion } from "../spec";

const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 근호 안에 1이 아닌 제곱수의 약수가 없다(√8처럼 더 간단히 할 수 있는 수를 뺀다). */
const squareFree = (v: number) => [4, 9, 16, 25, 36].every((q) => v % q !== 0);
const cube = (s: number, m: number) => s ** 3 - 3 * m * s;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 정답 자리를 조건마다 돌린다(객관식). */
const turn = { patch: (item: HighCase, ...args: unknown[]) => aim(item, seat(args)) };
/** 답이 양수인 객관식에서 음수인 오답을 걷고 정답 자리를 돌린다(풀지 않고 지울 수 있는 보기를 두지 않는다). */
const positive = (item: HighCase, ...args: unknown[]) =>
  aim({ ...item, wrong: (item.wrong ?? []).filter((w) => Number(w[0]) > 0) }, seat(args));
/** product-from-gap-and-squares 의 실제 잘못(89047474a 의 오답 — 고른 조건을 그대로 두는 데에도 쓴다) */
const gapWrong = (d: number, Q: number): Wrong[] => {
  const m = (Q - d * d) / 2;
  return [
    [-2 * m, "이항할 때 부호를 바꾸지 않았고 $2$로 나누지도 않았다."],
    ...(d % 2 === 0
      ? [
          [Q / 2 - d * d, "$x^2+y^2$만 $2$로 나누고 $(x-y)^2$은 나누지 않았다."] as Wrong,
          [Q - (d * d) / 2, "$(x-y)^2$만 $2$로 나누고 $x^2+y^2$은 나누지 않았다."] as Wrong,
        ]
      : []),
  ];
};
const evens = (a: number, b: number) => span(a, b).filter((v) => v % 2 === 0);
/** 공개한 naturals 유형의 풀이와 같이 p²+pq+q²=N인 차 (p, q)와 그때의 a */
const gapRows = (s: number, N: number) =>
  grid(span(0, 10), span(0, 10))
    .filter(([u, v]) => u * u + u * v + v * v === N)
    .map(([u, v]) => ({ u, v, a: (s - 2 * u - v) / 3 }))
    .map((g) => ({ ...g, ok: Number.isInteger(g.a) && g.a > 0 }));
/** a<b<c(또는 같음)인 세 수의 이웃한 차로 고친 열쇠. 세 수 a, a-u, a-u-v */
const gapsOf = (u: number, v: number) => {
  const t = [0, -u, -u - v].sort((x, y) => x - y);
  return gaps(t[1] - t[0], t[2] - t[1]);
};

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
      // 차시 전체 «같은 수» 열쇠(새 구조가 먼저 고른다)로 남는 것이 셋인데, 양수 보기만 남기면 정답보다 작은 잘못이
      // 하나 · 둘뿐이라 정답이 ② · ③에만 놓인다. 갈래와 답의 상한을 맞추는 하나만 늘린다.
      count: 1,
      // x, y를 -x, -y로 바꾸면 합의 부호만 바뀌고, 같은 배로 늘이면 m/s²이 같다.
      twin: (s, m) => frac(m, s * s),
      same: (s, m) => [pairOf(s, m)],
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
      // x>y이므로 답은 양수이다. 음수 보기는 풀지 않고 지워진다(HC10104 검토 5: 양수 보기가 정답 하나뿐).
      patch: positive,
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
        (2 * Q < d * d && "실수인 두 수가 없음") ||
        (isSquare(2 * Q - d * d) && "두 수가 유리수(차가 필요한 유형에 남긴다)"),
      count: 9,
      twin: (d, Q) => frac(Q, d * d),
      same: (d, Q) => [pair(2 * Q - d * d, d * d)],
      // 부호만 다른 보기의 짝이 정답 하나뿐이면 풀지 않고 고른다(d77aaeef4 재검토 5: 8, 10~13). 정답보다 작은 실제
      // 잘못을 더해 정답이 ④ · ⑤에도 놓이게 한다(재검토 7: 정답 번호에 ④ · ⑤가 없음).
      wrong: (d, Q) => {
        const m = (Q - d * d) / 2;
        return [
          ...gapWrong(d, Q),
          // 곱이 양수인 갈래는 음수 보기를 걷으므로(아래 patch) 모자라는 보기를 채울 실제 잘못 둘을 뒤에 둔다.
          ...(m > 0
            ? [
                [Q + d * d, "제곱의 합에 차의 제곱을 더하고 $2$로 나누지도 않았다."] as Wrong,
                [4 * m, "곱의 두 배를 구한 뒤 $2$로 나누지 않고 $2$를 곱했다."] as Wrong,
              ]
            : []),
        ];
      },
      // 곱의 부호는 발문의 Q와 d²을 견주면 정해진다. 곱이 양수인 문항에서 음수 보기(정답과 부호만 다른 값 · ± 짝)는
      // 풀지 않고 지워져 걷는다(89047474a 재검토 3: 7 · 9 · 11 · 14). 곱이 음수인 문항은 그대로 둔다.
      patch: (item, ...args) =>
        (args[1] as number) > (args[0] as number) ** 2
          ? positive(item, ...args)
          : signSafe(item, seat(args)),
      // 고른 조건은 89047474a 그대로 둔다(고칠 때 보기만 바꾼다).
      pickAs: {
        wrong: gapWrong,
        patch: (item, ...args) => signSafe(item, seat(args)),
      },
    }),
    "volume-gap-of-two-cubes": more<[number, number]>({
      domain: "두 변의 차 d는 1~7, 넓이 m은 1~30",
      when: "가로가 세로보다 길다(d>0). 넓이는 양수이다.",
      branch: "두 변의 길이가 자연수 / 무리수",
      load: "답 700 이하",
      each: () => spread(grid(span(1, 7), span(1, 30)), "volume-gap-of-two-cubes"),
      test: (d, m) => d ** 3 + 3 * m * d > 700 && "값이 큼",
      // 차시 전체 «같은 수» 열쇠로 남는 두 수가 모자라 늘리지 않는다(갈래 · 답의 상한을 맞출 수 없다).
      count: 0,
      twin: (d, m) => frac(m, d * d),
      same: (d, m) => [pair(d * d + 4 * m, d * d)],
    }),
    "squares-of-three-gaps": more<[number, number]>({
      domain: "합 s는 ±1~10, 두 수씩의 곱의 합 e는 ±1~30",
      when: "답 2(s²-3e)는 실수의 차의 제곱의 합이므로 양수여야 한다(s²>3e).",
      branch: "곱의 합이 양수 / 음수",
      load: "답 300 이하",
      each: () => spread(grid(nonzero(10), nonzero(30)), "squares-of-three-gaps"),
      test: (s, e) => (s * s <= 3 * e && "실수가 없음") || (2 * (s * s - 3 * e) > 300 && "값이 큼"),
      count: 9,
      // a, b, c를 -a, -b, -c로 바꾸면 합의 부호만 바뀌고, 같은 배로 늘이면 e/s²이 같다.
      twin: (s, e) => frac(e, s * s),
      same: (s, e) => [tripleFamily(s, e)],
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
      twin: (L, A) => frac(4 * A, L * L),
      same: (L, A) => [pairOf(L / 2, A)],
    }),
    "two-squares-from-reciprocal-gap": more<[number]>({
      domain: "주어진 차 k는 ±1~10",
      when: "k와 -k는 x를 -x로 바꾼 같은 문항이다.",
      branch: "차가 양수 / 음수",
      load: "k 10 이하",
      each: () => spread(nonzero(10).map((k) => [k] as [number]), "two-squares-from-reciprocal-gap"),
      // 공개한 판이 |k|=2~6을 썼으므로 남은 것은 1, 7, 8, 9, 10이다. 차시 전체 «같은 수» 열쇠로 하나만 남는다.
      count: 1,
      twin: (k) => `${Math.abs(k)}`,
      // x와 1/x: 합의 제곱 k²+4, 차의 제곱 k²
      same: (k) => [pair(k * k + 4, k * k)],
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
      // 차시 전체 «같은 수» 열쇠로 남는 것이 하나다(d77aaeef4 재검토 반영 뒤 — 다른 유형의 고른 조건이 바뀌었다).
      count: 1,
      // 분모가 같고 분자만 다르면 두 수가 같은 배이다(HC10104 검토 51 · 54, 52와 공개-32, 새 판 86과 91).
      twin: (_k, a, b) => `${a},${b}`,
      same: (k, a, b) => [pairOf((2 * a * k) / (a * a - b), (k * k) / (a * a - b))],
      // 답 x²-xy+y²은 양수이므로 음수 보기는 풀지 않고 지워진다(새 판 검토 21: 86~88의 ①).
      // 곱을 몇 번 빼거나 더했는지 적는다(d77aaeef4 재검토 4: 58 ⑤, 60 ⑤). 공개한 판의 글은 그대로 둔다.
      patch: (item, ...args) =>
        positive(
          rewrong(
            rewrong(item, "곱을 한 번만 뺐다.", "합의 제곱에서 곱을 세 번이 아니라 한 번만 뺐다."),
            "곱을 빼지 않고 더했다.",
            "합의 제곱에서 곱을 빼지 않고 한 번 더했다.",
          ),
          // 정답 자리가 두 곳(①, ②)에만 놓여(재검토 반영 뒤) 해시에 넣는 차례를 바꾼다.
          ...[...args].reverse(),
        ),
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
      test: (c, t) =>
        (rationalPair(c / t, ((c / t) ** 2 - t) / 3) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
        (Math.abs(c) > 400 && "값이 큼"),
      // 차시 전체 «같은 수» 열쇠로 남는 것이 셋이다.
      count: 3,
      twin: (c, t) => {
        const s = c / t;
        return frac((s * s - t) / 3, s * s);
      },
      same: (c, t) => [pairOf(c / t, ((c / t) ** 2 - t) / 3)],
      // 공개한 판의 오답은 곱의 부호에 따라 모두 정답의 한쪽에 몰려 정답이 ② · ④에만 놓였다.
      wrong: (c, t) => {
        const s = c / t;
        const m = (s * s - t) / 3;
        return [
          [m, "곱 $xy$의 값을 답으로 썼다."],
          [s * s, "$(x+y)^2$에서 $4xy$를 빼지 않았다."],
        ];
      },
      // 공개한 판의 설명 «곱을 한 번 더 뺐다»대로 하면 (x-y)², 곧 정답이 나온다. 보기의 값 t-2m은 두 번 더 뺀
      // 것이다(HC10104 검토 61 · 62 · 64 · 65).
      patch: (item, c, t) =>
        aim(
          // (x-y)²은 양수이므로 음수 보기는 풀지 않고 지워진다(재검토 반영 뒤 61 ① · ②, 63 ①).
          rewrong(
            { ...item, wrong: (item.wrong ?? []).filter((w) => Number(w[0]) > 0) },
            "$x^2-xy+y^2$에서 곱을 한 번 더 뺐다.",
            "$x^2-xy+y^2$에서 곱을 한 번만 더 빼야 하는데 두 번 더 뺐다.",
          ),
          // 정답 자리가 두 곳(③, ⑤)에만 놓여(재검토 반영 뒤) 해시에 넣는 차례를 바꾼다.
          seat([t, c]),
        ),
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
      // 차시 전체 «같은 수» 열쇠로 «곱이 1»인 갈래가 하나만 남아 늘리지 않는다.
      count: 0,
      // 두 분수 u=x/a, v=b/x는 u-v=k, uv=b/a이다. 같은 배로 늘이면 (b/a)/k²이 같다.
      twin: (a, b, k) => frac(b, a * k * k),
      same: (a, b, k) => [pair(k * k * a + 4 * b, k * k * a)],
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
      test: (s, k) =>
        (rationalPair(s, s / k) && "두 수가 유리수(차가 필요한 유형에 남긴다)") || (s * s - (2 * s) / k > 200 && "값이 큼"),
      // 차시 전체 «같은 수» 열쇠로 남는 것이 셋이다(d77aaeef4 재검토 반영 뒤 — 앞 유형의 고른 조건이 바뀌었다).
      count: 3,
      // 곱 m=s/k이고 m/s²=1/(sk)이다. 두 수를 같은 배로 늘인 조건(HC10104 검토 75 · 82)이 같은 열쇠가 된다.
      twin: (s, k) => `${s * k}`,
      same: (s, k) => [pairOf(s, s / k)],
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
      // 같은 배와 «같은 수»(차시 전체의 세 수)를 지우면 갈래와 답의 상한을 맞추는 것이 하나다.
      count: 1,
      // 세 모서리를 같은 배로 늘인 것은 같은 문항이다(HC10104 검토 87 · 91과 공개-52).
      twin: (a, b, c) => {
        const g = gcd(gcd(a, b), c);
        return `${(a + b + c) / g},${(a * b + b * c + c * a) / (g * g)}`;
      },
      same: (a, b, c) => triple(a + b + c, a * b + b * c + c * a, a * b * c),
      // 기준 2(겉넓이의 식)는 모서리의 합을 쓰지 않으므로 앞 기준에 기대지 않는다. 부분 점수는 만점과 갈리게
      // «식은 세웠으나 겉넓이의 값과 같다고 놓지 않음»으로 적는다(HC10104 검토 83~91, 새 판 147 · 149).
      patch: (item, a, b, c) =>
        reafter(
          remark(
            item,
            2,
            1,
            `겉넓이를 세 쌍의 직사각형의 넓이의 합 $2(ab+bc+ca)$로 나타냈으나 주어진 겉넓이 $${2 * (a * b + b * c + c * a)}$와 같다고 놓지 않았다.`,
          ),
          2,
          [],
        ),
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
      // 닮은 삼각형과 다른 유형의 두 수(직사각형의 두 변 등)와 같은 것을 지우면 갈래와 답의 상한을 맞출 수 없어 늘리지 않는다.
      count: 0,
      // 닮은 삼각형(빗변과 둘레가 같은 배)은 같은 문항이다(HC10104 검토 92 · 94 · 95).
      twin: (h, L) => {
        const g = gcd(h, L);
        return `${h / g},${L / g}`;
      },
      // 두 변 a, b: (a+b)²=s², (a-b)²=2h²-s²
      same: (h, L) => [pair((L - h) ** 2, 2 * h * h - (L - h) ** 2)],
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
      test: (Q, m) =>
        (isSquare(Q - 2 * m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
        (Math.abs(cube(Math.sqrt(Q + 2 * m), m)) > 400 && "값이 큼"),
      // 표시(심화하)보다 쉽다(HC10104 검토 99~107: 부호 판단 하나). 공개한 판의 표시는 그대로 두고 늘리지 않는다
      // (차시 전체 «같은 수» 열쇠로도 남는 것이 없다).
      count: 0,
      twin: (Q, m) => frac(m, Q + 2 * m),
      same: (Q, m) => [pair(Q + 2 * m, Q - 2 * m)],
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
        return (
          (s * s < 4 * m && "실수가 아님") ||
          (rationalPair(s, m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
          (Math.abs(t[5]) > 1500 && "값이 큼")
        );
      },
      // 표시(심화하)보다 쉽다(HC10104 검토 108~116: 공식을 차례로 씀). 늘린 수를 줄인다. 실수가 아닌 조건(검토
      // 109 · 112 · 114 · 116)은 «같은 수» 열쇠가 막는다. 차시 전체 열쇠로 갈래와 답의 상한을 맞출 수 없어 늘리지 않는다.
      count: 0,
      twin: (s, m) => frac(m, s * s),
      same: (s, m) => [pairOf(s, m)],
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
      // 차시 전체 «같은 수» 열쇠로 갈래와 답의 상한을 맞출 수 없어 늘리지 않는다.
      count: 0,
      twin: (Q) => `${Q}`,
      same: (Q) => [pair(Q + 2, Q - 2)],
    }),
    "cubes-from-shifted-product": more<[number, number, number]>({
      domain: "합 s는 ±1~6, 더하는 수 k는 1~5, 곱의 값 v는 -30~60",
      when: "곱 xy=v-ks-k²이 0이 아니고, 실수 x, y가 있도록 s²≥4xy.",
      branch: "곱이 양수 / 음수",
      load: "답의 절댓값 800 이하",
      each: () => spread(grid(nonzero(6), span(1, 5), span(-30, 60)), "cubes-from-shifted-product"),
      test: (s, k, v) => {
        const m = v - k * s - k * k;
        return (
          (m === 0 && "곱이 0") ||
          (s * s < 4 * m && "실수가 아님") ||
          (rationalPair(s, m) && "두 수가 유리수(차가 필요한 유형에 남긴다)") ||
          (Math.abs(cube(s, m)) > 800 && "값이 큼")
        );
      },
      // 표시(심화하)보다 쉽다(HC10104 검토 117~125). 늘린 수를 줄인다. 실수가 아닌 조건(검토 117 · 120 · 122)은
      // «같은 수» 열쇠가 막는다. 차시 전체 열쇠로 남는 것이 하나다.
      count: 1,
      // 답에 쓰이는 값은 합과 곱이다. 더하는 수만 바꾼 것, x를 -x로 바꾼 것, 같은 배로 늘인 것은 같은 문항이다.
      twin: (s, k, v) => frac(v - k * s - k * k, s * s),
      same: (s, k, v) => [pairOf(s, v - k * s - k * k)],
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
      // 차시 전체 «같은 수» 열쇠로 갈래와 답의 상한을 맞추는 것이 하나다.
      count: 1,
      // 두 모서리를 같은 배로 늘인 것은 같은 문항이다(HC10104 검토 143과 공개-87).
      twin: (s, S) => frac(S, s * s),
      same: (s, S) => [pairOf(s, (s * s - S / 6) / 2)],
    }),
    "constant-by-two-gaps": more<[number, number]>({
      domain: "두 차 u, v는 ±1~7",
      when: "세 수의 부호를 모두 바꾸거나 a와 c를 맞바꾸면 세 차의 절댓값이 같은 문항이 된다.",
      branch: "두 차의 부호가 같음 / 다름",
      load: "답 150 이하",
      each: () => spread(grid(nonzero(7), nonzero(7)), "constant-by-two-gaps"),
      test: (u, v) => u * u + u * v + v * v > 150 && "값이 큼",
      // 차시 전체 «같은 수» 열쇠(세 수의 이웃한 차)로 남는 것이 셋이다.
      count: 3,
      // 세 차를 같은 배로 늘인 것도 같은 문항이다(HC10104 검토 139와 공개-81, 132 · 138 · 133).
      twin: (u, v) => {
        const g = gcd(u, v);
        return [Math.abs(u / g), Math.abs(v / g), Math.abs((u + v) / g)].sort((a, b) => a - b).join(",");
      },
      same: (u, v) => [gapsOf(u, v)],
      patch: (item, u, v) => {
        const w = u + v;
        // 해설의 «세 차가 모두 정해지므로 일정하다»를 채점 기준 2의 만점 글에 넣는다(HC10104 검토 131~139).
        const line = item.steps[1];
        let out = remark(
          item,
          1,
          0,
          `${typeof line === "string" ? line : line[0]} 세 차 $a-b$, $b-c$, $a-c$가 모두 정해지므로 식의 값은 $a$, $b$, $c$의 값에 관계없이 일정하다.`,
        );
        out = reline(out, 2, "이제 세 차의 제곱의 합으로 식의 값을 구한다.");
        // 세 차가 모두 양수이면 «음수를 제곱할 때 부호를 그대로 두었다»는 일어날 수 없다(검토 135 · 137).
        return u > 0 && v > 0 && w > 0
          ? remark(out, 3, 3, `세 차를 제곱하지 않고 그대로 더하였다.`)
          : out;
      },
    }),
    "real-pairs-from-sum-plus-product": more<[number, number]>({
      domain: "실수 쌍을 만드는 두 정수 x0≤y0는 -6~6",
      when: "x+y가 -1이면 두 경우가 겹쳐 하나가 되므로 뺀다. x+y+xy=-1이면 (x+1)(y+1)=0이 되어 한 수가 바로 정해지므로 뺀다.",
      branch: "두 경우가 모두 가능 / 한 경우만 가능",
      load: "x²+y² 72 이하",
      each: () =>
        spread(
          grid(span(-6, 6), span(-6, 6)).filter(([a, b]) => a <= b && a + b !== -1),
          "real-pairs-from-sum-plus-product",
        ),
      test: (a, b) => (a + 1) * (b + 1) === 0 && "한 수가 바로 정해짐",
      // 차시 전체 «같은 수» 열쇠로 하나가 남았으나, 부호만 다른 짝이 정답 하나뿐인 보기를 걷으면(d77aaeef4 재검토
      // 5 — 123) 갈래와 답의 상한을 맞추는 것이 남지 않는다. 늘리지 않는다.
      count: 0,
      twin: (a, b) => `${a + b + a * b},${a * a + b * b}`,
      same: (a, b) => {
        const A = a + b + a * b;
        return [a + b, -(a + b) - 2]
          .filter((s) => s * s >= 4 * (A - s))
          .map((s) => pairOf(s, A - s));
      },
      // 공개한 판의 «합이 양수인 경우 / 음수인 경우»는 두 합의 부호가 그와 다를 때 거짓이다. 합의 값으로 적는다.
      // «곱이 아니라 합의 값을 더했다»는 실수인 경우가 하나뿐이면 더할 것이 없다(HC10104 검토 151 · 153 · 155 · 157).
      patch(item, a, b) {
        const s = a + b;
        const t = -s - 2;
        const A = s + a * b;
        const one = [s, t].filter((v) => v * v >= 4 * (A - v)).length === 1;
        let next = rewrong(
          rewrong(item, "합이 음수인 경우만 답으로 골랐다.", `$x+y=${t}$인 경우의 곱만 답으로 골랐다.`),
          "합이 양수인 경우만 답으로 골랐다.",
          `$x+y=${s}$인 경우의 곱만 답으로 골랐다.`,
        );
        if (one) next = rewrong(next, "곱이 아니라 합의 값을 더했다.", "곱이 아니라 $x+y$의 값을 답으로 썼다.");
        // 부호만 다른 짝이 정답 하나뿐인 보기를 두지 않는다(d77aaeef4 재검토 5와 같은 결함: 123).
        return signSafe(next, seat([a, b]));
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
      // 차시 전체 «같은 수» 열쇠로 갈래와 답의 상한을 맞추는 것이 하나다.
      count: 1,
      twin: (s, m) => frac(m, s * s),
      same: (s, m) => [pairOf(s, m)],
      // 두 양수이면 x²+xy+y²=A에서 A<(x+y)²<2A이다. 이 범위에 드는 보기가 정답 하나뿐이면 둘째 조건 없이 고를 수
      // 있다(HC10104 검토 158~166, 새 판 267 · 272~274). 범위 안의 값이 나오는 실제 잘못 셋을 앞세운다.
      wrong: (s, m) => {
        const root = (v: number) => (isSquare(v) ? Math.sqrt(v) : `\\sqrt{${v}}`);
        const fine = (v: number) => isSquare(v) || squareFree(v);
        const U = s * s - m;
        const V = s * s - 3 * m;
        const out: Wrong[] = [];
        // x²+y² 자리에 x²+xy+y²의 값 A를 넣었다: (x+y)²=A+2xy
        if (fine(s * s + m))
          out.push([root(s * s + m), `$x^2+y^2$ 대신 $x^2+xy+y^2$의 값 $${U}$에 $2xy$를 더했다.`]);
        // 두 식을 빼서 얻은 2xy를 xy로 보았다: (x+y)²=x²+y²+2(2xy)
        if (fine(s * s + 2 * m))
          out.push([root(s * s + 2 * m), `두 식을 빼서 얻은 $2xy=${2 * m}$을 $xy$의 값으로 보았다.`]);
        // 두 식을 더한 값을 (x+y)²으로 보았다
        if (fine(U + V))
          out.push([root(U + V), `두 식 $x^2+xy+y^2=${U}$과 $x^2-xy+y^2=${V}$을 더한 값을 $(x+y)^2$으로 보았다.`]);
        return out;
      },
      patch: (item, s, m) => {
        // 범위 안의 잘못을 앞에 두고 나머지 보기로 정답 자리를 돌린다.
        const lead = (item.wrong ?? []).filter((w) => typeof w[0] === "string" || /x\^2\+xy\+y\^2|2xy=|두 식/.test(w[1]));
        const out = aim({ ...item, roots: true, wrong: [...lead, ...(item.wrong ?? []).filter((w) => !lead.includes(w))] }, seat([s, m]));
        return out;
      },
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
      // 세 수의 부호를 모두 바꾸거나 같은 배로 늘이면 같은 문항이다.
      twin: (a, b, c) => {
        const g = gcd(gcd(a, b), c);
        const k = (v: number[]) => v.sort((x, y) => x - y).join(",");
        return [k([a / g, b / g, c / g]), k([-a / g, -b / g, -c / g])].sort()[0];
      },
      same: (a, b, c) => triple(a + b + c, a * b + b * c + c * a, a * b * c),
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
      // 세 수를 같은 배로 늘이면 q는 제곱배가 된다(HC10104 검토 172 · 173: F=8과 128). q의 제곱 인수를 걷은 수가
      // 같으면 같은 문항이다. 공개한 판이 3, 5, 7, 13을 써서 남는 것은 1, 2, 6, 10, 11, 14이고, 갈래가 절반을 넘지
      // 않게 다섯을 둔다.
      count: 5,
      twin: (F) => `${squareFreePart(Math.sqrt(F / 2))}`,
      same: (F) => [tripleFamily(0, -Math.sqrt(F / 2))],
    }),
    // least-value-with-reciprocal-range는 늘리지 않는다(HC10104 검토 183~187): x+1/x의 계수가 같고 끝의 상수만
    // 다른 조건은 같은 문항이다. 공개한 판이 쓰지 않은 계수 12~18은 모두 «꼭짓점이 범위 안»이어서, 늘리면 그 갈래가
    // 절반을 넘는다(«범위 밖»은 계수 2뿐).
    "naturals-from-sum-and-gap-form": more<[number, number]>({
      domain: "합 s는 6~36, N=p²+pq+q²꼴의 수 7~49",
      when: "세 자연수가 하나 이상 있어야 한다. N이 작으면 차의 경우가 너무 적다(HC10104 검토 189: N=1).",
      branch: "맞는 것이 여럿 / 하나",
      load: "N 49 이하",
      each: () => {
        const Ns = [...new Set(grid(span(0, 7), span(0, 7)).map(([p, q]) => p * p + p * q + q * q))].filter(
          (v) => v >= 7 && v <= 49,
        );
        return spread(grid(span(6, 36), Ns), "naturals-from-sum-and-gap-form");
      },
      test: (s, N) => {
        const good = gapRows(s, N).filter((g) => g.ok);
        return (
          (good.length === 0 && "맞는 세 자연수가 없음") ||
          // 기준 2의 흔한 오류가 답을 바꾸려면 빠뜨릴 차의 순서쌍이 답에 있어야 한다(검토 196).
          (!good.some((g) => g.u > g.v || g.u === 0 || g.v === 0) && "기준 2의 오류가 답을 바꾸지 않음")
        );
      },
      // 차시 전체 «같은 수» 열쇠로 남는 것이 셋이다.
      count: 3,
      // 세 수에 같은 수를 더하면 합만 3씩 바뀌고 답도 그만큼 옮겨진다(HC10104 검토 188~193, 공개-117과 192).
      // 맞는 차의 순서쌍 전체를 같은 배까지 지워 견준다.
      twin: (s, N) => {
        const good = gapRows(s, N).filter((g) => g.ok);
        const g = good.reduce((x, r) => gcd(gcd(x, r.u), r.v), 0) || 1;
        return good.map((r) => `${r.u / g},${r.v / g}`).sort().join(";");
      },
      same: (s, N) => {
        const good = gapRows(s, N).filter((g) => g.ok);
        return good.length === 1 ? [gaps(good[0].u, good[0].v)] : [];
      },
      patch: (item, s, N) => {
        const good = gapRows(s, N).filter((g) => g.ok);
        // 빠뜨렸을 때 답이 바뀌는 경우만 오류로 적는다(검토 196 · 194~196: 한 차가 0인 경우가 없음).
        const error = good.some((g) => g.u > g.v)
          ? "$p\\le q$인 경우만 조사하여 두 차를 바꾼 경우를 빠뜨렸다."
          : "한 차가 $0$인 경우를 빠뜨렸다.";
        return remark(item, 2, 3, error);
      },
    }),
    // integer-pairs-with-cube-sum은 늘리지 않는다: 공개한 판의 «하나 더 세었다» 같은 오답은 그 값에 이르는 잘못을
    // 말하지 않고, 잘못된 풀이를 실제로 따라 센 값 넷이 서로 다른 조건은 «여럿» 갈래에 몰려 갈래의 절반을 넘는다.
    // greatest-of-three-reals는 늘리지 않는다(새 판 검토 337 · 340 · 343): 최댓값은 a=b일 때이고, 세 수에 같은 수를
    // 더하고 같은 배로 늘이면 모든 조건이 공개한 다섯 문항과 같은 꼴(두 수가 같고 한 수가 다름)이 된다.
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
      // 차시 전체 «같은 수» 열쇠로 갈래와 답의 상한을 맞출 수 없어 늘리지 않는다.
      count: 0,
      twin: (C) => `${Math.abs(C)}`,
      same: (C) => {
        const t = span(-20, 20).find((v) => v ** 3 - 3 * v === C);
        return t === undefined ? [] : [pair(t * t, t * t - 4)];
      },
    }),
    // existence-of-three-reals는 늘리지 않는다: 공개한 다섯 문항의 갈래가 3 : 2이고 «없다»가 이미 둘이어서,
    // 답 하나가 삼분의 일을 넘지 않게 하면 «부등식에 어긋남» 갈래를 더할 수 없고 «등호» 갈래는 절반에 닿는다.
    // two-cases-from-cubic-relation은 늘리지 않는다(HC10104 검토 216~218): «두 수가 같은 경우»의 조건은 셋째 수를
    // 몇 배로 하든 같은 문항이고(216 · 217과 공개-147 · 150), «합이 정해지는 경우»만 늘리면 그 갈래가 절반을 넘는다.
  },
  extra: x04Extra,
  second: x04Second,
  // 늘리지 않는 공개 유형의 «같은 수» 열쇠. 늘린 판과 새 구조는 이것과도 겹치지 않게 고른다.
  same: {
    // 합 3k, 제곱의 합 (3g²+6k²)/2이므로 곱의 합은 3k²-3g²/4이다.
    "greatest-of-three-reals": ((k: number, g: number) => [tripleFamily(3 * k, 3 * k * k - (3 * g * g) / 4)]) as never,
    "existence-of-three-reals": ((s: number, e: number) => (s * s >= 3 * e ? [tripleFamily(s, e)] : [])) as never,
    "two-cases-from-cubic-relation": ((k: number, Q: number) => {
      const m = (k * k - Q) / 2;
      return Q === 2 * k * k ? [pair(4 * k * k, 0)] : [pairOf(-k, m)];
    }) as never,
  },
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
