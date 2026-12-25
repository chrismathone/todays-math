import { eulReul, euroRo, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, readAll, unit, type Case } from "./shared";

/**
 * M2-118 — 같은 직사각형 `a` 장을 가로로, `b` 장을 세로로 이어 붙인 두 도형의 둘레로 두 일차방정식을 세우고
 * 그래프의 교점을 구한다. 단답은 교점으로 만든 값(pq · 2p+q …)을 묻고, 여기는 식을 세우는 과정과 교점 자체를 쓴다.
 * 넓이는 묻지 않는다. 가로와 세로를 바꿔 세우면 교점이 $(y,\,x)$ 로 뒤바뀌어 답이 달라진다(가로 ≠ 세로).
 */
type Spec = { a: number; b: number; x: number; y: number };
const SPECS: readonly Spec[] = [
  { a: 2, b: 2, x: 8, y: 5 },
  { a: 3, b: 3, x: 7, y: 2 },
  { a: 2, b: 3, x: 6, y: 4 },
  { a: 3, b: 2, x: 9, y: 5 },
];
const BRANCH = [
  "가로로 두 장 · 세로로 두 장",
  "가로로 세 장 · 세로로 세 장",
  "가로로 두 장 · 세로로 세 장",
  "가로로 세 장 · 세로로 두 장",
];

const CM = (n: number | string) => unit(n, "cm");
const perimeters = ({ a, b, x, y }: Spec) => ({
  P: 2 * (a * x + y),
  Q: 2 * (x + b * y),
});
const coef = (n: number) => (n === 1 ? "" : `${n}`);

const prompt = (a: number, P: number, b: number, Q: number) =>
  m`가로의 길이가 $${CM("x")}$, 세로의 길이가 $${CM("y")}$인 같은 직사각형이 여러 장 있다. 이 직사각형 $${a}$장을 겹치지 않게 가로로 나란히 이어 붙인 도형의 둘레의 길이는 $${CM(P)}$이고, $${b}$장을 세로로 나란히 이어 붙인 도형의 둘레의 길이는 $${CM(Q)}$이다. 두 둘레의 길이를 각각 $x$, $y$에 대한 일차방정식으로 나타내어 두 일차방정식의 그래프의 교점의 좌표를 구하고, 그 과정을 설명하시오.`;
const PATTERN =
  /^가로의 길이가 \$x\\,\\mathrm\{cm\}\$, 세로의 길이가 \$y\\,\\mathrm\{cm\}\$인 같은 직사각형이 여러 장 있다\. 이 직사각형 \$(\d+)\$장을 겹치지 않게 가로로 나란히 이어 붙인 도형의 둘레의 길이는 \$(\d+)\\,\\mathrm\{cm\}\$이고, \$(\d+)\$장을 세로로 나란히 이어 붙인 도형의 둘레의 길이는 \$(\d+)\\,\\mathrm\{cm\}\$이다\. 두 둘레의 길이를 각각 \$x\$, \$y\$에 대한 일차방정식으로 나타내어 두 일차방정식의 그래프의 교점의 좌표를 구하고, 그 과정을 설명하시오\.$/;

function read(content: string) {
  const [a, P, b, Q] = readAll(content, PATTERN).map(Number) as [
    number,
    number,
    number,
    number,
  ];
  need(content === prompt(a, P, b, Q));
  need(a >= 2 && b >= 2 && P % 2 === 0 && Q % 2 === 0);
  return { a, P, b, Q };
}

