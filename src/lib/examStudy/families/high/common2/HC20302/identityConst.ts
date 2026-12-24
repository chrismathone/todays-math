/**
 * 기본 · 단답형 — X 에서 X 로의 항등함수 f 와 상수함수 g 에서 f(p)+g(q)=S 로 g 를 정하고 f(r)+g(s) 를 구한다.
 * 결정적인 판단: 항등함수는 f(x)=x 이므로 f(p)=p, 상수함수는 모든 x 에서 같은 값이므로 g(q)=g(s)=k 이다.
 * 흔한 오류: g 를 항등함수로 보아 g(s)=s 로 쓴다(묶음의 «뺀 판단»). 두 함수를 바꾸어 읽는다.
 */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, listText, readList } from "./kit";

const FUNC = "h2-03-01-c1";
const VALUE = "h2-03-01-c3";

const SETS = [
  [1, 2, 3, 4],
  [1, 2, 4, 5],
  [1, 3, 4, 6],
  [2, 3, 5, 6],
  [1, 2, 3, 5],
  [1, 3, 5, 7],
  [2, 3, 4, 7],
  [1, 2, 5, 6],
];
/** X 의 차례, p, q, r, s 의 자리, 상수 k 의 자리 */
type A = [set: number, p: number, q: number, r: number, s: number, k: number];
const parts = (
  set: number,
  p: number,
  q: number,
  r: number,
  s: number,
  k: number,
) => {
  const xs = SETS[set]!;
  const [P, Q, R, S, K] = [p, q, r, s, k].map((i) => xs[i]!);
  return { xs, P, Q, R, S, K, sum: P + K, answer: R + K };
};
/** 두 함수를 바꾸어 읽은 답: g 를 항등함수(g(q)=q), f 를 상수함수(값 sum−q) 로 보면 f(r)+g(s)=(sum−q)+s */
const swapped = (Q: number, S: number, sum: number) => sum - Q + S;
/** 1차 검토에서 통과한 네 문항(고정 — 발문과 답을 그대로 둔다) */
const FIXED: A[] = [
  [0, 1, 2, 3, 0, 3],
  [1, 3, 0, 1, 3, 2],
  [4, 2, 1, 3, 2, 0],
  [0, 2, 0, 1, 2, 3],
];

export const identityConst = spec<A>({
  key: "identity-and-constant-values",
  format: "단답형",
  difficulty: "기본",
  title: "항등함수와 상수함수의 함숫값",
  ability: "understanding",
  plan: "항등함수는 f(x)=x 이므로 f(p) 를 바로 쓰고, 주어진 합에서 상수함수의 값을 구한다.",
  why: "항등함수는 각 원소에 자기 자신이 대응하고, 상수함수는 모든 원소에 같은 값이 대응한다.",
  concepts: [3, 4],
  pre: [FUNC, VALUE],
  idle: {
    slots: [0, 2, 5],
    why: "g 는 상수함수이므로 g(q), g(s) 의 q, s 가 X 의 어느 원소여도 값이 같다 — 이것이 문항이 묻는 판단이다. X 의 원소는 g 의 값이 X 에 드는지만 정한다.",
  },
  bundle: "뜻으로 값 정하기",
  prompt:
    "집합 $X=\\{@\\}$에 대하여 $X$에서 $X$로의 두 함수 $f$, $g$가 있다. $f$는 항등함수이고 $g$는 상수함수이며 $f(@)+g(@)=@$일 때, $f(@)+g(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "X 는 원소 넷인 자연수의 집합 여덟, p · q · r · s 는 X 의 원소, g 의 값 k 도 X 의 원소",
    when: "p ≠ q, r ≠ s, p ≠ r 이고 q ≠ s 이다. 두 함수를 바꾸어 읽은 답과 g 를 항등함수로 본 답이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: "g 의 값이 f(p) 보다 큼 / 작음",
    load: "답 15 이하",
    each: () => [
      ...FIXED,
      ...(spread(
        grid(
          [0, 1, 2, 3, 4, 5, 6, 7],
          [0, 1, 2, 3],
          [0, 1, 2, 3],
          [0, 1, 2, 3],
          [0, 1, 2, 3],
          [0, 1, 2, 3],
        ),
        "h2-0302-id-const",
      ) as A[]),
    ],
    test: (...a) => {
      const [, p, q, r, s, k] = a;
      const v = parts(...a);
      const shown = [...v.xs, v.P, v.Q, v.sum, v.R, v.S];
      return (
        ((p === q || r === s || p === r || q === s) && "자리가 겹침") ||
        (k === p && "g 의 값이 f(p) 와 같음") ||
        // g 의 값을 조건식의 인자로 잘못 놓아도(g(q)=q) 정답이 나오면 조건식을 쓰지 않아도 된다.
        (k === q && "g 의 값이 조건식의 인자와 같음") ||
        (v.answer === v.R + v.S && "g 를 항등함수로 보아도 같음") ||
        (swapped(v.Q, v.S, v.sum) === v.answer && "바꾸어 읽어도 같음") ||
        (shown.includes(v.answer) && "답이 발문에 보임")
      );
    },
    twin: (...a) => a.join("|"),
    // X 를 옮기거나 배수로 바꾸어도 자리의 짜임이 같으면 같은 문항이다. g 는 상수함수여서 g 의 인자(q, s)는 조건을
    // 바꾸지 않고, 묻는 f 의 자리(r)만 다른 것도 조건이 같은 문항이다 — X 의 짜임 · f 의 자리 p · g 의 값 k 로 견준다.
    same: (set, p, _q, _r, _s, k) => {
      const xs = SETS[set]!;
      const gaps = xs.slice(1).map((x, i) => x - xs[i]!);
      const g = gaps.reduce(gcd, 0);
      return [`h2f2:id-const:${gaps.map((v) => v / g)}|${p}|${k}`];
    },
    count: 10,
    drop: (...a) => {
      const v = parts(...a);
      return `$${v.R + v.S}$`;
    },
  },
  make(...a) {
    const v = parts(...a);
    return {
      branch: v.K > v.P ? "g 의 값이 f(p) 보다 큼" : "g 의 값이 f(p) 보다 작음",
      slots: [
        listText(v.xs),
        `${v.P}`,
        `${v.Q}`,
        `${v.sum}`,
        `${v.R}`,
        `${v.S}`,
      ],
      answer: `$${v.answer}$`,
      steps: [
        `$f$는 항등함수이므로 $X$의 모든 원소 $x$에 대하여 $f(x)=x$이고, $f(${v.P})=${v.P}$이다.`,
        `$f(${v.P})+g(${v.Q})=${v.sum}$에서 $g(${v.Q})=${v.sum}-${v.P}=${v.K}$이다.`,
        `$g$는 상수함수이므로 $X$의 모든 원소 $x$에 대하여 $g(x)=${v.K}$이다.`,
        `따라서 $f(${v.R})+g(${v.S})=${v.R}+${v.K}=${v.answer}$이다.`,
      ],
    };
  },
  check([xt, pt, qt, st, rt, ut]) {
    // 인쇄된 X 와 조건을 읽어 항등함수 f(x)=x, 상수함수 g(x)=k 로 다시 구한다.
    const xs = readList(String(xt));
    const [p, q, S, r, s] = [pt, qt, st, rt, ut].map(Number);
    need(
      [p, q, r, s].every((x) => xs.includes(x)),
      "X 의 원소가 아니다",
    );
    const k = S - p;
    need(xs.includes(k), "상수함수의 값이 X 밖");
    return res(n(r + k), [eq(`f(${p})`, p), eq(`g(${q})`, k)]);
  },
});
