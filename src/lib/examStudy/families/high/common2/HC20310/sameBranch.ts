/** 10-12 두 점의 좌표 차에서 얻은 두 후보를 한 가지에 놓인다는 조건으로 거른다. */
import { eq, n, need, res } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear, shape, minusText, plusText } from "./kit";
import { scrub } from "../HC20119/kit";

type Args = [
  horizontal: number,
  u: number,
  v: number,
  a: number,
  b: number,
  d: number,
];
const CASES: Args[] = [
  [0, -2, 4, -6, 13, 6],
  [1, -6, 2, -6, -23, -8],
  [0, -5, 3, 8, 18, 16],
  [1, -6, -2, 6, 22, 2],
];
const BRANCH = ["세로 점근선의 미지수", "가로 점근선의 미지수"] as const;
const point = (f: number, x: number, y: string) =>
  f ? `(${y}, ${x})` : `(${x}, ${y})`;
function solve(
  f: number,
  u: number,
  v: number,
  a: number,
  b: number,
  d: number,
) {
  // 애초에 서로 다른 두 유한한 함숫값이므로 점근선의 교점에서 잰 곱이 0인 경우는 빠진다.
  const t = (v - u) / d;
  const sum = u + v + t * a,
    prod = u * v - t * b;
  const disc = sum * sum - 4 * prod;
  const lo = (sum - Math.sqrt(disc)) / 2,
    hi = sum - lo;
  const valid = (p: number) => p < u || p > v;
  const m = valid(lo) ? lo : hi,
    other = lo + hi - m;
  const k = a * m + b;
  const slips = [other, -m, (u + v) / 2, u + v, sum, prod];
  for (const [r, s] of [
    [a, -b],
    [-a, b],
    [-a, -b],
    [0, b],
    [a, 0],
  ] as const) {
    // 잘못 세운 이차식에 옳은 해를 넣었을 때에도 근이 되면 그 후보를 쓰지 않는다.
    if ((u - m) * (v - m) === t * (r * m + s)) slips.push(m);
  }
  return { f, t, sum, prod, lo, hi, m, other, k, slips };
}
function bad(...g: Args) {
  const [, u, v, a, b, d] = g;
  if (!u || !v || !d || !a || !b || u >= v) return "계수";
  const { lo, hi, m, other, k, slips } = solve(...g);
  if (
    ![lo, hi].every(Number.isInteger) ||
    !(u < other && other < v) ||
    !k ||
    !(m < u || m > v)
  )
    return "두 해 위치";
  if (!m || g.slice(1).map(Math.abs).includes(Math.abs(m)) || slips.includes(m))
    return "오류나 발문과 겹침";
  return false;
}
const tail =
  "같은 가지에 놓이고 $a-b=@$이다. 조건에 맞지 않는 값을 제외하는 까닭을 밝혀 상수 $m$의 값을 구하는 과정을 서술하시오.";
const title = "함수 $y=\\dfrac{@}{@}$의 그래프에서 두 점 ";
const slots = (
  f: number,
  u: number,
  v: number,
  a: number,
  b: number,
  d: number,
) =>
  f
    ? [plusText("mx", b), linear(1, -a), point(f, u, "a"), point(f, v, "b"), d]
    : [linear(a, b), "x-m", point(f, u, "a"), point(f, v, "b"), d];
const fAt = (a: number, b: number, t: number) =>
  `\\dfrac{${a * t + b}}{${t}-m}`;
