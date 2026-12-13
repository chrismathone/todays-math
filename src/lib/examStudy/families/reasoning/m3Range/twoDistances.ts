import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  fraction,
  line,
  mark,
  point,
  questions,
  rangeFamily,
  ratios,
  ratioTerms,
  roman,
  segment,
  tripleExplanation,
} from "./shared";

const [P, E, F] = [..."PEF"].map(point);
const [ab, ac, bc, ap, bp, pe, pf] = [
  "AB",
  "AC",
  "BC",
  "AP",
  "BP",
  "PE",
  "PF",
].map(segment);
const [a, b, c] = ["BAC", "ABC", "ACB"].map(angle);
const prompt = questions(
  ratios,
  ["perimeter", "gap"],
  ["AP", "BP"],
  (kind, measure, goal) =>
    `$${c}=${deg(90)}$인 삼각형 $${roman("ABC")}$에서 $\\${kind}${a}=\\frac{#}{#}$이고 ${measure === "perimeter" ? "둘레" : `$${ac}$와 $${bc}$의 길이의 차`}는 $#$이다. 빗변 $${ab}$ 위에 양 끝점이 아닌 점 ${P}가 있다. ${P}에서 두 직선 $${line("AC")}$, $${line("BC")}$까지의 거리의 차가 $#$이다. $${segment(goal)}$의 길이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);

// The same acute angle never occurs with the same relative gap, even
// after exchanging the two legs. Some excluded positions are endpoints.
const dimensions = [
  [3, 4, 5, 7, 7],
  [5, 12, 13, 17, 102],
  [15, 8, 17, 2, 9],
  [24, 7, 25, 2, 14],
  [4, 3, 5, 7, 14],
  [8, 15, 17, 3, 33],
  [12, 5, 13, 17, 51],
  [3, 4, 5, 7, 21],
  [7, 24, 25, 3, 8],
  [12, 5, 13, 17, 153],
  [8, 15, 17, 2, 4],
  [4, 3, 5, 5, 19],
] as const;

function make(
  [p, q, w, k, d]: (typeof dimensions)[number],
  i: number,
): ReasoningCase {
  const { a: kind, b: measure, goal, print } = prompt.at(i);
  const [u, v] = ratioTerms(kind, p, q, w);
  const total = measure === "perimeter",
    divisor = total ? p + q + w : Math.abs(q - p);
  const given = divisor * k,
    length = w * k;
  const fromA = goal === "AP";
  const [m, n, first, second] = fromA
    ? ([p, q, pe, pf] as const)
    : ([q, p, pf, pe] as const);
  const sum = m + n,
    base = n * length,
    change = w * d;
  const trials = [base - change, base + change];
  const limit = length * sum;
  const valid = trials.filter((t) => 0 < t && t < limit);
  if (!valid.length || p * p + q * q !== w * w)
    throw Error("삼각형의 길이와 두 거리를 확인해야 합니다.");
  const answer = valid.map((t) => `$${fraction(t, sum)}$`).join(", ");
  const named =
    kind === "sin"
      ? `${bc}:${ab}`
      : kind === "cos"
        ? `${ac}:${ab}`
        : `${bc}:${ac}`;
  const ratio = `${bc}:${ac}:${ab}=${p}:${q}:${w}`;
  const both = valid.length === 2;
  return {
    parameters: { [kind]: [u, v], [measure]: given, distanceGap: d },
    branch: both ? "양쪽 위치가 모두 가능" : "빗변 내부의 한 점만 가능",
    content: print(u, v, given, d),
    answer,
    steps: [
      `두 거리를 빗변의 두 조각으로 나타내려면 먼저 삼각형의 세 변의 비가 필요하다. 주어진 삼각비의 뜻에서 $${named}=${u}:${v}$이다.`,
      `피타고라스 정리로 남은 변의 비를 구한다. ${tripleExplanation(kind, p, q, w)} 따라서 $${ratio}$이다.`,
      `세 변의 길이를 이 비의 각 항의 $k$배로 놓는다. ${total ? `둘레에서 $(${p}+${q}+${w})k=${given}$` : `두 직각변 중 긴 쪽에서 짧은 쪽을 빼면 $(${Math.max(p, q)}-${Math.min(p, q)})k=${given}$`}이므로 $${divisor}k=${given}$, $k=${given}\\div ${divisor}=${k}$이다. 따라서 $${ab}=${w}\\times ${k}=${length}$이다.`,
      `${P}에서 두 직선에 내린 수선의 발을 차례로 ${E}, ${F}라 한다. 두 직각삼각형에서 $${pe}=${ap}\\sin${a}$이고 $${pf}=${bp}\\sin${b}$이다. 위의 변의 비로부터 $\\sin${a}=${fraction(p, w)}$, $\\sin${b}=${fraction(q, w)}$이다.`,
      `$${segment(goal)}=x$이면 다른 조각은 $${length}-x$이다. 따라서 $${w}${first}=${m}x$이고 $${w}${second}=${n}(${length}-x)=${base}-${n}x$이다. 두 식을 빼면 $${w}(${first}-${second})=${sum}x-${base}$이다.`,
      `어느 거리가 더 긴지 모르므로 $${sum}x-${base}$는 $${w}\\times ${d}=${change}$ 또는 $-${change}$이다. 한편 양 끝점을 뺐으므로 $0<x<${length}$, 곧 $0<${sum}x<${sum}\\times ${length}=${limit}$이다.`,
      ...trials.map((t, j) => {
        const status =
          t === 0 || t === limit
            ? "끝점에 해당하여 제외한다."
            : t < 0 || t > limit
              ? "빗변 밖이므로 제외한다."
              : `$0<${t}<${limit}$이므로 $x=${t}\\div ${sum}=${fraction(t, sum)}$이다.`;
        return `$${sum}x=${base}${j ? "+" : "-"}${change}=${t}$인 경우는 ${status}`;
      }),
      `실제로 직각을 낀 두 변을 $${p}\\times ${k}=${p * k}$, $${q}\\times ${k}=${q * k}$로 잡으면 빗변은 $${length}$이고 ${total ? `$${p * k}+${q * k}+${length}=${given}$` : `$${Math.max(p, q) * k}-${Math.min(p, q) * k}=${given}$`}이다. 이 삼각형의 빗변 위에 남은 길이마다 ${P}를 하나씩 잡을 수 있다.`,
      `${valid.map((t) => `$${sum}x=${t}$이면 두 거리의 차는 $|${t}-${base}|\\div ${w}=${change}\\div ${w}=${d}$이다.`).join(" ")} 따라서 구하는 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${ratio}$를 얻고 $${ab}=${length}$임을 보였다.`,
        `주어진 비 $${u}:${v}$에 맞게 두 변을 짝지었다.`,
        `한 직각변의 길이를 미지수로 두고 ${total ? "둘레" : "길이의 차"}를 이용했다.`,
        `$\\${kind}${a}$의 분자와 분모에 대응하는 변을 바꾸었다.`,
      ),
      mark(
        `두 수선의 길이를 $x$로 나타내 $${sum}x-${base}=\\pm ${change}$임을 밝혔다.`,
        `$${w}${first}=${m}x$를 구했다.`,
        `밑변을 각각 $${ac}$, $${bc}$로 잡은 두 삼각형의 넓이를 더했다.`,
        `두 거리를 모두 빗변의 같은 조각에 대한 비로 계산했다.`,
      ),
      mark(
        `$0<${sum}x<${limit}$에서 두 위치를 가리고 거리의 차 $${d}$를 확인했다.`,
        `$${sum}x=${valid[0]}$인 경우의 위치를 확인했다.`,
        `두 거리의 대소에 따라 수선의 발을 먼저 정해 선분 안에 있는지 확인했다.`,
        both
          ? `$${first}>${second}$인 경우만 남겼다.`
          : `$${sum}x=${trials.find((t) => !valid.includes(t))}$인 위치도 허용했다.`,
      ),
    ],
  };
}

export const twoDistances = rangeFamily({
  id: "reasoning-m3-range-two-distances",
  section: "삼각비의 뜻",
  difficulty: "심화중",
  geometryPoints: "ABCPEF",
  title: "빗변 위의 한 점과 두 거리",
  insight:
    "한 삼각비에서 두 예각의 사인을 복원하고 두 거리의 대소에 따른 위치가 각각 빗변의 내부에 드는지 따져야 한다.",
  cases: dimensions.map(make),
  solve(content, figure) {
    const {
      a: kind,
      b: measure,
      goal,
      values: [u, v, size, d],
    } = prompt.read(content, figure);
    const missing = Math.sqrt(kind === "tan" ? u * u + v * v : v * v - u * u);
    if (!Number.isInteger(missing) || missing <= 0)
      throw Error("삼각비로 세 변의 정수비를 구할 수 없습니다.");
    const a = kind === "cos" ? u : kind === "sin" ? missing : v;
    const b = kind === "cos" ? missing : u;
    const hyp = kind === "tan" ? missing : v;
    const parts = measure === "gap" ? Math.abs(a - b) : a + b + hyp;
    if (!parts) throw Error("주어진 길이의 차가 불가능합니다.");
    // Twice the area is AC·PE + BC·PF. Reconstruct both distances
    // separately, then recover a length from the area of the subtriangle.
    const lengths: number[] = [];
    const den = parts * (a + b);
    for (const gap of [d, -d]) {
      const toAC = b * (a * size + parts * gap);
      const toBC = a * (b * size - parts * gap);
      if (Math.min(toAC, toBC) <= 0) continue;
      lengths.push(hyp * (goal === "AP" ? toAC / b : toBC / a));
    }
    if (!lengths.length) throw Error("조건에 맞는 내부의 점이 없습니다.");
    return lengths
      .sort((x, y) => x - y)
      .map((n) => `$${fraction(n, den)}$`)
      .join(", ");
  },
});
