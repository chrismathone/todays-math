import { stableStringify } from "../../identity";
import { mark, read, requireCondition, written } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "일차함수의 그래프와 연립방정식의 해";
const tex = String.raw;
const p = tex`\mathrm{P}`;
const q = tex`\mathrm{Q}`;
const point = (x: number, y: number) => `(${x},${y})`;
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);
const factor = (value: number) => (value < 0 ? `(${value})` : String(value));

function addedLineFigure(y: number) {
  // Keep the incidence and the signs of the slopes, with no coordinate values
  // or scale on the axes. Only the side of the x-axis occupied by P is retained.
  const height = -Math.sign(y) * 33;
  return {
    version: 2,
    style: { padding: 15, font_size: 18 },
    points: {
      P: { x: 110, y: height, dot: true },
      Q: { x: 110, y: 0, dot: true },
      A0: [-20, height - 78],
      A1: [200, height + 54],
      B0: [-20, height + 104],
      B1: [200, height - 72],
      X0: [-42, 0],
      X1: [231, 0],
      Y0: [0, 112],
      Y1: [0, -112],
      V0: [110, 96],
      V1: [110, -96],
    },
    segments: {
      xAxis: { points: ["X0", "X1"], arrows: "end" },
      yAxis: { points: ["Y0", "Y1"], arrows: "end" },
      first: ["A0", "A1"],
      second: ["B0", "B1"],
      added: { points: ["V0", "V1"], dash: "5 4" },
    },
    labels: {
      P: { text: "P", dx: 32, dy: y > 0 ? -3 : 3 },
      Q: { text: "Q", dx: -18, dy: y > 0 ? 14 : -14 },
      X1: { text: "x", dx: 19, dy: 13 },
      Y1: { text: "y", dx: -19, dy: -15 },
    },
  };
}

const addedAnswer = (x: number, y: number) =>
  `$${p}${point(x, y)}$, $${q}${point(x, 0)}$. $${q}$는 공통해를 나타내지 않는다.`;