export const sameBranch = spec<Args>({
  key: "same-branch",
  format: "서술형",
  difficulty: "심화중",
  title: "두 점이 한 가지에 놓일 조건과 계수",
  ability: "reasoning",
  plan: "좌표 차를 식으로 나타내고 두 해 중 어느 해에서 두 점이 같은 가지에 놓이는지 확인한다.",
  why: "두 점의 좌표를 이용해 이차방정식을 세우고 점근선을 기준으로 두 해를 구별한 다음 실제로 두 점이 존재하는지 확인한다.",
  concepts: [1, 3, 5],
  pre: [],
  bundle: "식 정하기",
  prompt: [
    title + "$@$, $@$가 " + tail,
    title + "$\\mathrm{P}@$와 $\\mathrm{Q}@$가 " + tail,
  ],
  args: [],
  more: {
    domain:
      "알려진 두 좌표와 고정한 점근선의 상수는 절댓값 8 이하, 분자의 상수항의 절댓값은 23 이하인 정수이다.",
    when: "두 근 중 하나만 두 좌표 사이에 있고 다른 근에서 분자가 분모의 배수가 되지 않는다. 좌표의 순서나 나머지의 부호를 틀리면 다른 식이 된다.",
    branch: BRANCH.join(" / "),
    load: "두 점의 대입 조건 · 이차식 · 가지의 판별",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [shape(solve(...g).k)],
    drop: (...g) => `$${solve(...g).other}$`,
    audit(...g): false | string {
      const row = sameBranch.make(...g);
      const r = independent(row.slots.map(String), g[0]);
      const { m, other } = solve(...g);
      return (
        (r.keep !== m || r.reject !== other || r.reversed.includes(m)) &&
        "두 좌표의 순서나 한 가지 조건을 확인한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 점의 조건");
    const [f, u, v, a, b, d] = g;
    const { lo, hi, sum, prod, m, other, k } = solve(...g);
    const term = (r: number) => minusText("m", r);
    const lhs = linear(a, b, "m");
    const quadratic = plusText(
      "m^{2}" + linear(-sum, 0, "m").replace(/^[^-]/, (t) => "+" + t),
      prod,
    );
    const known = f ? "y" : "x",
      axis = f ? "가로" : "세로";
    const z = linear((v - u) * a, (v - u) * b, "m");
    const arg = f
      ? `식에서 $(y-m)x=${linear(a, b, "y")}$이다.`
      : "두 점에서 분모가 $0$이 될 수 없다.";
    const first = `$a=${fAt(a, b, u)}$, $b=${fAt(a, b, v)}$이므로 $a-b=\\dfrac{${z}}{(${u}-m)(${v}-m)}=${d}$이다.`;
    const m1: Marked = [
      first,
      "두 점의 좌표를 옳게 넣었으나 차를 계산하지 못했거나 통분에서 실수하였다.",
      "두 점을 대입하고 차의 식까지 세우면 만점이다.",
      `빼는 순서를 바꾸어 $b-a=${d}$로 놓았다.`,
      undefined,
      { evidence: "두 점과 차의 조건" },
    ];
    const m2: Marked = [
      `양변에 분모를 곱하고 정리하면 $${quadratic}=0$이다. $(${term(lo)})(${term(hi)})=0$이므로 $m=${lo}$ 또는 $m=${hi}$이다.`,
      "이차식까지 옳게 구했으나 두 근을 구하는 셈이 틀리거나 미완성이다.",
      "가지 조건으로 한 근만 구해도 근거가 있으면 만점이다. 앞의 셈은 다시 깎지 않는다.",
      `근과 계수의 관계에서 두 근의 합 $${sum}$을 하나의 근으로 썼다.`,
      undefined,
      { evidence: "이차식과 두 후보" },
    ];
    const m3: Marked = [
      `$m=${other}$이면 $${u}<${other}<${v}$이므로 직선 $${known}=${other}$이 두 점을 가른다. $m=${m}$이면 $${m < u ? m + "<" + u + "<" + v : u + "<" + v + "<" + m}$이고 $${lhs.replace("m", "(" + m + ")")}=${k}\\ne 0$이므로 두 점은 한 가지에 놓인다.`,
      "한 후보만 확인했거나 같은 가지에 놓이는 까닭을 생략했다.",
      "두 좌표가 점근선의 같은 쪽임을 먼저 써서 한 근만 남겨도 된다. 앞의 오류는 다시 깎지 않는다.",
      `두 점 사이에 ${axis} 점근선이 있어야 한다고 보아 $m=${other}$을 골랐다.`,
      undefined,
      { evidence: "한 값의 배제와 다른 값의 확인" },
    ];
    return scrub({
      form: f,
      branch: BRANCH[f]!,
      slots: slots(...g),
      answer: `$${m}$`,
      answerError:
        "두 후보를 모두 답으로 썼다. " +
        "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.",
      steps: [
        "두 점의 $y$좌표가 달라 상수함수가 아니다. " +
          arg +
          (f ? ` $y=m$이면 $${lhs}=0$이 되어 상수함수가 되므로` : " 따라서") +
          ` $m\\ne ${u}$, $m\\ne ${v}$이다.`,
        m1,
        m2,
        m3,
        `따라서 $m=${m}$이다.`,
      ],
    });
  },
  check(s, f) {
    const { keep, reject } = independent(s, f);
    return res(
      n(keep),
      [Number(s[4])],
      [eq("m", keep), eq("m", reject)],
      [eq("m", keep)],
    );
  },
});
// 두 인쇄 좌표에서 분모를 곱한 뒤 후보를 원래 식에 직접 넣는다.
function independent(s: readonly string[], f: number) {
  const [a, b] = f
    ? [-readLinear(s[1]!)[1], Number(s[0]!.trim().slice(2))]
    : readLinear(s[0]!);
  const read = (t: string) => Number(t.replace(/[()ab, ]/g, ""));
  const u = read(s[2]!),
    v = read(s[3]!),
    d = Number(s[4]);
  need(f ? s[0]!.startsWith("mx") : s[1] === "x-m", "미지수 위치");
  const roots: number[] = [],
    reversed: number[] = [];
  for (let t = -60; t <= 60; t++) {
    if (t === u || t === v || a * t + b === 0) continue;
    const difference = (a * u + b) * (v - t) - (a * v + b) * (u - t);
    if (difference === d * (u - t) * (v - t)) roots.push(t);
    if (difference === -d * (u - t) * (v - t)) reversed.push(t);
  }
  need(roots.length === 2, "두 근");
  return {
    keep: roots.find((t) => (t - u) * (t - v) > 0)!,
    reject: roots.find((t) => (t - u) * (t - v) < 0)!,
    reversed,
  };
}
