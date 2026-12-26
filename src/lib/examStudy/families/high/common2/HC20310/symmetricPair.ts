/** 10-9 중심을 사이에 두고 두 좌표의 차를 모두 뒤집는다. */
import { res, eq, need } from "../../check";
import { spec } from "../../spec";
import {
  general,
  readGeneral,
  readPoint,
  normal,
  par,
  plusText,
  minusText,
  shape,
} from "./kit";
type Args = [reverse: number, p: number, q: number, h: number, j: number];
const CASES: Args[] = [
  [0, 2, -3, 5, 7],
  [1, -3, 2, 4, -10],
  [0, -3, 5, 6, -7],
  [1, 3, 4, -5, 9],
];
const BRANCH = ["한 좌표에서 대칭점 복원", "두 점에서 계수 복원"] as const;
const list = (...v: number[]) => v.map((t) => `$${t}$`).join(", ");
function solve(reverse: number, p: number, q: number, h: number, j: number) {
  const x = p + h,
    y = q + j,
    u = p - h,
    v = q - j,
    k = h * j,
    b = k - p * q;
  const at = (r: number, t: number) =>
    reverse
      ? list(t, (x - r) * (y - t) - r * t, -r)
      : list(2 * r - x, 2 * t - y);
  const answer = at(p, q);
  const slips = [
    at(0, 0),
    at(p, 0),
    at(0, q),
    at(-p, q),
    at(p, -q),
    at(p / 2, q / 2),
    at(q, p),
    at(x, y),
    reverse ? list(q, k, -p) : list(2 * p - y, 2 * q - x),
    reverse ? list(q, b, p) : list(u, y),
    reverse ? list(q, -b, -p) : list(x, v),
  ];
  return { x, y, u, v, k, b, answer, slips };
}
function bad(...g: Args) {
  const [, p, q, h, j] = g;
  const { x, y, u, v, b, answer, slips } = solve(...g);
  if (
    !p ||
    !q ||
    !h ||
    !j ||
    !b ||
    new Set([x, y, u, v].map(Math.abs)).size !== 4 ||
    [x, y, u, v].includes(0)
  )
    return "점의 위치나 계수";
  if (slips.includes(answer)) return "중심이나 한 좌표만 잘못 보아도 같은 답";
  return false;
}
const common = "이 그래프의 두 점근선의 교점에 대하여 ";
export const symmetricPair = spec<Args>({
  key: "symmetric-pair",
  format: "단답형",
  difficulty: "응용",
  title: "두 점근선의 교점에 대하여 대칭인 두 점",
  ability: "calculation",
  plan: "두 점의 중점이 두 점근선의 교점임을 이용하여 좌표와 식의 계수를 연결한다.",
  why: "그래프 위에 있다는 조건과 두 점이 대칭이라는 조건을 함께 쓴다.",
  concepts: [1, 4],
  pre: [],
  bundle: "대칭",
  prompt: [
    "유리함수 $y=@$의 그래프 위에 $x$좌표가 $@$인 점 $\\mathrm{P}$가 있다. " +
      common +
      "점 $\\mathrm{P}$와 대칭인 점의 좌표를 구하시오.",
    "함수 $y=\\dfrac{ax+b}{x+c}$의 그래프 위의 두 점 $@$, $@$이 " +
      common +
      "서로 대칭이다. 상수 $a$, $b$, $c$의 값을 차례로 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "점근선의 상수의 절댓값은 5 이하이고 중심에서 잰 두 좌표의 차의 절댓값은 10 이하인 정수이다.",
    when: "두 점의 좌표 네 개의 절댓값이 모두 다르며 두 점근선 중 하나만 쓰거나 원점에 대하여 대칭이동하면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "중점과 식의 계수",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, _p, _q, h, j) => [shape(h * j)],
    drop: (...g) => solve(...g).slips[0]!,
  },
  make(...g) {
    if (bad(...g)) throw Error("중심과 두 점");
    const [rev, p, q] = g;
    const { x, y, u, v, k, b, answer } = solve(...g);
    const point = `(${x}, ${y})`,
      other = `(${u}, ${v})`;
    if (rev)
      return {
        form: 1,
        branch: BRANCH[1],
        slots: [point, other],
        answer,
        steps: [
          `두 점의 중점은 $\\left(\\dfrac{${plusText(x, u)}}{2}, \\dfrac{${plusText(y, v)}}{2}\\right)=${`(${p}, ${q})`}$이다.`,
          `두 점근선이 $x=-c$, $y=a$이므로 $-c=${p}$, $a=${q}$이다. 따라서 $c=${-p}$이다.`,
          `점 $${point}$의 좌표를 주어진 식에 넣으면 $${par(y)}\\times ${par(x - p)}=${q}\\times ${par(x)}+b$이다. 따라서 $b=${b}$이다.`,
        ],
      };
    return {
      form: 0,
      branch: BRANCH[0],
      slots: [general(q, b, 1, -p), x],
      answer: `$${other}$`,
      steps: [
        `식을 고쳐 쓰면 $y=${normal(p, q, k)}$이므로 두 점근선의 교점은 $(${p}, ${q})$이다.`,
        `$x=${x}$일 때 $y=${y}$이므로 점 $\\mathrm{P}$의 좌표는 $${point}$이다.`,
        `두 점근선의 교점이 점 $\\mathrm{P}$와 대칭점을 잇는 선분의 중점이다. 따라서 대칭점의 좌표는 $(${minusText(2 * p, x)}, ${minusText(2 * q, y)})=${other}$이다.`,
      ],
    };
  },
  check(s, f) {
    if (!f) {
      const { a, b, c, d } = readGeneral(s[0]!);
      const u = (-2 * d) / c - Number(s[1]);
      const v = (a * u + b) / (c * u + d);
      need(Number.isInteger(v), "그래프 위의 점");
      return res(`$(${u}, ${v})$`, [eq("y", (2 * a) / c - v)]);
    }
    const [x, y] = readPoint(s[0]!),
      [u, v] = readPoint(s[1]!);
    need(x !== u && y !== v, "서로 다른 두 점");
    const c = -(x + u) / 2;
    // 두 식 ax+b=y(x+c)를 빼서 계수를 정한다.
    const a = (y * (x + c) - v * (u + c)) / (x - u),
      b = v * (u + c) - a * u;
    return res(list(a, b, c), [eq("a", a), eq("b", b), eq("c", c)]);
  },
});
