import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  deg,
  fraction,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, P, T] = [..."ABCPT"].map(point);
const [pa, pb, pc, ab, ac, at, pt, tc] = [
  "PA",
  "PB",
  "PC",
  "AB",
  "AC",
  "AT",
  "PT",
  "TC",
].map(segment);
const [apb, apc, pac, pab, pat, tac] = [
  "APB",
  "APC",
  "PAC",
  "PAB",
  "PAT",
  "TAC",
].map(angle);
const shape = {
  side: "한 변의 길이는 $#$",
  perimeter: "둘레는 $#$",
  heightSquared: "높이의 제곱은 $#$",
  areaFactor: "넓이는 $#\\sqrt{3}$",
};
const prompt = questions(
  ["side", "perimeter", "heightSquared", "areaFactor"],
  ["sum", "apbPerimeter"],
  ["length", "square"],
  (first, other, goal) =>
    `정삼각형 $${roman("ABC")}$의 ${shape[first]}이다. 이 삼각형의 세 꼭짓점과 ${P}를 꼭짓점으로 하는 볼록사각형에 외접원이 있다. ${other === "sum" ? `$${pa}+${pb}=#$` : `삼각형 $${roman("APB")}$의 둘레가 $#$`}일 때 $${pc}$의 ${goal === "length" ? "길이로" : "길이의 제곱으로"} 가능한 값을 모두 구하고, 각 경우에 직선 $${line("AB")}$를 기준으로 ${P}가 ${C}와 같은 쪽인지 반대쪽인지 설명하시오.`,
);

const givens = [
  [10, 11],
  [4, 5],
  [17, 19],
  [7, 11],
  [23, 25],
  [13, 22],
  [22, 23],
  [11, 13],
  [22, 25],
  [10, 17],
  [20, 23],
  [8, 13],
  [32, 35],
  [14, 19],
  [34, 37],
  [16, 25],
] as const;

