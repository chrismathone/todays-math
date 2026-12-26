/** 11-5 끝점과 구간 안에서 빠진 한 점의 상을 각각 찾는다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { graph, minusText, normal, readGeneral, shape } from "./kit";

type Args = [
  form: number,
  p: number,
  q: number,
  k: number,
  end: number,
  hole: number,
];
const CASES: Args[] = [
  [0, -4, -2, 30, 1, 6],
  [1, 5, 3, -36, -1, -4],
];
const BRANCH = ["닫힌 끝과 빠진 점", "열린 끝과 빠진 점"] as const;
const list = (a: number[]) => a.map((x) => `$${x}$`).join(", ");
function solve(
  f: number,
  p: number,
  q: number,
  k: number,
  h: number,
  t: number,
) {
  const edge = q + k / (h - p),
    missing = q + k / (t - p);
  const pick = (l: number, r: number, u: number) =>
    Array.from(
      { length: Math.abs(r - l) + 1 },
      (_, i) => Math.min(l, r) + i,
    ).filter((y) => y !== l && (!f || y !== r) && y !== u);
  const wanted = pick(q, edge, missing);
  const slips = [
    pick(q, edge, Infinity),
    pick(q, edge, t),
    pick(q, 2 * q - edge, 2 * q - missing),
    pick(q, edge, missing).concat(q),
    f ? [...wanted, edge] : wanted.filter((y) => y !== edge),
  ];
  return { edge, missing, wanted, slips };
}
function bad(...g: Args) {
  const [f, p, q, k, h, t] = g;
  if (
    !p ||
    !q ||
    !k ||
    (f ? p <= h || h <= t : p >= h || h >= t) ||
    k === p * q
  )
    return "제한한 쪽";
  const { edge, missing, wanted, slips } = solve(...g);
  if (
    ![edge, missing].every(Number.isInteger) ||
    wanted.length < 3 ||
    wanted.length > 5
  )
    return "출력 범위";
  if (slips.some((a) => list(a) === list(wanted)))
    return "끝이나 빠진 입력을 잘못 처리해도 같음";
  return false;
}
export const inverseInputs = spec<Args>({
  key: "inverse-inputs",
  format: "단답형",
  difficulty: "응용",
  title: "구간 안의 한 점을 제외한 함수의 역함수",
  ability: "reasoning",
  plan: "한 가지의 출력 범위에서 제외한 입력의 함숫값을 뺀다.",
  why: "점근선 위의 높이와 끝점의 높이, 중간에서 빠진 높이를 구별해야 한다.",
  concepts: [1],
  pre: [],
  bundle: "입력과 출력",
  prompt: ["x\\ge @", "x<@"].map(
    (t) =>
      `$${t}$이고 $x\\ne @$인 실수 전체를 정의역으로 하는 함수 $f(x)=@$의 치역을 공역으로 한다. 역함수 $g$에 대하여 $g(n)$이 정의되는 정수 $n$을 모두 쓰시오.`,
  ),
  args: [],
  more: {
    domain:
      "한 가지에서 반직선의 안쪽 한 점을 제외한다. 끝과 빠진 입력에서 얻는 값은 정수이다.",
    when: "빠진 입력을 그대로 출력에서 빼거나 끝의 포함 여부를 바꾸면 정수 목록이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "반직선의 상과 빠진 한 높이",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, p, _q, k, h, t) => [
      shape(k),
      `h2f11:hole:${Math.abs((t - p) / (h - p))}`,
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("역함수의 입력");
    const [f, p, q, k, h, t] = g,
      { edge, missing, wanted } = solve(...g);
    const den = f ? `${p}-x` : `x+${-p}`;
    return {
      branch: BRANCH[f]!,
      form: f,
      slots: [h, t, graph(p, q, k)],
      answer: list(wanted),
      steps: [
        `$g$의 정의역은 $f$의 치역이다. $y=f(x)$로 놓으면 $y=${normal(p, q, k)}$이다.`,
        `먼저 $x=${t}$를 빼기 전의 범위를 본다. $${den}${f ? ">" : "\\ge "}${Math.abs(h - p)}$이므로 $0<${minusText("y", q)}${f ? "<" : "\\le "}${edge - q}$이다. 역으로 이 범위의 각 $y$에 대하여 $${den}=\\dfrac{${Math.abs(k)}}{${minusText("y", q)}}$이므로 $${q}<y${f ? "<" : "\\le "}${edge}$인 값을 모두 얻는다.`,
        `$x=${t}$일 때의 값은 $${missing}$이고 이 값을 주는 입력은 하나뿐이므로 $${missing}$을 뺀다.`,
        `따라서 구하는 정수는 ${list(wanted)}이다.`,
      ],
    };
  },
  check(s, f) {
    const h = Number(s[0]),
      t = Number(s[1]),
      { a, b, c, d } = readGeneral(s[2]!);
    const edge = (a * h + b) / (c * h + d),
      base = a / c;
    need((h * c + d) * (t * c + d) > 0, "한 가지");
    const found: number[] = [];
    for (
      let y = Math.floor(Math.min(edge, base));
      y <= Math.ceil(Math.max(edge, base));
      y++
    ) {
      if (c * y === a) continue;
      const x = (b - d * y) / (c * y - a);
      if (x !== t && (f ? x < h : x >= h)) found.push(y);
    }
    return res(list(found), [base, edge, (a * t + b) / (c * t + d)]);
  },
});