function readAdded(content: string) {
  const [a, c, b, d] = read(
    content,
    /^두 직선 \$(\d+)x\+y=(\d+)\$(?:와|과) \$(\d+)x-y=(\d+)\$의 교점을 \$\\mathrm\{P\}\$라 한다\.\s*두 식의 양변을 각각 더해 얻은 식의 그래프가 \$x\$축과 만나는 점을 \$\\mathrm\{Q\}\$라 한다\.\s*\$\\mathrm\{P\}\$와 \$\\mathrm\{Q\}\$의 좌표를 구하고, \$\\mathrm\{Q\}\$의 좌표가 원래 두 식의 공통해가 되는지 설명하시오\. 그림은 점과 직선의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  // Read both functions as heights; find their common point without using
  // the constructed elimination step or either point from the drawing.
  const x = (d + c) / (a + b);
  const y = b * x - d;
  requireCondition(a > 0 && b > 0 && Number.isInteger(x) && y !== 0);
  requireCondition(c - a * x === y && a * x !== c && b * x !== d);
  return { x, y };
}

const addedLine: ReasoningFamily = {
  id: "reasoning-m2-lower-graph-system-added-line",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "PQ",
  title: "두 식을 더해 얻은 직선과 원래 두 직선의 교점 비교",
  insight:
    "가감법으로 얻은 세로선은 교점을 지나지만 원래 두 식을 모두 만족해야 하므로, 같은 세로선의 다른 점이 해가 되는지 대입해 확인한다.",
  cases: range(2, 9).flatMap((x, i) =>
    [-3, -1, 1, 3].map((y) => {
      const a = 2 + (i % 3),
        b = 2 + ((i + 1) % 3),
        c = a * x + y,
        d = b * x - y;
      return {
        parameters: { a, b, c, d },
        branch: y > 0 ? "교점이 x축 위쪽" : "교점이 x축 아래쪽",
        figureSpec: addedLineFigure(y),
        content: tex`두 직선 $${a}x+y=${c}$와 $${b}x-y=${d}$의 교점을 $${p}$라 한다. 두 식의 양변을 각각 더해 얻은 식의 그래프가 $x$축과 만나는 점을 $${q}$라 한다. $${p}$와 $${q}$의 좌표를 구하고, $${q}$의 좌표가 원래 두 식의 공통해가 되는지 설명하시오. 그림은 점과 직선의 위치 관계를 나타낸다.`,
        ...response(
          addedAnswer(x, y),
          tex`두 직선의 교점인 $${p}$의 좌표는 원래 두 식을 모두 만족한다.`,
          mark(
            tex`두 식의 양변을 각각 더하면 $y$항이 없어져 $(${a}+${b})x=${c}+${d}$, 즉 $${a + b}x=${c + d}$이다. 따라서 $x=${x}$이다. 이를 첫째 식에 대입하면 $y=${c}-${a}\times${x}=${y}$이므로 $${p}${point(x, y)}$이다.`,
            tex`두 식의 양변을 각각 더해 $x=${x}$를 얻었거나, 원래 두 식에 공통으로 맞는 교점의 좌표를 확인했다.`,
            "두 식을 각각 y에 대하여 정리해 같은 높이가 되는 점을 구해도 된다.",
            tex`$x=${x}$만 구하고 교점의 세로 좌표를 정하지 않았다.`,
          ),
          tex`둘째 식에서도 $${b}\times${x}-${factor(y)}=${d}$이다. 그러므로 구한 점은 두 직선에 모두 속한다.`,
          tex`더한 식의 그래프는 $x=${x}$인 세로 직선이다. $x$축 위의 점은 $y=0$이므로 그 직선과 $x$축의 교점은 $${q}${point(x, 0)}$이다.`,
          mark(
            tex`$${q}$의 좌표를 첫째 식의 왼쪽에 넣으면 $${a}\times${x}+0=${a * x}$로 오른쪽의 $${c}$와 다르다. 원래 두 식의 공통해가 되려면 두 식을 모두 만족해야 하므로 $${q}$는 공통해를 나타내지 않는다.`,
            tex`$x$축 위의 점은 $y=0$임을 이용해 $${q}$를 구했거나, 그 좌표가 원래 식에 맞는지 한 식에 바르게 대입했다.`,
            "둘째 식에 대입하여 모순을 보이거나, 더한 식과 원래 식 하나를 함께 써서 세로 좌표가 하나로 정해짐을 밝혀도 된다.",
            "더한 식을 만족한다는 사실만으로 원래 두 식의 공통해라고 판단했다.",
          ),
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { x, y } = readAdded(content);
    requireCondition(
      stableStringify(figure) === stableStringify(addedLineFigure(y)),
    );
    return addedAnswer(x, y);
  },
  methodEvidence(content) {
    const { x, y } = readAdded(content);
    return [[`$${p}${point(x, y)}$`], ["공통해를 나타내지 않는다"]];
  },
};

const reflectedAnswer = (x: number, y: number, first: string, second: string) =>
  `옮긴 두 직선의 식은 $y=${first}$, $${second}$이고, 교점은 $${p}'${point(x, -y)}$이다.`;

const reflection = written({
  id: "reasoning-m2-lower-graph-system-axis-reflection",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "좌표축에 대칭이동한 두 직선의 공통해",
  insight:
    "x축에 대한 대칭이동에서 세로 좌표의 부호만 바뀐다는 사실을 두 직선의 식과 교점의 좌표에 같은 방식으로 적용한다.",
  cases: [-5, -4, -3, -2, 2, 3, 4, 5].flatMap((x, i) =>
    [-3, -1, 1, 3].map((y) => {
      const a = 2 + (i % 3),
        b = y - a * x,
        d = 3 - (i % 2),
        e = d * x + y;
      const first = `-${a}x${signed(-b)}`;
      const second = `${d}x-y=${e}`;
      return {
        parameters: { a, b, d, e, x },
        branch:
          y > 0 ? "교점이 x축 아래쪽으로 이동" : "교점이 x축 위쪽으로 이동",
        content: tex`두 직선 $y=${a}x${signed(b)}$와 $${d}x+y=${e}$의 교점을 $${p}$라 한다. $${p}$의 $x$좌표는 $${x}$이다. 두 직선을 모두 $x$축에 대하여 대칭이동하였다. 옮긴 두 직선의 식과 그 교점 $${p}'$의 좌표를 구하고, 그 좌표가 옮긴 두 식의 공통해인 이유를 설명하시오.`,
        ...response(
          reflectedAnswer(x, y, first, second),
          tex`$${p}$는 첫째 직선 위에 있으므로 $x=${x}$를 첫째 식에 대입하면 $y=${a}\times${factor(x)}${signed(b)}=${y}$이다. 따라서 $${p}${point(x, y)}$이다.`,
          mark(
            tex`$x$축에 대한 대칭이동은 $x$좌표를 그대로 두고 $y$좌표의 부호만 바꾼다. 옮긴 점이 $(x,y)$이면 원래 점은 $(x,-y)$이다. 원래 두 식의 $y$자리에 $-y$를 넣으면 $-y=${a}x${signed(b)}$와 $${d}x+(-y)=${e}$이므로, 옮긴 두 직선의 식은 $y=${first}$와 $${second}$이다.`,
            "x축 대칭으로 바뀌는 좌표 성분을 설명했거나 옮긴 직선의 식을 하나 바르게 썼다.",
            "원래 각 직선 위의 두 점을 옮긴 뒤 그 두 점을 지나는 직선의 식을 구해도 된다.",
            "x축 대칭에서 가로 좌표의 부호를 바꾸었다.",
          ),
          tex`$${p}$를 옮길 때에도 같은 좌표 변화를 적용하면 가로 좌표는 $${x}$이고 세로 좌표는 $${-y}$이다.`,
          mark(
            tex`원래 교점 $${p}$는 두 직선에 모두 속하므로 그 대칭점 $${p}'${point(x, -y)}$도 옮긴 두 직선에 모두 속한다. 실제로 첫째 식의 오른쪽은 $-${a}\times${factor(x)}${signed(-b)}=${-y}$이고, 둘째 식의 왼쪽은 $${d}\times${factor(x)}-${factor(-y)}=${e}$이어서 두 식을 모두 만족한다.`,
            "옮긴 교점의 좌표를 바르게 구했거나, 그 좌표가 옮긴 식 중 하나를 만족하는지 대입해 확인했다.",
            "옮긴 두 식을 연립하여 나온 해가 새 교점임을 설명해도 된다.",
            "옮긴 교점의 좌표를 원래 직선에만 대입하였다.",
          ),
          "대칭이동을 한 번 더 하면 원래 점으로 돌아간다. 옮긴 두 직선이 다른 점에서도 만난다면 원래 두 직선도 다른 점에서 만나게 되므로, 이 공통해는 한 쌍뿐이다.",
        ),
      };
    }),
  ),
  inspect(content) {
    const [a, b, d, e, x] = read(
      content,
      /^두 직선 \$y=(\d+)x([+-]\d+)\$(?:와|과) \$(\d+)x\+y=(-?\d+)\$의 교점을 \$\\mathrm\{P\}\$라 한다\. \$\\mathrm\{P\}\$의 \$x\$좌표는 \$(-?\d+)\$이다\. 두 직선을 모두 \$x\$축에 대하여 대칭이동하였다\. 옮긴 두 직선의 식과 그 교점 \$\\mathrm\{P\}'\$의 좌표를 구하고, 그 좌표가 옮긴 두 식의 공통해인 이유를 설명하시오\.$/,
    ).map(Number);
    // Use the rearranged second line for the original height, and recover
    // both translated equations from the heights at 0 and 1.
    const y = e - d * x;
    requireCondition(y !== 0 && a * x + b === y && a + d !== 0);
    const offset = -b;
    const slope = -(a + b) - offset;
    const first = `${slope}x${signed(offset)}`;
    const second = `${d}x-y=${e}`;
    return {
      answer: reflectedAnswer(x, y, first, second),
      methods: [[`$y=${first}$`, `$${second}$`], [`$${p}'${point(x, -y)}$`]],
    };
  },
});

export const m2LowerGraphSystem = [addedLine, reflection];
