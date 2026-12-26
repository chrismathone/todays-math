/** 20-3 수선의 발에서 같은 만큼 더 옮겨 대칭점을 구한다. */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  footKey,
  image,
  lineOf,
  minusText,
  poly,
  pt,
  readImage,
  readLine,
  readPoint,
  scrub,
} from "./kit";

type Args = [
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  a: number,
  b: number,
  form?: number,
];
const CASES: Args[] = [
  [-2, 1, 1, 2, 10, 1, 1, 7],
  [-8, -3, 3, 2, 17, 2, -1],
  [2, 3, 1, -5, -13, 1, -1, 3],
  [-1, -4, 1, -3, 9, 1, 2],
  [-3, -5, 4, 7, -18, 2, 1, 4],
  [5, -2, 1, -4, 4, 1, 2, 5],
  [3, 4, 4, 3, 1, 2, 1],
  [1, 3, 2, 5, 12, 1, -3, 6],
];
const BRANCH = ["좌표", "지나는 직선의 조건"] as const;
function solve(...g: Args) {
  const [x, y, d, e, c, a, b] = g;
  const { h, k, u, v } = image([x, y], [d, e, c]);
  const evalAt = (p: number, q: number) => {
    if (g[7] === 6) return 3 + (3 - q) / (-1 - p);
    return (g[7] ? 1 : -1) * (a * p + b * q);
  };
  const answer = evalAt(u, v);
  const slips = [
    evalAt(h, k),
    evalAt(x, y),
    evalAt(y, x),
    evalAt(-y, -x),
    evalAt(-x, -y),
    evalAt(h - x, k - y),
    evalAt(x - h, y - k),
    evalAt(2 * x - h, 2 * y - k),
  ];
  if (a * b) slips.push(evalAt(x, v), evalAt(u, y), -answer);
  for (const [i, j, r] of [
    [d, e, 0],
    [d, e, -c],
    [d, -e, c],
    [e, d, c],
  ] as const) {
    const w = image([x, y], [i, j, r]);
    slips.push(evalAt(w.u, w.v));
  }
  return { h, k, u, v, answer, slips };
}
function bad(...g: Args) {
  const [x, y, d, e, c, a, b] = g;
  const { h, k, u, v, answer, slips } = solve(...g);
  if (!d || !e || !c || (!a && !b)) return "축";
  if (
    ![u, v, h, k].every(Number.isInteger) ||
    u === x ||
    v === y ||
    !h ||
    !k ||
    !u ||
    !v
  )
    return "대칭점과 발";
  if (g[7] === 6 && (!Number.isInteger(answer) || u === -1)) return "절편 계산";
  if (!g[7] && (a * d + b * e) * (a * e - b * d) === 0)
    return "조건의 직선이 대칭축과 평행하거나 수직";
  if (!answer || [x, y, d, e, c, a, b].map(Math.abs).includes(Math.abs(answer)))
    return "발문에 든 답";
  if (slips.some((r) => Math.abs(r - answer) < 1e-8)) return "실수가 가려짐";
  return false;
}

const param = (a: number, b: number) =>
  poly([
    [a, "x"],
    [b, "y"],
  ]) + "+m=0";
function slots(
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  a: number,
  b: number,
  form?: number,
) {
  const left = [pt(x, y), lineOf(d, e, c)];
  return form === 6
    ? [...left, pt(-1, 3)]
    : form
      ? left
      : [...left, param(a, b)];
}
const stem =
  "점 $\\mathrm{A}@$를 직선 $@$에 대하여 대칭이동한 점을 $\\mathrm{B}$라 하자. ";
