import { point, roman } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { line } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";

const [A, B, C, D, E, F, G, H, O] = "ABCDEFGHO".split("").map(point);
const [EG, FH, AC, BD] = ["EG", "FH", "AC", "BD"].map(line);
const figure = () =>
  diagram(
    { A: [0, 0], B: [14, 0], C: [14, 9], D: [0, 9], O: [7, 4.5] },
    {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      AC: { points: ["A", "C"], dash: "5 4" },
      BD: { points: ["B", "D"], dash: "5 4" },
    },
    { A: "NW", B: "NE", C: "SE", D: "SW", O: "S" },
    {},
  );

function print(e: number, f: number, g: number, h: number) {
  return `그림은 수평인 직사각형 바닥 $${roman("ABCD")}$를 바로 위에서 본 모습이고, 가운데 점 ${O}는 두 대각선이 만나는 점이다. 꼭짓점 ${A}, ${B}, ${C}, ${D}의 바로 위에 차례로 점 ${E}, ${F}, ${G}, ${H}가 있다. 바닥에서 잰 각 점의 높이는 차례로 $${e}$, $${f}$, $${g}$, $${h}$ 미터이다. 두 직선 $${EG}$와 $${FH}$의 위치 관계를 구하고, 만난다면 교점의 높이도 구하시오.`;
}

const result = (same: boolean, height: number) =>
  same
    ? `두 직선은 한 점에서 만나고 교점의 높이는 $${height}$ 미터이다.`
    : "두 직선은 꼬인 위치에 있다.";

function make(e: number, f: number, g: number, h: number) {
  const first = (e + g) / 2;
  const second = (f + h) / 2;
  const same = first === second;
  const answer = result(same, first);
  return {
    parameters: { e, f, g, h },
    branch: same
      ? "교차하는 자리의 높이가 같음"
      : "교차하는 자리의 높이가 다름",
    content: print(e, f, g, h),
    figureSpec: figure(),
    ...response(
      answer,
      "공간의 점을 바로 아래 바닥의 점에 대응시키면 같은 공간 점은 바닥에서도 같은 자리에 나타난다.",
      mark(
        `직선 $${EG}$와 $${FH}$를 바닥에 내리면 각각 직선 $${AC}$와 $${BD}$가 된다. 두 대각선의 직선은 ${O}에서만 만나므로 공간에서 교점이 있다면 ${O}의 바로 위에 있다.`,
        `두 직선을 바닥에 내렸을 때 나타나는 직선 하나를 찾았다.`,
        "바닥 대각선 각각을 지나는 수직인 평면 두 개의 교선을 이용해도 된다.",
        "바닥에서 대각선이 만난다는 사실만으로 공간의 두 직선도 만난다고 했다.",
      ),
      `직사각형의 대각선은 서로를 이등분한다. 따라서 각 직선에서 ${O} 바로 위의 점은 양 끝점 사이의 중점이고, 그 높이는 양 끝 높이의 평균이다.`,
      mark(
        `직선 $${EG}$에서 그 높이는 $\\frac{${e}+${g}}{2}=${first}$ 미터이고, 직선 $${FH}$에서 그 높이는 $\\frac{${f}+${h}}{2}=${second}$ 미터이다.`,
        "중점 높이 하나를 양 끝 높이의 평균으로 구했다.",
        "두 높이의 합을 비교해 절반도 같은지 판단해도 된다.",
        "높이를 평균내는 대신 두 끝 높이의 차를 구했다.",
      ),
      mark(
        same
          ? `두 높이가 같아 ${O}의 바로 위에서 두 직선이 같은 점을 지난다. 바닥의 두 직선이 서로 다르므로 공간의 두 직선은 일치할 수 없다. ${answer}`
          : `두 높이가 달라 ${O}의 바로 위에서도 두 직선이 만나지 않는다. 평행한 두 직선을 바닥에 내렸을 때 둘 다 직선으로 나타나면 방향이 같아야 하지만 여기서는 두 대각선이 서로 다른 방향이다. ${answer}`,
        "두 높이를 비교하여 실제 교점의 유무를 판단했다.",
        "두 직선이 이루는 위치 관계를 바닥에서의 방향과 중점의 일치 여부로 나누어 확인해도 된다.",
        "바닥의 두 직선이 평행하지 않다는 이유만으로 공간에서도 반드시 만난다고 했다.",
      ),
    ),
  };
}

export const crossingShadows = illustrated({
  id: "reasoning-m1-lower-crossing-shadows",
  grade: "중1",
  section: "두 직선의 위치 관계",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "바닥에 내린 두 직선의 교차와 실제 교점",
  insight:
    "바닥에서 같은 자리에 보이는 유일한 점을 찾아 각 직선의 그 자리 높이를 비교하고 평행도 배제한다.",
  geometryPoints: "ABCDEFGHO",
  prerequisites: ["m1-05-01-c10"],
  cases: [
    make(5, 7, 15, 13),
    make(6, 11, 10, 13),
    make(4, 14, 20, 10),
    make(12, 4, 18, 16),
    make(8, 12, 24, 20),
    make(5, 9, 17, 11),
    make(10, 18, 26, 18),
    make(14, 8, 18, 10),
  ],
  inspect(content) {
    const [e, f, g, h] = readGivens(content, print);
    return {
      figure: figure(),
      ...proof(
        result(e + g === f + h, (e + g) / 2),
        [O, `$${AC}$`, `$${BD}$`],
        [
          `$\\frac{${e}+${g}}{2}=${(e + g) / 2}$`,
          `$\\frac{${f}+${h}}{2}=${(f + h) / 2}$`,
        ],
        e + g === f + h ? "두 높이가 같아" : "두 높이가 달라",
      ),
    };
  },
});
