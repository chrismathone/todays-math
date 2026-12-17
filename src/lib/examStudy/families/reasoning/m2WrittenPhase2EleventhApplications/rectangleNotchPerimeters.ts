import { mark, only, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { roman, segment } from "../m2Plane/common";
import { prices } from "../m2Systems/common";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";

const [EF, EH, IJ, IL, JK, KL] = ["EF", "EH", "IJ", "IL", "JK", "KL"].map(
  segment,
);
const EFGH = roman("EFGH");

function print(
  p: number,
  q: number,
  mouth: number,
  k: number,
  fromTop: boolean,
) {
  const [edge, across] = fromTop ? [EF, EH] : [EH, EF];
  return `합동인 직사각형 종이 두 장이 있다. 한 장에서는 꼭짓점 하나를 포함하도록 작은 직사각형을 잘라 냈다. 잘라 낸 직사각형은 그 꼭짓점에 닿는 두 변의 일부만 포함하고 나머지 꼭짓점에는 닿지 않는다. 이때 남은 종이의 둘레는 $${p}$ 센티미터이다. 다른 한 장은 그림과 같이 직사각형 $${EFGH}$의 변 $${edge}$의 가운데에서 직사각형 모양으로 오려 냈다. 점선 $${IJ}$의 길이는 $${mouth}$ 센티미터이고, 안으로 들어간 깊이인 $${IL}$의 길이는 변 $${across}$의 길이를 $${k}$로 나눈 값이다. 이때 남은 종이의 둘레는 $${q}$ 센티미터이다. 원래 변 $${EF}$와 $${EH}$의 길이를 각각 구하시오.`;
}

function figure(
  w: number,
  h: number,
  mouth: number,
  depth: number,
  fromTop: boolean,
) {
  const start = ((fromTop ? w : h) - mouth) / 2;
  return diagram(
    {
      E: [0, 0],
      F: [w, 0],
      G: [w, h],
      H: [0, h],
      I: fromTop ? [start, 0] : [0, start],
      J: fromTop ? [start + mouth, 0] : [0, start + mouth],
      K: fromTop ? [start + mouth, depth] : [depth, start + mouth],
      L: fromTop ? [start, depth] : [depth, start],
    },
    {
      ...(fromTop
        ? { EI: ["E", "I"], JF: ["J", "F"], HE: ["H", "E"] }
        : { EF: ["E", "F"], HJ: ["H", "J"], IE: ["I", "E"] }),
      FG: ["F", "G"],
      GH: ["G", "H"],
      IL: ["I", "L"],
      LK: ["L", "K"],
      KJ: ["K", "J"],
      IJ: { points: ["I", "J"], dash: "5 4" },
    },
    {
      E: "NW",
      F: "NE",
      G: "SE",
      H: "SW",
      I: fromTop ? "N" : "W",
      J: fromTop ? "N" : "W",
      K: "SE",
      L: fromTop ? "SW" : "NE",
    },
    {},
  );
}

const result = (w: number, h: number) =>
  `$${EF}$의 길이는 $${w}$ 센티미터이고 $${EH}$의 길이는 $${h}$ 센티미터이다.`;

function make(
  w: number,
  h: number,
  mouth: number,
  k: number,
  fromTop: boolean,
) {
  const p = 2 * (w + h);
  const depth = (fromTop ? h : w) / k;
  const q = p + 2 * depth;
  const known = fromTop ? "y" : "x";
  const unknown = fromTop ? "x" : "y";
  const answer = result(w, h);
  return {
    parameters: { p, q, mouth, k, fromTop },
    branch: fromTop ? "가로 변에서 오려 내기" : "세로 변에서 오려 내기",
    content: print(p, q, mouth, k, fromTop),
    figureSpec: figure(w, h, mouth, depth, fromTop),
    ...response(
      answer,
      "두 종이는 자르기 전에 같은 길이의 가로와 세로를 가진다.",
      mark(
        `원래 $${EF}$와 $${EH}$의 길이를 각각 $x$, $y$ 센티미터라 한다. 모서리에서 작은 직사각형을 자르면 원래 둘레에서 빠지는 두 선분의 길이는 각각 새로 생긴 평행한 선분의 길이와 같다. 따라서 첫 종이의 둘레는 원래와 같아서 $2(x+y)=${p}$이다.`,
        "모서리에서 사라지는 두 변에 대응하는 새 변 중 하나의 길이가 같음을 밝혔다.",
        "각각의 가로 길이와 세로 길이의 합을 따로 구해 둘레가 보존됨을 보여도 된다.",
        "원래 둘레에서 잘라 낸 직사각형의 둘레를 뺐다.",
      ),
      mark(
        `두 번째 종이에서는 선분 $${IJ}$가 둘레에서 빠지고 선분 $${IL}$, $${KL}$, $${JK}$가 둘레에 새로 들어간다. 작은 직사각형에서 $${IJ}$와 $${KL}$의 길이는 같고 $${IL}$와 $${JK}$의 길이도 같다. 따라서 둘레는 깊이의 두 배인 $\\frac{2${known}}{${k}}$만큼 늘어 $2(x+y)+\\frac{2${known}}{${k}}=${q}$가 된다.`,
        "점선 길이와 오려 낸 부분 안쪽에서 평행한 변의 길이가 같음을 밝혔다.",
        "둘레를 따라 남은 선분들의 길이를 모두 더한 후 정리해도 된다.",
        "오려 낸 부분의 입구 길이도 원래 둘레에 더했다.",
      ),
      "두 식의 왼쪽에 공통으로 들어 있는 원래 종이의 둘레를 빼면 오려 낸 깊이와 두 둘레의 차를 연결할 수 있다.",
      mark(
        `두 식을 빼면 $\\frac{2${known}}{${k}}=${q}-${p}=${q - p}$이므로 $${known}=${fromTop ? h : w}$이다. $x+y=${w + h}$에서 나머지 길이는 $${unknown}=${w + h}-${fromTop ? h : w}=${fromTop ? w : h}$이다. 입구 길이 $${mouth}$는 오려 낸 쪽 변의 길이 $${fromTop ? w : h}$보다 짧고, 깊이 $${depth}$는 다른 쪽 변의 길이 $${fromTop ? h : w}$보다 짧다. 실제 둘레는 각각 $${p}$ 센티미터와 $${p}+2\\times${depth}=${q}$ 센티미터이다. ${answer}`,
        "두 둘레의 차를 이용해 한 변의 길이를 구했다.",
        "둘레의 차를 반으로 나눠 깊이를 구한 뒤 그 깊이의 배수로 한 변을 얻어도 된다.",
        "두 둘레의 차를 곧바로 안으로 들어간 깊이로 사용했다.",
      ),
    ),
  };
}

export const rectangleNotchPerimeters = illustrated({
  id: "reasoning-m2-lower-rectangle-notch-perimeters",
  grade: "중2",
  section: prices,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "모서리와 변을 오려 낸 종이의 둘레",
  insight:
    "둘레에서 사라진 선분과 새로 생긴 선분을 대응시킨다. 두 오리기 방식이 둘레에 주는 차이로 변의 길이를 구한다.",
  geometryPoints: "EFGHIJKL",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(18, 12, 6, 3, true),
    make(12, 19, 5, 3, false),
    make(20, 15, 6, 3, true),
    make(16, 23, 7, 4, false),
    make(21, 16, 7, 4, true),
    make(15, 22, 8, 3, false),
    make(24, 18, 8, 3, true),
    make(20, 27, 9, 4, false),
  ],
  inspect(content) {
    const fromTop = content.includes(`변 $${EF}$의 가운데`);
    const [p, mouth, k, q] = readGivens(content, (p, mouth, k, q) =>
      print(p, q, mouth, k, fromTop),
    );
    requireCondition(p > 0 && p < 150 && q > p && k > 1 && mouth > 0);
    const [w, h] = only(
      range(1, p - 1).flatMap((w) =>
        range(1, p - 1)
          .filter((h) => {
            const [edge, across] = fromTop ? [w, h] : [h, w];
            const depth = across / k;
            return (
              depth > 0 &&
              depth < across &&
              edge > mouth &&
              2 * (w + h) === p &&
              edge - mouth + 2 * across + edge + mouth + 2 * depth === q
            );
          })
          .map((h) => [w, h]),
      ),
    );
    const side = fromTop ? "y" : "x";
    const depth = (fromTop ? h : w) / k;
    return {
      figure: figure(w, h, mouth, depth, fromTop),
      ...proof(
        result(w, h),
        `$2(x+y)=${p}$`,
        [
          `$${IJ}$`,
          `$${IL}$`,
          `$${KL}$`,
          `$2(x+y)+\\frac{2${side}}{${k}}=${q}$`,
        ],
        [
          `$\\frac{2${side}}{${k}}=${q}-${p}=${q - p}$`,
          `$${p}+2\\times${depth}=${q}$`,
        ],
      ),
    };
  },
});
