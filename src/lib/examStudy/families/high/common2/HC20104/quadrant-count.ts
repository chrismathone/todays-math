/**
 * 4-14★ 무게중심이 제1사분면 위에 있도록 하는 정수의 개수 — 서술 (응용 · 서술형 · 그림 없음). 설계 §4(원 #17 — 공통수학1
 * HC10224 연립일차부등식).
 *
 * 판단: 무게중심의 두 좌표를 a 의 일차식으로 나타내고, 제1사분면이라는 조건을 «두 좌표가 모두 양수»라는 연립부등식으로 옮긴다.
 * 한 좌표에서 a 의 계수가 음수라 양변을 나눌 때 부등호의 방향이 바뀐다. 경계는 들지 않는다(좌표축 위의 점은 어느 사분면에도
 * 속하지 않는다).
 * 갈래: 두 경계가 모두 정수 / 경계에 분수가 있다.
 *
 * 채점: ① 무게중심의 좌표를 a 로(2점) ② 두 부등식의 해(2점, ① 의 식으로) ③ 공통부분과 그 정수(1점) ④ 답(1점).
 * 다른 풀이(3 으로 나누지 않고 세 좌표의 합의 부호로 판단)는 뒤 기준까지 만점이다. 한 꼭짓점의 좌표를 빠뜨린 잘못은 ① 에서만
 * 깎는다. 재검토 HC20104a-6: ② 의 흔한 오류는 상수를 옮길 때 부호를 바꾸지 않은 것(다른 개수가 나온다), ③ 의 흔한 오류는
 * 경계의 정수를 넣어 센 것이다. 3 으로 나누지 않은 식을 무게중심의 좌표로 적은 답안은 ① 에서 부분 점수다.
 * 거름: 경계를 넣은 풀이 · 꼭짓점의 좌표를 빠뜨린 풀이 · 상수의 부호를 바꾸지 않은 풀이가 정답과 다른 개수를 낸다. 세는 a 마다
 * 세 점이 삼각형을 이룬다.
 *
 * 같은 수: 꼴과 두 좌표의 합(세 꼭짓점의 수를 바꾸어도 합이 같으면 같은 문항이다).
 */
import { E, int, n, need, plus, res, times, type Sum } from "../../check";
import { spec } from "../../spec";
import { P, ft, wr } from "./kit";

const KEY = "quadrant-count";
/** A(αa + p, q), B(r, s + βa), C(t, u) — 꼴이 (α, β) 를 정한다 */
type Args = [
  p: number,
  q: number,
  r: number,
  s: number,
  t: number,
  u: number,
  form: number,
];
const COEF = [
  [1, -1],
  [2, -1],
  [1, -2],
] as const;

const parts = (...[p, q, r, s, t, u, form]: Args) => {
  const [al, be] = COEF[form];
  const [X, Y] = [p + r + t, q + s + u];
  // αa + X > 0 → a > −X/α, βa + Y > 0 (β < 0) → a < Y/|β|
  const [L, U] = [-X / al, Y / -be];
  return { al, be, X, Y, L, U };
};
/** 열린 구간 (L, U) 의 정수 */
const intsIn = (L: number, U: number, closed = false) => {
  const out: number[] = [];
  for (let a = Math.ceil(L - 1); a <= Math.floor(U + 1); a++)
    if (closed ? a >= L - 1e-9 && a <= U + 1e-9 : a > L + 1e-9 && a < U - 1e-9)
      out.push(a);
  return out;
};
const flat = (x: Args, a: number) => {
  const [p, q, r, s, t, u, form] = x;
  const [al, be] = COEF[form];
  const A = [al * a + p, q];
  const B = [r, s + be * a];
  const C = [t, u];
  return (B[0] - A[0]) * (C[1] - A[1]) === (B[1] - A[1]) * (C[0] - A[0]);
};
/**
 * 상수를 옮길 때 부호를 바꾸지 않은 풀이(재검토 HC20104a-6). x좌표의 부등식에서 먼저 보고, 개수가 같으면 y좌표의 부등식에서
 * 본다. 정수가 하나라도 남는 쪽을 먼저 쓰고, 둘 다 공통부분이 없으면 «0» 으로 답한 풀이로 쓴다.
 */
