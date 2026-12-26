/** 11-1 한 가지에서 두 함숫값의 차를 비교한다. 열린 끝의 값은 얻을 수 없다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { graph, normal, readGeneral, shape } from "./kit";
type Args = [
  open: number,
  p: number,
  q: number,
  k: number,
  l: number,
  h: number,
];
const CASES: Args[] = [
  [0, -4, 3, 40, 1, 6],
  [1, 4, -3, 63, -5, 1],
  [0, -3, 3, -80, 1, 7],
  [2, 5, -4, 84, -9, -1],
];
const BRANCH = ["양 끝 포함", "한쪽 끝 제외"] as const;
const print = (a?: number, b?: number) =>
  `${a === undefined ? "없다" : `$${a}$`}, ${b === undefined ? "없다" : `$${b}$`}`;
function solve(
  open: number,
  p: number,
  q: number,
  k: number,
  l: number,
  h: number,
) {
  const left = q + k / (l - p),
    right = q + k / (h - p);
  const choose = (x: number, y: number, ignore = false) => {
    const a = open === 1 && !ignore ? undefined : x,
      b = open === 2 && !ignore ? undefined : y;
    return x > y ? print(a, b) : print(b, a);
  };
  const answer = choose(left, right);
  const slips = [
    choose(q - k / (l - p), q - k / (h - p)),
    choose(k / (l - p), k / (h - p)),
    choose(q + k / (l + p), q + k / (h + p)),
    choose(q + (k - p * q) / (l - p), q + (k - p * q) / (h - p)),
    k > 0 ? print(right, left) : print(left, right),
  ];
  if (open)
    slips.push(
      choose(left, right, true),
      choose(
        left === Math.max(left, right) ? q : left,
        right === Math.max(left, right) ? q : right,
        true,
      ),
    );
  return { left, right, slips, answer };
}
function bad(...g: Args) {
  const [, p, q, k, l, h] = g;
  const { left, right, answer, slips } = solve(...g);
  if (
    !p ||
    !q ||
    !k ||
    l >= h ||
    (l - p) * (h - p) <= 0 ||
    ![left, right].every(Number.isInteger)
  )
    return "같은 가지와 양 끝";
  if (slips.includes(answer)) return "방향이나 열린 끝의 실수";
  return false;
}
const ask = "함수 $f(x)=@$의 최댓값과 최솟값을 차례로 구하시오.";
const open = " 최댓값이나 최솟값이 없으면 그 자리에 ‘없다’라고 쓰시오.";
export const intervalEdges = spec<Args>({
  key: "interval-edges",
  format: "단답형",
  difficulty: "기본",
  title: "구간의 끝점과 최댓값·최솟값",
  ability: "reasoning",
  plan: "분모가 같은 부호인 구간에서 두 함숫값을 비교하고 끝점을 포함하는지 확인한다.",
  why: "두 끝점에서 얻을 수 있는 값의 대소와 실제로 그 값을 얻는지를 구별한다.",
  concepts: [1],
  pre: [],
  bundle: "정의역의 제한",
  prompt: ["$@\\le x\\le @$에서 ", "$@<x\\le @$에서 ", "$@\\le x<@$에서 "].map(
    (t, i) => t + ask + (i ? open : ""),
  ),
  args: [],
  more: {
    domain:
      "닫힌구간 또는 반열린 구간의 두 끝과 두 점근선의 상수는 절댓값 9 이하인 정수이다.",
    when: "두 끝이 세로 점근선의 같은 쪽에 있다. 남는 분자의 부호를 바꾸거나 분자의 상수항을 남는 분자로 쓰면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "분모 부호와 구간의 끝",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, p, _q, k, l, h) => [
      shape(k),
      `h2f11:span:${Math.abs((l - p) / (h - p))}`,
    ],
    drop: (...g) => `${solve(...g).slips[0]}`,
  },
  make(...g) {
    if (bad(...g)) throw Error("구간 조건");
    const [f, p, q, k, l, h] = g;
    const { left, right, answer } = solve(...g);
    const isMax = (f === 1) === k > 0,
      a = f === 1 ? l : h,
      b = f === 1 ? h : l;
    const result = f
      ? `$x=${b}$에서 ${isMax ? "최솟값" : "최댓값"} $${f === 1 ? right : left}$을 갖는다. $${a}$에 더 가까운 구간 안의 값을 고르면 함숫값이 더 ${isMax ? "커지" : "작아지"}므로 ${isMax ? "최댓값" : "최솟값"}은 없다.`
      : `따라서 최댓값은 $${Math.max(left, right)}$이고 최솟값은 $${Math.min(left, right)}$이다.`;
    const edge = (x: number, y: number, excluded: boolean) =>
      excluded
        ? `원래 식에 $x=${x}$을 넣으면 $${y}$이지만 이 끝은 주어진 범위에서 빠진다.`
        : `$f(${x})=${y}$이다.`;
    return {
      branch: BRANCH[f ? 1 : 0],
      form: f,
      slots: [l, h, graph(p, q, k)],
      answer,
      steps: [
        `$f(x)=${normal(p, q, k)}$이다. 주어진 구간에서 $x$는 항상 $${p}$보다 ${p < l ? "크다" : "작다"}.`,
        `$x$의 값이 커질수록 $x${p < 0 ? "+" : ""}${-p}$의 역수는 작아진다. $${k}$을 곱하고 $${q}$을 더하므로 함숫값은 ${k > 0 ? "작아진다" : "커진다"}.`,
        edge(l, left, f === 1) + " " + edge(h, right, f === 2),
        result,
      ],
    };
  },
  check(s, f) {
    const [l, h] = s.map(Number),
      { a, b, c, d } = readGeneral(s[2]!);
    need(l < h && (c * l + d) * (c * h + d) > 0, "점근선 확인");
    const y = (x: number) => (a * x + b) / (c * x + d);
    const sorted = [l, h].sort((u, v) => y(v) - y(u));
    const value = (x: number) =>
      (f === 1 && x === l) || (f === 2 && x === h) ? undefined : y(x);
    return res(print(value(sorted[0]!), value(sorted[1]!)), [
      y(l),
      y(h),
      -d / c,
    ]);
  },
});
