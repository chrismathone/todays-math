/** 20-4 대칭점 한 쌍에서 축을 정한다. 다른 점을 옮기거나 좌표가 문자로 얽힌 점에 조건을 건다. */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { slopeText } from "../HC20116/kit";
import {
  direction,
  gcd2,
  image,
  lineOf,
  plusText,
  poly,
  pt,
  readImage,
  readPoint,
  scrub,
  type Line,
} from "./kit";

type Args = [
  form: number,
  x: number,
  y: number,
  u: number,
  v: number,
  t: number,
  w?: number,
];
const FIXED: Args[] = [
  [3, 1, 5, -5, -3, 8, 6],
  [2, -2, 4, -4, -8, 8],
  [0, 4, -5, 2, 3, 12, -3],
  [2, 3, -7, -5, 3, -2],
  [1, 1, -9, -3, 1, 2, 3],
  [2, 1, 4, -5, -6, -7],
];
const BRANCH = ["다른 점의 대칭점", "축 위의 점"] as const;
function solve(...g: Args) {
  const [f, x, y, u, v, t, w] = g;
  const h = (x + u) / 2,
    k = (y + v) / 2;
  const m = gcd2(x - u, y - v) * Math.sign(x - u);
  const a = (x - u) / m,
    b = (y - v) / m,
    c = -a * h - b * k;
  const axis: Line = [a, b, c];
  const ask = (u: number, v: number) =>
    f === 0 ? u + v : f === 1 ? u - v : 2 * u + v;
  const value = (d: number, e: number, z: number) => {
    if (f === 2) return -(e * t + z) / (d + e);
    const r = image([t, w!], [d, e, z]);
    return ask(r.u, r.v);
  };
  const answer = value(...axis);
  const slips = [
    value(a, b, 0),
    value(b, -a, -b * h + a * k),
    value(a, -b, -a * h + b * k),
    value(a, b, -a * x - b * y),
    value(a, b, -a * u - b * v),
    value(b, a, -b * h - a * k),
    value(a, b, 2 * c),
  ];
  if (f === 2) slips.push(h, k, x, y, u, v, (a * h + b * k) / (a + b));
  else {
    const r = image([t, w!], axis);

    slips.push(
      ask(t, w!),
      ask(r.u, w!),
      ask(t, r.v),
      ask(r.h, r.k),
      ask(w!, t),
      ask(-w!, -t),
      ask(-t, -w!),
      ask(2 * h - t, 2 * k - w!),
      r.u,
      r.v,
    );
  }
  return { axis, h, k, answer, slips };
}
function bad(...g: Args) {
  const [f, x, y, u, v, t, w] = g;
  if (x === u || y === v || (x + u) % 2 || (y + v) % 2)
    return "기울기 또는 중점";
  const {
    axis: [a, b, c],
    answer,
    slips,
  } = solve(...g);
  if (!c || Math.abs(a) === Math.abs(b) || !Number.isInteger(answer))
    return "축 또는 답";
  if (
    !answer ||
    g
      .slice(1)
      .map((z) => Math.abs(z!))
      .includes(Math.abs(answer))
  )
    return "답의 크기";
  if (slips.some((v) => Math.abs(v - answer) < 1e-9))
    return "중점이나 수직 조건이 답을 가르지 못한다";
  if (f === 2 && (!t || answer + t === 0)) return "좌표축 위의 점";
  if (f !== 2 && (!w || t * a + w * b + c === 0 || b * (t - x) === a * (w - y)))
    return "세 점의 위치";
  return false;
}
const slots = (
  f: number,
  x: number,
  y: number,
  u: number,
  v: number,
  t: number,
  w?: number,
) => [pt(x, y), pt(u, v), f === 2 ? `(a, ${plusText("a", t)})` : pt(t, w!)];
const start =
  "직선 $l$에 대하여 두 점 $\\mathrm{A}@$와 $\\mathrm{B}@$가 서로 대칭이다. ";
const other =
  start +
  "점 $\\mathrm{P}@$를 직선 $l$에 대하여 대칭이동한 점을 $\\mathrm{Q}(u,v)$라 할 때, ";