function make([s, k]: (typeof givens)[number], i: number): ReasoningCase {
  const { a: first, b: second, goal, print } = prompt.at(i);
  const m = {
    side: s,
    perimeter: 3 * s,
    heightSquared: (3 * s * s) / 4,
    areaFactor: (s * s) / 4,
  }[first];
  const n = second === "sum" ? k : k + s;
  const size = {
    side: "",
    perimeter: `$${ab}=${m}\\div 3=${s}$이다.`,
    heightSquared: `꼭짓점에서 내린 수선이 밑변을 이등분하므로 $${ab}^2-(${ab}/2)^2=${m}$이다. 따라서 $${ab}^2=4\\times ${m}\\div 3=${s * s}$, $${ab}=${s}$이다.`,
    areaFactor: `정삼각형에서 높이가 $\\sqrt{3}${ab}/2$이므로 넓이는 $\\sqrt{3}${ab}^2/4=${m}\\sqrt{3}$이다. 따라서 $${ab}^2=4\\times ${m}=${s * s}$, $${ab}=${s}$이다.`,
  }[first];
  const four = 4 * s * s,
    square = k * k;
  const same = (four - square) / 3,
    opposite = four - 3 * square;
  if (!Number.isInteger(same) || same <= 0 || same >= square)
    throw new Error("두 거리의 합을 확인해야 합니다.");
  const root = Number.isInteger(Math.sqrt(same))
    ? String(Math.sqrt(same))
    : `\\sqrt{${same}}`;
  const both = opposite >= 0;
  const squared = goal === "square";
  const answer = `$${squared ? same : root}$(같은 쪽)${both ? `, $${squared ? square : k}$(반대쪽)` : ""}`;
  const sixty = deg(60),
    wide = deg(120);
  return {
    parameters: { [first]: m, [second]: n },
    branch: both ? "두 쪽 모두 성립" : "같은 쪽만 성립",
    content: print(m, n),
    answer,
    steps: [
      ...(size ? [size] : []),
      `${P}와 ${C}가 직선 $${line("AB")}$의 같은 쪽이면 같은 호를 보므로 $${apb}=${sixty}$이다. 반대쪽이면 내접사각형의 대각이므로 $${apb}=${deg(180)}-${sixty}=${wide}$이다.`,
      `반대쪽에서는 $${apc}=${angle("ABC")}=${sixty}$이고 $${pac}=${pab}+${sixty}>${sixty}$이다. $${pc}$ 위에 $${pat}=${sixty}$가 되도록 ${T}를 잡으면 두 각이 $${sixty}$이므로 삼각형 $${roman("APT")}$는 정삼각형이다.`,
      `$${tac}=${pac}-${sixty}=${pab}$이고 $${at}=${pa}$, $${ac}=${ab}$이다. 두 변과 끼인각이 같아 $\\triangle${roman("ATC")}\\equiv\\triangle${roman("APB")}$이다. 따라서 $${tc}=${pb}$이고 $${pc}=${pt}+${tc}=${pa}+${pb}$이다.`,
      `같은 쪽인 호 $${arc("ACB")}$에서도 이름을 바꾸면 ${A}와 ${C} 사이에서 $${pb}=${pa}+${pc}$, ${C}와 ${B} 사이에서 $${pa}=${pb}+${pc}$이다. 즉 $${pc}$는 두 거리의 차이다.`,
      `대칭이므로 $x=${pa}\\le ${pb}=y$라 두면 $x+y=${second === "sum" ? "" : `${n}-${s}=`}${k}$이고 $0\\le d=y-x<${k}$이다. ${A}에서 직선 $${line("PB")}$에 수선을 내린다.`,
      `발은 $${apb}=${sixty}$이면 $${pb}$ 위에, $${wide}$이면 ${P} 너머에 있다. 직각삼각형에서 ${P}의 각이 $${sixty}$이므로 ${P}부터 발까지는 빗변의 절반인 $x/2$이다. 높이의 제곱은 $x^2-(x/2)^2=3x^2/4$이다.`,
      `같은 쪽이면 $${s}^2=(y-x/2)^2+3x^2/4$이다. 괄호를 풀면 $${s * s}=x^2-xy+y^2$이다. $4(x^2-xy+y^2)=(x+y)^2+3(y-x)^2$이므로 $3d^2=${four}-${square}=${3 * same}$이다. 따라서 ${squared ? `$${pc}^2=d^2=${same}$` : `$d^2=${same}$이고 $${pc}=d=${root}$`}이다.`,
      `반대쪽이면 $${s}^2=(y+x/2)^2+3x^2/4$이다. 즉 $${s * s}=x^2+xy+y^2$이다. $4(x^2+xy+y^2)=3(x+y)^2+(y-x)^2$이므로 $d^2=${four}-${3 * square}=${opposite}$이다. ${both ? (squared ? `$${pc}^2=${k}^2=${square}$이다.` : `이때 $${pc}=x+y=${k}$이다.`) : "제곱이 음수일 수 없어 제외한다."}`,
      `거꾸로 $0<${same}<${square}$${both ? `, $0<${opposite}<${square}$` : ""}이므로 $0<d<${k}$이다. $x=(${k}-d)/2$, $y=(${k}+d)/2$는 합이 $${k}$이고 차가 $d$인 양수이다.`,
      `두 변 $x,y$의 끼인각이 $${sixty}$이면 $4${ab}^2=${square}+3\\times ${same}=${four}$이다. ${both ? `$${wide}$에서도 $4${ab}^2=${3 * square}+${opposite}=${four}$이다. ` : ""}따라서 $${ab}=${s}$인 삼각형 $${roman("APB")}$가 생긴다.`,
      `외접원에서 현 $${ab}$가 나눈 두 호의 중심각은 $${wide}$와 $${deg(240)}$이다. 큰 호의 중점을 ${C}로 잡으면 세 호가 같아 정삼각형이 된다. $x\\ne y$이므로 ${P}와 ${C}는 다르다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 점의 순서에 따라 $${apb}$가 $${sixty}$ 또는 $${wide}$임을 보인다.`,
        `같은 호를 보는 원주각이 $${sixty}$임을 밝힌다.`,
        `정삼각형이 나눈 세 호의 중심각이 각각 $${wide}$임을 쓴다.`,
        `네 꼭짓점의 순서를 임의로 한 가지로 정한다.`,
      ),
      mark(
        `정삼각형과 합동으로 $${pc}$가 두 길이의 합 $${k}$ 또는 차임을 증명한다.`,
        `$${pc}$를 나누는 정삼각형 $${roman("APT")}$를 만든다.`,
        `${A}를 중심으로 삼각형 $${roman("APB")}$를 $${sixty}$만큼 돌려 두 선분을 잇는다.`,
        `세 번째 거리는 항상 $${k}$보다 짧다고 본다.`,
      ),
      mark(
        `수선의 발 위치에 맞춰 두 식 $${s * s}=x^2\\pm xy+y^2$를 세운다.`,
        `밑변에 생긴 부분의 길이가 $x/2$임을 구한다.`,
        `길이가 $y$인 변 쪽에서 수선을 내려 두 경우에 피타고라스 정리를 쓴다.`,
        `둔각일 때도 발과 반대쪽 끝 사이의 거리를 $y-x/2$로 둔다.`,
      ),
      mark(
        `$d^2$의 두 후보 $${same}$, $${opposite}$를 구하고 부호와 범위를 확인한다.`,
        `같은 쪽에서 $3d^2=${3 * same}$을 얻는다.`,
        `합의 제곱 $${square}$에서 $xy$를 먼저 구해 차의 제곱을 얻는다.`,
        squared
          ? `제곱을 구하는데도 $${same}$의 제곱근을 답으로 쓴다.`
          : `$d$와 $d^2$의 차이를 놓쳐 길이를 $${same}$로 쓴다.`,
      ),
      mark(
        `합이 $${k}$인 두 변으로 삼각형을 만들고 같은 원에서 ${C}의 위치를 확인한다.`,
        `$${ab}=${s}$를 역으로 확인한다.`,
        `현 $${ab}$에 대한 원주각과 두 정삼각형 중 선택할 꼭짓점을 연결한다.`,
        `같은 쪽에서 $x=y$도 ${P}가 ${C}와 다른 배치라고 본다.`,
      ),
    ],
  };
}

