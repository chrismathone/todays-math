/** 14-3 합성한 두 식은 입력에서 출력까지 따로 읽는다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { minusText, linear, plusText, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  p: number,
  q: number,
  a: number,
  h: number,
  j: number,
  b: number,
];
const CASES: Args[] = [
  [0, -5, 4, 5, 9, -11, 3],
  [1, -2, -6, 1, 3, 0, 3],
];
const BRANCH = ["두 근호의 출력 제한", "이차식이 만드는 두 구간"] as const;
const closed = (p: number, u: number) => `${p}\\le x\\le ${u}`;
const beyond = (p: number, u: number) => `x\\le ${p}$ 또는 $x\\ge ${u}`;
const pair = (s: string, t: string) => `$${s}$, $${t}$`;
const right = (p: number) => `x\\ge ${p}`,
  left = (p: number) => `x\\le ${p}`;
function solve(
  f: number,
  p: number,
  q: number,
  a: number,
  h: number,
  j: number,
  b: number,
) {
  const w = h - q,
    v = p - j,
    d = Math.sqrt(w),
    l = f ? p - d : p,
    u = f ? p + d : p + (w * w) / a,
    t = f ? h : h - (v * v) / b;
  const r = f ? beyond(l, u) : closed(l, u),
    s = f ? right(t) : left(t);
  const slips = [
    pair(s, r),
    pair(right(u), s),
    pair(r, f ? left(t) : left(h)),
    pair(right(p), s),
    f ? pair(closed(l, u), s) : pair(closed(l, h), closed(l, h)),
    pair(r, right(t + 1)),
  ];
  return { l, u, t, w, v, answer: pair(r, s), slips };
}
function bad(...g: Args) {
  const [f, p, q, a, h, j, b] = g,
    { l, u, t, answer, slips } = solve(...g);
  if (
    a <= 0 ||
    b <= 0 ||
    h <= q ||
    !p ||
    !q ||
    (f ? j !== 0 : !j) ||
    !h ||
    (f && a !== 1) ||
    (!f && p <= j)
  )
    return "안쪽 조건";
  if (![l, u, t].every(Number.isInteger) || l >= u || slips.includes(answer))
    return "순서나 방향을 바꾼 풀이";
  return false;
}
const title =
  "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $(g\\circ f)(x)=g(f(x))$, $(f\\circ g)(x)=f(g(x))$라 하자. $g(f(x))$, $f(g(x))$가 실수로 정의되는 $x$의 범위를 차례로 구하시오.";
export const inputOrder = spec<Args>({
  key: "input-order",
  format: "단답형",
  difficulty: "응용",
  title: "함수를 합성하는 순서에 따라 달라지는 입력 범위",
  ability: "reasoning",
  plan: "안쪽 식이 실수인 곳부터 찾아 그 출력이 바깥 식의 정의역에 속하게 한다.",
  why: "두 순서에서 각각 어떤 조건이 남고 끝점은 어디까지 포함하는지 확인한다.",
  concepts: [2],
  pre: [],
  bundle: "합성",
  prompt: [title, title],
  args: [],
  more: {
    domain:
      "두 무리함수 또는 이차함수와 무리함수에서 각 근호의 경계는 정수이다.",
    when: "처음 두 정의역만 겹치거나 합성한 두 식의 범위를 바꾸면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "안과 밖의 부등식 · 순서 교환",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [`h2f14:inputs:${g[0]}:${solve(...g).u - solve(...g).l}`],
    drop: (...g) => solve(...g).slips[3]!,
    audit(...g): false | string {
      const r = inputOrder.make(...g),
        v = byText(r.slots.map(String));
      return (
        (r.answer !== v.answer ||
          solve(...g).slips.includes(String(v.answer))) &&
        "허용되는 입력의 양 끝"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("합성할 구간");
    const [f, p, q, a, h, j, b] = g,
      { l, u, t, w, v, answer } = solve(...g),
      U = linear(a, -a * p),
      V = linear(f ? b : -b, f ? -b * h : b * h);
    const A = f ? `(${minusText("x", p)})^{2}` : `\\sqrt{${U}}`,
      B = `\\sqrt{${V}}`;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [plusText(A, q), j ? plusText(B, j) : B],
      answer,
      steps: f
        ? [
            `$f$는 모든 실수에서 정의되고 $g$의 정의역은 $x\\ge ${h}$인 실수 전체이다.`,
            `$g(f(x))$가 정의될 조건은 $f(x)\\ge ${h}$이다. $${A}\\ge ${w}$이므로 $${minusText("x", p)}\\le -${Math.sqrt(w)}$ 또는 $${minusText("x", p)}\\ge ${Math.sqrt(w)}$이다.`,
            `따라서 $${left(l)}$ 또는 $${right(u)}$이다.`,
            `$f(g(x))$는 $g(x)$를 구할 수만 있으면 되므로 $${right(t)}$이다.`,
          ]
        : [
            `$f$의 정의역은 $${right(p)}$인 실수 전체이고 $g$의 정의역은 $${left(h)}$인 실수 전체이다.`,
            `$g(f(x))$에서는 $f(x)\\le ${h}$이므로 $0\\le ${A}\\le ${w}$이다. 따라서 $0\\le ${U}\\le ${w * w}$에서 $${closed(l, u)}$이다.`,
            `$f(g(x))$에서는 $g(x)\\ge ${p}$이므로 $${B}\\ge ${v}$이다. 따라서 $${V}\\ge ${v * v}$에서 $${left(t)}$이다. 이 조건은 $${left(h)}$도 만족시킨다.`,
          ],
    };
  },
  check: byText,
});
function byText(s: readonly string[]) {
  function value(z: string) {
    const r = z.match(/^\\sqrt\{([^}]+)\}([+-]\d+)?$/);
    if (r) {
      const [a, b] = readLinear(r[1]!);
      return (x: number) => Math.sqrt(a * x + b) + Number(r[2] ?? 0);
    }
    const [, h, q] = z.match(/^\(x([+-]\d+)\)\^\{2\}([+-]\d+)$/)!;
    return (x: number) => (x + Number(h)) ** 2 + Number(q);
  }
  const [f, g] = s.map(value);
  const scan = (
    inside: (x: number) => number,
    outside: (x: number) => number,
  ) => {
    const cuts: number[] = [];
    const ok = (x: number) => Number.isFinite(outside(inside(x)));
    for (let i = -240; i < 240; i++) {
      const x = i / 4;
      if (ok(x) !== ok(x + 0.25)) {
        const edge = ok(x) ? x : x + 0.25;
        need(Number.isFinite(inside(edge)), "근호 확인");
        cuts.push(edge);
      }
    }
    need(
      cuts.length >= 1 && cuts.length <= 2 && cuts.every(Number.isInteger),
      "입력 경계",
    );
    if (cuts.length === 1)
      return { label: ok(-60) ? left(cuts[0]!) : right(cuts[0]!), facts: cuts };
    const [a, b] = cuts;
    return { label: ok(-60) ? beyond(a!, b!) : closed(a!, b!), facts: cuts };
  };
  const x = scan(f!, g!),
    y = scan(g!, f!);
  return res(pair(x.label, y.label), [...x.facts, ...y.facts]);
}
