/** 10-5 주어진 점에서 두 점근선까지의 좌표 차를 다른 점과 연결한다. */
import { eq, need, res } from "../../check";
import { spec } from "../../spec";
import { minusText, normal, shape, readPoint } from "./kit";
type Args = [
  inverse: number,
  p: number,
  q: number,
  u: number,
  v: number,
  t: number,
];
const BRANCH = ["주어진 입력의 함숫값", "주어진 함숫값의 입력"] as const;
const CASES: Args[] = [
  [0, 3, 4, 4, 2, 1],
  [1, 2, -3, 5, 1, -1],
  [0, 3, 4, 6, -2, -3],
  [1, 4, 3, -1, 7, 5],
  [0, -2, -3, 1, 4, -5],
  [1, 3, -3, 7, 3, -6],
];
function solve(
  inverse: number,
  p: number,
  q: number,
  u: number,
  v: number,
  t: number,
) {
  const [x, y, h, j] = inverse ? [v, u, q, p] : [u, v, p, q];
  const k = (x - h) * (y - j);
  const at = (r: number, s: number, d = t - h) => j + ((x - r) * (y - s)) / d;
  const answer = at(h, j);
  const slips = [
    at(0, 0),
    at(0, j),
    at(h, 0),
    at(-h, j),
    at(h, -j),
    at(h, j, t),
    at(h, j, t + h),
    j - k / (t - h),
    j + Math.abs(k) / (t - h),
    k / (t - h),
    j + k * (t - h),
  ];
  return { k, answer, slips };
}
function bad(...g: Args) {
  const [inverse, p, q, u, v, t] = g;
  const { answer, k, slips } = solve(...g);
  if (
    !k ||
    !p ||
    !q ||
    !t ||
    !Number.isInteger(answer) ||
    Math.abs(answer) > 14
  )
    return "점근선 위이거나 값의 범위";
  if (
    slips.some((x, i) => (i !== 8 || k < 0) && x === answer) ||
    [p, q, u, v, t].map(Math.abs).includes(Math.abs(answer))
  )
    return "오류나 발문과 일치";
  if (t === (inverse ? v : u)) return "같은 점";
  return false;
}
const common =
  "상수 $a$, $b$, $c$에 대하여 함수 $f(x)=\\dfrac{ax+b}{x+c}$의 그래프의 두 점근선은 $x=@$, $y=@$이고, 이 그래프는 점 $@$를 지난다. ";
export const onePoint = spec<Args>({
  key: "one-point",
  format: "단답형",
  difficulty: "기본",
  title: "점근선과 한 점으로 다른 점의 좌표 찾기",
  ability: "calculation",
  plan: "두 점근선으로 식의 꼴을 정하고 점의 좌표를 넣어 남은 상수를 구한다.",
  why: "점근선과 한 점으로 결정되는 식에 다른 점의 한 좌표를 대입한다.",
  concepts: [1, 5],
  pre: [],
  bundle: "식 정하기",
  prompt: [
    common + "$f(@)$의 값을 구하시오.",
    common + "$f(t)=@$일 때, 실수 $t$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "점근선의 상수와 주어진 점의 좌표는 절댓값 10 이하인 정수이고 구하는 값은 절댓값 14 이하의 정수이다.",
    when: "점이 점근선 위에 없고 원래 좌표의 곱을 쓰거나 점근선 한쪽을 빠뜨리거나 부호를 바꾸면 다른 값이다.",
    branch: BRANCH.join(" / "),
    load: "점근선으로 식 세우기와 대입",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [shape(solve(...g).k)],
    drop: (...g) => `$${solve(...g).slips[0]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("점과 점근선의 조건");
    const [inverse, p, q, u, v, t] = g;
    const { k, answer } = solve(...g);
    const x = minusText("x", p);
    const f = `\\dfrac{k}{${x}}${q > 0 ? "+" : ""}${q}`;
    const expr = normal(p, q, k);
    return {
      form: inverse,
      branch: BRANCH[inverse]!,
      slots: [p, q, `(${u}, ${v})`, t],
      answer: `$${answer}$`,
      steps: [
        `분모의 근과 일차항의 계수의 비가 두 점근선을 정한다. 두 점근선이 $x=${p}$, $y=${q}$이므로 $f(x)=${f}$ $(k\\ne 0)$으로 놓는다.`,
        `그래프가 점 $(${u}, ${v})$를 지나므로 $k=(${minusText(u, p)})(${minusText(v, q)})=${k}$이다.`,
        `따라서 $f(x)=${expr}$이다.`,
        inverse
          ? `$f(t)=${t}$에서 $(${minusText("t", p)})(${minusText(t, q)})=${k}$이므로 $t=${answer}$이다.`
          : `$f(${t})=${k < 0 ? "-" : ""}\\dfrac{${Math.abs(k)}}{${minusText(t, p)}}${q > 0 ? "+" : ""}${q}=${answer}$이다.`,
      ],
    };
  },
  check(s, form) {
    const p = Number(s[0]),
      q = Number(s[1]),
      [u, v] = readPoint(s[2]!),
      t = Number(s[3]);
    // y=(qx+b)/(x-p)의 상수항을 점으로 정하고 두 번째 조건을 일차방정식으로 푼다.
    const b = v * (u - p) - q * u;
    need(!!(b + p * q) && t !== (form ? q : p), "점근선 위의 점");
    const n = form ? (b + t * p) / (t - q) : (q * t + b) / (t - p);
    return res(n, [eq("k", b + p * q)]);
  },
});
