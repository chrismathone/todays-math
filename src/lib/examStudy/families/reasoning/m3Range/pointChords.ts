import type { ReasoningCase } from "../types";
import {
  fraction,
  gcd,
  line,
  mark,
  point,
  questions,
  rangeFamily,
  segment,
} from "./shared";
const [O, P, A, M] = [..."OPAM"].map(point);
const [ab, ap, pb, op, om, pm, am] = [
  "AB",
  "AP",
  "PB",
  "OP",
  "OM",
  "PM",
  "AM",
].map(segment);
const distances = {
  plain: `반지름은 $#$이고 $${op}=#$이다.`,
  near: `반지름은 $#$이고 ${P}에서 원 위의 점까지의 거리의 최솟값은 $#$이다.`,
  far: `$${op}=#$이고 ${P}에서 원 위의 점까지의 거리의 최댓값은 $#$이다.`,
  span: `${P}에서 원 위의 점까지의 거리의 최솟값과 최댓값은 각각 $#$, $#$이다.`,
};
const parts = {
  piece: `$${ap}=#$`,
  ratio: `$${ap}:${pb}=#:#$`,
  squares: `$${ap}^2+${pb}^2=#$`,
};
const prompt = questions(
  ["plain", "near", "far", "span"],
  ["piece", "ratio", "squares"],
  ["count"],
  (position, rule) =>
    `원 ${O} 안에 점 ${P}가 있다. ${distances[position]} ${P}를 지나는 현 $${ab}$에 대하여 ${parts[rule]}이다. 끝점의 이름을 바꾸어도 같은 선분은 한 번만 센다. 가능한 현의 개수와 각 현의 길이를 구하고 그 이유를 설명하시오.`,
);
const designs = [
  [5, 3, 4],
  [7, 3, 5],
  [7, 4, 11],
  [8, 4, 4],
  [9, 5, 7],
  [13, 5, 12],
  [13, 7, 8],
  [11, 3, 14],
  [15, 12, 9],
  [17, 8, 15],
  [11, 9, 4],
  [19, 8, 27],
] as const;