function make(spec: Spec, i: number): Case {
  const { a, b, x, y } = spec;
  if (x === y || x <= 0 || y <= 0) fail();
  const { P, Q } = perimeters(spec);
  const [h, v] = [P / 2, Q / 2];
  const first = m`${coef(a)}x+y=${h}`;
  const second = m`x+${coef(b)}y=${v}`;
  const lead = a * b - 1;
  const rhs = b * h - v;
  if (rhs / lead !== x) fail();
  return {
    parameters: { a, b, P, Q },
    branch: BRANCH[i]!,
    content: prompt(a, P, b, Q),
    answer: m`$(${x},\,${y})$`,
    steps: [
      m`가로로 이어 붙이면 가로의 길이가 $${CM(`${a}x`)}$, 세로의 길이가 $${CM("y")}$인 직사각형이 되므로 $2(${first.replace(/=.*/, "")})=${P}$, 곧 $${first}$이다.`,
      m`세로로 이어 붙이면 가로의 길이가 $${CM("x")}$, 세로의 길이가 $${CM(`${b}y`)}$인 직사각형이 되므로 $2(${second.replace(/=.*/, "")})=${Q}$, 곧 $${second}$이다.`,
      m`두 일차방정식의 그래프의 교점의 좌표는 두 일차방정식을 한 쌍으로 하는 연립방정식의 해와 같다.`,
      m`첫째 식의 양변에 $${b}$${eulReul(b)} 곱한 식에서 둘째 식을 빼면 $${lead}x=${rhs}$이므로 $x=${x}$이다. $x=${x}$${eulReul(x)} 첫째 식에 대입하면 $y=${y}$이다.`,
      m`따라서 두 그래프의 교점의 좌표는 $(${x},\,${y})$이다.`,
    ],
    methods: [
      mark(
        m`가로로 이어 붙인 도형은 가로의 길이가 $${CM(`${a}x`)}$, 세로의 길이가 $${CM("y")}$인 직사각형이고, 세로로 이어 붙인 도형은 가로의 길이가 $${CM("x")}$, 세로의 길이가 $${CM(`${b}y`)}$인 직사각형임을 밝혀 $${first}$, $${second}$의 두 식을 세운다.`,
        m`두 식 가운데 하나만 바르게 세웠거나, 둘레를 가로와 세로의 길이의 합으로 보아 $2$를 곱하지 않았다.`,
        m`이어 붙인 도형의 둘레를 이루는 변을 세어 $${2 * a}x+2y=${P}$, $2x+${2 * b}y=${Q}$${euroRo(Q)} 바로 세워도 된다.`,
        m`가로로 이어 붙인 도형의 세로의 길이를 $${a}y$로 보아 가로와 세로를 바꾸어 식을 세웠다.`,
      ),
      mark(
        m`두 그래프의 교점의 좌표가 연립방정식 $${first}$, $${second}$의 해임을 밝히고, 연립방정식을 풀어 교점의 좌표 $(${x},\,${y})$${eulReul(y)} 구한다.`,
        carry(
          m`연립방정식은 풀었으나 교점의 좌표가 그 해라는 것을 밝히지 않았다.`,
        ),
        m`둘째 식에서 $x=${v}-${b}y$로 나타내어 첫째 식에 대입하는 대입법으로 풀어도 된다.`,
        m`교점의 좌표를 $y$, $x$의 차례로 써서 $(${y},\,${x})$${iGa(x) === "이" ? "이라" : "라"} 했다.`,
      ),
    ],
  };
}

export const tileGraphReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-tile-perimeter-intersection",
  grade: "중2",
  section: "일차함수의 그래프와 연립방정식의 해",
  directSelectionOnly: true,
  title: "이어 붙인 직사각형의 둘레 두 식과 그래프의 교점 구하기",
  difficulty: "응용",
  insight:
    "가로로 붙인 도형과 세로로 붙인 도형이 각각 어떤 직사각형인지 보고 둘레로 두 일차방정식을 세운 뒤, 두 그래프의 교점이 연립방정식의 해임을 써서 교점을 구한다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { a, P, b, Q } = read(content);
    // 둘레가 맞는 자연수 가로 · 세로를 하나씩 대어 본다
    const hits: [number, number][] = [];
    for (let x = 1; x <= P; x += 1)
      for (let y = 1; y <= Q; y += 1)
        if (2 * (a * x + y) === P && 2 * (x + b * y) === Q) hits.push([x, y]);
    need(hits.length === 1);
    const [x, y] = hits[0]!;
    return m`$(${x},\,${y})$`;
  },
  methodEvidence(content) {
    const { a, P, b, Q } = read(content);
    // 교점은 가감법으로 — 첫째 식에 b 를 곱해 둘째 식을 뺀다
    const x = (b * (P / 2) - Q / 2) / (a * b - 1);
    const y = P / 2 - a * x;
    return [
      [m`${coef(a)}x+y=${P / 2}`, m`x+${coef(b)}y=${Q / 2}`],
      [m`(${x},\,${y})`],
    ];
  },
};