function signSlip(...x: Args) {
  const { al, be, X, Y, L, U } = parts(...x);
  const n = intsIn(L, U).length;
  const onX = intsIn(-L, U);
  const onY = intsIn(L, -U);
  // 옮긴 식과 푼 식이 같은 글이면(계수가 1) 한 번만 쓴다(재검토 HC20104b-1)
  const both = (moved: string, solved: string) =>
    moved === solved ? `$${solved}$` : `$${moved}$, $${solved}$`;
  const xText = `$${aff(al, X)}>0$에서 $${X}$를 옮길 때 부호를 바꾸지 않아 ${both(`${al === 1 ? "a" : `${al}a`}>${X}`, `a>${ft(-L)}`)}로 놓았다.`;
  const yText = `$${aff(be, Y)}>0$에서 $${Y}$를 옮길 때 부호를 바꾸지 않아 ${both(`${be === -1 ? "-a" : `${be}a`}>${Y}`, `a<${ft(-U)}`)}로 놓았다.`;
  const tail = (lo: number, hi: number, c: number) =>
    lo < hi
      ? ` 그러면 공통부분이 $${ft(lo)}<a<${ft(hi)}$가 되어 정수 $a$의 개수를 $${c}$로 답했다.`
      : " 그러면 두 범위의 공통부분이 없어 정수 $a$의 개수를 $0$으로 답했다.";
  if (onX.length && onX.length !== n)
    return { count: onX.length, why: xText + tail(-L, U, onX.length) };
  if (onY.length && onY.length !== n)
    return { count: onY.length, why: yText + tail(L, -U, onY.length) };
  if (n > 0 && !onX.length) return { count: 0, why: xText + tail(-L, U, 0) };
  if (n > 0 && !onY.length) return { count: 0, why: yText + tail(L, -U, 0) };
  return undefined;
}
function bad(...x: Args): string | false {
  const [p, q, r, s, t, u] = x;
  const { al, X, Y, L, U } = parts(...x);
  const got = intsIn(L, U);
  const shut = intsIn(L, U, true);
  // 꼭짓점 C 의 x좌표를 빠뜨린 풀이
  const slip = intsIn(-(X - t) / al, U);
  return (
    ([p, q, r, s, t, u].some((v) => v === 0) && "좌표에 0 이 있다") ||
    ((X === 0 || Y === 0) && "좌표의 합이 0 이다") ||
    (got.length < 2 && "정수가 둘보다 적다") ||
    (got.length > 9 && "정수가 많다") ||
    (shut.length === got.length && "경계를 넣어도 개수가 같다") ||
    (slip.length === got.length && "꼭짓점의 좌표를 빠뜨려도 개수가 같다") ||
    (!signSlip(...x) &&
      "상수의 부호를 바꾸지 않은 풀이가 다른 개수를 내지 않는다") ||
    (got.some((a) => flat(x, a)) && "세 점이 한 직선 위에 놓이는 a 가 있다") ||
    (new Set([p, q, r, s, t, u].map(Math.abs)).size < 4 &&
      "같은 수가 여럿이다") ||
    (Math.abs(L) > 8 || Math.abs(U) > 8 ? "경계가 멀다" : false)
  );
}
const branchOf = (...x: Args) => {
  const { L, U } = parts(...x);
  return Number.isInteger(L) && Number.isInteger(U)
    ? "두 경계가 모두 정수"
    : "경계에 분수가 있다";
};
const keyOf = (...x: Args) => {
  const { X, Y } = parts(...x);
  return `quad:${x[6]}:${X}:${Y}`;
};
/** ka + c 의 글 — 계수가 음수이면 c − |k|a 로 */
const aff = (k: number, c: number) => {
  const m = Math.abs(k) === 1 ? "a" : `${Math.abs(k)}a`;
  if (k > 0) return c === 0 ? m : `${m}${c > 0 ? `+${c}` : `${c}`}`;
  return c === 0 ? `-${m}` : `${c}-${m}`;
};
/** 무게중심의 좌표 (ka + c)/3 의 식 */
const third = (k: number, c: number): Sum =>
  plus(times(E("a"), n(k, 3)), n(c, 3));
/** 정수의 목록 — 여섯을 넘으면 가운데를 줄인다 */
const listOf = (v: readonly number[]) =>
  v.length <= 6
    ? v.join(", ")
    : `${v[0]}, ${v[1]}, ${v[2]}, \\cdots, ${v[v.length - 1]}`;