export const equilateralArcs = cyclic({
  id: "reasoning-m3-equilateral-arcs",
  title: "정삼각형과 네 번째 점까지의 거리",
  geometryPoints: "ABCPT",
  difficulty: "심화상",
  insight:
    "네 꼭짓점의 순서가 바뀔 때 세 거리의 관계도 달라진다. 가능한 길이로 삼각형과 외접원을 모두 복원해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const s =
      a === "side"
        ? u
        : a === "perimeter"
          ? u / 3
          : a === "heightSquared"
            ? Math.sqrt((4 * u) / 3)
            : 2 * Math.sqrt(u);
    const total = b === "sum" ? v : v - s;
    if (!Number.isInteger(s))
      throw new Error("정삼각형의 한 변을 확인해야 합니다.");
    if (total <= s || total >= 2 * s)
      throw new Error("서로 다른 네 점을 놓을 수 없습니다.");
    // Recover the product PA·PB by projection, without finding a difference
    // of distances. Independently, PA²+PB²+PC² = 2s²: project P to the
    // median CM. PA²+PB² = 2PM²+s²/2, and 2PM²+PC² = 3R²+2OM²+OC²
    // by cancellation of the projection terms (OC=2OM and 3R²=s²).
    const answers: string[] = [];
    for (const factor of [3, 1]) {
      // factor·PA·PB = (PA+PB)²−AB². The two positive summands exist
      // only if their product is at most one quarter of the squared sum.
      const product = total ** 2 - s ** 2;
      if (4 * product > factor * total ** 2) continue;
      const sumOfSquares = factor * total ** 2 - 2 * product;
      const pcSquared = 2 * factor * s ** 2 - sumOfSquares;
      if (pcSquared <= 0) continue;
      const value = Math.sqrt(pcSquared / factor);
      const distance = Number.isInteger(value)
        ? String(value)
        : `\\sqrt{${fraction(pcSquared, factor)}}`;
      answers.push(
        `$${goal === "square" ? fraction(pcSquared, factor) : distance}$(${factor === 3 ? "같은 쪽" : "반대쪽"})`,
      );
    }
    return answers.join(", ");
  },
});