export const findAxis = spec<Args>({
  key: "find-axis",
  format: "단답형",
  difficulty: "기본",
  title: "서로 대칭인 두 점으로 대칭축 정하기",
  ability: "calculation",
  plan: "두 점을 잇는 선분의 중점을 지나고 이 선분에 수직인 직선을 구한 뒤 나머지 조건을 쓴다.",
  why: "대칭축을 정하는 두 조건을 찾은 뒤 그 직선에 대하여 다른 점을 옮기거나 직선 위의 점에 든 문자를 정한다.",
  concepts: [2],
  pre: [],
  bundle: "수선",
  prompt: [
    other + "$u+v$의 값을 구하시오.",
    other + "$u-v$의 값을 구하시오.",
    start + "점 $@$가 직선 $l$ 위에 있을 때, 상수 $a$의 값을 구하시오.",
    other + "$2u+v$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "처음 두 점의 좌표는 절댓값 9 이하의 정수이다. 중점은 두 축 위에 있지 않고 축은 원점을 지나지 않는다.",
    when: "한 끝점을 지나는 수선을 쓰거나 기울기의 부호를 잘못 붙이거나 축 대신 처음 두 점을 지나는 직선을 쓰면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "중점 · 수직 조건으로 직선 정하기 · 대칭점 또는 직선 위의 점",
    each: () => FIXED,
    count: 6,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_, x, y, u, v) => [`h2f20:bis:${direction(x - u, y - v)}`],
    drop: (...g) => `$${solve(...g).slips[0]}$`,
    audit(...g) {
      return (
        byText(slots(...g), g[0]).answer !== solve(...g).answer &&
        "두 점까지의 거리로 구한 값이 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("조건을 확인한다.");
    const [f, x, y, u, v, t, w] = g;
    const { axis, h, k, answer } = solve(...g);
    const [a, b, c] = axis;
    const steps = [
      "직선 $l$은 선분 $\\overline{\\mathrm{AB}}$의 수직이등분선이다.",
      `선분 $\\overline{\\mathrm{AB}}$의 중점은 $${pt(h, k)}$이고 직선 $\\mathrm{AB}$의 기울기는 $${slopeText(y - v, x - u)}$이다.`,
      `따라서 직선 $l$은 점 $${pt(h, k)}$를 지나고 기울기가 $${slopeText(-a, b)}$이므로 그 방정식은 $${lineOf(...axis)}$이다.`,
    ];
    if (f === 2)
      steps.push(
        `점 $${slots(...g)[2]}$가 이 직선 위에 있으므로 $${poly([
          [a, "a"],
          [b, `(${plusText("a", t)})`],
          [c, ""],
        ])}=0$이다. 정리하면 $${poly([
          [a + b, "a"],
          [b * t + c, ""],
        ])}=0$이므로 $a=${answer}$이다.`,
      );
    else {
      const m = image([t, w!], axis);
      const s = Math.sign(b);
      steps.push(
        `점 $\\mathrm{P}${pt(t, w!)}$를 지나고 직선 $l$에 수직인 직선은 $${lineOf(s * b, -s * a, s * (a * w! - b * t))}$이다. 이 식과 직선 $l$의 식을 연립하면 수선의 발은 $${pt(m.h, m.k)}$이다.`,
        `수선의 발이 처음 점과 대칭점을 잇는 선분의 중점이므로 대칭점은 $${pt(m.u, m.v)}$이다. 따라서 $${f === 0 ? "u+v" : f === 1 ? "u-v" : "2u+v"}=${answer}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[f === 2 ? 1 : 0],
      form: f,
      slots: slots(...g),
      answer: `$${answer}$`,
      steps,
    });
  },
  check(s, f) {
    const z = byText(s.map(String), f);
    return res(n(z.answer), [eq(lineOf(...z.axis).slice(0, -2), 0)]);
  },
});
// 두 끝점까지 거리의 제곱이 같은 식으로 축을 정한다.
function byText(s: string[], f: number) {
  const [x, y] = readPoint(s[0]!),
    [u, v] = readPoint(s[1]!);
  const d = 2 * (u - x),
    e = 2 * (v - y),
    c = x * x + y * y - u * u - v * v;
  const factor = Math.sign(d) * gcd2(gcd2(d, e), c);
  need(!!factor, "점이 서로 다르지 않습니다.");
  const axis: Line = [d / factor, e / factor, c / factor];
  let answer: number;
  if (f !== 2) {
    const [u, v] = readImage(readPoint(s[2]!), axis);
    answer = f === 0 ? u + v : f === 1 ? u - v : 2 * u + v;
  } else {
    const r = /^\(a, a([+-]\d+)\)$/.exec(s[2]!.trim());
    need(!!r && d + e !== 0, "조건을 확인한다.");
    const dist = (w: number, p: number, q: number) =>
      (w - p) ** 2 + (w + Number(r![1]) - q) ** 2;
    const delta = (w: number) => dist(w, x, y) - dist(w, u, v);
    answer = delta(0) / (delta(0) - delta(1));
  }
  return { axis, answer };
}