export const quadrantCount = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "무게중심이 제1사분면 위에 있도록 하는 정수의 개수",
  ability: "reasoning",
  plan: "무게중심의 두 좌표를 a 의 일차식으로 나타내고, 두 좌표가 모두 양수라는 연립부등식을 풀어 그 범위의 정수를 센다.",
  why: "«제1사분면 위»를 두 좌표의 부호 조건으로 옮겨야 한다. 계수가 음수인 부등식에서 부등호의 방향을 바꾸고, 경계는 넣지 않는다.",
  concepts: [1],
  pre: ["h2-01-03-c2", "h1-02-23-c4"],
  signed: true,
  prompt: [
    `세 점 $${P("A")}(a+@, @)$, $${P("B")}(@, @-a)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 제$1$사분면 위에 있도록 하는 정수 $a$의 개수를 구하고, 그 과정을 서술하시오.`,
    `세 점 $${P("A")}(2a+@, @)$, $${P("B")}(@, @-a)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 제$1$사분면 위에 있도록 하는 정수 $a$의 개수를 구하고, 그 과정을 서술하시오.`,
    `세 점 $${P("A")}(a+@, @)$, $${P("B")}(@, @-2a)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 제$1$사분면 위에 있도록 하는 정수 $a$의 개수를 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "주어진 수는 0 이 아닌 -6 ~ 6 의 정수, a 의 계수는 (1, -1) · (2, -1) · (1, -2)",
    when: "두 좌표의 합이 0 이 아니다. 범위 안의 정수는 2 ~ 9 개이고, 그 a 마다 세 점이 삼각형을 이룬다. 경계를 넣은 풀이 · 꼭짓점 C 의 x좌표를 빠뜨린 풀이가 다른 개수를 낸다.",
    branch: "두 경계가 모두 정수 / 경계에 분수가 있다",
    load: "경계의 절댓값 8 이하",
    // 재검토 HC20104a-7: 앞 판의 A(a+4, 4), B(-3, 5-2a), C(2, 3)(A(a+3, -3) … 을 a 만큼 옮긴 것)과
    // A(a+4, 2), B(-2, -3-2a), C(4, 5)(A(2a+3, -2) … 와 부호 · 좌표를 바꾸고 옮긴 것)를 바꾸었다. 갈래는 같다. 나머지 여덟은
    // 앞 판(-6 ~ 6 의 좌표 조합을 섞어 고른 것) 그대로이고 고른 차례도 같다.
    each: (): Args[] => [
      [1, 4, 2, -1, 3, 1, 1],
      [6, 6, -3, -6, 4, 5, 1],
      [5, 3, -3, -1, 1, 2, 2],
      [1, 6, -2, 5, 6, -6, 1],
      [3, -3, -1, 1, 5, 6, 2],
      [5, -4, -1, 6, 3, 4, 1],
      [6, 1, -6, 4, -2, 3, 0],
      [6, 1, 5, -2, -5, -4, 2],
      [3, -2, 1, 4, 2, 3, 1],
      [-2, 3, -2, -2, 5, 6, 2],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit(...x) {
      const { al, be, X, Y } = parts(...x);
      const [p, q, r, s, t, u] = x;
      // 다른 길: a 를 하나씩 넣어 무게중심의 두 좌표가 양수인지 본다.
      const brute: number[] = [];
      for (let a = -40; a <= 40; a++) {
        const gx = (al * a + p + r + t) / 3;
        const gy = (q + s + be * a + u) / 3;
        if (gx > 0 && gy > 0) brute.push(a);
      }
      const { L, U } = parts(...x);
      if (brute.join() !== intsIn(L, U).join())
        return "하나씩 넣어 센 정수와 다르다";
      if (X !== p + r + t || Y !== q + s + u) return "좌표의 합이 다르다";
      return false;
    },
  },
  make(...x) {
    const [p, q, r, s, t, u, form] = x;
    const { al, be, X, Y, L, U } = parts(...x);
    const got = intsIn(L, U);
    const gxText = `\\dfrac{${aff(al, X)}}{3}`;
    const gyText = `\\dfrac{${aff(be, Y)}}{3}`;
    const yIneq =
      be === -1
        ? `$${aff(be, Y)}>0$에서 $-a>${-Y}$, $a<${ft(U)}$`
        : `$${aff(be, Y)}>0$에서 $${be}a>${-Y}$, $a<${ft(U)}$`;
    const xIneq =
      al === 1
        ? `$${aff(al, X)}>0$에서 $a>${ft(L)}$`
        : `$${aff(al, X)}>0$에서 $${al}a>${-X}$, $a>${ft(L)}$`;
    const Xs = X - t;
    const shut = intsIn(L, U, true);
    const edges = shut.filter((v) => !got.includes(v));
    const sign = signSlip(...x)!;
    return {
      branch: branchOf(...x),
      form,
      slots: [p, q, r, s, t, u],
      answer: `$${got.length}$`,
      steps: [
        "점이 제$1$사분면 위에 있으려면 그 점의 $x$좌표와 $y$좌표가 모두 양수이어야 한다.",
        [
          `무게중심의 $x$좌표는 $\\dfrac{(${aff(al, p)})+${wr(r)}+${wr(t)}}{3}=${gxText}$, $y$좌표는 $\\dfrac{${q}+(${aff(be, s)})+${wr(u)}}{3}=${gyText}$이다.`,
          "무게중심의 좌표를 $a$에 대한 식으로 나타냈으나 한 좌표를 틀렸거나, $3$으로 나누지 않은 식을 무게중심의 좌표로 적었다.",
          `무게중심의 각 좌표는 세 꼭짓점의 좌표의 합을 $3$으로 나눈 것이라 부호가 같으므로, 세 좌표의 합 $${aff(al, X)}$, $${aff(be, Y)}$가 양수일 조건으로 풀어도 된다.`,
          `꼭짓점 $${P("C")}$의 $x$좌표 $${t}$를 빠뜨려 무게중심의 $x$좌표를 $\\dfrac{${aff(al, Xs)}}{3}$으로 놓았다. 이 답안은 이 기준에서 부분 점수를 받고, 그 식으로 부등식을 바르게 풀었으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
        ],
        [
          `${xIneq}이고, ${yIneq}이다.`,
          "두 부등식을 세웠으나 그 가운데 하나의 해를 틀렸다.",
          "세 좌표의 합이 양수일 조건으로 세운 두 부등식을 풀어도 된다.",
          sign.why,
          [0],
        ],
        [
          `두 범위의 공통부분은 $${ft(L)}<a<${ft(U)}$이고, 이를 만족시키는 정수 $a$는 $${listOf(got)}$이다.`,
          "",
          "두 부등식의 해를 수직선 위에 나타내어 공통부분을 구하고 정수를 세어도 된다.",
          `좌표축 위의 점은 어느 사분면에도 속하지 않는데 경계의 정수 $${listOf(edges)}$도 넣어 정수 $a$의 개수를 $${shut.length}$로 답했다.`,
          [1],
          { points: 1 },
        ],
        `따라서 정수 $a$의 개수는 $${got.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [p, q, r, s, t, u] = slots.map(int);
    const [al, be] = COEF[form];
    need(al > 0 && be < 0, "계수의 부호가 맞지 않습니다.");
    // 다른 길: a 를 하나씩 넣어 두 좌표가 모두 양수인 정수를 센다(세 점이 한 직선 위에 놓이면 뺀다).
    const got: number[] = [];
    for (let a = -60; a <= 60; a++) {
      const A = [al * a + p, q];
      const B = [r, s + be * a];
      const C = [t, u];
      const gx = A[0] + B[0] + C[0];
      const gy = A[1] + B[1] + C[1];
      if (gx <= 0 || gy <= 0) continue;
      need(
        (B[0] - A[0]) * (C[1] - A[1]) !== (B[1] - A[1]) * (C[0] - A[0]),
        "세 점이 한 직선 위에 놓이는 a 가 있습니다.",
      );
      got.push(a);
    }
    need(got.length > 0 && got.length < 100, "개수가 정해지지 않습니다.");
    const [X, Y] = [p + r + t, q + s + u];
    return res(
      `$${got.length}$`,
      [third(al, X), third(be, Y)],
      [n(-X, al), n(Y, -be)],
      // 공통부분의 정수(앞에서 하나씩 넣어 센 것)의 가장 작은 것과 가장 큰 것
      [n(got[0]), n(got[got.length - 1])],
    );
  },
});