function make([r, d, a]: (typeof designs)[number], i: number): ReasoningCase {
  const { a: position, b: rule, print } = prompt.at(i);
  const near = r - d,
    far = r + d;
  const diff = r * r - d * d,
    b = diff / a,
    total = a + b,
    square = a * a + b * b;
  const div = gcd(a, b),
    p = a / div,
    q = b / div;
  const delta = Math.abs(a - b),
    diameter = delta === 2 * d,
    middle = !delta;
  if (!Number.isInteger(b) || delta > 2 * d)
    throw Error("현이 내부의 점을 지날 수 없습니다.");
  const values: Record<string, number> = {
    plain: { radius: r, op: d },
    near: { radius: r, nearest: near },
    far: { op: d, farthest: far },
    span: { nearest: near, farthest: far },
  }[position];
  const obs = rule === "piece" ? [a] : rule === "ratio" ? [p, q] : [square];
  const answer = `$${diameter || middle ? 1 : 2}$개, 길이 $${total}$`;
  const edge =
    position === "plain"
      ? []
      : [
          `원 위의 점에서 ${P}까지의 거리는 삼각형의 두 변의 차 이상, 합 이하이다. 직선 $${line("OP")}$가 원과 만나는 두 점에서 두 경곗값을 얻으므로 반지름을 $r$이라 하면 최솟값은 $r-${op}$, 최댓값은 $r+${op}$이다.`,
          {
            near: `$${r}-${op}=${near}$에서 $${op}=${r}-${near}=${d}$이다.`,
            far: `$r+${d}=${far}$에서 $r=${far}-${d}=${r}$이다.`,
            span: `두 거리를 더하면 $2r=${near}+${far}=${2 * r}$이므로 $r=${2 * r}\\div 2=${r}$이다. 따라서 $${op}=${far}-${r}=${d}$이다.`,
          }[position],
        ];
  const lengths = {
    piece: `$${a}y=${diff}$이므로 $y=${diff}\\div ${a}=${b}$이다. 따라서 $${ab}=${a}+${b}=${total}$이다.`,
    ratio: `$x=${p}t$, $y=${q}t$로 놓으면 $${p}\\times ${q}\\times t^2=${diff}$이다. 따라서 $t^2=${diff}\\div ${p * q}=${div * div}$이다. 길이가 양수이므로 $t=${div}$이고 $x=${p}\\times ${div}=${a}$, $y=${q}\\times ${div}=${b}$이다. 따라서 $${ab}=${a}+${b}=${total}$이다.`,
    squares: `$(x+y)^2=x^2+y^2+2xy$이므로 $${ab}^2=${square}+2\\times ${diff}=${square}+${2 * diff}=${total ** 2}$이다. 양의 제곱근을 택하면 $${ab}=${total}$이다.`,
  }[rule];
  const reach = diameter
    ? `$${pm}=${d}=${op}$이므로 $${om}^2=${d}^2-${d}^2=0$이다. 따라서 ${M}은 ${O}이고 직선 $${line("OP")}$ 위의 지름 하나뿐이다. 실제로 이 지름의 두 조각은 $${r}-${d}=${near}$, $${r}+${d}=${far}$이다.`
    : middle
      ? `$${pm}=0$이므로 ${P}가 중점이다. ${P}를 지나고 $${op}$에 수직인 직선은 하나뿐이다. 이 직선은 원 안의 점을 지나며, 현의 반은 $\\sqrt{${r * r}-${d * d}}=\\sqrt{${diff}}=${a}$이다. 양 끝을 바꾸어도 같은 현이다.`
      : `따라서 $0<2${pm}=${delta}<${2 * d}=2${op}$이다. ${M}에서 직각인 삼각형을 빗변 $${op}=${d}$, 한 변 $${pm}=${fraction(delta, 2)}$로 만들 수 있다. 다른 변은 $4${om}^2=4\\times ${d * d}-${delta * delta}=${4 * d * d - delta * delta}>0$으로 정해지므로 직선 $${line("OP")}$ 양쪽에 하나씩만 생긴다.`;
  return {
    parameters: { ...values, [rule]: rule === "ratio" ? obs : obs[0] },
    content: print(...Object.values(values), ...obs),
    answer,
    branch: diameter
      ? "중심을 지나는 지름"
      : middle
        ? "내부의 점이 바로 중점"
        : "중점이 양쪽에 한 곳씩",
    steps: [
      ...edge,
      `현의 방향이 달라져도 변하지 않는 값을 찾기 위해 ${O}에서 현에 내린 수선의 발을 ${M}이라 한다. 중심에서 내린 수선은 현을 이등분한다. 지름이면 ${M}은 ${O}이다.`,
      `$${ap}=x$, $${pb}=y$로 놓으면 $2${am}=x+y$, $2${pm}=|x-y|$이다. 피타고라스 정리로 $${am}^2=${r}^2-${om}^2$, $${pm}^2=${d}^2-${om}^2$이다. ${M}이 ${O} 또는 ${P}여도 두 식은 그대로 성립한다.`,
      `두 식을 빼고 $4$를 곱하면 $(x+y)^2-(x-y)^2$은 $4(${r}^2-${d}^2)$이다. 왼쪽을 전개하면 제곱항이 사라져 $2xy-(-2xy)=4xy$이다. 따라서 $xy=${r * r}-${d * d}=${diff}$이다.`,
      lengths,
      `중점의 위치는 $(2${pm})^2=(x+y)^2-4xy$에서 정해진다. $${total}^2-4\\times ${diff}=${total * total}-${4 * diff}=${delta * delta}$이므로 $2${pm}=${delta}$이다.`,
      reach,
      ...(!diameter && !middle
        ? [
            `각 ${M}에 대해 직선 $${line("PM")}$은 ${P}를 지나고 $${om}$에 수직이다. 두 현의 중점은 서로 다르다. $${am}^2=${diff}+${pm}^2$이므로 $4${am}^2=4\\times ${diff}+${delta}^2=${4 * diff}+${delta ** 2}=${total ** 2}$이다. 따라서 두 현 모두 길이가 $${total}$이다.`,
            `두 조각은 $(${total}+${delta})\\div 2=${Math.max(a, b)}$, $(${total}-${delta})\\div 2=${Math.min(a, b)}$이다.`,
          ]
        : []),
      `끝점을 $x=${a}$, $y=${b}$가 되게 정하면 ${rule === "piece" ? `$${ap}=${a}$` : rule === "ratio" ? `$${a}:${b}=${p}:${q}$` : `$${a}^2+${b}^2=${a * a}+${b * b}=${square}$`}이므로 처음 조건에 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `중점까지의 두 거리를 이용하여 $xy=${diff}$임을 보였다.`,
        `$${am}^2=${r * r}-${om}^2$을 썼다.`,
        `지름이면 두 조각을 직접 구하고, 아니면 지름과 현이 만든 닮은 삼각형을 이용했다.`,
        `수선의 발까지의 거리를 빼야 할 때 더했다.`,
      ),
      mark(
        `$${ab}=${total}$과 $2${pm}=${delta}$를 얻었다.`,
        `$${ab}=x+y$와 $2${pm}=|x-y|$임을 밝혔다.`,
        `두 조각의 길이의 차를 먼저 구하고 그 제곱에 $${4 * diff}$를 더했다.`,
        `두 조각의 길이 차를 반으로 나누지 않고 $${pm}$으로 놓았다.`,
      ),
      mark(
        `$2${pm}=${delta}$와 $2${op}=${2 * d}$를 비교하고 현을 빠짐없이 구성했다.`,
        diameter
          ? `지름의 두 조각 $${near}$, $${far}$를 구했다.`
          : middle
            ? `${P}가 현의 중점이라고 보였다.`
            : `중심을 지나는 지름은 제외했다.`,
        `길이 $${a}$인 선분 $${ap}$를 그을 수 있는 점 ${A}를 먼저 찾고 같은 선분을 한 번만 셌다.`,
        middle
          ? `두 끝점을 바꾼 것을 다른 현으로 셌다.`
          : diameter
            ? `지름인데도 양쪽에 두 현이 생긴다고 했다.`
            : `서로 대칭인 현을 같은 선분으로 보았다.`,
      ),
    ],
  };
}

export const pointChords = rangeFamily({
  id: "reasoning-m3-range-point-chords",
  section: "원과 현",
  difficulty: "심화중",
  geometryPoints: "OPABM",
  title: "원 안의 한 점을 지나는 현",
  insight:
    "현의 중점에서 얻은 두 제곱의 차로 길이를 결정하고, 중점이 중심이나 주어진 점과 일치할 때 현의 수가 달라지는 이유를 밝혀야 한다.",
  cases: designs.map(make),
  solve(content, figure) {
    const {
      a: position,
      b: kind,
      values: [u, v, m, n],
    } = prompt.read(content, figure);
    // Twice the two distances at the ends of the diameter through P.
    const [near, far] = {
      plain: [2 * (u - v), 2 * (u + v)],
      near: [2 * v, 4 * u - 2 * v],
      far: [2 * v - 4 * u, 2 * v],
      span: [2 * u, 2 * v],
    }[position];
    if (near <= 0 || far <= near)
      throw Error("내부의 점과 중심을 확인해야 합니다.");
    // The two products agree by similar triangles on the two intersecting
    // chords. Compute the full length squared as a fraction, then use
    // the extremal chords through P instead of constructing the midpoint.
    const product = near * far;
    const [num, den] =
      kind === "piece"
        ? [(4 * m * m + product) ** 2, 16 * m * m]
        : kind === "ratio"
          ? [product * (m + n) ** 2, 4 * m * n]
          : [2 * m + product, 2];
    const min = product * den,
      max = ((near + far) ** 2 * den) / 4;
    if (num < min || num > max || (kind === "squares" && 2 * m < product))
      throw Error("주어진 조각으로 현을 만들 수 없습니다.");
    const l = Math.sqrt(num),
      base = Math.sqrt(den);
    const length =
      Number.isInteger(l) && Number.isInteger(base)
        ? fraction(l, base)
        : Number.isInteger(Math.sqrt(num / den))
          ? String(Math.sqrt(num / den))
          : `\\sqrt{${fraction(num, den)}}`;
    return `$${num === min || num === max ? 1 : 2}$개, 길이 $${length}$`;
  },
});
