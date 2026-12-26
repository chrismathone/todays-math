/** 10-6 두 점에서 같은 a를 나타낸 두 식을 비교한다. */
import { need, res, eq, ints, E, poly as expression, minus } from "../../check";
import { spec } from "../../spec";
import { minusText, readPoint, linear, shape } from "./kit";
type Args = [
  horizontal: number,
  p: number,
  q: number,
  u: number,
  v: number,
  r: number,
  s: number,
];
const BRANCH = ["세로 점근선에서 시작", "가로 점근선에서 시작"] as const;
const CASES: Args[] = [
  [0, -3, 2, -1, 13, 8, 4],
  [1, 2, 3, 4, -10, -11, 5],
  [0, -2, -4, 1, 5, -11, -7],
  [1, -3, -2, 1, 5, 4, 2],
  [0, -3, 1, 2, -5, -6, 11],
  [1, -3, -4, 1, 4, -11, -8],
];
function solve(
  side: number,
  p: number,
  q: number,
  u: number,
  v: number,
  r: number,
  s: number,
) {
  const [x, y, z, w, h, j] = side ? [v, u, s, r, q, p] : [u, v, r, s, p, q];
  const find = (a: number) => (x * y - z * w - a * (y - w)) / (x - z);
  const k = (u - p) * (v - q);
  const errors = [find(0), find(-h), -find(h), (y + w) / 2, (x + z) / 2];
  const slips = [
    u * v,
    (u - p) * v,
    u * (v - q),
    (u + p) * (v - q),
    (u - p) * (v + q),
    -k,
    (u - p) / (v - q),
  ];
  return { h, j, k, errors, slips };
}
function bad(...g: Args) {
  const [, p, q, u, v, r, s] = g;
  const { j, k, errors, slips } = solve(...g);
  if (!k || !p || !q || u === r || v === s || k !== (r - p) * (s - q))
    return "두 조건이 독립이 아니거나 모순";
  if (
    errors.includes(j) ||
    slips.includes(k) ||
    [u, v, r, s].map(Math.abs).includes(Math.abs(j))
  )
    return "한 점만 쓰거나 부호 오류와 일치";
  return false;
}
const pair = (j: number, k: number) => `$${j}$, $${k}$`;
const stem =
  "유리함수 $y=\\dfrac{a}{x-p}+q$의 그래프 위에 두 점 $@$, $@$이 있다. 이 그래프의 한 점근선은 직선 ";
export const twoPoints = spec<Args>({
  key: "two-points",
  format: "단답형",
  difficulty: "응용",
  title: "두 점과 한 점근선으로 나머지 상수 구하기",
  ability: "calculation",
  plan: "두 점의 좌표로 같은 상수를 나타내고 두 식을 비교하여 다른 점근선을 구한다.",
  why: "한 점만으로 정해지지 않는 두 상수를 두 점의 공통된 관계로 결정한다.",
  concepts: [1, 5],
  pre: [],
  bundle: "식 정하기",
  prompt: [
    stem + "$x=@$이다. 상수 $q$, $a$의 값을 차례로 구하시오.",
    stem + "$y=@$이다. 상수 $p$, $a$의 값을 차례로 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 점의 좌표는 절댓값 13 이하, 두 점근선의 상수는 절댓값 4 이하인 정수이다.",
    when: "두 점에서 좌표 차의 곱은 같고, 점근선의 부호를 바꾸거나 두 점의 중점을 쓰면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 일차방정식과 대입",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [shape(solve(...g).k)],
    drop: (...g) => {
      const { errors } = solve(...g);
      const [, , , u, v] = g;
      return pair(
        errors[0]!,
        g[0] ? v * (u - errors[0]!) : u * (v - errors[0]!),
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("점과 점근선을 확인한다.");
    const [side, p, q, u, v, r, s] = g;
    const { h, j, k } = solve(...g);
    const name = side ? "p" : "q";
    const term = (x: number, y: number) =>
      side ? `(${x}-p)(${minusText(y, q)})` : `(${minusText(x, p)})(${y}-q)`;
    const left = term(u, v),
      right = term(r, s);
    const reduced = linear(
      side ? s - v : r - u,
      (side ? v - q : u - p) * (side ? u : v) -
        (side ? s - q : r - p) * (side ? r : s),
      name,
    );
    return {
      form: side,
      branch: BRANCH[side]!,
      slots: [`(${u}, ${v})`, `(${r}, ${s})`, h],
      answer: pair(j, k),
      steps: [
        `점근선이 $${side ? "y" : "x"}=${h}$이므로 $${side ? "q" : "p"}=${h}$이다.`,
        `그래프 위의 점에서 $(x-p)(y-q)=a$이므로 두 점의 좌표를 대입하면 $a=${left}$, $a=${right}$이다.`,
        `$${left}=${right}$를 정리하면 $${reduced}=0$이므로 $${name}=${j}$이다.`,
        `따라서 $a=(${minusText(u, p)})(${minusText(v, q)})=${k}$이다.`,
      ],
    };
  },
  check(s, form) {
    const A = readPoint(s[0]!),
      B = readPoint(s[1]!),
      h = Number(s[2]);
    // y=(qx+b)/(x-p)에서 분자의 일차항의 계수나 분모의 근 하나와 상수항 b를 연립하여 구한다.
    const row = ([x, y]: [number, number]) =>
      minus(
        E("b"),
        expression([form ? -y : -x, form ? (y - h) * x : y * (x - h)], "t"),
      );
    const [j, b] = ints([row(A), row(B)], ["t", "b"]);
    const k = b + h * j;
    need(!!k, "약분되어 점근선이 없다.");
    return res(pair(j, k), [eq(form ? "p" : "q", j), eq("a", k)]);
  },
});