export const linePoint = spec<Args>({
  key: "line-point",
  format: "단답형",
  difficulty: "기본",
  title: "직선에 대하여 대칭인 점",
  ability: "calculation",
  plan: "처음 점에서 대칭축에 내린 수선의 발을 구하고 그 발이 두 점의 중점임을 이용한다.",
  why: "대칭축에 수직인 직선을 구하고 중점의 좌표로 대칭점을 찾는다.",
  concepts: [2],
  pre: [],
  bundle: "수선",
  prompt: [
    stem + "점 $\\mathrm{B}$의 $x$좌표를 구하시오.",
    stem + "점 $\\mathrm{B}$의 $y$좌표를 구하시오.",
    stem +
      "점 $\\mathrm{B}$가 직선 $@$ 위에 있을 때, 상수 $m$의 값을 구하시오.",
    ...["u-v", "2u+v", "u+2v"].map(
      (t) =>
        stem +
        "점 $\\mathrm{B}$의 좌표를 $(u,v)$라 할 때, $" +
        t +
        "$의 값을 구하시오.",
    ),
    stem + "점 $\\mathrm{B}$와 점 $@$을 지나는 직선의 $y$절편을 구하시오.",
    stem + "점 $\\mathrm{B}$의 좌표를 $(u,v)$라 할 때, $u+v$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "점의 좌표는 절댓값 9 이하의 정수이다. 대칭축은 두 축에 기울어져 있고 원점을 지나지 않는다. 발과 대칭점은 정수 좌표이다.",
    when: "발과 처음 점, 좌표만 맞바꾼 점, 축의 상수항을 빠뜨린 점과 계수를 뒤바꾼 점으로 끝까지 구한 답이 모두 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "수선의 발 · 중점 · 직선에 대입",
    count: 8,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_x, _y, d, e) => [footKey(d, e)],
    drop: (...g) => `$${solve(...g).slips[0]}$`,
    audit(...g) {
      return (
        byText(slots(...g), g[7] ?? 2).answer !== solve(...g).answer &&
        "다시 센 대칭점의 값과 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("조건을 확인한다.");
    const [x, y, d, e, c, a, b] = g;
    const { h, k, u, v, answer } = solve(...g);
    const axis = lineOf(d, e, c),
      perp = lineOf(
        Math.abs(e),
        -d * Math.sign(e),
        Math.sign(e) * (d * y - e * x),
      );
    const steps = [
      `직선 $${axis}$에 수직이고 점 $\\mathrm{A}${pt(x, y)}$를 지나는 직선은 $${perp}$이다. 실제로 두 직선의 기울기의 곱은 $-1$이다.`,
      `두 식을 연립하면 $x=${h}$, $y=${k}$이므로 수선의 발은 $\\mathrm{H}${pt(h, k)}$이다.`,
      `점 $\\mathrm{H}$는 선분 $\\overline{\\mathrm{AB}}$의 중점이므로 점 $\\mathrm{B}$의 좌표는 $(${minusText(2 * h, x)}, ${minusText(2 * k, y)})$, 즉 $${pt(u, v)}$이다.`,
    ];
    const f = g[7] ?? 2;
    if (f === 2)
      steps.push(
        `점 $\\mathrm{B}$가 직선 $${param(a, b)}$ 위에 있으므로 $${poly([
          [a * u, ""],
          [b * v, ""],
        ])}+m=0$에서 $m=${answer}$이다.`,
      );
    else if (f === 6)
      steps.push(
        `두 점 $${pt(u, v)}$, $(-1,3)$을 지나는 직선의 기울기는 $\\dfrac{${minusText(v, 3)}}{${minusText(u, -1)}}=${answer - 3}$이다.`,
        `따라서 이 직선의 방정식은 $y=${poly([
          [answer - 3, "x"],
          [answer, ""],
        ])}$이므로 $y$절편은 $${answer}$이다.`,
      );
    else
      steps.push(
        `따라서 $${poly([
          [a, "u"],
          [b, "v"],
        ])}=${answer}$이다.`,
      );
    return scrub({
      branch: BRANCH[f === 2 || f === 6 ? 1 : 0],
      form: f,
      slots: slots(...g),
      answer: `$${answer}$`,
      steps,
    });
  },
  check(s, f) {
    const t = byText(s.map(String), f);
    return res(n(t.answer), [eq("x", t.h)], [eq("y", t.k)]);
  },
});
function byText(s: string[], f: number) {
  const p = readPoint(s[0]!);
  const [u, v] = readImage(p, readLine(s[1]!));
  let answer = f === 0 ? u : v;
  if (f === 6) {
    const [r, t] = readPoint(s[2]!);
    need(r !== u, "세로 직선");
    answer = (r * v - t * u) / (r - u);
  }
  if (f === 3) answer = u - v;
  if (f === 4) answer = 2 * u + v;
  if (f === 5) answer = u + 2 * v;
  if (f === 7) answer = u + v;
  if (f === 2) {
    need(s[2]!.endsWith("+m=0"), "상수항을 확인한다.");
    const [a, b, c] = readLine(s[2]!.replace("+m=0", "=0"));
    answer = -(a * u + b * v + c);
  }
  return { answer, h: (p[0] + u) / 2, k: (p[1] + v) / 2 };
}
