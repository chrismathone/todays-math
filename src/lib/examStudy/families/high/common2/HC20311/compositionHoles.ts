/** 11-6 안쪽의 입력 제한은 합성한 식에서 사라져도 유지한다. */
import { need, res, poly } from "../../check";
import { spec } from "../../spec";
import {
  linear,
  general,
  graph,
  minusText,
  normal,
  readGeneral,
  shape,
} from "./kit";

type Args = [
  form: number,
  p: number,
  q: number,
  k: number,
  h: number,
  j: number,
  z: number,
];
// 바깥 식의 세 수를 먼저 둔다. 같은 함수를 두 번 쓸 때에는 식을 한 번만 인쇄한다.
const CASES: Args[] = [
  [0, 5, 2, 11, 1, -1, 6],
  [1, -3, -2, 31, 6, -5, -56],
  [2, 4, 1, -27, 4, 1, -27],
];
const BRANCH = [
  "안쪽 분수에 분모를 곱해 제외값 결정",
  "안쪽 식의 나머지로 제외값 결정",
  "같은 함수에 다시 대입",
] as const;
const list = (a: number[]) =>
  Array.from(new Set(a))
    .sort((x, y) => x - y)
    .map((x) => `$${x}$`)
    .join(", ");
function solve(
  f: number,
  p: number,
  q: number,
  k: number,
  h: number,
  j: number,
  z: number,
) {
  const pre = (a: number, b: number, c: number, target: number) =>
    b === target ? [] : [a + c / (target - b)];
  const rest = f === 1 ? z / 2 : z;
  const outer = pre(h, j, rest, p);
  const forbidden = [h, ...outer];
  const slips = [outer, [h, p], [h, ...pre(h, j, rest, -p)]];
  if (f !== 2) slips.push([p, ...pre(p, q, k, h)]);
  slips.push(
    [h],
    [h, ...pre(h, j, -rest, p)],
    [h, ...pre(h, j, rest - h * j, p)],
  );
  if (f !== 2) slips.push([h, (rest - h * j + p * h) / p]);
  return { outer, forbidden, slips };
}
function bad(...g: Args) {
  const [f, p, q, k, h, j, z] = g;
  if (!p || !q || !k || !h || !j || !z || !(k - p * q) || !(z - h * j))
    return "두 일차식";
  if (f === 2 && (p !== h || q !== j || k !== z)) return "같은 함수의 합성";
  const { forbidden, slips } = solve(...g);
  if (forbidden.length !== 2 || !forbidden.every(Number.isInteger))
    return "정수 입력";
  if (slips.some((t) => list(t) === list(forbidden)))
    return "거꾸로 합성하거나 금지값을 바로 써도 같음";
  return false;
}
const tail = "이 정의되지 않는 실수 $x$의 값을 모두 쓰시오.";
export const compositionHoles = spec<Args>({
  key: "composition-holes",
  format: "단답형",
  difficulty: "심화하",
  title: "합성식에서 사라지는 입력 제한",
  ability: "reasoning",
  plan: "안쪽 함수가 정의되는지 확인한 뒤 그 값에서 바깥 함수를 계산할 수 있는지 확인한다.",
  why: "정리한 식의 분모로는 원래의 입력 제한을 모두 찾기 어렵다.",
  concepts: [1],
  pre: [],
  bundle: "입력과 출력",
  prompt: [
    "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $f(g(x))$" + tail,
    "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $g(f(x))$" + tail,
    "함수 $f(x)=@$에 대하여 $f(f(x))$" + tail,
  ],
  args: [],
  more: {
    domain:
      "분모는 일차식이고 각 식은 약분되지 않는다. 제외하는 입력은 정수이다.",
    when: "안쪽의 제외값을 무시하거나 바깥의 제외값을 그대로 쓰면 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "안쪽 분모와 바깥에 넣을 값",
    count: 3,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, p, q, k, h, j, z) =>
      f === 2 ? [shape(k)] : [shape(k), shape(z, f === 1 ? 2 : 1)],
    drop: (...g) => list(solve(...g).slips[1]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("합성의 제외값");
    const [f, p, q, k, h, j, z] = g;
    const { outer, forbidden } = solve(...g);
    const a = graph(p, q, k),
      b = f === 1 ? general(2 * j, z - 2 * h * j, 2, -2 * h) : graph(h, j, z),
      inner = f ? "f" : "g",
      name = f === 1 ? "g" : "f";
    return {
      branch: BRANCH[f === 2 ? 2 : f === 1 ? 0 : 1]!,
      form: f,
      slots: f === 2 ? [a] : f ? [b, a] : [a, b],
      answer: list(forbidden),
      steps: [
        `$${name}(x)$의 분자를 고쳐 쓰면 $${linear(q, k - p * q)}=${q}(${minusText("x", p)})${k > 0 ? "+" : ""}${k}$이다.` +
          (f === 2
            ? ""
            : ` $${inner}(x)$의 분자 $${linear(f === 1 ? 2 * j : j, z - (f === 1 ? 2 : 1) * h * j)}$도 분모와 약분되지 않는다.`),
        `$${inner}(x)$의 분모가 $0$이 되는 $x=${h}$을 먼저 제외한다.`,
        f === 1
          ? `$g$에 넣을 값은 $${p}$일 수 없다. $f(x)=${b}$에서 $f(x)=${p}$이면 $${2 * j}x${z - 2 * h * j > 0 ? "+" : ""}${z - 2 * h * j}=${p}(2x-${2 * h})$이다.`
          : `$${name}$에 넣을 값은 $${p}$이 될 수 없다. $${inner}(x)=${normal(h, j, z)}$이므로 $${inner}(x)=${p}$에서 $${p - j}(${minusText("x", h)})=${z}$이다.`,
        `이 식을 풀면 $x=${outer[0]}$이고 $${h}$와 다르므로 이 값도 제외한다.`,
        `따라서 구하는 값은 ${list(forbidden)}이다.`,
      ],
    };
  },
  check(s, f) {
    const first = readGeneral(s[0]!),
      second = f === 2 ? first : readGeneral(s[1]!);
    const [inside, outside] = f ? [first, second] : [second, first];
    const { a, b, c, d } = inside;
    const A = outside.c * a + outside.d * c,
      B = outside.c * b + outside.d * d;
    need(A !== 0, "안쪽 입력 외의 제외값");
    const excluded = [-d / c, -B / A];
    return res(list(excluded), [
      -d / c,
      -outside.d / outside.c,
      ...excluded,
      poly([outside.a, outside.b]),
      poly([a, b]),
    ]);
  },
});
